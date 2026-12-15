/* Migration corridors (UN International Migrant Stock 2024) and cities (UN World Urbanization Prospects 2025).
   Data files are built by build/features.py; both pages show published UN figures only. */
(function (A) {
  const d3 = window.d3;
  A.loadMig = () => A.once('mig', () => A.fetchJSON('data/mig.json'));
  A.loadCities = () => A.once('cities', () => A.fetchJSON('data/cities.json'));

  /* ---------- shared map helpers ---------- */
  let CEN = null;
  /* centre of a country's largest polygon (so France is placed in Europe, the USA on the mainland) */
  A.centroid = function (iso) {
    if (!CEN) {
      CEN = {};
      A.geoFeats.forEach(f => {
        const g = f.geometry; if (!g) return;
        let poly = g;
        if (g.type === 'MultiPolygon') {
          let best = null, ba = -1;
          g.coordinates.forEach(c => { const a = d3.geoArea({ type: 'Polygon', coordinates: c }); if (a > ba) { ba = a; best = c; } });
          poly = { type: 'Polygon', coordinates: best };
        }
        CEN[f.id] = d3.geoCentroid(poly);
      });
    }
    return CEN[iso] || null;
  };
  const arcD = (p0, p1, bend) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const mx = (p0[0] + p1[0]) / 2 - dy * bend, my = (p0[1] + p1[1]) / 2 + dx * bend;
    return `M${p0[0].toFixed(1)},${p0[1].toFixed(1)}Q${mx.toFixed(1)},${my.toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
  };
  const TEAL = ['light-dark(#e3ebee,#1b2a34)', 'light-dark(#c8d8de,#223747)', 'light-dark(#a6c0ca,#2a475a)', 'light-dark(#84a8b5,#335a70)', 'light-dark(#648ea0,#3e6f89)', 'light-dark(#47748a,#4d87a4)', 'light-dark(#2f5b70,#629fc0)'];
  const stepScale = (th, cols) => v => { if (v == null || isNaN(v)) return null; let i = 0; while (i < th.length && v >= th[i]) i++; return cols[i]; };
  const rampHTML = (th, cols, fmt, note) => `<div class="legend"><div><div class="ramp">${cols.map(c => `<b style="background:${c}"></b>`).join('')}</div>
    <div class="ticks"><span></span>${th.map(t => `<span>${A.esc(fmt(t))}</span>`).join('')}</div></div><span class="small">${A.esc(note || '')}</span>
    <span class="small"><i style="display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--nodata);vertical-align:-2px"></i> no data</span></div>`;
  const yearSteps = (id, years, cur) => `<div class="yearsteps" id="${id}" role="group" aria-label="Year">${years.map((y, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${y}</button>`).join('')}</div>`;
  const mill = v => v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 1 : 2) + ' m' : A.big(v);

  /* ---------- city bubbles (also used on the main map) ---------- */
  A.cityStep = function (cd, year) {
    const last = cd.y0 + (cd.n - 1) * cd.step;
    if (year < cd.y0 || year > last + cd.step - 1) return null;
    return Math.min(cd.n - 1, Math.floor((year - cd.y0) / cd.step));
  };
  A.cityPop = (c, i) => { const j = i - c.f; return j >= 0 && j < c.v.length ? c.v[j] : null; }; // thousands
  const cityYear = (cd, i) => cd.y0 + i * cd.step;
  const cityTier = y => y <= 2025 ? 'obs' : 'proj';
  const BUB = v => v >= 10000 ? 'light-dark(#173f7a,#9cc6f5)' : v >= 5000 ? 'light-dark(#2f6fc0,#6aa5ea)' : 'light-dark(#5b97dd,#3f7ac4)';
  A.drawCityBubbles = function (g, proj, cd, i, o) {
    o = o || {};
    if (i == null) return;
    const vmax = cd.vmax || (cd.vmax = d3.max(cd.cities, c => d3.max(c.v)));
    const rmax = (o.w || 1000) * (o.small ? 0.017 : 0.024);
    const k = o.k || 1, f = Math.pow(k, 0.75);
    const data = cd.cities.map((c, ci) => { const v = A.cityPop(c, i); if (v == null) return null; const p = proj([c.lon, c.lat]); return p ? { c, ci, v, x: p[0], y: p[1], r0: Math.max(1.2, Math.sqrt(v / vmax) * rmax) } : null; })
      .filter(Boolean).sort((a, b) => b.v - a.v);
    const yr = cityYear(cd, i);
    g.selectAll('circle.bub').data(data).join('circle').attr('class', d => 'bub' + (o.sel && o.sel.includes(d.ci) ? ' sel' : ''))
      .attr('cx', d => d.x).attr('cy', d => d.y).attr('r', d => d.r0 / f).attr('fill', d => BUB(d.v)).attr('fill-opacity', .72)
      .attr('stroke', 'var(--card)').attr('stroke-width', .8).attr('vector-effect', 'non-scaling-stroke')
      .on('pointermove', (ev, d) => {
        const first = A.cityPop(d.c, d.c.f), y1 = cityYear(cd, d.c.f), v25 = A.cityPop(d.c, A.cityStep(cd, 2025)), v50 = A.cityPop(d.c, cd.n - 1);
        A.tipShow(ev, { h: d.c.n + (d.c.cap ? ' (capital)' : ''), rows: [{ k: A.name(d.c.iso), v: '' }, { k: String(yr), v: A.big(d.v * 1000) }, { k: String(y1), v: first != null ? A.big(first * 1000) : '–' }, { k: '2025', v: v25 != null ? A.big(v25 * 1000) : '–' }, { k: '2050 (projection)', v: v50 != null ? A.big(v50 * 1000) : '–' }], f: `${yr > 2025 ? 'Projection' : 'Official data'} · UN WUP 2025, urban agglomeration (degree of urbanisation)` + (o.onClick ? ' · click to chart it' : '') });
      })
      .on('pointerleave', A.tipHide)
      .on('click', (ev, d) => { ev.stopPropagation(); if (o.onClick) o.onClick(d.ci); });
    const labs = o.labels ? data.slice(0, o.labels) : [];
    g.selectAll('text.clab').data(labs).join('text').attr('class', 'clab').attr('x', d => d.x + d.r0 / f + 3 / k).attr('y', d => d.y + 4 / k).attr('font-size', 11 / k).attr('stroke-width', 3 / k)
      .text(d => d.c.n.replace(/^.*\((.+)\)$/, '$1'));
  };
  A.zoomBubbles = function (g, k) {
    if (!g || g.empty()) return; const f = Math.pow(k, 0.75);
    g.selectAll('circle.bub').attr('r', d => d.r0 / f);
    g.selectAll('text.clab').attr('x', d => d.x + d.r0 / f + 3 / k).attr('y', d => d.y + 4 / k).attr('font-size', 11 / k).attr('stroke-width', 3 / k);
  };
  const shortCity = n => n.replace(/^.*\((.+)\)$/, '$1');

  /* =================================== MIGRATION =================================== */
  let migTimer = null;
  A.stopMigration = () => { if (migTimer) { clearInterval(migTimer); migTimer = null; const b = document.getElementById('g-play'); if (b) b.textContent = '▶ Play'; } };
  const REG_AT = { 'Africa': [18, 4], 'Asia': [92, 33], 'Europe': [16, 51], 'Latin America & Caribbean': [-61, -11], 'Northern America': [-101, 43], 'Oceania': [137, -25] };
  const REG_FILL = ['light-dark(#f4d9c6,#4a3326)', 'light-dark(#d4e4f5,#233a52)', 'light-dark(#d9e9d0,#2c4229)', 'light-dark(#f2e2b4,#4a3f1f)', 'light-dark(#e5d9f3,#3a2f4f)', 'light-dark(#cbe9e2,#1f4540)'];
  const MIG_IN = 'var(--c1)', MIG_OUT = 'var(--c2)', MIG_TOP = 'light-dark(#0b3a4f,#e8eef3)';

  A.renderMigration = async function (root) {
    root.innerHTML = '<div class="err">Loading migration data…</div>';
    const M = await A.loadMig();
    const Y = M.years, NY = Y.length, idx = {}; M.iso.forEach((c, i) => idx[c] = i);
    const wpop = Y.map((_, k) => d3.sum(Object.values(M.tot), t => t.pop[k] || 0));
    const st = { mode: A.qs.mode === 'reg' ? 'reg' : 'cty', yi: NY - 1, iso: null, dir: A.qs.dir === 'out' ? 'out' : 'in' };
    const qy = A.qint('y', Y[0], Y[NY - 1]); if (qy && Y.includes(qy)) st.yi = Y.indexOf(qy);
    const qc = (A.qs.c || '').toUpperCase(); if (M.tot[qc]) st.iso = qc;
    const W24 = M.world[NY - 1], share24 = W24 / wpop[NY - 1] * 100;
    const opts = M.iso.filter(i => A.ents[i]).sort((a, b) => A.name(a).localeCompare(A.name(b)));
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>${A.esc((W24 / 1e6).toFixed(0))} million people live outside the country where they were born</h1>
      <p class="lede muted">That is ${share24.toFixed(1)}% of humanity in ${Y[NY - 1]}, up from ${(M.world[0] / 1e6).toFixed(0)} million (${(M.world[0] / wpop[0] * 100).toFixed(1)}%) in ${Y[0]}. Each arc joins a country of birth to a country of residence; pick a country to see where its emigrants live and where its immigrants come from.</p>
      <div class="row" style="margin-top:10px">
        <div class="seg" role="group" aria-label="View" id="g-mode"><button type="button" data-m="cty" aria-pressed="${st.mode === 'cty'}">Countries</button><button type="button" data-m="reg" aria-pressed="${st.mode === 'reg'}">Between regions</button></div>
        <label class="sr" for="g-iso">Country</label>
        <select id="g-iso"><option value="">Largest corridors worldwide</option>${opts.map(i => `<option value="${i}"${i === st.iso ? ' selected' : ''}>${A.esc(A.name(i))}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="Direction" id="g-dir"><button type="button" data-d="in" aria-pressed="${st.dir === 'in'}">Who lives here</button><button type="button" data-d="out" aria-pressed="${st.dir === 'out'}">Who left</button></div>
      </div>
      <div class="row" style="margin:12px 0"><span class="yr" id="g-yr" style="font:800 clamp(28px,3.4vw,44px)/1 Archivo,sans-serif"></span><button class="btn" id="g-play" type="button">▶ Play</button>${yearSteps('g-years', Y, st.yi)}<span id="g-tier"></span></div>
      <div class="explore-top">
        <div><div id="g-map" class="flowmap"></div><div id="g-leg" style="margin-top:10px"></div><p class="tiny muted" id="g-key" style="margin-top:6px"></p></div>
        <aside class="side card" style="color:var(--ink)"><h3 id="g-side-h" style="margin:0"></h3><p class="tiny muted" id="g-side-sub" style="margin:6px 0 10px"></p><div id="g-list"></div></aside>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div id="g-detail"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Between world regions</h2>
      <p class="intro">Rows are where migrants were born, columns where they live, in millions, in <span id="g-myr"></span>. The diagonal is migration within a region, such as Europeans living in another European country, which is the largest single flow on the map.</p>
      <div class="scroll"><table class="matrix" id="g-matrix"></table></div>
      <p class="cap">Source: ${A.srcLinks(['ims'])}. Countries grouped into the UN's six SDG-style continental regions used across the atlas; migrants whose origin is unknown are not in the table.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Migrants over time</h2>
      <div class="grid g2" style="margin-top:12px">
        <div><h3>Number of international migrants</h3><div id="g-tot"></div><p class="cap">World total of people living outside their country of birth or citizenship (UN DESA, mid-year).</p></div>
        <div><h3>Share of world population</h3><div id="g-share"></div><p class="cap">International migrants as % of the world's population, same source.</p></div>
      </div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>How to read these numbers</h2>
      <div class="grid g2">
        <p class="small">${A.tierChip('obs')} These are <b>migrant stocks</b>, not yearly flows. The arc from Mexico to the United States counts everyone born in Mexico who lives in the United States in that year, however long ago they moved. A thinner arc in a later year means fewer such people alive and still there, through deaths, returns or onward moves, not necessarily that fewer moved.</p>
        <p class="small">Most countries count people by country of birth; ${Object.values(M.tot).filter(t => t.basis === 'foreign citizens').length} count foreign citizens instead (so their children born locally may be counted too), and a few are UN imputations; each country's basis is shown when you select it. Refugees are included, and for many countries the UN adds refugee figures that censuses miss. Origins are unknown for some migrants, so corridors add up to less than the totals. Corridors that never reach 1,000 people are left out. Source: ${A.srcLinks(['ims'])}, ${A.esc(A.src.ims.license)}.</p>
      </div>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);

    function selected() {
      // corridors to draw: [o, d, values[], key]
      const k = st.yi;
      if (st.mode === 'reg') {
        const out = [];
        M.regions.forEach((ro, i) => M.regions.forEach((rd, j) => { if (i !== j) out.push({ o: ro, d: rd, v: M.reg[i][j], reg: true }); }));
        return out;
      }
      let list = M.c;
      if (st.iso) { const t = idx[st.iso]; list = list.filter(c => st.dir === 'in' ? c[1] === t : c[0] === t); }
      return list.map(c => ({ o: M.iso[c[0]], d: M.iso[c[1]], v: c.slice(2) })).filter(c => c.v[k] > 0)
        .sort((a, b) => b.v[k] - a.v[k]).slice(0, st.iso ? 20 : 40);
    }

    // shading
    const TH = [1, 2.5, 5, 10, 20, 40], shade = stepScale(TH, TEAL);
    const shareOf = (iso, k) => { const t = M.tot[iso]; if (!t || !t.pop[k]) return null; return (st.dir === 'out' && st.iso ? t.emi[k] : t.imm[k]) / t.pop[k] * 100; };
    const regOf = iso => A.ents[iso] ? A.ents[iso].reg : null;
    const map = A.worldMap($('g-map'), {
      label: 'World map of migration corridors',
      colorOf: iso => st.mode === 'reg' ? (regOf(iso) ? REG_FILL[M.regions.indexOf(regOf(iso))] : null) : shade(shareOf(iso, st.yi)),
      sel: st.iso ? [st.iso] : [],
      tip: (iso, ev, f) => {
        const t = M.tot[iso], k = st.yi, nm = A.ents[iso] ? A.name(iso) : f.properties.n;
        if (!t) return A.tipShow(ev, { h: nm, rows: [{ k: 'No migrant stock data', v: '' }] });
        A.tipShow(ev, { h: nm, rows: [{ k: 'Born abroad, living here', v: A.big(t.imm[k]) + ' (' + (t.imm[k] / t.pop[k] * 100).toFixed(1) + '%)' }, { k: 'Born here, living abroad', v: A.big(t.emi[k]) + ' (' + (t.emi[k] / t.pop[k] * 100).toFixed(1) + '% of home pop.)' }], f: `${Y[k]} · counted as ${t.basis}${t.ref ? ', refugees added' : ''} · click to select` });
      },
      click: iso => { if (st.mode === 'reg') return; if (M.tot[iso] && A.ents[iso]) { st.iso = st.iso === iso ? null : iso; $('g-iso').value = st.iso || ''; draw(); } },
      overlay: (g, proj, w, h, kz) => drawArcs(g, proj, w, kz),
      onZoom: (g, kz) => { if (g && !g.empty()) g.selectAll('text.anchor').attr('font-size', 12 / kz).attr('stroke-width', 3 / kz); },
      title: () => st.mode === 'reg' ? `Migrants between world regions, ${Y[st.yi]}` : st.iso ? `${st.dir === 'in' ? 'Where immigrants in ' + A.name(st.iso) + ' were born' : 'Where emigrants from ' + A.name(st.iso) + ' live'}, ${Y[st.yi]}` : `Largest migration corridors, ${Y[st.yi]}`,
      source: () => 'Arcs: people born in one country living in another (migrant stock). Source: UN DESA International Migrant Stock 2024.',
      csv: () => { const rows = [['origin (born in)', 'destination (lives in)'].concat(Y.map(String)).concat(['status'])]; selected().forEach(c => rows.push([c.reg ? c.o : A.name(c.o), c.reg ? c.d : A.name(c.d)].concat(c.v).concat(['Official data (UN estimate)']))); return rows; }
    });

    function drawArcs(g, proj, w, kz) {
      const list = selected(), k = st.yi;
      const defs = g.append('defs');
      const col = st.mode === 'reg' ? MIG_TOP : !st.iso ? MIG_TOP : st.dir === 'in' ? MIG_IN : MIG_OUT;
      const vmax = d3.max(list, c => d3.max(c.v)) || 1;
      const sw = d3.scaleSqrt().domain([0, vmax]).range([0, w * (st.mode === 'reg' ? 0.028 : 0.016)]);
      const pt = (key) => { const ll = st.mode === 'reg' ? REG_AT[key] : A.centroid(key); return ll ? proj(ll) : null; };
      list.slice().sort((a, b) => b.v[k] - a.v[k]).reverse().forEach((c, i) => {
        const p0 = pt(c.o), p1 = pt(c.d); if (!p0 || !p1 || (Math.abs(p0[0] - p1[0]) < 1 && Math.abs(p0[1] - p1[1]) < 1)) return;
        const id = 'mg' + i;
        const gr = defs.append('linearGradient').attr('id', id).attr('gradientUnits', 'userSpaceOnUse').attr('x1', p0[0]).attr('y1', p0[1]).attr('x2', p1[0]).attr('y2', p1[1]);
        gr.append('stop').attr('offset', '0%').attr('stop-color', col).attr('stop-opacity', .12);
        gr.append('stop').attr('offset', '100%').attr('stop-color', col).attr('stop-opacity', .85);
        g.append('path').attr('class', 'arc').attr('d', arcD(p0, p1, st.mode === 'reg' ? 0.18 : 0.22)).attr('stroke', `url(#${id})`).attr('stroke-width', Math.max(0.7, sw(c.v[k]))).attr('vector-effect', 'non-scaling-stroke')
          .on('pointermove', ev => {
            const on = c.reg ? c.o : A.name(c.o), dn = c.reg ? c.d : A.name(c.d);
            A.tipShow(ev, { h: `${on} → ${dn}`, rows: [{ k: String(Y[k]), v: mill(c.v[k]) }, { k: String(Y[0]), v: mill(c.v[0]) }, { k: 'Change', v: c.v[0] ? A.signed((c.v[k] / c.v[0] - 1) * 100, 0) + '%' : 'new' }], f: `People born in ${on} living in ${dn} · UN DESA migrant stock` + (c.reg ? '' : ' · click to follow') });
          })
          .on('pointerleave', A.tipHide)
          .on('click', ev => { ev.stopPropagation(); if (c.reg) return; const nx = st.iso === c.d ? c.o : c.d; st.iso = nx; $('g-iso').value = nx; draw(); });
        // destination dot
        g.append('circle').attr('cx', p1[0]).attr('cy', p1[1]).attr('r', Math.max(1.6, sw(c.v[k]) * 0.55)).attr('fill', col).attr('fill-opacity', .9).attr('pointer-events', 'none');
      });
      if (st.mode === 'reg') {
        M.regions.forEach((r, i) => {
          const p = proj(REG_AT[r]); const v = M.reg[i][i][k];
          g.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', Math.sqrt(v / d3.max(M.regions, (_, j) => d3.max(M.reg[j][j]))) * w * 0.04).attr('fill', 'none').attr('stroke', MIG_TOP).attr('stroke-width', 1.5).attr('stroke-dasharray', '3 3').attr('vector-effect', 'non-scaling-stroke').attr('opacity', .8);
          g.append('text').attr('class', 'anchor').attr('x', p[0]).attr('y', p[1] - 6).attr('text-anchor', 'middle').attr('font-size', 12 / kz).attr('stroke-width', 3 / kz).text(r.replace(' & Caribbean', ' & Carib.'));
          g.append('text').attr('class', 'anchor').attr('x', p[0]).attr('y', p[1] + 10).attr('text-anchor', 'middle').attr('font-size', 12 / kz).attr('stroke-width', 3 / kz).attr('font-weight', 400).text(`${(v / 1e6).toFixed(1)} m within`);
        });
      } else if (st.iso) {
        const p = A.centroid(st.iso); if (p) { const q = proj(p); g.append('circle').attr('cx', q[0]).attr('cy', q[1]).attr('r', 4).attr('fill', 'var(--accent)').attr('stroke', 'var(--card)').attr('stroke-width', 1.5); }
      }
    }

    function side() {
      const k = st.yi, list = selected().slice().sort((a, b) => b.v[k] - a.v[k]);
      if (st.mode === 'reg') {
        $('g-side-h').textContent = 'Largest flows between regions';
        $('g-side-sub').textContent = `${Y[k]} · born in → living in · migrant stock`;
        $('g-list').innerHTML = A.barsHTML(list.slice(0, 12).map(c => ({ name: `${c.o.replace(' & Caribbean', '')} → ${c.d.replace(' & Caribbean', '')}`, v: c.v[k], color: MIG_TOP })), { fmt: mill, link: false, two: true });
        return;
      }
      if (!st.iso) {
        $('g-side-h').textContent = 'Largest corridors';
        $('g-side-sub').textContent = `${Y[k]} · born in → living in · click a country on the map to explore it`;
      } else {
        const t = M.tot[st.iso];
        $('g-side-h').textContent = st.dir === 'in' ? `Born abroad, living in ${A.name(st.iso)}` : `Born in ${A.name(st.iso)}, living abroad`;
        $('g-side-sub').textContent = `${Y[k]} · ${A.big(st.dir === 'in' ? t.imm[k] : t.emi[k])} in total · top ${Math.min(15, list.length)} ${st.dir === 'in' ? 'countries of birth' : 'countries of residence'}`;
      }
      const rows = list.slice(0, 15).map(c => ({ iso: st.iso ? (st.dir === 'in' ? c.o : c.d) : c.d, name: st.iso ? A.name(st.dir === 'in' ? c.o : c.d) : `${A.name(c.o)} → ${A.name(c.d)}`, v: c.v[k], color: st.iso ? (st.dir === 'in' ? MIG_IN : MIG_OUT) : MIG_TOP }));
      $('g-list').innerHTML = rows.length ? A.barsHTML(rows, { fmt: mill, link: false, two: !st.iso }) : '<p class="muted small">No corridors of 1,000+ people recorded.</p>';
      $('g-list').querySelectorAll('.br[data-iso]').forEach(b => { b.classList.add('link'); b.onclick = () => { st.iso = b.dataset.iso; $('g-iso').value = st.iso; draw(); }; });
    }

    let ch1 = null, ch2 = null;
    function detail() {
      const box = $('g-detail');
      if (!st.iso) {
        box.innerHTML = `<h2>Pick a country</h2><p class="intro">Choose a country above or click it on the map to see how many of its people live abroad, how many immigrants it hosts, and how both have changed since ${Y[0]}.</p>`;
        return;
      }
      const t = M.tot[st.iso], k = st.yi, nm = A.name(st.iso);
      const pc = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–';
      const ch = (a, b) => b ? A.signed((a / b - 1) * 100, 0) + '% since ' + Y[0] : '';
      box.innerHTML = `<div class="row"><h2 style="margin:0">${A.esc(nm)}</h2><span class="spacer"></span><a class="btn ghost" href="#country-${st.iso.toLowerCase()}">Full profile →</a></div>
        <p class="small muted" style="margin:6px 0 14px">${A.tierChip('obs')} Counted as ${A.esc(t.basis)}${t.ref ? '; refugees added by the UN' : ''}. ${Y[k]} figures.</p>
        <div class="stats">
          <div class="stat"><div class="k">Immigrants living here</div><div class="v">${A.esc(A.big(t.imm[k]))}</div><div class="d"><b>${pc(t.imm[k], t.pop[k])}</b> of residents · ${ch(t.imm[k], t.imm[0])}</div></div>
          <div class="stat"><div class="k">Emigrants living abroad</div><div class="v">${A.esc(A.big(t.emi[k]))}</div><div class="d">equal to <b>${pc(t.emi[k], t.pop[k])}</b> of residents · ${ch(t.emi[k], t.emi[0])}</div></div>
          <div class="stat"><div class="k">Balance</div><div class="v">${A.esc((t.imm[k] >= t.emi[k] ? '+' : '−') + A.big(Math.abs(t.imm[k] - t.emi[k])))}</div><div class="d">${t.imm[k] >= t.emi[k] ? 'more immigrants than emigrants' : 'more emigrants than immigrants'}</div></div>
        </div>
        <div class="grid g2" style="margin-top:18px">
          <div><h3>Immigrants and emigrants</h3><div id="g-c1"></div></div>
          <div><h3>As a share of ${A.esc(A.poss(nm))} residents</h3><div id="g-c2"></div></div>
        </div>
        <p class="cap">Source: ${A.srcLinks(['ims'])}. The country page's net migration chart (UN WPP) shows yearly net flows instead of stocks.</p>`;
      const pts = arr => Y.map((y, i) => [y, arr[i]]);
      const o = { height: 240, endLabels: true, zones: false, xTicks: Y, statusLabel: 'Official data' };
      ch1 = A.lineChart($('g-c1'), Object.assign({ series: [{ name: 'Immigrants', color: MIG_IN, pts: pts(t.imm), tier: 'obs' }, { name: 'Emigrants', color: MIG_OUT, pts: pts(t.emi), tier: 'obs' }], fmt: (v, sh) => sh ? A.bigAx(v) : A.big(v) }, o));
      ch2 = A.lineChart($('g-c2'), Object.assign({ series: [{ name: 'Immigrants', color: MIG_IN, pts: Y.map((y, i) => [y, t.imm[i] / t.pop[i] * 100]), tier: 'obs' }, { name: 'Emigrants', color: MIG_OUT, pts: Y.map((y, i) => [y, t.emi[i] / t.pop[i] * 100]), tier: 'obs' }], fmt: v => v.toFixed(1) + '%' }, o));
    }

    function matrix() {
      const k = st.yi; $('g-myr').textContent = Y[k];
      const R = M.regions, sh = r => r.replace('Latin America & Caribbean', 'Latin Am. & Carib.').replace('Northern America', 'N. America');
      const vmax = d3.max(R, (_, i) => d3.max(R, (__, j) => M.reg[i][j][k]));
      const rowT = R.map((_, i) => d3.sum(R, (__, j) => M.reg[i][j][k])), colT = R.map((_, j) => d3.sum(R, (__, i) => M.reg[i][j][k]));
      $('g-matrix').innerHTML = `<thead><tr><th>Born in ↓ · living in →</th>${R.map(r => `<th class="n">${A.esc(sh(r))}</th>`).join('')}<th class="n">Total abroad</th></tr></thead><tbody>` +
        R.map((r, i) => `<tr><td class="rh"><b>${A.esc(sh(r))}</b></td>${R.map((_, j) => { const v = M.reg[i][j][k]; return `<td class="n${i === j ? ' diag' : ''}" data-l="${A.esc(sh(R[j]))}">${(v / 1e6).toFixed(1)}<span class="cellbar" style="width:${Math.max(2, v / vmax * 100).toFixed(0)}%;margin-left:auto"></span></td>`; }).join('')}<td class="n" data-l="Total">${(rowT[i] / 1e6).toFixed(1)}</td></tr>`).join('') +
        `<tr><td class="rh"><b>Total living in region</b></td>${colT.map((v, j) => `<td class="n" data-l="${A.esc(sh(R[j]))}"><b>${(v / 1e6).toFixed(1)}</b></td>`).join('')}<td class="n"><b>${(d3.sum(rowT) / 1e6).toFixed(1)}</b></td></tr></tbody>`;
    }

    function draw(fromPlay) {
      const k = st.yi;
      $('g-yr').textContent = Y[k];
      $('g-tier').innerHTML = A.tierChip('obs', 'UN estimate');
      root.querySelectorAll('#g-years button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === k));
      root.querySelectorAll('#g-mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === st.mode));
      root.querySelectorAll('#g-dir button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === st.dir));
      $('g-iso').disabled = st.mode === 'reg'; $('g-dir').style.display = st.mode === 'reg' || !st.iso ? 'none' : '';
      map.set({ sel: st.iso && st.mode !== 'reg' ? [st.iso] : [] }); map.overlay();
      if (st.mode === 'reg') {
        $('g-leg').innerHTML = `<div class="dlg-legend">${M.regions.map((r, i) => `<span><i style="background:${REG_FILL[i]}"></i>${A.esc(r)}</span>`).join('')}</div>`;
        $('g-key').textContent = 'Arc width shows how many people born in one region live in another; arcs get darker towards the region where they live. Dashed circles: migrants who moved within their own region.';
      } else {
        $('g-leg').innerHTML = rampHTML(TH, TEAL, v => v + '%', st.iso && st.dir === 'out' ? 'emigrants as % of home population' : '% of residents born abroad');
        $('g-key').textContent = (st.iso ? (st.dir === 'in' ? `Arcs run from each country of birth to ${A.name(st.iso)} (top 20).` : `Arcs run from ${A.name(st.iso)} to the countries its emigrants live in (top 20).`) : 'The 40 largest corridors in the selected year.') + ' Arc width shows the number of people; arcs get stronger towards the country they live in. Click an arc to follow it.';
      }
      side(); if (!fromPlay) { detail(); } matrix();
      if (!fromPlay) A.setQS({ mode: st.mode === 'reg' ? 'reg' : null, c: st.iso, dir: st.iso && st.dir === 'out' ? 'out' : null, y: Y[k] });
    }
    $('g-iso').onchange = e => { st.iso = e.target.value || null; draw(); };
    root.querySelectorAll('#g-mode button').forEach(b => b.onclick = () => { st.mode = b.dataset.m; draw(); });
    root.querySelectorAll('#g-dir button').forEach(b => b.onclick = () => { st.dir = b.dataset.d; draw(); });
    root.querySelectorAll('#g-years button').forEach(b => b.onclick = () => { A.stopMigration(); st.yi = +b.dataset.i; draw(); });
    $('g-play').onclick = () => {
      if (migTimer) return A.stopMigration();
      if (st.yi >= NY - 1) st.yi = -1;
      $('g-play').textContent = '❚❚ Pause';
      const tick = () => { st.yi++; draw(true); if (st.yi >= NY - 1) { A.stopMigration(); draw(); } };
      tick(); migTimer = setInterval(tick, A.reduced ? 1600 : 1000);
    };
    draw();
    const wpts = Y.map((y, i) => [y, M.world[i]]);
    A.lineChart($('g-tot'), { height: 240, series: [{ name: 'Migrants', color: MIG_TOP, pts: wpts, tier: 'obs' }], fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v), zones: false, xTicks: Y, statusLabel: 'Official data' });
    A.lineChart($('g-share'), { height: 240, series: [{ name: 'Share', color: MIG_TOP, pts: Y.map((y, i) => [y, M.world[i] / wpop[i] * 100]), tier: 'obs' }], fmt: (v, sh) => v.toFixed(sh ? 1 : 2) + '%', zones: false, xTicks: Y, yMin0: true, statusLabel: 'Official data' });
  };

  /* =================================== CITIES =================================== */
  let cityTimer = null;
  A.stopCities = () => { if (cityTimer) { clearInterval(cityTimer); cityTimer = null; const b = document.getElementById('t-play'); if (b) b.textContent = '▶ Play'; } };
  const CLS = ['50,000–300,000', '300,000–1 million', '1–5 million', '5–10 million', '10 million+'];

  A.renderCities = async function (root) {
    root.innerHTML = '<div class="err">Loading city data…</div>';
    const cd = await A.loadCities();
    const N = cd.n, years = d3.range(N).map(i => cityYear(cd, i)), i25 = years.indexOf(2025);
    const U = cd.urb, uYears = d3.range(U.v.WLD.length).map(i => U.y0 + i * U.step);
    const st = { i: i25, sel: [], iso: 'WLD' };
    const qy = A.qint('y', years[0], years[N - 1]); if (qy && years.includes(qy)) st.i = years.indexOf(qy);
    if (A.qs.sel) st.sel = A.qs.sel.split(',').map(Number).filter(i => Number.isInteger(i) && cd.cities[i]).slice(0, 8);
    if (!st.sel.length) st.sel = cd.cities.map((c, ci) => ({ ci, v: A.cityPop(c, i25) || 0 })).sort((a, b) => b.v - a.v).slice(0, 5).map(d => d.ci).concat([cd.cities.findIndex(c => c.iso === 'NGA' && /Lagos/.test(c.n))]).filter(i => i >= 0);
    if (A.qs.c && U.v[A.qs.c.toUpperCase()]) st.iso = A.qs.c.toUpperCase();
    const mega = i => cd.cls.cnt[4][i];
    const uW = (y) => U.v.WLD[(y - U.y0) / U.step];
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>${mega(i25)} megacities of 10 million or more in 2025, ${mega(N - 1)} by 2050</h1>
      <p class="lede muted">In 1975 there were ${mega(0)}. Using one definition of a city for every country, the UN finds ${uW(2025).toFixed(0)}% of humanity living in cities in 2025 (towns and villages hold the rest), and expects ${uW(2050).toFixed(0)}% by 2050. Bubbles are the ${cd.cities.length} cities that pass 2 million people at some point between 1975 and 2050.</p>
      <div class="row" style="margin:12px 0"><span class="yr" id="t-yr" style="font:800 clamp(28px,3.4vw,44px)/1 Archivo,sans-serif"></span><button class="btn" id="t-play" type="button">▶ Play</button>${yearSteps('t-years', years, st.i)}<span id="t-tier"></span></div>
      <div class="explore-top">
        <div><div id="t-map" class="flowmap"></div><div id="t-leg" style="margin-top:10px"></div><p class="tiny muted" style="margin-top:6px">Countries are shaded by the share of their people living in cities; bubble area is city population. Click a bubble to add the city to the growth chart below. Source: ${A.srcLinks(['wup'])}.</p></div>
        <aside class="side card" style="color:var(--ink)"><h3 style="margin:0">Largest cities</h3><p class="tiny muted" id="t-side-sub" style="margin:6px 0 10px"></p><div id="t-list"></div></aside>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="row"><h2 style="margin:0">City growth, 1975–2050</h2></div>
      <p class="intro">Population of each urban agglomeration. Estimates to 2025, UN projections after. Pick cities on the map, from the list, or here.</p>
      <div class="row" id="t-chips" style="margin-bottom:8px"></div>
      <div class="row" style="margin-bottom:10px"><label class="sr" for="t-add">Add a city</label><select id="t-add"><option value="">+ Add a city</option></select><button class="btn ghost" type="button" id="t-clear">Clear</button></div>
      <div id="t-growth"></div>
      <div class="keyrow"><span><i></i>Official data (UN estimate, to 2025)</span><span><i style="border-top-style:dashed"></i>Projection (2030–2050)</span></div>
      <p class="cap">Source: ${A.srcLinks(['wup'])}. Cities use the UN's degree-of-urbanisation definition (see below), so totals can differ from city-proper or national metropolitan figures.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <div class="grid g2">
        <div><h3>How many big cities</h3><div id="t-count"></div><p class="cap">Number of cities in each size class. All ${cd.nAll.toLocaleString('en-US')} cities of 50,000+ in the UN data are counted.</p></div>
        <div><h3>People living in cities of each size</h3><div id="t-sum"></div><p class="cap">Total population of all cities in each size class.</p></div>
      </div>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>Fastest-growing big cities, 2025–2050</h3><div id="t-fast"></div><p class="cap">Added people, UN projection.</p></div>
        <div><h3>Big cities projected to shrink</h3><div id="t-shrink"></div><p class="cap">Cities of 2 million+ in 2025 with fewer people in 2050 (projection), largest relative decline first.</p></div>
      </div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <div class="row"><h2 style="margin:0">Share of people living in cities</h2><span class="spacer"></span><label class="sr" for="t-iso">Country</label><select id="t-iso">${A.entOptions(st.iso, true).replace(/<option value="([A-Z]+)"/g, (m, i) => U.v[i] ? m : m + ' disabled')}</select></div>
      <div id="t-urb" style="margin-top:12px"></div>
      <p class="cap">Share of the population living in cities under the UN's degree-of-urbanisation definition, 1950–2050 (WUP 2025; estimates to 2025, projection after). National "urban" statistics, shown on country pages, use each country's own definition and are usually higher because they also count towns.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>What counts as a city here</h2>
      <p class="small" style="max-width:80ch">${A.tierChip('obs')} ${A.tierChip('proj')} The 2025 revision of the UN's World Urbanization Prospects applies one rule everywhere, the <b>degree of urbanisation</b>: a city is a contiguous cluster of 1 km² grid cells with at least 1,500 people per km² and at least 50,000 people in total. Because a city is drawn where people actually live densely, an agglomeration such as Jakarta or Dhaka includes its whole built-up region, and rankings differ from lists based on administrative city limits. Figures are published for every fifth year; the atlas shows those years only and does not interpolate. Source: ${A.srcLinks(['wup'])}, ${A.esc(A.src.wup.license)}.</p>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    const TH = [10, 20, 30, 40, 50, 60, 70], cols = A.SEQ, ushade = stepScale(TH, cols);
    const uval = (iso, y) => { const a = U.v[iso]; if (!a) return null; const j = (y - U.y0) / U.step; return j >= 0 && j < a.length ? a[j] : null; };
    const map = A.worldMap($('t-map'), {
      label: 'World map of city populations',
      colorOf: iso => ushade(uval(iso, years[st.i])),
      tip: (iso, ev, f) => { const v = uval(iso, years[st.i]); A.tipShow(ev, { h: A.ents[iso] ? A.name(iso) : f.properties.n, rows: [{ k: 'Living in cities', v: v == null ? 'no data' : v.toFixed(1) + '%' }], f: years[st.i] + ' · ' + A.tierLabel[cityTier(years[st.i])] + ' · UN WUP 2025' }); },
      click: iso => { if (U.v[iso]) { st.iso = iso; $('t-iso').value = iso; urbChart(); syncQS(); $('t-urb').scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'center' }); } },
      overlay: (g, proj, w, h, kz) => A.drawCityBubbles(g, proj, cd, st.i, { w, k: kz, labels: w > 700 ? 10 : 5, sel: st.sel, onClick: ci => addCity(ci) }),
      onZoom: (g, kz) => A.zoomBubbles(g, kz),
      title: () => `Cities and the share of people living in cities, ${years[st.i]}`,
      source: () => 'Bubble area: city population. Shading: % of people living in cities. Source: UN World Urbanization Prospects 2025 (degree of urbanisation).',
      csv: () => { const rows = [['city', 'country', 'capital'].concat(years.map(String))]; cd.cities.forEach(c => rows.push([c.n, A.name(c.iso), c.cap ? 'yes' : ''].concat(years.map((_, i) => { const v = A.cityPop(c, i); return v == null ? '' : v * 1000; })))); rows.push([]); rows.push(['# population, people; ' + years.filter(y => y > 2025).join(', ') + ' are UN projections']); return rows; }
    });
    // bubble legend
    const vmax = d3.max(cd.cities, c => d3.max(c.v));
    function legend() {
      const w = $('t-map').clientWidth || 900, rmax = w * 0.024;
      const ex = [2000, 10000, 30000].map(v => ({ v, r: Math.sqrt(v / vmax) * rmax }));
      const H = Math.ceil(ex[2].r * 2 + 20); let x = 2, circ = '';
      ex.forEach(e => { const cx = x + Math.max(e.r, 22); circ += `<circle cx="${cx.toFixed(1)}" cy="${(ex[2].r + 2).toFixed(1)}" r="${e.r.toFixed(1)}" fill="none" stroke="currentColor" stroke-opacity=".7"/><text x="${cx.toFixed(1)}" y="${H - 2}" font-size="11" text-anchor="middle" fill="currentColor">${e.v / 1000} m</text>`; x = cx + Math.max(e.r, 22) + 8; });
      const Wd = Math.ceil(x);
      $('t-leg').innerHTML = `<div class="row" style="align-items:flex-end;gap:22px">${rampHTML(TH, cols, v => v + '%', '% living in cities')}<svg width="${Wd}" height="${H}" style="color:var(--onDeepMuted)" aria-label="Bubble size key">${circ}</svg>
        <div class="dlg-legend" style="color:var(--onDeepMuted)"><span><i style="background:${BUB(12000)};border-radius:50%"></i>10 million+</span><span><i style="background:${BUB(6000)};border-radius:50%"></i>5–10 million</span><span><i style="background:${BUB(2000)};border-radius:50%"></i>under 5 million</span></div></div>`;
    }
    function side() {
      const i = st.i;
      const rows = cd.cities.map((c, ci) => ({ ci, c, v: A.cityPop(c, i) })).filter(r => r.v != null).sort((a, b) => b.v - a.v).slice(0, 15);
      $('t-side-sub').textContent = `${years[i]} · ${A.tierLabel[cityTier(years[i])]} · click to chart`;
      $('t-list').innerHTML = A.barsHTML(rows.map(r => ({ iso: String(r.ci), name: `${shortCity(r.c.n)}, ${A.name(r.c.iso)}`, v: r.v * 1000, color: BUB(r.v) })), { fmt: v => (v / 1e6).toFixed(1) + ' m', link: false });
      $('t-list').querySelectorAll('.br[data-iso]').forEach(b => { b.classList.add('link'); b.onclick = () => addCity(+b.dataset.iso); });
    }
    function draw(fromPlay) {
      const y = years[st.i];
      $('t-yr').textContent = y; $('t-tier').innerHTML = A.tierChip(cityTier(y), y > 2025 ? 'UN projection' : 'UN estimate');
      root.querySelectorAll('#t-years button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === st.i));
      map.recolor(); map.overlay(); side();
      if (!fromPlay) syncQS();
    }
    const syncQS = () => A.setQS({ y: years[st.i], sel: st.sel.join(','), c: st.iso !== 'WLD' ? st.iso : null });
    // growth chart with chips
    const opts = cd.cities.map((c, ci) => ({ ci, c })).sort((a, b) => A.name(a.c.iso).localeCompare(A.name(b.c.iso)) || a.c.n.localeCompare(b.c.n));
    const byC = d3.group(opts, o => o.c.iso);
    $('t-add').innerHTML = '<option value="">+ Add a city</option>' + Array.from(byC, ([iso, l]) => `<optgroup label="${A.esc(A.name(iso))}">${l.map(o => `<option value="${o.ci}">${A.esc(shortCity(o.c.n))}</option>`).join('')}</optgroup>`).join('');
    let gch = null;
    function growth() {
      $('t-chips').innerHTML = st.sel.map((ci, j) => `<span class="chip"><i style="background:${A.CAT[j % 8]}"></i>${A.esc(shortCity(cd.cities[ci].n))}<button type="button" aria-label="Remove ${A.esc(cd.cities[ci].n)}" data-rm="${ci}">×</button></span>`).join('') || '<span class="muted">No city selected.</span>';
      $('t-chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { st.sel = st.sel.filter(x => x !== +b.dataset.rm); growth(); map.overlay(); syncQS(); });
      const series = st.sel.map((ci, j) => { const c = cd.cities[ci]; return { name: shortCity(c.n), color: A.CAT[j % 8], pts: years.map((y, i) => [y, A.cityPop(c, i)]).filter(p => p[1] != null).map(p => [p[0], p[1] * 1000]), tierFn: cityTier }; });
      if (!series.length) { $('t-growth').innerHTML = '<p class="muted">Add a city to see its growth.</p>'; gch = null; return; }
      const o = { series, height: 360, endLabels: true, fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v), xTicks: [1975, 1985, 1995, 2005, 2015, 2025, 2035, 2050], zones: false, shade: [{ x0: 2025, x1: 2050, color: 'var(--projbg)', opacity: 1, label: 'Projection' }] };
      if (!gch || !$('t-growth').querySelector('svg')) gch = A.lineChart($('t-growth'), o); else gch.update(o);
    }
    function addCity(ci) { if (!st.sel.includes(ci)) { st.sel.push(ci); if (st.sel.length > 8) st.sel.shift(); } growth(); map.overlay(); syncQS(); }
    $('t-add').onchange = e => { const v = e.target.value; e.target.value = ''; if (v !== '') addCity(+v); };
    $('t-clear').onclick = () => { st.sel = []; growth(); map.overlay(); syncQS(); };
    let uch = null;
    function urbChart() {
      const pts = iso => uYears.map((y, j) => [y, U.v[iso][j]]).filter(p => p[1] != null);
      const series = [{ name: A.name(st.iso), color: 'var(--c1)', pts: pts(st.iso), tierFn: cityTier }];
      if (st.iso !== 'WLD') series.push({ name: 'World', color: 'var(--c2)', pts: pts('WLD'), tierFn: cityTier });
      const o = { series, height: 280, endLabels: true, fmt: v => v.toFixed(0) + '%', y: [0, 100], zones: false, shade: [{ x0: 2025, x1: 2050, color: 'var(--projbg)', opacity: 1, label: 'Projection' }] };
      if (!uch) uch = A.lineChart($('t-urb'), o); else uch.update(o);
    }
    $('t-iso').onchange = e => { st.iso = e.target.value; urbChart(); syncQS(); };
    root.querySelectorAll('#t-years button').forEach(b => b.onclick = () => { A.stopCities(); st.i = +b.dataset.i; draw(); });
    $('t-play').onclick = () => {
      if (cityTimer) return A.stopCities();
      if (st.i >= N - 1) st.i = -1;
      $('t-play').textContent = '❚❚ Pause';
      const tick = () => { st.i++; draw(true); if (st.i >= N - 1) { A.stopCities(); draw(); } };
      tick(); cityTimer = setInterval(tick, A.reduced ? 1400 : 800);
    };
    draw(); legend(); growth(); urbChart();
    const ser = (arr, j) => ({ name: CLS[j], color: A.CAT[j], pts: years.map((y, i) => [y, arr[i]]), tierFn: cityTier });
    A.lineChart($('t-count'), { height: 260, series: [2, 3, 4].map(j => ser(cd.cls.cnt[j], j)), endLabels: true, fmt: v => Math.round(v).toLocaleString('en-US'), zones: false, xTicks: [1975, 2000, 2025, 2050], shade: [{ x0: 2025, x1: 2050, color: 'var(--projbg)', opacity: 1, label: 'Projection' }] });
    A.lineChart($('t-sum'), { height: 260, series: cd.cls.sum.map((arr, j) => ser(arr.map(v => v * 1000), j)), endLabels: true, fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v), zones: false, xTicks: [1975, 2000, 2025, 2050], shade: [{ x0: 2025, x1: 2050, color: 'var(--projbg)', opacity: 1, label: 'Projection' }] });
    const ch = cd.cities.map((c, ci) => { const a = A.cityPop(c, i25), b = A.cityPop(c, N - 1); return a != null && b != null ? { ci, c, a, b, d: b - a } : null; }).filter(Boolean);
    const fast = ch.slice().sort((x, y) => y.d - x.d).slice(0, 10), shrink = ch.filter(x => x.a >= 2000 && x.d < 0).sort((x, y) => x.d / x.a - y.d / y.a).slice(0, 10);
    const bars = (el, rows, fmt) => { $(el).innerHTML = rows.length ? A.barsHTML(rows.map(r => ({ iso: String(r.ci), name: `${shortCity(r.c.n)}, ${A.name(r.c.iso)}`, v: r.d * 1000, color: r.d < 0 ? 'var(--c8)' : 'var(--c1)' })), { fmt, link: false }) : '<p class="muted small">None in the UN projection.</p>'; $(el).querySelectorAll('.br[data-iso]').forEach(b => { b.classList.add('link'); b.onclick = () => { addCity(+b.dataset.iso); $('t-growth').scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'center' }); }; }); };
    bars('t-fast', fast, v => '+' + (v / 1e6).toFixed(1) + ' m');
    bars('t-shrink', shrink, v => '−' + A.big(-v));
  };
})(window.A);
