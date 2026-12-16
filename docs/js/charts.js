/* Reusable D3 charts: tier-aware line chart, population pyramid, scatter, share area, HTML bars */
(function (A) {
  const d3 = window.d3;
  const CAT = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)', 'var(--c7)', 'var(--c8)'];
  A.CAT = CAT;
  const DASH = { hist: 'dotted', obs: 'solid', proj: 'dashed' };

  function observe(el, draw) {
    let w = 0;
    const ro = new ResizeObserver(() => { const nw = el.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; draw(nw); } });
    ro.observe(el);
    return ro;
  }

  function splitByTier(pts, tierFn) {
    const segs = []; let cur = null;
    pts.forEach((p, i) => {
      const t = tierFn(p[0]);
      if (!cur || cur.t !== t) { if (cur) cur.pts.push(p); cur = { t, pts: cur ? [cur.pts[cur.pts.length - 1]] : [] }; if (segs.length && cur.pts[0] == null) cur.pts = []; segs.push(cur); }
      cur.pts.push(p);
    });
    segs.forEach(s => { s.pts = s.pts.filter(Boolean); });
    return segs;
  }

  /* ---------------- line chart ---------------- */
  A.lineChart = function (el, opts) {
    el.classList.add('chart');
    el.textContent = '';
    const svg = d3.select(el).append('svg');
    let O = opts;
    function draw(W) {
      const H = O.height || 300;
      const narrow = W < 520;
      const m = { t: O.events ? 26 : 16, r: O.endLabels ? (narrow ? 64 : 104) : 14, b: 28, l: O.ml || (narrow ? 44 : 56) };
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
      svg.selectAll('*').remove();
      const series = O.series.filter(s => s.pts && s.pts.length);
      const allX = series.flatMap(s => s.pts.map(p => p[0]));
      const x0 = O.x ? O.x[0] : d3.min(allX), x1 = O.x ? O.x[1] : d3.max(allX);
      let x;
      if (O.xBreaks) { x = d3.scaleLinear().domain(O.xBreaks.d).range(O.xBreaks.r.map(f => m.l + f * (W - m.l - m.r))).clamp(true); }
      else x = d3.scaleLinear().domain([x0, x1]).range([m.l, W - m.r]);
      const ys = series.flatMap(s => s.pts.filter(p => p[0] >= x0 && p[0] <= x1).map(p => p[1]));
      (O.bands || []).forEach(b => { b.hi.forEach(p => { if (p[0] >= x0 && p[0] <= x1) ys.push(p[1]); }); b.lo.forEach(p => { if (p[0] >= x0 && p[0] <= x1) ys.push(p[1]); }); });
      (O.variants || []).forEach(v => v.pts.forEach(p => { if (p[0] >= x0 && p[0] <= x1 && p[1] != null) ys.push(p[1]); }));
      let ylo = d3.min(ys), yhi = d3.max(ys);
      if (O.y) { ylo = O.y[0]; yhi = O.y[1]; }
      let y;
      if (O.log) { const lo = Math.max(ylo, O.logMin || 1e-6); y = d3.scaleLog().domain([Math.pow(10, Math.floor(Math.log10(lo))), yhi * 1.25]).range([H - m.b, m.t]); }
      else {
        if (O.yMin0 !== false && ylo > 0) ylo = 0;
        if (O.refLine != null) { ylo = Math.min(ylo, O.refLine); yhi = Math.max(yhi, O.refLine); }
        (O.refLines || []).forEach(r => { ylo = Math.min(ylo, r.v); yhi = Math.max(yhi, r.v); });
        y = d3.scaleLinear().domain([ylo, yhi === ylo ? ylo + 1 : yhi]).nice().range([H - m.b, m.t]);
      }
      const fmt = O.fmt || (v => d3.format('~s')(v));
      // zones
      const tierInd = O.tierInd || (series[0] && series[0].tierInd);
      if (tierInd && O.zones !== false) {
        const t0 = (A.ind[tierInd] || {}).tier || { h: 1949, o: A.LAST_OBS };
        const t = O.tierO != null ? Object.assign({}, t0, { o: O.tierO }) : t0; // a chart of one country can start the projection zone at its own last reported year
        if (t.h && t.h > x0) {
          const xa = x(x0), xb = x(Math.min(t.h + 0.5, x1));
          svg.append('rect').attr('class', 'zone-hist').attr('x', xa).attr('y', m.t).attr('width', Math.max(0, xb - xa)).attr('height', H - m.t - m.b);
          if (xb - xa > 90) svg.append('text').attr('class', 'zl').attr('x', xa + 6).attr('y', m.t + 14).text('Historical estimate');
        }
        if (t.o < x1) {
          const xa = x(Math.max(t.o + 0.5, x0)), xb = x(x1);
          svg.append('rect').attr('class', 'zone-proj').attr('x', xa).attr('y', m.t).attr('width', Math.max(0, xb - xa)).attr('height', H - m.t - m.b);
          if (xb - xa > 60) svg.append('text').attr('class', 'zl').attr('x', xa + 6).attr('y', m.t + 14).text(O.projLabel || 'Projection');
        }
      }
      // grid + axes
      const yt = O.log ? y.ticks(5).filter(v => { const l = Math.log10(v); return Math.abs(l - Math.round(l)) < 1e-9 || y.ticks(5).length < 7; }) : y.ticks(narrow ? 4 : 5);
      svg.append('g').attr('class', 'gridl').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues(yt).tickSize(-(W - m.l - m.r)).tickFormat(''));
      let yfmt = v => fmt(v, true);
      const ylab = yt.map(yfmt);
      if (!O.log && yt.length > 1 && new Set(ylab).size < ylab.length && !ylab.some(t => /\d\s?(k|m|bn|tn|K|M|B)\b/.test(t))) {
        // labels collide at the default precision (e.g. 0.1%, 0.1%): show enough decimals for the tick step
        const p = d3.precisionFixed(yt[1] - yt[0]), nf = d3.format('.' + p + 'f');
        yfmt = v => { const t = fmt(v, true), mm = t.match(/^([^0-9−\-+]*)[−\-+]?[0-9.,]+(.*)$/); return mm ? mm[1] + nf(v).replace('-', '−') + mm[2] : nf(v); };
      }
      svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues(yt).tickFormat(yfmt).tickSize(0).tickPadding(6)).select('.domain').remove();
      let xt = (narrow && O.xTicksNarrow) || O.xTicks || x.ticks(narrow ? 4 : 8).filter(v => Number.isInteger(v));
      svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(xt).tickFormat(O.xfmt || (v => String(v))).tickSizeOuter(0));
      if (O.refLine != null) svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(O.refLine)).attr('y2', y(O.refLine)).attr('stroke', 'var(--muted)').attr('stroke-dasharray', '4 4').attr('opacity', .7);
      if (O.refLine != null && O.refLabel) svg.append('text').attr('class', 'zl').attr('x', W - m.r - 4).attr('y', y(O.refLine) - 5).attr('text-anchor', 'end').text(O.refLabel);
      (O.refLines || []).forEach(r => {
        svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(r.v)).attr('y2', y(r.v)).attr('stroke', r.color || 'var(--muted)').attr('stroke-dasharray', '4 4').attr('opacity', .8);
        if (r.label) svg.append('text').attr('class', 'zl').attr('x', r.end ? W - m.r - 4 : m.l + 6).attr('text-anchor', r.end ? 'end' : null).attr('y', y(r.v) - 5).text(r.label);
      });
      (O.shade || []).forEach(z => {
        const xa = x(Math.max(z.x0, x0)), xb = x(Math.min(z.x1, x1)); if (!(xb > xa)) return;
        svg.insert('rect', ':first-child').attr('x', xa).attr('y', m.t).attr('width', xb - xa).attr('height', H - m.t - m.b).attr('fill', z.color || 'var(--c3)').attr('opacity', z.opacity || .14);
        if (z.label && xb - xa > 70) svg.append('text').attr('class', 'zl').attr('x', xa + 6).attr('y', H - m.b - 8).text(z.label);
      });
      // bands
      (O.bands || []).forEach(b => {
        const hi = new Map(b.hi.map(p => [p[0], p[1]]));
        const pts = b.lo.filter(p => hi.has(p[0]) && p[0] >= x0 && p[0] <= x1).map(p => [p[0], p[1], hi.get(p[0])]);
        svg.append('path').attr('class', b.cls || 'band95').attr('fill', b.color).attr('d', d3.area().x(d => x(d[0])).y0(d => y(d[1])).y1(d => y(d[2]))(pts));
      });
      (O.variants || []).forEach(v => {
        svg.append('path').attr('class', 'var').attr('stroke', v.color).attr('d', d3.line().x(d => x(d[0])).y(d => y(d[1]))(v.pts.filter(p => p[0] >= x0 && p[0] <= x1)));
      });
      // lines
      const line = d3.line().defined(d => d[1] != null && (!O.log || d[1] > 0)).x(d => x(d[0])).y(d => y(d[1]));
      series.forEach((s, i) => {
        const pts = s.pts.filter(p => p[0] >= x0 && p[0] <= x1);
        const tf = s.tierFn || (s.tierInd ? (yy => A.tier(s.tierInd, yy)) : (() => s.tier || 'obs'));
        splitByTier(pts, tf).forEach(seg => {
          svg.append('path').attr('class', 'ln ' + seg.t).attr('stroke', s.color).attr('stroke-width', s.w || null).attr('d', line(seg.pts));
        });
        // dots mark single values in short or gappy series (a dense annual series reads better as a plain line)
        const sparse = pts.length < 20 || pts.filter((p, i) => i && p[0] - pts[i - 1][0] > 1.5).length > pts.length / 5;
        if (sparse || s.dots) svg.append('g').selectAll('circle').data(pts.filter(p => p[1] != null)).join('circle').attr('class', 'dot').attr('r', sparse || s.dots ? 3.2 : 0).attr('fill', s.color).attr('cx', d => x(d[0])).attr('cy', d => y(d[1]));
      });
      // end labels
      if (O.endLabels) {
        const labs = series.map(s => { const p = s.pts.filter(q => q[0] <= x1 && q[1] != null).slice(-1)[0]; return p ? { s, y: y(p[1]), x: x(p[0]) } : null; }).filter(Boolean).sort((a, b) => a.y - b.y);
        for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 14) labs[i].y = labs[i - 1].y + 14;
        labs.forEach(l => svg.append('text').attr('class', 'lab').attr('x', l.x + 6).attr('y', l.y + 4).text(l.s.name.length > 14 && narrow ? l.s.name.slice(0, 12) + '…' : l.s.name));
      }
      // events
      (O.events || []).forEach(e => {
        if (e.x1 < x0 || e.x0 > x1) return;
        const xa = x(Math.max(e.x0, x0));
        svg.append('line').attr('class', 'evl').attr('x1', xa).attr('x2', xa).attr('y1', m.t - 6).attr('y2', H - m.b);
        svg.append('circle').attr('class', 'evm').attr('cx', xa).attr('cy', m.t - 10).attr('r', 5).style('cursor', 'pointer')
          .on('pointerenter', ev => A.tipShow(ev, { h: e.t, f: A.yr(e.x0) + (e.x1 !== e.x0 ? '–' + A.yr(e.x1) : '') + (e.go ? ' · click for details' : '') }))
          .on('pointermove', A.tipMove).on('pointerleave', A.tipHide).on('click', () => e.go && e.go());
      });
      // hover layer
      const xs = Array.from(new Set(series.flatMap(s => s.pts.map(p => p[0])).filter(v => v >= x0 && v <= x1))).sort((a, b) => a - b);
      const xh = svg.append('line').attr('class', 'xh').attr('y1', m.t).attr('y2', H - m.b).style('display', 'none');
      const hdots = svg.append('g');
      const maps = series.map(s => new Map(s.pts.map(p => [p[0], p[1]])));
      const bandMaps = (O.bands || []).map(b => [new Map(b.lo.map(p => [p[0], p[1]])), new Map(b.hi.map(p => [p[0], p[1]]))]);
      svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
        .on('pointermove', ev => {
          const [px] = d3.pointer(ev); const xv = x.invert(px);
          const i = d3.bisectCenter(xs, xv); const xx = xs[i]; if (xx == null) return;
          xh.style('display', null).attr('x1', x(xx)).attr('x2', x(xx));
          hdots.selectAll('*').remove();
          const rows = [];
          series.forEach((s, k) => {
            const v = maps[k].get(xx); if (v == null) return;
            const tf = s.tierFn || (s.tierInd ? (yy => A.tier(s.tierInd, yy)) : (() => s.tier || 'obs'));
            hdots.append('circle').attr('class', 'dot').attr('r', 4.5).attr('fill', s.color).attr('cx', x(xx)).attr('cy', y(v));
            rows.push({ k: s.name, v: fmt(v), color: s.color, dash: DASH[tf(xx)], val: v });
          });
          if (series.length > 1) rows.sort((a, b) => b.val - a.val);
          bandMaps.forEach((bm, k) => { const lo = bm[0].get(xx), hi = bm[1].get(xx); if (lo != null && hi != null) rows.push({ k: O.bands[k].name || 'range', v: fmt(lo) + ' – ' + fmt(hi) }); });
          const tInd = tierInd || null;
          const tl = series[0] && series[0].tierFn ? A.tierLabel[series[0].tierFn(xx)] : tInd ? A.tierLabel[A.tier(tInd, xx)] : (series[0] && series[0].tier ? A.tierLabel[series[0].tier] : '');
          A.tipShow(ev, { h: (O.xfmt || String)(xx), rows, f: tl });
        })
        .on('pointerleave', () => { xh.style('display', 'none'); hdots.selectAll('*').remove(); A.tipHide(); });
    }
    const ro = observe(el, draw);
    A.exportable(el, {
      csv: () => {
        const fmtX = O.xfmt || String; const rows = [['series', 'year', 'value', 'status']];
        O.series.forEach(s => {
          const tf = s.tierFn || (s.tierInd ? (yy => A.tier(s.tierInd, yy)) : (() => s.tier || 'obs'));
          (s.pts || []).forEach(p => { if (p[1] != null) rows.push([s.name, fmtX(p[0]), p[1], O.statusLabel || A.tierLabel[tf(p[0])] || '']); });
        });
        (O.bands || []).forEach(b => {
          b.lo.forEach(p => rows.push([(b.name || 'range') + ' (lower)', fmtX(p[0]), p[1], 'Projection interval']));
          b.hi.forEach(p => rows.push([(b.name || 'range') + ' (upper)', fmtX(p[0]), p[1], 'Projection interval']));
        });
        return rows;
      }
    });
    return { update(o) { O = Object.assign({}, O, o); draw(el.clientWidth); }, ro };
  };

  /* standard UN-series chart for one entity with tiers, bands and low/high variants */
  A.entitySeries = function (c, ind, opts) {
    opts = opts || {};
    const s = c.s; const from = opts.from || null, to = opts.to || null;
    const pts = A.pts(s[ind], from, to);
    const color = opts.color || 'var(--c1)';
    const out = { series: [{ name: opts.name || (A.ind[ind] ? A.ind[ind].label : ind), color, pts, tierInd: ind }], bands: [], variants: [] };
    if (s[ind + '_95l'] && s[ind + '_95u']) out.bands.push({ name: '95% range', cls: 'band95', color, lo: A.pts(s[ind + '_95l'], from, to), hi: A.pts(s[ind + '_95u'], from, to) });
    if (s[ind + '_80l'] && s[ind + '_80u']) out.bands.push({ name: '80% range', cls: 'band80', color, lo: A.pts(s[ind + '_80l'], from, to), hi: A.pts(s[ind + '_80u'], from, to) });
    if (opts.variants !== false) { ['low', 'high'].forEach(k => { if (s[ind + '_' + k]) out.variants.push({ name: k, color, pts: A.pts(s[ind + '_' + k], from, to) }); }); }
    return out;
  };
  A.bandKey = function (hasBands, hasVar) {
    return `<div class="keyrow"><span><i style="border-top-style:solid"></i>Official data</span><span><i style="border-top-style:dotted;border-top-width:3px"></i>Historical estimate</span><span><i style="border-top-style:dashed"></i>Projection (UN medium)</span>${hasBands ? '<span><i class="box" style="background:var(--c1);opacity:.35"></i>80% and 95% prediction intervals</span>' : ''}${hasVar ? '<span><i style="border-top:1px dashed"></i>UN low and high variants (±0.5 births per woman)</span>' : ''}</div>`;
  };

  /* ---------------- population pyramid ---------------- */
  /* opts: pyr {y0,m,f} (thousands, 21 five-year groups per year), year, pct, ghost (year) or ghostPyr, height,
     tween (ms: animate bars between years), cohort (first birth year of a 5-year birth cohort to highlight), onDraw */
  A.pyramid = function (el, opts) {
    el.classList.add('chart'); el.textContent = '';
    const svg = d3.select(el).append('svg');
    const G = A.meta.pyr_groups;
    let O = opts, year = opts.year;
    let P = opts.pyr; const n = 21; let ny = P.m.length / n;
    const getFrom = (Q, yy) => { const nq = Q.m.length / n, i = yy - Q.y0; if (i < 0 || i >= nq) return null; return { m: Q.m.slice(i * n, i * n + n), f: Q.f.slice(i * n, i * n + n) }; };
    const get = yy => getFrom(P, yy);
    // fixed domain over all years (and over the outline dataset, if one is given)
    let maxAbs = 0, maxPct = 0;
    const scan = (Q, y0, y1) => { const nq = Q.m.length / n; for (let i = Math.max(0, y0 - Q.y0); i < Math.min(nq, y1 - Q.y0 + 1); i++) { let t = 0, mx = 0; for (let k = 0; k < n; k++) { const a = Q.m[i * n + k], b = Q.f[i * n + k]; t += a + b; mx = Math.max(mx, a, b); } maxAbs = Math.max(maxAbs, mx); maxPct = Math.max(maxPct, mx / t * 100); } };
    const domain = () => { maxAbs = 0; maxPct = 0; scan(P, P.y0, P.y0 + ny - 1); if (O.ghostPyr) scan(O.ghostPyr, P.y0, P.y0 + ny - 1); };
    domain();
    let W = 0, L = null; // L: layout of the last full draw
    function layout() {
      const H = O.height || 420; const narrow = W < 460;
      const m = { t: 22, r: 8, b: 26, l: 8 }, mid = narrow ? 40 : 52;
      const half = (W - m.l - m.r - mid) / 2;
      const xl = d3.scaleLinear().domain([0, O.pct ? maxPct : maxAbs]).range([0, half]);
      const yb = d3.scaleBand().domain(d3.range(n)).range([H - m.b, m.t]).paddingInner(0.12);
      const bottom = yb(0) + yb.bandwidth(), top = yb(n - 1);
      return { H, narrow, m, mid, half, xl, yb, cx: m.l + half, ageY: a => bottom - (Math.max(0, Math.min(105, a)) / 105) * (bottom - top) };
    }
    function tipFor(k, i, d, tot, col) {
      return ev => {
        const v = d[k][i], other = d[k === 'm' ? 'f' : 'm'][i];
        A.tipShow(ev, { h: `Age ${G[i]} · ${year}`, rows: [{ k: k === 'm' ? 'Men' : 'Women', v: A.big(v * 1000) + ' (' + (v / tot * 100).toFixed(2) + '%)', color: col }, { k: k === 'm' ? 'Women' : 'Men', v: A.big(other * 1000) + ' (' + (other / tot * 100).toFixed(2) + '%)', color: k === 'm' ? 'var(--female)' : 'var(--male)' }], f: O.model ? 'Your scenario (model result, not data)' : year > A.LAST_OBS ? 'Projection (UN medium)' : 'Official data (UN WPP 2024)' });
      };
    }
    function draw() {
      if (!W) return;
      L = layout(); const { H, m, mid, xl, yb, cx, narrow } = L;
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const lab = svg.append('g').attr('class', 'pyr-axes');
      G.forEach((t, i) => { if (narrow && i % 2) return; lab.append('text').attr('x', cx + mid / 2).attr('y', yb(i) + yb.bandwidth() / 2 + 4).attr('text-anchor', 'middle').attr('class', 'zl').attr('font-size', 11).text(t); });
      const ticks = xl.ticks(narrow ? 2 : 3).filter(v => v > 0);
      const tf = v => O.pct ? v + '%' : A.big(v * 1000, 0);
      ticks.forEach(v => {
        [cx - xl(v), cx + mid + xl(v)].forEach(xx => {
          lab.append('line').attr('x1', xx).attr('x2', xx).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--grid)');
          lab.append('text').attr('x', xx).attr('y', H - 8).attr('text-anchor', 'middle').attr('class', 'zl').attr('font-weight', 400).text(tf(v));
        });
      });
      svg.append('g').attr('class', 'pyr-cohort');
      const g = svg.append('g').attr('class', 'pyr-bars');
      [['m', -1, 'var(--male)'], ['f', 1, 'var(--female)']].forEach(([k, sgn, col]) => {
        g.append('g').attr('data-k', k).selectAll('rect').data(d3.range(n)).join('rect')
          .attr('y', i => yb(i)).attr('height', yb.bandwidth()).attr('fill', col).attr('rx', 2)
          .attr('x', sgn < 0 ? cx : cx + mid).attr('width', 0);
      });
      svg.append('g').attr('class', 'pyr-ghost');
      svg.append('g').attr('class', 'pyr-cohort-lab');
      svg.append('text').attr('x', cx - 4).attr('y', 14).attr('text-anchor', 'end').attr('class', 'lab').text('Men');
      svg.append('text').attr('x', cx + mid + 4).attr('y', 14).attr('class', 'lab').text('Women');
      update(0);
    }
    function update(dur) {
      if (!L) return;
      const d = get(year); if (!d) return;
      const { mid, xl, yb, cx } = L;
      const tot = d.m.reduce((a, b) => a + b, 0) + d.f.reduce((a, b) => a + b, 0);
      const val = v => O.pct ? v / tot * 100 : v;
      const proj = year > A.LAST_OBS && !O.model;
      [['m', -1, 'var(--male)'], ['f', 1, 'var(--female)']].forEach(([k, sgn, col]) => {
        let sel = svg.select(`.pyr-bars g[data-k="${k}"]`).selectAll('rect')
          .attr('opacity', proj ? 0.55 : 1).attr('stroke', proj ? col : null).attr('stroke-dasharray', proj ? '3 2' : null)
          .on('pointermove', function (ev, i) { tipFor(k, i, d, tot, col)(ev); }).on('pointerleave', A.tipHide);
        if (dur && !A.reduced) sel = sel.transition().duration(dur).ease(d3.easeLinear);
        sel.attr('x', i => sgn < 0 ? cx - xl(val(d[k][i])) : cx + mid).attr('width', i => Math.max(0, xl(val(d[k][i]))));
      });
      // ghost outline
      const gg = svg.select('.pyr-ghost'); gg.selectAll('*').remove();
      if (O.ghostPyr || (O.ghost != null && O.ghost !== year)) {
        const gd = O.ghostPyr ? getFrom(O.ghostPyr, year) : get(O.ghost);
        if (gd) {
          const gt = gd.m.reduce((a, b) => a + b, 0) + gd.f.reduce((a, b) => a + b, 0);
          const gv = v => O.pct ? v / gt * 100 : v;
          [['m', -1], ['f', 1]].forEach(([k, sgn]) => {
            const pts = [];
            gd[k].forEach((v, i) => { const xx = sgn < 0 ? cx - xl(gv(v)) : cx + mid + xl(gv(v)); pts.push([xx, yb(i) + yb.bandwidth() + 1.2]); pts.push([xx, yb(i) - 1.2]); });
            gg.append('path').attr('d', d3.line()(pts)).attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 1.6).attr('opacity', .8);
          });
        }
      }
      // highlighted birth cohort: a band at the cohort's ages in this year
      const cg = svg.select('.pyr-cohort'); cg.selectAll('*').remove(); svg.select('.pyr-cohort-lab').selectAll('*').remove();
      if (O.cohort != null) {
        const aLo = year - O.cohort - 5, aHi = year - O.cohort; // born c..c+4: aged 0–4 at mid-year c+5
        if (aHi > 0 && aLo < 105) {
          const y1 = L.ageY(Math.max(0, aLo)), y2 = L.ageY(Math.min(105, aHi));
          cg.append('rect').attr('x', L.m.l).attr('width', W - L.m.l - L.m.r).attr('y', y2).attr('height', Math.max(2, y1 - y2)).attr('fill', 'var(--c4)').attr('opacity', .28).attr('rx', 3);
          svg.select('.pyr-cohort-lab').append('text').attr('class', 'lab').attr('x', W - L.m.r - 4).attr('y', Math.max(12, y2 - 4)).attr('text-anchor', 'end')
            .attr('stroke', 'var(--card)').attr('stroke-width', 4).attr('paint-order', 'stroke').attr('stroke-linejoin', 'round').text(`Born ${O.cohort}–${O.cohort + 4}`);
        }
      }
      if (O.onDraw) O.onDraw(year, d, tot);
    }
    observe(el, w => { W = w; draw(); });
    A.exportable(el, {
      csv: () => {
        const rows = [['year', 'age group', 'men', 'women', 'status']];
        const d = get(year); if (!d) return rows;
        G.forEach((g, i) => rows.push([year, g, Math.round(d.m[i] * 1000), Math.round(d.f[i] * 1000), O.model ? 'Model result' : (year > A.LAST_OBS ? 'Projection' : 'Official data')]));
        return rows;
      }
    });
    return {
      set(y, o) {
        const yearOnly = !o || Object.keys(o).every(k => k === 'tween' || O[k] === o[k]);
        year = y; if (o) O = Object.assign({}, O, o);
        if (yearOnly && L) update(O.tween || 0); else draw();
      },
      setData(Q, o) { P = Q; ny = P.m.length / n; if (o) O = Object.assign({}, O, o); domain(); draw(); },
      get, years: [P.y0, P.y0 + ny - 1]
    };
  };

  /* several places' age structures as outlines on one pyramid, each as % of its own population.
     items: [{name, color, pyr, year}] (year optional; defaults to opts.year) */
  A.pyramidOverlay = function (el, opts) {
    el.classList.add('chart'); el.textContent = '';
    const svg = d3.select(el).append('svg');
    const G = A.meta.pyr_groups, n = 21;
    let O = opts, W = 0;
    const slice = (Q, yy) => { const i = yy - Q.y0, nq = Q.m.length / n; if (i < 0 || i >= nq) return null; const m = Q.m.slice(i * n, i * n + n), f = Q.f.slice(i * n, i * n + n); const t = m.reduce((a, b) => a + b, 0) + f.reduce((a, b) => a + b, 0); return { m: m.map(v => v / t * 100), f: f.map(v => v / t * 100) }; };
    function data() { return O.items.map(it => Object.assign({}, it, { yr: it.year || O.year, d: slice(it.pyr, it.year || O.year) })).filter(it => it.d); }
    function draw() {
      if (!W) return;
      const H = O.height || 440, narrow = W < 460;
      const m = { t: 22, r: 8, b: 26, l: 8 }, mid = narrow ? 40 : 52;
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const D = data(); if (!D.length) return;
      const mx = d3.max(D, it => d3.max(it.d.m.concat(it.d.f))) * 1.05;
      const half = (W - m.l - m.r - mid) / 2, cx = m.l + half;
      const xl = d3.scaleLinear().domain([0, O.max || mx]).range([0, half]);
      const yb = d3.scaleBand().domain(d3.range(n)).range([H - m.b, m.t]).paddingInner(0.12);
      const lab = svg.append('g');
      G.forEach((t, i) => { if (narrow && i % 2) return; lab.append('text').attr('x', cx + mid / 2).attr('y', yb(i) + yb.bandwidth() / 2 + 4).attr('text-anchor', 'middle').attr('class', 'zl').attr('font-size', 11).text(t); });
      xl.ticks(narrow ? 2 : 3).filter(v => v > 0).forEach(v => [cx - xl(v), cx + mid + xl(v)].forEach(xx => {
        lab.append('line').attr('x1', xx).attr('x2', xx).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--grid)');
        lab.append('text').attr('x', xx).attr('y', H - 8).attr('text-anchor', 'middle').attr('class', 'zl').attr('font-weight', 400).text(v + '%');
      }));
      D.forEach((it, j) => {
        ['m', 'f'].forEach(k => {
          const pts = [];
          it.d[k].forEach((v, i) => { const xx = k === 'm' ? cx - xl(v) : cx + mid + xl(v); pts.push([xx, yb(i) + yb.bandwidth()]); pts.push([xx, yb(i)]); });
          const base = k === 'm' ? cx : cx + mid;
          const area = [[base, pts[0][1]]].concat(pts, [[base, pts[pts.length - 1][1]]]);
          if (j === 0 && O.fillFirst !== false) svg.append('path').attr('d', d3.line()(area)).attr('fill', it.color).attr('opacity', .16);
          svg.append('path').attr('d', d3.line()(pts)).attr('fill', 'none').attr('stroke', it.color).attr('stroke-width', j === 0 ? 2.6 : 2).attr('stroke-dasharray', it.yr > A.LAST_OBS ? '5 3' : null).attr('stroke-linejoin', 'round');
        });
      });
      svg.append('text').attr('x', cx - 4).attr('y', 14).attr('text-anchor', 'end').attr('class', 'lab').text('Men');
      svg.append('text').attr('x', cx + mid + 4).attr('y', 14).attr('class', 'lab').text('Women');
      const hl = svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('height', yb.step()).attr('fill', 'var(--ink)').attr('opacity', 0).attr('pointer-events', 'none');
      svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
        .on('pointermove', ev => {
          const py = d3.pointer(ev)[1]; let i = Math.round((yb(0) - py) / yb.step()); i = Math.max(0, Math.min(n - 1, i));
          hl.attr('y', yb(i) - yb.step() * 0.06).attr('opacity', .06);
          A.tipShow(ev, { h: `Age ${G[i]} · share of each population`, rows: D.map(it => ({ k: it.name + (it.yr !== O.year || O.showYears ? ` (${it.yr})` : ''), v: `♂ ${it.d.m[i].toFixed(2)}% · ♀ ${it.d.f[i].toFixed(2)}%`, color: it.color, dash: it.yr > A.LAST_OBS ? 'dashed' : 'solid' })), f: O.foot || 'UN WPP 2024: estimates to 2023, medium projection after' });
        })
        .on('pointerleave', () => { hl.attr('opacity', 0); A.tipHide(); });
    }
    observe(el, w => { W = w; draw(); });
    A.exportable(el, {
      csv: () => {
        const rows = [['place', 'year', 'age group', 'men % of population', 'women % of population', 'status']];
        data().forEach(it => G.forEach((g, i) => rows.push([it.name, it.yr, g, +it.d.m[i].toFixed(3), +it.d.f[i].toFixed(3), it.yr > A.LAST_OBS ? 'Projection' : 'Official data'])));
        return rows;
      }
    });
    return { update(o) { O = Object.assign({}, O, o); draw(); } };
  };
  A.pyrStats = function (d) {
    // median age and dependency from 5-year groups (approximation within group)
    const t = d.m.map((v, i) => v + d.f[i]); const T = t.reduce((a, b) => a + b, 0);
    let c = 0, med = null; for (let i = 0; i < t.length; i++) { if (c + t[i] >= T / 2) { med = i * 5 + 5 * (T / 2 - c) / t[i]; break; } c += t[i]; }
    const kids = t[0] + t[1] + t[2], old = t.slice(13).reduce((a, b) => a + b, 0), work = T - kids - old;
    const men = d.m.reduce((a, b) => a + b, 0);
    return { T: T * 1000, med, kids: kids / T * 100, old: old / T * 100, oadr: old / work * 100, sr: men / (T - men) * 100 };
  };

  /* ---------------- HTML bars ---------------- */
  A.barsHTML = function (rows, opts) {
    opts = opts || {};
    const max = opts.max || d3.max(rows, r => Math.abs(r.v)) || 1;
    return `<div class="bars${opts.two ? ' two' : ''}"${opts.vw ? ` style="--vw:${opts.vw}"` : ''}>${rows.map(r => `<div class="br${r.iso && opts.link !== false ? ' link' : ''}"${r.iso ? ` data-iso="${A.esc(r.iso)}"` : ''}><span class="n" title="${A.esc(r.name)}">${A.esc(r.name)}</span><span class="t"><b class="${r.v < 0 ? 'neg' : ''}" style="width:${Math.max(1, Math.abs(r.v) / max * 100).toFixed(1)}%${r.color ? ';background:' + r.color : ''}"></b></span><span class="v">${A.esc(opts.fmt ? opts.fmt(r.v, r) : r.v)}</span></div>`).join('')}</div>`;
  };
  A.bindIsoLinks = function (root) {
    root.querySelectorAll('[data-iso]').forEach(e => { if (e.dataset.bound) return; e.dataset.bound = 1; e.addEventListener('click', () => { location.hash = 'country-' + e.dataset.iso.toLowerCase(); }); });
  };

  /* ---------------- stacked share area ---------------- */
  /* tick values that stay readable on log scales: decades, then 1-2-5 steps if that leaves too few */
  A.logTicks = function (sc, isLog, n) {
    if (!isLog) return sc.ticks(n);
    const all = sc.ticks(n), lead = v => +String(v.toExponential()).charAt(0);
    const dec = all.filter(v => lead(v) === 1);
    if (dec.length >= 3) return dec;
    const f = all.filter(v => [1, 2, 5].includes(lead(v)));
    return f.length <= n + 3 ? f : dec;
  };
  A.shareArea = function (el, opts) {
    el.classList.add('chart'); el.textContent = '';
    const svg = d3.select(el).append('svg');
    A.exportable(el, { csv: () => { const rows = [['year'].concat(opts.keys.map(k => opts.name(k) + ' (%)'))]; opts.years.forEach(y => { const v = opts.keys.map(k => opts.val(k, y) || 0); const t = v.reduce((a, b) => a + b, 0) || 1; rows.push([y].concat(v.map(x => +(x / t * 100).toFixed(2)))); }); return rows; } });
    observe(el, W => {
      const H = opts.height || 300; const m = { t: 24, r: W < 520 ? 10 : 150, b: 28, l: 44 };
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const years = opts.years; const keys = opts.keys;
      const rows = years.map(y => { const r = { y }; let t = 0; keys.forEach(k => { r[k] = opts.val(k, y) || 0; t += r[k]; }); keys.forEach(k => r[k] = r[k] / t * 100); return r; });
      const st = d3.stack().keys(keys)(rows);
      const x = d3.scaleLinear().domain(d3.extent(years)).range([m.l, W - m.r]);
      const y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
      const COLS = opts.colors || CAT;
      svg.append('g').selectAll('path').data(st).join('path').attr('fill', (d, i) => COLS[i]).attr('opacity', .9).attr('stroke', 'var(--card)').attr('stroke-width', 1)
        .attr('d', d3.area().x(d => x(d.data.y)).y0(d => y(d[0])).y1(d => y(d[1])));
      if (A.LAST_OBS < years[years.length - 1]) {
        // projected years: veil the stacked areas lightly and mark the boundary
        const xp = x(A.LAST_OBS + .5), xe = x(years[years.length - 1]);
        svg.append('rect').attr('x', xp).attr('y', m.t).attr('width', xe - xp).attr('height', H - m.t - m.b).attr('fill', 'var(--card)').attr('opacity', .28).attr('pointer-events', 'none');
        svg.append('line').attr('x1', xp).attr('x2', xp).attr('y1', m.t - 6).attr('y2', H - m.b).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '3 3').attr('opacity', .6);
        svg.append('text').attr('class', 'zl').attr('x', xp + 5).attr('y', m.t - 8).text('Projection →');
        svg.append('text').attr('class', 'zl').attr('x', xp - 5).attr('y', m.t - 8).attr('text-anchor', 'end').text('← Estimates');
      }
      svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(6).tickFormat(String).tickSizeOuter(0));
      svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v => v + '%').tickSize(0).tickPadding(6)).select('.domain').remove();
      if (W >= 520) {
        const last = rows[rows.length - 1]; let acc = 0; const labs = [];
        keys.forEach((k, i) => { const mid = acc + last[k] / 2; acc += last[k]; labs.push({ k, i, y: y(mid), v: last[k] }); });
        labs.sort((a, b) => a.y - b.y); for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 14) labs[i].y = labs[i - 1].y + 14;
        labs.forEach(l => svg.append('text').attr('class', 'lab').attr('x', W - m.r + 8).attr('y', l.y + 4).text(`${opts.name(l.k)} ${l.v.toFixed(0)}%`));
      }
      const xh = svg.append('line').attr('class', 'xh').attr('y1', m.t).attr('y2', H - m.b).style('display', 'none');
      svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
        .on('pointermove', ev => {
          const yy = Math.round(x.invert(d3.pointer(ev)[0])); const r = rows.find(q => q.y === yy) || rows[d3.bisectCenter(years, yy)];
          xh.style('display', null).attr('x1', x(r.y)).attr('x2', x(r.y));
          A.tipShow(ev, { h: String(r.y), rows: keys.map((k, i) => ({ k: opts.name(k), v: r[k].toFixed(1) + '%', color: COLS[i] })).reverse(), f: r.y > A.LAST_OBS ? 'Projection (UN medium)' : 'Official data (UN WPP 2024)' });
        }).on('pointerleave', () => { xh.style('display', 'none'); A.tipHide(); });
    });
  };

  /* ---------------- scatter / bubble ---------------- */
  A.scatter = function (el, opts) {
    el.classList.add('chart', 'scatter'); el.textContent = '';
    const svg = d3.select(el).append('svg');
    let O = opts, W = 0;
    const REG = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania'];
    const rc = r => CAT[Math.max(0, REG.indexOf(r))];
    A.regColor = rc; A.REG = REG;
    function draw() {
      if (!W) return;
      const H = O.height || 460; const m = { t: 16, r: 16, b: 44, l: 56 };
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const pts = O.points();
      const xs = O.allX.filter(v => v != null && (!O.logx || v > 0)), ys = O.allY.filter(v => v != null && (!O.logy || v > 0));
      const x = (O.logx ? d3.scaleLog() : d3.scaleLinear()).domain(d3.extent(xs)).nice().range([m.l, W - m.r]);
      const y = (O.logy ? d3.scaleLog() : d3.scaleLinear()).domain(d3.extent(ys)).nice().range([H - m.b, m.t]);
      const r = d3.scaleSqrt().domain([0, O.maxSize || d3.max(pts, p => p.s) || 1]).range([0, W < 520 ? 26 : 44]);
      svg.append('g').attr('class', 'gridl').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues(A.logTicks(y, O.logy, 6)).tickSize(-(W - m.l - m.r)).tickFormat(''));
      svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues(A.logTicks(y, O.logy, 6)).tickFormat(v => O.fy(v, true)).tickSize(0).tickPadding(6)).select('.domain').remove();
      svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(A.logTicks(x, O.logx, W < 520 ? 4 : 7)).tickFormat(v => O.fx(v, true)).tickSizeOuter(0));
      svg.append('text').attr('class', 'zl').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text(O.xLabel);
      svg.append('text').attr('class', 'zl').attr('x', m.l + 4).attr('y', m.t + 10).text(O.yLabel);
      if (O.yearLabel) svg.append('text').attr('x', W - m.r - 8).attr('y', H - m.b - 14).attr('text-anchor', 'end').attr('font-family', 'Archivo').attr('font-weight', 800).attr('font-size', W < 520 ? 44 : 72).attr('fill', 'var(--line)').text(O.yearLabel);
      const ok = pts.filter(p => p.x != null && p.y != null && (!O.logx || p.x > 0) && (!O.logy || p.y > 0)).sort((a, b) => b.s - a.s);
      const g = svg.append('g');
      g.selectAll('circle').data(ok, d => d.iso).join('circle')
        .attr('cx', d => x(d.x)).attr('cy', d => y(d.y)).attr('r', d => Math.max(3, r(d.s || 0)))
        .attr('fill', d => O.color ? O.color(d) : rc(d.reg)).attr('fill-opacity', d => O.hl && O.hl.length ? (O.hl.includes(d.iso) ? .95 : .18) : .75)
        .attr('stroke', d => O.hl && O.hl.includes(d.iso) ? 'var(--ink)' : null).attr('stroke-width', d => O.hl && O.hl.includes(d.iso) ? 2 : 1)
        .style('cursor', 'pointer')
        .on('pointermove', (ev, d) => A.tipShow(ev, { h: d.name, rows: [{ k: O.xLabel, v: O.fx(d.x) + (d.xy && d.xy !== O.year ? ` (${d.xy})` : '') }, { k: O.yLabel, v: O.fy(d.y) + (d.yy && d.yy !== O.year ? ` (${d.yy})` : '') }, { k: 'Population', v: A.big(d.s) }].concat(O.extraRows ? O.extraRows(d) : []), f: O.foot ? O.foot(d) : d.reg }))
        .on('pointerleave', A.tipHide).on('click', (ev, d) => { if (O.click) O.click(d.iso); else location.hash = 'country-' + d.iso.toLowerCase(); });
      (O.hl || []).forEach(iso => { const d = ok.find(p => p.iso === iso); if (d) svg.append('text').attr('class', 'lab').attr('x', x(d.x) + Math.max(3, r(d.s)) + 4).attr('y', y(d.y) + 4).text(d.name); });
      if (O.trend && ok.length > 10) {
        const X = ok.map(p => O.logx ? Math.log(p.x) : p.x), Y = ok.map(p => O.logy ? Math.log(p.y) : p.y);
        const mx = d3.mean(X), my = d3.mean(Y); let sxy = 0, sxx = 0; X.forEach((v, i) => { sxy += (v - mx) * (Y[i] - my); sxx += (v - mx) ** 2; });
        const b = sxy / sxx, a = my - b * mx; const [d0, d1] = x.domain(); const tx = v => O.logx ? Math.log(v) : v; const fy = v => O.logy ? Math.exp(v) : v;
        const lp = d3.range(0, 1.0001, 0.05).map(t => { const xv = O.logx ? Math.exp(Math.log(d0) + t * (Math.log(d1) - Math.log(d0))) : d0 + t * (d1 - d0); return [x(xv), y(fy(a + b * tx(xv)))]; }).filter(p => p[1] >= m.t && p[1] <= H - m.b);
        svg.append('path').attr('d', d3.line()(lp)).attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4').attr('opacity', .6);
      }
    }
    observe(el, w => { W = w; draw(); });
    A.exportable(el, { csv: () => { const rows = [['place', 'region', O.xLabel, O.yLabel, 'population']]; O.points().forEach(p => rows.push([p.name, p.reg || '', p.x, p.y, p.s])); return rows; } });
    return { update(o) { O = Object.assign({}, O, o); draw(); } };
  };
  A.corr = function (pairs) {
    const n = pairs.length; if (n < 5) return null;
    const mx = d3.mean(pairs, p => p[0]), my = d3.mean(pairs, p => p[1]);
    let a = 0, b = 0, c = 0; pairs.forEach(p => { a += (p[0] - mx) * (p[1] - my); b += (p[0] - mx) ** 2; c += (p[1] - my) ** 2; });
    return a / Math.sqrt(b * c);
  };

  /* ---------------- world choropleth (shared by every explorer) ---------------- */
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
})(window.A);
