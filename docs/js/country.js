/* Country / region profile */
(function (A) {
  const d3 = window.d3;
  let pyrTimer = null;
  A.stopCountry = () => { if (pyrTimer) { clearInterval(pyrTimer); pyrTimer = null; } };

  function detectShocks(c) {
    const s = c.s, out = [];
    const pop = s.pop, lex = s.lex, bir = s.births;
    for (let y = 1951; y <= A.LAST_OBS; y++) {
      const p0 = A.at(pop, y - 1), p1 = A.at(pop, y), l0 = A.at(lex, y - 1), l1 = A.at(lex, y), b0 = A.at(bir, y - 1), b1 = A.at(bir, y);
      const msgs = [];
      if (p0 && p1 && p1 / p0 - 1 <= -0.03 && p0 > 50000) msgs.push(`population fell ${((1 - p1 / p0) * 100).toFixed(1)}% (${A.big(p0)} → ${A.big(p1)})`);
      if (l0 && l1 && l0 - l1 >= 3) msgs.push(`life expectancy dropped from ${l0.toFixed(1)} to ${l1.toFixed(1)} years`);
      if (b0 && b1 && b1 / b0 - 1 <= -0.15 && b0 > 20000) msgs.push(`births fell ${((1 - b1 / b0) * 100).toFixed(0)}% (${A.big(b0)} → ${A.big(b1)})`);
      if (b0 && b1 && b1 / b0 - 1 >= 0.25 && b0 > 20000) msgs.push(`births jumped ${((b1 / b0 - 1) * 100).toFixed(0)}% (${A.big(b0)} → ${A.big(b1)})`);
      if (msgs.length) out.push({ y, msgs });
    }
    return out;
  }

  function story(c) {
    const s = c.s; const p23 = A.at(s.pop, 2023), p50 = A.at(s.pop, 1950), p2100 = A.at(s.pop, 2100);
    const all = A.pts(s.pop, 1950, 2100); const pk = all.reduce((a, b) => b[1] > a[1] ? b : a, all[0]);
    let t = `${A.bigLong(p23)} people in 2023`;
    if (p50) t += `, ${p23 >= p50 ? (p23 / p50).toFixed(1) + ' times' : Math.round((1 - p23 / p50) * 100) + '% fewer than'} ${p23 >= p50 ? 'as many as in 1950' : 'in 1950'}`;
    t += '. ';
    if (pk[0] <= A.LAST_OBS && pk[1] > p23 * 1.005) t += `The population peaked in ${pk[0]} and is projected to reach ${A.bigLong(p2100)} by 2100.`;
    else if (pk[0] < 2100) t += `Projected to peak at ${A.bigLong(pk[1])} in ${pk[0]}, then ${A.bigLong(p2100)} by 2100.`;
    else t += `Still growing in 2100 on UN projections, reaching ${A.bigLong(p2100)}.`;
    return t;
  }

  function stat(label, ind, c, y, extra) {
    const o = c.s[ind]; const r = A.latest(o, y || 2023, y ? 0 : 12); if (!r) return '';
    const v50 = A.at(o, 1950) != null ? A.at(o, 1950) : null;
    const t = A.tier(ind, r.y);
    return `<div class="stat"><div class="k">${A.esc(label)}</div><div class="v">${A.esc(A.fmt(ind, r.v, true))}</div><div class="d">${r.y}${v50 != null && r.y !== 1950 ? ` · 1950: <b>${A.esc(A.fmt(ind, v50, true))}</b>` : ''}${extra || ''}</div></div>`;
  }

  A.renderCountry = async function (root, iso) {
    iso = (iso || 'WLD').toUpperCase();
    if (!A.ents[iso]) { root.innerHTML = `<div class="err"><h2>Unknown place</h2><p>No profile for “${A.esc(iso)}”. Try the search box.</p></div>`; return; }
    root.innerHTML = `<div class="err">Loading ${A.esc(A.name(iso))}…</div>`;
    let c;
    try { c = await A.loadCountry(iso); } catch (e) { root.innerHTML = `<div class="err">Could not load data for ${A.esc(A.name(iso))}.</div>`; return; }
    const s = c.s, E = A.ents[iso], agg = !!E.agg;
    const inCompare = A.compare.includes(iso);
    const meta = [E.reg, E.sub, E.inc ? E.inc + ' (World Bank group used by the UN)' : ''].filter(Boolean).map(A.esc).join(' · ');
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <div class="ctitle"><div>
        <div class="kicker">${meta || (agg ? 'World and regional aggregate' : '')}</div>
        <h1>${A.esc(c.name)}</h1>
        <p class="lede">${A.esc(story(c))}</p>
      </div>
      <div class="row">
        <label class="sr" for="c-switch">Switch place</label>
        <select id="c-switch">${A.entOptions(iso, true)}</select>
        <button type="button" class="btn" id="c-cmp">${inCompare ? '✓ In comparison' : '+ Compare'}</button>
      </div></div>
      <div class="stats" style="margin-top:18px">
        ${stat('Population', 'pop', c, 2023)}
        ${stat('Births per woman', 'tfr', c, 2023)}
        ${stat('Life expectancy', 'lex', c, 2023)}
        ${stat('Median age', 'median_age', c, 2023)}
        ${stat('Net migration per 1,000', 'nmr', c, 2023)}
        ${stat('Urban population', 'urban', c)}
      </div>
      <p class="tiny muted" style="margin-top:10px">${A.tierChip('obs')} UN WPP 2024 estimates for 2023 and World Bank data; earlier years and projections are labelled on every chart.</p>
    </div></div>
    <nav class="subnav scroll" aria-label="Sections"><div class="wrap">
      <a href="#" data-go="s-pop">Population</a><a href="#" data-go="s-age">Age structure</a><a href="#" data-go="s-bd">Births and deaths</a><a href="#" data-go="s-health">Health</a><a href="#" data-go="s-mig">Migration</a><a href="#" data-go="s-soc">Society</a>${agg ? '' : '<a href="#" data-go="s-people">Ethnicity, religion, language</a>'}<a href="#" data-go="s-hist">History</a>
    </div></nav>

    <section class="band" id="s-pop"><div class="wrap">
      <div class="row"><h2 style="margin:0">Population over time</h2><span class="spacer"></span>
      <div class="seg" role="group" aria-label="Time range" id="c-range"><button type="button" data-r="deep" aria-pressed="false">Deep history</button><button type="button" data-r="1800" aria-pressed="true">1800–2100</button><button type="button" data-r="1950" aria-pressed="false">1950–2100</button></div></div>
      <div id="c-pop" style="margin-top:12px"></div>
      ${A.bandKey(!!s.pop_95l, !!s.pop_low)}
      <p class="cap" id="c-pop-cap"></p>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>Growth rate</h3><div id="c-growth"></div><p class="cap">Annual population change, % (UN WPP 2024). Below zero means shrinking.</p></div>
        <div><h3>Population density</h3><div id="c-dens"></div><p class="cap">People per km² of land (UN population over World Bank land area).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-age"><div class="wrap">
      <h2>Age structure</h2>
      <p class="intro">A population pyramid shows how many men and women there are at each age. Press play to watch ${A.esc(c.name)} move from the pyramid of a young, fast-growing population towards the column or inverted shape of an ageing one, from 1950 to 2100. Pick a generation to follow it up the pyramid as it ages.</p>
      ${c.pyr ? `<div class="pyr-wrap"><div>
        <div class="timebar"><span class="yr" id="p-yr"></span><button class="btn" id="p-play" type="button">▶ Play</button><span id="p-sl" style="flex:1;display:flex"></span></div>
        <div class="row" style="margin:8px 0">
          <label class="small muted" for="p-ghost">Outline</label><select id="p-ghost"><option value="">None</option><option value="1950">1950</option><option value="2023" selected>2023</option><option value="2050">2050</option><option value="2100">2100</option></select>
          <div class="seg" role="group" aria-label="Units"><button type="button" data-u="pct" aria-pressed="true">% of total</button><button type="button" data-u="abs" aria-pressed="false">People</button></div>
          <label class="small muted" for="p-speed">Speed</label><select id="p-speed"><option value="260">Slow</option><option value="130" selected>Normal</option><option value="60">Fast</option></select>
        </div>
        <div class="row" style="margin:0 0 8px">
          <label class="small muted" for="p-gen">Follow a generation</label><select id="p-gen"><option value="">None</option>${d3.range(1900, 2096, 5).map(y => `<option value="${y}">Born ${y}–${y + 4}</option>`).join('')}</select>
          <span id="p-tier"></span>
        </div>
        <div id="c-pyr"></div>
        <p class="small" id="p-gen-txt" style="min-height:1.5em;margin:6px 0 4px"></p>
        <p class="shock" id="p-ev" hidden></p>
        <p class="cap">Five-year age groups from UN WPP 2024 single-year estimates (to 2023) and medium projection (2024–2100). Projected years are drawn lighter with dashed edges; the black outline shows the comparison year; the yellow band marks the chosen generation.${agg ? '' : ` See also <a href="#tools-lookalikes?c=${iso}&y=2023&t=2023">countries that look like ${A.esc(c.name)} today</a> and <a href="#tools-dividend?c=${iso}">its demographic window</a>.`}</p>
      </div>
      <div><div class="stats" id="p-stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"></div>
        <h3 style="margin-top:18px">Children and older people</h3><div id="c-agesh"></div>
      </div></div>` : '<p class="muted">No age data available.</p>'}
    </div></section>

    <section class="band sec" id="s-bd"><div class="wrap">
      <h2>Births, deaths and the demographic transition</h2>
      <p class="intro">Every country moves from high birth and death rates to low ones. Usually deaths fall first, and the gap between the two lines is the population boom. When the lines cross, a population starts shrinking unless immigration fills the gap.</p>
      <div class="grid g2">
        <div><h3>Birth and death rates</h3><div id="c-rates"></div><p class="cap">Per 1,000 people per year (UN WPP 2024).</p></div>
        <div><h3>Births and deaths per year</h3><div id="c-bd"></div><p class="cap">Counts (UN WPP 2024).</p></div>
        <div><h3>Fertility rate</h3><div id="c-tfr"></div>${A.bandKey(!!s.tfr_95l, !!s.tfr_low)}<p class="cap">Average births per woman. About 2.1 keeps a population stable without migration (dashed reference). Before 1950: Gapminder; 1950 on: UN WPP 2024.</p></div>
        <div><h3>Sex ratio at birth</h3><div id="c-srb"></div><p class="cap">Boys born per 100 girls (UN WPP 2024). The natural ratio is about 104 to 106; much higher values usually indicate sex-selective abortion.</p></div>
        ${s.adofert ? `<div><h3>Teenage births</h3><div id="c-ado"></div><p class="cap">Births per 1,000 women aged 15–19 (World Bank, from UN WPP).</p></div>` : ''}
        ${s.contra ? `<div><h3>Contraceptive use</h3><div id="c-contra"></div><p class="cap">% of married women aged 15–49 using any method (World Bank, from surveys).</p></div>` : ''}
      </div>
    </div></section>

    <section class="band sec" id="s-health"><div class="wrap">
      <h2>Health and mortality</h2>
      <div class="grid g2">
        <div><h3>Life expectancy at birth</h3><div id="c-lex"></div><p class="cap">Years. Before 1950: Gapminder (both sexes); from 1950: UN WPP 2024 for women, men and both sexes.${s.lex_long ? ' Pre-1800 points: Riley (2005) and Clio Infra via OWID.' : ''}</p></div>
        <div><h3>Child mortality</h3><div id="c-u5"></div><p class="cap">Deaths before age 5 per 1,000 live births (Gapminder, based on UN IGME), and infant deaths before age 1 (World Bank). Log scale.</p></div>
        ${s.mmr ? `<div><h3>Maternal mortality</h3><div id="c-mmr"></div><p class="cap">Maternal deaths per 100,000 live births (World Bank, WHO-led modelled estimates).</p></div>` : ''}
        <div><h3>Women's longevity advantage</h3><div id="c-gap"></div><p class="cap">Female minus male life expectancy, years (UN WPP 2024).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-mig"><div class="wrap">
      <h2>Migration</h2>
      <p class="intro">Net migration is immigrants minus emigrants. The stock shares show how many people living here were born abroad, and how many people born here now live abroad.</p>
      <div class="grid g2">
        <div><h3>Net migration per year</h3><div id="c-mig"></div><p class="cap">People (UN WPP 2024; projection with 80% interval).</p></div>
        <div><h3>Migrant stocks</h3><div id="c-stock"></div><p class="cap">% of population (UN DESA International Migrant Stock via Gapminder, every 5 years).</p></div>
        ${(s.ref_origin || s.ref_asylum) ? `<div><h3>Refugees</h3><div id="c-ref"></div><p class="cap">Refugees originating from and hosted in ${A.esc(c.name)} (UNHCR via World Bank).</p></div>` : ''}
        ${s.remit ? `<div><h3>Remittances received</h3><div id="c-remit"></div><p class="cap">Money sent home by migrants, % of GDP (World Bank).</p></div>` : ''}
      </div>
    </div></section>

    <section class="band sec" id="s-soc"><div class="wrap">
      <h2>Cities, schooling and income</h2>
      <div class="grid g2">
        <div><h3>Urbanisation</h3><div id="c-urban"></div><p class="cap">% living in urban areas (World Bank, from UN World Urbanization Prospects; national definitions of "urban" differ).${s.urban_long ? ' Earlier points: OWID long-run series.' : ''}</p></div>
        <div><h3>Literacy and schooling</h3><div id="c-lit"></div><p class="cap">Adult literacy % (World Bank, from censuses and surveys)${s.lit_long ? ' with historical estimates (OWID)' : ''}.</p></div>
        <div><h3>Average years of schooling</h3><div id="c-school"></div><p class="cap">Adults 25+ (Lee-Lee 2016, Barro-Lee 2018, UNDP 2018, via OWID). Before 1950: historical reconstruction.</p></div>
        <div><h3>Income per person</h3><div id="c-gdp"></div><p class="cap">GDP per capita, PPP in 2021 international $ (Gapminder: Maddison Project before 1990, World Bank 1990–2024, IMF-based projections after). Log scale.</p></div>
        ${s.flfp ? `<div><h3>Women in the labour force</h3><div id="c-flfp"></div><p class="cap">% of women 15+ (World Bank, ILO modelled estimates).</p></div>` : ''}
        ${s.tert || s.sec ? `<div><h3>School enrolment</h3><div id="c-enrol"></div><p class="cap">Gross enrolment ratios, % (World Bank / UNESCO). Can exceed 100% because of over-age students.</p></div>` : ''}
      </div>
    </div></section>

    ${agg ? '' : `<section class="band sec" id="s-people"><div class="wrap">
      <h2>Ethnicity, religion and language</h2>
      <p class="intro">Self-reported identities are hard to count and politically sensitive; many censuses do not ask at all. These figures come from the CIA World Factbook, which compiles national censuses and surveys of different years (shown with each list). Treat them as approximate.</p>
      <div class="grid g3" id="c-people"></div>
    </div></section>`}

    <section class="band sec" id="s-hist"><div class="wrap">
      <h2>Historical context</h2>
      <div id="c-shocks"></div>
      <div class="events" id="c-events"></div>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = root.querySelector('#' + a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); }));
    $('c-switch').onchange = e => { location.hash = 'country-' + e.target.value.toLowerCase(); };
    $('c-cmp').onclick = () => {
      const i = A.compare.indexOf(iso);
      if (i >= 0) A.compare.splice(i, 1); else { A.compare.push(iso); if (A.compare.length > 8) A.compare.shift(); }
      A.saveCompare(); $('c-cmp').textContent = A.compare.includes(iso) ? '✓ In comparison' : '+ Compare';
    };

    // ---- population chart
    const popEl = $('c-pop');
    const hy = c.hyde ? c.hyde.y.map((y, i) => [y, c.hyde.v[i]]).filter(p => p[1] != null) : [];
    const popCh = A.lineChart(popEl, Object.assign({ height: 340, fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v), xfmt: A.yr }, A.entitySeries(c, 'pop', { from: 1800 })));
    function setRange(r) {
      let o;
      if (r === 'deep') {
        const se = A.entitySeries(c, 'pop', { from: 1800 });
        se.series[0].pts = hy.concat(se.series[0].pts);
        se.series[0].tierFn = y => y < 1950 ? 'hist' : (y <= A.LAST_OBS ? 'obs' : 'proj');
        o = Object.assign(se, { xBreaks: { d: [-10000, -1000, 1000, 1700, 1900, 2023, 2100], r: [0, .14, .3, .45, .66, .88, 1] }, xTicks: [-10000, -5000, -1000, 0, 1000, 1500, 1800, 1900, 1950, 2000, 2050, 2100], log: true, logMin: 100, x: [hy.length ? hy[0][0] : 1800, 2100] });
        $('c-pop-cap').innerHTML = `Before 1800: HYDE 3.3 (via Our World in Data), very uncertain; 1800–1949: Gapminder; from 1950: UN WPP 2024. Time axis stretched, log scale. ${hy.length ? '' : 'No HYDE estimate is available for this place.'}`;
      } else {
        o = Object.assign(A.entitySeries(c, 'pop', { from: +r }), { xBreaks: null, xTicks: null, log: false, x: [+r, 2100] });
        $('c-pop-cap').innerHTML = `1800–1949: Gapminder historical estimates; 1950–2023: UN WPP 2024 estimates; 2024–2100: UN medium projection with 80% and 95% prediction intervals and the low and high fertility variants. Sources: ${A.srcLinks(['wpp', 'gm'])}.`;
      }
      popCh.update(o);
    }
    root.querySelectorAll('#c-range button').forEach(b => b.onclick = () => { root.querySelectorAll('#c-range button').forEach(x => x.setAttribute('aria-pressed', x === b)); setRange(b.dataset.r); });
    setRange('1800');

    const L = (el, series, o) => { const e = $(el); if (!e) return; A.lineChart(e, Object.assign({ height: 250, series }, o || {})); };
    const one = (ind, name, col, from, to) => ({ name, color: col || 'var(--c1)', pts: A.pts(s[ind], from, to), tierInd: ind });
    L('c-growth', [one('growth', 'Growth rate')], { fmt: v => v.toFixed(1) + '%', yMin0: false, refLine: 0 });
    L('c-dens', [one('dens', 'Density')], { fmt: v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1) });

    // ---- pyramid
    if (c.pyr) {
      let year = A.qint('py', 1950, 2100) || 2023, ghost = 2023, pct = true, gen = A.qint('gen', 1900, 2095), speed = 130;
      if (gen != null) { gen -= gen % 5; $('p-gen').value = gen; }
      const pyr = A.pyramid($('c-pyr'), { pyr: c.pyr, year, ghost, pct: true, cohort: gen, height: 440, onDraw: (y, d) => {
        const ps = A.pyrStats(d);
        const g = (k, v, sub) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="d">${sub || ''}</div></div>`;
        $('p-stats').innerHTML = g('Population', A.esc(A.big(ps.T)), y > A.LAST_OBS ? 'projection' : 'estimate') + g('Median age', ps.med.toFixed(1), 'from 5-year groups') + g('Under 15', ps.kids.toFixed(1) + '%') + g('Aged 65+', ps.old.toFixed(1) + '%') + g('65+ per 100 aged 15–64', ps.oadr.toFixed(0)) + g('Men per 100 women', ps.sr.toFixed(0));
      } });
      const [y0, y1] = pyr.years;
      $('p-sl').innerHTML = A.slider('p-range', y0, y1, year, 'pop');
      // events and detected shocks named under the pyramid while it plays
      let caps = [];
      A.events().then(evs => {
        const mine = evs.filter(e => agg ? (iso === 'WLD' ? !e.iso.length : false) : e.iso.includes(iso)).filter(e => e.y[1] >= 1940);
        caps = mine.map(e => ({ a: e.y[0], b: e.y[1] + 2, t: `${A.yr(e.y[0])}${e.y[1] !== e.y[0] ? '–' + e.y[1] : ''}: ${e.t}` }))
          .concat(detectShocks(c).map(sh => ({ a: sh.y, b: sh.y + 1, t: `${sh.y}: ${sh.msgs[0]} (UN data)` })));
        evCap();
      }).catch(() => { });
      const evCap = () => { const on = caps.filter(e => year >= e.a && year <= e.b).slice(0, 2); $('p-ev').hidden = !on.length; $('p-ev').textContent = on.map(e => e.t).join(' · '); };
      const genTxt = () => {
        const el = $('p-gen-txt'); if (gen == null) { el.textContent = ''; return; }
        const size = yy => { const d = pyr.get(yy); if (!d) return null; const g = Math.floor((yy - gen - 5) / 5); if (g < 0 || g > 20) return null; return { g, v: (d.m[g] + d.f[g]) * 1000, ages: A.meta.pyr_groups[g] }; };
        // the generation lines up with a five-year age group every fifth year (born 1970–74: aged 0–4 in 1975, 5–9 in 1980 ...)
        let first = gen + 5; while (first < y0) first += 5;
        const now = gen + 5 + Math.floor((year - gen - 5) / 5) * 5;
        const f = size(first), n = year >= gen + 5 ? size(now) : null;
        const tag = yy => yy > A.LAST_OBS ? ' (projection)' : '';
        if (year < gen) { el.textContent = `Born ${gen}–${gen + 4}: not born yet in ${year}.`; return; }
        if (!f) { el.textContent = `Born ${gen}–${gen + 4}: outside the data for this period.`; return; }
        el.innerHTML = `<b>Born ${gen}–${gen + 4}:</b> ${A.esc(A.big(f.v))} aged ${A.esc(f.ages)} in ${first}${tag(first)}` + (n && now !== first ? ` → ${A.esc(A.big(n.v))} aged ${A.esc(n.ages)} in ${now}${tag(now)} (${n.v >= f.v ? '+' : '−'}${Math.abs(n.v / f.v * 100 - 100).toFixed(0)}%; deaths and migration both change it)` : '') + '.';
      };
      const sync = () => A.setQS({ py: year !== 2023 ? year : null, gen });
      const setY = (y, tw) => { year = y; $('p-yr').textContent = y; $('p-range').value = y; $('p-tier').innerHTML = A.tierChip(y > A.LAST_OBS ? 'proj' : 'obs'); pyr.set(y, { ghost, pct, cohort: gen, tween: tw || 0 }); genTxt(); evCap(); };
      $('p-range').addEventListener('input', e => { A.stopCountry(); $('p-play').textContent = '▶ Play'; setY(+e.target.value); sync(); });
      $('p-ghost').onchange = e => { ghost = e.target.value ? +e.target.value : null; pyr.set(year, { ghost }); };
      $('p-gen').onchange = e => { gen = e.target.value === '' ? null : +e.target.value; pyr.set(year, { cohort: gen }); genTxt(); sync(); };
      $('p-speed').onchange = e => { speed = +e.target.value; if (pyrTimer) { A.stopCountry(); play(); } };
      root.querySelectorAll('#s-age .seg button').forEach(b => b.onclick = () => { pct = b.dataset.u === 'pct'; root.querySelectorAll('#s-age .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); pyr.set(year, { pct }); });
      function play() {
        if (year >= y1) year = y0 - 1;
        $('p-play').textContent = '❚❚ Pause';
        const ms = A.reduced ? Math.max(400, speed) : speed;
        pyrTimer = setInterval(() => { if (year >= y1) { A.stopCountry(); $('p-play').textContent = '▶ Play'; sync(); return; } setY(year + 1, A.reduced ? 0 : ms); }, ms);
      }
      $('p-play').onclick = () => {
        if (pyrTimer) { A.stopCountry(); $('p-play').textContent = '▶ Play'; sync(); return; }
        play();
      };
      setY(year);
      L('c-agesh', [one('pct_u15', 'Under 15', 'var(--c1)'), one('pct65', '65 and over', 'var(--c2)'), one('pct80', '80 and over', 'var(--c3)')], { fmt: v => v.toFixed(0) + '%', endLabels: true, height: 230 });
    }

    // ---- births & deaths
    L('c-rates', [one('cbr', 'Birth rate', 'var(--c1)'), one('cdr', 'Death rate', 'var(--c2)')], { fmt: v => v.toFixed(0), endLabels: true });
    L('c-bd', [one('births', 'Births', 'var(--c1)'), one('deaths', 'Deaths', 'var(--c2)')], { fmt: (v, sh) => sh ? A.bigAx(v) : A.big(v), endLabels: true });
    const tf = A.entitySeries(c, 'tfr', { from: 1800 });
    L('c-tfr', tf.series, { bands: tf.bands, variants: tf.variants, fmt: v => v.toFixed(2), refLine: 2.1, refLabel: 'replacement ≈ 2.1', height: 270 });
    L('c-srb', [one('srb', 'Sex ratio at birth')], { fmt: v => v.toFixed(1), yMin0: false, refLine: 105 });
    L('c-ado', [one('adofert', 'Teen births', 'var(--c5)')], { fmt: v => v.toFixed(0), zones: false });
    L('c-contra', [one('contra', 'Contraceptive use', 'var(--c3)')], { fmt: v => v.toFixed(0) + '%', zones: false });

    // ---- health
    const lexS = [one('lex', 'Both sexes', 'var(--c3)', 1800), one('lexF', 'Women', 'var(--female)'), one('lexM', 'Men', 'var(--male)')];
    lexS[1].tierInd = 'lex'; lexS[2].tierInd = 'lex';
    if (s.lex_long) { const lp = A.pts(s.lex_long, null, 1799); if (lp.length) lexS.push({ name: 'Long-run est.', color: 'var(--c7)', pts: lp, tier: 'hist' }); }
    L('c-lex', lexS, { fmt: v => v.toFixed(1), endLabels: true, height: 280, tierInd: 'lex' });
    const u5 = [one('u5mr', 'Under 5', 'var(--c8)', 1800)];
    if (s.imr) u5.push({ name: 'Infant', color: 'var(--c7)', pts: A.pts(s.imr), tier: 'obs' });
    L('c-u5', u5, { fmt: v => v >= 10 ? Math.round(v) : v.toFixed(1), log: true, logMin: 0.5, endLabels: true, height: 280, tierInd: 'u5mr' });
    L('c-mmr', [{ name: 'Maternal mortality', color: 'var(--c5)', pts: A.pts(s.mmr), tier: 'obs' }], { fmt: v => Math.round(v), zones: false });
    L('c-gap', [one('lexgap', 'Gap')], { fmt: v => v.toFixed(1), yMin0: false, refLine: 0 });

    // ---- migration
    const mg = A.entitySeries(c, 'netmig', { variants: false });
    L('c-mig', mg.series, { bands: mg.bands, fmt: (v, sh) => (v < 0 ? '−' : '') + A.big(Math.abs(v), sh ? 0 : null), yMin0: false, refLine: 0 });
    const stk = [];
    if (s.immig_pc) stk.push({ name: 'Born abroad', color: 'var(--c1)', pts: A.pts(s.immig_pc), tier: 'obs' });
    if (s.emig_pc) stk.push({ name: 'Living abroad', color: 'var(--c2)', pts: A.pts(s.emig_pc), tier: 'obs' });
    if (stk.length) L('c-stock', stk, { fmt: v => v.toFixed(1) + '%', endLabels: true, zones: false }); else $('c-stock').innerHTML = '<p class="muted small">No migrant stock data.</p>';
    const rf = [];
    if (s.ref_origin) rf.push({ name: 'From here', color: 'var(--c8)', pts: A.pts(s.ref_origin), tier: 'obs' });
    if (s.ref_asylum) rf.push({ name: 'Hosted', color: 'var(--c3)', pts: A.pts(s.ref_asylum), tier: 'obs' });
    if (rf.length) L('c-ref', rf, { fmt: (v, sh) => sh ? A.bigAx(v) : A.big(v), endLabels: true, zones: false });
    L('c-remit', [{ name: 'Remittances', color: 'var(--c6)', pts: A.pts(s.remit), tier: 'obs' }], { fmt: v => v.toFixed(1) + '%', zones: false });

    // ---- society
    const ur = [];
    if (s.urban_long) ur.push({ name: 'Long-run est.', color: 'var(--c7)', pts: A.pts(s.urban_long, null, 1959), tier: 'hist' });
    if (s.urban) ur.push({ name: 'Urban share', color: 'var(--c1)', pts: A.pts(s.urban), tier: 'obs' });
    if (ur.length) L('c-urban', ur, { fmt: v => v.toFixed(0) + '%', zones: false, y: [0, 100], endLabels: ur.length > 1 }); else $('c-urban').innerHTML = '<p class="muted small">No data.</p>';
    const lt = [];
    if (s.lit_long) lt.push({ name: 'Historical', color: 'var(--c7)', pts: A.pts(s.lit_long, null, 1969), tier: 'hist' });
    if (s.lit) lt.push({ name: 'Total', color: 'var(--c3)', pts: A.pts(s.lit), tier: 'obs' });
    if (s.litF) lt.push({ name: 'Women', color: 'var(--female)', pts: A.pts(s.litF), tier: 'obs' });
    if (s.litM) lt.push({ name: 'Men', color: 'var(--male)', pts: A.pts(s.litM), tier: 'obs' });
    if (lt.length) L('c-lit', lt, { fmt: v => v.toFixed(0) + '%', zones: false, y: [0, 100], endLabels: true }); else $('c-lit').innerHTML = '<p class="muted small">No literacy data (many high-income countries no longer measure it; near-universal literacy is assumed).</p>';
    if (s.school) L('c-school', [one('school', 'Years of schooling', 'var(--c6)')], { fmt: v => v.toFixed(1) }); else $('c-school').innerHTML = '<p class="muted small">No data.</p>';
    if (s.gdp) L('c-gdp', [one('gdp', 'GDP per person', 'var(--c4)', 1800, 2030)], { fmt: v => '$' + A.big(v, 0), log: true, logMin: 100 }); else $('c-gdp').innerHTML = '<p class="muted small">No data.</p>';
    L('c-flfp', [{ name: 'Women 15+', color: 'var(--c5)', pts: A.pts(s.flfp), tier: 'obs' }], { fmt: v => v.toFixed(0) + '%', zones: false, y: [0, 100] });
    const en = [];
    if (s.sec) en.push({ name: 'Secondary', color: 'var(--c1)', pts: A.pts(s.sec), tier: 'obs' });
    if (s.tert) en.push({ name: 'Tertiary', color: 'var(--c2)', pts: A.pts(s.tert), tier: 'obs' });
    if (en.length) L('c-enrol', en, { fmt: v => v.toFixed(0) + '%', zones: false, endLabels: true });

    // ---- people (Factbook)
    if (!agg) {
      const fb = c.fb || {};
      const box = (k, title) => {
        const r = fb[k];
        if (!r) return `<div><h3>${title}</h3><p class="muted small">Not reported.</p></div>`;
        const items = (r.items || []).slice(0, 8);
        const bars = items.length ? A.barsHTML(items.map(([n, v], i) => ({ name: n, v, color: A.CAT[i % 8] })), { fmt: v => v < 1 ? '<1%' : v.toFixed(1) + '%', max: 100, link: false }) : '';
        return `<div><h3>${title}</h3>${bars}<p class="fbtext">${A.esc(r.text)}${r.note ? ' Note: ' + A.esc(r.note) : ''}</p><p class="tiny muted">${A.tierChip('obs', r.year ? 'reported ' + r.year : 'year varies')} Source: CIA World Factbook (public domain).</p></div>`;
      };
      $('c-people').innerHTML = box('eth', 'Ethnic groups') + box('rel', 'Religions') + box('lang', 'Languages');
    }

    // ---- history
    const shocks = detectShocks(c);
    const evs = await A.events();
    const mine = evs.filter(e => agg ? (iso === 'WLD' ? !e.iso.length : false) : e.iso.includes(iso));
    const ovl = sh => mine.find(e => sh.y >= e.y[0] - 1 && sh.y <= e.y[1] + 1);
    const anaLink = agg ? '' : `<p class="small"><a href="#analysis-${iso.toLowerCase()}">Open ${A.esc(c.name)} in the Analysis tools</a>: a what-if population simulator, the crisis detector, echoes in births and how fast fertility fell.</p>`;
    $('c-shocks').innerHTML = anaLink + (shocks.length ? `<h3>Shocks detected in the UN data, 1950–2023</h3><p class="small muted">Years in which population fell 3% or more, life expectancy dropped 3+ years, or births changed sharply. Detected automatically; the matching event, where there is one, is named.</p>` +
      shocks.map(sh => { const e = ovl(sh); return `<div class="shock"><b>${sh.y}</b>: ${A.esc(sh.msgs.join('; '))}.${e ? ` <span class="muted">Related: ${A.esc(e.t)}.</span>` : ''}</div>`; }).join('') : '<p class="muted small">No sharp one-year shocks (3%+ population loss, 3+ year life expectancy drop or abrupt birth swings) appear in the UN estimates for 1950–2023.</p>');
    A.renderEvents($('c-events'), mine, { headline: mine.length ? `<h3 style="margin-top:22px">Events that shaped ${A.esc(c.name)}'s population</h3>` : `<p class="muted small" style="margin-top:14px">No events in the atlas's curated list are tagged with ${A.esc(c.name)} yet. See the <a href="#history">History</a> page for global events.</p>` });
  };

  /* shared event renderer (used by history page too) */
  A.CATS = { war: 'War and violence', disease: 'Epidemics', famine: 'Famine', policy: 'Policy and culture', colonial: 'Colonialism', migration: 'Migration', transition: 'Demographic transition', economic: 'Economic shock' };
  A.renderEvents = async function (el, list, o) {
    o = o || {};
    el.innerHTML = (o.headline || '') + list.map(e => `<article class="ev" id="ev-${A.esc(e.id)}"><div class="when">${A.esc(A.yr(e.y[0]))}${e.y[1] !== e.y[0] ? '<br><span class="muted" style="font-size:14px">to ' + A.esc(A.yr(e.y[1])) + '</span>' : ''}</div>
      <div><span class="cat">${A.esc(A.CATS[e.cat] || e.cat)}</span><h3>${A.esc(e.t)}</h3><p>${A.esc(e.txt)}</p>
      ${e.iso.length ? `<p class="small">${e.iso.filter(i => A.ents[i]).map(i => `<a href="#country-${i.toLowerCase()}">${A.esc(A.name(i))}</a>`).join(' · ')}</p>` : ''}
      ${e.chart ? `<div class="mini" data-ev="${A.esc(e.id)}"></div>` : ''}
      <p class="srcs">Further reading: ${e.src.map(s => `<a href="${A.esc(s[1])}" target="_blank" rel="noopener">${A.esc(s[0])}</a>`).join('; ')}</p></div></article>`).join('');
    // lazy mini charts
    const io = new IntersectionObserver(ents => ents.forEach(en => { if (!en.isIntersecting) return; io.unobserve(en.target); miniChart(en.target, list.find(e => e.id === en.target.dataset.ev)); }), { rootMargin: '200px' });
    el.querySelectorAll('.mini').forEach(m => io.observe(m));
  };
  async function miniChart(el, e) {
    const ch = e.chart; let c;
    try { c = await A.loadCountry(ch.iso); } catch (x) { return; }
    let pts, tierFn, ind = ch.ind, label;
    if (ind === 'hyde') {
      pts = c.hyde ? c.hyde.y.map((y, i) => [y, c.hyde.v[i]]).filter(p => p[1] != null) : [];
      pts = pts.concat(A.pts(c.s.pop, 1800, 1900)); tierFn = () => 'hist'; label = 'Population (HYDE/Gapminder est.)';
    } else { pts = A.pts(c.s[ind], ch.y ? ch.y[0] : null, ch.y ? ch.y[1] : null); tierFn = y => A.tier(ind === 'births' || ind === 'sexratio' ? 'cbr' : ind, y); label = (A.ind[ind] || { label: ind === 'births' ? 'Births per year' : ind }).label; }
    if (!pts.length) return;
    const f = ind === 'pop' || ind === 'births' || ind === 'hyde' ? ((v, sh) => sh ? A.bigAx(v) : A.big(v)) : (v => (+v).toFixed(ind === 'tfr' ? 2 : 1));
    const span = pts[pts.length - 1][0] - pts[0][0];
    const head = document.createElement('div'); head.className = 'tiny muted'; head.textContent = `${A.name(ch.iso)}: ${label}`;
    el.appendChild(head); const box = document.createElement('div'); el.appendChild(box);
    A.lineChart(box, { height: 170, series: [{ name: label, color: 'var(--c1)', pts, tierFn }], fmt: f, xfmt: A.yr, log: ind === 'hyde', logMin: 1, zones: false, events: [{ x0: e.y[0], x1: e.y[1], t: e.t }], x: span > 0 ? null : null });
  }
})(window.A);
