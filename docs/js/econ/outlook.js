/* Economics explorer: Outlook (where economies are heading, IMF forecasts to 2031) and Sources */
(function (A) {
  const E = A.E;
  const REGS = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'];
  const BIG = [['CHN', 'var(--c8)'], ['USA', 'var(--c1)'], ['IND', 'var(--c3)'], ['EUU', 'var(--c2)'], ['JPN', 'var(--c5)'], ['RUS', 'var(--c4)']];
  const MAJOR = ['USA', 'CHN', 'JPN', 'DEU', 'IND', 'GBR', 'FRA', 'ITA', 'BRA', 'CAN', 'RUS', 'KOR', 'MEX', 'IDN', 'TUR', 'SAU'];
  const pct = v => v == null ? '–' : A.signed(v, 1) + '%';
  const pc0 = v => v == null ? '–' : Math.round(v) + '%';
  const pc1 = v => v == null ? '–' : v.toFixed(1) + '%';
  const n0 = v => v == null ? '–' : String(Math.round(v));

  A.renderOutlook = async function (root) {
    const [OL, pop, share] = await Promise.all([E.outlook(), E.popMap(), E.loadMap('ppp_share')]);
    const popOf = iso => { const p = A.mval(pop, iso, 2025); return p ? p.v : 0; };
    const W = OL.WLD || {};
    const sh = iso => OL[iso] || {};
    const yN = A.meta.weo.last_year;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <div class="kicker">Outlook to ${yN}</div>
      <h1>Where economies are heading</h1>
      <p class="lede">The IMF expects the world economy to grow about ${W.g_next != null ? W.g_next.toFixed(1) : '3'}% a year in 2026–${yN}, much as in the decade before. China’s share of world output is forecast to go from ${pc1(sh('CHN').share25)} to ${pc1(sh('CHN').share31)}, India’s from ${pc1(sh('IND').share25)} to ${pc1(sh('IND').share31)} and the United States’ from ${pc1(sh('USA').share25)} to ${pc1(sh('USA').share31)} (at purchasing power parity). Forecasts are the IMF’s, from the ${A.esc(A.meta.weo.edition)} World Economic Outlook, and are often revised.</p>
      <div class="tabs" role="navigation" aria-label="Sections">
        <a href="#" data-go="o-share">Shares of world output</a><a href="#" data-go="o-fast">Fastest growth</a><a href="#" data-go="o-conv">Catching up</a><a href="#" data-go="o-debt">Debt</a><a href="#" data-go="o-sys">Systems on the move</a><a href="#" data-go="o-people">People and growth</a><a href="#" data-go="o-table">Every country</a>
      </div>
    </div></div>

    <section class="band" id="o-share"><div class="wrap">
      <h2>Who makes the world’s output</h2>
      <p class="intro">Share of world GDP at purchasing power parity, 1980–${yN}. Solid lines are reported data, dashed lines IMF estimates and forecasts.</p>
      <div id="o-sharech"></div>
      ${E.tierKey()}
      <p class="cap">Source: ${A.srcLinks(['imf'])}. PPP shares compare what economies produce at the same prices; at market exchange rates the United States’ share is larger and China’s smaller (see GDP in US dollars on the <a href="#explore?ind=gdp_usd">map</a>).</p>
    </div></section>

    <section class="band sec" id="o-fast"><div class="wrap">
      <h2>Fastest and slowest growth ahead</h2>
      <p class="intro">IMF forecasts of average real growth in 2026–${yN}, for countries of at least one million people. ${A.tierChip('proj')}</p>
      <div class="row" style="margin-bottom:10px"><div class="seg" role="group" aria-label="Measure" id="o-fm"><button type="button" data-m="g_next" aria-pressed="true">Total GDP</button><button type="button" data-m="gpc_next" aria-pressed="false">GDP per person</button></div></div>
      <div class="grid g2"><div><h3>Fastest</h3><div id="o-fast1"></div></div><div><h3>Slowest</h3><div id="o-fast2"></div></div></div>
      <p class="cap" id="o-fastcap"></p>
    </div></section>

    <section class="band sec" id="o-conv"><div class="wrap">
      <h2>Are poorer countries catching up?</h2>
      <p class="intro">Each bubble is a country: across, GDP per person in 2025 (log scale); up, the IMF’s forecast of growth in GDP per person to ${yN}. Countries above the trend line are forecast to grow faster than others at their income level. Colours show the history of communist rule.</p>
      <div id="o-convch"></div>
      <div class="keyrow">${Object.values(E.SYS).map(s => `<span><i class="box" style="background:${s.color}"></i>${A.esc(s.label)}</span>`).join('')}</div>
      <p class="cap" id="o-convcap"></p>
    </div></section>

    <section class="band sec" id="o-debt"><div class="wrap">
      <h2>Government debt: where it is heading</h2>
      <p class="intro">General government gross debt, % of GDP, in 2025 and the IMF’s forecast for ${yN}. ${A.tierChip('proj')}</p>
      <div class="grid g2"><div><h3>Largest rises</h3><div id="o-debt1" class="widev"></div></div><div><h3>Largest falls</h3><div id="o-debt2" class="widev"></div></div></div>
      <h3 style="margin-top:18px">The largest economies</h3>
      <div class="tablewrap"><table id="o-debtt"></table></div>
      <p class="cap">Source: ${A.srcLinks(['imf'])}. Countries of at least one million people. Debt depends on deficits, interest rates and growth; the IMF assumes current policies continue.</p>
    </div></section>

    <section class="band sec" id="o-sys"><div class="wrap">
      <h2>Systems on the move, 2015–2025</h2>
      <p class="intro">The biggest changes in the market–state score over the last ten years (0 = the state owns virtually all capital, 100 = secure private property and little state ownership), with the change in V-Dem’s electoral democracy index for context. ${A.tierChip('mod')}</p>
      <div class="grid g2"><div><h3>Towards markets</h3><div id="o-sys1" class="widev"></div></div><div><h3>Towards state control</h3><div id="o-sys2" class="widev"></div></div></div>
      <p class="cap">Market–state score: this site’s average of two V-Dem expert ratings (private ownership and property rights); changes of a few points are within the ratings’ margin of error. Source: ${A.srcLinks(['vdem'])}.</p>
    </div></section>

    <section class="band sec" id="o-people"><div class="wrap">
      <h2>People and growth</h2>
      <p class="intro">Across, the UN’s projected change in people of working age (15–64) from 2025 to 2050; up, the IMF’s growth forecast for 2026–${yN}. A shrinking workforce makes growth harder unless each worker produces more.</p>
      <div id="o-peoplech"></div>
      <p class="cap" id="o-peoplecap"></p>
    </div></section>

    <section class="band sec" id="o-table"><div class="wrap">
      <h2>Every country’s direction</h2>
      <p class="intro">Past and expected change on the main measures. Click a column to sort and a row to open the country profile.</p>
      <div class="row" style="margin-bottom:10px">
        <label class="sr" for="o-reg">Region</label><select id="o-reg"><option value="">All regions</option>${REGS.map(r => `<option>${A.esc(r)}</option>`).join('')}</select>
        <label class="sr" for="o-sysf">History</label><select id="o-sysf"><option value="">Any history</option>${Object.keys(E.SYS).map(k => `<option value="${k}">${A.esc(E.SYS[k].label)}</option>`).join('')}</select>
      </div>
      <div class="tablewrap"><table class="rank" id="o-tab"></table></div>
      <p class="cap">GDP per person: IMF 2025, PPP, constant 2021 international dollars. Growth: average real GDP growth, IMF (2015–2024 mostly reported data; 2026–${yN} forecast). Debt and inflation: IMF. Market–state score and democracy: V-Dem v16 (${A.tierChip('mod')} and ${A.tierChip('rate')}). Working-age people: UN World Population Prospects 2024, medium projection.</p>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('.tabs a').forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); });
    const countries = A.meta.countries.filter(c => OL[c.iso]);
    const big1m = countries.filter(c => popOf(c.iso) >= 1e6);

    /* shares of world output */
    A.lineChart($('o-sharech'), {
      height: 320, endLabels: true, fmt: v => v.toFixed(v < 10 ? 1 : 0) + '%', x: [1980, yN], tierInd: 'ppp_share', tierO: 2025, projLabel: 'IMF forecast',
      series: BIG.map(([iso, color]) => ({ name: A.name(iso).replace(' (IMF)', ''), color, pts: share.v[iso] ? share.v[iso].map((v, i) => [share.y0 + i, v]).filter(p => p[1] != null) : [], tierFn: y => A.tier('ppp_share', y, iso) }))
    });

    /* fastest growth */
    const fastBars = m => {
      const rows = big1m.filter(c => OL[c.iso][m] != null).map(c => ({ iso: c.iso, name: c.name, v: OL[c.iso][m] })).sort((a, b) => b.v - a.v);
      const max = Math.max(Math.abs(rows[0].v), Math.abs(rows[rows.length - 1].v));
      $('o-fast1').innerHTML = A.barsHTML(rows.slice(0, 15).map(r => Object.assign(r, { color: (E.SYS[E.sysOf(r.iso)] || E.SYS.never).color })), { fmt: v => pct(v), max });
      $('o-fast2').innerHTML = A.barsHTML(rows.slice(-15).reverse().map(r => Object.assign(r, { color: (E.SYS[E.sysOf(r.iso)] || E.SYS.never).color })), { fmt: v => pct(v), max });
      A.bindIsoLinks($('o-fast1')); A.bindIsoLinks($('o-fast2'));
      const now = rows.filter(r => E.sysOf(r.iso) === 'now'), inTop = rows.slice(0, 30).filter(r => E.sysOf(r.iso) === 'former').length;
      $('o-fastcap').innerHTML = `${m === 'g_next' ? 'Average real GDP growth, % a year, 2026–' + yN : 'Growth of real GDP per person (PPP), % a year, 2025–' + yN}. Bars are coloured by history of communist rule. Of the ${rows.length} countries ranked, ${inTop} of the fastest 30 were once communist-ruled; the communist-ruled countries with IMF forecasts rank ${now.map(r => `${A.esc(A.name(r.iso))} ${rows.indexOf(r) + 1}`).join(', ') || '–'} (Cuba and North Korea have no IMF data). Source: ${A.srcLinks(['imf'])}.`;
      A.exportable($('o-fast1').parentElement.parentElement, { title: 'IMF growth forecast 2026-' + yN, csv: () => [['iso3', 'country', m === 'g_next' ? 'average real GDP growth 2026-' + yN + ' (%)' : 'real GDP per person growth 2025-' + yN + ' (% a year)', 'status']].concat(rows.map(r => [r.iso, r.name, +r.v.toFixed(2), 'IMF forecast'])) });
    };
    root.querySelectorAll('#o-fm button').forEach(b => b.onclick = () => { root.querySelectorAll('#o-fm button').forEach(x => x.setAttribute('aria-pressed', x === b)); fastBars(b.dataset.m); });
    fastBars('g_next');

    /* convergence */
    const usa = OL.USA || {};
    const conv = countries.filter(c => OL[c.iso].gdppc25 != null && OL[c.iso].gpc_next != null);
    A.scatter($('o-convch'), {
      height: 460, logx: true, trend: true, xLabel: 'GDP per person 2025 (PPP $)', yLabel: 'Growth per person to ' + yN + ' (% a year)',
      allX: conv.map(c => OL[c.iso].gdppc25), allY: conv.map(c => OL[c.iso].gpc_next),
      points: () => conv.map(c => ({ iso: c.iso, name: c.name, reg: c.sys, x: OL[c.iso].gdppc25, y: OL[c.iso].gpc_next, s: popOf(c.iso) })),
      fx: (v, s) => s ? '$' + A.bigAx(v) : A.fmt('gdppc', v), fy: v => pct(v), hl: ['CHN', 'IND', 'USA', 'VNM', 'LAO', 'DEU', 'NGA', 'BRA', 'RUS'],
      color: d => (E.SYS[d.reg] || E.SYS.never).color, foot: d => (E.SYS[d.reg] || {}).label + ' · IMF forecast'
    });
    const poorer = conv.filter(c => c.iso !== 'USA' && OL[c.iso].gdppc25 < (usa.gdppc25 || Infinity));
    const faster = poorer.filter(c => OL[c.iso].gpc_next > (usa.gpc_next || 0));
    const r = A.corr(conv.map(c => [Math.log(OL[c.iso].gdppc25), OL[c.iso].gpc_next]));
    const half = d3.median(conv, c => OL[c.iso].gdppc25);
    const mpoor = d3.median(conv.filter(c => OL[c.iso].gdppc25 < half), c => OL[c.iso].gpc_next), mrich = d3.median(conv.filter(c => OL[c.iso].gdppc25 >= half), c => OL[c.iso].gpc_next);
    $('o-convcap').innerHTML = `Of ${poorer.length} countries poorer than the United States, ${faster.length} are forecast to grow faster per person (US: ${pct(usa.gpc_next)} a year), so they would close part of the gap. The median forecast is ${pct(mpoor)} a year for the poorer half of countries and ${pct(mrich)} for the richer half; the correlation between income (log) and forecast growth is ${r == null ? '–' : r.toFixed(2)}. ${A.tierChip('proj')} Source: ${A.srcLinks(['imf'])}; population: UN WPP 2024.`;

    /* debt */
    const dRows = big1m.filter(c => OL[c.iso].debt25 != null && OL[c.iso].debt31 != null).map(c => ({ iso: c.iso, name: c.name, v: OL[c.iso].debt31 - OL[c.iso].debt25, a: OL[c.iso].debt25, b: OL[c.iso].debt31 })).sort((a, b) => b.v - a.v);
    const dmax = Math.max(Math.abs(dRows[0].v), Math.abs(dRows[dRows.length - 1].v));
    const dfmt = (v, rr) => `${A.signed(v, 0)} pts (${Math.round(rr.a)}% → ${Math.round(rr.b)}%)`;
    const up = dRows.slice(0, 12).map(x => Object.assign({}, x, { color: 'var(--c2)' })), dn = dRows.slice(-12).reverse().map(x => Object.assign({}, x, { color: 'var(--c1)' }));
    $('o-debt1').innerHTML = A.barsHTML(up, { fmt: dfmt, max: dmax });
    $('o-debt2').innerHTML = A.barsHTML(dn, { fmt: dfmt, max: dmax });
    A.bindIsoLinks($('o-debt1')); A.bindIsoLinks($('o-debt2'));
    const mj = MAJOR.filter(i => OL[i] && OL[i].debt25 != null);
    $('o-debtt').innerHTML = `<thead><tr><th>Country</th><th class="n">2025</th><th class="n">${yN} (IMF)</th><th class="n">Change</th><th class="n">Budget balance 2026–${yN}</th></tr></thead><tbody>` +
      mj.map(i => { const o = OL[i]; return `<tr class="click" data-iso="${i}"><td>${A.esc(A.name(i))} ${E.sysChip(i, true)}</td><td class="n">${pc0(o.debt25)}</td><td class="n"><b>${pc0(o.debt31)}</b></td><td class="n">${o.debt31 != null ? A.signed(o.debt31 - o.debt25, 0) + ' pts' : '–'}</td><td class="n">${o.bal_next != null ? A.signed(o.bal_next, 1) + '% of GDP a year' : '–'}</td></tr>`; }).join('') + '</tbody>';
    A.bindIsoLinks($('o-debtt'));
    A.exportable($('o-debt').querySelector('.wrap'), { title: 'Government debt 2025 and IMF forecast', csv: () => [['iso3', 'country', 'debt 2025 (% of GDP)', 'debt ' + yN + ' (% of GDP, IMF forecast)', 'change (points)']].concat(dRows.map(x => [x.iso, x.name, +x.a.toFixed(1), +x.b.toFixed(1), +x.v.toFixed(1)])) });

    /* system direction */
    const sRows = countries.filter(c => OL[c.iso].mkt15 != null && OL[c.iso].mkt25 != null).map(c => ({ iso: c.iso, name: c.name, v: OL[c.iso].mkt25 - OL[c.iso].mkt15, a: OL[c.iso].mkt15, b: OL[c.iso].mkt25, d: OL[c.iso].dem15 != null && OL[c.iso].dem25 != null ? OL[c.iso].dem25 - OL[c.iso].dem15 : null })).sort((a, b) => b.v - a.v);
    const smax = Math.max(Math.abs(sRows[0].v), Math.abs(sRows[sRows.length - 1].v));
    const sfmt = (v, rr) => `${A.signed(v, 0)} (${Math.round(rr.a)} → ${Math.round(rr.b)})${rr.d != null ? ' · democracy ' + (Math.round(rr.d) === 0 ? '±0' : A.signed(rr.d, 0)) : ''}`;
    const su = sRows.slice(0, 12).filter(x => x.v > 0), sd = sRows.slice(-12).reverse().filter(x => x.v < 0);
    $('o-sys1').innerHTML = A.barsHTML(su.map(x => Object.assign(x, { color: 'var(--c6)' })), { fmt: sfmt, max: smax });
    $('o-sys2').innerHTML = A.barsHTML(sd.map(x => Object.assign(x, { color: 'var(--c8)' })), { fmt: sfmt, max: smax });
    A.bindIsoLinks($('o-sys1')); A.bindIsoLinks($('o-sys2'));
    A.exportable($('o-sys').querySelector('.wrap'), { title: 'Market-state score change 2015-2025', source: 'V-Dem v16; market-state score averaged by this site (model result)', csv: () => [['iso3', 'country', 'market-state score 2015', 'market-state score 2025', 'change', 'electoral democracy change 2015-2025 (x100)']].concat(sRows.map(x => [x.iso, x.name, +x.a.toFixed(1), +x.b.toFixed(1), +x.v.toFixed(1), x.d == null ? '' : +x.d.toFixed(1)])) });

    /* people and growth */
    const pp = countries.filter(c => OL[c.iso].wa_chg != null && OL[c.iso].g_next != null && popOf(c.iso) >= 1e6);
    A.scatter($('o-peoplech'), {
      height: 420, trend: true, xLabel: 'Working-age people, change 2025–2050 (%)', yLabel: 'GDP growth 2026–' + yN + ' (% a year)',
      allX: pp.map(c => OL[c.iso].wa_chg), allY: pp.map(c => OL[c.iso].g_next),
      points: () => pp.map(c => ({ iso: c.iso, name: c.name, reg: c.sys, x: OL[c.iso].wa_chg, y: OL[c.iso].g_next, s: popOf(c.iso) })),
      fx: v => A.signed(v, 0) + '%', fy: v => pct(v), hl: ['CHN', 'IND', 'USA', 'JPN', 'NGA', 'KOR', 'VNM', 'DEU', 'ETH'],
      color: d => (E.SYS[d.reg] || E.SYS.never).color, foot: d => (E.SYS[d.reg] || {}).label + ' · UN projection and IMF forecast'
    });
    const shrink = pp.filter(c => OL[c.iso].wa_chg < 0);
    const rp = A.corr(pp.map(c => [OL[c.iso].wa_chg, OL[c.iso].g_next]));
    $('o-peoplecap').innerHTML = `${shrink.length} of these ${pp.length} countries are projected to have fewer people of working age in 2050 than in 2025, among them ${['CHN', 'JPN', 'KOR', 'DEU', 'RUS', 'ITA', 'VNM', 'CUB'].filter(i => shrink.some(c => c.iso === i)).map(A.name).join(', ')}. Correlation between workforce change and forecast growth: ${rp == null ? '–' : rp.toFixed(2)}. Sources: UN World Population Prospects 2024 (medium projection, from the <a href="../demographics/">Demographics</a> explorer); ${A.srcLinks(['imf'])}.`;

    /* every country */
    const COLS = [
      ['name', 'Country', null], ['gdppc25', 'GDP per person 2025', v => A.fmt('gdppc', v)], ['g_past', 'Growth 2015–24', pct], ['g_next', 'Growth 2026–' + String(yN).slice(2), pct],
      ['debt31', 'Debt 2025 → ' + yN, null], ['infl31', 'Inflation 2025 → ' + yN, null], ['mkt25', 'Market–state 2015 → 2025', null], ['dem25', 'Democracy 2015 → 2025', null], ['wa_chg', 'Working-age 2025–50', v => A.signed(v, 0) + '%']
    ];
    const ts = { sort: COLS.some(c => c[0] === A.qs.sort) ? A.qs.sort : 'gdppc25', dir: A.qs.dir === 'asc' ? 1 : -1, reg: REGS.includes(A.qs.reg) ? A.qs.reg : '', sys: E.SYS[A.qs.sys] ? A.qs.sys : '' };
    $('o-reg').value = ts.reg; $('o-sysf').value = ts.sys;
    const pair = (a, b, f) => a == null && b == null ? '–' : `${a == null ? '–' : f(a)} → <b>${b == null ? '–' : f(b)}</b>`;
    function table() {
      const rows = countries.filter(c => (!ts.reg || c.reg === ts.reg) && (!ts.sys || c.sys === ts.sys)).map(c => Object.assign({ iso: c.iso, name: c.name }, OL[c.iso]));
      // columns showing "from → to" sort on the later value
      if (ts.sort !== 'name') rows.sort((a, b) => { const x = a[ts.sort], y = b[ts.sort]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return ts.dir === -1 ? y - x : x - y; });
      else rows.sort((a, b) => ts.dir === -1 ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
      $('o-tab').innerHTML = `<thead><tr>${COLS.map(c => `<th class="${c[0] === 'name' ? '' : 'n'} sortable" data-k="${c[0]}" aria-sort="${ts.sort === c[0] ? (ts.dir === -1 ? 'descending' : 'ascending') : 'none'}">${A.esc(c[1])}${ts.sort === c[0] ? (ts.dir === -1 ? ' ▾' : ' ▴') : ''}</th>`).join('')}</tr></thead><tbody>` +
        rows.map(o => `<tr class="click" data-iso="${o.iso}"><td>${A.esc(o.name)} ${E.sysChip(o.iso, true)}</td><td class="n">${o.gdppc25 != null ? A.esc(A.fmt('gdppc', o.gdppc25)) : '–'}</td><td class="n">${pct(o.g_past)}</td><td class="n">${pct(o.g_next)}</td><td class="n">${pair(o.debt25, o.debt31, pc0)}</td><td class="n">${pair(o.infl25, o.infl31, v => A.fmt('infl', v))}</td><td class="n">${pair(o.mkt15, o.mkt25, n0)}</td><td class="n">${pair(o.dem15, o.dem25, n0)}</td><td class="n">${o.wa_chg != null ? A.signed(o.wa_chg, 0) + '%' : '–'}</td></tr>`).join('') + '</tbody>';
      $('o-tab').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (ts.sort === k) ts.dir = -ts.dir; else { ts.sort = k; ts.dir = k === 'name' ? 1 : -1; } save(); table(); });
      A.bindIsoLinks($('o-tab'));
      table.rows = rows;
    }
    const save = () => A.setQS({ sort: ts.sort === 'gdppc25' ? null : ts.sort, dir: ts.dir === 1 ? 'asc' : null, reg: ts.reg || null, sys: ts.sys || null });
    $('o-reg').onchange = e => { ts.reg = e.target.value; save(); table(); };
    $('o-sysf').onchange = e => { ts.sys = e.target.value; save(); table(); };
    table();
    A.exportable($('o-tab').parentElement, {
      title: 'Every country’s direction', source: 'IMF WEO ' + A.meta.weo.edition + '; V-Dem v16; UN WPP 2024',
      csv: () => [['iso3', 'country', 'GDP per person 2025 (PPP, 2021 int$)', 'growth 2015-2024 (% a year)', 'growth 2026-' + yN + ' (% a year, IMF forecast)', 'debt 2025 (% of GDP)', 'debt ' + yN + ' (% of GDP, IMF forecast)', 'inflation 2025 (%)', 'inflation ' + yN + ' (%, IMF forecast)', 'market-state score 2015 (model result)', 'market-state score 2025 (model result)', 'electoral democracy 2015 (x100)', 'electoral democracy 2025 (x100)', 'working-age population change 2025-2050 (%, UN projection)']]
        .concat(table.rows.map(o => [o.iso, o.name, o.gdppc25, o.g_past, o.g_next, o.debt25, o.debt31, o.infl25, o.infl31, o.mkt15, o.mkt25, o.dem15, o.dem25, o.wa_chg].map(v => v == null ? '' : (typeof v === 'number' ? +v.toFixed(2) : v))))
    });
    if (A.qs.sort || A.qs.reg || A.qs.sys) setTimeout(() => $('o-table').scrollIntoView(), 50);
  };

  /* ---------------- sources and methods ---------------- */
  A.renderSources = async function (root) {
    const S = A.src;
    const uses = {
      imf: 'GDP, growth, GDP per person, shares of world output, inflation, government revenue, spending, balance and debt, current account, investment and saving, 1980–2031 (estimates and forecasts after each country’s last reported year)',
      wdi: 'Unemployment, labour force, self-employment, tax revenue, military spending, trade, exports, foreign investment, credit, new businesses, R&D, high-tech exports, resource rents, structure of output and jobs, inequality and poverty; GDP per person for the few places the IMF does not cover',
      vdem: 'State ownership of the economy, property rights, electoral democracy, rule of law and corruption ratings, 1900–2025; the market–state score is built from two of them',
      mpd: 'GDP per person in the long run (1820–2022) for the Systems page and country profiles',
      fariss: 'GDP per person estimates for East and West Germany, 1950–1990',
      factbook: 'Text facts on each country profile: economic overview, industries, agricultural products, exports and imports by partner and commodity',
      rule: 'Dates of communist party rule and of socialist-oriented (“national democratic”) states',
      wpp: 'Population (bubble sizes, shares under communist rule after 1950) and people of working age to 2050'
    };
    const P = A.meta.polities.slice().sort((a, b) => a.seg[0][0] - b.seg[0][0]);
    root.innerHTML = `
    <div class="hero band"><div class="wrap"><h1>Sources and methods</h1><p class="lede muted">Everything in the Economics explorer comes from free, public datasets. Nothing is invented: where data do not exist, the explorer shows a gap. It takes no side between economic systems; it shows the data and says where they are uncertain.</p></div></div>
    <div class="band"><div class="wrap">
      <h2>Five kinds of numbers</h2>
      <div class="grid g3" style="margin-top:12px">
        <div class="card"><p>${A.tierChip('obs')}</p><p class="small">Figures reported by national statistics offices and compiled by the IMF or the World Bank, up to the last year each country has reported (the IMF records this year for every country and series). Solid lines.</p></div>
        <div class="card"><p>${A.tierChip('proj')}</p><p class="small">IMF staff estimates for recent years a country has not yet reported, and IMF forecasts to ${A.meta.weo.last_year} (World Economic Outlook, ${A.esc(A.meta.weo.edition)}). Forecasts assume current policies and are revised twice a year. Dashed lines and a blue background.</p></div>
        <div class="card"><p>${A.tierChip('hist')}</p><p class="small">Reconstructions of the past by economic historians: the Maddison Project (GDP per person before 1950, and for countries such as the Soviet Union, North Korea and Cuba whose official figures were unreliable) and model-based estimates for East and West Germany. Dotted lines.</p></div>
        <div class="card"><p>${A.tierChip('rate')}</p><p class="small">V-Dem’s ratings, which aggregate the judgements of several country experts per country and year with a statistical model. They come with error margins; differences of a few points are not meaningful.</p></div>
        <div class="card"><p>${A.tierChip('mod')}</p><p class="small">This site’s own calculations: the market–state score, the share of the world’s people under communist rule, growth averages, indexes and correlations. Each is explained where it is shown.</p></div>
      </div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Datasets</h2>
      <div class="scroll"><table class="stack srcs-table"><thead><tr><th>Dataset</th><th>Publisher</th><th>Used for</th><th>Licence</th><th>Links</th></tr></thead><tbody>
      ${Object.keys(uses).filter(k => S[k]).map(k => `<tr><td class="rh">${A.esc(S[k].name)}</td><td data-l="Publisher">${A.esc(S[k].org)}</td><td class="small" data-l="Used for">${A.esc(uses[k])}</td><td data-l="Licence">${A.esc(S[k].license || '')}${S[k].terms ? ` (<a href="${A.esc(S[k].terms)}" target="_blank" rel="noopener">terms</a>)` : ''}</td><td class="small" data-l="Links"><a href="${A.esc(S[k].url)}" target="_blank" rel="noopener">publisher</a>${S[k].via ? ` · <a href="${A.esc(S[k].via)}" target="_blank" rel="noopener">copy used</a>` : ''}${S[k].file ? ` · <a href="${A.esc(S[k].file)}" target="_blank" rel="noopener">file</a>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="cap">${Object.keys(S).filter(k => S[k].cite).map(k => A.esc(S[k].cite)).join(' ')} Files on this site derived from V-Dem (the market–state score, ownership, property rights, democracy, rule of law and corruption series) are shared under the same CC BY-SA 4.0 licence. Charts use <a href="https://d3js.org" target="_blank" rel="noopener">D3</a> (ISC licence) and <a href="https://github.com/topojson/topojson-client" target="_blank" rel="noopener">topojson-client</a> (ISC).</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Indicators</h2>
      <div class="scroll"><table class="stack"><thead><tr><th>Indicator</th><th>Unit</th><th>Years</th><th>Kind</th><th>Source and definition</th></tr></thead><tbody>
      ${A.meta.ind.map(i => `<tr><td class="rh">${A.esc(i.label)}</td><td class="small" data-l="Unit">${A.esc(i.unit)}</td><td class="num small" data-l="Years">${i.y0}–${i.y1}</td><td class="small" data-l="Kind">${A.tierChip(i.kind === 'vdem' ? 'rate' : i.kind === 'mod' ? 'mod' : i.kind === 'mpd' ? 'hist' : 'obs')}${i.kind === 'imf' ? ' ' + A.tierChip('proj') : ''}</td><td class="small" data-l="Source">${A.esc(i.desc || '')} ${A.srcLinks(i.src)}</td></tr>`).join('')}
      </tbody></table></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Methods and caveats</h2>
      <div class="grid g2">
        <div><h3>The market–state score</h3><p class="small">The average of two V-Dem ratings rescaled to 0–100: state ownership of the economy (v2clstown, 0–4, higher = less state ownership) and property rights (v2xcl_prpty, 0–1). It measures who owns and controls capital, the dividing line between communist and capitalist economies. It does not measure taxes, welfare spending, regulation or trade policy, which are separate indicators. A Nordic welfare state and a low-tax economy can both score high.</p>
        <h3>Communist party rule</h3><p class="small">A country counts as communist-ruled in the years when a party that called itself communist (or Marxist–Leninist) held power in a one-party state, following Wikipedia’s List of communist states (dates checked 15 December 2026). Socialist-oriented “national democratic” states that Soviet writers saw as moving towards socialism are shown separately. Countries are grouped as communist-ruled today (${P.filter(p => p.seg.some(s => s[1] == null && s[2] === 'ml')).map(p => A.esc(p.name)).join(', ')}), formerly communist-ruled, or never. Present-day borders are used, so East Germany is part of Germany and South Yemen part of Yemen (shown as “part”).</p>
        <h3>Forecasts</h3><p class="small">IMF forecasts are central projections that assume current policies and no new shocks. Past forecasts have often missed turning points; use them as the IMF’s view of the direction, not as facts. The site marks every value after each country’s last reported year as an IMF estimate or forecast.</p></div>
        <div><h3>Prices and comparability</h3><p class="small">GDP per person is shown at purchasing power parity (constant 2021 international dollars, IMF), which adjusts for price differences. Maddison figures use 2011 international dollars and are not directly comparable with IMF figures. GDP in US dollars uses market exchange rates.</p>
        <h3>Gaps</h3><p class="small">The IMF has no data for Cuba and North Korea, and World Bank series are irregular. Maps and rankings show the latest value from up to 10 earlier years, always with its year. Missing countries are grey.</p>
        <h3>The World Factbook</h3><p class="small">The CIA stopped publishing the World Factbook in February 2026. Text facts on the country profiles come from its final edition, so most date from 2023–2024 and are marked with the year the Factbook gives.</p>
        <h3>Other indices</h3><p class="small">The Fraser Institute’s <a href="https://efotw.org/" target="_blank" rel="noopener">Economic Freedom of the World</a> and the Heritage Foundation’s <a href="https://www.heritage.org/index/" target="_blank" rel="noopener">Index of Economic Freedom</a> are widely used measures of market orientation. They are not copied here because their publishers ask that their data be downloaded from their own sites.</p></div>
      </div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Communist and socialist-oriented states, 1917–today</h2>
      <div class="scroll"><table class="stack"><thead><tr><th>State</th><th>Years</th><th>Kind</th><th>Today part of</th></tr></thead><tbody>
      ${P.map(p => `<tr><td class="rh">${A.esc(p.name)}</td><td class="num small" data-l="Years">${p.seg.map(s => `${s[0]}–${s[1] == null ? 'today' : s[1]}`).join(', ')}</td><td class="small" data-l="Kind">${p.seg.map(s => s[2] === 'nd' ? 'Socialist-oriented state' : 'Communist party rule').filter((v, i, a) => a.indexOf(v) === i).join(', then ')}</td><td class="small" data-l="Today">${p.isos.map(i => A.esc(A.name(i))).join(', ')}${p.part ? ' (part)' : ''}${p.note ? `<br><span class="muted">${A.esc(p.note)}</span>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="cap">Source: <a href="${A.esc(S.rule.url)}" target="_blank" rel="noopener">Wikipedia, List of communist states</a> (CC BY-SA 4.0). States that lasted under two years are left out.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Economic turning points</h2>
      <p class="intro">The policy changes, crises and revolutions marked on charts and country profiles. Each links to its source.</p>
      <div class="events">${A.meta.events.slice().sort((a, b) => a.y - b.y).map(E.eventHTML).join('')}</div>
    </div></div>`;
  };
})(window.A);
