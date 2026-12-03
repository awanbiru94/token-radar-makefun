// Token Radar dashboard: renders window.RADAR (written by main.ts) with no
// network. State lives in the URL hash, so a view can be linked and the three
// screenshots each show one state: the board, a detail view, a filtered view.
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) {
    document.getElementById('meta').textContent = 'No data: data.js is missing.';
    return;
  }
  var rows = R.rows;
  var maxImplied = rows.length ? rows[0].implied_value_usd : 1;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n == null) return '—';
    var cls = n > 0 ? 'pos' : n < 0 ? 'neg' : '';
    return '<span class="' + cls + '">' + (n > 0 ? '+' : '') + n.toFixed(1) + '%</span>';
  }
  function age(n) {
    if (n == null) return '—';
    if (n >= 365) return (n / 365).toFixed(1) + 'y';
    return n + 'd';
  }
  // Long chain lists wrap into a wall of text; show the first three and count the rest.
  function shortChains(chains) {
    if (!chains || !chains.length) return '—';
    if (chains.length <= 3) return esc(chains.join(', '));
    return esc(chains.slice(0, 3).join(', ')) + ' <span class="muted">+' + (chains.length - 3) + ' more</span>';
  }

  // ---- header facts ----
  document.getElementById('meta').innerHTML =
    '<strong>' + R.board_size + ' protocols ranked</strong> · ' +
    R.watchlist_size + ' watchlist · ' + R.early_size + ' early finds<br>' +
    'Snapshot ' + esc(R.as_of) + ' · floor ' + money(R.floor_usd) + ' TVL · model ' + esc(R.model_version);
  document.getElementById('wl-count').textContent = String(R.watchlist_size);
  document.getElementById('tab-note').textContent = 'Model ' + R.model_version + ' · values are implied, not prices';
  document.getElementById('src').textContent = 'Source: ' + R.source + '. Snapshot as of ' + R.as_of + '.';
  document.getElementById('global-median').textContent = '×' + R.global_median.toFixed(2);

  // ---- comparables table: the model's multiples, with their evidence ----
  document.getElementById('comp-rows').innerHTML = R.comparables.map(function (c) {
    return '<tr><td>' + esc(c.category) + '</td>' +
      '<td class="num">' + c.comparables + '</td>' +
      '<td class="num">' + (c.category_median == null ? '—' : '×' + c.category_median.toFixed(2)) + '</td>' +
      '<td class="num">' + (c.category_spread ? '×' + c.category_spread.toFixed(2) : '—') + '</td>' +
      '<td class="num"><strong>×' + c.multiple.toFixed(2) + '</strong></td></tr>';
  }).join('');

  // ---- filter options ----
  var cats = {}, chains = {};
  rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  function fillSelect(id, values) {
    var el = document.getElementById(id);
    Object.keys(values).sort().forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v; el.appendChild(o);
    });
  }
  fillSelect('cat', cats);
  fillSelect('chain', chains);

  // ---- hash state ----
  function readHash() {
    var s = {};
    location.hash.slice(1).split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv[0]) s[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return s;
  }
  function writeHash(patch) {
    var s = readHash();
    Object.keys(patch).forEach(function (k) {
      if (patch[k]) s[k] = patch[k]; else delete s[k];
    });
    var h = Object.keys(s).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(s[k]); }).join('&');
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }

  var qEl = document.getElementById('q');
  var catEl = document.getElementById('cat');
  var chainEl = document.getElementById('chain');
  var sortEl = document.getElementById('sort');
  var watchEl = document.getElementById('watch');
  var rowsEl = document.getElementById('rows');
  var countEl = document.getElementById('count');
  var emptyEl = document.getElementById('empty');
  var detailEl = document.getElementById('detail');

  function state() {
    var h = readHash();
    return {
      view: h.view === 'live' ? 'live' : 'board',
      q: (h.q || qEl.value || '').toLowerCase(),
      cat: h.cat || catEl.value || '',
      chain: h.chain || chainEl.value || '',
      sort: h.sort || sortEl.value || 'rank',
      watch: h.watch === '1' || watchEl.checked,
      detail: h.detail || ''
    };
  }

  function filtered() {
    var st = state();
    var list = rows.filter(function (r) {
      if (st.watch && !r.on_watchlist) return false;
      if (st.cat && r.category !== st.cat) return false;
      if (st.chain && r.chains.indexOf(st.chain) < 0) return false;
      if (st.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(st.q) < 0) return false;
      return true;
    });
    if (st.sort === 'tvl') list.sort(function (a, b) { return b.tvl_usd - a.tvl_usd; });
    else if (st.sort === 'growth') list.sort(function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); });
    else if (st.sort === 'age') list.sort(function (a, b) { return (b.age_days || 0) - (a.age_days || 0); });
    else list.sort(function (a, b) { return a.rank - b.rank; });
    return { list: list, st: st };
  }

  function rowHtml(r) {
    var badge = r.on_watchlist
      ? '<span class="badge watch">WATCHLIST</span>'
      : '<span class="badge">EARLY</span>';
    var w = Math.max(2, Math.round(100 * r.implied_value_usd / maxImplied));
    return '<tr data-slug="' + esc(r.slug) + '"' + (state().detail === r.slug ? ' class="selected"' : '') + '>' +
      '<td class="num">' + r.rank + '</td>' +
      '<td><span class="name">' + esc(r.name) + '</span>' + badge +
      '<br><span class="slug">' + esc(r.slug) + '</span></td>' +
      '<td>' + esc(r.category || '—') + '</td>' +
      '<td>' + shortChains(r.chains) + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num">' + pct(r.change_7d) + '</td>' +
      '<td class="num">' + age(r.age_days) + '</td>' +
      '<td class="num"><strong>' + money(r.implied_value_usd) + '</strong>' +
      '<div class="bar"><i style="width:' + w + '%"></i></div></td></tr>';
  }

  function renderBoard() {
    var f = filtered();
    rowsEl.innerHTML = f.list.map(rowHtml).join('');
    countEl.textContent = f.list.length + ' of ' + rows.length + ' rows';
    emptyEl.hidden = f.list.length > 0;
  }

  function renderLive() {
    var el = document.getElementById('live-rows');
    el.innerHTML = R.live.map(function (p) {
      return '<tr><td><span class="name">' + esc(p.name) + '</span><br><span class="slug">' + esc(p.slug) + '</span></td>' +
        '<td>' + esc(p.category || '—') + '</td>' +
        '<td>' + shortChains(p.chains) + '</td>' +
        '<td class="num">' + money(p.tvl_usd) + '</td>' +
        '<td class="num"><strong>' + money(p.mcap_usd) + '</strong></td>' +
        '<td class="num">' + pct(p.change_7d) + '</td></tr>';
    }).join('');
  }

  function renderDetail() {
    var st = state();
    if (!st.detail) { detailEl.hidden = true; detailEl.innerHTML = ''; return; }
    var r = null;
    rows.forEach(function (x) { if (x.slug === st.detail) r = x; });
    if (!r) { detailEl.hidden = true; detailEl.innerHTML = ''; return; }
    var steps = r.farm_steps.map(function (s) {
      return '<li>' + esc(s) + '</li>';
    }).join('');
    detailEl.innerHTML =
      '<button class="close-btn" type="button" id="close-detail">Close ✕</button>' +
      '<h2>' + esc(r.name) + ' <span class="slug">#' + r.rank + ' · ' + esc(r.slug) + '</span></h2>' +
      '<div class="facts"><span>Category <strong>' + esc(r.category || '—') + '</strong></span>' +
      '<span>Chains <strong>' + shortChains(r.chains) + '</strong></span>' +
      '<span>TVL <strong>' + money(r.tvl_usd) + '</strong></span>' +
      '<span>7-day <strong>' + (r.change_7d == null ? '—' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</strong></span>' +
      '<span>Listed <strong>' + esc(r.listed_at || 'unknown') + '</strong></span>' +
      '<span>Token <strong>none recorded</strong></span></div>' +
      '<h3>Model breakdown — implied value ' + money(r.implied_value_usd) + '</h3>' +
      '<div class="model-grid">' +
      '<div class="model-cell"><div class="k">Category multiple — ' + esc(r.category || 'uncategorised') + '</div><div class="v">×' + r.category_multiple.toFixed(2) + '</div>' +
      '<div class="s">Median mcap/TVL of ' + r.category_comparables + ' live token' + (r.category_comparables === 1 ? '' : 's') +
      ' in this category' + (r.category_median == null ? ', none — global median ×' + R.global_median.toFixed(2) + ' applies' : ' (×' + r.category_median.toFixed(2) + '), pulled toward the global ×' + R.global_median.toFixed(2)) +
      (r.category_spread ? '; their spread is ×' + r.category_spread.toFixed(2) + ', so the pull is stronger' : '') + '</div></div>' +
      '<div class="model-cell"><div class="k">TVL (base)</div><div class="v">' + money(r.tvl_usd) + '</div></div>' +
      '<div class="model-cell"><div class="k">Growth multiplier</div><div class="v">×' + r.growth_multiplier.toFixed(2) + '</div></div>' +
      '<div class="model-cell"><div class="k">Age multiplier</div><div class="v">×' + r.age_multiplier.toFixed(2) + '</div></div>' +
      '<div class="model-cell"><div class="k">Chain multiplier</div><div class="v">×' + r.chain_multiplier.toFixed(2) + '</div></div>' +
      '<div class="model-cell"><div class="k">Drop multiplier</div><div class="v">×' + r.drop_multiplier.toFixed(2) + '</div></div>' +
      '</div>' +
      '<h3>How to farm it</h3><ol>' + steps + '</ol>' +
      '<p class="note">This protocol records no token. That is what its DefiLlama record says — ' +
      'not proof it has none, and no promise a token ever comes. Farm only with money you can lose.</p>';
    detailEl.hidden = false;
    document.getElementById('close-detail').addEventListener('click', function () {
      writeHash({ detail: '' });
      render();
    });
  }

  function render() {
    var st = state();
    var live = st.view === 'live';
    document.getElementById('tab-board').classList.toggle('active', !live);
    document.getElementById('tab-live').classList.toggle('active', live);
    document.getElementById('board-wrap').hidden = live || !!st.detail;
    document.querySelector('.controls').style.display = live ? 'none' : 'flex';
    document.getElementById('live-wrap').hidden = !live;
    if (live) renderLive();
    else { renderBoard(); renderDetail(); }
  }

  // ---- events ----
  document.getElementById('tab-board').addEventListener('click', function () { writeHash({ view: '', detail: '' }); render(); });
  document.getElementById('tab-live').addEventListener('click', function () { writeHash({ view: 'live', detail: '' }); render(); });
  qEl.addEventListener('input', function () { writeHash({ q: qEl.value }); renderBoard(); });
  catEl.addEventListener('change', function () { writeHash({ cat: catEl.value }); renderBoard(); });
  chainEl.addEventListener('change', function () { writeHash({ chain: chainEl.value }); renderBoard(); });
  sortEl.addEventListener('change', function () { writeHash({ sort: sortEl.value }); renderBoard(); });
  watchEl.addEventListener('change', function () { writeHash({ watch: watchEl.checked ? '1' : '' }); renderBoard(); });
  rowsEl.addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-slug]');
    if (!tr) return;
    writeHash({ detail: tr.getAttribute('data-slug') });
    render();
  });
  window.addEventListener('hashchange', render);

  // ---- apply the hash on load ----
  var h0 = readHash();
  if (h0.q) qEl.value = h0.q;
  if (h0.cat) catEl.value = h0.cat;
  if (h0.chain) chainEl.value = h0.chain;
  if (h0.sort) sortEl.value = h0.sort;
  if (h0.watch === '1') watchEl.checked = true;
  render();
})();
