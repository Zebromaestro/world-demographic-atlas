/* Military & Security explorer: data loading, status labels (tiers) and shared helpers */
(function (A) {
  const M = A.M = {};
  A.LAST_OBS = 2025;
  A.tierLabel = Object.assign({}, A.tierLabel, { est: 'Expert estimate' });

  /* ---------- status of a value: official data, expert estimate or model result ---------- */
  A.tier = function (ind) {
    const m = A.ind[ind]; if (!m) return 'obs';
    return m.kind === 'mod' ? 'mod' : m.kind === 'est' ? 'est' : 'obs';
  };
  // sparse series (SIPRI, World Bank): maps and rankings fall back to the latest value of the previous five years, with its year
  A.fillBack = ind => { const m = A.ind[ind]; return m && !m.snap ? 5 : 0; };

  /* ---------- data ---------- */
  const cache = { map: {}, c: {} };
  M.loadMap = function (id) {
    if (!cache.map[id]) cache.map[id] = A.fetchJSON('data/mil/map/' + id + '.json').catch(e => { delete cache.map[id]; throw e; });
    return cache.map[id];
  };
  M.loadCountry = function (iso) {
    iso = iso.toUpperCase();
    if (!cache.c[iso]) cache.c[iso] = A.fetchJSON('data/mil/c/' + iso + '.json').catch(e => { delete cache.c[iso]; throw e; });
    return cache.c[iso];
  };
  ['inv', 'tech', 'industry', 'intel', 'conflict', 'budget'].forEach(k => { M[k] = () => A.once('mil' + k, () => A.fetchJSON('data/mil/' + k + '.json')); });

  /* ---------- formatting ---------- */
  M.n = v => v == null ? '–' : Math.round(v).toLocaleString('en-US');
  M.usd = v => A.fmt('milex_usd', v);
  // USGS commodity names in sentence case
  const MIN_NAMES = { 'Rare Earths': 'Rare earths', 'Graphite (Natural)': 'Natural graphite', 'Titanium Sponge Metal': 'Titanium sponge', 'Magnesium Metal': 'Magnesium metal', 'Niobium (Columbium)': 'Niobium' };
  M.minName = n => MIN_NAMES[n] || n;
  // world production in tonnes, whatever unit USGS reports it in
  M.tonnes = (v, unit) => unit === 'thousand metric tons' ? v * 1000 : unit === 'kilograms' ? v / 1000 : v;
  M.pct = (v, dp) => v == null ? '–' : v.toFixed(dp == null ? 1 : dp) + '%';
  M.ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  M.srcOf = ind => { const m = A.ind[ind]; return m ? A.srcLinks(m.src) : ''; };
  M.fmtAx = ind => (v, short) => A.fmt(ind, v, short);
  M.stat = (k, v, d) => `<div class="stat"><div class="k">${A.esc(k)}</div><div class="v">${A.esc(v)}</div><div class="d">${d || ''}</div></div>`;
  /* rank of a country among all countries with a value in a map file, latest year */
  M.rank = function (md, iso, y) {
    const rows = A.isoList.map(i => ({ i, r: A.mval(md, i, y == null ? md.y1 : y) })).filter(x => x.r && x.r.v > 0).sort((a, b) => b.r.v - a.r.v);
    const k = rows.findIndex(x => x.i === iso);
    return k < 0 ? null : { rank: k + 1, of: rows.length };
  };

  /* ---------- aircraft origin (where the aircraft type was designed) ---------- */
  M.ORIGIN = {
    us: { label: 'United States', color: 'var(--c1)' },
    eu: { label: 'Western Europe', color: 'var(--c3)' },
    fr: { label: 'France', color: 'var(--c7)' },
    ru: { label: 'Russia or Soviet Union', color: 'var(--c8)' },
    cn: { label: 'China', color: 'var(--c4)' },
    other: { label: 'Other countries', color: 'light-dark(#9aa7b1,#5d6b75)' }
  };
  M.OKEYS = ['us', 'eu', 'fr', 'ru', 'cn', 'other'];
  M.mixBar = function (mix, title) {
    const t = M.OKEYS.reduce((a, k) => a + (mix[k] || 0), 0); if (!t) return '';
    const tipTxt = M.OKEYS.filter(k => mix[k]).map(k => `${M.ORIGIN[k].label} ${Math.round(mix[k] / t * 100)}%`).join(', ');
    return `<div class="mix" role="img" aria-label="${A.esc((title || 'Origin') + ': ' + tipTxt)}" title="${A.esc(tipTxt)}">${M.OKEYS.filter(k => mix[k]).map(k => `<b style="width:${(mix[k] / t * 100).toFixed(2)}%;background:${M.ORIGIN[k].color}"></b>`).join('')}</div>`;
  };
  M.mixKey = () => `<div class="mixkey">${M.OKEYS.map(k => `<span><i style="background:${M.ORIGIN[k].color}"></i>${A.esc(M.ORIGIN[k].label)}</span>`).join('')}</div>`;

  /* ---------- the eight parts of the power score ---------- */
  M.PARTCOL = { spend: 'var(--c1)', people: 'var(--c2)', air: 'var(--c3)', navy: 'light-dark(#1f64b8,#7fb4f2)', land: 'var(--c4)', nuke: 'var(--c8)', reach: 'var(--c7)', industry: 'var(--c6)' };
  M.DEFAULT_W = null; // filled from inv.json
  /* score from raw values with given weights; scale 'log' = leader 100, a thousandth of the leader 0; 'sqrt' = square root of the share of the leader */
  M.partScore = function (inv, k, v, scale) {
    if (v == null) return null;
    if (k === 'reach') return v / inv.caps * 100;
    const mx = inv.comp.find(c => c.id === k).max;
    if (!(v > 0) || !mx) return 0;
    if (scale === 'sqrt') return Math.sqrt(v / mx) * 100;
    const D = inv.decades || 3;
    return Math.max(0, Math.min(1, (Math.log10(v) - Math.log10(mx) + D) / D)) * 100;
  };
  M.score = function (inv, raw, w, scale) {
    let t = 0, tw = 0; const parts = {};
    inv.comp.forEach(c => { const s = M.partScore(inv, c.id, raw[c.id], scale); parts[c.id] = s; if (s != null && w[c.id] > 0) { t += s * w[c.id]; tw += w[c.id]; } });
    return { v: tw ? t / tw : null, parts };
  };

  /* ---------- alliances and capabilities ---------- */
  M.pactChips = (iso, link) => ((A.ents[iso] || {}).pacts || []).map(p => { const P = A.meta.pacts.find(x => x.id === p); return P ? `<${link ? `a href="#conflict?pact=${p}"` : 'span'} class="pchip">${A.esc(P.name)}</${link ? 'a' : 'span'}>` : ''; }).join('');
  M.ROLES = { C: 'Coordination', F: 'Foreign', D: 'Domestic security', S: 'Signals and cyber', M: 'Military', I: 'Imagery and space' };
  // one agency row: acronym, name, role chips, and a short description unless it only repeats the chips
  M.agencyHTML = g => {
    const roles = g[2].split('').map(r => M.ROLES[r]);
    const said = new Set(roles.flatMap(r => [r.toLowerCase(), (r + ' intelligence').toLowerCase()]));
    const d = said.has(String(g[3]).toLowerCase()) ? '' : `<div class="d">${A.esc(g[3])}</div>`;
    return `<div class="agency"><div class="s">${A.esc(g[0])}</div><div><b>${A.esc(g[1])}</b><br>${roles.map(r => `<span class="rolechip">${A.esc(r)}</span>`).join('')}${d}</div></div>`;
  };
  M.typeName = { 1: 'Colonial war', 2: 'Between states', 3: 'Within a state', 4: 'Within a state, with foreign troops' };
  // years active as text; back-to-back periods are joined (UCDP may split one run of years into several episodes)
  M.spanText = spans => spans.reduce((a, s) => { const l = a[a.length - 1]; if (l && s[0] <= l[1] + 1) l[1] = Math.max(l[1], s[1]); else a.push([s[0], s[1]]); return a; }, []).map(s => s[0] === s[1] ? String(s[0]) : `${s[0]}–${String(s[1]).slice(s[0] < 2000 && s[1] >= 2000 ? 0 : 2)}`).join(', ');
})(window.A);
