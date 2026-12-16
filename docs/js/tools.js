/* Tools: "Where would I rank?", the demographic dividend tracker and country lookalikes.
   Rank uses UN WPP 2024 single-year ages for 2023; the dividend tracker applies the UN's
   demographic-window definition to UN data; lookalikes is a similarity search (model result). */
(function (A) {
  const d3 = window.d3;
  const MODEL = 'var(--c7)';
  const BASE = 2023;
  let divTimer = null;
  A.stopTools = () => { if (divTimer) { clearInterval(divTimer); divTimer = null; const b = document.getElementById('d-play'); if (b) b.textContent = '▶ Play'; } };
  const TABS = [['rank', 'Where would I rank?'], ['dividend', 'Demographic dividend'], ['lookalikes', 'Country lookalikes']];
  let rootEl = null;
  const modChip = extra => `<span class="tier mod">Model result${extra ? ' · ' + A.esc(extra) : ''}</span>`;
  /* state for a tool: the URL's settings, or the ones last used on this device's visit */
  const params = t => Object.keys(A.qs).some(k => k !== 'embed') ? A.qs : Object.fromEntries(new URLSearchParams(A.lastQS['tools-' + t] || A.lastQS.tools || ''));
  const intIn = (v, lo, hi, def) => { const n = parseInt(v, 10); return isFinite(n) && n >= lo && n <= hi ? n : def; };
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd', 'th', 'th', 'th', 'th', 'th', 'th'][n % 10]);

  A.renderTools = async function (root, arg) {
    rootEl = root;
    root.innerHTML = `<div class="hero band"><div class="wrap">
      <nav class="tabs" aria-label="Tools" style="margin:0 0 18px">${TABS.map(t => `<a href="#tools-${t[0]}" data-t="${t[0]}">${t[1]}</a>`).join('')}</nav>
      <h1 id="tl-h"></h1><p class="lede muted" id="tl-lede"></p><div id="tl-form" style="margin-top:14px"></div><div id="tl-top"></div></div></div>
      <div id="tl-body"></div>`;
    await select(arg);
  };
  A.toolsSelect = a => select(a);
  async function select(arg) {
    const t = TABS.some(x => x[0] === arg) ? arg : 'rank';
    A.stopTools(); A.tipHide();
    rootEl.querySelectorAll('.tabs a').forEach(a => a.dataset.t === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = TABS.find(x => x[0] === t)[1] + ' · ' + A.EXPLORER + ' · ' + A.BRAND;
    ['tl-form', 'tl-top', 'tl-body'].forEach(id => { rootEl.querySelector('#' + id).innerHTML = ''; });
    if (t === 'rank') await rankTool(params('rank')); else if (t === 'dividend') await dividendTool(params('dividend')); else await lookTool(params('lookalikes'));
  }
  const $ = id => rootEl.querySelector('#' + id);

  /* small resize-aware chart helper */
  function sized(el, draw) { let w = 0; const ro = new ResizeObserver(() => { const nw = el.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; draw(nw); } }); ro.observe(el); return () => draw(el.clientWidth); }

  /* =========================== WHERE WOULD I RANK? =========================== */
  async function rankTool(q) {
    const st = { b: intIn(q.b, 1924, 2022, 1990), c: A.ents[(q.c || '').toUpperCase()] ? q.c.toUpperCase() : 'WLD', sex: ['f', 'm'].includes(q.sex) ? q.sex : '' };
    $('tl-h').textContent = 'Where would I rank?';
    $('tl-lede').textContent = 'Enter a birth year and a country. The atlas finds how many people are older and younger than you, how big your generation is, and how the place has changed since you were born. Nothing you type leaves your browser.';
    $('tl-form').innerHTML = `<div class="form">
      <label>Born in<input type="number" id="r-b" min="1924" max="2022" step="1" value="${st.b}" inputmode="numeric"></label>
      <label>Living in<select id="r-c">${A.entOptions(st.c, true)}</select></label>
      <label>Compare with<span class="seg" role="group" aria-label="Sex" id="r-sex"><button type="button" data-s="" aria-pressed="${!st.sex}">Everyone</button><button type="button" data-s="f" aria-pressed="${st.sex === 'f'}">Women</button><button type="button" data-s="m" aria-pressed="${st.sex === 'm'}">Men</button></span></label>
      <button type="button" class="btn" id="r-share">Copy link to my result</button>
    </div><p class="tiny muted" style="margin-top:8px">Birth years 1924–2022. Ages are for mid-2023, the latest year of UN estimates.</p>`;
    $('tl-top').innerHTML = '<div class="big3" id="r-big" style="margin-top:18px"></div>';
    $('tl-body').innerHTML = `
      <div class="band"><div class="wrap">
        <h2 id="r-ch-h"></h2>
        <p class="intro" id="r-ch-sub"></p>
        <div id="r-chart"></div>
        <p class="cap">People alive in mid-2023 by single year of age (UN WPP 2024 estimates), drawn by the year they were born. Each single-year age group spans two calendar birth years, so your generation is estimated as half of two adjacent age groups.</p>
      </div></div>
      <div class="band sec"><div class="wrap">
        <h2>Then and now</h2>
        <div class="facts2" id="r-then" style="margin-top:12px"></div>
      </div></div>
      <div class="band sec"><div class="wrap">
        <h2>Looking ahead</h2>
        <div class="facts2" id="r-ahead" style="margin-top:12px"></div>
        <details class="method"><summary>How these numbers are worked out</summary>
          <p>Ranks use the UN's estimate of the population at each single year of age on 1 July 2023. Someone born in a given calendar year is aged either of two adjacent single years in mid-2023, so the atlas splits those two groups in half. "Older than you" counts everyone born before your birth year; the rest are your own generation or younger.</p>
          <p>Remaining life expectancy and the chances of reaching 80 or 90 come from a life table built from the UN's 2023 death rates by age for this place (the same method as the Analysis page's simulator). They describe what would happen if 2023 death rates never changed; because death rates usually keep falling, most people will live somewhat longer. These are the atlas's own calculations (model results), not UN figures.</p>
          <p>Life expectancy and fertility in your birth year come from UN WPP 2024 (from 1950) or Gapminder's historical estimates (before 1950, both sexes only). Births by year start in 1950.</p>
        </details>
      </div></div>`;
    $('r-b').addEventListener('input', A.debounce(e => { const v = intIn(e.target.value, 1924, 2022, null); if (v) { st.b = v; run(); } }, 250));
    $('r-b').addEventListener('change', e => { const v = intIn(e.target.value, 1924, 2022, null); if (!v) e.target.value = st.b; });
    $('r-c').onchange = e => { st.c = e.target.value; run(); };
    rootEl.querySelectorAll('#r-sex button').forEach(b => b.onclick = () => { st.sex = b.dataset.s; rootEl.querySelectorAll('#r-sex button').forEach(x => x.setAttribute('aria-pressed', x === b)); run(); });
    $('r-share').onclick = async () => { try { await navigator.clipboard.writeText(A.shareURL(false)); A.toast('Link copied'); } catch (e) { A.openShare(false); } };

    let chart = null;
    async function run() {
      A.setQS({ b: st.b, c: st.c, sex: st.sex || null });
      let sim, c, simW, cW;
      try { [sim, c, simW, cW] = await Promise.all([A.loadSim(st.c), A.loadCountry(st.c), A.loadSim('WLD'), A.loadCountry('WLD')]); }
      catch (e) { $('r-big').innerHTML = `<p class="muted">No single-year age data for ${A.esc(A.name(st.c))}.</p>`; return; }
      const b = st.b, a = BASE - b, nm = A.name(st.c), here = st.c === 'WLD' ? 'the world' : nm;
      const who = st.sex === 'f' ? 'women' : st.sex === 'm' ? 'men' : 'people';
      const P = s => s.pm.map((v, i) => st.sex === 'f' ? s.pf[i] : st.sex === 'm' ? v : v + s.pf[i]);
      const rank = (s) => {
        const p = P(s), T = d3.sum(p);
        const coh = 0.5 * p[a] + 0.5 * p[a - 1];
        const older = d3.sum(p.slice(a + 1)) + 0.5 * p[a];
        const younger = T - older - coh;
        return { p, T, coh, older, younger, pYoung: younger / T * 100, pOld: older / T * 100 };
      };
      const R = rank(sim), RW = rank(simW);
      // generation size among all birth years 1924..2022
      const cohorts = d3.range(1924, 2023).map(y => { const x = BASE - y; return { y, v: 0.5 * R.p[x] + 0.5 * R.p[x - 1] }; });
      const gRank = cohorts.slice().sort((p, q) => q.v - p.v).findIndex(o => o.y === b) + 1;
      const biggest = cohorts.reduce((p, q) => q.v > p.v ? q : p);
      const births = b >= 1950 ? A.at(c.s.births, b) : null;
      const bs = births ? (st.sex === 'f' ? births * 100 / (100 + (A.at(c.s.srb, b) || 105)) : st.sex === 'm' ? births * (A.at(c.s.srb, b) || 105) / (100 + (A.at(c.s.srb, b) || 105)) : births) : null;
      const pc = v => v > 99.9 ? '>99.9%' : v < 0.1 ? '<0.1%' : (v > 99.5 || v < 0.5 ? v.toFixed(1) : v.toFixed(0)) + '%';
      const f = (k, v, sub) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div><p>${sub}</p></div>`;
      $('r-big').innerHTML =
        f(`Older than`, pc(R.pYoung), `of ${who} in ${A.esc(here)} (2023). ${pc(R.pOld)} were born before you.${st.c !== 'WLD' ? ` Worldwide you are older than ${pc(RW.pYoung)} of ${who}.` : ''} ${A.tierChip('obs', 'UN 2023')}`) +
        f(`Your generation`, A.esc(A.big(R.coh * 1000)), `${who} born in ${b} live in ${A.esc(here)}: the ${ord(gRank)} largest of the 99 birth years 1924–2022 (largest: ${biggest.y}, ${A.esc(A.big(biggest.v * 1000))}).`) +
        (bs ? f(`Born in ${b}`, A.esc(A.big(bs)), `${st.sex ? (st.sex === 'f' ? 'girls' : 'boys') + ' (estimated from total births and the sex ratio at birth)' : 'babies'} were born in ${A.esc(here)} that year. In 2023 there were ${(R.coh * 1000 / bs * 100).toFixed(0)} people of that age for every 100 born; deaths lower this and immigration can raise it. ${A.tierChip(A.tier('cbr', b))}`)
          : f(`Born in ${b}`, '–', `UN birth counts start in 1950. ${b < 1950 ? 'Population and life expectancy for your birth year come from historical estimates below.' : ''}`));

      // ---- chart: alive in 2023 by birth year
      $('r-ch-h').textContent = `Everyone alive in ${here} in 2023, by year of birth`;
      $('r-ch-sub').textContent = `Your birth year is highlighted. Bars to the left were born before you (${pc(R.pOld)} of ${who}); bars to the right after (${pc(R.pYoung)}).`;
      const data = d3.range(0, 101).map(x => ({ x, y: BASE - x, v: R.p[x] * 1000 }));
      const el = $('r-chart'); el.classList.add('chart');
      if (!chart) {
        el.innerHTML = ''; const svg = d3.select(el).append('svg');
        chart = { svg, data: null, redraw: null };
        chart.redraw = sized(el, W => drawBars(W));
        A.exportable(el, { csv: () => [['birth year (approx.)', 'age in mid-2023', who + ' alive in 2023', 'status']].concat(chart.data.map(d => [d.x === 100 ? '1923 or earlier' : d.y, d.x === 100 ? '100+' : d.x, Math.round(d.v), 'Official data (UN WPP 2024)'])) });
      }
      chart.data = data; chart.b = b; chart.redraw();
      function drawBars(W) {
        if (!chart.data || !W) return;
        const H = 300, m = { t: 14, r: 10, b: 30, l: W < 520 ? 44 : 56 }, svg = chart.svg;
        svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
        const D = chart.data.slice().reverse(); // oldest first
        const x = d3.scaleBand().domain(D.map(d => d.x)).range([m.l, W - m.r]).paddingInner(0.08);
        const y = d3.scaleLinear().domain([0, d3.max(D, d => d.v) * 1.08]).nice().range([H - m.b, m.t]);
        svg.append('g').attr('class', 'gridl').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(''));
        svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(A.bigAx).tickSize(0).tickPadding(6)).select('.domain').remove();
        const ticks = D.filter(d => d.x < 100 && (BASE - d.x) % 10 === 0).map(d => d.x);
        svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(ticks).tickFormat(v => String(BASE - v)).tickSizeOuter(0));
        const bb = chart.b, ax = BASE - bb;
        svg.append('g').selectAll('rect').data(D).join('rect').attr('x', d => x(d.x)).attr('width', x.bandwidth()).attr('y', d => y(d.v)).attr('height', d => y(0) - y(d.v))
          .attr('fill', d => d.x === ax || d.x === ax - 1 ? 'var(--accent)' : d.x > ax ? 'var(--c1)' : 'var(--c3)').attr('opacity', d => d.x === ax || d.x === ax - 1 ? 1 : .55)
          .on('pointermove', (ev, d) => A.tipShow(ev, { h: d.x === 100 ? 'Aged 100+' : `Aged ${d.x} in mid-2023`, rows: [{ k: 'Born', v: d.x === 100 ? '1923 or earlier' : `${BASE - d.x - 1}–${BASE - d.x}` }, { k: who[0].toUpperCase() + who.slice(1), v: A.big(d.v) }], f: 'Official data (UN WPP 2024)' }))
          .on('pointerleave', A.tipHide);
        const xm = x(ax) + x.bandwidth();
        svg.append('line').attr('x1', xm).attr('x2', xm).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '3 3');
        svg.append('text').attr('class', 'lab').attr('x', xm + (xm > W * 0.7 ? -6 : 6)).attr('y', m.t + 10).attr('text-anchor', xm > W * 0.7 ? 'end' : 'start').text(`You: born ${bb}`);
        svg.append('text').attr('class', 'zl').attr('x', m.l + 6).attr('y', m.t + 28).text('← born before you');
        svg.append('text').attr('class', 'zl').attr('x', W - m.r - 6).attr('y', m.t + 28).attr('text-anchor', 'end').text('born after you →');
      }

      // ---- then and now
      const s = c.s, sw = cW.s;
      const val = (o, y) => A.at(o, y);
      const tc = (ind, y) => A.tierChip(A.tier(ind, y));
      const pick = (ind) => st.sex && b >= 1950 && s[ind + (st.sex === 'f' ? 'F' : 'M')] ? s[ind + (st.sex === 'f' ? 'F' : 'M')] : s[ind];
      const rows = [];
      const p0 = val(s.pop, b), p1 = val(s.pop, BASE);
      if (p0 && p1) rows.push(f(`Population of ${A.esc(here)}`, `${A.esc(A.big(p0))} → ${A.esc(A.big(p1))}`, `in ${b} and 2023: ${p1 >= p0 ? (p1 / p0).toFixed(1) + ' times as many people' : Math.round((1 - p1 / p0) * 100) + '% fewer people'}. ${tc('pop', b)}`));
      if (st.c !== 'WLD') { const w0 = val(sw.pop, b), w1 = val(sw.pop, BASE); if (w0 && w1) rows.push(f('World population', `${A.esc(A.big(w0))} → ${A.esc(A.big(w1))}`, `${(w1 / w0).toFixed(1)} times as many people as when you were born. ${tc('pop', b)}`)); }
      const lexO = pick('lex'), l0 = val(lexO, b), l1 = val(lexO, BASE);
      if (l0 && l1) rows.push(f(`Life expectancy at birth${st.sex && b >= 1950 ? ' (' + who + ')' : ''}`, `${l0.toFixed(1)} → ${l1.toFixed(1)} years`, `in ${b} and 2023. This is the average lifespan if that year's death rates applied for a whole life.${st.sex && b < 1950 ? ' Before 1950 only both sexes are available.' : ''} ${tc('lex', b)}`));
      const t0 = val(s.tfr, b), t1 = val(s.tfr, BASE);
      if (t0 && t1) rows.push(f('Births per woman', `${t0.toFixed(2)} → ${t1.toFixed(2)}`, `${t1 < 2.1 ? 'Now below the replacement level of about 2.1.' : 'Still above the replacement level of about 2.1.'} ${tc('tfr', b)}`));
      const u0 = val(s.u5mr, b), u1 = A.latest(s.u5mr, BASE, 3);
      if (u0 && u1) rows.push(f('Children dying before age 5', `${u0 >= 10 ? Math.round(u0) : u0.toFixed(1)} → ${u1.v >= 10 ? Math.round(u1.v) : u1.v.toFixed(1)}`, `per 1,000 births, in ${b} and ${u1.y} (Gapminder, based on UN IGME). ${tc('u5mr', b)}`));
      const m0 = val(s.median_age, b), m1 = val(s.median_age, BASE);
      if (m0 && m1) rows.push(f('Median age', `${m0.toFixed(1)} → ${m1.toFixed(1)}`, `Half of ${A.esc(A.poss(here))} people were younger than this in ${b} and in 2023. ${tc('median_age', b)}`));
      $('r-then').innerHTML = rows.join('') || '<p class="muted">No historical data for this place.</p>';

      // ---- looking ahead (model: period life table from 2023 death rates)
      const mx = st.sex === 'f' ? sim.mxF : st.sex === 'm' ? sim.mxM : sim.mxM.map((v, i) => { const w = sim.pm[i] + sim.pf[i]; return w > 0 ? (v * sim.pm[i] + sim.mxF[i] * sim.pf[i]) / w : (v + sim.mxF[i]) / 2; });
      const lt = A.lifeTable(mx, 1, st.sex === 'f');
      const ex = lt.T[a] / lt.lx[a], p80 = a < 80 ? lt.lx[80] / lt.lx[a] * 100 : null, p90 = a < 90 ? lt.lx[90] / lt.lx[a] * 100 : null;
      const a50 = 2050 - b, med50 = val(s.median_age, 2050), o50 = val(s.pct65, 2050), o23 = val(s.pct65, BASE), pop50 = val(s.pop, 2050);
      const ah = [];
      ah.push(f('Years of life ahead, on average', `${ex.toFixed(1)} years`, `at age ${a}, if ${A.esc(A.poss(here))} 2023 death rates${st.sex ? ' for ' + who : ''} never changed: on average to about age ${Math.round(a + ex)}. ${modChip('from UN 2023 death rates')}`));
      if (p90 != null) ah.push(f('Chance of reaching 90', `${p90.toFixed(0)}%`, `${p80 != null ? `and ${p80.toFixed(0)}% of reaching 80, ` : ''}from age ${a} at 2023 death rates. Falling death rates would raise these. ${modChip()}`));
      if (med50) ah.push(f(a50 <= 100 ? `You in 2050: age ${a50}` : 'In 2050', `Median age ${med50.toFixed(1)}`, `${A.esc(here)} is projected to have ${A.esc(A.big(pop50))} people; ${o50.toFixed(0)}% will be 65 or older (${o23.toFixed(0)}% in 2023). ${A.tierChip('proj', 'UN medium')}`));
      $('r-ahead').innerHTML = ah.join('');
    }
    await run();
  }

  /* =========================== DEMOGRAPHIC DIVIDEND =========================== */
  // UN definition (World Population to 2300, 2004): window open while under-15s are below 30% and 65+ below 15% of the population
  const DIV = [
    { k: 'before', name: 'Not yet open', col: 'light-dark(#ddd0bd,#5b4c3b)' },
    { k: 'opening', name: 'Opens within 10 years', col: 'light-dark(#f0a45a,#c97f34)' },
    { k: 'open', name: 'Window open', col: 'light-dark(#2e9e6e,#38b783)' },
    { k: 'closing', name: 'Closes within 10 years', col: 'light-dark(#86b3df,#4f80b6)' },
    { k: 'closed', name: 'Closed (65+ at 15% or more)', col: 'light-dark(#3b587e,#93add0)' }
  ];
  async function dividendTool(q) {
    const [U, O, Pp] = await Promise.all([A.loadMap('pct_u15'), A.loadMap('pct65'), A.loadMap('pop')]);
    const Y0 = 1950, Y1 = 2100;
    const st = { y: intIn(q.y, Y0, Y1, BASE), c: A.ents[(q.c || '').toUpperCase()] && U.v[(q.c || '').toUpperCase()] ? q.c.toUpperCase() : 'IND' };
    const raw = (iso, y) => { const u = A.at({ y0: U.y0, v: U.v[iso] || [] }, y), o = A.at({ y0: O.y0, v: O.v[iso] || [] }, y); if (u == null || o == null) return null; return o >= 15 ? 2 : u < 30 ? 1 : 0; }; // 0 before, 1 open, 2 closed
    // precompute per country
    const ST = {};
    A.isoList.forEach(iso => { if (!U.v[iso] || !O.v[iso]) return; ST[iso] = d3.range(Y0, Y1 + 1).map(y => raw(iso, y)); });
    const sAt = (iso, y) => ST[iso] ? ST[iso][y - Y0] : null;
    const cls = (iso, y) => {
      const s = sAt(iso, y); if (s == null) return null;
      if (s === 2) return 4;
      const ahead = d3.range(y + 1, Math.min(Y1, y + 10) + 1).map(z => sAt(iso, z));
      if (s === 0) return ahead.includes(1) || ahead.includes(2) ? 1 : 0;
      return ahead.includes(2) ? 3 : 2;
    };
    /* open periods (runs of years in the window). A run ends when 65+ reaches 15% ('old') or, rarely,
       when the share of children rises above 30% again ('young', e.g. after a baby boom). The window shown is the
       one open in the reference year, else the next one, else the last one. */
    const runsOf = iso => {
      const a = ST[iso] || [], out = []; let s0 = null;
      for (let i = 0; i <= a.length; i++) {
        const s = a[i];
        if (s === 1 && s0 == null) s0 = i;
        if (s !== 1 && s0 != null) { out.push({ a: Y0 + s0, before: s0 === 0, b: i < a.length ? Y0 + i : null, why: i < a.length ? (s === 2 ? 'old' : 'young') : null }); s0 = null; }
      }
      return out;
    };
    const windowOf = (iso, ref) => {
      if (!ST[iso]) return null;
      ref = ref || BASE;
      const R = runsOf(iso);
      if (!R.length) { const i2 = ST[iso].findIndex(s => s === 2); return { open: null, close: i2 >= 0 ? Y0 + i2 : null, why: null, others: [] }; }
      const m = R.find(r => r.a <= ref && (r.b == null || r.b > ref)) || R.find(r => r.a > ref) || R[R.length - 1];
      return { open: m.before ? null : m.a, openBefore: m.before, close: m.b, why: m.why, others: R.filter(r => r !== m) };
    };
    $('tl-h').textContent = 'The demographic dividend';
    $('tl-lede').innerHTML = `When birth rates fall, a country briefly has many people of working age and relatively few children and older people to support. The UN calls this the <b>demographic window</b>: open while children under 15 are less than 30% of the population and people 65+ less than 15%. It can boost growth if there are jobs and schooling for the large working generation; it does not guarantee it.`;
    $('tl-form').innerHTML = `<div class="row"><button class="btn" id="d-play" type="button">▶ Play</button><span class="yr" id="d-yr" style="font:800 clamp(28px,3.4vw,44px)/1 Archivo,sans-serif"></span><span id="d-sl" style="flex:1;display:flex;min-width:200px"></span><span id="d-tier"></span></div>`;
    $('tl-top').innerHTML = `<div class="explore-top" style="margin-top:12px">
        <div><div id="d-map"></div><div class="dlg-legend" style="color:var(--onDeepMuted)">${DIV.map(d => `<span><i style="background:${d.col}"></i>${A.esc(d.name)}</span>`).join('')}<span><i style="background:var(--nodata)"></i>No data</span></div>
        <p class="tiny muted">Status from UN WPP 2024 age structures (estimates to 2023, medium projection after). "Within 10 years" looks ahead in the UN data, so from 2014 on it relies on projections. Click a country for its timeline.</p></div>
        <aside class="side card" style="color:var(--ink)"><h3 style="margin:0">Changing status soon</h3><p class="tiny muted" id="d-side-sub" style="margin:6px 0 8px"></p><div id="d-side"></div></aside>
      </div>`;
    $('tl-body').innerHTML = `
      <div class="band"><div class="wrap">
        <div class="row"><h2 style="margin:0" id="d-c-h"></h2><span class="spacer"></span><label class="sr" for="d-c">Country</label><select id="d-c">${A.entOptions(st.c, false)}</select></div>
        <p class="intro" id="d-c-sub" style="margin-top:8px"></p>
        <div id="d-chart"></div>
        <div class="keyrow"><span><i style="border-top-color:var(--c1)"></i>Under 15, % of population</span><span><i style="border-top-color:var(--c2)"></i>65 and over, %</span><span><i class="box" style="background:${DIV[2].col};opacity:.5"></i>Window open</span><span><i style="border-top-style:dashed"></i>Projection</span></div>
        <p class="cap">UN WPP 2024. Dashed reference lines: the 30% and 15% thresholds of the UN definition.</p>
      </div></div>
      <div class="band sec"><div class="wrap">
        <h2>Who lives where the window is open</h2>
        <p class="intro">Share of the world's population living in countries before, inside and after their demographic window, 1950–2100.</p>
        <div id="d-share"></div>
        <p class="cap">Countries weighted by population (UN WPP 2024; projection after 2023).</p>
      </div></div>
      <div class="band sec"><div class="wrap">
        <h2>Every country's window</h2>
        <p class="intro">The first year the window opens and the year the 65+ share reaches 15%. "Before 1950" means the window was already open when UN data start.</p>
        <div class="filters" id="d-reg"></div>
        <div class="tablewrap"><table id="d-table"></table></div>
        <details class="method"><summary>About this definition</summary><p>The thresholds come from the UN Population Division's report <i>World Population to 2300</i> (2004), which defined the window as the period when the proportion of children and youth under 15 falls below 30% and the proportion of people 65 and older is still below 15%. Other studies use the ratio of working-age people to dependants instead; the timing then shifts by a few years. The economic dividend depends on jobs, schooling, health and women's employment (see Bloom, Canning and Sevilla, <i>The Demographic Dividend</i>, RAND 2003). The status of each country and year is the atlas's own classification of UN data.</p></details>
      </div></div>`;
    const map = A.worldMap($('d-map'), {
      label: 'World map of demographic window status',
      colorOf: iso => { const k = cls(iso, st.y); return k == null ? null : DIV[k].col; },
      sel: [st.c],
      tip: (iso, ev, f) => {
        const k = cls(iso, st.y), nm = A.ents[iso] ? A.name(iso) : f.properties.n;
        if (k == null) return A.tipShow(ev, { h: nm, rows: [{ k: 'No data', v: '' }] });
        const w = windowOf(iso, st.y), u = A.at({ y0: U.y0, v: U.v[iso] }, st.y), o = A.at({ y0: O.y0, v: O.v[iso] }, st.y);
        A.tipShow(ev, { h: nm, rows: [{ k: 'Status', v: DIV[k].name }, { k: 'Under 15', v: u.toFixed(1) + '%' }, { k: '65 and over', v: o.toFixed(1) + '%' }, { k: 'Window', v: winText(w) }], f: `${st.y} · ${st.y > BASE ? 'Projection' : 'Official data'} · click for timeline` });
      },
      click: iso => { if (ST[iso]) { st.c = iso; $('d-c').value = iso; country(); syncQS(); $('d-c-h').scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'start' }); } },
      title: () => `Demographic window status, ${st.y}`,
      source: () => 'UN definition: window open while under-15s < 30% and 65+ < 15% of population. Data: UN WPP 2024.',
      csv: () => [['iso3', 'country', 'year', 'status', 'under 15 %', '65+ %', 'window opens', 'window closes']].concat(Object.keys(ST).map(iso => { const k = cls(iso, st.y), w = windowOf(iso); return [iso, A.name(iso), st.y, k == null ? '' : DIV[k].name, A.at({ y0: U.y0, v: U.v[iso] }, st.y), A.at({ y0: O.y0, v: O.v[iso] }, st.y), w.openBefore ? 'before 1950' : w.open || '', w.close || '']; }))
    });
    function winText(w) {
      if (!w) return '–';
      if (w.open == null && !w.openBefore) return w.close ? `skipped (65+ reached 15% in ${w.close})` : 'does not open by 2100';
      return `${w.openBefore ? 'before 1950' : w.open}–${w.close || 'after 2100'}`;
    }
    const otherText = w => w && w.others.length ? 'Also open ' + w.others.map(r => `${r.before ? 'from before 1950 to ' + (r.b || 'after 2100') : r.a + '–' + (r.b || 'after 2100')}${r.why === 'young' ? ' (ended when the share of children rose above 30% again)' : ''}`).join('; ') + '.' : '';
    $('d-sl').innerHTML = A.slider('d-range', Y0, Y1, st.y, 'pct65');
    $('d-range').addEventListener('input', e => { A.stopTools(); setY(+e.target.value); });
    const syncQS = () => A.setQS({ y: st.y, c: st.c });
    function setY(y, fromPlay) {
      st.y = y; $('d-yr').textContent = y; $('d-range').value = y; $('d-tier').innerHTML = A.tierChip(y > BASE ? 'proj' : 'obs');
      map.recolor(); side(); if (chart) chart.update({ refLines: refs(), shade: shades(), events: [{ x0: st.y, x1: st.y, t: String(st.y) }] });
      if (!fromPlay) syncQS();
    }
    function side() {
      const y = st.y, rows = Object.keys(ST).map(iso => ({ iso, k: cls(iso, y), p: A.at({ y0: Pp.y0, v: Pp.v[iso] || [] }, y) || 0 }));
      const list = (k) => rows.filter(r => r.k === k).sort((a, b) => b.p - a.p);
      const op = list(1), cl = list(3);
      const count = k => rows.filter(r => r.k === k).length;
      $('d-side-sub').textContent = `${y} · ${count(2) + count(3)} countries inside the window, ${count(0) + count(1)} before it, ${count(4)} past it`;
      const li = (r) => { const w = windowOf(r.iso, y + (r.k === 1 ? 1 : 0)); return `<li data-iso="${r.iso}"><span class="rk"></span><span>${A.esc(A.name(r.iso))}</span><span class="v">${r.k === 1 ? 'opens ' + (w.open || '') : 'closes ' + (w.close || '')}</span></li>`; };
      $('d-side').innerHTML = `<h4 style="margin:4px 0">Entering the window (${op.length})</h4><ol class="toplist">${op.slice(0, 8).map(li).join('') || '<li class="muted small">None</li>'}</ol>${op.length > 8 ? `<p class="tiny muted">+ ${op.length - 8} more, largest first</p>` : ''}
        <h4 style="margin:14px 0 4px">Leaving the window (${cl.length})</h4><ol class="toplist">${cl.slice(0, 8).map(li).join('') || '<li class="muted small">None</li>'}</ol>${cl.length > 8 ? `<p class="tiny muted">+ ${cl.length - 8} more, largest first</p>` : ''}`;
      $('d-side').querySelectorAll('li[data-iso]').forEach(l => l.onclick = () => { st.c = l.dataset.iso; $('d-c').value = st.c; country(); syncQS(); });
    }
    let chart = null;
    const refs = () => [{ v: 30, label: 'Under 15: 30%', color: 'var(--c1)' }, { v: 15, label: '65+: 15%', color: 'var(--c2)' }];
    function shades() {
      const a = ST[st.c] || [], out = []; let s0 = null;
      a.forEach((s, i) => { if (s === 1 && s0 == null) s0 = Y0 + i; if (s !== 1 && s0 != null) { out.push({ x0: s0 - 0.5, x1: Y0 + i - 0.5, color: DIV[2].col, opacity: .28, label: 'Window open' }); s0 = null; } });
      if (s0 != null) out.push({ x0: s0 - 0.5, x1: Y1, color: DIV[2].col, opacity: .28, label: 'Window open' });
      return out;
    }
    async function country() {
      const c = await A.loadCountry(st.c), w = windowOf(st.c), nm = A.name(st.c);
      $('d-c-h').textContent = `${nm}: ${winText(w).startsWith('does') || winText(w).startsWith('skipped') ? 'window ' + winText(w) : 'window open ' + winText(w)}`;
      let t;
      if (w.openBefore) t = `${nm} already had fewer than 30% children in 1950.`;
      else if (w.open) t = `The share of children under 15 fell below 30% in ${w.open}${w.open > BASE ? ' (UN projection)' : ''}.`;
      else t = `On UN projections, the share of children under 15 stays at 30% or more through 2100.`;
      if (w.close && w.why === 'young') t += ` In ${w.close} the share of children rose above 30% again, ending this period.`;
      else if (w.close) t += ` People 65 and over reach 15% of the population in ${w.close}${w.close > BASE ? ' (projection)' : ''}, closing the window${w.open || w.openBefore ? ` after ${w.close - (w.open || 1950)}${w.openBefore ? '+' : ''} years` : ''}.`;
      else if (w.open || w.openBefore) t += ' The 65+ share stays below 15% through 2100 on UN projections.';
      if (otherText(w)) t += ' ' + otherText(w);
      $('d-c-sub').innerHTML = A.esc(t) + ` <a href="#country-${st.c.toLowerCase()}">Full profile</a>`;
      const series = [
        { name: 'Under 15', color: 'var(--c1)', pts: A.pts(c.s.pct_u15, Y0, Y1), tierInd: 'pct_u15' },
        { name: '65 and over', color: 'var(--c2)', pts: A.pts(c.s.pct65, Y0, Y1), tierInd: 'pct65' }];
      const o = { series, height: 300, endLabels: true, fmt: v => v.toFixed(0) + '%', refLines: refs(), shade: shades(), zones: false, x: [Y0, Y1], events: [{ x0: st.y, x1: st.y, t: String(st.y) }] };
      if (!chart) chart = A.lineChart($('d-chart'), o); else chart.update(o);
    }
    $('d-c').onchange = e => { st.c = e.target.value; country(); syncQS(); map.set({ sel: [st.c] }); };
    // world share by status
    A.shareArea($('d-share'), {
      years: d3.range(Y0, Y1 + 1), keys: [0, 1, 2], name: k => ['Before the window', 'Window open', 'After the window'][k], colors: [DIV[0].col, DIV[2].col, DIV[4].col], height: 300,
      val: (k, y) => d3.sum(Object.keys(ST), iso => sAt(iso, y) === k ? (A.at({ y0: Pp.y0, v: Pp.v[iso] || [] }, y) || 0) : 0)
    });
    // table
    let reg = '';
    const REG = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'];
    $('d-reg').innerHTML = ['All'].concat(REG).map(r => `<button type="button" data-r="${r === 'All' ? '' : A.esc(r)}" aria-pressed="${r === 'All'}">${A.esc(r)}</button>`).join('');
    rootEl.querySelectorAll('#d-reg button').forEach(b => b.onclick = () => { reg = b.dataset.r; rootEl.querySelectorAll('#d-reg button').forEach(x => x.setAttribute('aria-pressed', x === b)); table(); });
    function table() {
      const rows = Object.keys(ST).filter(iso => !reg || A.ents[iso].reg === reg).map(iso => ({ iso, w: windowOf(iso), k: cls(iso, BASE) }))
        .sort((a, b) => ((a.w.openBefore ? 1900 : a.w.open || 9999) - (b.w.openBefore ? 1900 : b.w.open || 9999)) || A.name(a.iso).localeCompare(A.name(b.iso)));
      $('d-table').innerHTML = `<thead><tr><th>Country</th><th class="hide-sm">Region</th><th class="n">Window opens</th><th class="n">Closes</th><th class="n">Years open</th><th>Status in 2023</th></tr></thead><tbody>` +
        rows.map(r => { const o = r.w.openBefore ? 1950 : r.w.open; const len = o && r.w.close ? r.w.close - o : o ? Y1 - o : null; return `<tr class="click" data-iso="${r.iso}"><td>${A.esc(A.name(r.iso))}</td><td class="small muted hide-sm">${A.esc(A.ents[r.iso].reg)}</td><td class="n">${r.w.openBefore ? 'before 1950' : r.w.open ? r.w.open + (r.w.open > BASE ? '*' : '') : '–'}</td><td class="n">${r.w.close ? r.w.close + (r.w.close > BASE ? '*' : '') + (r.w.why === 'young' ? '†' : '') : (o ? 'after 2100' : '–')}${r.w.others.length ? `<br><small class="muted">also ${r.w.others.map(x => `${x.before ? '≤1950' : x.a}–${x.b || '2100+'}`).join(', ')}</small>` : ''}</td><td class="n">${len != null ? len + (r.w.openBefore || !r.w.close ? '+' : '') : '–'}</td><td><span class="dlg-legend" style="margin:0"><span><i style="background:${r.k == null ? 'var(--nodata)' : DIV[r.k].col}"></i>${r.k == null ? '–' : A.esc(DIV[r.k].name)}</span></span></td></tr>`; }).join('') + '</tbody>';
      $('d-table').querySelectorAll('tr[data-iso]').forEach(tr => tr.onclick = () => { st.c = tr.dataset.iso; $('d-c').value = st.c; country(); syncQS(); map.set({ sel: [st.c] }); $('d-c-h').scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'start' }); });
    }
    $('d-play').onclick = () => {
      if (divTimer) return A.stopTools();
      if (st.y >= Y1) st.y = Y0 - 1;
      $('d-play').textContent = '❚❚ Pause';
      divTimer = setInterval(() => { if (st.y >= Y1) { A.stopTools(); syncQS(); return; } setY(st.y + 1, true); }, A.reduced ? 400 : 120);
    };
    await country(); setY(st.y); table();
    const cap = document.createElement('p'); cap.className = 'tiny muted'; cap.textContent = '* projection (UN medium scenario). † ended because the share of children rose above 30% again rather than through ageing. "Also" lists other periods when the window was open.'; $('d-table').parentElement.after(cap);
  }

  /* =========================== COUNTRY LOOKALIKES =========================== */
  const LK = [
    { id: 'median_age', label: 'Median age', f: v => v.toFixed(1) },
    { id: 'pct_u15', label: 'Under 15 (%)', f: v => v.toFixed(1) + '%' },
    { id: 'pct65', label: '65 and over (%)', f: v => v.toFixed(1) + '%' },
    { id: 'tfr', label: 'Births per woman', f: v => v.toFixed(2) },
    { id: 'lex', label: 'Life expectancy', f: v => v.toFixed(1) },
    { id: 'u5mr', label: 'Child mortality (log)', f: v => (v >= 10 ? Math.round(v) : v.toFixed(1)) + ' per 1,000', log: true }
  ];
  const PRE = [['JPN', 1970, BASE, 'Japan in 1970'], ['KOR', 1990, BASE, 'South Korea in 1990'], ['USA', 1950, BASE, 'USA in 1950'], ['ITA', BASE, 2060, 'Italy today, in 2060'], ['NGA', BASE, 1950, 'Nigeria today, in 1950'], ['CHN', 1980, BASE, 'China in 1980']];
  async function lookTool(q) {
    const maps = await Promise.all(LK.map(k => A.loadMap(k.id)).concat([A.loadMap('pop')]));
    const Pp = maps.pop();
    const Y0 = 1950, Y1 = 2100, NYR = Y1 - Y0 + 1;
    const qi = (q.ind || '').split(',').filter(i => LK.some(k => k.id === i));
    const st = { c: A.ents[(q.c || '').toUpperCase()] && !A.isAgg((q.c || '').toUpperCase()) ? q.c.toUpperCase() : 'JPN', y: intIn(q.y, Y0, Y1, 1970), t: intIn(q.t, Y0, Y1, BASE), ind: qi.length >= 2 ? qi : LK.map(k => k.id), small: q.small !== '1', pick: null };
    // z-scored values per indicator, country and year (pooled mean and SD over all countries, 1950–2100)
    const Z = {}, RAW = {};
    LK.forEach((k, j) => {
      const md = maps[j], vals = []; RAW[k.id] = {};
      A.isoList.forEach(iso => { const a = md.v[iso]; if (!a) return; const r = new Float64Array(NYR).fill(NaN); for (let y = Y0; y <= Y1; y++) { const v = a[y - md.y0]; if (v != null && (!k.log || v > 0)) { r[y - Y0] = k.log ? Math.log(v) : v; vals.push(r[y - Y0]); } } RAW[k.id][iso] = r; });
      const mu = d3.mean(vals), sd = d3.deviation(vals) || 1;
      Z[k.id] = {}; Object.entries(RAW[k.id]).forEach(([iso, r]) => { Z[k.id][iso] = r.map(v => (v - mu) / sd); });
    });
    const zAt = (id, iso, y) => { const r = Z[id][iso]; return r ? r[y - Y0] : NaN; };
    const rawAt = (id, iso, y) => { const r = RAW[id][iso]; if (!r) return null; const v = r[y - Y0]; return isNaN(v) ? null : (LK.find(k => k.id === id).log ? Math.exp(v) : v); };
    const popAt = (iso, y) => A.at({ y0: Pp.y0, v: Pp.v[iso] || [] }, y) || 0;
    function dist(iso, y, qv) {
      let s = 0, n = 0;
      st.ind.forEach((id, j) => { const a = qv[j], b = zAt(id, iso, y); if (!isNaN(a) && !isNaN(b)) { s += (a - b) * (a - b); n++; } });
      return n >= Math.min(2, st.ind.length) && n >= st.ind.length - 1 ? Math.sqrt(s / n) : Infinity;
    }
    $('tl-h').textContent = 'Country lookalikes';
    $('tl-lede').textContent = 'Which country today looks like Japan in 1970? Pick a country and a year, and the atlas finds the places whose age structure, fertility and mortality are closest in another year, from 1950 to the UN projections for 2100.';
    $('tl-form').innerHTML = `<div class="form">
        <label>Country<select id="l-c">${A.entOptions(st.c, false)}</select></label>
        <label>in<input type="number" id="l-y" min="${Y0}" max="${Y1}" value="${st.y}"></label>
        <label>Find lookalikes in<input type="number" id="l-t" min="${Y0}" max="${Y1}" value="${st.t}"></label>
        <label class="mapopts" style="flex-direction:row;align-items:center;gap:8px;height:44px"><input type="checkbox" id="l-small"${st.small ? ' checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)"> Skip places under 1 million people</label>
      </div>
      <div class="row" style="margin-top:10px"><span class="small muted">Try:</span>${PRE.map((p, i) => `<button class="btn" type="button" data-pre="${i}">${A.esc(p[3])}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px" id="l-ind"><span class="small muted">Match on:</span>${LK.map(k => `<label class="chip" style="padding:4px 12px;cursor:pointer"><input type="checkbox" value="${k.id}"${st.ind.includes(k.id) ? ' checked' : ''} style="accent-color:var(--accent)"> ${A.esc(k.label.replace(' (log)', ''))}</label>`).join('')}</div>`;
    $('tl-body').innerHTML = `
      <div class="band"><div class="wrap">
        <div class="row"><h2 style="margin:0" id="l-h"></h2><span class="spacer"></span>${modChip('similarity search on UN data')}</div>
        <div class="grid g2" style="margin-top:14px;align-items:start">
          <div><h3 id="l-h1"></h3><ol class="matchlist" id="l-list"></ol><p class="tiny muted" style="margin-top:6px">Distance: average gap across the chosen measures, in standard deviations of their spread across all countries and years. Under 0.2 is very close.</p></div>
          <div><h3 id="l-h2"></h3><ol class="matchlist" id="l-any"></ol><p class="tiny muted" style="margin-top:6px">The year in which each country came (or is projected to come) closest.</p></div>
        </div>
      </div></div>
      <div class="band sec"><div class="wrap">
        <h2 id="l-cmp-h"></h2>
        <div class="pyr-wrap" style="margin-top:10px">
          <div><div id="l-pyr"></div><div class="keyrow" id="l-pyr-key"></div><p class="cap">Each outline shows age groups as a share of that population (UN WPP 2024; dashed where the year is a projection).</p></div>
          <div><table class="mini-table" id="l-tab"></table><p class="cap" id="l-tab-cap"></p></div>
        </div>
        <details class="method"><summary>How the matching works</summary><p>Each measure is standardised over all countries and all years 1950–2100 (child mortality on a log scale), so a gap of 1 means one standard deviation. The distance is the root mean square of the gaps across the measures you pick. A small distance means two populations have similar age structures and vital rates, not that their economies, cultures or histories are alike. Values after 2023 are UN projections (child mortality after 2021: Gapminder projections), so matches in future years inherit their uncertainty. This is the atlas's own calculation (model result).</p></details>
      </div></div>`;
    const qv = () => st.ind.map(id => zAt(id, st.c, st.y));
    let res = null;
    function compute() {
      const v = qv();
      const cands = A.isoList.filter(iso => iso !== st.c && Z.median_age[iso]);
      const inT = cands.map(iso => ({ iso, y: st.t, d: dist(iso, st.t, v) })).filter(r => isFinite(r.d) && (!st.small || popAt(r.iso, st.t) >= 1e6)).sort((a, b) => a.d - b.d).slice(0, 10);
      const any = cands.map(iso => { let best = { iso, y: null, d: Infinity }; for (let y = Y0; y <= Y1; y++) { const d = dist(iso, y, v); if (d < best.d && (!st.small || popAt(iso, y) >= 1e6)) best = { iso, y, d }; } return best; }).filter(r => isFinite(r.d)).sort((a, b) => a.d - b.d).slice(0, 10);
      res = { inT, any };
    }
    const close = d => d < 0.2 ? 'very close' : d < 0.4 ? 'close' : d < 0.7 ? 'similar' : 'loose';
    function lists() {
      const nm = A.name(st.c);
      $('l-h').textContent = `${nm} in ${st.y} looks most like…`;
      $('l-h1').textContent = `…these places in ${st.t}`;
      $('l-h2').textContent = '…these places in any year, 1950–2100';
      const mx = d3.max(res.inT.concat(res.any), r => r.d) || 1;
      const li = (r, i, which) => `<li data-iso="${r.iso}" data-y="${r.y}" data-w="${which}" aria-selected="${!!(st.pick && st.pick.iso === r.iso && st.pick.y === r.y)}" title="${A.esc(close(r.d))}"><span class="rk">${i + 1}</span><span>${A.esc(A.name(r.iso))}${which === 'any' ? ` <b>${r.y}</b>` : ''}</span><span class="t" style="width:${Math.max(6, (1 - r.d / (mx * 1.15)) * 100).toFixed(0)}%"></span><span class="d">${r.d.toFixed(2)}</span></li>`;
      $('l-list').innerHTML = res.inT.map((r, i) => li(r, i, 't')).join('') || '<li class="muted small">No match with data for these measures.</li>';
      $('l-any').innerHTML = res.any.map((r, i) => li(r, i, 'any')).join('') || '<li class="muted small">No match.</li>';
      rootEl.querySelectorAll('.matchlist li[data-iso]').forEach(l => l.onclick = () => { st.pick = { iso: l.dataset.iso, y: +l.dataset.y }; lists(); detail(); });
    }
    let ov = null;
    async function detail() {
      const p = st.pick; if (!p) { $('l-cmp-h').textContent = ''; return; }
      const [cq, cm] = await Promise.all([A.loadCountry(st.c), A.loadCountry(p.iso)]);
      const a = `${A.name(st.c)} ${st.y}`, b = `${A.name(p.iso)} ${p.y}`;
      $('l-cmp-h').textContent = `${a} and ${b}`;
      const items = [{ name: A.name(st.c), pyr: cq.pyr, year: st.y, color: 'var(--c1)' }, { name: A.name(p.iso), pyr: cm.pyr, year: p.y, color: 'var(--c2)' }].filter(i => i.pyr);
      const o = { items, year: st.y, height: 400, showYears: true, foot: 'UN WPP 2024 · shapes compared as % of each population' };
      if (!ov) ov = A.pyramidOverlay($('l-pyr'), o); else ov.update(o);
      $('l-pyr-key').innerHTML = items.map(i => `<span><i style="border-top-color:${i.color};border-top-width:3px${i.year > BASE ? ';border-top-style:dashed' : ''}"></i>${A.esc(i.name)} ${i.year}${i.year > BASE ? ' (projection)' : ''}</span>`).join('');
      const tc = y => A.tierChip(y > BASE ? 'proj' : 'obs');
      $('l-tab').innerHTML = `<thead><tr><th></th><th class="n">${A.esc(a)}</th><th class="n">${A.esc(b)}</th></tr></thead><tbody>` +
        LK.map(k => { const x = rawAt(k.id, st.c, st.y), y = rawAt(k.id, p.iso, p.y); return `<tr${st.ind.includes(k.id) ? '' : ' class="muted"'}><td>${A.esc(k.label.replace(' (log)', ''))}${st.ind.includes(k.id) ? '' : ' <small>(not used)</small>'}</td><td class="n">${x == null ? '–' : A.esc(k.f(x))}</td><td class="n">${y == null ? '–' : A.esc(k.f(y))}</td></tr>`; }).join('') +
        `<tr><td>Population</td><td class="n">${A.esc(A.big(popAt(st.c, st.y)))}</td><td class="n">${A.esc(A.big(popAt(p.iso, p.y)))}</td></tr></tbody>`;
      $('l-tab-cap').innerHTML = `${tc(st.y)} ${tc(p.y)} Values: UN WPP 2024 (child mortality: Gapminder/UN IGME). Distance ${dist(p.iso, p.y, qv()).toFixed(2)} (${close(dist(p.iso, p.y, qv()))}).`;
    }
    function run(keepPick) {
      A.setQS({ c: st.c, y: st.y, t: st.t, ind: st.ind.length === LK.length ? null : st.ind.join(','), small: st.small ? null : 1 });
      compute();
      if (!keepPick || !st.pick) st.pick = res.inT[0] ? { iso: res.inT[0].iso, y: res.inT[0].y } : res.any[0] ? { iso: res.any[0].iso, y: res.any[0].y } : null;
      lists(); detail();
    }
    $('l-c').onchange = e => { st.c = e.target.value; run(); };
    const num = (id, key) => { const el = $(id); el.addEventListener('change', () => { const v = intIn(el.value, Y0, Y1, null); if (v == null) { el.value = st[key]; return; } st[key] = v; run(); }); };
    num('l-y', 'y'); num('l-t', 't');
    $('l-small').onchange = e => { st.small = e.target.checked; run(); };
    rootEl.querySelectorAll('#l-ind input').forEach(cb => cb.onchange = () => {
      const on = Array.from(rootEl.querySelectorAll('#l-ind input')).filter(x => x.checked).map(x => x.value);
      if (on.length < 2) { cb.checked = true; A.toast('Pick at least two measures'); return; }
      st.ind = on; run();
    });
    rootEl.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const p = PRE[+b.dataset.pre]; st.c = p[0]; st.y = p[1]; st.t = p[2]; $('l-c').value = st.c; $('l-y').value = st.y; $('l-t').value = st.t; run(); });
    run();
  }
})(window.A);
