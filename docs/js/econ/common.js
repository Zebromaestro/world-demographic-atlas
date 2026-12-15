/* Economics explorer: data loading, status labels (tiers), communist-rule history and chart helpers */
(function (A) {
  const E = A.E = {};
  A.LAST_OBS = 2025;
  A.STATUS_NOTE = 'Official data = IMF/World Bank figures to the latest year each country reported; IMF estimate or forecast = IMF staff estimates and forecasts (to 2031); Historical estimate = Maddison Project before 1950; Expert rating = V-Dem; Model result = this site\'s own calculation';
  A.tierLabel = Object.assign({}, A.tierLabel, { proj: 'IMF estimate or forecast' });

  /* ---------- data ---------- */
  E.LA = {}; // E.LA[indicator][iso] = latest year of reported data (IMF series); 0 = the whole series is IMF estimates
  E.la = (ind, iso) => { const t = E.LA[ind]; return t && t[iso] != null ? t[iso] : null; };
  const cache = { map: {}, c: {} };
  E.loadMap = function (id) {
    if (!cache.map[id]) cache.map[id] = A.fetchJSON('data/econ/map/' + id + '.json').then(md => { if (md.la) E.LA[id] = Object.assign(E.LA[id] || {}, md.la); return md; });
    return cache.map[id];
  };
  E.loadCountry = function (iso) {
    iso = iso.toUpperCase();
    if (!cache.c[iso]) cache.c[iso] = A.fetchJSON('data/econ/c/' + iso + '.json').then(c => {
      Object.entries(c.s).forEach(([k, o]) => { if (o.la != null) (E.LA[k] = E.LA[k] || {})[iso] = o.la; });
      return c;
    }).catch(e => { delete cache.c[iso]; throw e; });
    return cache.c[iso];
  };
  E.outlook = () => A.once('eoutlook', () => A.fetchJSON('data/econ/outlook.json'));
  E.systems = () => A.once('esystems', () => A.fetchJSON('data/econ/systems.json'));
  E.popMap = () => A.once('epop', () => A.fetchJSON('data/map/pop.json')); // UN WPP population, shared with the Demographics explorer

  /* ---------- status of a value (tier) ---------- */
  A.tier = function (ind, y, iso) {
    const m = A.ind[ind]; if (!m) return 'obs';
    if (m.kind === 'vdem') return 'rate';
    if (m.kind === 'mod') return 'mod';
    if (m.kind === 'mpd') return y <= 1949 ? 'hist' : 'obs';
    if (m.kind === 'imf') { const la = iso ? E.la(ind, iso) : null; return y <= (la != null ? la : m.tier.o) ? 'obs' : 'proj'; }
    return 'obs';
  };
  E.tierKey = function (o) {
    o = o || {};
    const it = [];
    it.push('<span><i style="border-top-style:solid"></i>Official data</span>');
    if (o.proj !== false) it.push('<span><i style="border-top-style:dashed"></i>IMF estimate or forecast (to 2031)</span>');
    if (o.hist) it.push('<span><i style="border-top-style:dotted;border-top-width:3px"></i>Historical estimate</span>');
    if (o.rule) it.push('<span><i class="box" style="background:var(--c8);opacity:.25"></i>Communist party rule</span>');
    return `<div class="keyrow">${it.join('')}</div>`;
  };

  /* ---------- economic system: communist party rule ---------- */
  E.SYS = {
    now: { label: 'Communist party rule today', short: 'Communist-ruled today', color: 'var(--c8)' },
    former: { label: 'Formerly communist-ruled', short: 'Formerly communist', color: 'var(--c4)' },
    never: { label: 'Never communist-ruled', short: 'Never communist', color: 'var(--c1)' }
  };
  E.sysOf = iso => (A.ents[iso] && A.ents[iso].sys) || null;
  E.sysChip = (iso, skipNever) => { const s = E.sysOf(iso); return s && !(skipNever && s === 'never') ? `<span class="syschip ${s}">${A.esc(E.SYS[s].short)}</span>` : ''; };
  const KIND = { ml: 'Communist party rule', nd: 'Socialist-oriented (“national democratic”) state' };
  /* plain-language summary of a country's periods of communist rule, from its country file */
  E.ruleText = function (c) {
    if (!c.rule || !c.rule.length) return 'Never ruled by a communist party.';
    return c.rule.map(r => {
      const [a, b, k, name, part] = r;
      const span = b == null ? `since ${a}` : `${a}–${b}`;
      const who = part ? ` (${name}, part of today’s ${c.name})` : (name !== c.name ? ` (as part of ${name})` : '');
      return `${KIND[k]} ${span}${who}`;
    }).join('; ') + '.';
  };
  E.ruleShade = function (c, x1) {
    return (c.rule || []).filter(r => r[2] === 'ml').map(r => ({ x0: r[0], x1: r[1] == null ? (x1 || 2031) : r[1], color: 'var(--c8)', opacity: r[4] ? 0.06 : 0.1, label: r[4] ? r[3] : 'Communist rule' }));
  };
  E.eventsFor = function (c, onClick) {
    return (c.ev || []).map(k => A.meta.events[k]).filter(Boolean).map((e, i) => ({ x0: e.y, x1: e.y1 || e.y, t: e.t, go: onClick ? () => onClick(c.ev[i]) : null }));
  };
  E.DIR = { market: 'Towards markets', state: 'Towards state control', shock: 'Crisis or upheaval' };
  E.eventHTML = function (e) {
    return `<article class="ev econ-ev ${A.esc(e.dir)}"><div class="when">${e.y}${e.y1 ? '–' + e.y1 : ''}</div><div><span class="cat">${A.esc(E.DIR[e.dir] || '')}</span><h3>${A.esc(e.t)}</h3><p>${A.esc(e.d)}</p><p class="srcs">${e.src.map(s => `<a href="${A.esc(s[1])}" target="_blank" rel="noopener">${A.esc(s[0])}</a>`).join(' · ')}</p></div></article>`;
  };

  /* ---------- series ---------- */
  /* chart series for one country and indicator, with per-country status (reported vs IMF estimate/forecast) */
  E.series = function (c, ind, o) {
    o = o || {};
    return { name: o.name || A.ind[ind].label, color: o.color || 'var(--c1)', pts: A.pts(c.s[ind], o.from, o.to), tierFn: y => A.tier(ind, y, c.iso) };
  };
  E.forecastFrom = function (c, ind) { const la = c.s[ind] && c.s[ind].la; return la != null ? la : null; };
  /* latest value at or before year y */
  E.latest = (c, ind, y, back) => A.latest(c.s[ind], y == null ? 2025 : y, back == null ? 12 : back);
  E.mean = function (o, a, b) { const v = []; for (let y = a; y <= b; y++) { const x = A.at(o, y); if (x != null) v.push(x); } return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  E.srcOf = ind => { const m = A.ind[ind]; return m ? A.srcLinks(m.src) : ''; };
  E.ctyOptions = function (sel) { return A.entOptions(sel, true); };
  E.fmtAx = ind => (v, short) => A.fmt(ind, v, short);
})(window.A);
