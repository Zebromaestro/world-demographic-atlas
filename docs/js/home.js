/* World in Numbers home page: explorer tiles with small charts.
   Links made before the site had several explorers (e.g. /#country-jpn) pointed at the demographics atlas: send them there. */
(function () {
  const h = location.hash;
  if (h && h.length > 1) { location.replace('demographics/' + h); return; }

  const NS = 'http://www.w3.org/2000/svg';
  /* sparkline from [[year, value], ...]; points after `projFrom` are drawn dashed */
  function spark(el, pts, color, projFrom) {
    const W = 300, H = 96, pad = 4;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys) * 1.05;
    const X = x => pad + (x - x0) / (x1 - x0) * (W - 2 * pad), Y = y => H - pad - y / y1 * (H - 2 * pad);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
    const path = (ps, cls, dash) => {
      if (ps.length < 2) return;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M' + ps.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join('L'));
      p.setAttribute('class', cls); p.setAttribute('stroke', color); p.setAttribute('vector-effect', 'non-scaling-stroke');
      if (dash) p.setAttribute('stroke-dasharray', '5 4');
      svg.appendChild(p);
    };
    const a = document.createElementNS(NS, 'path');
    a.setAttribute('d', 'M' + X(x0) + ',' + Y(0) + 'L' + pts.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join('L') + 'L' + X(x1) + ',' + Y(0) + 'Z');
    a.setAttribute('class', 'area'); a.setAttribute('fill', color); svg.appendChild(a);
    const obs = projFrom ? pts.filter(p => p[0] <= projFrom) : pts;
    const proj = projFrom ? pts.filter(p => p[0] >= obs[obs.length - 1][0]) : [];
    path(obs, 'ln'); path(proj, 'ln', true);
    el.appendChild(svg);
  }
  const big = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' billion' : Math.round(n).toLocaleString('en-US');
  document.addEventListener('DOMContentLoaded', () => {
    const v = document.documentElement.dataset.v; // data version (build/stamp.py)
    fetch('data/econ/home.json' + (v ? '?v=' + v : '')).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
      // UN WPP 2024: estimates to 2023, projections after
      spark(document.getElementById('sp-pop'), d.pop, 'var(--c1)', 2023);
      spark(document.getElementById('sp-gdp'), d.gdppc, 'var(--c6)');
      const p = d.pop, g = d.gdppc;
      document.getElementById('sp-pop-cap').textContent = `World population: ${big(p[0][1])} in ${p[0][0]}, ${big(p[7][1])} in ${p[7][0]}, ${big(p[p.length - 1][1])} projected for ${p[p.length - 1][0]} (UN World Population Prospects 2024; dashed: projection)`;
      document.getElementById('sp-gdp-cap').textContent = `World GDP per person: $${g[0][1].toLocaleString('en-US')} in ${g[0][0]}, $${g[g.length - 1][1].toLocaleString('en-US')} in ${g[g.length - 1][0]} (Maddison Project Database 2023, 2011 international dollars)`;
    }).catch(() => { /* the tiles work without their charts */ });
    fetch('data/mil/home.json' + (v ? '?v=' + v : '')).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
      const m = d.milex; // billions of current US$, sum of countries with SIPRI data
      spark(document.getElementById('sp-mil'), m, 'var(--c7)');
      const tr = b => b >= 1000 ? '$' + (b / 1000).toFixed(2) + ' trillion' : '$' + Math.round(b).toLocaleString('en-US') + ' billion';
      document.getElementById('sp-mil-cap').textContent = `World military spending: ${tr(m[0][1])} in ${m[0][0]}, ${tr(m[m.length - 1][1])} in ${m[m.length - 1][0]} (SIPRI via the World Bank, current US$, not adjusted for inflation)`;
    }).catch(() => { /* the tiles work without their charts */ });
  });
})();
