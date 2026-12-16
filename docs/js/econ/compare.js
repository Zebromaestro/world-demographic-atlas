/* Economics explorer: compare up to eight economies */
(function (A) {
  const E = A.E, d3 = window.d3;
  const PRESETS = [
    ['Communist-ruled today', ['CHN', 'VNM', 'LAO', 'CUB', 'PRK']],
    ['After the Soviet Union', ['RUS', 'UKR', 'BLR', 'POL', 'EST', 'KAZ']],
    ['Poland and Ukraine', ['POL', 'UKR']],
    ['China and India', ['CHN', 'IND']],
    ['Venezuela and neighbours', ['VEN', 'COL', 'CHL', 'BRA']],
    ['Nordics and the US', ['SWE', 'DNK', 'NOR', 'FIN', 'USA']],
    ['Asian tigers', ['KOR', 'TWN', 'SGP', 'HKG']],
    ['Biggest economies', ['USA', 'CHN', 'IND', 'JPN', 'DEU', 'RUS']],
    ['Rich and emerging', ['WLD', 'ADV', 'EMD', 'EUU']]
  ];
  const SNAP = [['gdp_usd', 2025], ['gdppc', 2025], ['growth', 2025], ['infl', 2025], ['unemp', 2025], ['gov_exp', 2025], ['gov_debt', 2025], ['trade', 2025], ['ca', 2025], ['mkt', 2025], ['dem', 2025], ['gini', 2025], ['pov3', 2025]];
  const TRENDS = [['gdppc', 1980], ['growth', 1980], ['gov_debt', 1990], ['gov_exp', 1990], ['mkt', 1950], ['infl', 1990]];
  let lastSt = null;

  A.renderCompare = async function (root) {
    const st = Object.assign({ ind: 'gdppc', from: 1990, log: false }, lastSt || {});
    const q = A.qs;
    if (q.c) { const l = q.c.toUpperCase().split(',').filter(i => A.ents[i]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8); if (l.length) { A.compare = l; A.saveCompare(); } }
    if (q.ind && A.ind[q.ind]) st.ind = q.ind;
    if (A.qint('from', 1820, 2020)) st.from = A.qint('from', 1820, 2020);
    if (q.log != null) st.log = q.log === '1';
    lastSt = st;
    const sync = () => A.setQS({ c: A.compare.join(','), ind: st.ind, from: st.from, log: st.log ? 1 : null });
    const pr = (a, b) => `aria-pressed="${a === b}"`;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Compare economies</h1>
      <p class="lede muted">Pick up to eight countries or groups and line them up on any indicator. Your selection is remembered on this device. For divided countries and other natural experiments, see the <a href="#systems">Systems page</a>.</p>
      <div class="row" id="k-chips" style="margin:14px 0 10px"></div>
      <div class="row">
        <label class="sr" for="k-add">Add a country</label>
        <select id="k-add"><option value="">+ Add a country or group</option>${A.entOptions('', true)}</select>
        <span class="muted small">Presets:</span>
        ${PRESETS.map((p, i) => `<button class="btn" type="button" data-p="${i}">${A.esc(p[0])}</button>`).join('')}
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="row" style="margin-bottom:10px">
        <label class="sr" for="k-ind">Indicator</label><select id="k-ind">${A.indOptions(st.ind)}</select>
        <div class="seg" role="group" aria-label="Range" id="k-from">${[[1900, 'From 1900'], [1950, 'From 1950'], [1990, 'From 1990'], [2010, 'From 2010']].map(f => `<button type="button" data-f="${f[0]}" ${pr(st.from, f[0])}>${f[1]}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Scale" id="k-scale"><button type="button" data-s="lin" ${pr(st.log, false)}>Linear</button><button type="button" data-s="log" ${pr(st.log, true)}>Log</button></div>
      </div>
      <h2 id="k-title" style="font-size:24px"></h2>
      <div id="k-chart"></div>
      ${E.tierKey({ hist: true })}
      <p class="cap" id="k-src"></p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Snapshot</h2>
      <p class="intro">Latest values up to 2025 (year shown when older). • marks IMF estimates.</p>
      <div class="tablewrap"><table id="k-snap"></table></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Six trends side by side</h2>
      <div class="grid g3" id="k-trends"></div>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    let data = {};

    async function load() {
      const got = await Promise.all(A.compare.map(i => E.loadCountry(i).catch(() => null)));
      data = {}; got.forEach((c, k) => { if (c) data[A.compare[k]] = c; });
    }
    function chips() {
      $('k-chips').innerHTML = A.compare.map((iso, i) => `<span class="chip"><i style="background:${A.CAT[i]}"></i>${A.esc(A.name(iso))}<button type="button" aria-label="Remove ${A.esc(A.name(iso))}" data-rm="${iso}">×</button></span>`).join('') || '<span class="muted">Add a country to start.</span>';
      $('k-chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { A.compare = A.compare.filter(x => x !== b.dataset.rm); A.saveCompare(); await redraw(); });
    }
    function series(ind, from) {
      return A.compare.filter(i => data[i] && data[i].s[ind]).map((iso, k) => ({ name: A.name(iso), color: A.CAT[A.compare.indexOf(iso)], pts: A.pts(data[iso].s[ind], from), tierFn: y => A.tier(ind, y, iso) }));
    }
    function main() {
      const m = A.ind[st.ind];
      const from = Math.max(st.from, m.y0);
      $('k-title').textContent = A.labelU(st.ind);
      const ser = series(st.ind, from);
      const missing = A.compare.filter(i => !(data[i] && data[i].s[st.ind]));
      if (!ser.length) { $('k-chart').innerHTML = '<p class="muted">No data for these places on this indicator.</p>'; }
      else A.lineChart($('k-chart'), {
        height: 380, series: ser, endLabels: true, log: st.log && !['div0'].includes(m.scale) && ser.every(s => s.pts.every(p => p[1] > 0)), fmt: E.fmtAx(st.ind),
        tierInd: st.ind, projLabel: 'IMF forecast', yMin0: !(m.fmt === 'spct'), refLine: m.fmt === 'spct' ? 0 : null, x: [from, m.y1]
      });
      $('k-src').innerHTML = `${A.esc(m.desc || '')} Source: ${A.srcLinks(m.src)}.` + (missing.length ? ` No data for ${missing.map(A.name).map(A.esc).join(', ')}.` : '') + (m.kind === 'imf' ? ' Dashed lines are IMF estimates and forecasts, which start after each country’s latest reported year.' : '');
    }
    function snap() {
      const cols = A.compare.filter(i => data[i]);
      $('k-snap').innerHTML = `<thead><tr><th>Indicator</th>${cols.map(i => `<th class="n"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${A.CAT[A.compare.indexOf(i)]};margin-right:6px"></span>${A.esc(A.name(i))}</th>`).join('')}</tr></thead><tbody>` +
        SNAP.map(([ind, y]) => `<tr><td>${A.esc(A.ind[ind].label)} <small class="muted">${A.esc(A.ind[ind].unit)}</small></td>${cols.map(i => { const r = A.latest(data[i].s[ind], y, 12); return `<td class="n">${r ? A.esc(A.fmt(ind, r.v, true)) + (A.tier(ind, r.y, i) === 'proj' ? ' <span class="muted">•</span>' : '') + (r.y !== y ? ` <small class="muted">${r.y}</small>` : '') : '–'}</td>`; }).join('')}</tr>`).join('') +
        `<tr><td>History</td>${cols.map(i => `<td class="n">${E.sysChip(i) || '–'}</td>`).join('')}</tr></tbody>`;
    }
    function trends() {
      $('k-trends').innerHTML = TRENDS.map(([ind]) => `<div><h3>${A.esc(A.ind[ind].label)}</h3><div id="kt-${ind}"></div><p class="cap">${A.esc(A.ind[ind].unit)}</p></div>`).join('');
      TRENDS.forEach(([ind, from]) => {
        const ser = series(ind, from);
        if (!ser.length) { $('kt-' + ind).innerHTML = '<p class="muted small">No data.</p>'; return; }
        const m = A.ind[ind];
        A.lineChart($('kt-' + ind), { height: 220, series: ser, fmt: E.fmtAx(ind), tierInd: ind, projLabel: 'IMF', yMin0: m.fmt !== 'spct', refLine: m.fmt === 'spct' ? 0 : null, log: ind === 'gdppc', x: [from, m.y1] });
      });
    }
    async function redraw() { sync(); chips(); await load(); main(); snap(); trends(); }
    $('k-add').onchange = async e => { const v = e.target.value; e.target.value = ''; if (!v || A.compare.includes(v)) return; A.compare.push(v); if (A.compare.length > 8) A.compare.shift(); A.saveCompare(); await redraw(); };
    root.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { A.compare = PRESETS[+b.dataset.p][1].filter(i => A.ents[i]); A.saveCompare(); await redraw(); });
    $('k-ind').onchange = e => { st.ind = e.target.value; const m = A.ind[st.ind]; if (m.kind === 'mpd' && st.from > 1950) st.from = 1950; sync(); main(); };
    root.querySelectorAll('#k-from button').forEach(b => b.onclick = () => { st.from = +b.dataset.f; root.querySelectorAll('#k-from button').forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); main(); });
    root.querySelectorAll('#k-scale button').forEach(b => b.onclick = () => { st.log = b.dataset.s === 'log'; root.querySelectorAll('#k-scale button').forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); main(); });
    await redraw();
  };
})(window.A);
