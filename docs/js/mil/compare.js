/* Military & Security explorer: compare up to eight countries */
(function (A) {
  const M = A.M;
  const PRESETS = [
    ['UN Security Council permanent members', ['USA', 'CHN', 'RUS', 'GBR', 'FRA']],
    ['India and Pakistan', ['IND', 'PAK']],
    ['The two Koreas', ['KOR', 'PRK']],
    ['Russia and Ukraine', ['RUS', 'UKR']],
    ['China and its neighbours', ['CHN', 'JPN', 'KOR', 'TWN', 'IND', 'VNM']],
    ['Middle East', ['ISR', 'IRN', 'SAU', 'TUR', 'EGY', 'ARE']],
    ['NATO’s eastern flank', ['POL', 'EST', 'LVA', 'LTU', 'FIN', 'ROU']],
    ['Largest European militaries', ['GBR', 'FRA', 'DEU', 'ITA', 'POL', 'ESP']],
    ['Nuclear-armed Asia', ['CHN', 'IND', 'PAK', 'PRK']]
  ];
  const ROWS = [ // [label, getter(country file, inv row), format, tier]
    ['Power score (default weights)', (c, r, inv) => r.raw ? M.score(inv, r.raw, inv.weights, 'log').v : null, v => v.toFixed(1), 'mod'],
    ['Military spending, latest', c => (A.latest(c.s.milex_usd, 2025, 5) || {}).v, M.usd, 'obs'],
    ['Share of GDP', c => (A.latest(c.s.milex_gdp, 2025, 5) || {}).v, v => M.pct(v), 'obs'],
    ['Share of government spending', c => (A.latest(c.s.milex_gov, 2025, 5) || {}).v, v => M.pct(v), 'obs'],
    ['Per person', c => (A.latest(c.s.milex_pc, 2025, 5) || {}).v, v => A.fmt('milex_pc', v), 'obs'],
    ['NATO core defence, 2026e (% of GDP)', c => c.snap.nato26, v => M.pct(v, 2), 'obs'],
    ['Active personnel', c => c.snap.active, A.big, 'est'],
    ['Reserves', c => c.snap.reserve, A.big, 'est'],
    ['Paramilitary', c => c.snap.para, A.big, 'est'],
    ['Active per 1,000 people', c => c.snap.active_pk, v => v.toFixed(1), 'est'],
    ['Military aircraft, all types', c => c.snap.air_total, M.n, 'est'],
    ['Combat aircraft', c => c.snap.air_combat, M.n, 'est'],
    ['Stealth fighters', c => c.snap.stealth, M.n, 'est'],
    ['Combat aircraft on order or planned', c => c.snap.air_combat_ord, M.n, 'est'],
    ['Tankers', c => c.snap.air_tanker, M.n, 'est'],
    ['Helicopters', c => c.snap.air_heli, M.n, 'est'],
    ['Aircraft carriers (catapult or ski-jump)', c => c.snap.cv_large, M.n, 'est'],
    ['Destroyers', c => c.snap.destroyers, M.n, 'est'],
    ['Frigates', c => c.snap.frigates, M.n, 'est'],
    ['Major surface warships', c => c.snap.surface, M.n, 'est'],
    ['Submarines', c => c.snap.subs, M.n, 'est'],
    ['Tanks', c => c.snap.tanks, M.n, 'est'],
    ['Nuclear warheads', c => c.snap.warheads, M.n, 'est'],
    ['Strategic capabilities (of 11)', c => c.snap.caps, M.n, 'est'],
    ['Military satellites', c => c.snap.milsat, M.n, 'est'],
    ['Arms exports 2021–2025 (TIV, millions)', c => sum5(c.s.arms_exp), M.n, 'obs'],
    ['Arms imports 2021–2025 (TIV, millions)', c => sum5(c.s.arms_imp), M.n, 'obs'],
    ['Arms sales of top-100 companies, 2025', c => c.snap.arms_rev, M.usd, 'obs'],
    ['Ships built, 2025 (gross tonnes)', c => A.at(c.s.ship_gt, 2025), A.big, 'obs'],
    ['Merchant fleet (ships)', c => c.snap.merchant, M.n, 'obs'],
    ['Deaths in organised violence, 2025', c => A.at(c.s.deaths, 2025), M.n, 'est'],
    ['Alliances', c => ((A.ents[c.iso] || {}).pacts || []).length ? 1 : null, (v, c) => M.pactChips(c.iso), null]
  ];
  function sum5(o) { if (!o) return null; let t = 0, n = 0; for (let y = 2021; y <= 2025; y++) { const v = A.at(o, y); if (v != null) { t += v; n++; } } return n ? t : null; }
  let lastSt = null;

  A.renderCompare = async function (root) {
    const st = Object.assign({ ind: 'milex_usd', from: 1990, log: false }, lastSt || {});
    const q = A.qs;
    if (q.c) { const l = q.c.toUpperCase().split(',').filter(i => A.ents[i]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8); if (l.length) { A.compare = l; A.saveCompare(); } }
    A.compare = A.compare.filter(i => A.ents[i]);
    if (q.ind && A.ind[q.ind] && !A.ind[q.ind].snap) st.ind = q.ind;
    if (A.qint('from', 1960, 2020)) st.from = A.qint('from', 1960, 2020);
    if (q.log != null) st.log = q.log === '1';
    lastSt = st;
    const inv = await M.inv();
    const sync = () => A.setQS({ c: A.compare.join(','), ind: st.ind, from: st.from, log: st.log ? 1 : null });
    const pr = (a, b) => `aria-pressed="${a === b}"`;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Compare countries</h1>
      <p class="lede muted">Pick up to eight countries and line them up: budgets over time, then forces, fleets, nuclear weapons, industry and conflict side by side. Your selection is remembered on this device.</p>
      <div class="row" id="k-chips" style="margin:14px 0 10px"></div>
      <div class="row">
        <label class="sr" for="k-add">Add a country</label>
        <select id="k-add"><option value="">+ Add a country</option>${A.entOptions('')}</select>
        <span class="muted small">Presets:</span>
        ${PRESETS.map((p, i) => `<button class="btn" type="button" data-p="${i}">${A.esc(p[0])}</button>`).join('')}
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="row" style="margin-bottom:10px">
        <label class="sr" for="k-ind">Indicator</label><select id="k-ind">${A.indOptions(st.ind, i => !i.snap)}</select>
        <div class="seg" role="group" aria-label="Range" id="k-from">${[[1960, 'From 1960'], [1990, 'From 1990'], [2010, 'From 2010']].map(f => `<button type="button" data-f="${f[0]}" ${pr(st.from, f[0])}>${f[1]}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Scale" id="k-scale"><button type="button" data-s="lin" ${pr(st.log, false)}>Linear</button><button type="button" data-s="log" ${pr(st.log, true)}>Log</button></div>
      </div>
      <h2 id="k-title" style="font-size:24px"></h2>
      <div id="k-chart"></div>
      <p class="cap" id="k-src"></p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Side by side</h2>
      <p class="intro">Latest values. Spending is the latest of the last five years; counts of people and equipment are 2025–2026 expert estimates. The largest value in each row is in bold.</p>
      <div class="tablewrap"><table id="k-snap"></table></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Air forces by origin</h2>
      <p class="intro">Combat aircraft in service, coloured by where the type was designed (FlightGlobal World Air Forces 2027).</p>
      ${M.mixKey()}
      <div id="k-mix"></div>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    let data = {};
    async function load() {
      const got = await Promise.all(A.compare.map(i => M.loadCountry(i).catch(() => null)));
      data = {}; got.forEach((c, k) => { if (c) data[A.compare[k]] = c; });
    }
    function chips() {
      $('k-chips').innerHTML = A.compare.map((iso, i) => `<span class="chip"><i style="background:${A.CAT[i]}"></i>${A.esc(A.name(iso))}<button type="button" aria-label="Remove ${A.esc(A.name(iso))}" data-rm="${iso}">×</button></span>`).join('') || '<span class="muted">Add a country to start.</span>';
      $('k-chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { A.compare = A.compare.filter(x => x !== b.dataset.rm); A.saveCompare(); await redraw(); });
    }
    function main() {
      const m = A.ind[st.ind];
      const from = Math.max(st.from, m.y0);
      $('k-title').textContent = A.labelU(st.ind);
      const ser = A.compare.filter(i => data[i] && data[i].s[st.ind]).map(iso => ({ name: A.name(iso), color: A.CAT[A.compare.indexOf(iso)], pts: A.pts(data[iso].s[st.ind], from), tierFn: () => A.tier(st.ind) })).filter(s => s.pts.length);
      const missing = A.compare.filter(i => !ser.some(s => s.name === A.name(i)));
      if (!ser.length) $('k-chart').innerHTML = '<p class="muted">No data for these countries on this indicator.</p>';
      else A.lineChart($('k-chart'), { height: 380, series: ser, endLabels: true, zones: false, log: st.log && ser.every(s => s.pts.every(p => p[1] > 0)), fmt: M.fmtAx(st.ind), x: [from, m.y1] });
      $('k-src').innerHTML = `${A.esc(m.desc || '')} Source: ${A.srcLinks(m.src)}.` + (missing.length ? ` No data for ${missing.map(A.name).map(A.esc).join(', ')}.` : '');
    }
    function snap() {
      const cols = A.compare.filter(i => data[i]);
      const body = ROWS.map(([label, get, f, t]) => {
        const vals = cols.map(i => { try { return get(data[i], inv.rows[i] || {}, inv); } catch (e) { return null; } });
        if (vals.every(v => v == null)) return '';
        const mx = t ? Math.max(...vals.filter(v => v != null)) : null;
        return `<tr><td>${A.esc(label)} ${t ? `<span class="tier ${t}" style="font-size:11px;padding:0 6px 0 4px" title="${A.esc(A.tierLabel[t])}"></span>` : ''}</td>${cols.map((i, k) => { const v = vals[k]; return `<td class="n${t ? '' : ' small'}" style="${t ? 'white-space:nowrap' : 'text-align:left;white-space:normal'}">${v == null ? '<span class="muted">–</span>' : (t && v === mx && cols.length > 1 ? '<b>' : '') + (t ? A.esc(f(v)) : f(v, data[i])) + (t && v === mx && cols.length > 1 ? '</b>' : '')}</td>`; }).join('')}</tr>`;
      }).join('');
      // fixed layout: a wide measure column and equal columns per country, so long text rows do not squeeze the numbers
      $('k-snap').style.cssText = `table-layout:fixed;width:100%;min-width:${210 + cols.length * 130}px`;
      $('k-snap').innerHTML = `<thead><tr><th style="width:210px">Measure</th>${cols.map(i => `<th class="n"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${A.CAT[A.compare.indexOf(i)]};margin-right:6px"></span>${A.esc(A.name(i))}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
    }
    function mix() {
      const rows = A.compare.filter(i => data[i] && data[i].air);
      $('k-mix').innerHTML = rows.length ? `<div style="display:grid;grid-template-columns:minmax(90px,22%) minmax(0,1fr) 5em;gap:8px 12px;align-items:center">${rows.map(i => { const a = data[i].air; const t = M.OKEYS.reduce((s, k) => s + (a.mix[k] || 0), 0); return `<span class="small">${A.esc(A.name(i))}</span>${M.mixBar(a.mix, A.name(i))}<span class="small n" style="text-align:right">${M.n(t)}</span>`; }).join('')}</div>` : '<p class="muted small">No air force data for these countries.</p>';
    }
    async function redraw() { sync(); chips(); await load(); main(); snap(); mix(); }
    $('k-add').onchange = async e => { const v = e.target.value; e.target.value = ''; if (!v || A.compare.includes(v)) return; A.compare.push(v); if (A.compare.length > 8) A.compare.shift(); A.saveCompare(); await redraw(); };
    root.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { A.compare = PRESETS[+b.dataset.p][1].filter(i => A.ents[i]); A.saveCompare(); await redraw(); });
    $('k-ind').onchange = e => { st.ind = e.target.value; sync(); main(); };
    root.querySelectorAll('#k-from button').forEach(b => b.onclick = () => { st.from = +b.dataset.f; root.querySelectorAll('#k-from button').forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); main(); });
    root.querySelectorAll('#k-scale button').forEach(b => b.onclick = () => { st.log = b.dataset.s === 'log'; root.querySelectorAll('#k-scale button').forEach(x => x.setAttribute('aria-pressed', x === b)); sync(); main(); });
    await redraw();
  };
})(window.A);
