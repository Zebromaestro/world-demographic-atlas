/* Compare and Rankings views */
(function (A) {
  const d3 = window.d3;
  let cmpTimer = null;
  A.stopCompare = () => { if (cmpTimer) { clearInterval(cmpTimer); cmpTimer = null; } };
  const PRESETS = [
    ['Population giants', ['CHN', 'IND', 'USA', 'IDN', 'PAK', 'NGA', 'BRA']],
    ['East Asia ageing', ['JPN', 'KOR', 'CHN', 'TWN', 'HKG']],
    ['Fertility extremes', ['KOR', 'ITA', 'USA', 'IND', 'NGA', 'NER']],
    ['Gulf migration', ['QAT', 'ARE', 'KWT', 'SAU', 'OMN']],
    ['After the USSR', ['RUS', 'UKR', 'KAZ', 'UZB', 'LVA', 'GEO']],
    ['Continents', ['AFR', 'ASI', 'EUR', 'LAC', 'NAC', 'OCE']],
    ['Rich and poor', ['HIC', 'UMC', 'LMC', 'LIC']]
  ];
  const SNAP = ['pop', 'tfr', 'lex', 'median_age', 'pct65', 'nmr', 'urban', 'gdp', 'u5mr', 'school'];
  const TRENDS = [['pop', 'Population', true], ['tfr', 'Births per woman'], ['lex', 'Life expectancy at birth'], ['median_age', 'Median age'], ['pct65', 'Aged 65 and over (%)'], ['nmr', 'Net migration per 1,000 people']];
  let lastSt = null; // settings survive leaving and coming back to the page

  A.renderCompare = async function (root) {
    const st = Object.assign({ ind: 'tfr', from: 1950, year: 2023, log: false, pm: 'side' }, lastSt || {});
    const q = A.qs;
    if (q.c) { const l = q.c.toUpperCase().split(',').filter(i => A.ents[i]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8); if (l.length) { A.compare = l; A.saveCompare(); } }
    if (q.ind && A.ind[q.ind]) st.ind = q.ind;
    if (['1800', '1950', '1990'].includes(q.from)) st.from = +q.from;
    if (q.log != null) st.log = q.log === '1';
    if (A.qint('y', 1950, 2100)) st.year = A.qint('y', 1950, 2100);
    if (q.pm === 'overlay' || q.pm === 'side') st.pm = q.pm;
    lastSt = st;
    const sync = () => A.setQS({ c: A.compare.join(','), ind: st.ind, from: st.from !== 1950 ? st.from : null, log: st.log ? 1 : null, y: st.year, pm: st.pm === 'overlay' ? 'overlay' : null });
    const pr = (a, b) => `aria-pressed="${a === b}"`;
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Compare countries</h1>
      <p class="lede muted">Pick up to eight countries or regions and see their histories and futures side by side. Your selection is remembered on this device.</p>
      <div class="row" id="k-chips" style="margin:14px 0 10px"></div>
      <div class="row">
        <label class="sr" for="k-add">Add a country</label>
        <select id="k-add"><option value="">+ Add a country or region</option>${A.entOptions('', true)}</select>
        <span class="muted small">Presets:</span>
        ${PRESETS.map((p, i) => `<button class="btn" type="button" data-p="${i}">${A.esc(p[0])}</button>`).join('')}
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="row" style="margin-bottom:10px">
        <label class="sr" for="k-ind">Indicator</label><select id="k-ind">${A.indOptions(st.ind)}</select>
        <div class="seg" role="group" aria-label="Range" id="k-from"><button type="button" data-f="1800" ${pr(st.from, 1800)}>From 1800</button><button type="button" data-f="1950" ${pr(st.from, 1950)}>1950–2100</button><button type="button" data-f="1990" ${pr(st.from, 1990)}>1990–2050</button></div>
        <div class="seg" role="group" aria-label="Scale" id="k-scale"><button type="button" data-s="lin" ${pr(st.log, false)}>Linear</button><button type="button" data-s="log" ${pr(st.log, true)}>Log</button></div>
      </div>
      <h2 id="k-title" style="font-size:24px"></h2>
      <div id="k-chart"></div>
      <div class="keyrow"><span><i></i>Official data</span><span><i style="border-top-style:dotted;border-top-width:3px"></i>Historical estimate</span><span><i style="border-top-style:dashed"></i>Projection</span></div>
      <p class="cap" id="k-src"></p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <div class="row"><h2 style="margin:0">Population pyramids</h2><span class="spacer"></span>
        <div class="seg" role="group" aria-label="Layout" id="kp-mode"><button type="button" data-pm="side" ${pr(st.pm, 'side')}>Side by side</button><button type="button" data-pm="overlay" ${pr(st.pm, 'overlay')}>Overlay</button></div></div>
      <p class="intro" style="margin-top:8px">All pyramids use the same year and show each age group as a share of that place's population, so shapes are comparable whatever the size. Overlay draws up to four places on one pyramid.</p>
      <div class="timebar"><span class="yr" id="kp-yr">${st.year}</span><button class="btn" id="kp-play" type="button">▶ Play</button><span id="kp-sl" style="flex:1;display:flex"></span><span id="kp-tier"></span></div>
      <div class="grid pyrs" id="k-pyrs" style="margin-top:14px"></div>
      <div id="k-ovl" style="margin-top:14px;max-width:760px" hidden><div id="k-ovl-ch"></div><div class="keyrow" id="k-ovl-key"></div><p class="cap" id="k-ovl-cap"></p></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Trends side by side</h2>
      <p class="intro">Six measures for the same places from 1950 to the UN projections for 2100. Hover any chart to read all places for one year.</p>
      <div class="keyrow" id="k-multi-key"></div>
      <div class="grid g3" id="k-multi" style="margin-top:10px"></div>
      <div class="keyrow"><span><i></i>Official data</span><span><i style="border-top-style:dashed"></i>Projection (UN medium)</span></div>
      <p class="cap">Source: UN WPP 2024. Population on a log scale so large and small places fit together.</p>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Snapshot</h2>
      <p class="intro">Latest values (2023 for UN data; most recent year available for others, shown in small type).</p>
      <div class="scroll"><table class="stack" id="k-table"></table></div>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    let data = {};
    async function loadAll() { await Promise.all(A.compare.map(async i => { data[i] = await A.loadCountry(i); })); }
    function chips() {
      $('k-chips').innerHTML = A.compare.map((iso, i) => `<span class="chip"><i style="background:${A.CAT[i % 8]}"></i><a href="#country-${iso.toLowerCase()}" style="color:inherit;text-decoration:none">${A.esc(A.name(iso))}</a><button type="button" aria-label="Remove ${A.esc(A.name(iso))}" data-rm="${iso}">×</button></span>`).join('') || '<span class="muted">Nothing selected yet.</span>';
      $('k-chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { A.compare = A.compare.filter(x => x !== b.dataset.rm); A.saveCompare(); refresh(); });
    }
    let chart = null;
    function drawChart() {
      const m = A.ind[st.ind];
      const to = st.from === 1990 ? 2050 : 2100;
      const series = A.compare.map((iso, i) => {
        const c = data[iso]; if (!c) return null;
        let o = c.s[st.ind];
        return { name: A.name(iso), color: A.CAT[i % 8], pts: A.pts(o, Math.max(st.from, m.y0), to), tierInd: st.ind };
      }).filter(s => s && s.pts.length);
      $('k-title').textContent = A.labelU(m.id);
      $('k-src').innerHTML = `Source: ${A.srcLinks(m.src)}.` + (series.length < A.compare.length ? ' Some selected places have no data for this indicator.' : '');
      const o = { series, height: 380, endLabels: true, fmt: (v, sh) => A.fmt(st.ind, v, sh), x: [Math.max(st.from, m.y0), Math.min(to, m.y1)], log: st.log, logMin: 0.01, tierInd: st.ind, yMin0: !['srb', 'sexratio'].includes(st.ind) };
      if (['growth', 'nmr', 'nat', 'lexgap'].includes(st.ind)) { o.refLine = 0; o.yMin0 = false; }
      if (st.ind === 'tfr') { o.refLine = 2.1; o.refLabel = 'replacement ≈ 2.1'; }
      if (!series.length) { $('k-chart').innerHTML = '<p class="muted">No data for this selection.</p>'; chart = null; return; }
      if (!chart || !$('k-chart').querySelector('svg')) chart = A.lineChart($('k-chart'), o); else chart.update(o);
    }
    let pyrs = [], ovl = null;
    function drawPyrs() {
      const box = $('k-pyrs'); box.innerHTML = '';
      root.querySelectorAll('#kp-mode button').forEach(x => x.setAttribute('aria-pressed', x.dataset.pm === st.pm));
      box.hidden = st.pm === 'overlay'; $('k-ovl').hidden = st.pm !== 'overlay';
      if (st.pm === 'overlay') { pyrs = []; drawOverlay(); return; }
      ovl = null; $('k-ovl-ch').innerHTML = '';
      pyrs = A.compare.filter(i => data[i] && data[i].pyr).map((iso) => {
        const d = document.createElement('div');
        d.innerHTML = `<h3 style="font-size:16px">${A.esc(A.name(iso))}</h3><div></div><p class="tiny muted"></p>`;
        box.appendChild(d);
        const cap = d.querySelector('p');
        return A.pyramid(d.querySelector('div'), { pyr: data[iso].pyr, year: st.year, pct: true, height: 300, onDraw: (y, dd) => { const ps = A.pyrStats(dd); cap.textContent = `Median age ${ps.med.toFixed(1)} · 65+: ${ps.old.toFixed(1)}%`; } });
      });
    }
    function ovlItems() { return A.compare.map((iso, i) => ({ iso, i })).filter(o => data[o.iso] && data[o.iso].pyr).slice(0, 4).map(o => ({ name: A.name(o.iso), pyr: data[o.iso].pyr, color: A.CAT[o.i % 8] })); }
    function drawOverlay() {
      const items = ovlItems();
      const o = { items, year: st.year, height: 460 };
      if (!ovl || !$('k-ovl-ch').querySelector('svg')) ovl = A.pyramidOverlay($('k-ovl-ch'), o); else ovl.update(o);
      $('k-ovl-key').innerHTML = items.map((it, j) => `<span><i style="border-top-color:${it.color};border-top-width:${j ? 2 : 3}px"></i>${A.esc(it.name)}${j ? '' : ' (filled)'}</span>`).join('');
      const n = A.compare.filter(i => data[i] && data[i].pyr).length;
      $('k-ovl-cap').textContent = `Outlines show each age group as % of that place's population in ${st.year}${st.year > A.LAST_OBS ? ' (UN projection, dashed)' : ' (UN estimate)'}.` + (n > 4 ? ` Showing the first four of your ${n} places; remove some to overlay others.` : '');
    }
    function setPyrYear(y, tween) {
      st.year = y; $('kp-yr').textContent = y; const r = $('kp-range'); if (r) r.value = y;
      $('kp-tier').innerHTML = A.tierChip(y > A.LAST_OBS ? 'proj' : 'obs');
      if (st.pm === 'overlay') drawOverlay(); else pyrs.forEach(p => p.set(y, { tween: tween || 0 }));
      table();
    }
    let multi = [];
    function drawMulti() {
      $('k-multi-key').innerHTML = A.compare.map((iso, i) => `<span><i style="border-top-color:${A.CAT[i % 8]};border-top-width:3px"></i>${A.esc(A.name(iso))}</span>`).join('');
      const box = $('k-multi');
      if (!multi.length) box.innerHTML = TRENDS.map(t => `<div><h3 style="font-size:16px">${A.esc(t[1])}</h3><div data-tr="${t[0]}"></div></div>`).join('');
      multi = TRENDS.map((t, k) => {
        const ind = t[0];
        const series = A.compare.map((iso, i) => data[iso] ? { name: A.name(iso), color: A.CAT[i % 8], pts: A.pts(data[iso].s[ind], 1950, 2100), tierInd: ind } : null).filter(s => s && s.pts.length);
        const o = { series, height: 210, x: [1950, 2100], tierInd: ind, fmt: (v, sh) => ind === 'pop' ? (sh ? A.bigAx(v) : A.big(v)) : A.fmt(ind, v, sh), log: !!t[2], logMin: 1000, xTicks: [1950, 2000, 2050, 2100], yMin0: ind !== 'nmr' && ind !== 'lex' };
        if (ind === 'nmr') o.refLine = 0;
        if (ind === 'tfr') { o.refLine = 2.1; }
        const el = box.querySelector(`[data-tr="${ind}"]`);
        if (!series.length) { el.innerHTML = '<p class="muted small">No data.</p>'; return null; }
        if (multi[k] && el.querySelector('svg')) { multi[k].update(o); return multi[k]; }
        return A.lineChart(el, o);
      });
    }
    function table() {
      const y = Math.min(st.year, 2100);
      const head = `<thead><tr><th>Indicator</th>${A.compare.map(i => `<th class="n">${A.esc(A.name(i))}</th>`).join('')}</tr></thead>`;
      const rows = SNAP.map(ind => {
        const m = A.ind[ind];
        const cells = A.compare.map(iso => {
          const c = data[iso], dl = A.esc(A.name(iso)); if (!c) return `<td class="n" data-l="${dl}">–</td>`;
          const r = A.latest(c.s[ind], ind === 'gdp' ? Math.min(y, 2024) : y, A.fillBack(ind) ? 12 : 0);
          return `<td class="n" data-l="${dl}">${r ? A.esc(A.fmt(ind, r.v, true)) + (r.y !== y ? ` <small class="muted">${r.y}</small>` : '') : '–'}</td>`;
        }).join('');
        return `<tr><td class="rh">${A.esc(m.label)}</td>${cells}</tr>`;
      }).join('');
      $('k-table').innerHTML = head + `<tbody>${rows}</tbody>`;
    }
    async function refresh() {
      chips(); await loadAll(); drawChart(); drawPyrs(); setPyrYear(st.year); drawMulti(); sync();
    }
    $('k-add').onchange = e => { const v = e.target.value; e.target.value = ''; if (!v || A.compare.includes(v)) return; A.compare.push(v); if (A.compare.length > 8) A.compare.shift(); A.saveCompare(); refresh(); };
    root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { A.compare = PRESETS[+b.dataset.p][1].slice(); A.saveCompare(); refresh(); });
    $('k-ind').onchange = e => { st.ind = e.target.value; const m = A.ind[st.ind]; st.log = m.scale === 'log' && st.ind !== 'pop' ? true : st.log && m.scale === 'log'; root.querySelectorAll('#k-scale button').forEach(x => x.setAttribute('aria-pressed', (x.dataset.s === 'log') === st.log)); drawChart(); sync(); };
    root.querySelectorAll('#k-from button').forEach(b => b.onclick = () => { st.from = +b.dataset.f; root.querySelectorAll('#k-from button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawChart(); sync(); });
    root.querySelectorAll('#k-scale button').forEach(b => b.onclick = () => { st.log = b.dataset.s === 'log'; root.querySelectorAll('#k-scale button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawChart(); sync(); });
    root.querySelectorAll('#kp-mode button').forEach(b => b.onclick = () => { st.pm = b.dataset.pm; drawPyrs(); setPyrYear(st.year); sync(); });
    $('kp-sl').innerHTML = A.slider('kp-range', 1950, 2100, st.year, 'pop');
    $('kp-range').addEventListener('input', e => { A.stopCompare(); $('kp-play').textContent = '▶ Play'; setPyrYear(+e.target.value); sync(); });
    const SPEED = A.reduced ? 400 : 140;
    $('kp-play').onclick = () => {
      if (cmpTimer) { A.stopCompare(); $('kp-play').textContent = '▶ Play'; sync(); return; }
      if (st.year >= 2100) st.year = 1949;
      $('kp-play').textContent = '❚❚ Pause';
      cmpTimer = setInterval(() => { if (st.year >= 2100) { A.stopCompare(); $('kp-play').textContent = '▶ Play'; sync(); return; } setPyrYear(st.year + 1, A.reduced ? 0 : SPEED); }, SPEED);
    };
    await refresh();
  };

  /* ---------------- rankings ---------------- */
  A.renderRankings = async function (root) {
    const st = { ind: A.qs.ind && A.ind[A.qs.ind] ? A.qs.ind : 'pop', year: A.qint('y', 1800, 2100) || 2023, reg: ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'].includes(A.qs.reg) ? A.qs.reg : '', q: '', sort: 'v', dir: -1, base: 1950 };
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Rankings</h1>
      <p class="lede muted">Every country and territory, ranked on any indicator in any year from 1800 to 2100. Click a column to sort, a row to open the profile.</p>
      <div class="row" style="margin-top:12px">
        <label class="sr" for="r-ind">Indicator</label><select id="r-ind">${A.indOptions(st.ind)}</select>
        <label class="sr" for="r-reg">Region</label><select id="r-reg"><option value="">All regions</option>${['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'].map(r => `<option${r === st.reg ? ' selected' : ''}>${A.esc(r)}</option>`).join('')}</select>
        <label class="sr" for="r-q">Filter by name</label><input id="r-q" class="plain" type="search" placeholder="Filter by name" style="height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;padding:0 12px;font-size:16px">
        <label class="small muted" for="r-base">Change since</label><select id="r-base"><option value="1950">1950</option><option value="1990">1990</option><option value="2000">2000</option><option value="10">10 years earlier</option></select>
      </div>
      <div class="timebar" style="margin-top:12px"><span class="yr" id="r-yr"></span><span id="r-sl" style="flex:1;display:flex"></span><span id="r-tier"></span></div>
    </div></div>
    <div class="band"><div class="wrap">
      <p class="small muted" id="r-note"></p>
      <div class="tablewrap"><table class="rank" id="r-table"></table></div>
      <p class="cap" id="r-src"></p>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    let md;
    async function setInd(id) {
      st.ind = id; md = await A.loadMap(id);
      if (st.year < md.y0 || st.year > md.y1) st.year = Math.min(md.y1, Math.max(md.y0, 2023));
      $('r-sl').innerHTML = A.slider('r-range', md.y0, md.y1, st.year, id);
      $('r-range').addEventListener('input', e => { st.year = +e.target.value; draw(); });
      $('r-src').innerHTML = `Source: ${A.srcLinks(A.ind[id].src)}.`;
      draw();
    }
    function draw() {
      A.setQS({ ind: st.ind, y: st.year, reg: st.reg || null });
      $('r-yr').textContent = st.year; $('r-tier').innerHTML = A.tierChip(A.tier(st.ind, st.year));
      const by = st.base === 10 ? st.year - 10 : st.base;
      let rows = A.isoList.map(iso => {
        const E = A.ents[iso]; const r = A.mval(md, iso, st.year); if (!r) return null;
        const b = by >= md.y0 ? A.mval(md, iso, by) : null;
        return { iso, name: E.name, reg: E.reg, v: r.v, y: r.y, b: b ? b.v : null };
      }).filter(Boolean);
      rows.sort((a, b) => b.v - a.v); rows.forEach((r, i) => r.rank = i + 1);
      if (st.reg) rows = rows.filter(r => r.reg === st.reg);
      if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => r.name.toLowerCase().includes(q)); }
      const key = st.sort;
      rows.sort((a, b) => { const x = key === 'name' ? a.name.localeCompare(b.name) : key === 'chg' ? ((a.v - a.b) || 0) - ((b.v - b.b) || 0) : key === 'rank' ? a.rank - b.rank : a.v - b.v; return x * st.dir * (key === 'name' || key === 'rank' ? -1 : 1); });
      const max = d3.max(rows, r => Math.abs(r.v)) || 1;
      const isPct = ['pop', 'births', 'deaths', 'gdp', 'healthexp', 'ref_origin', 'ref_asylum', 'dens'].includes(st.ind);
      const chg = r => r.b == null ? '–' : (isPct ? A.signed((r.v / r.b - 1) * 100, 0) + '%' : A.signed(r.v - r.b, Math.abs(r.v - r.b) < 10 ? 1 : 0));
      $('r-note').textContent = `${rows.length} places · ${A.labelU(st.ind)} in ${st.year}` + (A.fillBack(st.ind) ? ' · where a value for this year is missing, the latest of the previous 10 years is used (year shown)' : '');
      const arrow = k => st.sort === k ? (st.dir < 0 ? ' ↓' : ' ↑') : '';
      $('r-table').innerHTML = `<thead><tr><th data-k="rank" class="n">Rank${arrow('rank')}</th><th data-k="name">Country${arrow('name')}</th><th class="hide-sm">Region</th><th data-k="v" class="n">Value${arrow('v')}</th><th class="hide-sm" style="width:28%"></th><th data-k="chg" class="n">Change since ${by}${arrow('chg')}</th></tr></thead><tbody>` +
        rows.map(r => `<tr class="click" data-iso="${r.iso}"><td class="n">${r.rank}</td><td>${A.esc(r.name)}</td><td class="muted small hide-sm">${A.esc(r.reg)}</td><td class="n">${A.esc(A.fmt(st.ind, r.v, true))}${r.y !== st.year ? ` <small class="muted">${r.y}</small>` : ''}</td><td class="hide-sm"><div class="mb" style="width:${(Math.abs(r.v) / max * 100).toFixed(1)}%;${r.v < 0 ? 'background:var(--c8)' : ''}"></div></td><td class="n">${A.esc(chg(r))}</td></tr>`).join('') + '</tbody>';
      $('r-table').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = -1; } draw(); });
      A.bindIsoLinks($('r-table'));
    }
    $('r-ind').onchange = e => setInd(e.target.value);
    $('r-reg').onchange = e => { st.reg = e.target.value; draw(); };
    $('r-q').oninput = A.debounce(e => { st.q = e.target.value; draw(); }, 150);
    $('r-base').onchange = e => { st.base = +e.target.value; draw(); };
    await setInd(st.ind);
  };
})(window.A);
