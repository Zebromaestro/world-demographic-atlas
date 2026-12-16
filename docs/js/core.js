/* World in Numbers: shared state, data loading, formatting and tooltips for every explorer.
   Each explorer page says where it is on its <html> element: data-root (path to the site root, e.g. "../"),
   data-explorer (its name), data-compare-key and data-compare-default (the countries compared at first). */
window.A = (function () {
  const A = {};
  const CFG = document.documentElement.dataset;
  A.ROOT = CFG.root || '';
  A.BRAND = 'World in Numbers';
  A.EXPLORER = CFG.explorer || 'Demographics';
  A.LAST_OBS = 2023;
  A.cache = { map: {}, c: {}, borders: {} };
  const CMP_KEY = CFG.compareKey || 'wda-compare';
  A.compare = (function () { try { return JSON.parse(localStorage.getItem(CMP_KEY)) || null; } catch (e) { return null; } })() || (CFG.compareDefault || 'JPN,NGA,USA,CHN,IND').split(',');
  A.saveCompare = function () { try { localStorage.setItem(CMP_KEY, JSON.stringify(A.compare)); } catch (e) { } };

  /* ---------- text safety ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  // mapshaper writes RFC 7946 winding (counter-clockwise outer rings); d3-geo expects the opposite.
  // Reverse any polygon whose spherical area exceeds a hemisphere so it is drawn as itself, not its complement.
  A.rewind = function (fc) {
    const fix = poly => { if (d3.geoArea({ type: 'Polygon', coordinates: poly }) > 2 * Math.PI) poly.forEach(r => r.reverse()); };
    const one = g => { if (!g) return; if (g.type === 'Polygon') fix(g.coordinates); else if (g.type === 'MultiPolygon') g.coordinates.forEach(fix); else if (g.type === 'GeometryCollection') g.geometries.forEach(one); };
    (fc.features || [fc]).forEach(f => one(f.geometry || f));
    return fc;
  };
  A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);

  /* ---------- fetch with progress ---------- */
  A.fetchJSON = async function (url, onBytes) {
    // relative URLs are data files: resolve them from the site root and add the data version (see build/stamp.py)
    const r = await fetch(/^(https?:)?\//.test(url) ? url : A.ROOT + url + (CFG.v ? (url.includes('?') ? '&' : '?') + 'v=' + CFG.v : ''));
    if (!r.ok) throw new Error(url + ' ' + r.status);
    if (!onBytes || !r.body || !r.body.getReader) return r.json();
    const rd = r.body.getReader(); const chunks = []; let n = 0;
    for (; ;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); n += value.length; onBytes(n); }
    const all = new Uint8Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
    return JSON.parse(new TextDecoder().decode(all));
  };
  A.loadMap = async function (id) {
    if (!A.cache.map[id]) A.cache.map[id] = A.fetchJSON('data/map/' + id + '.json');
    return A.cache.map[id];
  };
  A.loadCountry = async function (iso) {
    iso = iso.toUpperCase();
    if (!A.cache.c[iso]) A.cache.c[iso] = A.fetchJSON('data/c/' + iso + '.json').catch(e => { delete A.cache.c[iso]; throw e; });
    return A.cache.c[iso];
  };
  A.loadBorders = async function (y) {
    if (!A.cache.borders[y]) A.cache.borders[y] = A.fetchJSON('data/borders/' + y + '.json');
    return A.cache.borders[y];
  };
  A.once = function (key, fn) { A['_' + key] = A['_' + key] || fn(); return A['_' + key]; };
  A.events = () => A.once('events', () => A.fetchJSON('data/events.json'));
  A.insights = () => A.once('insights', () => A.fetchJSON('data/insights.json'));

  /* ---------- entities ---------- */
  A.setMeta = function (m) {
    A.meta = m;
    A.ind = {}; m.ind.forEach(i => A.ind[i.id] = i);
    A.ents = {}; m.countries.forEach(c => A.ents[c.iso] = c); m.aggs.forEach(c => A.ents[c.iso] = Object.assign({ agg: true }, c));
    A.isoList = m.countries.map(c => c.iso);
    A.src = Object.assign({}, m.src, A.EXTRA_SRC);
  };
  /* sources used only by the Migration and Cities pages (data built by build/features.py) */
  A.EXTRA_SRC = {
    ims: { name: 'International Migrant Stock 2024 (by origin and destination)', org: 'UN DESA Population Division', url: 'https://www.un.org/development/desa/pd/content/international-migrant-stock', via: 'https://github.com/datasets/international-migrant-stock', license: 'CC BY 3.0 IGO' },
    wup: { name: 'World Urbanization Prospects 2025 (cities and degree of urbanisation)', org: 'UN DESA Population Division', url: 'https://population.un.org/wup/', license: 'CC BY 3.0 IGO' }
  };

  /* ---------- shareable URL state: #view-arg?key=value&... ---------- */
  A.qs = {};
  A.lastQS = {}; // last query string written by each view path (main.js restores it when you come back)
  A.parseHash = function () {
    const raw = (location.hash || '#explore').slice(1);
    const i = raw.indexOf('?');
    const path = i < 0 ? raw : raw.slice(0, i), query = i < 0 ? '' : raw.slice(i + 1);
    const qs = {}; new URLSearchParams(query).forEach((v, k) => { qs[k] = v; });
    return { path, qs };
  };
  /* update the query part of the current view's URL without re-rendering (replaceState fires no hashchange) */
  A.setQS = function (o) {
    const { path, qs } = A.parseHash();
    const keep = qs.embed ? { embed: qs.embed } : {};
    const q = new URLSearchParams();
    Object.entries(Object.assign({}, o, keep)).forEach(([k, v]) => { if (v != null && v !== '') q.set(k, v); });
    const qq = q.toString().replace(/%2C/gi, ','); // commas are fine in a fragment and easier to read
    const h = '#' + (path || 'explore') + (qq ? '?' + qq : '');
    A.qs = Object.assign({}, o, keep);
    const own = new URLSearchParams(q); own.delete('embed'); A.lastQS[path || 'explore'] = own.toString().replace(/%2C/gi, ',');
    if (location.hash !== h) history.replaceState(null, '', h);
    const c = document.getElementById('embed-credit'); if (c) c.href = A.shareURL(false);
  };
  A.qint = (k, lo, hi) => { const v = parseInt(A.qs[k], 10); return isFinite(v) && v >= lo && v <= hi ? v : null; };
  A.shareURL = function (embed) {
    const { path, qs } = A.parseHash();
    if (embed) qs.embed = '1'; else delete qs.embed;
    const q = new URLSearchParams(qs).toString().replace(/%2C/gi, ',');
    return location.origin + location.pathname + '#' + (path || 'explore') + (q ? '?' + q : '');
  };
  A.name = iso => (A.ents[iso] && A.ents[iso].name) || iso;
  A.poss = n => n + (/s$/.test(n) ? '’' : '’s'); // possessive: Japan’s, High-income countries’
  A.isAgg = iso => !!(A.ents[iso] && A.ents[iso].agg);

  /* ---------- series helpers ---------- */
  A.pts = function (o, from, to) {
    if (!o) return [];
    const out = [];
    if (o.y0 != null) { o.v.forEach((v, i) => { const y = o.y0 + i; if (v != null && (from == null || y >= from) && (to == null || y <= to)) out.push([y, v]); }); }
    else o.y.forEach((y, i) => { const v = o.v[i]; if (v != null && (from == null || y >= from) && (to == null || y <= to)) out.push([y, v]); });
    return out;
  };
  A.at = function (o, y) {
    if (!o) return null;
    if (o.y0 != null) { const v = o.v[y - o.y0]; return v == null ? null : v; }
    const i = o.y.indexOf(y); return i < 0 ? null : o.v[i];
  };
  A.latest = function (o, y, back) {
    if (!o) return null;
    for (let k = 0; k <= (back == null ? 200 : back); k++) { const v = A.at(o, y - k); if (v != null) return { y: y - k, v }; }
    return null;
  };
  A.fillBack = function (ind) { const m = A.ind[ind]; return m && !m.src.includes('wpp') ? 10 : 0; };
  /* value of indicator from a map file, with backfill for sparse sources */
  A.mval = function (md, iso, y) {
    const arr = md.v[iso]; if (!arr) return null;
    const back = A.fillBack(md.id);
    for (let k = 0; k <= back; k++) { const i = y - k - md.y0; if (i < 0 || i >= arr.length) continue; if (arr[i] != null) return { v: arr[i], y: y - k }; }
    return null;
  };

  /* ---------- tiers ---------- */
  A.tier = function (ind, y) {
    const m = A.ind[ind]; const t = m ? m.tier : { h: 1949, o: A.LAST_OBS };
    if (t.h && y <= t.h) return 'hist';
    if (y <= t.o) return 'obs';
    return 'proj';
  };
  A.tierLabel = { obs: 'Official data', hist: 'Historical estimate', proj: 'Projection', mod: 'Model result', rate: 'Expert rating' };
  A.tierChip = (t, extra) => `<span class="tier ${t}">${A.tierLabel[t]}${extra ? ' · ' + A.esc(extra) : ''}</span>`;

  /* ---------- formatting ---------- */
  A.yr = y => y < 0 ? (-y).toLocaleString('en-US') + ' BCE' : (y === 0 ? '1 CE' : (y < 1000 ? y + ' CE' : String(y)));
  A.big = function (n, dp) {
    if (n == null || isNaN(n)) return '–';
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(dp != null ? dp : 2) + ' bn';
    if (a >= 1e6) return (n / 1e6).toFixed(dp != null ? dp : (a >= 1e8 ? 0 : 1)) + ' m';
    if (a >= 1e4) return Math.round(n / 1e3).toLocaleString('en-US') + 'k';
    return Math.round(n).toLocaleString('en-US');
  };
  /* compact axis labels: 1.2 bn, 800 m, 50k, without trailing zeros */
  A.bigAx = function (v) {
    const a = Math.abs(v);
    if (a >= 1e9) return +(v / 1e9).toFixed(1) + ' bn';
    if (a >= 1e6) return +(v / 1e6).toFixed(a >= 1e8 ? 0 : 1) + ' m';
    if (a >= 1e3) return +(v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'k';
    return String(+(+v).toFixed(2));
  };
  A.bigLong = function (n) {
    if (n == null) return '–';
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(2) + ' billion';
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e8 ? 0 : 1) + ' million';
    return Math.round(n).toLocaleString('en-US');
  };
  A.fmt = function (ind, v, short) {
    if (v == null || isNaN(v)) return '–';
    const f = (A.ind[ind] || {}).fmt || 'n1';
    switch (f) {
      case 'big': return short ? A.big(v) : A.bigLong(v);
      case 'pct1': return v.toFixed(v < 10 ? 1 : (v < 100 ? 1 : 0)) + '%';
      case 'pct2': return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
      case 'n0': return Math.round(v).toLocaleString('en-US');
      case 'n2': return v.toFixed(2);
      case 'money': return (v < 0 ? '−$' : '$') + (Math.abs(v) >= 1e4 ? Math.round(Math.abs(v) / 100) * 100 : Math.round(Math.abs(v))).toLocaleString('en-US');
      case 'usd': { const a = Math.abs(v), s = v < 0 ? '−$' : '$'; if (a >= 1e12) return s + (a / 1e12).toFixed(a >= 1e13 ? 1 : 2) + ' tn'; if (a >= 1e9) return s + (a / 1e9).toFixed(a >= 1e11 ? 0 : 1) + ' bn'; if (a >= 1e6) return s + (a / 1e6).toFixed(0) + ' m'; return s + Math.round(a).toLocaleString('en-US'); }
      case 'spct': return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : 1) + '%';
      case 'pcts': return (v < 0.995 ? v.toFixed(2) : v < 9.95 ? v.toFixed(1) : v.toFixed(1)) + '%';
      default: return (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
    }
  };
  A.labelU = ind => { const m = A.ind[ind] || {}; return !m.unit || (m.label || '').includes(m.unit) ? (m.label || ind) : `${m.label} (${m.unit})`; };
  A.signed = (v, dp) => { const t = Math.abs(v).toFixed(dp == null ? 1 : dp); return (+t === 0 ? '' : v > 0 ? '+' : '−') + t; };
  A.pctChange = (a, b) => (a && b != null) ? (b / a - 1) * 100 : null;

  /* ---------- colour scales ---------- */
  const SEQ = ['#fde6cf', '#fbcf9f', '#f8b06e', '#f28d45', '#e56a2b', '#c84f1c', '#9e3a12', '#6f290c'];
  const DIVN = ['#7d2a14', '#c0532b', '#ec9a6d', '#f6d3bd'];
  const DIVP = ['#cfe2f7', '#83b5ea', '#3a83d4', '#1a4f93'];
  A.SEQ = SEQ;
  A.scaleFor = function (ind, md, year) {
    const m = A.ind[ind];
    // collect domain from all countries over full dense period for stable legend through time
    const vals = [];
    const y0 = Math.max(m.dy0, md.y0), y1 = Math.min(m.dy1, md.y1);
    for (const iso of A.isoList) { const a = md.v[iso]; if (!a) continue; for (let y = y0; y <= y1; y += 5) { const v = a[y - md.y0]; if (v != null) vals.push(v); } }
    vals.sort((a, b) => a - b);
    const q = p => vals[Math.max(0, Math.min(vals.length - 1, Math.floor(p * (vals.length - 1))))];
    if (m.scale === 'div0' || m.scale === 'div100') {
      const mid = m.scale === 'div0' ? 0 : 100;
      const ext = Math.max(Math.abs(q(0.03) - mid), Math.abs(q(0.97) - mid)) || 1;
      const th = [-ext * 0.75, -ext * 0.45, -ext * 0.2, -ext * 0.05, ext * 0.05, ext * 0.2, ext * 0.45, ext * 0.75].map(x => mid + x);
      const cols = [...DIVN, 'light-dark(#ececec,#3a3f44)', ...DIVP];
      const s = v => { if (v == null) return null; let i = 0; while (i < th.length && v > th[i]) i++; return cols[i]; };
      s.legend = { cols, th, div: true }; return s;
    }
    if (m.scale === 'th' && m.th) {
      // fixed thresholds chosen for the indicator (inflation, debt): colours spread over the sequential ramp
      const th = m.th, cols = SEQ.slice(SEQ.length - th.length - 1);
      const s = v => { if (v == null) return null; let i = 0; while (i < th.length && v >= th[i]) i++; return cols[i]; };
      s.legend = { cols, th }; return s;
    }
    const log = m.scale === 'log';
    let lo = q(0.02), hi = q(0.98);
    if (log) { lo = Math.max(lo, 1e-3); }
    const nb = SEQ.length;
    const th = [];
    for (let i = 1; i < nb; i++) { const t = i / nb; th.push(log ? Math.exp(Math.log(lo) + t * (Math.log(hi) - Math.log(lo))) : lo + t * (hi - lo)); }
    const nice = th.map(x => niceNum(x));
    const s = v => { if (v == null) return null; let i = 0; while (i < nice.length && v >= nice[i]) i++; return SEQ[i]; };
    s.legend = { cols: SEQ, th: nice }; return s;
  };
  function niceNum(x) {
    if (x === 0) return 0; const a = Math.abs(x); const p = Math.pow(10, Math.floor(Math.log10(a)) - 1);
    let r = Math.round(a / p) * p; if (a >= 10) { const p2 = Math.pow(10, Math.floor(Math.log10(a))) / 2; r = Math.round(a / p2) * p2 || r; }
    return Math.sign(x) * +r.toPrecision(3);
  }
  A.legendHTML = function (ind, s) {
    const L = s.legend;
    const f = v => A.fmt(ind, v, true).replace('+', '');
    return `<div class="legend"><div><div class="ramp">${L.cols.map(c => `<b style="background:${c}"></b>`).join('')}</div>
      <div class="ticks">${['', ...L.th.filter((_, i) => i % 2 === 1 || L.th.length < 6)].map((t, i) => `<span>${i ? A.esc(f(t)) : ''}</span>`).join('')}</div></div>
      <span class="small">${A.esc(A.ind[ind].unit)}</span><span class="small"><i style="display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--nodata);vertical-align:-2px"></i> no data</span></div>`;
  };

  /* ---------- tooltip (DOM built with textContent) ---------- */
  const tip = () => document.getElementById('tip');
  A.tipShow = function (ev, spec) {
    const t = tip(); t.textContent = '';
    if (spec.h) { const h = document.createElement('div'); h.className = 'h'; h.textContent = spec.h; t.appendChild(h); }
    (spec.rows || []).forEach(r => {
      const d = document.createElement('div'); d.className = 'r';
      const s = document.createElement('span');
      if (r.color) { const i = document.createElement('i'); i.style.borderTopColor = r.color; if (r.dash) i.style.borderTopStyle = r.dash; s.appendChild(i); }
      s.appendChild(document.createTextNode(r.k || ''));
      const b = document.createElement('b'); b.textContent = r.v == null ? '' : r.v;
      d.appendChild(s); d.appendChild(b); t.appendChild(d);
    });
    if (spec.f) { const f = document.createElement('div'); f.className = 'tiny muted'; f.style.marginTop = '4px'; f.textContent = spec.f; t.appendChild(f); }
    t.hidden = false; A.tipMove(ev);
  };
  A.tipMove = function (ev) {
    const t = tip(); if (t.hidden) return;
    const pad = 14, w = t.offsetWidth, h = t.offsetHeight;
    let x = ev.clientX + pad, y = ev.clientY + pad;
    if (x + w > window.innerWidth - 8) x = ev.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = ev.clientY - h - pad;
    t.style.left = Math.max(4, x) + 'px'; t.style.top = Math.max(4, y) + 'px';
  };
  A.tipHide = () => { tip().hidden = true; };

  /* ---------- misc ---------- */
  A.srcLinks = function (keys) {
    return keys.map(k => A.src[k]).filter(Boolean).map(s => `<a href="${A.esc(s.url)}" target="_blank" rel="noopener">${A.esc(s.name)}</a>`).join('; ');
  };
  A.indSrc = function (ind) {
    const m = A.ind[ind]; if (!m) return '';
    return m.src.map(k => k === 'gm' ? 'gm' : k).map(k => A.src[k] ? A.src[k].org.split(';')[0] : k).join(' + ');
  };
  A.debounce = function (fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); }; };
  A.reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.groups = function () { const g = {}; A.meta.ind.forEach(i => (g[i.group] = g[i.group] || []).push(i)); return g; };
  A.indOptions = function (sel, filter) {
    const g = A.groups();
    return Object.keys(g).map(k => `<optgroup label="${A.esc(k)}">${g[k].filter(i => !filter || filter(i)).map(i => `<option value="${i.id}"${i.id === sel ? ' selected' : ''}>${A.esc(i.label)}</option>`).join('')}</optgroup>`).join('');
  };
  A.entOptions = function (sel, includeAgg) {
    const cs = A.meta.countries.slice().sort((a, b) => a.name.localeCompare(b.name));
    return (includeAgg ? `<optgroup label="World and regions">${A.meta.aggs.map(c => `<option value="${c.iso}"${c.iso === sel ? ' selected' : ''}>${A.esc(c.name)}</option>`).join('')}</optgroup>` : '') +
      `<optgroup label="Countries and territories">${cs.map(c => `<option value="${c.iso}"${c.iso === sel ? ' selected' : ''}>${A.esc(c.name)}</option>`).join('')}</optgroup>`;
  };
  A.slider = function (id, min, max, val, tierInd, step) {
    const span = max - min || 1; const seg = [];
    if (tierInd) {
      const t = (A.ind[tierInd] || {}).tier || { h: 1949, o: A.LAST_OBS };
      const h = t.h ? Math.min(Math.max(t.h, min - 1), max) : min - 1, o = Math.min(Math.max(t.o, min - 1), max);
      if (h >= min) seg.push(['t-hist', (h - min + 1) / span]);
      if (o > Math.max(h, min - 1)) seg.push(['t-obs', (o - Math.max(h + 1, min)) / span]);
      if (o < max) seg.push(['t-proj', (max - o) / span]);
    } else seg.push(['t-obs', 1]);
    return `<div class="range"><div class="track">${seg.map(s => `<b class="${s[0]}" style="width:${(s[1] * 100).toFixed(2)}%"></b>`).join('')}</div><input type="range" id="${id}" min="${min}" max="${max}" step="${step || 1}" value="${val}" aria-label="Year"></div>`;
  };
  return A;
})();
