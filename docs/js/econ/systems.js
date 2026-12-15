/* Economics explorer: Systems page, capitalism, communism and everything in between */
(function (A) {
  const E = A.E, d3 = window.d3;

  /* paired comparisons ("natural experiments"); facts under each chart are computed from the data */
  const EXP = [
    { id: 'korea', t: 'North and South Korea', codes: ['KOR', 'PRK'], names: { KOR: 'South Korea', PRK: 'North Korea' }, from: 1911, split: 1945, pair: true, periods: [[1990, 2022]],
      q: 'One country, divided in 1945, at war in 1950–1953, then run under opposite systems.',
      marks: [[1945, 'Division of Korea'], [1950, 'Korean War'], [1994, 'North Korean famine']],
      gap: 'Maddison has no estimates for North Korea between 1943 and 1990, so its line is broken.',
      other: 'Both Koreas relied on foreign aid for decades: the South on the United States, the North on the Soviet Union and China until about 1991. Figures for North Korea are rough outside estimates.' },
    { id: 'germany', t: 'East and West Germany', ger: true, split: 1949,
      q: 'Split into two states in 1949 and reunited in 1990.',
      other: 'East Germany paid reparations to the Soviet Union and lost millions of people to the West before the Berlin Wall went up in 1961; West Germany received Marshall Plan aid. Maddison has no separate series for the two states, so this chart uses model-based estimates (Fariss et al. 2022, distributed by V-Dem), shown as an index.' },
    { id: 'china', t: 'China, Taiwan and Hong Kong', codes: ['CHN', 'TWN', 'HKG'], from: 1950, split: 1949, pair: true, periods: [[1950, 1978], [1978, 2022]],
      q: 'Chinese societies under communist rule, a market economy under one-party rule (Taiwan until the late 1980s) and a British colony.',
      marks: [[1958, 'Great Leap Forward'], [1966, 'Cultural Revolution'], [1978, 'Reform and opening up']],
      other: 'Taiwan and Hong Kong are small trading economies; Taiwan received US aid in the 1950s and 1960s, and Hong Kong was a British colony until 1997.' },
    { id: 'china-india', t: 'China and India', codes: ['CHN', 'IND'], from: 1950, pair: true, split: 1950, periods: [[1950, 1978], [1978, 1991], [1991, 2022]],
      q: 'The two most populous countries, both very poor in 1950: one communist-ruled, one a democracy with a large state sector until 1991.',
      marks: [[1958, 'Great Leap Forward'], [1978, 'China’s reforms'], [1991, 'India’s liberalisation']],
      other: 'India has been a multiparty democracy throughout; China has been a one-party state throughout. Both cut state control at different times.' },
    { id: 'cuba', t: 'Cuba and its neighbours', codes: ['CUB', 'DOM', 'CRI', 'PRI'], from: 1950, pair: true, split: 1959, periods: [[1959, 1990], [1990, 2022]],
      q: 'Caribbean and Central American economies before and after the Cuban Revolution.',
      marks: [[1959, 'Cuban Revolution'], [1991, 'Special Period']],
      other: 'Cuba has been under a US trade embargo since 1962 and received large Soviet subsidies until 1991; Puerto Rico is a US territory. Estimates for Cuba are rough.' },
    { id: 'vietnam', t: 'Vietnam before and after Đổi Mới', codes: ['VNM', 'THA', 'PHL'], from: 1950, pair: true, split: 1986, periods: [[1950, 1986], [1986, 2022]],
      q: 'Vietnam against two neighbours, before and after its 1986 market reforms.',
      marks: [[1975, 'End of the Vietnam War'], [1986, 'Đổi Mới']],
      other: 'Vietnam was at war until 1975, fought a border war with China in 1979 and was under a US embargo until 1994.' },
    { id: 'ussr', t: 'The Soviet Union and the West', codes: ['SUN', 'USA', 'GBR', 'FRA', 'JPN'], from: 1913, to: 1991, pair: true, split: 1917, periods: [[1928, 1970], [1970, 1990]],
      q: 'Seventy years of central planning against the largest market economies.',
      marks: [[1917, 'Revolution'], [1928, 'First five-year plan'], [1987, 'Perestroika']],
      other: 'All were hit by the world wars; the Soviet Union lost far more people in the Second World War. Soviet output is reconstructed by historians because official figures were unreliable.' },
    { id: 'transition', t: 'After communism: Poland, Ukraine and their neighbours', codes: ['POL', 'EST', 'RUS', 'BLR', 'UKR'], from: 1990, to: 2025, index: 1990, wdi: true, periods: [[1990, 2025]],
      q: 'Countries that left communism at the same time took different paths and speeds of reform. World Bank GDP per person (PPP), 1990 = 100.',
      marks: [[1990, 'Poland’s shock therapy'], [1991, 'Soviet Union dissolved'], [2014, 'Russia annexes Crimea']],
      other: 'Poland and Estonia joined the European Union in 2004. Ukraine has been fighting Russia since 2014 and has faced a full-scale invasion since 2022.' },
    { id: 'venezuela', t: 'Venezuela and its neighbours', codes: ['VEN', 'COL', 'CHL', 'BRA'], from: 1950, pair: true, split: 1999, periods: [[1950, 1999], [1999, 2022]],
      q: 'Once Latin America’s richest country per person: before and after the Bolivarian Revolution of 1999.',
      marks: [[1999, 'Chávez takes office'], [2014, 'Oil price collapse']],
      other: 'Venezuela’s economy rests on oil, so its income follows oil prices and production; US financial sanctions from 2017 and oil sanctions from 2019 added to the fall.' }
  ];
  const TRANS_GROUPS = [
    ['Central Europe and the Baltics', ['POL', 'CZE', 'SVK', 'HUN', 'SVN', 'EST', 'LVA', 'LTU']],
    ['Former Soviet Union', ['RUS', 'UKR', 'BLR', 'MDA', 'ARM', 'AZE', 'GEO', 'KAZ', 'KGZ', 'TJK', 'TKM', 'UZB']],
    ['Balkans', ['ALB', 'BGR', 'ROU', 'SRB', 'HRV', 'BIH', 'MKD', 'MNE']],
    ['Asia and Africa', ['MNG', 'KHM', 'AFG', 'YEM', 'ETH', 'AGO', 'MOZ', 'BEN', 'COG']]
  ];
  const TODAY = ['CHN', 'VNM', 'LAO', 'CUB', 'PRK'];
  const VIEWS = {
    prosperity: { x: 'mkt', y: 'gdppc', t: 'Prosperity', note: 'Richer countries tend to be more market-led, though oil states and Singapore sit higher than their scores suggest.' },
    gov: { x: 'own', y: 'gov_exp', t: 'Size of government', note: 'State ownership and government spending are different things: Nordic countries spend half of GDP through the state but leave ownership of business largely private.' },
    democracy: { x: 'mkt', y: 'dem', t: 'Democracy', note: 'Economic and political freedom often go together, with exceptions on both sides.' },
    inequality: { x: 'mkt', y: 'gini', t: 'Inequality', note: 'Inequality varies widely at every level of the market–state score.' },
    growth: { x: 'mkt', y: 'g10', t: 'Growth', note: 'Fast growth over a decade happens at many points on the scale; poorer countries can grow faster by catching up.' }
  };
  const ratioTxt = r => r >= 1.05 ? `${r >= 10 ? Math.round(r) : r.toFixed(1)} times as rich per person as` : r <= 0.95 ? `${Math.round(r * 100)}% as rich per person as` : 'about as rich per person as';
  const cagr = (a, b, n) => a > 0 && b > 0 && n > 0 ? (Math.pow(b / a, 1 / n) - 1) * 100 : null;

  A.renderSystems = async function (root) {
    const [SY, OL] = await Promise.all([E.systems(), E.outlook()]);
    const ps = SY.popshare;
    const pk = ps.share.reduce((a, v, i) => v > ps.share[a] ? i : a, 0);
    const last = ps.y.length - 1;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <div class="kicker">Economic systems</div>
      <h1>Capitalism, communism and everything in between</h1>
      <p class="lede">In ${ps.y[pk]} about ${Math.round(ps.share[pk])}% of the world’s people lived under communist party rule. In ${ps.y[last]} it was ${Math.round(ps.share[last])}%, almost all of them in China, where the party still rules but most output now comes from private firms. This page puts every country on a scale from state-run to market-led and lets the data on growth, wealth and freedom speak for themselves.</p>
      <div class="tabs" role="navigation" aria-label="Sections">
        <a href="#" data-go="y-map">Systems map</a><a href="#" data-go="y-cent">A century of communist rule</a><a href="#" data-go="y-exp">Divided countries</a><a href="#" data-go="y-after">After communism</a><a href="#" data-go="y-today">Communist-ruled today</a><a href="#" data-go="y-method">How to read this</a>
      </div>
    </div></div>

    <section class="band" id="y-map"><div class="wrap">
      <h2>The systems map</h2>
      <p class="intro">Each bubble is a country, sized by population and coloured by its history of communist rule. Across, the market–state score: 0 means the state owns virtually all capital and there are no property rights, 100 means very little state ownership and secure private property. Drag the year to see countries move.</p>
      <div class="row" style="margin-bottom:10px">
        <div class="seg" role="group" aria-label="View" id="y-view">${Object.entries(VIEWS).map(([k, v], i) => `<button type="button" data-v="${k}" aria-pressed="${i === 0}">${A.esc(v.t)}</button>`).join('')}</div>
      </div>
      <div class="timebar"><span class="yr" id="y-yr"></span><button class="btn" id="y-play" type="button">▶ Play</button><span id="y-sl" style="flex:1;display:flex"></span></div>
      <div id="y-scatter" style="margin-top:10px"></div>
      <div class="keyrow">${Object.values(E.SYS).map(s => `<span><i class="box" style="background:${s.color}"></i>${A.esc(s.label)}</span>`).join('')}</div>
      <p class="cap" id="y-cap"></p>
    </div></section>

    <section class="band sec" id="y-cent"><div class="wrap">
      <h2>A century of communist rule</h2>
      <p class="intro">Every state ruled by a communist party, and the “national democratic” states that Soviet theorists saw as moving towards socialism, from the Russian Revolution of 1917 to today. Dots mark economic turning points: green towards markets, red towards state control, grey crises. Hover for details.</p>
      <div id="y-gantt"></div>
      <p class="cap">Dates from Wikipedia’s <a href="${A.esc(A.src.rule.url)}" target="_blank" rel="noopener">List of communist states</a> (checked 15 December 2026). States that lasted under two years are left out. The Soviet row starts with Soviet Russia in 1917.</p>
      <h3 style="margin-top:22px">Share of the world’s people under communist party rule</h3>
      <div id="y-share"></div>
      <p class="cap">This site’s sum of the populations of communist-ruled countries (present-day borders; East Germany, North Vietnam and South Yemen counted by their share of today’s country, from V-Dem population estimates), divided by world population. Population: Gapminder before 1950, UN World Population Prospects 2024 from 1950. North Vietnam is counted from 1954.</p>
    </div></section>

    <section class="band sec" id="y-exp"><div class="wrap">
      <h2>Divided countries and neighbours</h2>
      <p class="intro">History offers a few rough natural experiments: places with shared language, culture and history that ended up under different systems. They are not clean experiments. War, aid, sanctions, resources and starting points also differ, and each card lists the biggest of those differences. GDP per person from the Maddison Project Database 2023 (2011 international dollars, log scale) unless stated.</p>
      <div class="grid g2" id="y-cards"></div>
    </div></section>

    <section class="band sec" id="y-after"><div class="wrap">
      <h2>After communism</h2>
      <p class="intro">GDP per person of formerly communist-ruled countries, as an index with 1990 = 100 (World Bank, at purchasing power parity in constant 2021 international dollars). Most fell sharply in the early 1990s. How deep the fall was and how fast countries recovered varied a lot.</p>
      <div class="row" style="margin-bottom:10px"><div class="seg" role="group" aria-label="Group" id="y-tg">${TRANS_GROUPS.map((g, i) => `<button type="button" data-g="${i}" aria-pressed="${i === 0}">${A.esc(g[0])}</button>`).join('')}</div></div>
      <div id="y-trans"></div>
      <div class="tablewrap" style="margin-top:16px"><table id="y-ttab"></table></div>
      <p class="cap">Index of GDP per person (World Bank World Development Indicators), lowest point after 1990 and the first year back above the 1990 level. The Maddison column gives the same index from the Maddison Project Database 2023 for comparison: Maddison joins several sources and for some countries (Angola, Mongolia, Romania, Bosnia) shows very different growth since 1990, so treat single numbers with care. Countries without a World Bank figure for 1990 (Serbia, Montenegro, Afghanistan, Yemen) are left out. Market–state score: V-Dem ratings averaged by this site (${A.tierChip('mod')}). Some countries were at war in the 1990s (the Balkans, the Caucasus, Tajikistan); Germany is left out because only its eastern part was communist-ruled.</p>
    </div></section>

    <section class="band sec" id="y-today"><div class="wrap">
      <h2>Communist-ruled today</h2>
      <p class="intro">Five countries are ruled by a communist party in 2025. All keep one-party rule; they differ widely in how much of the economy they leave to private business.</p>
      <div class="tablewrap"><table id="y-tod"></table></div>
      <div id="y-todch" style="margin-top:16px"></div>
      <p class="cap">Market–state score since 1950 (V-Dem v16, averaged by this site). GDP per person: IMF 2025 at PPP where available, otherwise the Maddison 2022 estimate (2011 dollars, not comparable with the IMF figure).</p>
    </div></section>

    <section class="band sec" id="y-method"><div class="wrap">
      <h2>How to read this page</h2>
      <div class="grid g2">
        <div class="card"><h3>What the score measures</h3><p class="small">The market–state score averages two V-Dem expert ratings, rescaled to 0–100: <b>private ownership</b> (does the state own or directly control important sectors of the economy? v2clstown) and <b>property rights</b> (do citizens enjoy the right to private property? v2xcl_prpty). It captures who owns capital, the core difference between communism and capitalism. It does not capture taxes, welfare spending, regulation or trade policy; those are separate indicators on the Map and Rankings pages.</p></div>
        <div class="card"><h3>Correlation is not cause</h3><p class="small">Richer countries tend to score higher, but wealth can change institutions as well as the other way round, and geography, oil, war and history affect both. The divided-country comparisons remove some of these differences, not all. Treat every pattern here as a question, not an answer.</p></div>
        <div class="card"><h3>Uncertain numbers</h3><p class="small">GDP estimates for closed economies (North Korea, Cuba, the Soviet Union) are reconstructions by outside researchers. V-Dem scores are expert judgements with error margins. Maddison and IMF figures use different price bases and should not be mixed.</p></div>
        <div class="card"><h3>Other indices</h3><p class="small">The Fraser Institute’s <a href="https://efotw.org/" target="_blank" rel="noopener">Economic Freedom of the World</a> and the Heritage Foundation’s <a href="https://www.heritage.org/index/" target="_blank" rel="noopener">Index of Economic Freedom</a> are widely used measures of market orientation. This site does not copy them because their publishers ask that their data be downloaded from their own sites, and both come from think tanks that advocate free markets; V-Dem is an academic project with an open licence.</p></div>
      </div>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('.tabs a').forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); });

    /* ---------------- systems map ---------------- */
    const st = { view: VIEWS[A.qs.view] ? A.qs.view : 'prosperity', year: A.qint('y', 1950, 2025) || 2025, playing: null };
    root.querySelectorAll('#y-view button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.view));
    const maps = {};
    const need = ['mkt', 'own', 'gdppc', 'gov_exp', 'dem', 'gini', 'growth'];
    await Promise.all(need.map(async k => { maps[k] = await E.loadMap(k); }));
    const pop = await E.popMap();
    const valAt = (k, iso, y) => {
      if (k === 'g10') { const md = maps.growth, a = md.v[iso]; if (!a) return null; let s = 0, n = 0; for (let t = y - 9; t <= y; t++) { const v = a[t - md.y0]; if (v != null) { s += v; n++; } } return n >= 8 ? { v: s / n, y } : null; }
      const md = maps[k]; if (!md) return null;
      return A.mval(md, iso, y);
    };
    const label = k => k === 'g10' ? 'Average growth, previous 10 years (%)' : A.ind[k].label + (A.ind[k].unit.startsWith('%') ? ' (' + A.ind[k].unit + ')' : '');
    const fmtK = k => k === 'g10' ? (v => A.fmt('growth', v)) : (v, s) => A.fmt(k, v, s);
    const range = () => { const v = VIEWS[st.view]; const y0 = Math.max(1950, v.y === 'gdppc' || v.y === 'g10' ? 1989 : v.y === 'gov_exp' || v.y === 'gini' ? 1990 : 1950); return [y0, 2025]; };
    let sc = null;
    const HL = ['CHN', 'VNM', 'CUB', 'PRK', 'USA', 'SWE', 'RUS', 'IND', 'VEN', 'SGP', 'POL'];
    function allVals(k) {
      const [y0, y1] = range(), out = [];
      A.isoList.forEach(iso => { for (let y = y0; y <= y1; y += 3) { const r = valAt(k, iso, y); if (r) out.push(r.v); } });
      return out;
    }
    function points() {
      const v = VIEWS[st.view];
      return A.isoList.map(iso => {
        const x = valAt(v.x, iso, st.year), y = valAt(v.y, iso, st.year);
        if (!x || !y) return null;
        const p = A.mval(pop, iso, st.year);
        return { iso, name: A.name(iso), reg: E.sysOf(iso), x: x.v, y: y.v, xy: x.y, yy: y.y, s: p ? p.v : 0 };
      }).filter(Boolean);
    }
    function drawScatter() {
      const v = VIEWS[st.view];
      const [y0, y1] = range(); if (st.year < y0) st.year = y0;
      $('y-sl').innerHTML = A.slider('y-range', y0, y1, st.year, null);
      $('y-range').addEventListener('input', e => { stopPlay(); setYear(+e.target.value); });
      const opts = {
        height: 480, points, allX: allVals(v.x), allY: allVals(v.y), logy: v.y === 'gdppc', xLabel: label(v.x), yLabel: label(v.y),
        fx: fmtK(v.x), fy: fmtK(v.y), year: st.year, yearLabel: String(st.year), hl: HL, trend: true,
        color: d => (E.SYS[d.reg] || E.SYS.never).color, foot: d => (E.SYS[d.reg] || {}).label || '', click: iso => { location.hash = 'country-' + iso.toLowerCase(); }
      };
      if (sc) sc.update(opts); else sc = A.scatter($('y-scatter'), opts);
      setYear(st.year);
    }
    function setYear(y) {
      st.year = y; $('y-yr').textContent = y;
      const r = $('y-range'); if (r && +r.value !== y) r.value = y;
      sc.update({ year: y, yearLabel: String(y) });
      if (!st.playing) A.setQS({ view: st.view, y });
      const v = VIEWS[st.view], pts = points();
      const pairs = pts.map(p => [p.x, v.y === 'gdppc' ? Math.log(p.y) : p.y]);
      const r2 = A.corr(pairs);
      $('y-cap').innerHTML = `${A.esc(v.note)} In ${y}, across ${pts.length} countries, the correlation between the two is ${r2 == null ? 'not computable' : r2.toFixed(2)}${v.y === 'gdppc' ? ' (using the logarithm of GDP per person)' : ''}; 1 would be a perfect straight line, 0 no relation. Labelled: the five communist-ruled countries and a few others for reference. Sources: V-Dem v16; ${A.esc(A.ind[v.y] ? A.indSrc(v.y) : 'IMF')}; population from UN WPP 2024. Click a bubble for the country profile.`;
    }
    function stopPlay() { if (st.playing) { clearInterval(st.playing); st.playing = null; $('y-play').textContent = '▶ Play'; A.setQS({ view: st.view, y: st.year }); } }
    $('y-play').onclick = () => {
      if (st.playing) return stopPlay();
      const [y0, y1] = range(); if (st.year >= y1) st.year = y0;
      $('y-play').textContent = '❚❚ Pause';
      st.playing = setInterval(() => { const y = Math.min(y1, st.year + 1); setYear(y); if (y >= y1) stopPlay(); }, A.reduced ? 500 : 260);
    };
    A.stopSystems = stopPlay;
    root.querySelectorAll('#y-view button').forEach(b => b.onclick = () => { stopPlay(); st.view = b.dataset.v; root.querySelectorAll('#y-view button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawScatter(); });
    drawScatter();

    /* ---------------- century of communist rule: timeline ---------------- */
    gantt($('y-gantt'));
    A.lineChart($('y-share'), {
      height: 240, series: [{ name: 'Share of world population', color: 'var(--c8)', pts: ps.y.map((y, i) => [y, ps.share[i]]), tierFn: y => y < 1950 ? 'hist' : 'obs' }],
      fmt: v => v.toFixed(0) + '%', y: [0, 40], zones: false,
      events: [[1917, 'Russian Revolution'], [1949, 'Communist victory in China'], [1989, 'Revolutions of 1989'], [1991, 'Soviet Union dissolved']].map(e => ({ x0: e[0], x1: e[0], t: e[1] }))
    });

    /* ---------------- divided countries ---------------- */
    $('y-cards').innerHTML = EXP.map(x => `<article class="card exp" id="x-${x.id}"><h3>${A.esc(x.t)}</h3><p class="small muted">${A.esc(x.q)}</p><div class="xch"></div><div class="xfacts small"></div><p class="tiny muted"><b>Other differences:</b> ${A.esc(x.other)}${x.gap ? ' ' + A.esc(x.gap) : ''}</p></article>`).join('');
    EXP.forEach(x => expCard(root.querySelector('#x-' + x.id), x, SY));

    /* ---------------- after communism ---------------- */
    const mktMap = maps.mkt;
    const tLast = Math.max(...Object.values(SY.trans).map(s => s.y[s.y.length - 1]));
    const idx = iso => { const s = SY.trans[iso]; if (!s) return null; const i90 = s.y.indexOf(1990); if (i90 < 0) return null; const b = s.v[i90]; return s.y.map((y, i) => [y, s.v[i] / b * 100]).filter(p => p[0] >= 1990); };
    function transChart(g) {
      const list = TRANS_GROUPS[g][1].filter(i => SY.trans[i] && idx(i));
      A.lineChart($('y-trans'), { height: 340, series: list.map((iso, k) => ({ name: A.name(iso), color: A.CAT[k % 8], pts: idx(iso), tier: 'obs' })), endLabels: true, fmt: v => Math.round(v) + '', refLine: 100, refLabel: '1990 level', yMin0: false, x: [1990, tLast], statusLabel: 'Official data (World Bank WDI)' });
    }
    root.querySelectorAll('#y-tg button').forEach(b => b.onclick = () => { root.querySelectorAll('#y-tg button').forEach(x => x.setAttribute('aria-pressed', x === b)); transChart(+b.dataset.g); });
    transChart(0);
    const trows = TRANS_GROUPS.flatMap(g => g[1].map(iso => ({ iso, g: g[0] }))).map(r => {
      const p = idx(r.iso); if (!p) return null;
      const lo = p.reduce((a, b) => b[1] < a[1] ? b : a);
      const back = p.find(q => q[0] > lo[0] && q[1] >= 100);
      const m90 = (mktMap.v[r.iso] || [])[1990 - mktMap.y0], m25 = (mktMap.v[r.iso] || [])[2025 - mktMap.y0];
      return Object.assign(r, { last: p[p.length - 1][1], ly: p[p.length - 1][0], lo, back: back ? back[0] : null, m90, m25, mpd: (SY.trans_mpd || {})[r.iso] });
    }).filter(Boolean).sort((a, b) => b.last - a.last);
    $('y-ttab').innerHTML = `<thead><tr><th>Country</th><th class="hide-sm">Group</th><th class="n">Latest (1990 = 100)</th><th class="n">Lowest point</th><th class="n">Back above 1990</th><th class="n hide-sm">Maddison 2022 (1990 = 100)</th><th class="n">Market–state score 1990 → 2025</th></tr></thead><tbody>` +
      trows.map(r => `<tr class="click" data-iso="${r.iso}"><td>${A.esc(A.name(r.iso))}</td><td class="small muted hide-sm">${A.esc(r.g)}</td><td class="n"><b>${Math.round(r.last)}</b>${r.ly !== tLast ? ` <small class="muted">${r.ly}</small>` : ''}</td><td class="n">${Math.round(r.lo[1])} <small class="muted">${r.lo[0]}</small></td><td class="n">${r.lo[1] >= 100 ? 'never fell' : r.back || 'not yet'}</td><td class="n hide-sm muted">${r.mpd != null ? Math.round(r.mpd) : '–'}</td><td class="n">${r.m90 != null && r.m25 != null ? `${Math.round(r.m90)} → <b>${Math.round(r.m25)}</b>` : '–'}</td></tr>`).join('') + '</tbody>';
    A.bindIsoLinks($('y-ttab'));
    A.exportable($('y-ttab').parentElement, { title: 'After communism: GDP per person index (1990 = 100)', source: 'World Bank WDI; Maddison Project Database 2023; V-Dem v16', csv: () => [['iso3', 'country', 'group', 'latest year', 'index latest year (1990=100, World Bank)', 'lowest index', 'lowest year', 'back above 1990', 'Maddison index 2022 (1990=100)', 'market-state score 1990', 'market-state score 2025']].concat(trows.map(r => [r.iso, A.name(r.iso), r.g, r.ly, +r.last.toFixed(1), +r.lo[1].toFixed(1), r.lo[0], r.back || '', r.mpd == null ? '' : r.mpd, r.m90 == null ? '' : +r.m90.toFixed(1), r.m25 == null ? '' : +r.m25.toFixed(1)])) });

    /* ---------------- communist-ruled today ---------------- */
    const cs = await Promise.all(TODAY.map(i => E.loadCountry(i)));
    $('y-tod').innerHTML = `<thead><tr><th>Country</th><th class="n">Party rule since</th><th class="n">Market–state score 2025</th><th class="n">Lowest score (year)</th><th class="n">GDP per person</th><th class="n">Growth 2015–2024</th><th class="n">Share of world GDP</th></tr></thead><tbody>` +
      cs.map(c => {
        const o = OL[c.iso] || {}, m = A.pts(c.s.mkt || null), lo = m.length ? m.reduce((a, b) => b[1] < a[1] ? b : a) : null;
        const since = (c.rule || []).map(r => r[0]).sort()[0];
        const g = A.latest(c.s.gdppc, 2025, 3), gl = A.latest(c.s.gdppc_long, 2022, 5);
        return `<tr class="click" data-iso="${c.iso}"><td>${A.esc(c.name)}</td><td class="n">${since || '–'}</td><td class="n"><b>${o.mkt25 != null ? Math.round(o.mkt25) : '–'}</b></td><td class="n">${lo ? `${Math.round(lo[1])} <small class="muted">${lo[0]}</small>` : '–'}</td><td class="n">${g ? A.esc(A.fmt('gdppc', g.v)) + ` <small class="muted">${g.y} IMF</small>` : gl ? A.esc(A.fmt('gdppc_long', gl.v)) + ` <small class="muted">${gl.y} Maddison</small>` : '–'}</td><td class="n">${o.g_past != null ? A.esc(A.fmt('growth', o.g_past)) + ' a year' : '–'}</td><td class="n">${o.share25 != null ? A.esc(A.fmt('ppp_share', o.share25)) : '–'}</td></tr>`;
      }).join('') + '</tbody>';
    A.bindIsoLinks($('y-tod'));
    A.lineChart($('y-todch'), { height: 300, series: cs.map((c, k) => ({ name: c.name, color: A.CAT[k], pts: A.pts(c.s.mkt, 1950), tier: 'mod' })), endLabels: true, fmt: v => Math.round(v) + '', y: [0, 100], x: [1950, 2025], statusLabel: 'Model result (average of V-Dem ratings)',
      events: [1978, 1986, 2011].map(y => { const e = A.meta.events.find(q => q.y === y && q.dir === 'market' && q.isos.some(i => TODAY.includes(i))); return e ? { x0: e.y, x1: e.y, t: e.t + ' (' + e.isos.filter(i => TODAY.includes(i)).map(A.name).join(', ') + ')' } : null; }).filter(Boolean) });
  };

  /* ---------------- paired comparison card ---------------- */
  function expCard(el, x, SY) {
    const ch = el.querySelector('.xch'), fx = el.querySelector('.xfacts');
    if (x.ger) {
      const g = SY.ger, base = g.DEU.v[g.DEU.y.indexOf(1950)];
      const ser = [['DEU', 'West Germany', 'var(--c1)'], ['DDR', 'East Germany', 'var(--c8)']].map(([k, n, c]) => ({ name: n, color: c, pts: g[k].y.map((y, i) => [y, g[k].v[i] / base * 100]), tier: 'hist' }));
      A.lineChart(ch, { height: 240, series: ser, endLabels: true, fmt: v => Math.round(v) + '', x: [1950, 1990], statusLabel: 'Historical estimate (model-based, Fariss et al. 2022)', title: x.t });
      const r = y => g.DDR.v[g.DDR.y.indexOf(y)] / g.DEU.v[g.DEU.y.indexOf(y)];
      fx.innerHTML = `<p>Index: West Germany in 1950 = 100. On these estimates East Germany’s GDP per person was <b>${Math.round(r(1950) * 100)}%</b> of West Germany’s in 1950 and <b>${Math.round(r(1989) * 100)}%</b> in 1989. ${A.tierChip('hist', 'model-based')}</p>`;
      return;
    }
    const D = x.wdi ? SY.trans : SY.mpd; // the transition card uses World Bank figures, the others Maddison
    const names = x.names || {};
    const nm = c => names[c] || (A.ents[c] ? A.name(c) : SY.mpd_names[c] || c).replace('Former USSR', 'Soviet Union');
    const ser = x.codes.filter(c => D[c]).map((c, k) => {
      const s = D[c]; let pts = s.y.map((y, i) => [y, s.v[i]]).filter(p => p[0] >= (x.from || 1950) && p[0] <= (x.to || 2022));
      if (x.index) { const b = pts.find(p => p[0] === x.index); pts = b ? pts.map(p => [p[0], p[1] / b[1] * 100]) : []; }
      // break the line across gaps of more than five years
      const out = []; pts.forEach((p, i) => { if (i && p[0] - pts[i - 1][0] > 5) out.push([pts[i - 1][0] + 1, null]); out.push(p); });
      return { code: c, name: nm(c), color: k === 0 && x.pair ? 'var(--c1)' : k === 1 && x.pair ? 'var(--c8)' : A.CAT[k], pts: out, tierFn: y => y < 1950 ? 'hist' : 'obs' };
    });
    A.lineChart(ch, {
      height: 240, series: ser, endLabels: true, log: !x.index, logMin: 100, fmt: x.index ? (v => Math.round(v) + '') : (v, s) => s ? A.bigAx(v) : A.fmt('gdppc_long', v), yMin0: false,
      x: [x.from || 1950, x.to || 2022], refLine: x.index ? 100 : null, refLabel: x.index ? '1990 = 100' : null,
      events: (x.marks || []).map(m => ({ x0: m[0], x1: m[0], t: m[1] })), statusLabel: x.wdi ? 'Official data (World Bank WDI)' : 'Maddison Project Database 2023'
    });
    const nmT = c => (/^(United|Dominican|Philippines|Soviet|Netherlands|Czech|Central African|Gambia|Bahamas)/.test(nm(c)) ? 'the ' : '') + nm(c);
    const val = (c, y) => { const s = D[c]; if (!s) return null; const i = s.y.indexOf(y); return i < 0 ? null : s.v[i]; };
    const facts = [];
    if (x.pair && !x.index) {
      const a = x.codes[0], b = x.codes[1];
      const common = D[a].y.filter(y => y >= (x.split || x.from) && y <= (x.to || 2022) && val(b, y) != null);
      if (common.length) {
        const y1 = common[0], y2 = common[common.length - 1];
        if (x.id === 'korea') {
          const pre = [1940].filter(y => val(a, y) != null && val(b, y) != null)[0];
          if (pre) facts.push(`In ${pre}, under Japanese rule, the north was ${ratioTxt(val(b, pre) / val(a, pre)).replace(' as rich per person as', '')} as rich per person as the south.`);
        }
        facts.push(`In ${y1}, ${nmT(a)} was ${ratioTxt(val(a, y1) / val(b, y1))} ${nmT(b)}; by ${y2} it was ${ratioTxt(val(a, y2) / val(b, y2)).replace(' per person as', '').replace(/ as$/, '')}.`);
      }
    }
    if (x.periods) {
      const rows = x.codes.filter(c => D[c]).map(c => `<tr><td>${A.esc(nm(c))}</td>${x.periods.map(([p0, p1]) => { const a = val(c, p0), b = val(c, Math.min(p1, x.to || 2022)); const g = a && b ? cagr(a, b, Math.min(p1, x.to || 2022) - p0) : null; return `<td class="n">${g == null ? '–' : A.signed(g, 1) + '%'}</td>`; }).join('')}</tr>`).join('');
      facts.push(`<table class="mini-table"><thead><tr><th>Growth of GDP per person, % a year</th>${x.periods.map(p => `<th class="n">${p[0]}–${Math.min(p[1], x.to || 2022)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`);
    }
    fx.innerHTML = facts.map(f => f.startsWith('<table') ? f : `<p>${A.esc(f)}</p>`).join('');
  }

  /* ---------------- timeline of communist states ---------------- */
  function gantt(el) {
    el.classList.add('chart'); el.textContent = '';
    const P = A.meta.polities.slice().sort((a, b) => a.seg[0][0] - b.seg[0][0]);
    const EV = A.meta.events;
    const svg = d3.select(el).append('svg');
    let W = 0;
    function draw() {
      const narrow = W < 600, rh = 19, m = { t: 22, r: 12, b: 26, l: narrow ? 104 : 140 };
      const H = m.t + m.b + P.length * rh;
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const x = d3.scaleLinear().domain([1915, 2026]).range([m.l, W - m.r]);
      svg.append('g').attr('class', 'gridl').attr('transform', `translate(0,${m.t})`).call(d3.axisTop(x).ticks(narrow ? 5 : 11).tickFormat('').tickSize(-(H - m.t - m.b)));
      svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(narrow ? 5 : 11).tickFormat(String).tickSizeOuter(0));
      P.forEach((p, i) => {
        const y = m.t + i * rh;
        svg.append('text').attr('class', 'lab').attr('x', m.l - 6).attr('y', y + rh / 2 + 4).attr('text-anchor', 'end').style('cursor', p.isos.length === 1 ? 'pointer' : null).text(p.name)
          .on('click', () => { if (p.isos.length === 1 && A.ents[p.isos[0]]) location.hash = 'country-' + p.isos[0].toLowerCase(); });
        p.seg.forEach(s => {
          const x0 = x(s[0]), x1 = x(s[1] == null ? 2026 : s[1] + 0.9);
          svg.append('rect').attr('x', x0).attr('y', y + 3).attr('width', Math.max(2, x1 - x0)).attr('height', rh - 6).attr('rx', 3)
            .attr('fill', s[2] === 'nd' ? E.RULECOL.nd : E.RULECOL.ml).attr('opacity', p.part ? 0.7 : 1)
            .on('pointermove', ev => A.tipShow(ev, { h: p.name, rows: [{ k: s[2] === 'nd' ? 'Socialist-oriented state' : 'Communist party rule', v: `${s[0]}–${s[1] == null ? 'today' : s[1]}` }], f: p.note || (p.isos.length > 1 ? 'Today: ' + p.isos.map(A.name).join(', ') : '') }))
            .on('pointerleave', A.tipHide);
        });
        EV.filter(e => e.isos.some(c => p.isos.includes(c)) && e.y >= p.seg[0][0] - 1 && e.y <= (p.seg[p.seg.length - 1][1] || 2026) + 2 && !(p.id === 'DDR' && e.isos.length === 1 && e.isos[0] === 'DEU' && e.y < 1949))
          .forEach(e => {
            svg.append('circle').attr('cx', x(e.y + 0.5)).attr('cy', y + rh / 2).attr('r', 4.2).attr('fill', e.dir === 'market' ? 'var(--c6)' : e.dir === 'state' ? 'var(--c8)' : 'var(--muted)').attr('stroke', 'var(--card)').attr('stroke-width', 1.5).style('cursor', 'pointer')
              .on('pointermove', ev => A.tipShow(ev, { h: e.t, rows: [{ k: String(e.y) + (e.y1 ? '–' + e.y1 : ''), v: E.DIR[e.dir] }], f: e.d }))
              .on('pointerleave', A.tipHide);
          });
      });
      const now = x(2025.5);
      svg.append('line').attr('x1', now).attr('x2', now).attr('y1', m.t - 4).attr('y2', H - m.b).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '3 3').attr('opacity', .5);
      svg.append('text').attr('class', 'zl').attr('x', now - 4).attr('y', m.t - 8).attr('text-anchor', 'end').text('2025');
    }
    new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - W) > 2) { W = w; draw(); } }).observe(el);
    A.exportable(el, { title: 'A century of communist rule', source: 'Wikipedia, List of communist states (checked 2026-12-15)', csv: () => [['state', 'from', 'to', 'kind', 'present-day countries']].concat(P.flatMap(p => p.seg.map(s => [p.name, s[0], s[1] == null ? '' : s[1], s[2] === 'nd' ? 'socialist-oriented (national democratic) state' : 'communist party rule', p.isos.join(' ')]))) });
  }
})(window.A);
