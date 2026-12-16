/* Military & Security explorer: world map with time slider, and the rankings table with the adjustable power score */
(function (A) {
  const M = A.M, d3 = window.d3;
  const st = { ind: 'milex_usd', year: 2025, playing: null, order: 'desc' };
  try { const s = JSON.parse(localStorage.getItem('wnm-map') || '{}'); if (s.ind) st.ind = s.ind; if (s.year) st.year = s.year; } catch (e) { }
  const save = () => {
    try { localStorage.setItem('wnm-map', JSON.stringify({ ind: st.ind, year: st.year })); } catch (e) { }
    if (!st.playing) A.setQS({ ind: st.ind, y: A.ind[st.ind] && A.ind[st.ind].snap ? null : st.year });
  };

  A.renderExplore = async function (root) {
    if (A.qs.ind && A.ind[A.qs.ind]) st.ind = A.qs.ind;
    if (A.qint('y', 1960, 2026)) st.year = A.qint('y', 1960, 2026);
    if (!A.ind[st.ind]) st.ind = 'milex_usd';
    const [B, CF, inv] = await Promise.all([M.budget(), M.conflict(), M.inv()]);
    const wv = B.world.v, wy1 = B.world.y0 + wv.length - 1, w25 = wv[wv.length - 1], w15 = wv[2015 - B.world.y0];
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Governments spent ${A.esc(M.usd(w25))} on their armed forces in ${wy1}, ${Math.round((w25 / w15 - 1) * 100)}% more than in 2015</h1>
      <p class="lede muted">Explore every country’s military: what it spends, how many people serve, its aircraft, ships and submarines, which strategic technologies it has, what it builds and sells, and the wars fought on its soil since 1946. Pick an indicator, drag through time, and click a country for its profile.</p>
      <div class="explore-top">
        <div>
          <div class="row" style="margin-bottom:10px">
            <label class="sr" for="m-ind">Indicator</label>
            <select id="m-ind">${A.indOptions(st.ind)}</select>
            <button class="btn" id="m-play" type="button" aria-label="Play through time">▶ Play</button>
            <span id="m-tier"></span>
          </div>
          <div class="timebar" style="margin-bottom:12px"><span class="yr" id="m-yr"></span><span id="m-slider" style="flex:1;display:flex"></span></div>
          <div id="m-map"></div>
          <div id="m-leg" style="margin-top:10px"></div>
          <p class="tiny muted" style="margin-top:6px" id="m-src"></p>
        </div>
        <aside class="side card" style="color:var(--ink)">
          <div class="row"><h3 style="margin:0" id="m-side-h">Ranking</h3><span class="spacer"></span>
            <div class="seg" role="group" aria-label="Order" id="m-ord"><button type="button" data-o="desc" aria-pressed="true">Highest</button><button type="button" data-o="asc" aria-pressed="false">Lowest</button></div></div>
          <p class="tiny muted" id="m-side-sub" style="margin:6px 0 8px"></p>
          <ol class="toplist" id="m-top"></ol>
          <a class="btn ghost" href="#rankings" id="m-full" style="margin-top:10px;width:100%;justify-content:center">Full rankings</a>
        </aside>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <h2>The world’s armed forces at a glance</h2>
      <p class="intro muted">Totals across the countries each source covers. Counts of people and equipment are expert estimates from open sources.</p>
      <div class="stats wide" id="w-stats"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Where to go next</h2>
      <div class="grid g3" style="margin-top:14px">
        <a class="card" href="#rankings" style="text-decoration:none;color:inherit"><h3>Power score</h3><p class="muted small">Rank every country on spending, people, air, sea and land forces, nuclear weapons, strategic reach and industry, and set your own weights.</p></a>
        <a class="card" href="#forces" style="text-decoration:none;color:inherit"><h3>Forces</h3><p class="muted small">The biggest air forces and where their aircraft come from, navies ship by ship, submarines, tanks and people in uniform.</p></a>
        <a class="card" href="#tech" style="text-decoration:none;color:inherit"><h3>Strategic technology</h3><p class="muted small">Who has nuclear weapons, nuclear submarines, carriers, stealth fighters, tankers, space launch and anti-satellite weapons, and since when.</p></a>
        <a class="card" href="#budgets" style="text-decoration:none;color:inherit"><h3>Budgets</h3><p class="muted small">Military spending since 1960, the biggest spenders, and NATO’s road from 2% to the new 5% goal.</p></a>
        <a class="card" href="#industry" style="text-decoration:none;color:inherit"><h3>Industry and grey zone</h3><p class="muted small">The biggest arms companies, arms exports, shipbuilding, merchant fleets, ports and the critical minerals that weapons need.</p></a>
        <a class="card" href="#intel" style="text-decoration:none;color:inherit"><h3>Intelligence</h3><p class="muted small">Some 120 intelligence agencies in 45 countries, what each does, and the few budgets that governments publish.</p></a>
        <a class="card" href="#conflict" style="text-decoration:none;color:inherit"><h3>Conflict and alliances</h3><p class="muted small">Every armed conflict since 1946, deaths in organised violence since 1989, and the alliances that bind countries together.</p></a>
        <a class="card" href="#compare?c=IND,PAK" style="text-decoration:none;color:inherit"><h3>Compare countries</h3><p class="muted small">Line up to eight countries, with ready-made sets such as India and Pakistan, the two Koreas or NATO’s eastern flank.</p></a>
        <a class="card" href="../economics/" style="text-decoration:none;color:inherit"><h3>Economics explorer ↗</h3><p class="muted small">The economies behind the armies: GDP, debt, growth and IMF forecasts to 2031.</p></a>
      </div>
    </div></div>`;

    let md = null, scale = null;
    const $ = id => root.querySelector('#' + id);
    const snap = () => !!A.ind[st.ind].snap;
    const val = iso => md ? A.mval(md, iso, snap() ? md.y1 : st.year) : null;
    const map = A.worldMap($('m-map'), {
      label: 'World map coloured by the selected indicator',
      colorOf: iso => { const r = val(iso); return r && (r.v > 0 || A.ind[st.ind].scale !== 'log') ? scale(r.v) : null; },
      tip: (iso, ev, f) => {
        if (!md) return;
        const nm = A.ents[iso] ? A.name(iso) : f.properties.n;
        const r = val(iso);
        A.tipShow(ev, { h: nm, rows: [{ k: A.ind[st.ind].label, v: r ? A.fmt(st.ind, r.v) : 'no data' }], f: r ? (r.y !== st.year && !snap() ? `Latest value: ${r.y} · ` : r.y + ' · ') + A.tierLabel[A.tier(st.ind)] + (A.ents[iso] ? ' · click for profile' : '') : (A.ents[iso] ? 'click for profile' : '') });
      },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); },
      title: () => `${A.ind[st.ind].label}, ${snap() ? md.y1 : st.year}`,
      source: () => `${A.labelU(st.ind)}. Source: ${A.ind[st.ind].src.map(k => A.src[k] ? A.src[k].org.split(';')[0] : k).join(', ')}.`,
      csv: () => {
        const rows = [['iso3', 'country', A.labelU(st.ind), 'year', 'status']];
        A.isoList.forEach(iso => { const r = val(iso); rows.push([iso, A.name(iso), r ? r.v : '', r ? r.y : '', r ? A.tierLabel[A.tier(st.ind)] : 'no data']); });
        return rows;
      }
    });
    async function setInd(id) {
      st.ind = id; stop();
      md = await M.loadMap(id); scale = A.scaleFor(id, md);
      const m = A.ind[id];
      if (st.year < md.y0 || st.year > md.y1) st.year = md.y1;
      $('m-slider').innerHTML = snap() ? `<span class="small muted">A single snapshot: ${A.esc(m.label.toLowerCase())} as counted in ${md.y1}. Use the Rankings page to see every country.</span>` : A.slider('m-range', md.y0, md.y1, st.year, null);
      $('m-play').hidden = snap();
      if (!snap()) { $('m-range').addEventListener('input', e => { stop(); setYear(+e.target.value); }); $('m-range').dataset.y0 = md.y0; $('m-range').dataset.y1 = md.y1; }
      $('m-leg').innerHTML = A.legendHTML(id, scale);
      $('m-src').innerHTML = `${A.esc(A.labelU(id))}. ${A.esc(m.desc || '')} Source: ${A.srcLinks(m.src)}.${snap() ? '' : ' Where a country has no value for the chosen year, its latest value from the previous five years is shown.'}`;
      $('m-full').href = '#rankings?ind=' + id;
      setYear(snap() ? md.y1 : st.year);
    }
    function setYear(y) {
      st.year = y; save();
      $('m-yr').textContent = y;
      const r = $('m-range'); if (r && +r.value !== y) r.value = y;
      $('m-tier').innerHTML = A.tierChip(A.tier(st.ind));
      map.recolor(); side();
    }
    function side() {
      if (!md) return;
      const y = snap() ? md.y1 : st.year;
      const rows = A.isoList.map(iso => { const r = A.mval(md, iso, y); return r ? { iso, name: A.name(iso), v: r.v, y: r.y } : null; }).filter(Boolean);
      rows.sort((a, b) => st.order === 'desc' ? b.v - a.v : a.v - b.v);
      $('m-side-h').textContent = A.ind[st.ind].label;
      $('m-side-sub').textContent = `${y} · ${rows.length} countries with data`;
      $('m-top').innerHTML = rows.slice(0, 12).map((r, i) => `<li data-iso="${r.iso}"><span class="rk">${i + 1}</span><span>${A.esc(r.name)}</span><span class="v">${A.esc(A.fmt(st.ind, r.v, true))}${r.y !== y ? `<small class="muted"> ${r.y}</small>` : ''}</span></li>`).join('');
      A.bindIsoLinks($('m-top'));
    }
    function stop() { if (st.playing) { clearInterval(st.playing); st.playing = null; $('m-play').textContent = '▶ Play'; save(); } }
    $('m-play').onclick = () => {
      if (st.playing) return stop();
      const r = $('m-range'); if (!r) return;
      const y0 = +r.dataset.y0, y1 = +r.dataset.y1;
      if (st.year >= y1) st.year = y0;
      $('m-play').textContent = '❚❚ Pause';
      st.playing = setInterval(() => { const y = Math.min(y1, st.year + 1); setYear(y); if (y >= y1) stop(); }, A.reduced ? 400 : 170);
    };
    $('m-ind').onchange = e => setInd(e.target.value);
    root.querySelectorAll('#m-ord button').forEach(b => b.onclick = () => { st.order = b.dataset.o; root.querySelectorAll('#m-ord button').forEach(x => x.setAttribute('aria-pressed', x === b)); side(); });
    A.stopExplore = stop;
    await setInd(st.ind);

    // ---- world totals
    const rows = Object.values(inv.rows);
    const sum = f => rows.reduce((a, r) => a + (f(r) || 0), 0);
    const nW = sum(r => r.wh), nN = rows.filter(r => r.wh).length;
    const act = sum(r => r.p && r.p[0]), combat = sum(r => r.air && r.air[0]), subs = sum(r => r.subt);
    const cy = CF.world.y0 + CF.world.sb.length - 1, k = CF.world.sb.length - 1;
    const deaths = CF.world.sb[k] + CF.world.ns[k] + CF.world.os[k];
    const ak = CF.active.t['1'].length - 1, nAct = ['1', '2', '3', '4'].reduce((a, t) => a + CF.active.t[t][ak], 0), nWar = ['1', '2', '3', '4'].reduce((a, t) => a + CF.active.w[t][ak], 0);
    const I = await M.industry();
    const shipCN = I.ship.top.find(r => r[0] === 'CHN'), shipShare = shipCN ? shipCN[1][shipCN[1].length - 1] / I.ship.world[I.ship.world.length - 1] * 100 : null;
    $('w-stats').innerHTML = [
      M.stat('Military spending', M.usd(w25), `${wy1}, current US$, ${B.world.n[B.world.n.length - 1]} countries · ${A.tierChip('obs')}`),
      M.stat('Active military personnel', A.big(act), `${rows.filter(r => r.p).length} countries (IISS 2025) · ${A.tierChip('est')}`),
      M.stat('Combat aircraft', M.n(combat), `in service, ${rows.filter(r => r.air).length} air arms (FlightGlobal 2027) · ${A.tierChip('est')}`),
      M.stat('Submarines', M.n(subs), `in ${rows.filter(r => r.subt).length} navies, all types · ${A.tierChip('est')}`),
      M.stat('Nuclear warheads', M.n(nW), `held by ${nN} countries, 2026 (FAS) · ${A.tierChip('est')}`),
      M.stat('Armed conflicts', String(nAct), `active in ${cy} with a state on one side; ${nWar} reached 1,000 battle deaths (UCDP) · ${A.tierChip('est')}`),
      M.stat('Deaths in organised violence', A.big(deaths), `${cy}, all forms (UCDP best estimate) · ${A.tierChip('est')}`),
      shipShare ? M.stat('China’s share of shipbuilding', shipShare.toFixed(0) + '%', `of the world’s gross tonnage built in ${I.ship.y0 + I.ship.world.length - 1} (UNCTAD) · ${A.tierChip('obs')}`) : ''
    ].join('');
  };

  /* ---------- rankings, with the power score and its weights ---------- */
  const REGS = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'];
  A.renderRankings = async function (root) {
    const inv = await M.inv();
    const keys = inv.comp.map(c => c.id);
    const W0 = Object.assign({}, inv.weights);
    const st = { ind: A.qs.ind && A.ind[A.qs.ind] ? A.qs.ind : 'score', year: A.qint('y', 1960, 2026), reg: REGS.includes(A.qs.reg) ? A.qs.reg : '', pact: A.qs.pact || '', q: '', sort: 'v', dir: -1, w: Object.assign({}, W0), scale: A.qs.sc === 'sqrt' ? 'sqrt' : 'log' };
    if (A.qs.w) { const a = A.qs.w.split(',').map(Number); if (a.length === keys.length && a.every(x => isFinite(x) && x >= 0 && x <= 100)) keys.forEach((k, i) => st.w[k] = a[i]); }
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Rankings</h1>
      <p class="lede muted">Every country ranked on any indicator. The power score combines eight parts; move the sliders to weight them as you see fit, or set a part to zero to leave it out. Click a column to sort and a row to open the profile.</p>
      <div class="row" style="margin-top:12px">
        <label class="sr" for="r-ind">Indicator</label><select id="r-ind">${A.indOptions(st.ind)}</select>
        <label class="sr" for="r-reg">Region</label><select id="r-reg"><option value="">All regions</option>${REGS.map(r => `<option${r === st.reg ? ' selected' : ''}>${A.esc(r)}</option>`).join('')}</select>
        <label class="sr" for="r-pact">Alliance</label><select id="r-pact"><option value="">Any alliance or none</option>${A.meta.pacts.map(p => `<option value="${p.id}"${p.id === st.pact ? ' selected' : ''}>${A.esc(p.name)}</option>`).join('')}</select>
        <label class="sr" for="r-q">Filter by name</label><input id="r-q" class="plain" type="search" placeholder="Filter by name" style="height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;padding:0 12px;font-size:16px">
      </div>
      <div id="r-time" class="timebar" style="margin-top:12px"><span class="yr" id="r-yr"></span><span id="r-sl" style="flex:1;display:flex"></span><span id="r-tier"></span></div>
      <div id="r-wbox" class="card" style="margin-top:16px">
        <div class="row"><h3 style="margin:0">Weights of the power score</h3><span class="spacer"></span>
          <div class="seg" role="group" aria-label="Scale" id="r-scale"><button type="button" data-s="log" aria-pressed="${st.scale === 'log'}">Log scale</button><button type="button" data-s="sqrt" aria-pressed="${st.scale === 'sqrt'}">Square root</button></div>
          <button class="btn" type="button" id="r-reset">Reset</button></div>
        <div class="wts" id="r-wts"></div>
        <p class="tiny muted" id="r-wnote" style="margin:0"></p>
      </div>
    </div></div>
    <div class="band"><div class="wrap">
      <div class="note" id="r-caveat" hidden>The power score is ${A.tierChip('mod')}: this site’s own arithmetic on counts from the sources below. It measures how much military a country has, not how good it is: training, readiness, maintenance, logistics, alliances, geography and the will to fight are not in the data, and nothing here predicts the outcome of a war. Countries with no data on a part are scored on the parts they have.</div>
      <div class="row" style="margin-bottom:8px"><p class="small muted" id="r-note" style="margin:0;flex:1"></p><button class="btn" type="button" id="r-csv">Download CSV</button></div>
      <div class="tablewrap"><table class="rank" id="r-table"></table></div>
      <p class="cap" id="r-src"></p>
    </div></div>`;
    const $ = id => root.querySelector('#' + id);
    const isScore = () => st.ind === 'score';
    let md, lastCSV = null;
    $('r-csv').onclick = () => { if (lastCSV) A.exportCSV(lastCSV(), isScore() ? 'Power score' : A.labelU(st.ind)); };
    $('r-wts').innerHTML = inv.comp.map(c => `<div class="wt"><label for="w-${c.id}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${M.PARTCOL[c.id]};margin-right:6px"></i>${A.esc(c.label)}</label><output id="wo-${c.id}">${st.w[c.id]}</output><input type="range" id="w-${c.id}" min="0" max="50" step="1" value="${st.w[c.id]}"><small>${A.esc(c.what)}</small></div>`).join('');
    keys.forEach(k => $('w-' + k).addEventListener('input', e => { st.w[k] = +e.target.value; $('wo-' + k).textContent = st.w[k]; drawSoon(); }));
    $('r-reset').onclick = () => { st.w = Object.assign({}, W0); st.scale = 'log'; keys.forEach(k => { $('w-' + k).value = st.w[k]; $('wo-' + k).textContent = st.w[k]; }); root.querySelectorAll('#r-scale button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === 'log')); draw(); };
    root.querySelectorAll('#r-scale button').forEach(b => b.onclick = () => { st.scale = b.dataset.s; root.querySelectorAll('#r-scale button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
    const drawSoon = A.debounce(draw, 40);

    async function setInd(id) {
      st.ind = id; md = await M.loadMap(id);
      const m = A.ind[id];
      if (!st.year || st.year < md.y0 || st.year > md.y1) st.year = md.y1;
      $('r-time').style.display = m.snap || isScore() ? 'none' : '';
      $('r-wbox').hidden = !isScore(); $('r-caveat').hidden = !isScore();
      if (!m.snap) { $('r-sl').innerHTML = A.slider('r-range', md.y0, md.y1, st.year, null); $('r-range').addEventListener('input', e => { st.year = +e.target.value; draw(); }); }
      $('r-src').innerHTML = isScore() ? `Parts: ${inv.comp.map(c => `<b>${A.esc(c.label)}</b>: ${A.esc(c.what)}`).join('; ')}. ${st.scale === 'log' ? 'Each part is scored on a log scale: the leader scores 100 and a country with a thousandth of the leader’s amount or less scores 0, so gaps between small and mid-sized forces count as much as gaps at the top.' : ''} Reach and technology counts the strategic capabilities listed on the <a href="#tech">Technology page</a>.`
        : `${A.esc(m.desc || '')} Source: ${A.srcLinks(m.src)}.`;
      draw();
    }
    function draw() {
      const m = A.ind[st.ind];
      const y = m.snap ? md.y1 : st.year;
      A.setQS({ ind: st.ind, y: m.snap ? null : y, reg: st.reg || null, pact: st.pact || null, w: isScore() && keys.some(k => st.w[k] !== W0[k]) ? keys.map(k => st.w[k]).join(',') : null, sc: isScore() && st.scale !== 'log' ? st.scale : null });
      $('r-yr').textContent = y; $('r-tier').innerHTML = A.tierChip(A.tier(st.ind));
      let rows;
      if (isScore()) {
        const tw = keys.reduce((a, k) => a + st.w[k], 0);
        $('r-wnote').textContent = tw ? `Shares of the total: ${inv.comp.filter(c => st.w[c.id]).map(c => `${c.label} ${Math.round(st.w[c.id] / tw * 100)}%`).join(', ')}.` : 'All weights are zero: move a slider to rank countries.';
        rows = Object.entries(inv.rows).filter(([iso, r]) => r.raw && A.ents[iso]).map(([iso, r]) => { const s = M.score(inv, r.raw, st.w, st.scale); return s.v == null ? null : { iso, name: A.name(iso), reg: A.ents[iso].reg, v: s.v, y, parts: s.parts }; }).filter(Boolean);
      } else {
        rows = A.isoList.map(iso => { const r = A.mval(md, iso, y); return r ? { iso, name: A.name(iso), reg: A.ents[iso].reg, v: r.v, y: r.y } : null; }).filter(Boolean);
      }
      rows.sort((a, b) => b.v - a.v); rows.forEach((r, i) => r.rank = i + 1);
      const total = rows.length;
      if (st.reg) rows = rows.filter(r => r.reg === st.reg);
      if (st.pact) rows = rows.filter(r => ((A.ents[r.iso] || {}).pacts || []).includes(st.pact));
      if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => r.name.toLowerCase().includes(q)); }
      const key = st.sort;
      rows.sort((a, b) => { const x = key === 'name' ? a.name.localeCompare(b.name) : key === 'rank' ? a.rank - b.rank : (key in M.PARTCOL ? (a.parts[key] || 0) - (b.parts[key] || 0) : a.v - b.v); return x * st.dir * (key === 'name' || key === 'rank' ? -1 : 1); });
      const max = d3.max(rows, r => Math.abs(r.v)) || 1;
      const arrow = k => st.sort === k ? (st.dir < 0 ? ' ↓' : ' ↑') : '';
      $('r-note').textContent = `${rows.length} of ${total} countries · ${A.labelU(st.ind)}${m.snap || isScore() ? '' : ' in ' + y} · ${A.tierLabel[A.tier(st.ind)]}` + (!m.snap && !isScore() ? ' · where a value for this year is missing, the latest of the previous five years is used (year shown)' : '');
      const fmtV = v => isScore() ? v.toFixed(1) : A.fmt(st.ind, v, true);
      if (isScore()) {
        const pk = inv.comp.filter(c => st.w[c.id] > 0);
        $('r-table').innerHTML = `<thead><tr><th data-k="rank" class="n">Rank${arrow('rank')}</th><th data-k="name">Country${arrow('name')}</th><th data-k="v" class="n">Score${arrow('v')}</th><th class="hide-sm" style="width:22%">Contribution of each part</th>${pk.map(c => `<th data-k="${c.id}" class="n hide-sm" title="${A.esc(c.what)}">${A.esc(c.label)}${arrow(c.id)}</th>`).join('')}</tr></thead><tbody>` +
          rows.map(r => {
            const tw = pk.reduce((a, c) => a + (r.parts[c.id] != null ? st.w[c.id] : 0), 0) || 1;
            return `<tr class="click" data-iso="${r.iso}"><td class="n">${r.rank}</td><td>${A.esc(r.name)}</td><td class="n"><b>${r.v.toFixed(1)}</b></td><td class="hide-sm"><div class="parts" style="width:${(r.v / max * 100).toFixed(1)}%" title="${A.esc(pk.map(c => `${c.label}: ${r.parts[c.id] == null ? 'no data' : r.parts[c.id].toFixed(0)}`).join(', '))}">${pk.map(c => r.parts[c.id] ? `<b style="width:${(r.parts[c.id] * st.w[c.id] / tw / r.v * 100).toFixed(2)}%;background:${M.PARTCOL[c.id]}"></b>` : '').join('')}</div></td>${pk.map(c => `<td class="n hide-sm small">${r.parts[c.id] == null ? '<span class="muted">–</span>' : r.parts[c.id].toFixed(0)}</td>`).join('')}</tr>`;
          }).join('') + '</tbody>';
      } else {
        $('r-table').innerHTML = `<thead><tr><th data-k="rank" class="n">Rank${arrow('rank')}</th><th data-k="name">Country${arrow('name')}</th><th class="hide-sm">Region</th><th data-k="v" class="n">Value${arrow('v')}</th><th class="hide-sm" style="width:34%"></th></tr></thead><tbody>` +
          rows.map(r => `<tr class="click" data-iso="${r.iso}"><td class="n">${r.rank}</td><td>${A.esc(r.name)}</td><td class="muted small hide-sm">${A.esc(r.reg)}</td><td class="n">${A.esc(fmtV(r.v))}${r.y !== y ? ` <small class="muted">${r.y}</small>` : ''}</td><td class="hide-sm"><div class="mb" style="width:${(Math.abs(r.v) / max * 100).toFixed(1)}%"></div></td></tr>`).join('') + '</tbody>';
      }
      $('r-table').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = -1; } draw(); });
      A.bindIsoLinks($('r-table'));
      lastCSV = () => [['rank', 'iso3', 'country', isScore() ? 'power score (model result)' : A.labelU(st.ind), 'year'].concat(isScore() ? keys.map(k => k + ' (0-100)') : [])].concat(rows.map(r => [r.rank, r.iso, r.name, +r.v.toFixed(isScore() ? 2 : 6), r.y].concat(isScore() ? keys.map(k => r.parts[k] == null ? '' : +r.parts[k].toFixed(2)) : [])));
    }
    $('r-ind').onchange = e => { st.sort = 'v'; st.dir = -1; setInd(e.target.value); };
    $('r-reg').onchange = e => { st.reg = e.target.value; draw(); };
    $('r-pact').onchange = e => { st.pact = e.target.value; draw(); };
    $('r-q').oninput = A.debounce(e => { st.q = e.target.value; draw(); }, 150);
    await setInd(st.ind);
  };
})(window.A);
