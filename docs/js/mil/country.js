/* Military & Security explorer: country profile */
(function (A) {
  const M = A.M, d3 = window.d3;
  const AIRCAT = ['Combat aircraft', 'Special mission', 'Tankers', 'Transport', 'Helicopters', 'Trainers'];
  const TAGS = ['AEW', 'MPA', 'EW', 'ELINT', 'SIGINT', 'Recce', 'SAR', 'Comms'];
  const TAGNAME = { AEW: 'early warning', MPA: 'maritime patrol', EW: 'electronic warfare', ELINT: 'electronic intelligence', SIGINT: 'signals intelligence', Recce: 'reconnaissance', SAR: 'search and rescue', Comms: 'communications' };

  A.renderCountry = async function (root, iso) {
    iso = (iso || 'USA').toUpperCase();
    if (!A.ents[iso]) { root.innerHTML = `<div class="err"><h2>Unknown place</h2><p>No profile for “${A.esc(iso)}”. Try the search box.</p></div>`; return; }
    root.innerHTML = `<div class="err">Loading ${A.esc(A.name(iso))}…</div>`;
    let c, inv, CF, I;
    try { [c, inv, CF, I] = await Promise.all([M.loadCountry(iso), M.inv(), M.conflict(), M.intel()]); }
    catch (e) { root.innerHTML = `<div class="err">Could not load data for ${A.esc(A.name(iso))}.</div>`; return; }
    const C = A.ents[iso], s = c.s, sn = c.snap || {}, row = inv.rows[iso] || {};
    const has = k => s[k] && (s[k].v || []).some(v => v != null);
    const L = (k, back) => A.latest(s[k], 2025, back == null ? 5 : back);
    const inCompare = A.compare.includes(iso);
    const rankBy = f => { const all = Object.entries(inv.rows).map(([i, r]) => [i, f(r)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); const k = all.findIndex(x => x[0] === iso); return k < 0 ? null : { rank: k + 1, of: all.length }; };

    // ---- headline, built only from the data
    const parts = [];
    const mx = L('milex_usd'), mg = L('milex_gdp');
    if (mx) {
      const rk = rankBy(r => r.mx);
      parts.push(`Spent ${M.usd(mx.v)} on its armed forces in ${mx.y}${rk && mx.y >= 2024 ? `, the ${rk.rank === 1 ? '' : M.ord(rk.rank) + ' '}largest military budget of ${rk.of} countries with data` : ''}${mg && mg.y === mx.y ? `, equal to ${mg.v.toFixed(1)}% of GDP` : ''}.`);
    }
    if (sn.active != null) parts.push(sn.active ? `About ${A.bigLong(sn.active)} active military personnel${sn.reserve ? ` and ${A.bigLong(sn.reserve)} reservists` : ''} (IISS 2025).` : 'Has no standing armed forces of its own (IISS 2025).');
    if (sn.warheads) parts.push(`Holds an estimated ${M.n(sn.warheads)} nuclear warheads (FAS 2026).`);
    if (C.nato) parts.push(`Member of NATO since ${C.nato}.`);
    const meta = [C.reg, C.sub].filter(Boolean).map(A.esc).join(' · ');

    const sc = c.score ? M.score(inv, c.score.raw, inv.weights, 'log') : null;
    const scRank = sc ? (() => { const all = Object.values(inv.rows).filter(r => r.raw).map(r => M.score(inv, r.raw, inv.weights, 'log').v).filter(v => v != null).sort((a, b) => b - a); return { rank: all.findIndex(v => Math.abs(v - sc.v) < 1e-9) + 1, of: all.length }; })() : null;
    const st = (k, v, d, t) => v == null ? '' : M.stat(k, v, (d || '') + (t ? ' · ' + A.tierChip(t) : ''));
    const surf = c.eq ? ['carriers_eq', 'cruisers', 'destroyers', 'frigates', 'corvettes'].reduce((a, k) => a + (c.eq[k] || 0), 0) : null;
    const SECS = [['s-score', 'Power score'], ['s-bud', 'Budget'], ['s-people', 'People and land'], ['s-air', 'Air'], ['s-sea', 'Sea'], ['s-strat', 'Strategic'], ['s-ind', 'Industry'], ['s-intel', 'Intelligence'], ['s-conf', 'Conflict'], ['s-fb', 'Factbook']];
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <div class="ctitle"><div>
        <div class="kicker">${meta} ${M.pactChips(iso, true)}</div>
        <h1>${A.esc(c.name)}</h1>
        <p class="lede">${A.esc(parts.join(' ') || 'Few public figures exist for this place.')}</p>
      </div>
      <div class="row">
        <label class="sr" for="c-switch">Switch country</label>
        <select id="c-switch">${A.entOptions(iso)}</select>
        <button type="button" class="btn" id="c-cmp">${inCompare ? '✓ In comparison' : '+ Compare'}</button>
        <a class="btn ghost" href="../economics/#country-${iso.toLowerCase()}">Economics ↗</a>
        <a class="btn ghost" href="../demographics/#country-${iso.toLowerCase()}">Demographics ↗</a>
      </div></div>
      <div class="stats" style="margin-top:18px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">
        ${mx ? st('Military spending', M.usd(mx.v), mx.y + ', current US$') : ''}
        ${mg ? st('Share of GDP', M.pct(mg.v), String(mg.y)) : ''}
        ${st('Active personnel', sn.active != null ? A.big(sn.active) : null, 'IISS 2025')}
        ${st('Combat aircraft', sn.air_combat != null ? M.n(sn.air_combat) : null, 'in service, 2026')}
        ${st('Major warships', surf != null ? M.n(surf) : null, 'carriers, cruisers, destroyers, frigates, corvettes')}
        ${st('Submarines', sn.subs != null ? M.n(sn.subs) : null, 'all types')}
        ${sn.warheads ? st('Nuclear warheads', M.n(sn.warheads), 'FAS 2026') : ''}
        ${sc && sc.v != null ? st('Power score', sc.v.toFixed(1), `${M.ord(scRank.rank)} of ${scRank.of}, default weights`) : ''}
      </div>
      <p class="tiny muted" style="margin-top:10px">${A.tierChip('obs')} SIPRI spending via the World Bank. ${A.tierChip('est')} counts of people and equipment from expert compilations. ${A.tierChip('mod')} the power score. Each section names its sources.</p>
    </div></div>
    <nav class="subnav scroll" aria-label="Sections"><div class="wrap">${SECS.map(x => `<a href="#" data-go="${x[0]}">${x[1]}</a>`).join('')}</div></nav>

    <section class="band" id="s-score"><div class="wrap">
      <h2>Power score</h2>
      <p class="intro muted">This site’s own score (${A.tierChip('mod')}), from 0 to 100, with the default weights. Each part compares ${A.esc(c.name)} with the country that has the most of it, on a log scale. It counts what a country has, not how well it can use it. <a href="#rankings">Change the weights on the Rankings page</a>.</p>
      <div id="c-score"></div>
    </div></section>

    <section class="band sec" id="s-bud"><div class="wrap">
      <h2>Budget</h2>
      <div class="grid g2">
        <div><h3>Military spending</h3><div id="c-mx"></div><p class="cap">Current US dollars (${M.srcOf('milex_usd')}). Not adjusted for inflation, so long-run growth looks larger than it was.</p></div>
        <div><h3>Burden on the economy and the budget</h3><div id="c-gdp"></div><p class="cap">Military spending as a share of GDP and of government spending, % (${M.srcOf('milex_gdp')}).</p></div>
        <div><h3>Per person</h3><div id="c-pc"></div><p class="cap">Military spending per person, current US$ (SIPRI via the World Bank, UN population).</p></div>
        <div id="c-natobox"><h3>NATO’s own figures</h3><div id="c-nato"></div></div>
      </div>
    </div></section>

    <section class="band sec" id="s-people"><div class="wrap">
      <h2>People and land forces</h2>
      <div class="stats" id="c-pstats"></div>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>Armed forces over time</h3><div id="c-forces"></div><p class="cap">Armed forces personnel including paramilitary forces where they are trained and equipped like the military, 1985–2020 (IISS via the World Bank, ${A.tierChip('est')}). The World Bank stopped updating this series in 2020.</p></div>
        <div><h3>Share of the labour force</h3><div id="c-forceslf"></div><p class="cap">Armed forces personnel as a share of the labour force, % (IISS via the World Bank).</p></div>
      </div>
      <dl class="fbdl" id="c-pfb" style="margin-top:18px"></dl>
    </div></section>

    <section class="band sec" id="s-air"><div class="wrap">
      <h2>Air power</h2>
      <p class="intro muted">Military aircraft of every air arm (air force, navy, army and others) in service, on order and planned, from FlightGlobal’s World Air Forces 2027 directory (${A.tierChip('est')}).</p>
      <div class="grid g2">
        <div><h3>Fleet by role</h3><div id="c-aircat" class="widev"></div><p class="cap">Solid: in service. Light: on order or planned.</p></div>
        <div><h3>Where the combat aircraft come from</h3><div id="c-mix"></div>${M.mixKey()}<p class="cap">Share of combat aircraft in service by the country where the type was designed (licence-built aircraft count with the designer).</p><h3 style="margin-top:14px">Air arms</h3><div id="c-svc"></div></div>
      </div>
      <h3 style="margin-top:18px">Combat aircraft by type</h3>
      <div class="scroll"><table class="mini-table" id="c-combat"></table></div>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>Special-mission aircraft</h3><div id="c-special"></div></div>
        <div><h3>Tankers and helicopters</h3><div id="c-tank"></div></div>
      </div>
    </div></section>

    <section class="band sec" id="s-sea"><div class="wrap">
      <h2>Sea power</h2>
      <div class="grid g2">
        <div><h3>Fleet by ship type</h3><div id="c-fleet"></div><p class="cap">Wikipedia’s compilation of fleet sizes, mostly from IISS The Military Balance 2025 (${A.tierChip('est')}). Values marked ? are uncertain.</p></div>
        <div><h3>Submarines</h3><div id="c-subs"></div><p class="cap">By type, from Wikipedia’s list of submarine classes in service (${A.tierChip('est')}). SSBN: ballistic-missile; SSGN: cruise-missile; SSN: nuclear attack; SSK: diesel-electric or air-independent.</p></div>
      </div>
      <div id="c-cvbox" style="margin-top:18px"><h3>Aircraft carriers and amphibious assault ships</h3><div class="scroll"><table class="mini-table" id="c-cv"></table></div><p class="cap" id="c-cvcap"></p></div>
      <div id="c-merch" style="margin-top:14px"></div>
    </div></section>

    <section class="band sec" id="s-strat"><div class="wrap">
      <h2>Strategic forces and technology</h2>
      <div id="c-nuke"></div>
      <h3 style="margin-top:14px">Strategic capabilities</h3>
      <div class="capgrid" id="c-caps"></div>
      <p class="cap">See every country on the <a href="#tech">Technology page</a>. Each capability names its source there.</p>
      <dl class="fbdl" id="c-space" style="margin-top:14px"></dl>
    </div></section>

    <section class="band sec" id="s-ind"><div class="wrap">
      <h2>Industry and trade</h2>
      <div class="grid g2">
        <div><h3>Arms exports and imports</h3><div id="c-arms"></div><p class="cap">SIPRI trend-indicator values (TIV), millions. TIV measures the volume of major weapons transferred, priced by their military capability, not the money paid (${M.srcOf('arms_exp')}).</p></div>
        <div id="c-topbox"><h3>Arms companies</h3><div id="c-top"></div></div>
        <div><h3>Shipbuilding</h3><div id="c-ship"></div><p class="cap">Gross tonnage of ships completed each year (${M.srcOf('ship_gt')}).</p></div>
        <div><h3>Container ports</h3><div id="c-port"></div><p class="cap">Container port traffic, twenty-foot equivalent units (${M.srcOf('port_teu')}).</p></div>
      </div>
      <div id="c-minbox" style="margin-top:18px"><h3>Critical minerals</h3><div id="c-min"></div><p class="cap">Mine or refinery production in 2025 as a share of the world total, for minerals used in weapons, electronics and batteries (US Geological Survey, Mineral Commodity Summaries 2026, ${A.tierChip('obs')}; many figures are USGS estimates).</p></div>
    </div></section>

    <section class="band sec" id="s-intel"><div class="wrap">
      <h2>Intelligence</h2>
      <div id="c-intel"></div>
    </div></section>

    <section class="band sec" id="s-conf"><div class="wrap">
      <h2>Conflict</h2>
      <div class="grid g2">
        <div><h3>Deaths in organised violence on its territory</h3><div id="c-deaths"></div><p class="cap">UCDP best estimates, 1989–2025 (${A.tierChip('est')}): state-based armed conflict, fighting between non-state groups, and one-sided violence against civilians.</p></div>
        <div><h3>Armed conflicts since 1946</h3><div id="c-cf" style="max-height:420px;overflow:auto"></div><p class="cap">UCDP/PRIO Armed Conflict Dataset 26.1: conflicts with a government on at least one side and at least 25 battle deaths in a year, fought on this country’s territory, or abroad with this country as a main party or as a state that sent troops to support one side (a “secondary warring party” in UCDP’s terms). Red: years with 1,000 or more battle deaths (war).</p></div>
      </div>
    </div></section>

    <section class="band sec" id="s-fb"><div class="wrap">
      <h2>Factbook</h2>
      <p class="intro">From the final edition of the CIA World Factbook (public domain), which the CIA stopped publishing in February 2026. Most entries date from 2023–2025.</p>
      <dl class="fbdl" id="c-fb"></dl>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    const hide = id => { const e = $(id); if (e) e.hidden = true; };
    root.querySelectorAll('.subnav a').forEach(a => a.onclick = e => { e.preventDefault(); const t = root.querySelector('#' + a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); });
    $('c-switch').onchange = e => { location.hash = 'country-' + e.target.value.toLowerCase(); };
    $('c-cmp').onclick = () => {
      const i = A.compare.indexOf(iso);
      if (i >= 0) A.compare.splice(i, 1); else { A.compare.push(iso); if (A.compare.length > 8) A.compare.shift(); }
      A.saveCompare(); $('c-cmp').textContent = A.compare.includes(iso) ? '✓ In comparison' : '+ Compare';
      A.toast(A.compare.includes(iso) ? `${c.name} added to the comparison (${A.compare.length} of 8)` : `${c.name} removed from the comparison`);
    };
    const COLS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c7)'];
    function chart(id, inds, opt) {
      opt = opt || {};
      const el = $(id); if (!el) return false;
      const list = inds.filter(has);
      if (!list.length) { el.parentElement.hidden = true; return false; }
      const series = list.map((k, i) => ({ name: (opt.names || {})[k] || A.ind[k].label, color: (opt.colors || COLS)[i], pts: A.pts(s[k], opt.from), tierFn: () => A.tier(k) }));
      A.lineChart(el, Object.assign({ height: 250, series, endLabels: list.length > 1, fmt: M.fmtAx(list[0]), zones: false }, opt.chart || {}));
      return true;
    }
    const fbList = (el, keys) => { const fb = c.fb || {}; const got = keys.filter(k => fb[k[0]]); if (!got.length) { el.hidden = true; return; } el.innerHTML = got.map(k => `<div><dt>${A.esc(k[1])}</dt><dd>${A.esc(fb[k[0]])}</dd></div>`).join(''); };

    // ---- power score
    if (sc && sc.v != null) {
      $('c-score').innerHTML = `<div class="bars">${inv.comp.map(p => { const v = sc.parts[p.id], raw = c.score.raw[p.id]; return `<div class="br"><span class="n" title="${A.esc(p.what)}">${A.esc(p.label)}</span><span class="t"><b style="width:${v == null ? 0 : Math.max(1, v).toFixed(1)}%;background:${M.PARTCOL[p.id]}"></b></span><span class="v">${v == null ? '–' : v.toFixed(0)}</span></div>`; }).join('')}</div>
        <p class="cap">${inv.comp.map(p => { const raw = c.score.raw[p.id]; return `${A.esc(p.label)}: ${raw == null ? 'no data' : A.esc(p.id === 'spend' ? M.usd(raw) : p.id === 'reach' ? raw + ' of ' + inv.caps + ' capabilities' : p.id === 'industry' ? M.n(raw) + ' TIV (2021–2025)' : M.n(raw))}`; }).join(' · ')}. Overall: <b>${sc.v.toFixed(1)}</b>, ${M.ord(scRank.rank)} of ${scRank.of} countries.</p>`;
    } else hide('s-score');

    // ---- budget
    const okMx = chart('c-mx', ['milex_usd'], {});
    chart('c-gdp', ['milex_gdp', 'milex_gov'], { names: { milex_gdp: '% of GDP', milex_gov: '% of budget' }, chart: { refLines: C.nato ? [{ v: 2, label: 'NATO 2% guideline' }] : [] } });
    chart('c-pc', ['milex_pc'], {});
    if (c.nato) {
      const yrs = ['2014', '2023', '2024', '2025', '2026'];
      $('c-nato').innerHTML = `<table class="mini-table"><thead><tr><th>Year</th>${yrs.map(y => `<th class="n">${y}${+y >= 2025 ? 'e' : ''}</th>`).join('')}</tr></thead><tbody>
        <tr><td>Core defence spending, % of GDP</td>${yrs.map(y => `<td class="n">${c.nato.gdp[y] != null ? M.pct(c.nato.gdp[y], 2) : '–'}</td>`).join('')}</tr>
        <tr><td>Share spent on equipment, %</td>${yrs.map(y => `<td class="n">${c.nato.eq[y] != null ? M.pct(c.nato.eq[y]) : '–'}</td>`).join('')}</tr></tbody></table>
        <p class="cap">NATO, Defence Expenditure of NATO Countries (2014–2026), July 2026 (${A.tierChip('obs')}; e = NATO estimate). Joined NATO in ${c.nato.join}. Guidelines: 2% of GDP (2014) and 20% on equipment; at the 2025 Hague summit allies agreed to spend 5% of GDP by 2035: 3.5% on core defence and 1.5% on defence- and security-related items. NATO’s definition differs from SIPRI’s, so the figures differ slightly.</p>`;
    } else hide('c-natobox');
    if (!okMx) hide('s-bud');

    // ---- people and land
    const ps = [
      sn.active != null ? M.stat('Active', A.big(sn.active), 'IISS 2025 · ' + A.tierChip('est')) : '',
      sn.reserve ? M.stat('Reserve', A.big(sn.reserve), 'IISS 2025') : '',
      sn.para ? M.stat('Paramilitary', A.big(sn.para), 'IISS 2025') : '',
      sn.active_pk != null ? M.stat('Active per 1,000 people', sn.active_pk.toFixed(1), 'IISS and UN population') : '',
      c.eq && c.eq.tanks != null ? M.stat('Tanks', M.n(c.eq.tanks) + ((c.equnc || []).includes('tanks') ? '?' : ''), 'Wikipedia compilation · ' + A.tierChip('est')) : '',
      c.eq && c.eq.attack_heli_eq != null ? M.stat('Attack helicopters', M.n(c.eq.attack_heli_eq), 'Wikipedia compilation') : ''
    ].filter(Boolean);
    $('c-pstats').innerHTML = ps.join('');
    const okF = chart('c-forces', ['forces'], {});
    chart('c-forceslf', ['forces_lf'], {});
    fbList($('c-pfb'), [['forces', 'Military and security forces'], ['pers', 'Personnel strengths'], ['service', 'Service age and obligation'], ['equip', 'Equipment inventories and acquisitions'], ['deploy', 'Deployments']]);
    if (!ps.length && !okF && !(c.fb && (c.fb.forces || c.fb.pers))) hide('s-people');

    // ---- air
    if (c.air) {
      const a = c.air, mxA = Math.max(...a.act.map((v, i) => v + a.ord[i] + a.plan[i]), 1);
      $('c-aircat').innerHTML = `<div class="bars">${AIRCAT.map((n, i) => `<div class="br"><span class="n">${n}</span><span class="t" style="display:flex"><b style="width:${(a.act[i] / mxA * 100).toFixed(1)}%;border-radius:0"></b><b style="width:${((a.ord[i] + a.plan[i]) / mxA * 100).toFixed(1)}%;opacity:.35;border-radius:0 4px 4px 0"></b></span><span class="v">${M.n(a.act[i])}${a.ord[i] + a.plan[i] ? `<small class="muted"> +${M.n(a.ord[i] + a.plan[i])}</small>` : ''}</span></div>`).join('')}</div>`;
      $('c-mix').innerHTML = M.mixBar(a.mix || {}, 'Combat aircraft by origin') || '<p class="muted small">No combat aircraft.</p>';
      $('c-svc').innerHTML = a.svc.length ? `<ul class="small" style="margin:0;padding-left:18px">${a.svc.map(x => `<li>${A.esc(x[0])}: <b>${M.n(x[1])}</b></li>`).join('')}</ul>` : '';
      if (a.combat.length) $('c-combat').innerHTML = `<thead><tr><th>Type</th><th class="n">In service</th><th class="n">On order</th><th class="n">Planned</th><th>Designed in</th></tr></thead><tbody>${a.combat.map(t => `<tr><td>${A.esc(t[0])}</td><td class="n">${M.n(t[1])}</td><td class="n">${t[2] ? M.n(t[2]) : ''}</td><td class="n">${t[3] ? M.n(t[3]) : ''}</td><td class="small"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${M.ORIGIN[t[4]].color};margin-right:6px"></i>${A.esc(M.ORIGIN[t[4]].label)}</td></tr>`).join('')}</tbody>`;
      else $('c-combat').outerHTML = '<p class="muted small">No combat aircraft listed.</p>';
      const tagList = t => (t.match(/\(([A-Za-z]+)\)/g) || []).map(x => x.slice(1, -1)).filter(x => TAGS.includes(x));
      $('c-special').innerHTML = a.special.length ? `<ul class="small" style="margin:0;padding-left:18px">${a.special.map(t => `<li>${A.esc(t[0].replace(/\s*\([A-Za-z]+\)/g, ''))}: <b>${M.n(t[1])}</b>${t[2] || t[3] ? ` <span class="muted">+${M.n((t[2] || 0) + (t[3] || 0))} ordered or planned</span>` : ''} ${tagList(t[0]).map(g => `<span class="rolechip">${A.esc(TAGNAME[g])}</span>`).join('')}</li>`).join('')}</ul>` : '<p class="muted small">None listed.</p>';
      $('c-tank').innerHTML = (a.tanker.length ? `<p class="small" style="margin:0 0 6px"><b>Tankers:</b> ${a.tanker.map(t => `${A.esc(t[0])} ${M.n(t[1])}${t[2] || t[3] ? ` (+${M.n((t[2] || 0) + (t[3] || 0))})` : ''}`).join(', ')}</p>` : '<p class="small muted">No air-to-air refuelling tankers listed.</p>') +
        (a.heli.length ? `<p class="small" style="margin:0"><b>Most numerous helicopters:</b> ${a.heli.map(t => `${A.esc(t[0])} ${M.n(t[1])}`).join(', ')}</p>` : '');
    } else hide('s-air');

    // ---- sea
    const eq = c.eq || {}, unc = new Set(c.equnc || []);
    const fl = [['carriers_eq', 'Aircraft carriers'], ['amphib', 'Amphibious assault ships'], ['cruisers', 'Cruisers'], ['destroyers', 'Destroyers'], ['frigates', 'Frigates'], ['corvettes', 'Corvettes'], ['subs_nuc_eq', 'Nuclear submarines'], ['subs_conv_eq', 'Other submarines']].filter(k => eq[k[0]] != null);
    if (fl.some(k => eq[k[0]] > 0)) {
      const mxS = Math.max(...fl.map(k => eq[k[0]]), 1);
      $('c-fleet').innerHTML = A.barsHTML(fl.map(k => ({ name: k[1], v: eq[k[0]] })), { max: mxS, fmt: (v, r) => M.n(v) + (unc.has(fl.find(k => k[1] === r.name)[0]) ? '?' : '') });
    } else $('c-fleet').innerHTML = '<p class="muted small">No major warships listed.</p>';
    if (c.subs) {
      const S = c.subs;
      $('c-subs').innerHTML = `<table class="mini-table"><tbody>${[['ssbn', 'Ballistic-missile (SSBN)'], ['ssgn', 'Cruise-missile (SSGN)'], ['ssn', 'Nuclear attack (SSN)'], ['ssk', 'Diesel-electric (SSK)'], ['midget', 'Midget']].filter(k => S[k[0]] != null).map(k => `<tr><td>${k[1]}</td><td class="n"><b>${M.n(S[k[0]])}</b></td></tr>`).join('')}</tbody></table>${S.note ? `<p class="cap">${A.esc(S.note)}</p>` : ''}`;
    } else $('c-subs').innerHTML = '<p class="muted small">No submarines listed.</p>';
    if (c.cv && c.cv.length) {
      const KIND = { large: 'Carrier (catapult or ski-jump)', light: 'Carrier (jump jets)', amphib: 'Amphibious or helicopter carrier' };
      $('c-cv').innerHTML = `<thead><tr><th>Ship</th><th>Class</th><th>Kind</th><th class="n">Tonnes</th><th>Propulsion</th><th>Launch</th><th class="n">Since</th></tr></thead><tbody>${c.cv.map(v => `<tr><td>${A.esc(v.name)}</td><td>${A.esc(v.cls)}</td><td class="small">${A.esc(KIND[v.cat] || v.kind)}</td><td class="n">${v.tons ? M.n(v.tons) : '–'}</td><td class="small">${A.esc(v.prop)}</td><td class="small">${A.esc(v.launch)}</td><td class="n">${A.esc(v.since)}</td></tr>`).join('')}</tbody>`;
      const cr = c.carr || {};
      const pipe = [['trials', 'on sea trials'], ['fitting', 'fitting out'], ['building', 'under construction'], ['ordered', 'ordered'], ['planned', 'planned']].filter(k => cr[k[0]]).map(k => `${cr[k[0]]} ${k[1]}`);
      $('c-cvcap').innerHTML = `Wikipedia, List of aircraft carriers in service (${A.tierChip('est')}), full-load tonnes.${pipe.length ? ' In the pipeline: ' + A.esc(pipe.join(', ')) + '.' : ''}`;
    } else hide('c-cvbox');
    const fb = c.fb || {};
    $('c-merch').innerHTML = fb.merchant ? `<p class="small"><b>Merchant fleet:</b> ${A.esc(fb.merchant)} ships of 1,000 gross tonnes or more under its flag${fb.merchant_types ? ` (${A.esc(fb.merchant_types)})` : ''}. Merchant ships carry military supplies in wartime; many fly flags of convenience and belong to owners abroad (CIA World Factbook).</p>` : '';
    if (!fl.length && !c.subs && !c.cv && !fb.merchant) hide('s-sea');

    // ---- strategic
    const T = await M.tech();
    if (c.nuke) {
      const n = c.nuke;
      const segs = [['strat', 'Deployed strategic', 'var(--c8)'], ['nonstrat', 'Deployed non-strategic', 'var(--c2)'], ['reserve', 'Reserve or non-deployed', 'var(--c4)']].filter(k => n[k[0]]);
      const retired = n.total - n.stockpile;
      $('c-nuke').innerHTML = `<h3>Nuclear warheads</h3><div class="stats">${M.stat('Total inventory', M.n(n.total), 'FAS estimate, 2026 · ' + A.tierChip('est'))}${M.stat('Military stockpile', M.n(n.stockpile), 'available for use')}${segs.map(k => M.stat(k[1], M.n(n[k[0]]), '')).join('')}${retired > 0 ? M.stat('Retired, awaiting dismantlement', M.n(retired), '') : ''}</div>
        <p class="cap">Federation of American Scientists, Status of World Nuclear Forces 2026. Governments publish little about their arsenals; these are informed estimates with large margins for China, India, Pakistan, Israel and North Korea.</p>`;
    } else if (c.formercaps && c.formercaps.nuke) $('c-nuke').innerHTML = `<p class="note">Former nuclear weapons state: ${A.esc(c.formercaps.nuke)}.</p>`;
    $('c-caps').innerHTML = T.clubs.map(k => {
      const on = (c.caps || {})[k.id], was = (c.formercaps || {})[k.id];
      return `<div class="cap1${on ? ' on' : was ? ' was' : ''}"><span class="mk" aria-hidden="true">${on ? '✓' : was ? '↺' : ''}</span><div><b>${A.esc(k.name)}</b><small>${on ? A.esc([on[0], on[1]].filter(Boolean).join(', ')) : was ? 'Formerly: ' + A.esc(was) : 'No'}</small></div></div>`;
    }).join('');
    fbList($('c-space'), [['space_agency', 'Space agency'], ['space', 'Space programme'], ['space_sites', 'Launch sites']]);

    // ---- industry
    const okArms = chart('c-arms', ['arms_exp', 'arms_imp'], { names: { arms_exp: 'Exports', arms_imp: 'Imports' }, colors: ['var(--c6)', 'var(--c2)'] });
    if (c.top100agg) {
      const g = c.top100agg;
      $('c-top').innerHTML = `<p class="small">${g.n} of the world’s 100 largest arms companies are based in ${A.esc(c.name)}. Their arms sales totalled <b>$${(g.rev / 1000).toFixed(1)} bn</b> in 2025 (SIPRI Arms Industry Database, ${A.tierChip('obs')}).</p>` +
        (c.top100 ? `<table class="mini-table"><thead><tr><th class="n">Rank</th><th>Company</th><th class="n">Arms sales, $ bn</th><th class="n">Share of its revenue</th></tr></thead><tbody>${c.top100.map(t => `<tr><td class="n">${t.rank}</td><td>${A.esc(t.co)}</td><td class="n">${(t.rev / 1000).toFixed(1)}</td><td class="n">${t.share != null ? t.share + '%' : '–'}</td></tr>`).join('')}</tbody></table><p class="cap">Companies in the global top 25 are listed by name; see the <a href="#industry">Industry page</a> for the rest.</p>` : '');
    } else hide('c-topbox');
    const okShip = chart('c-ship', ['ship_gt'], {});
    chart('c-port', ['port_teu'], {});
    if (c.minerals && c.minerals.length) {
      $('c-min').innerHTML = A.barsHTML(c.minerals.map(m => ({ name: M.minName(m[0]), v: Math.min(100, m[2]) })), { max: 100, fmt: (v, r) => v.toFixed(v < 1 ? 1 : 0) + '%' });
    } else hide('c-minbox');
    if (!okArms && !c.top100agg && !okShip && !(c.minerals && c.minerals.length) && !has('port_teu')) hide('s-ind');

    // ---- intelligence
    if (c.intel) {
      $('c-intel').innerHTML = `<div>${c.intel.map(M.agencyHTML).join('')}</div>` +
        (c.ibud ? `<h3 style="margin-top:16px">Published budgets</h3><ul class="small">${c.ibud.map(b => `<li><b>${A.esc(b.what)}</b>, ${A.esc(b.year)}: ${A.esc(b.cur)} ${(b.amount / 1e9).toFixed(2)} bn${b.note ? ` <span class="muted">(${A.esc(b.note)})</span>` : ''} · <a href="${A.esc(b.url)}" target="_blank" rel="noopener">${A.esc(b.src)}</a></li>`).join('')}</ul>` : '') +
        `<p class="cap">Main agencies; names checked against Wikipedia’s List of intelligence agencies in December 2026, with this site’s own one-line summaries. Roles are simplified. Most governments publish no intelligence budget.</p>`;
    } else $('c-intel').innerHTML = `<p class="muted">The explorer lists the main agencies of 45 countries, mostly those with large militaries or well-documented services; ${A.esc(c.name)} is not among them. See <a href="https://en.wikipedia.org/wiki/List_of_intelligence_agencies" target="_blank" rel="noopener">Wikipedia’s list of intelligence agencies</a>.</p>`;

    // ---- conflict
    if (c.ucdp && c.ucdp.v.some(v => v[0] + v[1] + v[2] > 0)) {
      const yy = i => c.ucdp.y0 + i;
      A.lineChart($('c-deaths'), {
        height: 260, zones: false, endLabels: true, fmt: v => A.big(v),
        series: [['State-based conflict', 0, 'var(--c8)'], ['Non-state fighting', 1, 'var(--c4)'], ['One-sided violence', 2, 'var(--c7)']].map(([n, k, col]) => ({ name: n, color: col, tier: 'est', pts: c.ucdp.v.map((v, i) => [yy(i), v[k]]) }))
      });
    } else $('c-deaths').innerHTML = '<p class="muted small">UCDP records no deaths in organised violence here since 1989.</p>';
    const cf = (c.cf || []).map(id => CF.list.find(x => x.id === id)).filter(Boolean).sort((a, b) => b.last - a.last || b.y0 - a.y0);
    $('c-cf').innerHTML = cf.length ? cf.map(x => confHTML(x, iso)).join('') : '<p class="muted small">No armed conflict involving this country is recorded since 1946.</p>';

    // ---- factbook
    fbList($('c-fb'), [['note', 'Military note'], ['terror', 'Terrorist groups present'], ['disputes', 'International disputes']]);
    if ($('c-fb').hidden) hide('s-fb');

    root.querySelectorAll('section .grid').forEach(g => { if (![...g.children].some(ch => !ch.hidden)) g.hidden = true; });
    root.querySelectorAll('.subnav a').forEach(a => { const t = root.querySelector('#' + a.dataset.go); if (!t || t.hidden) a.hidden = true; });
  };

  /* one conflict as a card: name, sides, years, deaths */
  function confHTML(x, iso) {
    const name = x.terr ? `${x.loc}: ${x.terr}` : x.loc;
    const sides = [x.a, x.b].filter(Boolean).join(' vs ');
    const role = x.isos.includes(iso) ? '' : (x.pa || []).includes(iso) ? ' · as a main party, abroad' : (x.su || []).includes(iso) ? ' · sent troops to support a side' : '';
    const war = x.span.some(s => s[2]);
    const t0 = 1946, t1 = 2025, w = t1 - t0 + 1;
    return `<div class="conf t${x.t}"><h4>${A.esc(name)}</h4><p>${A.esc(M.typeName[x.t])}, over ${A.esc(CF_INC[x.inc] || '')}${role} · ${A.esc(M.spanText(x.span))}${x.d ? ` · ${M.n(x.d)} battle deaths since 1989` : ''}${war ? ' · reached war level' : ''}</p>${sides ? `<p class="tiny">${A.esc(sides)}${x.sup ? ` · supporters: ${A.esc(x.sup)}` : ''}</p>` : ''}
      <div class="spans" aria-hidden="true">${x.span.map(s => `<b class="${s[2] ? 'w' : ''}" style="left:${((s[0] - t0) / w * 100).toFixed(2)}%;width:${((s[1] - s[0] + 1) / w * 100).toFixed(2)}%"></b>`).join('')}</div></div>`;
  }
  const CF_INC = { 1: 'territory', 2: 'government', 3: 'territory and government' };
  A.M.confHTML = confHTML;
})(window.A);
