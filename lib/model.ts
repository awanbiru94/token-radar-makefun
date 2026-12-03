// Token radar model "radar-4": one sealed snapshot in, one ranked board out.
//
// The board ranks protocols that record no token yet, by the implied value a
// token would carry if the protocol's record stayed as it is. The watchlist
// from the snapshot is the floor: every watchlist slug is ranked, and the
// early radar adds pre-token protocols below the floor, by TVL. Protocols
// whose token already trades are never ranked; they are shown apart, at the
// market's own value, in the dashboard's Live view.
//
// Implied value uses only the snapshot's own figures (TVL, seven-day change,
// listing age, chain count, category) plus one number the snapshot itself
// supplies: what live tokens are actually worth against their TVL. For each
// category, the model takes the median market-cap/TVL ratio of the live-token
// protocols in that category, then pulls it toward the global median so a
// category with one or two live tokens cannot be set by a single outlier; a
// category with no live token at all takes the global median. Two guards keep
// that median honest. First, every live ratio is winsorized to 0.02..5.00
// before any median is taken, so one absurd ratio (a memecoin at 40x TVL)
// cannot drag a category's median with it. Second, the pull is
// dispersion-aware: a category whose live ratios disagree (a wide
// interquartile range against its median) is trusted less, so its prior
// weight grows with its spread and its multiple leans harder on the global
// median; a tight category keeps its own median. The applied multiple is
// clamped to 0.05..2.00 and is shown, with its comparable count, its median
// and its spread, in the dashboard's comparables table and in every
// protocol's model breakdown. No protocol name is ever special-cased.
//
//   ratio     = clamp(mcap_usd / tvl_usd, 0.02, 5.00) per live token
//   spread    = (q3 - q1) / category_median of the winsorized ratios
//               (0 when fewer than 4 comparables)
//   prior_eff = 5 x (1 + spread)
//   multiple  = clamp((n x catMedian + prior_eff x globalMedian) / (n + prior_eff), 0.05, 2.00)
//   growth    = clamp(change_7d, -80, 200) per cent
//   growthMul = 1 + 0.6 x growth / 100
//   ageMul    = 0.5 + 0.5 x min(age_days, 1460) / 1460   (unknown age: 540)
//   chainMul  = 1 + 0.05 x min(chains - 1, 4)
//   dropMul   = 0.9 when change_7d < -20, else 1
//   implied   = max(1, round(tvl_usd x multiple x growthMul x ageMul x chainMul x dropMul))
//
// A farm plan is derived from the same record: the category picks the core
// action and the weekly qualifying action, the TVL picks the capital, the age
// picks the holding window, the first chain picks the gas costs, and the
// seven-day change writes the plan's trend note (a fall of 20% or more earns a
// warning, a rise of 20% or more a note on competition). Every step states
// what it costs and how long it takes. Plans are written for the protocol in
// front of the reader, never copied from another row: the actions, the
// capital, the gas, the trend note and the holding window all come from that
// row's own figures.

/** One protocol as the sealed snapshot records it. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The sealed snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The constants of model radar-4, as the dashboard states them. */
export interface ModelConstants {
  prior_weight: number;
  ratio_floor: number;
  ratio_cap: number;
  multiple_floor: number;
  multiple_cap: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  drop_threshold: number;
  drop_multiplier: number;
  age_floor: number;
  age_range: number;
  age_days: number;
  unknown_age_days: number;
  chain_step: number;
  chain_max: number;
}

export const MODEL: ModelConstants = {
  prior_weight: 5,
  ratio_floor: 0.02,
  ratio_cap: 5.0,
  multiple_floor: 0.05,
  multiple_cap: 2.0,
  growth_weight: 0.6,
  growth_floor: -80,
  growth_cap: 200,
  drop_threshold: -20,
  drop_multiplier: 0.9,
  age_floor: 0.5,
  age_range: 0.5,
  age_days: 1460,
  unknown_age_days: 540,
  chain_step: 0.05,
  chain_max: 4,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-4';

/** One category's comparable multiple, as the dashboard's table shows it. */
export interface ComparableRow {
  category: string;
  multiple: number;
  comparables: number;
  category_median: number | null;
  category_spread: number;
  global_median: number;
}

/** Pre-token protocols below the floor the early radar carries, by TVL. */
export const EARLY_ROWS = 260;

/** Live-token protocols the dashboard's Live view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One farm step: the action, what it costs, how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  on_watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    category_comparables: number;
    category_median: number | null;
    category_spread: number;
    growth_pct: number;
    growth_multiplier: number;
    age_multiplier: number;
    chain_multiplier: number;
    drop_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** A board row's compact form for data.js (farm steps included, so the page
 *  shows exactly the plan board.json carries). */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  on_watchlist: boolean;
  implied_value_usd: number;
  category_multiple: number;
  category_comparables: number;
  category_median: number | null;
  category_spread: number;
  growth_multiplier: number;
  age_multiplier: number;
  chain_multiplier: number;
  drop_multiplier: number;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's
 *  own value, never a model value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard renders. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  global_median: number;
  comparables: ComparableRow[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Whole days from `listedAt` to `asOf`, clamped at zero; null when absent. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The median of a sorted list of numbers, or null when it is empty. */
function median(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]!
    : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Round to 4 decimals for the breakdown the dashboard shows. */
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** Round to 2 decimals for the spread the dashboard shows. */
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** The quartile of a sorted list at position `q` (0..1), nearest-rank. */
function quartile(sorted: number[], q: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))]!;
}

/**
 * The comparable multiples of one snapshot: for every category the board
 * ranks, the median market-cap/TVL ratio of the live-token protocols in that
 * category, winsorized to the model's ratio band first so one absurd ratio
 * cannot drag a median, then pulled toward the global median by a prior
 * weight that grows with the category's own spread — a category whose live
 * ratios disagree is trusted less, so its multiple leans harder on the
 * global median. A category with no live token takes the global median. The
 * table is sorted by multiple, strongest first.
 */
export function categoryMultiples(snapshot: Snapshot, model: ModelConstants = MODEL): { global_median: number; rows: ComparableRow[] } {
  const live = snapshot.protocols.filter(
    (p) => !isPreToken(p) && p.category !== 'CEX' && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0,
  );
  const winsor = (r: number): number => Math.min(model.ratio_cap, Math.max(model.ratio_floor, r));
  const all = live.map((p) => winsor((p.mcap_usd as number) / p.tvl_usd)).sort((a, b) => a - b);
  const global = median(all) ?? 1;
  const byCategory = new Map<string, number[]>();
  for (const p of live) {
    const key = p.category ?? 'Uncategorised';
    const list = byCategory.get(key) ?? [];
    list.push(winsor((p.mcap_usd as number) / p.tvl_usd));
    byCategory.set(key, list);
  }
  const ranked = new Set<string>();
  for (const slug of snapshot.watchlist) {
    const p = snapshot.protocols.find((x) => x.slug === slug);
    if (p !== undefined) ranked.add(p.category ?? 'Uncategorised');
  }
  for (const p of snapshot.protocols) {
    if (isRankable(p) && p.tvl_usd < snapshot.floor_usd) ranked.add(p.category ?? 'Uncategorised');
  }
  const rows: ComparableRow[] = [...ranked].map((category) => {
    const ratios = (byCategory.get(category) ?? []).sort((a, b) => a - b);
    const catMedian = median(ratios);
    const n = ratios.length;
    const spread = catMedian === null || n < 4 || catMedian === 0
      ? 0
      : (quartile(ratios, 0.75) - quartile(ratios, 0.25)) / catMedian;
    const priorEff = model.prior_weight * (1 + spread);
    const pulled = catMedian === null
      ? global
      : (n * catMedian + priorEff * global) / (n + priorEff);
    const multiple = Math.min(model.multiple_cap, Math.max(model.multiple_floor, pulled));
    return { category, multiple: round4(multiple), comparables: n, category_median: catMedian === null ? null : round4(catMedian), category_spread: round2(spread), global_median: round4(global) };
  });
  rows.sort((a, b) => b.multiple - a.multiple || (a.category < b.category ? -1 : a.category > b.category ? 1 : 0));
  return { global_median: round4(global), rows };
}

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  multiple: number,
): { implied: number; growthPct: number; growthMult: number; ageMult: number; chainMult: number; dropMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const ageMult = model.age_floor + (Math.min(Math.max(ageForModel, 0), model.age_days) / model.age_days) * model.age_range;
  const chainCount = Math.max(1, protocol.chains.length);
  const chainMult = 1 + model.chain_step * Math.min(chainCount - 1, model.chain_max);
  const dropMult = rawGrowth < model.drop_threshold ? model.drop_multiplier : 1;
  const base = protocol.tvl_usd * multiple;
  const implied = Math.max(1, Math.round(base * growthMult * ageMult * chainMult * dropMult));
  return { implied, growthPct, growthMult, ageMult, chainMult, dropMult, age };
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** A name ending in a version marker names a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether the board may rank a protocol: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

/** The snapshot's protocols by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, EARLY_ROWS);
  for (const p of early) chosen.set(p.slug, p);

  const { rows: comparables } = categoryMultiples(snapshot, model);
  const multipleOf = new Map(comparables.map((c) => [c.category, c]));
  const watch = new Set(snapshot.watchlist);
  const scored = [...chosen.values()].map((p) => {
    const comp = multipleOf.get(p.category ?? 'Uncategorised') ?? { multiple: 1, comparables: 0, category_median: null, category_spread: 0 };
    const v = impliedValue(p, snapshot.as_of, model, comp.multiple);
    return { p, ...v, multiple: comp.multiple, comparables: comp.comparables, categoryMedian: comp.category_median, categorySpread: comp.category_spread };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    on_watchlist: watch.has(s.p.slug),
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      category_multiple: s.multiple,
      category_comparables: s.comparables,
      category_median: s.categoryMedian,
      category_spread: s.categorySpread,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      age_multiplier: round4(s.ageMult),
      chain_multiplier: round4(s.chainMult),
      drop_multiplier: s.dropMult,
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** One step as a single string: action, cost, time; inside the gate's 20..600 chars. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Keep the position open and re-check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** Chains where a transaction costs cents, not dollars (the snapshot's own
 *  chain names; every other named chain is priced as mid, Ethereum as high). */
const LOW_GAS = new Set([
  'arbitrum', 'base', 'optimism', 'polygon', 'bnb chain', 'solana', 'avalanche',
  'zksync era', 'linea', 'scroll', 'mantle', 'blast', 'mode', 'zora', 'fantom',
  'gnosis', 'celo', 'moonbeam', 'aurora', 'metis', 'boba', 'fraxtal', 'taiko',
  'unichain', 'monad', 'sonic', 'berachain', 'corn', 'katana', 'arc',
  'robinhood chain', 'sui', 'aptos', 'near', 'tron', 'stellar',
]);

/** What one transaction on a chain costs a farmer, in words and dollars. */
function gasProfile(chain: string): { perTx: string; first: string } {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return { perTx: 'about $8-15 of gas', first: 'about $12 of gas for the first transaction' };
  if (LOW_GAS.has(c)) return { perTx: 'about $0.10-1 of gas', first: 'under $1 of gas for the first transaction' };
  return { perTx: 'about $1-3 of gas', first: 'about $2 of gas for the first transaction' };
}

/** The weekly qualifying action, from the protocol's own category. */
function weeklyActionFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('borrow') || c.includes('collateral')) return `supply a small top-up on ${name}, borrow a small amount against it once, then repay within the same week`;
  if (c.includes('dex') || c.includes('swap') || c.includes('leveraged farm') || c.includes('yield aggregator')) return `make one swap and one small liquidity top-up in ${name}'s deepest pool`;
  if (c.includes('bridge')) return `bridge a small amount into the chain through ${name} and one small amount back`;
  if (c.includes('liquid staking') || c.includes('restak') || c.includes('staking')) return `stake or unstake a small amount through ${name}, or claim and re-stake the rewards`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options')) return `open and close one small hedged trade on ${name}, sized so the funding cost stays under $1`;
  if (c.includes('prediction')) return `take one small position in a fresh market on ${name}`;
  if (c.includes('launchpad')) return `join the waitlist or staking pool step ${name} opens that week, if any, and keep the stake in place`;
  if (c.includes('yield') || c.includes('curator') || c.includes('allocator') || c.includes('vault')) return `deposit or withdraw a small amount in the ${name} vault so the share balance moves`;
  if (c.includes('stable')) return `mint or redeem a small amount of the stable asset through ${name}`;
  if (c.includes('rwa') || c.includes('real world')) return `mint or redeem a small amount of ${name}'s asset, or claim the yield it paid`;
  if (c.includes('insurance')) return `extend the cover from ${name} by one period, or stake a small amount in its capital pool`;
  return `make one deposit, withdrawal or claim on ${name} so the wallet's activity for the week is on its record`;
}

/** The capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** The holding window, from the protocol's age: younger protocols need longer. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's core action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('borrow') || c.includes('collateral')) return `Lend $${capital} of USDC on ${name} (${chain}) and leave the supply position open.`;
  if (c.includes('dex') || c.includes('swap') || c.includes('leveraged farm') || c.includes('yield aggregator')) return `Add $${capital} of liquidity to ${name}'s deepest pool on ${chain} and hold the LP position.`;
  if (c.includes('yield') && !c.includes('aggregator')) return `Deposit $${capital} into ${name}'s highest-TVL yield vault on ${chain} and keep the shares.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC into ${chain} through ${name}, then use the bridged funds inside its app.`;
  if (c.includes('liquid staking') || c.includes('restak') || c.includes('staking')) return `Stake $${capital} of the chain asset through ${name} on ${chain} and keep the liquid receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options')) return `Deposit $${capital} of USDC as collateral on ${name} (${chain}) and open one small hedged trade.`;
  if (c.includes('prediction')) return `Fund $${capital} on ${name} (${chain}) and take one small position in an active market.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('vault')) return `Deposit $${capital} into a ${name} vault on ${chain} and hold the vault shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it.`;
  if (c.includes('rwa') || c.includes('real world')) return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('launchpad')) return `Commit $${capital} to an active sale or staking pool on ${name} (${chain}).`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: six steps from its own record (category, chains,
 * TVL, age). No step names a protocol the record does not carry.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  const gas = gasProfile(chain);
  const weekly = weeklyActionFor(p);
  const trend = p.change_7d === null
    ? `The snapshot records no seven-day TVL change for ${p.name}, so judge its trend from the position itself, not from a number this record does not carry.`
    : p.change_7d <= -20
      ? `Its TVL fell ${Math.abs(p.change_7d).toFixed(1)}% in the seven days before the snapshot (the model's drop band), so re-check the trend every week and add nothing while it keeps falling.`
      : p.change_7d >= 20
        ? `Its TVL grew ${p.change_7d.toFixed(1)}% in the seven days before the snapshot, so expect competition for the same farm and keep the weekly action regular.`
        : `Its TVL moved ${p.change_7d.toFixed(1)}% in the seven days before the snapshot, a steady record: the plain weekly rhythm below is enough.`;
  return [
    {
      text: `Set aside a fresh wallet that holds only the funds you plan to farm on ${chain}, fund it with a small native gas balance for that chain, and store its seed phrase offline, never in a screenshot.`,
      cost: gas.first,
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital plus ${gas.perTx}`,
      time: '15 minutes to set up',
    },
    {
      text: `Every week on the same wallet, ${weekly}.`,
      cost: `${gas.perTx} a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days, so the activity lands in more than one snapshot window. ${trend}`,
      cost: `the $${capital} stays locked in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open ${p.name}'s own points or rewards page from the link it publishes, and check the wallet's standing there; if it runs no points page, check its rewards or governance page instead.`,
      cost: 'free to check; never pay anyone to claim',
      time: '10 minutes',
    },
    {
      text: `Log the wallet, the dates, and every transaction hash; re-check that ${p.name} still records no token before each new deposit, and keep the ${chain} gas balance topped up.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    on_watchlist: row.on_watchlist,
    implied_value_usd: row.implied_value_usd,
    category_multiple: row.model.category_multiple,
    category_comparables: row.model.category_comparables,
    category_median: row.model.category_median,
    category_spread: row.model.category_spread,
    growth_multiplier: row.model.growth_multiplier,
    age_multiplier: row.model.age_multiplier,
    chain_multiplier: row.model.chain_multiplier,
    drop_multiplier: row.model.drop_multiplier,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !r.on_watchlist).length;
  const { global_median, rows: comparables } = categoryMultiples(snapshot, model);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    global_median,
    comparables,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  if (board.length < 100 || board.length > 4000) return `board holds ${board.length} rows, outside 100..4000`;
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** The dashboard's dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
