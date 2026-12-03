# token-radar-makefun

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/awanbiru94/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/awanbiru94/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar — a pre-token protocol board. Model radar-4 ranks 226 protocols that record no token yet (all 40 watchlist protocols plus 186 early finds below the $50M floor) by implied value: each category's multiple is the median market-cap/TVL of the live-token protocols in that category in the snapshot itself, winsorized to 0.02…5.00, pulled toward the global median with a prior weight that grows with the category's spread, then adjusted by seven-day growth, listing age and chain breadth. Every row carries a concrete six-step farm plan with cost and time. The dashboard is sortable and filterable, opens a detail view per protocol with the model's breakdown and its category's comparables, and shows live-token protocols apart at the market's own value. Local checks: all seven gate rows verified (board coverage, ranks, farm steps, screenshots, dossier byte-match) and two runs byte-identical.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=53mxfdmv&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
