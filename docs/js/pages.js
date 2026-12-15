/* History, Future, Insights, Sources views */
(function (A) {
  const d3 = window.d3;
  const BORDER_YEARS = [-3000, -1000, -500, -200, -1, 400, 800, 1000, 1200, 1300, 1400, 1492, 1530, 1600, 1700, 1783, 1800, 1815, 1880, 1900, 1914, 1920, 1938, 1945, 1960, 1994, 2010];
  const bfile = y => y < 0 ? 'bc' + (-y) : String(y);
  const blabel = y => y === -1 ? '1 BCE' : A.yr(y);
  const PREC = { 1: 'approximate border', 2: 'moderately precise border', 3: 'border fixed by international law' };

  function worldPopAt(y, wld) {
    const wl = A.meta.world_long;
    if (y >= 1800) { const v = A.at(wld.s.pop, Math.min(y, 2023)); return v ? { v, src: y >= 1950 ? 'UN WPP 2024' : 'Gapminder estimate' } : null; }
    // interpolate HYDE sparse points
    const ys = wl.hyde_y, vs = wl.hyde_v; let i = 0; while (i < ys.length - 1 && ys[i + 1] < y) i++;
    if (y <= ys[0]) return { v: vs[0], src: 'HYDE 3.3 estimate' };
    const t = (y - ys[i]) / (ys[i + 1] - ys[i]);
    const v = Math.exp(Math.log(vs[i]) + t * (Math.log(vs[i + 1]) - Math.log(vs[i])));
    return { v, src: 'HYDE 3.3 estimate, interpolated' };
  }

  /* ---------------- HISTORY ---------------- */
  A.renderHistory = async function (root) {
    const evs = await A.events(); const wld = await A.loadCountry('WLD');
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>How wars, plagues, empires and policies shaped the world's population</h1>
      <p class="lede muted">Borders moved, empires rose and fell, epidemics and famines cut populations down, and governments tried to steer how many children people had. Step through 5,000 years of political maps, then read the events behind the numbers.</p>
      <div class="row" style="margin:10px 0"><span class="yr" id="h-yr" style="font:800 40px/1 Archivo,sans-serif"></span><span class="muted" id="h-pop"></span><span class="spacer"></span><button class="btn" id="h-play" type="button">▶ Play</button></div>
      <div class="yearsteps" id="h-steps" role="group" aria-label="Map year">${BORDER_YEARS.map(y => `<button type="button" data-y="${y}" aria-pressed="false">${A.esc(blabel(y))}</button>`).join('')}</div>
      <div class="histmap" id="h-map" style="margin-top:10px"></div>
      <div class="keyrow" id="h-leg" style="color:var(--onDeepMuted)"></div>
      <p class="tiny" style="color:var(--onDeepMuted)">Colours group each territory with the state or empire that ruled it (colonies take their colonial power's colour); the largest powers get named colours. Borders before the 19th century are approximate and many regions had no fixed borders at all. Map data: <a href="https://github.com/aourednik/historical-basemaps" target="_blank" rel="noopener">historical-basemaps</a> by André Ourednik (GPL-3.0), a work in progress; verify against other sources for academic use.</p>
    </div></div>
    <div class="band"><div class="wrap">
      <h2>Events that reshaped populations</h2>
      <p class="intro">Each entry is a short, sourced summary. Where UN or Gapminder data show the impact, a small chart is drawn straight from the data; death tolls are given as the ranges historians use, because exact numbers are rarely known.</p>
      <div class="filters" id="h-cat"><button type="button" data-c="" aria-pressed="true">All</button>${Object.keys(A.CATS).map(k => `<button type="button" data-c="${k}" aria-pressed="false">${A.esc(A.CATS[k])}</button>`).join('')}</div>
      <div class="events" id="h-events"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>The demographic transition, in real data</h2>
      <p class="intro">Demographers describe a common path: (1) high births and deaths; (2) deaths fall, population booms; (3) births follow down; (4) both low; and, increasingly, (5) deaths exceed births. Pick a country to see where it is on that path.</p>
      <div class="row" style="margin-bottom:10px"><label class="sr" for="h-dt">Country</label><select id="h-dt">${A.entOptions('KOR', true)}</select>
      ${['NER', 'NGA', 'IND', 'MEX', 'KOR', 'JPN', 'ITA'].map(i => `<button class="btn" type="button" data-dt="${i}">${A.esc(A.name(i))}</button>`).join('')}</div>
      <div class="grid g2"><div><h3>Birth and death rates per 1,000</h3><div id="h-dt1"></div></div><div><h3>Population</h3><div id="h-dt2"></div></div></div>
      <p class="cap">UN WPP 2024 estimates (1950–2023) and medium projection (2024–2100).</p>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);

    // ---- borders map
    const el = $('h-map'); const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Historical borders map');
    const proj = d3.geoNaturalEarth1(); const path = d3.geoPath(proj); let W = 0, cur = 2010, timer = null;
    const land = A.rewind(topojson.merge(A.geo, A.geo.objects.countries.geometries.filter(g => g.id !== 'ATA' && !(g.properties && g.properties.n === 'Antarctica'))));
    async function show(y) {
      cur = y; root.querySelectorAll('#h-steps button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === y));
      const act = root.querySelector(`#h-steps button[data-y="${y}"]`); if (act) { const box = act.parentNode; box.scrollTo({ left: act.offsetLeft - box.offsetLeft - box.clientWidth / 2 + act.offsetWidth / 2, behavior: 'smooth' }); }
      $('h-yr').textContent = blabel(y);
      const wp = worldPopAt(y, wld); $('h-pop').textContent = wp ? `World population about ${A.bigLong(wp.v)} (${wp.src})` : '';
      const topo = await A.loadBorders(bfile(y));
      if (cur !== y) return;
      const fs = A.rewind(topojson.feature(topo, topo.objects.b)).features.filter(f => f.geometry && d3.geoCentroid(f)[1] > -60);
      const area = {}; fs.forEach(f => { const k = f.properties.SUBJECTO || f.properties.NAME || '?'; f.k = k; area[k] = (area[k] || 0) + d3.geoArea(f); });
      const top = Object.keys(area).filter(k => k !== '?').sort((a, b) => area[b] - area[a]).slice(0, 8);
      const greys = ['light-dark(#c9c2b4,#4a4f55)', 'light-dark(#b9c4bb,#3f4a45)', 'light-dark(#c4bcc9,#4a4452)', 'light-dark(#bfc9cf,#3d4850)'];
      const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
      const col = k => top.includes(k) ? A.CAT[top.indexOf(k)] : greys[hash(k) % greys.length];
      draw(fs, col);
      $('h-leg').innerHTML = top.map((k, i) => `<span><i class="box" style="background:${A.CAT[i]}"></i>${A.esc(k)}</span>`).join('');
    }
    let lastFs = null, lastCol = null;
    function draw(fs, col) {
      if (fs) { lastFs = fs; lastCol = col; } fs = lastFs; col = lastCol; if (!W || !fs) return;
      const H = Math.round(W * 0.5);
      proj.fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
      svg.attr('viewBox', `0 0 ${W} ${H}`); svg.selectAll('*').remove();
      svg.append('path').attr('class', 'land').attr('d', path(land));
      svg.append('g').selectAll('path').data(fs).join('path').attr('d', path).attr('fill', f => col(f.k)).attr('opacity', f => f.properties.BORDERPRECISION === 1 ? .8 : 1)
        .on('pointermove', (ev, f) => A.tipShow(ev, { h: f.properties.NAME || 'Unnamed', rows: [{ k: 'Ruled by / part of', v: f.properties.SUBJECTO || '–' }], f: PREC[f.properties.BORDERPRECISION] || '' }))
        .on('pointerleave', A.tipHide);
      // labels for the largest few polities
      const big = fs.map(f => ({ f, a: d3.geoArea(f) })).sort((a, b) => b.a - a.a).slice(0, W < 600 ? 8 : 18);
      const seen = [];
      big.forEach(({ f }) => { const c = path.centroid(f); if (!isFinite(c[0])) return; if (seen.some(s => Math.abs(s[0] - c[0]) < 70 && Math.abs(s[1] - c[1]) < 14)) return; seen.push(c); svg.append('text').attr('class', 'histlab').attr('x', c[0]).attr('y', c[1]).attr('text-anchor', 'middle').text(f.properties.NAME); });
    }
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - W) > 2) { W = w; draw(); } }); ro.observe(el);
    root.querySelectorAll('#h-steps button').forEach(b => b.onclick = () => { stopH(); show(+b.dataset.y); });
    function stopH() { if (timer) { clearInterval(timer); timer = null; $('h-play').textContent = '▶ Play'; } }
    A.stopHistory = stopH;
    $('h-play').onclick = () => {
      if (timer) return stopH();
      let i = BORDER_YEARS.indexOf(cur); if (i >= BORDER_YEARS.length - 1) i = -1;
      $('h-play').textContent = '❚❚ Pause';
      const step = () => { i++; if (i >= BORDER_YEARS.length) return stopH(); show(BORDER_YEARS[i]); };
      step(); timer = setInterval(step, A.reduced ? 2500 : 1600);
    };
    show(1914);

    // ---- events
    const sorted = evs.slice().sort((a, b) => a.y[0] - b.y[0]);
    const renderCat = c => { A.renderEvents($('h-events'), c ? sorted.filter(e => e.cat === c) : sorted); };
    root.querySelectorAll('#h-cat button').forEach(b => b.onclick = () => { root.querySelectorAll('#h-cat button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderCat(b.dataset.c); });
    renderCat('');
    if (A.pendingEvent) { const id = A.pendingEvent; A.pendingEvent = null; setTimeout(() => { const t = root.querySelector('#ev-' + id); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300); }

    // ---- transition
    let c1, c2;
    async function dt(iso) {
      const c = await A.loadCountry(iso); $('h-dt').value = iso;
      const s1 = [{ name: 'Birth rate', color: 'var(--c1)', pts: A.pts(c.s.cbr), tierInd: 'cbr' }, { name: 'Death rate', color: 'var(--c2)', pts: A.pts(c.s.cdr), tierInd: 'cdr' }];
      const o1 = { series: s1, height: 280, endLabels: true, fmt: v => v.toFixed(0) };
      const o2 = Object.assign({ height: 280, fmt: (v, sh) => sh ? A.bigAx(v) : A.big(v) }, A.entitySeries(c, 'pop', { from: 1950 }));
      if (!c1) { c1 = A.lineChart($('h-dt1'), o1); c2 = A.lineChart($('h-dt2'), o2); } else { c1.update(o1); c2.update(o2); }
    }
    $('h-dt').onchange = e => dt(e.target.value);
    root.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => dt(b.dataset.dt));
    dt('KOR');
  };

  /* ---------------- FUTURE ---------------- */
  A.renderFuture = async function (root) {
    const wld = await A.loadCountry('WLD'); const s = wld.s;
    const pk = A.pts(s.pop, 2024).reduce((a, b) => b[1] > a[1] ? b : a);
    const ins = await A.insights();
    const I = id => ins.insights.find(x => x.id === id);
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>The world is projected to peak at ${(pk[1] / 1e9).toFixed(1)} billion in ${pk[0]}, older and more African than ever</h1>
      <p class="lede muted">UN World Population Prospects 2024 medium projection, with 80% and 95% prediction intervals. Projections are not forecasts of certainty: they extend today's trends in fertility, mortality and migration using statistical models, and the range widens the further out you look.</p>
      <div class="stats" style="margin-top:14px">
        <div class="stat"><div class="k">World population, 2100</div><div class="v">${A.esc(A.big(A.at(s.pop, 2100)))}</div><div class="d">95% range <b>${A.esc(A.big(A.at(s.pop_95l, 2100)))} – ${A.esc(A.big(A.at(s.pop_95u, 2100)))}</b></div></div>
        <div class="stat"><div class="k">Births per woman, 2100</div><div class="v">${A.at(s.tfr, 2100).toFixed(2)}</div><div class="d">2023: <b>${A.at(s.tfr, 2023).toFixed(2)}</b></div></div>
        <div class="stat"><div class="k">Median age, 2100</div><div class="v">${A.at(s.median_age, 2100).toFixed(1)}</div><div class="d">2023: <b>${A.at(s.median_age, 2023).toFixed(1)}</b></div></div>
        <div class="stat"><div class="k">Aged 65+, 2100</div><div class="v">${A.at(s.pct65, 2100).toFixed(1)}%</div><div class="d">2023: <b>${A.at(s.pct65, 2023).toFixed(1)}%</b></div></div>
        <div class="stat"><div class="k">Life expectancy, 2100</div><div class="v">${A.at(s.lex, 2100).toFixed(1)}</div><div class="d">2023: <b>${A.at(s.lex, 2023).toFixed(1)}</b></div></div>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <h2>World population, 1950–2100</h2>
      <div id="f-world"></div>${A.bandKey(true, true)}
      <p class="cap">${A.esc(I('world-peak').text)}</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>When does each country peak?</h2>
      <p class="intro">Year of maximum population between 1950 and 2100, from UN estimates and the medium projection. ${A.esc(I('past-peak').title)}.</p>
      <div id="f-peakmap"></div>
      <div class="keyrow" id="f-peakleg"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <div class="grid g2">
        <div><h2>${A.esc(I('shrink-2100').title)}</h2>${A.barsHTML(I('shrink-2100').bars.map(([i, v]) => ({ iso: i, name: A.name(i), v })), { fmt: v => A.signed(v, 0) + '%' })}<p class="cap">${A.esc(I('shrink-2100').unit)}, countries over 1 million people. UN medium projection.</p></div>
        <div><h2>${A.esc(I('grow-2100').title)}</h2>${A.barsHTML(I('grow-2100').bars.map(([i, v]) => ({ iso: i, name: A.name(i), v })), { fmt: v => A.signed(v, 0) + '%' })}<p class="cap">${A.esc(I('grow-2100').unit)}, countries over 1 million people. UN medium projection.</p></div>
      </div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>${A.esc(I('africa-share').title)}</h2>
      <p class="intro">${A.esc(I('africa-share').text)}</p>
      <div id="f-share"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>An ageing planet</h2>
      <div class="pyr-wrap"><div><h3>World population pyramid, 2100 (outline: 2023)</h3><div id="f-pyr"></div></div>
      <div><h3>Median age, 2023 → 2100</h3><p class="small muted">The 20 most populous countries in 2023.</p><div id="f-dumb"></div></div></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>How the projections are made, and how they can be wrong</h2>
      <div class="grid g3">
        <div class="card"><h3>Fertility</h3><p class="small">The UN models each country's fertility path with a Bayesian hierarchical model: high-fertility countries are expected to decline, and very-low-fertility countries to recover slightly, as some countries that went through the transition first have done. Recent record lows in East Asia, Europe and the Americas suggest the recovery may not come.</p></div>
        <div class="card"><h3>Mortality and migration</h3><p class="small">Life expectancy keeps rising, more slowly as it gets high. Net migration follows recent levels and, for the first time in WPP 2024, carries its own uncertainty. Wars, pandemics and policy shifts are not predictable and are not in the model.</p></div>
        <div class="card"><h3>Reading the ranges</h3><p class="small">The 95% band means the UN model gives a 95% chance the true value falls inside it, if the model is right. The low and high variants are scenarios with 0.5 fewer or more births per woman than the medium path. Other institutions, such as IHME and the Wittgenstein Centre, project an earlier and lower world peak.</p></div>
      </div>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    A.bindIsoLinks(root);
    A.lineChart($('f-world'), Object.assign({ height: 360, fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v) }, A.entitySeries(wld, 'pop', { from: 1950 })));
    // peak map
    const md = await A.loadMap('pop');
    const peak = {};
    for (const iso of A.isoList) { const a = md.v[iso]; if (!a) continue; let best = -1, by = null; for (let y = 1950; y <= 2100; y++) { const v = a[y - md.y0]; if (v != null && v > best) { best = v; by = y; } } peak[iso] = by; }
    const bins = [[1950, 2023, 'Already peaked (by 2023)', '#6f290c'], [2024, 2049, 'Peaks 2024–2049', '#e56a2b'], [2050, 2079, 'Peaks 2050–2079', '#f8b06e'], [2080, 2099, 'Peaks 2080–2099', '#fde6cf'], [2100, 2100, 'Still growing in 2100', 'light-dark(#257de0,#338ced)']];
    const bin = y => bins.find(b => y >= b[0] && y <= b[1]);
    A.worldMap($('f-peakmap'), {
      label: 'Map of the year each country reaches its maximum population',
      colorOf: iso => peak[iso] ? bin(peak[iso])[3] : null,
      tip: (iso, ev, f) => { if (!peak[iso]) return A.tipShow(ev, { h: f.properties.n, rows: [{ k: 'Peak year', v: 'no data' }] }); A.tipShow(ev, { h: A.name(iso), rows: [{ k: 'Peak year', v: peak[iso] === 2100 ? '2100 or later' : String(peak[iso]) }, { k: 'Peak population', v: A.big(md.v[iso][peak[iso] - md.y0]) }, { k: '2023', v: A.big(md.v[iso][2023 - md.y0]) }], f: peak[iso] > A.LAST_OBS ? 'Projection (UN medium)' : 'Official data (UN WPP 2024)' }); },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); }
    });
    $('f-peakleg').innerHTML = bins.map(b => `<span><i class="box" style="background:${b[3]}"></i>${A.esc(b[2])} (${A.isoList.filter(i => peak[i] && bin(peak[i]) === b).length})</span>`).join('');
    // share
    const ents = ['ASI', 'AFR', 'EUR', 'LAC', 'NAC', 'OCE']; const cs = {};
    await Promise.all(ents.map(async e => cs[e] = await A.loadCountry(e)));
    A.shareArea($('f-share'), { keys: ents, years: d3.range(1950, 2101), val: (k, y) => A.at(cs[k].s.pop, y), name: k => A.name(k), height: 320 });
    // pyramid
    A.pyramid($('f-pyr'), { pyr: wld.pyr, year: 2100, ghost: 2023, pct: true, height: 400 });
    // dumbbell
    const big = A.isoList.map(i => [i, A.mval(md, i, 2023)]).filter(x => x[1]).sort((a, b) => b[1].v - a[1].v).slice(0, 20).map(x => x[0]);
    const ma = await A.loadMap('median_age');
    const rows = big.map(i => ({ i, a: A.mval(ma, i, 2023).v, b: A.mval(ma, i, 2100).v })).sort((p, q) => q.b - p.b);
    const sx = v => ((v - 10) / 55 * 100).toFixed(1);
    $('f-dumb').innerHTML = `<div class="bars">${rows.map(r => `<div class="br link" data-iso="${r.i}"><span class="n">${A.esc(A.name(r.i))}</span><span class="t" style="background:transparent;height:18px"><span style="position:absolute;top:8px;height:2px;left:${sx(Math.min(r.a, r.b))}%;width:${Math.abs(sx(r.b) - sx(r.a))}%;background:var(--line)"></span><span title="2023" style="position:absolute;top:3px;width:12px;height:12px;border-radius:50%;left:calc(${sx(r.a)}% - 6px);background:var(--c1)"></span><span title="2100" style="position:absolute;top:3px;width:12px;height:12px;border-radius:50%;left:calc(${sx(r.b)}% - 6px);background:var(--c2);border:2px dashed var(--card)"></span></span><span class="v">${r.a.toFixed(0)}→${r.b.toFixed(0)}</span></div>`).join('')}</div>
      <div class="keyrow"><span><i class="box" style="background:var(--c1);border-radius:50%;width:10px"></i>2023 (estimate)</span><span><i class="box" style="background:var(--c2);border-radius:50%;width:10px"></i>2100 (projection)</span><span>scale: 10 to 65 years</span></div>`;
    A.bindIsoLinks($('f-dumb'));
  };

  /* ---------------- INSIGHTS ---------------- */
  A.renderInsights = async function (root) {
    const ins = await A.insights();
    const corrIdx = ins.corr;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Surprising statistics, anomalies and correlations</h1>
      <p class="lede muted">Every figure on this page is calculated directly from the datasets in the atlas when it was built; nothing is typed in by hand. Correlations describe patterns across countries, not causes.</p>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="ins" id="i-cards"></div>
    </div></div>
    <div class="band sec" id="corr"><div class="wrap">
      <h2>Explore correlations</h2>
      <p class="intro">Each bubble is a country, sized by population and coloured by region. Choose any two indicators and a year; press play to watch countries move through time. Pearson's r and the rank correlation (Spearman's ρ) update live.</p>
      <div class="corr" id="i-presets">${corrIdx.map((c, i) => `<button type="button" data-c="${i}"><div class="r">r = ${c.r.toFixed(2)}</div><div class="small"><b>${A.esc(A.ind[c.x].label)}</b> vs <b>${A.esc(A.ind[c.y].label)}</b>${c.logx ? ' (log)' : ''}, ${c.year}, n=${c.n}</div><div class="tiny muted">${A.esc(c.note)}</div></button>`).join('')}</div>
      <div class="row" style="margin:16px 0 8px">
        <label class="small muted" for="i-x">X</label><select id="i-x">${A.indOptions('gdp')}</select>
        <label class="small muted" for="i-y">Y</label><select id="i-y">${A.indOptions('lex')}</select>
        <label class="small muted"><input type="checkbox" id="i-lx" checked style="width:20px;height:20px;vertical-align:-4px"> log X</label>
        <label class="small muted"><input type="checkbox" id="i-ly" style="width:20px;height:20px;vertical-align:-4px"> log Y</label>
        <label class="small muted"><input type="checkbox" id="i-tr" checked style="width:20px;height:20px;vertical-align:-4px"> trend line</label>
      </div>
      <div class="timebar"><span class="yr" id="i-yr"></span><button class="btn" id="i-play" type="button">▶ Play</button><span id="i-sl" style="flex:1;display:flex"></span><span id="i-r" class="num" style="font-weight:700"></span></div>
      <div id="i-sc" style="margin-top:8px"></div>
      <div class="keyrow" id="i-leg"></div>
      <p class="cap" id="i-cap"></p>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    // cards
    const wld = await A.loadCountry('WLD');
    const cards = ins.insights.map((it, k) => `<div class="card"><div class="cat">${A.esc(it.cat)}</div><h3>${A.esc(it.title)}</h3><p class="small">${A.esc(it.text)}</p><div data-k="${k}"></div></div>`).join('');
    $('i-cards').innerHTML = cards;
    ins.insights.forEach(async (it, k) => {
      const box = $('i-cards').querySelector(`[data-k="${k}"]`);
      if (it.bars) { box.innerHTML = A.barsHTML(it.bars.map(([i, v]) => ({ iso: i, name: A.name(i), v })), { fmt: v => (Math.abs(v) >= 100 ? Math.round(v) : (+v).toFixed(/births per woman/.test(it.unit || '') ? 2 : 1)) + (it.unit && it.unit.startsWith('%') ? '%' : '') }) + `<p class="cap">${A.esc(it.unit || '')}</p>`; A.bindIsoLinks(box); return; }
      if (it.peaks) { box.innerHTML = A.barsHTML(it.peaks.map(([i, y]) => ({ iso: i, name: A.name(i), v: y - 1950, label: y })), { fmt: v => String(v + 1950), max: 150 }) + '<p class="cap">Bar length: years from 1950 to the peak (2100 = still growing).</p>'; A.bindIsoLinks(box); return; }
      const ch = it.chart; if (!ch) return;
      const d = document.createElement('div'); box.appendChild(d);
      if (ch.kind === 'line') { A.lineChart(d, Object.assign({ height: 200, fmt: (v, sh) => A.fmt(ch.ind, v, sh) }, A.entitySeries(await A.loadCountry(ch.iso), ch.ind, { from: ch.y[0] }))); }
      else if (ch.kind === 'multi') { const c = await A.loadCountry(ch.iso); A.lineChart(d, { height: 200, endLabels: true, series: ch.inds.map((ind, i) => ({ name: ({ pct_u15: 'Under 15', pct65: '65+', births: 'Births', deaths: 'Deaths' })[ind] || ind, color: A.CAT[i], pts: A.pts(c.s[ind], ch.y[0], ch.y[1]), tierInd: 'pop' })), fmt: (v, sh) => ch.inds[0].startsWith('pct') ? v.toFixed(0) + '%' : A.big(v, sh ? 0 : null) }); }
      else if (ch.kind === 'multi2') { const cs = await Promise.all(ch.isos.map(A.loadCountry)); A.lineChart(d, { height: 220, endLabels: true, series: cs.map((c, i) => ({ name: c.name, color: A.CAT[i], pts: A.pts(c.s[ch.ind], ch.y[0], ch.y[1]), tierInd: ch.ind })), fmt: (v, sh) => A.fmt(ch.ind, v, sh), yMin0: ch.ind !== 'srb', refLine: ch.ind === 'srb' ? 105 : null }); }
      else if (ch.kind === 'share') { const cs = {}; await Promise.all(ch.isos.map(async e => cs[e] = await A.loadCountry(e))); A.shareArea(d, { keys: ch.isos, years: d3.range(ch.y[0], ch.y[1] + 1), val: (kk, y) => A.at(cs[kk].s.pop, y), name: kk => A.name(kk), height: 220 }); }
    });
    // scatter explorer
    const st = { x: 'gdp', y: 'lex', year: 2023, lx: true, ly: false, tr: true };
    let mx, my, mp, sc = null, timer = null;
    const yrs = () => { const a = A.ind[st.x], b = A.ind[st.y]; return [Math.max(a.y0, b.y0, 1800), Math.min(a.y1, b.y1, 2100)]; };
    function stopS() { if (timer) { clearInterval(timer); timer = null; $('i-play').textContent = '▶ Play'; } }
    A.stopInsights = stopS;
    async function load() {
      [mx, my, mp] = await Promise.all([A.loadMap(st.x), A.loadMap(st.y), A.loadMap('pop')]);
      const [a, b] = yrs(); if (st.year < a || st.year > b) st.year = Math.min(b, 2023);
      $('i-sl').innerHTML = A.slider('i-range', a, b, st.year, A.ind[st.x].src.includes('wpp') ? st.x : st.y);
      $('i-range').addEventListener('input', e => { stopS(); st.year = +e.target.value; draw(); });
      draw(true);
    }
    function pointsFor(y) {
      return A.isoList.map(iso => {
        const a = A.mval(mx, iso, y), b = A.mval(my, iso, y), p = A.mval(mp, iso, Math.min(y, 2100));
        const E = A.ents[iso];
        return { iso, name: E.name, reg: E.reg, x: a ? a.v : null, y: b ? b.v : null, xy: a && a.y, yy: b && b.y, s: p ? p.v : 0 };
      });
    }
    function draw(full) {
      $('i-yr').textContent = st.year; const r = $('i-range'); if (r) r.value = st.year;
      const pts = pointsFor(st.year);
      const ok = pts.filter(p => p.x != null && p.y != null && (!st.lx || p.x > 0) && (!st.ly || p.y > 0));
      const pr = ok.map(p => [st.lx ? Math.log(p.x) : p.x, st.ly ? Math.log(p.y) : p.y]);
      const rr = A.corr(pr);
      const rank = arr => { const o = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r2 = new Array(arr.length); o.forEach((x, i) => r2[x[1]] = i); return r2; };
      const rho = ok.length > 5 ? A.corr(rank(pr.map(p => p[0])).map((v, i) => [v, rank(pr.map(p => p[1]))[i]])) : null;
      $('i-r').textContent = rr == null ? 'too few countries' : `r = ${rr.toFixed(2)} · ρ = ${rho.toFixed(2)} · n = ${ok.length}`;
      if (full || !sc) {
        // fixed axes across all years for smooth animation
        const [a, b] = yrs(); const allX = [], allY = [];
        for (const iso of A.isoList) { for (let y = a; y <= b; y += 5) { const u = A.mval(mx, iso, y), w = A.mval(my, iso, y); if (u) allX.push(u.v); if (w) allY.push(w.v); } }
        const q = (arr, p) => { const s2 = arr.slice().sort((m, n) => m - n); return s2[Math.floor(p * (s2.length - 1))]; };
        const clipX = [q(allX, 0.002), q(allX, 0.998)], clipY = [q(allY, 0.002), q(allY, 0.998)];
        const o = { points: () => pointsFor(st.year), allX: clipX, allY: clipY, logx: st.lx, logy: st.ly, trend: st.tr, year: st.year, yearLabel: String(st.year), xLabel: A.ind[st.x].label, yLabel: A.ind[st.y].label, fx: (v, sh) => A.fmt(st.x, v, sh), fy: (v, sh) => A.fmt(st.y, v, sh), hl: A.compare.filter(i => !A.isAgg(i)), maxSize: 1.45e9, height: 480 };
        if (!sc) sc = A.scatter($('i-sc'), o); else sc.update(o);
        $('i-leg').innerHTML = A.REG.map((r2, i) => `<span><i class="box" style="background:${A.CAT[i]}"></i>${A.esc(r2)}</span>`).join('') + '<span>Outlined and labelled: your comparison list</span>';
        $('i-cap').innerHTML = `X: ${A.srcLinks(A.ind[st.x].src)}. Y: ${A.srcLinks(A.ind[st.y].src)}. Where a value is missing for the year, the latest of the previous 10 years is used for non-UN series (shown in the tooltip). Axes clipped to the 0.2nd–99.8th percentile.`;
      } else sc.update({ year: st.year, yearLabel: String(st.year), trend: st.tr });
    }
    $('i-x').onchange = e => { st.x = e.target.value; stopS(); load(); };
    $('i-y').onchange = e => { st.y = e.target.value; stopS(); load(); };
    $('i-lx').onchange = e => { st.lx = e.target.checked; draw(true); };
    $('i-ly').onchange = e => { st.ly = e.target.checked; draw(true); };
    $('i-tr').onchange = e => { st.tr = e.target.checked; draw(true); };
    $('i-play').onclick = () => {
      if (timer) return stopS();
      const [a, b] = yrs(); if (st.year >= Math.min(b, 2100)) st.year = a;
      $('i-play').textContent = '❚❚ Pause';
      timer = setInterval(() => { if (st.year >= b) return stopS(); st.year++; draw(); }, A.reduced ? 500 : 160);
    };
    root.querySelectorAll('#i-presets button').forEach(b => b.onclick = () => {
      const c = corrIdx[+b.dataset.c]; stopS();
      st.x = c.x; st.y = c.y; st.lx = c.logx; st.ly = c.logy; st.year = c.year;
      $('i-x').value = c.x; $('i-y').value = c.y; $('i-lx').checked = c.logx; $('i-ly').checked = c.logy;
      load(); $('i-sc').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    await load();
  };

  /* ---------------- SOURCES ---------------- */
  A.renderSources = async function (root) {
    const S = A.src;
    const uses = { wpp: 'Population by age and sex, births, deaths, fertility, life expectancy, migration, sex ratios, 1950–2023 estimates and 2024–2100 projections with uncertainty; death rates, childbearing and migration by age for the Analysis simulator', gm: 'Population, fertility and life expectancy 1800–1949; child mortality 1800–2100; GDP per person; extreme poverty; migrant stocks', wdi: 'Urbanisation, literacy, schooling enrolment, infant and maternal mortality, refugees, remittances, inequality, women\'s work, land area', hyde: 'Country and regional population estimates from 10,000 BCE to 1750', owid_school: 'Average years of schooling, 1870–2017', owid_lex: 'Life expectancy before 1800 for a few countries', owid_urban: 'Urbanisation before 1960', owid_lit: 'Literacy before 1970', owid_hyde_reg: 'Regional population totals in the long run', factbook: 'Ethnic groups, religions and languages (text and shares)', ne: 'Present-day country borders for the maps', hb: 'Historical borders 3000 BCE–2010 CE', ims: 'Migrants by country of birth and country of residence, 1990–2024 (Migration page arcs, regional table and country totals)', wup: 'Population of 302 cities that reach 2 million, city size classes and the share of people living in cities, 1950–2050 (Cities page and city bubbles on the map)' };
    root.innerHTML = `
    <div class="hero band"><div class="wrap"><h1>Sources and methods</h1><p class="lede muted">Everything in the atlas comes from free, public datasets. Nothing is invented: where data do not exist, the atlas shows a gap.</p></div></div>
    <div class="band"><div class="wrap">
      <h2>Four kinds of numbers</h2>
      <div class="grid g4" style="margin-top:12px">
        <div class="card"><p>${A.tierChip('obs')}</p><p class="small">Estimates published by the UN Population Division (World Population Prospects 2024, 1950–2023) or the World Bank, based on censuses, surveys and civil registration. Even these are modelled: for countries with weak registration, UN figures rest on surveys and demographic models, and they are revised every two years. Solid lines.</p></div>
        <div class="card"><p>${A.tierChip('hist')}</p><p class="small">Reconstructions of the past by historians and demographers: Gapminder (1800–1949), HYDE 3.3 (before 1800), Riley, Clio Infra, Maddison, Lee-Lee and Barro-Lee. Before about 1800 uncertainty is large, often a factor of two or more. Dotted lines and a beige background on charts.</p></div>
        <div class="card"><p>${A.tierChip('proj')}</p><p class="small">UN medium projection from 2024 to 2100, with 80% and 95% prediction intervals and the low and high fertility variants where available. Gapminder income projections after 2024 are also marked as projections. Dashed lines and a blue background.</p></div>
        <div class="card"><p><span class="tier mod">Model result</span></p><p class="small">Calculations this site makes on the data above, shown on the <a href="#analysis">Analysis</a> and <a href="#tools">Tools</a> pages: a what-if simulator, a crisis detector, a test for echoes in births, fitted fertility curves, remaining life expectancy from UN death rates, and the lookalike similarity search. They are labelled, drawn in purple, explained with their method, and never mixed into the data series.</p></div>
      </div>
      <p class="note" style="margin-top:14px">Year boundaries: UN WPP 2024 estimates run to 2023, so 2024 onwards is projection even though those years have passed; national statistics published since may differ. The atlas uses the WPP 2024 revision; the UN revises these figures every two years, so newer revisions may shift some numbers.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Datasets</h2>
      <div class="scroll"><table class="stack srcs-table"><thead><tr><th>Dataset</th><th>Publisher</th><th>Used for</th><th>Licence</th><th>Links</th></tr></thead><tbody>
      ${Object.keys(S).map(k => `<tr><td class="rh">${A.esc(S[k].name)}</td><td data-l="Publisher">${A.esc(S[k].org)}</td><td class="small" data-l="Used for">${A.esc(uses[k] || '')}</td><td data-l="Licence">${A.esc(S[k].license || '')}</td><td class="small" data-l="Links"><a href="${A.esc(S[k].url)}" target="_blank" rel="noopener">publisher</a>${S[k].via ? ` · <a href="${A.esc(S[k].via)}" target="_blank" rel="noopener">mirror used</a>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="cap">History texts cite encyclopedias and primary institutions (UN, WHO, UNHCR, UNAIDS, SlaveVoyages and others) in each entry. Charts use <a href="https://d3js.org" target="_blank" rel="noopener">D3</a> (ISC licence) and <a href="https://github.com/topojson/topojson-client" target="_blank" rel="noopener">topojson-client</a> (ISC).</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Indicators</h2>
      <div class="scroll"><table class="stack"><thead><tr><th>Indicator</th><th>Unit</th><th>Years</th><th>Source</th></tr></thead><tbody>
      ${A.meta.ind.map(i => `<tr><td class="rh">${A.esc(i.label)}</td><td class="small" data-l="Unit">${A.esc(i.unit)}</td><td class="num small" data-l="Years">${i.y0}–${i.y1}</td><td class="small" data-l="Source">${A.srcLinks(i.src)}</td></tr>`).join('')}
      </tbody></table></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Methods and caveats</h2>
      <div class="grid g2">
        <div><h3>Borders</h3><p class="small">All country series use present-day borders back in time (for example, "Germany in 1900" means the territory of today's Germany). The historical maps are a separate layer and show the borders of their time. Kosovo, Taiwan, Palestine and other territories are shown as the UN WPP lists them; this implies no position on their status.</p>
        <h3>Calculated indicators</h3><p class="small">Median age, the shares under 15, 65+ and 80+, dependency ratios and the whole-population sex ratio are calculated from UN single-year age data. Density divides UN population by World Bank land area (latest year). The female–male life expectancy gap subtracts UN figures. Shocks on country pages are flagged automatically from year-on-year changes in UN data.</p>
        <h3>Gaps and missing years</h3><p class="small">UN series are complete for 1950–2100. World Bank, Gapminder migration and schooling series are irregular; maps and rankings then show the latest value from up to 10 earlier years, always with its year. Missing countries are grey.</p></div>
        <div><h3>Joining series</h3><p class="small">Gapminder's population series uses UN WPP 2024 from 1950, so the 1949–1950 join is seamless. For fertility and life expectancy, Gapminder's pre-1950 reconstructions can differ slightly from the UN's 1950 value, so a small step at 1950 can appear.</p>
        <h3>Ethnicity, religion and language</h3><p class="small">These come from the CIA World Factbook, which compiles national sources of different years and definitions. Shares are parsed from its text; when the text cannot be parsed cleanly, only the text is shown. Categories are not comparable across countries.</p>
        <h3>Migration and cities</h3><p class="small">Migration arcs show the UN's bilateral migrant <i>stocks</i> (people born in one country living in another), not yearly flows; the UN does not publish worldwide bilateral flow data. City figures use the UN's single worldwide definition of a city (degree of urbanisation), so they differ from administrative city limits and from each country's own "urban" statistics. Both are published every five years (migration also for 2024) and are never interpolated.</p>
        <h3>Demographic window</h3><p class="small">The Tools page classifies each country and year with the UN's definition: the window is open while children under 15 are under 30% of the population and people 65+ under 15%.</p>
        <h3>What is not here yet</h3><p class="small">Sub-national data and Pew Research religion projections are not included, because no machine-readable copy was reachable for this build. Additions should follow the same rule: public, citable, and labelled.</p></div>
      </div>
    </div></div>`;
  };
})(window.A);
