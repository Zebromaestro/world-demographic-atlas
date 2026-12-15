/* Economics explorer: country profile, a factbook page for one economy */
(function (A) {
  const E = A.E, d3 = window.d3;

  /* direction card: where a measure is heading, without calling it good or bad */
  function dirCard(title, from, to, fmt, words, thr, sub) {
    if (from == null || to == null) return '';
    const d = to - from, flat = Math.abs(d) < thr;
    const arrow = flat ? '→' : d > 0 ? '↗' : '↘';
    const w = flat ? words[2] : d > 0 ? words[0] : words[1];
    return `<div class="dir ${flat ? 'flat' : d > 0 ? 'up' : 'down'}"><div class="k">${A.esc(title)}</div><div class="v"><span class="arr" aria-hidden="true">${arrow}</span>${A.esc(w)}</div><div class="d">${sub || `${A.esc(fmt(from))} → <b>${A.esc(fmt(to))}</b>`}</div></div>`;
  }

  A.renderCountry = async function (root, iso) {
    iso = (iso || 'USA').toUpperCase();
    if (!A.ents[iso]) { root.innerHTML = `<div class="err"><h2>Unknown place</h2><p>No profile for “${A.esc(iso)}”. Try the search box.</p></div>`; return; }
    root.innerHTML = `<div class="err">Loading ${A.esc(A.name(iso))}…</div>`;
    let c, OL, gmap;
    try { [c, OL, gmap] = await Promise.all([E.loadCountry(iso), E.outlook(), E.loadMap('gdppc')]); }
    catch (e) { root.innerHTML = `<div class="err">Could not load data for ${A.esc(A.name(iso))}.</div>`; return; }
    const s = c.s, C = A.ents[iso], agg = !!C.agg, o = OL[iso] || {};
    const has = k => s[k] && (s[k].v || []).some(v => v != null);
    const L = (k, y, back) => E.latest(c, k, y, back);
    const inCompare = A.compare.includes(iso);

    // ---- headline story, built only from the data
    const parts = [];
    const gp = L('gdppc', 2025, 3);
    if (gp && !agg) {
      const ranks = A.isoList.map(i => ({ i, v: A.mval(gmap, i, gp.y) })).filter(r => r.v && r.v.y === gp.y).sort((a, b) => b.v.v - a.v.v);
      const rk = ranks.findIndex(r => r.i === iso) + 1;
      parts.push(`GDP per person of ${A.fmt('gdppc', gp.v)} in ${gp.y} at purchasing power parity${rk ? `, ${rk}${rk % 10 === 1 && rk !== 11 ? 'st' : rk % 10 === 2 && rk !== 12 ? 'nd' : rk % 10 === 3 && rk !== 13 ? 'rd' : 'th'} of ${ranks.length}` : ''}.`);
    }
    if (o.g_past != null && o.g_next != null) parts.push(`The economy grew ${o.g_past.toFixed(1)}% a year on average in 2015–2024; the IMF expects ${o.g_next.toFixed(1)}% a year in 2026–2031.`);
    else if (o.g_past != null) parts.push(`The economy grew ${o.g_past.toFixed(1)}% a year on average in 2015–2024; the IMF publishes no forecast.`);
    if (!agg) parts.push(E.ruleText(c));
    const sys = E.sysOf(iso);
    const meta = [C.reg, C.sub, C.inc ? C.inc + ' (World Bank)' : ''].filter(Boolean).map(A.esc).join(' · ');

    const stat = (label, ind, y, back, extra) => {
      if (!has(ind)) return '';
      const r = L(ind, y, back); if (!r) return '';
      const t = A.tier(ind, r.y, iso);
      return `<div class="stat"><div class="k">${A.esc(label)}</div><div class="v">${A.esc(A.fmt(ind, r.v, true))}</div><div class="d">${r.y}${t === 'proj' ? ' · IMF estimate' : ''}${extra || ''}</div></div>`;
    };
    const SECS = [['s-dir', 'Direction'], ['s-sys', 'Economic system'], ['s-out', 'Output'], ['s-jobs', 'Prices and jobs'], ['s-gov', 'Government'], ['s-trade', 'Trade and investment'], ['s-str', 'Structure'], ['s-ineq', 'Inequality'], ['s-fb', 'Factbook'], ['s-ev', 'Turning points']];
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <div class="ctitle"><div>
        <div class="kicker">${meta || 'Group of economies'} ${sys ? E.sysChip(iso) : ''}</div>
        <h1>${A.esc(c.name)}</h1>
        <p class="lede">${A.esc(parts.join(' '))}</p>
      </div>
      <div class="row">
        <label class="sr" for="c-switch">Switch country</label>
        <select id="c-switch">${E.ctyOptions(iso)}</select>
        <button type="button" class="btn" id="c-cmp">${inCompare ? '✓ In comparison' : '+ Compare'}</button>
        ${agg ? '' : `<a class="btn ghost" href="../demographics/#country-${iso.toLowerCase()}">Demographics ↗</a>`}
      </div></div>
      <div class="stats" style="margin-top:18px">
        ${stat('GDP', 'gdp_usd', 2025, 3, ' · current US$')}
        ${stat('GDP per person (PPP)', 'gdppc', 2025, 3)}
        ${stat('Real growth', 'growth', 2025, 3)}
        ${stat('Inflation', 'infl', 2025, 3)}
        ${stat('Unemployment', 'unemp', 2025, 5)}
        ${stat('Government debt', 'gov_debt', 2025, 3, ' · % of GDP')}
        ${stat('Market–state score', 'mkt', 2025, 3, ' · 0 state, 100 market')}
        ${!has('gdppc') && has('gdppc_long') ? stat('GDP per person (Maddison)', 'gdppc_long', 2022, 30) : ''}
      </div>
      <p class="tiny muted" style="margin-top:10px">${A.tierChip('obs')} ${A.tierChip('proj')} IMF World Economic Outlook (October 2026), World Bank, V-Dem and Maddison Project data. Every chart marks reported data, IMF estimates and forecasts.</p>
    </div></div>
    <nav class="subnav scroll" aria-label="Sections"><div class="wrap">${SECS.map(x => `<a href="#" data-go="${x[0]}">${x[1]}</a>`).join('')}</div></nav>

    <section class="band" id="s-dir"><div class="wrap">
      <h2>Where ${A.esc(c.name)} is heading</h2>
      <p class="intro muted">Recent trends and IMF forecasts. Arrows show direction only: rising debt or a falling market–state score is not labelled good or bad.</p>
      <div class="dirgrid" id="c-dir"></div>
    </div></section>

    <section class="band sec" id="s-sys"><div class="wrap">
      <h2>Economic system</h2>
      <p class="intro">${A.esc(E.ruleText(c))} The market–state score averages two V-Dem expert ratings: how much of the economy the state owns or controls, and how secure private property is. 0 means the state owns virtually everything; 100 means very little state ownership and secure property. It measures who owns capital, not how large the welfare state is: see government spending for that.</p>
      <div class="grid g2">
        <div><h3>Ownership and property</h3><div id="c-mkt"></div><p class="cap">V-Dem v16 expert ratings, 1900–2025 (${A.tierChip('rate')}); market–state score is this site’s average of the two (${A.tierChip('mod')}). Red shading: communist party rule. Markers are turning points.</p></div>
        <div><h3>Democracy, rule of law and corruption</h3><div id="c-dem"></div><p class="cap">V-Dem v16 indices × 100. Communism was a political system as well as an economic one; these lines separate the two.</p></div>
      </div>
      <p class="small" id="c-sysrank"></p>
    </div></section>

    <section class="band sec" id="s-out"><div class="wrap">
      <h2>Output and income</h2>
      <div class="grid g2">
        <div><h3>GDP per person</h3><div id="c-gdppc"></div>${E.tierKey()}<p class="cap">Real GDP per person at purchasing power parity, constant 2021 international dollars (${E.srcOf('gdppc')}).</p></div>
        <div><h3>Real growth</h3><div id="c-growth"></div><p class="cap">Annual change in real GDP, % (IMF). Dashed after the latest reported year.</p></div>
        <div><h3>Two centuries of GDP per person</h3><div id="c-long"></div>${E.tierKey({ proj: false, hist: true, rule: true })}<p class="cap">Maddison Project Database 2023, 2011 international dollars, log scale. Use for history; levels differ from the IMF series.</p></div>
        <div><h3>Size of the economy</h3><div id="c-size"></div><p class="cap">Share of world GDP at purchasing power parity, % (IMF).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-jobs"><div class="wrap">
      <h2>Prices and jobs</h2>
      <div class="grid g2">
        <div><h3>Inflation</h3><div id="c-infl"></div><p class="cap">Average annual change in consumer prices, % (IMF). Very high years are cut off at the top; hover for values.</p></div>
        <div><h3>Unemployment</h3><div id="c-unemp"></div><p class="cap">% of the labour force, total and ages 15–24 (ILO modelled estimates via the World Bank).</p></div>
        <div><h3>Who works</h3><div id="c-lfp"></div><p class="cap">Labour force participation (% of people 15+) and self-employed (% of employment), ILO modelled estimates.</p></div>
        <div><h3>Jobs by sector</h3><div id="c-emp"></div><p class="cap">% of employment in agriculture, industry and services (ILO modelled estimates).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-gov"><div class="wrap">
      <h2>Government</h2>
      <div class="grid g2">
        <div><h3>Spending and revenue</h3><div id="c-govx"></div><p class="cap">General government, % of GDP (IMF).</p></div>
        <div><h3>Debt</h3><div id="c-debt"></div><p class="cap">General government gross debt, % of GDP (IMF).</p></div>
        <div><h3>Budget balance</h3><div id="c-bal"></div><p class="cap">Net lending (+) or borrowing (−), % of GDP (IMF).</p></div>
        <div><h3>Taxes and the military</h3><div id="c-tax"></div><p class="cap">Central government tax revenue and military spending, % of GDP (World Bank, SIPRI).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-trade"><div class="wrap">
      <h2>Trade and investment</h2>
      <div class="grid g2">
        <div><h3>Openness to trade</h3><div id="c-trade"></div><p class="cap">Exports plus imports, and exports alone, % of GDP (World Bank).</p></div>
        <div><h3>Current account</h3><div id="c-ca"></div><p class="cap">Balance with the rest of the world, % of GDP (IMF).</p></div>
        <div><h3>Investment and savings</h3><div id="c-inv"></div><p class="cap">Gross capital formation and gross national savings, % of GDP (IMF).</p></div>
        <div><h3>Foreign investment and private credit</h3><div id="c-fdi"></div><p class="cap">Net inflows of foreign direct investment and bank credit to the private sector, % of GDP (World Bank).</p></div>
        <div><h3>Innovation</h3><div id="c-rd"></div><p class="cap">Research and development spending (% of GDP) and high-tech exports (% of manufactured exports), World Bank.</p></div>
        <div><h3>New businesses</h3><div id="c-biz"></div><p class="cap">New limited companies registered per 1,000 people aged 15–64 (World Bank).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-str"><div class="wrap">
      <h2>Structure of the economy</h2>
      <div class="grid g2">
        <div><h3>Output by sector</h3><div id="c-va"></div><p class="cap">Value added, % of GDP (World Bank).</p></div>
        <div><h3>Natural resources</h3><div id="c-rents"></div><p class="cap">Rents from oil, gas, coal, minerals and forests, % of GDP (World Bank).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-ineq"><div class="wrap">
      <h2>Inequality and poverty</h2>
      <div class="grid g2">
        <div><h3>Income inequality</h3><div id="c-gini"></div><p class="cap">Gini index, 0 = everyone equal, 100 = one person has everything (World Bank, from household surveys).</p></div>
        <div><h3>Top and bottom</h3><div id="c-shares"></div><p class="cap">Income or consumption share of the richest 10% and the poorest 20% (World Bank).</p></div>
        <div><h3>Poverty</h3><div id="c-pov"></div><p class="cap">% of people living on less than $3.00 and $8.30 a day (2021 PPP), World Bank.</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-fb"><div class="wrap">
      <h2>Factbook</h2>
      <p class="intro">From the final edition of the CIA World Factbook (public domain), which the CIA stopped publishing in February 2026. Most figures are 2023–2024 estimates; the charts above use newer IMF and World Bank data where they differ.</p>
      <div id="c-fb"></div>
    </div></section>

    <section class="band sec" id="s-ev"><div class="wrap">
      <h2>Economic turning points</h2>
      <div class="events" id="c-ev"></div>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('.subnav a').forEach(a => a.onclick = e => { e.preventDefault(); const t = root.querySelector('#' + a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); });
    $('c-switch').onchange = e => { location.hash = 'country-' + e.target.value.toLowerCase(); };
    $('c-cmp').onclick = () => {
      const i = A.compare.indexOf(iso);
      if (i >= 0) A.compare.splice(i, 1); else { A.compare.push(iso); if (A.compare.length > 8) A.compare.shift(); }
      A.saveCompare(); $('c-cmp').textContent = A.compare.includes(iso) ? '✓ In comparison' : '+ Compare';
      A.toast(A.compare.includes(iso) ? `${c.name} added to the comparison (${A.compare.length} of 8)` : `${c.name} removed from the comparison`);
    };
    const goEv = () => { const t = $('s-ev'); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); };
    const evs = E.eventsFor(c, goEv), shade = E.ruleShade(c);

    /* chart of several indicators for this country; hides its box when there is no data */
    const COLS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c7)'];
    function chart(id, inds, opt) {
      opt = opt || {};
      const el = $(id); if (!el) return;
      const list = inds.filter(has);
      if (!list.length) { el.parentElement.hidden = true; return; }
      const series = list.map((k, i) => E.series(c, k, { color: (opt.colors || COLS)[i], name: (opt.names || {})[k], from: opt.from }));
      const imf = list.find(k => A.ind[k].kind === 'imf');
      const la = imf ? E.forecastFrom(c, imf) : null;
      A.lineChart(el, Object.assign({
        height: 260, series, endLabels: list.length > 1, fmt: E.fmtAx(list[0]), tierInd: list[0], tierO: la || null,
        projLabel: 'IMF forecast', x: opt.x
      }, opt.chart || {}));
    }
    chart('c-mkt', ['mkt', 'own', 'prop'], { names: { mkt: 'Market–state score', own: 'Private ownership', prop: 'Property rights' }, colors: ['var(--c7)', 'var(--c1)', 'var(--c3)'], chart: { y: [0, 100], shade, events: evs, zones: false } });
    chart('c-dem', ['dem', 'rol', 'corr'], { names: { dem: 'Democracy', rol: 'Rule of law', corr: 'Corruption' }, colors: ['var(--c1)', 'var(--c3)', 'var(--c8)'], chart: { y: [0, 100], shade, zones: false } });
    chart('c-gdppc', ['gdppc'], { chart: { yMin0: false } });
    chart('c-growth', ['growth'], { chart: { refLine: 0, yMin0: false } });
    // long-run chart: Maddison is sparse before 1950, so draw dots there
    if (has('gdppc_long')) {
      const pts = A.pts(s.gdppc_long, 1820);
      A.lineChart($('c-long'), { height: 260, series: [{ name: 'GDP per person (Maddison)', color: 'var(--c1)', pts, tierFn: y => y < 1950 ? 'hist' : 'obs', dots: pts.length < 60 }], log: true, logMin: 100, fmt: E.fmtAx('gdppc_long'), shade: E.ruleShade(c, 2022), events: evs, x: [Math.max(1820, pts[0][0]), 2022], tierInd: 'gdppc_long' });
    } else $('c-long').parentElement.hidden = true;
    chart('c-size', ['ppp_share'], {});
    if (has('infl')) {
      const vals = A.pts(s.infl, 1980).map(p => p[1]).sort((a, b) => a - b);
      const cap = vals.length ? Math.min(vals[vals.length - 1], Math.max(30, vals[Math.floor(vals.length * 0.9)] * 1.3)) : null;
      chart('c-infl', ['infl'], { chart: { refLine: 0, yMin0: false, y: cap != null && cap < vals[vals.length - 1] ? [Math.min(0, vals[0]), cap] : undefined } });
    } else chart('c-infl', ['infl']);
    chart('c-unemp', ['unemp', 'youth_unemp'], { names: { unemp: 'Total', youth_unemp: 'Ages 15–24' } });
    chart('c-lfp', ['lfp', 'self_emp'], { names: { lfp: 'Participation', self_emp: 'Self-employed' }, chart: { y: [0, 100] } });
    chart('c-emp', ['emp_agri', 'emp_ind', 'emp_serv'], { names: { emp_agri: 'Agriculture', emp_ind: 'Industry', emp_serv: 'Services' }, colors: ['var(--c6)', 'var(--c2)', 'var(--c1)'], chart: { y: [0, 100] } });
    chart('c-govx', ['gov_exp', 'gov_rev'], { names: { gov_exp: 'Spending', gov_rev: 'Revenue' } });
    chart('c-debt', ['gov_debt'], {});
    chart('c-bal', ['gov_bal'], { chart: { refLine: 0, yMin0: false } });
    chart('c-tax', ['tax', 'mil'], { names: { tax: 'Tax revenue', mil: 'Military spending' } });
    chart('c-trade', ['trade', 'exports'], { names: { trade: 'Trade', exports: 'Exports' } });
    chart('c-ca', ['ca'], { chart: { refLine: 0, yMin0: false } });
    chart('c-inv', ['invest', 'savings'], { names: { invest: 'Investment', savings: 'Savings' } });
    chart('c-fdi', ['fdi', 'credit'], { names: { fdi: 'FDI inflows', credit: 'Private credit' }, chart: { yMin0: false } });
    chart('c-rd', ['rd', 'hitech'], { names: { rd: 'R&D', hitech: 'High-tech exports' } });
    chart('c-biz', ['newbiz'], {});
    chart('c-va', ['va_agri', 'va_ind', 'va_manuf', 'va_serv'], { names: { va_agri: 'Agriculture', va_ind: 'Industry', va_manuf: 'Manufacturing', va_serv: 'Services' }, colors: ['var(--c6)', 'var(--c2)', 'var(--c4)', 'var(--c1)'] });
    chart('c-rents', ['rents'], {});
    chart('c-gini', ['gini'], { chart: { dots: true } });
    chart('c-shares', ['top10', 'bottom20'], { names: { top10: 'Richest 10%', bottom20: 'Poorest 20%' } });
    chart('c-pov', ['pov3', 'pov8'], { names: { pov3: 'Below $3.00 a day', pov8: 'Below $8.30 a day' } });
    root.querySelectorAll('section .grid').forEach(g => { if (![...g.children].some(ch => !ch.hidden)) g.closest('section').hidden = true; });

    // ---- direction
    const usa = gmap.v.USA || [];
    const rel = y => { const a = A.at(s.gdppc, y), u = usa[y - gmap.y0]; return a && u ? a / u * 100 : null; };
    const pct = v => v.toFixed(1) + '%';
    const cards = [
      o.g_past != null && o.g_next != null ? dirCard('Growth', o.g_past, o.g_next, pct, ['Faster', 'Slower', 'About the same'], 0.5, `${pct(o.g_past)} a year in 2015–2024 → <b>${pct(o.g_next)}</b> expected in 2026–2031`) : '',
      rel(2025) != null && rel(2031) != null && iso !== 'USA' ? dirCard('Catching up with the US?', rel(2025), rel(2031), v => v.toFixed(0) + '%', ['Closing the gap', 'Falling behind', 'Holding steady'], 1, `GDP per person ${rel(2025).toFixed(0)}% of the US level in 2025 → <b>${rel(2031).toFixed(0)}%</b> in 2031 (IMF)`) : '',
      dirCard('Government debt', o.debt25, o.debt31, v => v.toFixed(0) + '% of GDP', ['Rising', 'Falling', 'Little change'], 3),
      dirCard('Inflation', o.infl25, o.infl31, pct, ['Rising', 'Falling', 'Little change'], 1, o.infl25 != null ? `${pct(o.infl25)} in 2025 → <b>${pct(o.infl31)}</b> expected in 2031` : ''),
      dirCard('Market–state score', o.mkt15, o.mkt25, v => v.toFixed(0), ['Towards markets', 'Towards the state', 'Little change'], 3, o.mkt15 != null ? `${o.mkt15.toFixed(0)} in 2015 → <b>${o.mkt25.toFixed(0)}</b> in 2025 (V-Dem)` : ''),
      dirCard('Democracy', o.dem15, o.dem25, v => v.toFixed(0), ['More democratic', 'Less democratic', 'Little change'], 5, o.dem15 != null ? `${o.dem15.toFixed(0)} in 2015 → <b>${o.dem25.toFixed(0)}</b> in 2025 (V-Dem, 0–100)` : ''),
      o.wa_chg != null ? dirCard('People of working age (15–64)', 0, o.wa_chg, v => v, ['Growing', 'Shrinking', 'About stable'], 5, `${A.big(o.wa25)} in 2025, <b>${A.signed(o.wa_chg, 0)}%</b> by 2050 (UN projection)`) : ''
    ].filter(Boolean);
    $('c-dir').innerHTML = cards.join('') || '<p class="muted">Not enough data for this place.</p>';
    if (!cards.length) $('s-dir').hidden = true;

    // ---- position on the market-state score
    if (has('mkt')) {
      const md = await E.loadMap('mkt');
      const r = L('mkt', 2025, 0);
      if (r) {
        const all = A.isoList.map(i => (md.v[i] || [])[2025 - md.y0]).filter(v => v != null).sort((a, b) => b - a);
        const rk = all.indexOf(r.v) + 1;
        const lo = A.pts(s.mkt).reduce((a, b) => b[1] < a[1] ? b : a);
        $('c-sysrank').innerHTML = `In 2025 ${A.esc(c.name)} scores <b>${r.v.toFixed(0)}</b>, ${rk} of ${all.length} countries rated by V-Dem from the most market-led. ${lo[0] < 2025 && r.v - lo[1] >= 5 ? `Its lowest score since 1900 was ${lo[1].toFixed(0)}, in ${lo[0]}.` : ''} <a href="#systems">See every country on the Systems page</a>.`;
      }
    }

    // ---- factbook
    const fb = c.fb;
    const FBL = [['overview', 'Economic overview'], ['govtype', 'Government type'], ['industries', 'Industries'], ['agri', 'Agricultural products'], ['resources', 'Natural resources'], ['exp_com', 'Exports: commodities'], ['exp_par', 'Exports: partners'], ['imp_com', 'Imports: commodities'], ['imp_par', 'Imports: partners'], ['labor', 'Labour force'], ['gdppc', 'Real GDP per person'], ['growth', 'Real GDP growth'], ['infl', 'Inflation'], ['unemp', 'Unemployment'], ['pov', 'Population below the national poverty line'], ['budget', 'Budget'], ['taxes', 'Taxes and other revenues'], ['debt', 'Public debt'], ['extdebt', 'External debt'], ['reserves', 'Reserves of foreign exchange and gold'], ['remit', 'Remittances'], ['credit', 'Credit ratings'], ['fx', 'Exchange rate']];
    if (fb) {
      $('c-fb').innerHTML = `<dl class="fbdl">${FBL.filter(k => fb[k[0]]).map(k => `<div><dt>${A.esc(k[1])}</dt><dd>${A.esc(fb[k[0]])}</dd></div>`).join('')}</dl><p class="cap">Source: ${A.srcLinks(['factbook'])}.</p>`;
    } else $('s-fb').hidden = true;

    // ---- events
    const ev = (c.ev || []).map(k => A.meta.events[k]).filter(Boolean);
    if (ev.length) $('c-ev').innerHTML = ev.map(E.eventHTML).join('');
    else $('s-ev').hidden = true;
    root.querySelectorAll('.subnav a').forEach(a => { const t = root.querySelector('#' + a.dataset.go); if (!t || t.hidden) a.hidden = true; });
  };
})(window.A);
