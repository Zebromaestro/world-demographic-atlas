/* Home view: world map with time slider, rankings side panel, world stats, long-run chart */
(function (A) {
  const d3 = window.d3;
  const st = { ind: 'tfr', year: 2023, playing: null, order: 'desc', cities: false };
  try { const s = JSON.parse(localStorage.getItem('wda-map') || '{}'); if (s.ind) st.ind = s.ind; if (s.year) st.year = s.year; if (s.cities) st.cities = true; } catch (e) { }
  const save = () => {
    try { localStorage.setItem('wda-map', JSON.stringify({ ind: st.ind, year: st.year, cities: st.cities })); } catch (e) { }
    if (!st.playing) A.setQS({ ind: st.ind, y: st.year, cities: st.cities ? 1 : null });
  };

  A.worldMap = function (el, opts) {
    // opts: {colorOf(iso)->color|null, tip(iso, ev), click(iso), sel}
    el.classList.add('mapwrap'); el.textContent = '';
    const feats = A.geoFeats;
    const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', opts.label || 'World map');
    const g = svg.append('g');
    const proj = d3.geoNaturalEarth1();
    const path = d3.geoPath(proj);
    let W = 0, H = 0, paths, K = 1;
    // optional layer drawn above the countries (arcs, bubbles): opts.overlay(g, proj, W, H, k)
    function overlay() {
      if (!opts.overlay || !W) return;
      let o = g.select('g.ovl'); if (o.empty()) o = g.append('g').attr('class', 'ovl');
      o.selectAll('*').remove(); opts.overlay(o, proj, W, H, K);
    }
    function layout(w) {
      W = w; H = Math.round(w * 0.5);
      proj.fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
      svg.attr('viewBox', `0 0 ${W} ${H}`);
      g.selectAll('*').remove();
      g.append('path').attr('class', 'grat').attr('d', path(d3.geoGraticule10()));
      paths = g.selectAll('path.c').data(feats).join('path').attr('class', 'c').attr('d', path)
        .on('pointermove', (ev, f) => opts.tip(f.id, ev, f))
        .on('pointerleave', A.tipHide)
        .on('click', (ev, f) => opts.click && opts.click(f.id));
      recolor(); overlay();
    }
    function recolor() {
      if (!paths) return;
      paths.attr('fill', f => opts.colorOf(f.id) || 'var(--nodata)').classed('sel', f => opts.sel && opts.sel.includes(f.id));
    }
    const zoom = d3.zoom().scaleExtent([1, 12]).on('zoom', ev => { g.attr('transform', ev.transform); K = ev.transform.k; if (opts.onZoom) opts.onZoom(g.select('g.ovl'), K); });
    svg.call(zoom).on('wheel.zoom', null);
    const zb = document.createElement('div'); zb.className = 'zoom';
    zb.innerHTML = '<button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Reset zoom" style="font-size:14px">⟲</button>';
    el.appendChild(zb);
    const [bi, bo, br] = zb.querySelectorAll('button');
    bi.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.6);
    bo.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
    br.onclick = () => svg.transition().duration(300).call(zoom.transform, d3.zoomIdentity);
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - W) > 2) layout(w); });
    ro.observe(el);
    if (opts.csv) A.exportable(el, { csv: opts.csv, title: opts.title, source: opts.source });
    return { recolor, overlay, set(o) { Object.assign(opts, o); recolor(); }, proj: () => proj, k: () => K };
  };

  A.renderExplore = async function (root) {
    if (A.qs.ind && A.ind[A.qs.ind]) st.ind = A.qs.ind;
    if (A.qint('y', 1800, 2100)) st.year = A.qint('y', 1800, 2100);
    if (A.qs.cities != null) st.cities = A.qs.cities === '1';
    const W = A.ents.WLD; const wld = await A.loadCountry('WLD');
    const s = wld.s;
    const p23 = A.at(s.pop, 2023);
    const pk = A.pts(s.pop).reduce((a, b) => b[1] > a[1] ? b : a);
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>${A.esc((p23 / 1e9).toFixed(1))} billion people in 2023, heading for a peak of ${A.esc((pk[1] / 1e9).toFixed(1))} billion in ${pk[0]}</h1>
      <p class="lede muted">Explore how every country's population grew, aged, moved and changed, from the first farmers to UN projections for 2100. Pick an indicator, drag through time, click any country for its full profile.</p>
      <div class="explore-top">
        <div>
          <div class="row" style="margin-bottom:10px">
            <label class="sr" for="m-ind">Indicator</label>
            <select id="m-ind">${A.indOptions(st.ind)}</select>
            <button class="btn" id="m-play" type="button" aria-label="Play through time">▶ Play</button>
            <span id="m-tier"></span>
            <label class="mapopts"><input type="checkbox" id="m-cities"${st.cities ? ' checked' : ''}> City bubbles</label>
          </div>
          <div class="timebar" style="margin-bottom:12px"><span class="yr" id="m-yr"></span><span id="m-slider" style="flex:1;display:flex"></span></div>
          <div id="m-map"></div>
          <div id="m-leg" style="margin-top:10px"></div>
          <p class="tiny muted" style="margin-top:6px" id="m-src"></p>
          <p class="tiny muted" id="m-cnote" hidden></p>
        </div>
        <aside class="side card" style="color:var(--ink)">
          <div class="row"><h3 style="margin:0" id="m-side-h">Ranking</h3><span class="spacer"></span>
            <div class="seg" role="group" aria-label="Order"><button type="button" data-o="desc" aria-pressed="true">Highest</button><button type="button" data-o="asc" aria-pressed="false">Lowest</button></div></div>
          <p class="tiny muted" id="m-side-sub" style="margin:6px 0 8px"></p>
          <ol class="toplist" id="m-top"></ol>
          <a class="btn ghost" href="#rankings" style="margin-top:10px;width:100%;justify-content:center">Full rankings</a>
        </aside>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <h2>The world at a glance</h2>
      <p class="intro muted">UN estimates for 2023, compared with 1950 and the medium projection for 2100.</p>
      <div class="stats" id="w-stats"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <div class="row"><h2 style="margin:0">Twelve thousand years of population</h2><span class="spacer"></span>
        <div class="seg" role="group" aria-label="Scale"><button type="button" data-s="lin" aria-pressed="false">Linear</button><button type="button" data-s="log" aria-pressed="true">Log scale</button></div></div>
      <p class="intro">For almost all of history, population grew imperceptibly. HYDE reconstructions put humanity at about ${A.esc(A.bigLong(A.meta.world_long.hyde_v[0]))} people in 10,000 BCE; it took until about 1800 to reach one billion, and only about 220 years more to reach eight, in 2022. The time axis is stretched so recent centuries are readable. Red markers are events; hover them.</p>
      <div id="w-long"></div>
      <div class="keyrow"><span><i style="border-top-style:dotted;border-top-width:3px"></i>Historical estimate (HYDE 3.3 to 1750, Gapminder 1800–1949)</span><span><i></i>Official data (UN WPP 2024, 1950–2023)</span><span><i style="border-top-style:dashed"></i>Projection (UN medium, with 95% interval)</span></div>
      <p class="cap">Sources: ${A.srcLinks(['hyde', 'gm', 'wpp'])}. Estimates before 1800 are very uncertain; different scholars' figures for year 1 CE range roughly from 170 to 300 million.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Where to go next</h2>
      <div class="grid g4" style="margin-top:14px">
        <a class="card" href="#country-jpn" style="text-decoration:none;color:inherit"><h3>Country profiles</h3><p class="muted small">Animated pyramids that follow a generation through time, plus fertility, mortality, migration, religion and language for 236 places.</p></a>
        <a class="card" href="#tools-rank" style="text-decoration:none;color:inherit"><h3>Where would I rank?</h3><p class="muted small">Enter a birth year and country: how many people are older than you, how big your generation is, and what has changed since.</p></a>
        <a class="card" href="#tools-dividend" style="text-decoration:none;color:inherit"><h3>Demographic dividend</h3><p class="muted small">Which countries are entering, in, or leaving the window when workers outnumber dependants.</p></a>
        <a class="card" href="#tools-lookalikes" style="text-decoration:none;color:inherit"><h3>Country lookalikes</h3><p class="muted small">Which country today looks like Japan in 1970? Demographic matches across countries and years.</p></a>
        <a class="card" href="#migration" style="text-decoration:none;color:inherit"><h3>Migration corridors</h3><p class="muted small">Where 304 million migrants were born and where they live now, 1990–2024, on an arc map.</p></a>
        <a class="card" href="#cities" style="text-decoration:none;color:inherit"><h3>Cities and megacities</h3><p class="muted small">How 300 big cities grew from 1975 and where the UN expects megacities by 2050.</p></a>
        <a class="card" href="#compare" style="text-decoration:none;color:inherit"><h3>Compare countries</h3><p class="muted small">Overlay population pyramids and trends for up to eight places.</p></a>
        <a class="card" href="#history" style="text-decoration:none;color:inherit"><h3>History and borders</h3><p class="muted small">Empires and colonies on a time slider, and 45 events that reshaped populations.</p></a>
      </div>
    </div></div>`;

    // ---- map
    let md = null, scale = null;
    const $ = id => root.querySelector('#' + id);
    const map = A.worldMap($('m-map'), {
      label: 'World map coloured by the selected indicator',
      colorOf: iso => { if (!md) return null; const r = A.mval(md, iso, st.year); return r ? scale(r.v) : null; },
      tip: (iso, ev, f) => {
        const nm = A.ents[iso] ? A.name(iso) : f.properties.n;
        if (!md) return;
        const r = A.mval(md, iso, st.year);
        A.tipShow(ev, { h: nm, rows: [{ k: A.ind[st.ind].label, v: r ? A.fmt(st.ind, r.v) : 'no data' }], f: r ? (r.y !== st.year ? `Latest value: ${r.y} · ` : st.year + ' · ') + A.tierLabel[A.tier(st.ind, r.y)] + ' · click for profile' : (A.ents[iso] ? 'click for profile' : '') });
      },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); },
      overlay: (g, proj, w, h, k) => { if (st.cities && cityData) A.drawCityBubbles(g, proj, cityData, A.cityStep(cityData, st.year), { k, w, small: true }); },
      onZoom: (g, k) => A.zoomBubbles && A.zoomBubbles(g, k),
      title: () => `${A.ind[st.ind].label}, ${st.year}`,
      source: () => `${A.labelU(st.ind)}. Source: ${A.ind[st.ind].src.map(k => A.src[k] ? A.src[k].org.split(';')[0] : k).join(', ')}.` + (st.cities && cityData ? ' Cities: UN World Urbanization Prospects 2025.' : ''),
      csv: () => {
        const rows = [['iso3', 'country', 'year', A.labelU(st.ind), 'value year', 'status']];
        A.isoList.forEach(iso => { const r = md ? A.mval(md, iso, st.year) : null; rows.push([iso, A.name(iso), st.year, r ? r.v : '', r ? r.y : '', r ? A.tierLabel[A.tier(st.ind, r.y)] : 'no data']); });
        return rows;
      }
    });
    let cityData = null;
    async function cityLayer() {
      const note = $('m-cnote');
      if (st.cities && !cityData) { try { cityData = await A.loadCities(); } catch (e) { cityData = null; } }
      map.overlay();
      if (!st.cities || !cityData) { note.hidden = true; return; }
      const i = A.cityStep(cityData, st.year);
      note.hidden = false;
      note.innerHTML = i == null ? `City bubbles cover 1975–2050 (UN World Urbanization Prospects 2025); none are shown for ${st.year}.`
        : `Bubbles: the ${cityData.cities.length} cities that reach 2 million people by 2050, sized by population in ${cityData.y0 + i * cityData.step} (UN WUP 2025, ${cityData.y0 + i * cityData.step > 2025 ? 'projection' : 'estimate'}; city sizes are published every 5 years). <a href="#cities">More on cities</a>.`;
    }
    $('m-cities').onchange = e => { st.cities = e.target.checked; save(); cityLayer(); };
    async function setInd(id) {
      st.ind = id; stop();
      md = await A.loadMap(id);
      const m = A.ind[id];
      if (st.year < md.y0 || st.year > md.y1) st.year = Math.min(md.y1, Math.max(md.y0, 2023));
      scale = A.scaleFor(id, md);
      $('m-slider').innerHTML = A.slider('m-range', md.y0, md.y1, st.year, id);
      $('m-range').addEventListener('input', e => { stop(); setYear(+e.target.value); });
      $('m-leg').innerHTML = A.legendHTML(id, scale);
      $('m-src').innerHTML = `${A.esc(A.labelU(id))}. Source: ${A.srcLinks(m.src)}.${A.fillBack(id) ? ' Where a country has no value for the chosen year, its latest value from the previous 10 years is shown.' : ''}`;
      setYear(st.year);
    }
    function setYear(y) {
      st.year = y; save();
      $('m-yr').textContent = y;
      const r = $('m-range'); if (r && +r.value !== y) r.value = y;
      const t = A.tier(st.ind, y);
      $('m-tier').innerHTML = A.tierChip(t);
      map.recolor();
      if (st.cities) cityLayer();
      side();
    }
    function side() {
      if (!md) return;
      const rows = A.isoList.map(iso => { const r = A.mval(md, iso, st.year); return r ? { iso, name: A.name(iso), v: r.v, y: r.y } : null; }).filter(Boolean);
      rows.sort((a, b) => st.order === 'desc' ? b.v - a.v : a.v - b.v);
      $('m-side-h').textContent = A.ind[st.ind].label;
      $('m-side-sub').textContent = `${st.year} · ${rows.length} countries and territories with data`;
      $('m-top').innerHTML = rows.slice(0, 12).map((r, i) => `<li data-iso="${r.iso}"><span class="rk">${i + 1}</span><span>${A.esc(r.name)}</span><span class="v">${A.esc(A.fmt(st.ind, r.v, true))}${r.y !== st.year ? `<small class="muted"> ${r.y}</small>` : ''}</span></li>`).join('');
      A.bindIsoLinks($('m-top'));
    }
    function stop() { if (st.playing) { clearInterval(st.playing); st.playing = null; $('m-play').textContent = '▶ Play'; save(); } }
    $('m-play').onclick = () => {
      if (st.playing) return stop();
      if (st.year >= md.y1) st.year = md.y0;
      $('m-play').textContent = '❚❚ Pause';
      const step = md.y1 - md.y0 > 150 ? 2 : 1;
      st.playing = setInterval(() => { const y = Math.min(md.y1, st.year + step); setYear(y); if (y >= md.y1) stop(); }, A.reduced ? 400 : 110);
    };
    $('m-ind').onchange = e => setInd(e.target.value);
    root.querySelectorAll('.side .seg button').forEach(b => b.onclick = () => { st.order = b.dataset.o; root.querySelectorAll('.side .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); side(); });
    A.stopExplore = stop;
    await setInd(st.ind);
    if (st.cities) cityLayer();

    // ---- stats
    const stat = (k, ind, v23, v50, v2100, f) => `<div class="stat"><div class="k">${A.esc(k)}</div><div class="v">${A.esc(f(v23))}</div><div class="d">1950: <b>${A.esc(f(v50))}</b> · 2100: <b>${A.esc(f(v2100))}</b></div></div>`;
    const g = (ind, y) => A.at(s[ind], y);
    $('w-stats').innerHTML = [
      stat('Population', 'pop', g('pop', 2023), g('pop', 1950), g('pop', 2100), v => A.big(v)),
      stat('Births per year', 'births', g('births', 2023), g('births', 1950), g('births', 2100), v => A.big(v)),
      stat('Deaths per year', 'deaths', g('deaths', 2023), g('deaths', 1950), g('deaths', 2100), v => A.big(v)),
      stat('Births per woman', 'tfr', g('tfr', 2023), g('tfr', 1950), g('tfr', 2100), v => v.toFixed(2)),
      stat('Life expectancy', 'lex', g('lex', 2023), g('lex', 1950), g('lex', 2100), v => v.toFixed(1) + ' yrs'),
      stat('Median age', 'median_age', g('median_age', 2023), g('median_age', 1950), g('median_age', 2100), v => v.toFixed(1)),
      stat('Aged 65+', 'pct65', g('pct65', 2023), g('pct65', 1950), g('pct65', 2100), v => v.toFixed(1) + '%')
    ].join('');

    // ---- long-run chart
    const wl = A.meta.world_long;
    const hy = wl.hyde_y.map((y, i) => [y, wl.hyde_v[i]]).filter(p => p[1] != null);
    const gm = A.pts(s.pop, 1800, 1949), un = A.pts(s.pop, 1950, 2100);
    const all = hy.concat(gm, un);
    const ev = await A.events();
    const evs = ev.filter(e => ['neolithic', 'black-death', 'americas', 'flu-1918', 'ww2', 'china-famine', 'covid', 'justinian', 'mongols', 'mortality-revolution', 'ww1'].includes(e.id))
      .map(e => ({ x0: e.y[0], x1: e.y[1], t: e.t, go: () => { A.pendingEvent = e.id; location.hash = 'history'; } }));
    let logS = true;
    const brk = { d: [-10000, -1000, 1000, 1700, 1900, 2023, 2100], r: [0, .14, .3, .45, .66, .88, 1] };
    const ch = A.lineChart($('w-long'), {
      height: 340, series: [{ name: 'World population', color: 'var(--c1)', pts: all, tierFn: y => y < 1950 ? 'hist' : (y <= A.LAST_OBS ? 'obs' : 'proj') }],
      bands: [{ name: '95% range', cls: 'band95', color: 'var(--c1)', lo: A.pts(s.pop_95l), hi: A.pts(s.pop_95u) }],
      log: true, logMin: 1e6, xBreaks: brk, xTicks: [-10000, -5000, -1000, 0, 1000, 1500, 1800, 1900, 1950, 2000, 2050, 2100], xTicksNarrow: [-10000, 1500, 1950, 2100], xfmt: A.yr,
      fmt: (v, short) => short ? A.bigAx(v) : A.bigLong(v), events: evs, zones: false
    });
    root.querySelectorAll('.sec .seg button[data-s]').forEach(b => b.onclick = () => {
      logS = b.dataset.s === 'log'; root.querySelectorAll('.sec .seg button[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b));
      ch.update({ log: logS });
    });
  };
})(window.A);
