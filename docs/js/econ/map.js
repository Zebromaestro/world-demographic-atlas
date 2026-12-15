/* Economics explorer: world map with time slider (including a communist-rule layer) and the rankings table */
(function (A) {
  const E = A.E, d3 = window.d3;
  const RULE = '_rule';
  const st = { ind: 'gdppc', year: 2025, playing: null, order: 'desc' };
  try { const s = JSON.parse(localStorage.getItem('wne-map') || '{}'); if (s.ind) st.ind = s.ind; if (s.year) st.year = s.year; } catch (e) { }
  const save = () => {
    try { localStorage.setItem('wne-map', JSON.stringify({ ind: st.ind, year: st.year })); } catch (e) { }
    if (!st.playing) A.setQS({ ind: st.ind, y: st.year });
  };

  /* ---------- communist rule by present-day country and year ---------- */
  let SEGS = null;
  E.ruleSegs = function () {
    if (SEGS) return SEGS;
    SEGS = {};
    A.meta.polities.forEach(p => p.isos.forEach(iso => p.seg.forEach(s => {
      (SEGS[iso] = SEGS[iso] || []).push({ a: Math.max(s[0], (p.start || {})[iso] || s[0]), b: s[1], k: s[2], part: p.part, name: p.name, id: p.id });
    })));
    return SEGS;
  };
  /* 'ml' (communist party rule), 'mlp' (part of the country), 'nd' (socialist-oriented), 'past' (formerly) or null */
  E.ruleAt = function (iso, y) {
    const segs = E.ruleSegs()[iso]; if (!segs) return null;
    const cur = segs.find(s => s.a <= y && (s.b == null || y <= s.b));
    if (cur) return cur.k === 'nd' ? 'nd' : (cur.part ? 'mlp' : 'ml');
    return segs.some(s => s.b != null && s.b < y) ? 'past' : null;
  };
  E.RULECOL = { ml: 'light-dark(#c8312f,#e0524f)', mlp: 'light-dark(#ec9a92,#a8524c)', nd: 'light-dark(#f2a54a,#c98a3a)', past: 'light-dark(#ead7a4,#6b5f3e)' };
  E.RULELAB = { ml: 'Communist party rule', mlp: 'Communist rule over part of today’s country', nd: 'Socialist-oriented state', past: 'Formerly communist-ruled' };
  const ruleLegend = () => `<div class="legend">${Object.keys(E.RULECOL).map(k => `<span class="small"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${E.RULECOL[k]};vertical-align:-2px;margin-right:5px"></i>${A.esc(E.RULELAB[k])}</span>`).join('')}<span class="small"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;background:var(--nodata);vertical-align:-2px;margin-right:5px"></i>Not under communist rule</span></div>`;

  function indOptions(sel) {
    return `<optgroup label="Communist rule"><option value="${RULE}"${sel === RULE ? ' selected' : ''}>Communist party rule, 1917–2025</option></optgroup>` + A.indOptions(sel);
  }

  A.renderExplore = async function (root) {
    if (A.qs.ind && (A.ind[A.qs.ind] || A.qs.ind === RULE)) st.ind = A.qs.ind;
    if (A.qint('y', 1820, 2031)) st.year = A.qint('y', 1820, 2031);
    if (!A.ind[st.ind] && st.ind !== RULE) st.ind = 'gdppc';
    const W = await E.loadCountry('WLD');
    const g = (ind, y) => A.at(W.s[ind], y);
    const gNext = E.mean(W.s.growth, 2026, 2031);
    const lead = g('growth', 2025) != null ? `The world economy grew ${g('growth', 2025).toFixed(1)}% in 2025, and the IMF expects about ${gNext.toFixed(1)}% a year to 2031` : 'The world economy, country by country';
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>${A.esc(lead)}</h1>
      <p class="lede muted">Explore how rich every country is, how fast it grows, how big its government is, who owns its economy and where the IMF thinks it is heading. Pick an indicator, drag through time, and click a country for its profile. Choose “Communist party rule” to watch communism spread and recede from 1917.</p>
      <div class="explore-top">
        <div>
          <div class="row" style="margin-bottom:10px">
            <label class="sr" for="m-ind">Indicator</label>
            <select id="m-ind">${indOptions(st.ind)}</select>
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
      <h2>The world economy at a glance</h2>
      <p class="intro muted">IMF World Economic Outlook, October 2026: estimates for 2025 and forecasts for 2031.</p>
      <div class="stats wide" id="w-stats"></div>
    </div></div>
    <div class="band sec"><div class="wrap">
      <h2>Where to go next</h2>
      <div class="grid g3" style="margin-top:14px">
        <a class="card" href="#systems" style="text-decoration:none;color:inherit"><h3>Capitalism and communism</h3><p class="muted small">Where every country sits between state-run and market-led, a century of communist rule, and how divided countries such as the two Koreas turned out.</p></a>
        <a class="card" href="#outlook" style="text-decoration:none;color:inherit"><h3>Where economies are heading</h3><p class="muted small">IMF forecasts to 2031, rising debts, shifting shares of world output, and which countries are moving towards markets or towards the state.</p></a>
        <a class="card" href="#country-usa" style="text-decoration:none;color:inherit"><h3>Country profiles</h3><p class="muted small">A factbook page for every country: output, jobs, prices, government, trade, inequality, its economic system over time and its direction.</p></a>
        <a class="card" href="#compare?c=KOR,PRK" style="text-decoration:none;color:inherit"><h3>Compare countries</h3><p class="muted small">Line up to eight economies on any indicator, with ready-made pairs such as North and South Korea or Poland and Ukraine.</p></a>
        <a class="card" href="#rankings?ind=mkt" style="text-decoration:none;color:inherit"><h3>Rankings</h3><p class="muted small">Every country on any indicator in any year, with change over time.</p></a>
        <a class="card" href="../demographics/" style="text-decoration:none;color:inherit"><h3>Demographics explorer ↗</h3><p class="muted small">Population, ageing, migration and cities, from the first farmers to UN projections for 2100.</p></a>
      </div>
    </div></div>`;

    let md = null, scale = null;
    const $ = id => root.querySelector('#' + id);
    const isRule = () => st.ind === RULE;
    const val = iso => { if (isRule()) return null; if (!md) return null; return A.mval(md, iso, st.year); };
    const map = A.worldMap($('m-map'), {
      label: 'World map coloured by the selected indicator',
      colorOf: iso => {
        if (isRule()) { const r = E.ruleAt(iso, st.year); return r ? E.RULECOL[r] : null; }
        const r = val(iso); return r ? scale(r.v) : null;
      },
      tip: (iso, ev, f) => {
        const nm = A.ents[iso] ? A.name(iso) : f.properties.n;
        if (isRule()) {
          const r = E.ruleAt(iso, st.year), seg = (E.ruleSegs()[iso] || []);
          const cur = seg.find(s => s.a <= st.year && (s.b == null || st.year <= s.b));
          return A.tipShow(ev, { h: nm, rows: [{ k: String(st.year), v: r ? E.RULELAB[r] : 'Not under communist rule' }].concat(seg.map(s => ({ k: s.name, v: `${s.a}–${s.b == null ? 'today' : s.b}` }))), f: (cur && cur.part ? 'Part of today’s territory only · ' : '') + (A.ents[iso] ? 'click for profile' : '') });
        }
        if (!md) return;
        const r = val(iso);
        A.tipShow(ev, { h: nm, rows: [{ k: A.ind[st.ind].label, v: r ? A.fmt(st.ind, r.v) : 'no data' }], f: r ? (r.y !== st.year ? `Latest value: ${r.y} · ` : st.year + ' · ') + A.tierLabel[A.tier(st.ind, r.y, iso)] + ' · click for profile' : (A.ents[iso] ? 'click for profile' : '') });
      },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); },
      title: () => isRule() ? `Communist party rule in ${st.year}` : `${A.ind[st.ind].label}, ${st.year}`,
      source: () => isRule() ? 'Present-day borders. Source: Wikipedia, List of communist states (dates checked 2026-12-15).' : `${A.labelU(st.ind)}. Source: ${A.ind[st.ind].src.map(k => A.src[k] ? A.src[k].org.split(';')[0] : k).join(', ')}.`,
      csv: () => {
        if (isRule()) { const rows = [['iso3', 'country', 'year', 'status']]; A.isoList.forEach(iso => { const r = E.ruleAt(iso, st.year); rows.push([iso, A.name(iso), st.year, r ? E.RULELAB[r] : 'Not under communist rule']); }); return rows; }
        const rows = [['iso3', 'country', 'year', A.labelU(st.ind), 'value year', 'status']];
        A.isoList.forEach(iso => { const r = val(iso); rows.push([iso, A.name(iso), st.year, r ? r.v : '', r ? r.y : '', r ? A.tierLabel[A.tier(st.ind, r.y, iso)] : 'no data']); });
        return rows;
      }
    });
    async function setInd(id) {
      st.ind = id; stop();
      let y0, y1;
      if (isRule()) { md = null; y0 = 1917; y1 = 2025; }
      else { md = await E.loadMap(id); y0 = md.y0; y1 = md.y1; scale = A.scaleFor(id, md); }
      if (st.year < y0 || st.year > y1) st.year = isRule() ? 1980 : Math.min(y1, Math.max(y0, 2025));
      $('m-slider').innerHTML = A.slider('m-range', y0, y1, st.year, isRule() ? null : id);
      $('m-range').addEventListener('input', e => { stop(); setYear(+e.target.value); });
      $('m-range').dataset.y0 = y0; $('m-range').dataset.y1 = y1;
      $('m-leg').innerHTML = isRule() ? ruleLegend() : A.legendHTML(id, scale);
      const m = A.ind[id];
      $('m-src').innerHTML = isRule() ? `Present-day borders, so a country is coloured if any part of it was ruled. Dates from Wikipedia’s <a href="${A.esc(A.src.rule.url)}" target="_blank" rel="noopener">List of communist states</a>; short-lived states (under two years) are left out. <a href="#systems">More on the Systems page</a>.`
        : `${A.esc(A.labelU(id))}. ${A.esc(m.desc || '')} Source: ${A.srcLinks(m.src)}.${m.kind === 'imf' ? ' Values after each country’s latest reported year are IMF estimates or forecasts.' : ''} Where a country has no value for the chosen year, its latest value from the previous 10 years is shown.`;
      $('m-full').href = isRule() ? '#systems' : '#rankings?ind=' + id;
      $('m-full').textContent = isRule() ? 'Systems page' : 'Full rankings';
      $('m-ord').hidden = isRule();
      setYear(st.year);
    }
    function setYear(y) {
      st.year = y; save();
      $('m-yr').textContent = y;
      const r = $('m-range'); if (r && +r.value !== y) r.value = y;
      $('m-tier').innerHTML = isRule() ? '' : A.tierChip(A.tier(st.ind, y));
      map.recolor(); side();
    }
    function side() {
      if (isRule()) {
        const segs = E.ruleSegs();
        const ps = A.meta.polities.map(p => { const s = p.seg.find(q => q[0] <= st.year && (q[1] == null || st.year <= q[1])); return s ? { p, s } : null; }).filter(Boolean);
        $('m-side-h').textContent = 'Communist-ruled states';
        $('m-side-sub').textContent = `${st.year} · ${ps.length} state${ps.length === 1 ? '' : 's'}`;
        $('m-top').innerHTML = ps.map((r, i) => `<li${r.p.isos.length === 1 ? ` data-iso="${r.p.isos[0]}"` : ''}><span class="rk">${i + 1}</span><span>${A.esc(r.p.name)}${r.s[2] === 'nd' ? ' <small class="muted">socialist-oriented</small>' : ''}</span><span class="v">${r.s[0]}–${r.s[1] == null ? '' : r.s[1]}</span></li>`).join('') || '<li class="muted">None</li>';
        A.bindIsoLinks($('m-top'));
        return;
      }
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
      const r = $('m-range'), y0 = +r.dataset.y0, y1 = +r.dataset.y1;
      if (st.year >= y1) st.year = y0;
      $('m-play').textContent = '❚❚ Pause';
      st.playing = setInterval(() => { const y = Math.min(y1, st.year + 1); setYear(y); if (y >= y1) stop(); }, A.reduced ? 400 : (isRule() ? 140 : 160));
    };
    $('m-ind').onchange = e => setInd(e.target.value);
    root.querySelectorAll('#m-ord button').forEach(b => b.onclick = () => { st.order = b.dataset.o; root.querySelectorAll('#m-ord button').forEach(x => x.setAttribute('aria-pressed', x === b)); side(); });
    A.stopExplore = stop;
    await setInd(st.ind);

    // ---- world stats (IMF aggregates)
    const [ADV, EMD] = await Promise.all([E.loadCountry('ADV'), E.loadCountry('EMD')]);
    const share = await E.loadMap('ppp_share');
    const comm = ['CHN', 'VNM', 'LAO', 'CUB', 'PRK'].reduce((a, iso) => a + ((share.v[iso] || [])[2025 - share.y0] || 0), 0);
    const stat = (k, v, d) => `<div class="stat"><div class="k">${A.esc(k)}</div><div class="v">${A.esc(v)}</div><div class="d">${d}</div></div>`;
    $('w-stats').innerHTML = [
      stat('World output', A.fmt('gdp_usd', g('gdp_usd', 2025), true), `2025 · 2031: <b>${A.esc(A.fmt('gdp_usd', g('gdp_usd', 2031), true))}</b> (current US$)`),
      stat('World growth', A.fmt('growth', g('growth', 2025)), `2025 · 2026–2031 average: <b>${A.esc(A.fmt('growth', gNext))}</b>`),
      stat('World inflation', A.fmt('infl', g('infl', 2025)), `2025 · 2031: <b>${A.esc(A.fmt('infl', g('infl', 2031)))}</b>`),
      stat('Advanced economies’ share of output', A.fmt('ppp_share', A.at(ADV.s.ppp_share, 2025)), `2025, at PPP · 1980: <b>${A.esc(A.fmt('ppp_share', A.at(ADV.s.ppp_share, 1980)))}</b> · 2031: <b>${A.esc(A.fmt('ppp_share', A.at(ADV.s.ppp_share, 2031)))}</b>`),
      stat('Government debt, advanced economies', A.fmt('gov_debt', A.at(ADV.s.gov_debt, 2025)), `% of GDP, 2025 · 2031: <b>${A.esc(A.fmt('gov_debt', A.at(ADV.s.gov_debt, 2031)))}</b>`),
      stat('Government debt, emerging and developing', A.fmt('gov_debt', A.at(EMD.s.gov_debt, 2025)), `% of GDP, 2025 · 2031: <b>${A.esc(A.fmt('gov_debt', A.at(EMD.s.gov_debt, 2031)))}</b>`),
      stat('Output of communist-ruled countries', comm.toFixed(1) + '%', `of world GDP at PPP, 2025 (China, Vietnam, Laos; the IMF has no data for Cuba or North Korea)`)
    ].join('');
  };

  /* ---------- rankings ---------- */
  const REGS = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'];
  A.renderRankings = async function (root) {
    const st = { ind: A.qs.ind && A.ind[A.qs.ind] ? A.qs.ind : 'gdppc', year: A.qint('y', 1820, 2031) || 2025, reg: REGS.includes(A.qs.reg) ? A.qs.reg : '', sys: ['now', 'former', 'never'].includes(A.qs.sys) ? A.qs.sys : '', q: '', sort: 'v', dir: -1, base: 10 };
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Rankings</h1>
      <p class="lede muted">Every country ranked on any indicator in any year. Click a column to sort and a row to open the profile. Filter by region or by communist-rule history.</p>
      <div class="row" style="margin-top:12px">
        <label class="sr" for="r-ind">Indicator</label><select id="r-ind">${A.indOptions(st.ind)}</select>
        <label class="sr" for="r-reg">Region</label><select id="r-reg"><option value="">All regions</option>${REGS.map(r => `<option${r === st.reg ? ' selected' : ''}>${A.esc(r)}</option>`).join('')}</select>
        <label class="sr" for="r-sys">History</label><select id="r-sys"><option value="">Any history</option>${Object.keys(E.SYS).map(k => `<option value="${k}"${k === st.sys ? ' selected' : ''}>${A.esc(E.SYS[k].label)}</option>`).join('')}</select>
        <label class="sr" for="r-q">Filter by name</label><input id="r-q" class="plain" type="search" placeholder="Filter by name" style="height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;padding:0 12px;font-size:16px">
        <label class="small muted" for="r-base">Change since</label><select id="r-base"><option value="10" selected>10 years earlier</option><option value="1990">1990</option><option value="2000">2000</option><option value="2015">2015</option></select>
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
      st.ind = id; md = await E.loadMap(id);
      if (st.year < md.y0 || st.year > md.y1) st.year = Math.min(md.y1, Math.max(md.y0, 2025));
      $('r-sl').innerHTML = A.slider('r-range', md.y0, md.y1, st.year, id);
      $('r-range').addEventListener('input', e => { st.year = +e.target.value; draw(); });
      $('r-src').innerHTML = `${A.esc(A.ind[id].desc || '')} Source: ${A.srcLinks(A.ind[id].src)}.`;
      draw();
    }
    function draw() {
      A.setQS({ ind: st.ind, y: st.year, reg: st.reg || null, sys: st.sys || null });
      $('r-yr').textContent = st.year; $('r-tier').innerHTML = A.tierChip(A.tier(st.ind, st.year));
      const by = st.base === 10 ? st.year - 10 : st.base;
      let rows = A.isoList.map(iso => {
        const C = A.ents[iso]; const r = A.mval(md, iso, st.year); if (!r) return null;
        const b = by >= md.y0 ? A.mval(md, iso, by) : null;
        return { iso, name: C.name, reg: C.reg, sys: C.sys, v: r.v, y: r.y, b: b ? b.v : null, t: A.tier(st.ind, r.y, iso) };
      }).filter(Boolean);
      rows.sort((a, b) => b.v - a.v); rows.forEach((r, i) => r.rank = i + 1);
      if (st.reg) rows = rows.filter(r => r.reg === st.reg);
      if (st.sys) rows = rows.filter(r => r.sys === st.sys);
      if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => r.name.toLowerCase().includes(q)); }
      const key = st.sort;
      rows.sort((a, b) => { const x = key === 'name' ? a.name.localeCompare(b.name) : key === 'chg' ? ((a.v - a.b) || 0) - ((b.v - b.b) || 0) : key === 'rank' ? a.rank - b.rank : a.v - b.v; return x * st.dir * (key === 'name' || key === 'rank' ? -1 : 1); });
      const max = d3.max(rows, r => Math.abs(r.v)) || 1;
      const ratio = ['gdppc', 'gdp_usd', 'gdppc_usd', 'gdppc_long'].includes(st.ind);
      const chg = r => r.b == null ? '–' : (ratio ? A.signed((r.v / r.b - 1) * 100, 0) + '%' : A.signed(r.v - r.b, Math.abs(r.v - r.b) < 10 ? 1 : 0) + (A.ind[st.ind].unit.startsWith('%') ? ' pts' : ''));
      const nproj = rows.filter(r => r.t === 'proj').length;
      $('r-note').textContent = `${rows.length} places · ${A.labelU(st.ind)} in ${st.year}` + (nproj ? ` · ${nproj} values are IMF estimates or forecasts (marked •)` : '') + ' · where a value for this year is missing, the latest of the previous 10 years is used (year shown)';
      const arrow = k => st.sort === k ? (st.dir < 0 ? ' ↓' : ' ↑') : '';
      $('r-table').innerHTML = `<thead><tr><th data-k="rank" class="n">Rank${arrow('rank')}</th><th data-k="name">Country${arrow('name')}</th><th class="hide-sm">Region</th><th data-k="v" class="n">Value${arrow('v')}</th><th class="hide-sm" style="width:26%"></th><th data-k="chg" class="n">Change since ${by}${arrow('chg')}</th></tr></thead><tbody>` +
        rows.map(r => `<tr class="click" data-iso="${r.iso}"><td class="n">${r.rank}</td><td>${A.esc(r.name)} ${E.sysChip(r.iso).replace('syschip', 'syschip mini')}</td><td class="muted small hide-sm">${A.esc(r.reg)}</td><td class="n">${A.esc(A.fmt(st.ind, r.v, true))}${r.t === 'proj' ? ' <span class="muted" title="IMF estimate or forecast">•</span>' : ''}${r.y !== st.year ? ` <small class="muted">${r.y}</small>` : ''}</td><td class="hide-sm"><div class="mb" style="width:${(Math.abs(r.v) / max * 100).toFixed(1)}%;${r.v < 0 ? 'background:var(--c8)' : ''}"></div></td><td class="n">${A.esc(chg(r))}</td></tr>`).join('') + '</tbody>';
      $('r-table').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = -1; } draw(); });
      A.bindIsoLinks($('r-table'));
    }
    $('r-ind').onchange = e => setInd(e.target.value);
    $('r-reg').onchange = e => { st.reg = e.target.value; draw(); };
    $('r-sys').onchange = e => { st.sys = e.target.value; draw(); };
    $('r-q').oninput = A.debounce(e => { st.q = e.target.value; draw(); }, 150);
    $('r-base').onchange = e => { st.base = +e.target.value; draw(); };
    await setInd(st.ind);
  };
})(window.A);
