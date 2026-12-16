/* Military & Security explorer: topic pages (forces, technology, budgets, industry, intelligence, conflict) and sources */
(function (A) {
  const M = A.M, d3 = window.d3;
  const P = A.PAGES = {};
  const link = iso => A.ents[iso] ? `<a href="#country-${iso.toLowerCase()}">${A.esc(A.name(iso))}</a>` : A.esc(iso);
  const hero = (h, lede, extra) => `<div class="hero band"><div class="wrap"><h1>${h}</h1><p class="lede muted">${lede}</p>${extra || ''}</div></div>`;
  const band = (h, intro, body, id, first) => `<div class="band${first ? '' : ' sec'}"${id ? ` id="${id}"` : ''}><div class="wrap">${h ? `<h2>${h}</h2>` : ''}${intro ? `<p class="intro">${intro}</p>` : ''}${body}</div></div>`;
  const bars = (rows, f, o) => A.barsHTML(rows, Object.assign({ fmt: f }, o || {}));
  const sumA = a => (a || []).reduce((x, y) => x + (y || 0), 0);
  const seg = (id, opts, cur) => `<div class="seg" role="group" id="${id}">${opts.map(o => `<button type="button" data-v="${o[0]}" aria-pressed="${o[0] === cur}">${A.esc(o[1])}</button>`).join('')}</div>`;
  const bindSeg = (root, id, fn) => root.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => { root.querySelectorAll('#' + id + ' button').forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v); });
  const invRows = inv => Object.entries(inv.rows).filter(([i]) => A.ents[i]).map(([iso, r]) => Object.assign({ iso, name: A.name(iso) }, r));

  /* ======================= Forces ======================= */
  P.forces = async function (root) {
    const inv = await M.inv();
    const R = invRows(inv);
    const tab = ['air', 'sea', 'land'].includes(A.qs.tab) ? A.qs.tab : 'air';
    root.innerHTML = hero('Forces', 'The people, aircraft, ships and tanks of every armed force, from FlightGlobal’s World Air Forces 2027, IISS The Military Balance 2025 and Wikipedia’s compilations of fleets. These are expert counts from open sources (' + A.tierChip('est') + '): they differ between publications and say nothing about readiness or quality.',
      `<div style="margin-top:14px">${seg('f-tab', [['air', 'Air forces'], ['sea', 'Navies'], ['land', 'People and land forces']], tab)}</div>`) + '<div id="f-body"></div>';
    const $ = id => root.querySelector('#' + id);
    const AIRCOLS = ['Combat', 'Special mission', 'Tankers', 'Transport', 'Helicopters', 'Trainers'];
    async function draw(t) {
      A.setQS({ tab: t === 'air' ? null : t });
      const body = $('f-body');
      if (t === 'air') {
        const ar = R.filter(r => r.air).map(r => Object.assign(r, { tot: sumA(r.air), ord: sumA(r.ao) })).sort((a, b) => b.tot - a.tot);
        const W = ar.reduce((a, r) => a + r.air[0], 0), usa = ar.find(r => r.iso === 'USA');
        const stl = ar.filter(r => r.st > 0).sort((a, b) => b.st - a.st), stT = stl.reduce((a, r) => a + r.st, 0);
        const tk = ar.reduce((a, r) => a + r.air[2], 0);
        const mixW = {}; ar.forEach(r => Object.entries(r.mix || {}).forEach(([k, v]) => mixW[k] = (mixW[k] || 0) + v));
        body.innerHTML = band('', '', `<div class="stats wide">${M.stat('Military aircraft in service', M.n(ar.reduce((a, r) => a + r.tot, 0)), `${ar.length} countries`)}${M.stat('Combat aircraft', M.n(W), `the United States has ${Math.round(usa.air[0] / W * 100)}%`)}${M.stat('Stealth fighters', M.n(stT), `in ${stl.length} countries; the ${stl[0].iso === 'USA' ? 'United States' : stl[0].name} has ${Math.round(stl[0].st / stT * 100)}%`)}${M.stat('Tankers', M.n(tk), `the United States has ${Math.round(usa.air[2] / tk * 100)}%`)}</div>
          <h3 style="margin-top:18px">Where the world’s combat aircraft were designed</h3>${M.mixBar(mixW, 'World')}${M.mixKey()}`, null, true) +
          band('The 40 largest air forces', 'All military air arms of a country together (air force, navy, army, marines, others), aircraft in service. The bar shows where its combat aircraft were designed.',
            `<div class="tablewrap"><table class="rank"><thead><tr><th class="n">#</th><th>Country</th>${AIRCOLS.map(c => `<th class="n">${c}</th>`).join('')}<th class="n">Total</th><th class="n">On order or planned</th><th style="min-width:120px">Combat aircraft by origin</th></tr></thead><tbody>${ar.slice(0, 40).map((r, i) => `<tr class="click" data-iso="${r.iso}"><td class="n">${i + 1}</td><td>${A.esc(r.name)}</td>${r.air.map(v => `<td class="n">${M.n(v)}</td>`).join('')}<td class="n"><b>${M.n(r.tot)}</b></td><td class="n">${r.ord ? M.n(r.ord) : ''}</td><td>${M.mixBar(r.mix || {}, r.name)}</td></tr>`).join('')}</tbody></table></div><p class="cap">FlightGlobal, World Air Forces 2027 (Cirium fleets data). ${A.srcLinks(['waf'])}.</p>`) +
          band('Stealth fighters', 'Fifth-generation fighters in service: F-22 and F-35 (United States), J-20 and J-35 (China) and Su-57 (Russia).', bars(stl.slice(0, 20).map(r => ({ name: r.name, iso: r.iso, v: r.st })), M.n) + '<p class="cap">FlightGlobal World Air Forces 2027.</p>');
      } else if (t === 'sea') {
        const nv = R.filter(r => r.nv && sumA(r.nv.slice(0, 7)) + (r.subt || 0) > 0).map(r => Object.assign(r, { maj: sumA(r.nv.slice(0, 7)) })).sort((a, b) => b.maj - a.maj || (b.subt || 0) - (a.subt || 0));
        const T = await M.tech();
        const cols = ['Carriers', 'Jump-jet carriers', 'Amphibious and helicopter carriers', 'Cruisers', 'Destroyers', 'Frigates', 'Corvettes'];
        body.innerHTML = band('The 40 largest navies', 'Warships in service, ordered by major warships (carriers, cruisers, destroyers, frigates and corvettes). Carriers are counted from Wikipedia’s list of carriers; the other surface ships from Wikipedia’s compilation of fleet sizes, mostly IISS 2025; submarines from its list of submarine classes in service. Patrol boats, mine warfare and support ships are not counted.',
          `<div class="tablewrap"><table class="rank"><thead><tr><th class="n">#</th><th>Country</th>${cols.map(c => `<th class="n" style="white-space:normal;min-width:70px">${c}</th>`).join('')}<th class="n">Major warships</th><th class="n">SSBN</th><th class="n">SSGN + SSN</th><th class="n">SSK</th><th class="n">Submarines</th></tr></thead><tbody>${nv.slice(0, 40).map((r, i) => `<tr class="click" data-iso="${r.iso}"><td class="n">${i + 1}</td><td>${A.esc(r.name)}</td>${r.nv.slice(0, 7).map(v => `<td class="n">${v ? M.n(v) : '<span class="muted">0</span>'}</td>`).join('')}<td class="n"><b>${M.n(r.maj)}</b></td>${r.sub ? `<td class="n">${r.sub[0] || ''}</td><td class="n">${(r.sub[1] || 0) + (r.sub[2] || 0) || ''}</td><td class="n">${r.sub[3] || ''}</td>` : '<td></td><td></td><td></td>'}<td class="n"><b>${r.subt ? M.n(r.subt) : ''}</b></td></tr>`).join('')}</tbody></table></div><p class="cap">${A.srcLinks(['wikieq', 'wikisub', 'wikicv'])}. SSBN: ballistic-missile submarines; SSGN and SSN: nuclear-powered cruise-missile and attack submarines; SSK: diesel-electric and air-independent submarines.</p>`, null, true) +
          band('Destroyers and cruisers', 'Large surface combatants that carry long-range missiles and air defences.', bars(nv.map(r => ({ name: r.name, iso: r.iso, v: (r.nv[3] || 0) + (r.nv[4] || 0) })).filter(r => r.v).sort((a, b) => b.v - a.v).slice(0, 15), M.n)) +
          band('Carriers in service', 'Every aircraft carrier and amphibious assault ship with a flight deck, largest first.', carrierTable(T.cv));
      } else {
        const [apk, tkm] = await Promise.all([M.loadMap('active_pk'), M.loadMap('tanks')]);
        const pr = R.filter(r => r.p && r.p[0]).sort((a, b) => b.p[0] - a.p[0]);
        const tot = pr.reduce((a, r) => a + r.p[0], 0);
        const pk = A.isoList.map(i => ({ iso: i, name: A.name(i), r: A.mval(apk, i, apk.y1) })).filter(x => x.r && x.r.v > 0).sort((a, b) => b.r.v - a.r.v);
        body.innerHTML = band('', '', `<div class="stats wide">${M.stat('Active military personnel', A.big(tot), `${pr.length} countries (IISS 2025)`)}${M.stat('Largest', pr[0].name, A.big(pr[0].p[0]) + ' active')}${M.stat('Reservists', A.big(pr.reduce((a, r) => a + (r.p[1] || 0), 0)), 'all countries')}${M.stat('Paramilitary', A.big(pr.reduce((a, r) => a + (r.p[2] || 0), 0)), 'border guards, gendarmes, militias')}</div>`, null, true) +
          `<div class="band sec"><div class="wrap"><div class="grid g2">
            <div><h2>Largest armed forces</h2><p class="intro">Active personnel, IISS The Military Balance 2025 via Wikipedia.</p>${bars(pr.slice(0, 25).map(r => ({ name: r.name, iso: r.iso, v: r.p[0] })), v => A.big(v))}</div>
            <div><h2>Most people in uniform for their size</h2><p class="intro">Active personnel per 1,000 people (IISS 2025 and UN population).</p>${bars(pk.slice(0, 25).map(x => ({ name: x.name, iso: x.iso, v: x.r.v })), v => v.toFixed(1))}</div>
          </div></div></div>` +
          band('Tanks', 'Main battle tanks in active service, Wikipedia’s compilation (mostly IISS; around 2020–2025). Countries keep many more in storage.', bars(A.isoList.map(i => ({ iso: i, name: A.name(i), r: A.mval(tkm, i, tkm.y1) })).filter(x => x.r && x.r.v > 0).sort((a, b) => b.r.v - a.r.v).slice(0, 20).map(x => ({ name: x.name, iso: x.iso, v: x.r.v })), M.n) + `<p class="cap">${A.srcLinks(['wikieq'])}.</p>`);
      }
      A.bindIsoLinks(body);
    }
    bindSeg(root, 'f-tab', draw);
    await draw(tab);
  };
  function carrierTable(cv) {
    const KIND = { large: 'Catapult or ski-jump carrier', light: 'Jump-jet carrier', amphib: 'Amphibious or helicopter carrier' };
    const rows = cv.slice().sort((a, b) => (b.tons || 0) - (a.tons || 0));
    return `<div class="tablewrap"><table><thead><tr><th>Ship</th><th>Country</th><th>Kind</th><th class="n">Tonnes</th><th>Propulsion</th><th class="n">In service since</th></tr></thead><tbody>${rows.map(v => `<tr><td>${A.esc(v.name)} <small class="muted">${A.esc(v.cls)} class</small></td><td>${link(v.iso)}</td><td class="small">${A.esc(KIND[v.cat])}</td><td class="n">${v.tons ? M.n(v.tons) : '–'}</td><td class="small">${A.esc(v.prop)}</td><td class="n">${A.esc(v.since)}</td></tr>`).join('')}</tbody></table></div><p class="cap">${A.srcLinks(['wikicv'])}. Full-load displacement. Ships on trials or in refit are listed where Wikipedia lists them as commissioned.</p>`;
  }

  /* ======================= Technology ======================= */
  P.tech = async function (root) {
    const [T, inv] = await Promise.all([M.tech(), M.inv()]);
    const SHORT = { nuke: 'Nuclear weapons', ssbn: 'Missile subs', ssn: 'Nuclear attack subs', carrier: 'Jet carriers', stealth: 'Stealth fighters', bomber: 'Long-range bombers', tanker: 'Tankers', aew: 'Early warning', launch: 'Space launch', asat: 'Anti-satellite', milsat: 'Military satellites' };
    const isos = Object.keys(inv.rows).filter(i => A.ents[i] && (inv.rows[i].caps || []).length).sort((a, b) => inv.rows[b].caps.length - inv.rows[a].caps.length || (inv.rows[b].mx || 0) - (inv.rows[a].mx || 0));
    const formerIsos = new Set(); T.clubs.forEach(k => Object.keys(k.former || {}).forEach(i => formerIsos.add(i)));
    formerIsos.forEach(i => { if (!isos.includes(i) && A.ents[i]) isos.push(i); });
    const N = T.nuke, nIsos = Object.keys(N).sort((a, b) => N[b].total - N[a].total), nMax = N[nIsos[0]].total, nTot = nIsos.reduce((a, i) => a + N[i].total, 0);
    const nSeg = [['strat', 'Deployed strategic', 'var(--c8)'], ['nonstrat', 'Deployed non-strategic', 'var(--c2)'], ['reserve', 'Reserve or non-deployed', 'var(--c4)'], ['ret', 'Retired, awaiting dismantlement', 'light-dark(#9aa7b1,#5d6b75)']];
    root.innerHTML = hero('Strategic technology', 'A handful of capabilities separate global military powers from the rest: nuclear weapons and the submarines that hide them, carriers that launch jets, stealth fighters, bombers, tankers, airborne radar and a foothold in space. This page shows who has each one and since when. Owning a capability says nothing about how many or how good.') +
      band('Who has what', `Countries with at least one of the ${T.clubs.length} capabilities, ordered by how many they have. A year is when the country first had it, where that is well documented; ✓ means it has it today; ↺ means it had it and gave it up. Click a country for its profile.`,
        `<div class="tablewrap"><table class="capmx"><thead><tr><th>Country</th>${T.clubs.map(k => `<th title="${A.esc(k.desc)}">${A.esc(SHORT[k.id] || k.name)}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${isos.map(i => `<tr class="click" data-iso="${i}"><td>${A.esc(A.name(i))}</td>${T.clubs.map(k => { const m = k.members[i], f = (k.former || {})[i]; return m ? `<td class="y" title="${A.esc(m[1] || '')}">${m[0] || '✓'}</td>` : f ? `<td class="y was" title="${A.esc(f)}">↺</td>` : '<td class="muted">·</td>'; }).join('')}<td class="n"><b>${(inv.rows[i] && inv.rows[i].caps || []).length}</b></td></tr>`).join('')}</tbody></table></div>`, null, true) +
      band('Nuclear weapons', `Estimated warheads in 2026. ${['', '', '', '', '', '', '', '', '', 'Nine', 'Ten'][nIsos.length] || nIsos.length} countries hold about ${M.n(Math.round(nTot / 100) * 100)} warheads; Russia and the United States hold ${Math.round((N.RUS.total + N.USA.total) / nTot * 100)}% of them. Governments publish few numbers, so these are the Federation of American Scientists’ estimates (${A.tierChip('est')}).`,
        `<div class="mixkey">${nSeg.map(s => `<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join('')}</div>
        <div style="display:grid;grid-template-columns:minmax(90px,18%) minmax(0,1fr) 4.5em;gap:8px 12px;align-items:center">${nIsos.map(i => { const n = Object.assign({ ret: N[i].total - N[i].stockpile }, N[i]); return `<span class="small">${link(i)}</span><div class="mix" style="height:18px;background:transparent">${nSeg.map(s => n[s[0]] ? `<b title="${A.esc(s[1] + ': ' + M.n(n[s[0]]))}" style="width:${(n[s[0]] / nMax * 100).toFixed(2)}%;background:${s[2]}"></b>` : '').join('')}</div><span class="small" style="text-align:right;font-weight:700">${M.n(n.total)}</span>`; }).join('')}</div>
        <p class="cap">${A.srcLinks(['fas'])}. Israel has never confirmed that it has nuclear weapons. South Africa built six weapons and dismantled them by 1991; Ukraine, Kazakhstan and Belarus gave up Soviet weapons on their soil in the 1990s.</p>`) +
      band('Joining the clubs', 'When each country first tested a nuclear weapon, put a satellite into orbit on its own rocket, or destroyed a satellite in a weapons test.',
        `<div class="grid g3">${['nuke', 'launch', 'asat'].map(id => { const k = T.clubs.find(x => x.id === id); const ms = Object.entries(k.members).sort((a, b) => (a[1][0] || 9999) - (b[1][0] || 9999)); return `<div class="card"><h3>${A.esc(k.name)}</h3><p class="small muted">${A.esc(k.desc)}</p><table class="mini-table"><tbody>${ms.map(([i, m]) => `<tr><td class="n" style="width:4em"><b>${m[0] || '–'}</b></td><td>${link(i)}${m[1] ? ` <span class="muted small">${A.esc(m[1])}</span>` : ''}</td></tr>`).join('')}</tbody></table><p class="cap"><a href="${A.esc(k.src[1])}" target="_blank" rel="noopener">${A.esc(k.src[0])}</a></p></div>`; }).join('')}</div>`) +
      band('Reach: carriers, submarines, bombers, tankers and radar planes', 'How many each country has in service. These are what let a military fight far from home.',
        `<div class="grid g3">${['carrier', 'ssbn', 'ssn', 'stealth', 'bomber', 'tanker', 'aew', 'milsat'].map(id => { const k = T.clubs.find(x => x.id === id); const ms = Object.entries(k.members); return `<div class="card"><h3>${A.esc(k.name)}</h3><p class="small muted">${A.esc(k.desc)}</p><ul class="small" style="margin:0;padding-left:18px">${ms.slice(0, 14).map(([i, m]) => `<li>${link(i)}: ${A.esc(m[1] || '')}</li>`).join('')}${ms.length > 14 ? `<li class="muted">and ${ms.length - 14} more</li>` : ''}</ul><p class="cap"><a href="${A.esc(k.src[1])}" target="_blank" rel="noopener">${A.esc(k.src[0])}</a></p></div>`; }).join('')}</div>`) +
      band('Submarines by navy', 'Submarines in service by type. Nuclear power lets a submarine stay submerged for months; diesel-electric boats are quieter near the coast but must surface or snorkel to recharge.', subsTable(T.subs)) +
      band('Carriers in service', '', carrierTable(T.cv));
    A.bindIsoLinks(root);
  };
  function subsTable(S) {
    const rows = Object.entries(S).filter(([i]) => A.ents[i]).map(([i, s]) => Object.assign({ iso: i, tot: (s.ssbn || 0) + (s.ssgn || 0) + (s.ssn || 0) + (s.ssk || 0) + (s.midget || 0) }, s)).sort((a, b) => b.tot - a.tot);
    const c = v => v ? M.n(v) : '<span class="muted">·</span>';
    return `<div class="tablewrap"><table><thead><tr><th>Navy</th><th class="n">Ballistic-missile (SSBN)</th><th class="n">Cruise-missile (SSGN)</th><th class="n">Nuclear attack (SSN)</th><th class="n">Diesel-electric (SSK)</th><th class="n">Midget</th><th class="n">Total</th></tr></thead><tbody>${rows.map(r => `<tr class="click" data-iso="${r.iso}"><td>${A.esc(A.name(r.iso))}${r.unc ? ' <span class="muted" title="Some counts are uncertain">?</span>' : ''}</td><td class="n">${c(r.ssbn)}</td><td class="n">${c(r.ssgn)}</td><td class="n">${c(r.ssn)}</td><td class="n">${c(r.ssk)}</td><td class="n">${c(r.midget)}</td><td class="n"><b>${M.n(r.tot)}</b></td></tr>`).join('')}</tbody></table></div><p class="cap">${A.srcLinks(['wikisub'])}. ? marks counts Wikipedia gives as uncertain or approximate.</p>`;
  }

  /* ======================= Budgets ======================= */
  P.budgets = async function (root) {
    const [B, mxm, gdpm] = await Promise.all([M.budget(), M.loadMap('milex_usd'), M.loadMap('milex_gdp')]);
    const y0 = B.world.y0, wv = B.world.v, y1 = y0 + wv.length - 1, w = wv[wv.length - 1];
    const top3 = B.top.slice(0, 3).reduce((a, r) => a + r[1], 0);
    const gdp = A.isoList.map(i => ({ iso: i, name: A.name(i), r: A.mval(gdpm, i, y1) })).filter(x => x.r && x.r.y >= y1 - 1);
    const over2 = gdp.filter(x => x.r.v >= 2).length;
    const rise = A.isoList.map(i => { const a = A.at({ y0: mxm.y0, v: mxm.v[i] || [] }, 2015), b = A.mval(mxm, i, y1); return a && b && b.y === y1 && b.v >= 1e9 ? { iso: i, name: A.name(i), v: (b.v / a - 1) * 100 } : null; }).filter(Boolean).sort((a, b) => b.v - a.v);
    const nato = B.nato.filter(r => r.iso).sort((a, b) => (b.gdp['2026'] || 0) - (a.gdp['2026'] || 0));
    const nAgg = B.nato.filter(r => !r.iso);
    root.innerHTML = hero('Budgets', `What governments spend on their armed forces, from the Stockholm International Peace Research Institute (SIPRI) via the World Bank (${A.tierChip('obs')}), and NATO’s own figures for its 32 members. Amounts are in current US dollars, so they are not adjusted for inflation or for differences in prices between countries: a dollar buys more soldiers in India than in the United States.`) +
      band('', '', `<div class="stats wide">${M.stat('World military spending', M.usd(w), `${y1}, ${B.world.n[B.world.n.length - 1]} countries with data`)}${M.stat('Change since 2015', A.signed((w / wv[2015 - y0] - 1) * 100, 0) + '%', 'current US$, not inflation-adjusted')}${M.stat('The three biggest spenders', Math.round(top3 / w * 100) + '%', `of the world total: ${B.top.slice(0, 3).map(r => A.name(r[0])).join(', ')}`)}${M.stat('Countries spending 2% of GDP or more', String(over2), `of ${gdp.length} with ${y1 - 1}–${y1} data`)}</div>`, null, true) +
      band('World military spending', 'Sum of all countries with data in each year, current US dollars. SIPRI has no figures for the Soviet Union, and Russia and the other former Soviet republics are covered only from 1993, so the chart starts then. About 150 countries are covered each year.', `<div id="b-world"></div>`) +
      `<div class="band sec"><div class="wrap"><div class="grid g2">
        <div><h2>Biggest spenders</h2><p class="intro">Military spending in ${y1}, with each country’s share of the world total.</p>${bars(B.top.map(r => ({ name: A.name(r[0]), iso: r[0], v: r[1] })), v => M.usd(v) + ' · ' + (v / w * 100).toFixed(1) + '%', { two: true })}</div>
        <div><h2>Heaviest burden</h2><p class="intro">Military spending as a share of GDP, ${y1} or the year before.</p>${bars(gdp.sort((a, b) => b.r.v - a.r.v).slice(0, 20).map(x => ({ name: x.name, iso: x.iso, v: x.r.v })), v => M.pct(v), { two: true })}</div>
      </div></div></div>` +
      band('Fastest growth since 2015', `Change in military spending from 2015 to ${y1}, current US dollars, for countries spending at least $1 billion in ${y1}. Part of each increase is inflation.`, bars(rise.slice(0, 20).map(r => ({ name: r.name, iso: r.iso, v: r.v })), v => A.signed(v, 0) + '%')) +
      band('NATO: from 2% to 5%', `In 2014 allies agreed to move towards spending 2% of GDP on defence within a decade. At the Hague summit in June 2025 they agreed a new goal: 5% of GDP by 2035, made up of 3.5% for core defence and 1.5% for defence- and security-related spending such as infrastructure and resilience. NATO’s July 2026 report expects five allies to meet 3.5% on core defence in 2026. Figures are NATO’s, as a share of GDP; e = NATO estimate (${A.tierChip('obs')}).`,
        `<div id="b-nato-chart"></div><div class="tablewrap" style="margin-top:14px"><table class="rank"><thead><tr><th>Ally</th><th class="n">Joined</th><th class="n">2014</th><th class="n">2024</th><th class="n">2025e</th><th class="n">2026e</th><th style="width:28%">2026e against 2% and 3.5%</th><th class="n">Equipment share 2026e</th></tr></thead><tbody>${nato.map(r => { const v = r.gdp['2026']; return `<tr class="click" data-iso="${r.iso}"><td>${A.esc(A.name(r.iso))}</td><td class="n">${A.ents[r.iso] ? A.ents[r.iso].nato || '' : ''}</td><td class="n">${M.pct(r.gdp['2014'], 2)}</td><td class="n">${M.pct(r.gdp['2024'], 2)}</td><td class="n">${M.pct(r.gdp['2025'], 2)}</td><td class="n"><b>${M.pct(v, 2)}</b></td><td><div style="position:relative;height:12px;background:var(--soft);border-radius:3px"><div style="width:${Math.min(100, v / 6 * 100).toFixed(1)}%;height:100%;border-radius:3px;background:${v >= 3.5 ? 'var(--c7)' : v >= 2 ? 'var(--c1)' : 'var(--c4)'}"></div><i style="position:absolute;left:${(2 / 6 * 100).toFixed(1)}%;top:-3px;bottom:-3px;border-left:2px dashed var(--muted)"></i><i style="position:absolute;left:${(3.5 / 6 * 100).toFixed(1)}%;top:-3px;bottom:-3px;border-left:2px dashed var(--ink)"></i></div></td><td class="n">${r.eq['2026'] != null ? M.pct(r.eq['2026']) : '–'}</td></tr>`; }).join('')}
          ${nAgg.map(r => `<tr><td><b>${A.esc(r.name)}</b></td><td></td><td class="n">${M.pct(r.gdp['2014'], 2)}</td><td class="n">${M.pct(r.gdp['2024'], 2)}</td><td class="n">${M.pct(r.gdp['2025'], 2)}</td><td class="n"><b>${M.pct(r.gdp['2026'], 2)}</b></td><td></td><td></td></tr>`).join('')}</tbody></table></div>
        <p class="cap">${A.srcLinks(['nato'])}. The table gives 2014 and then 2023 onwards, so the chart leaves a gap between them. Iceland has no armed forces and is not in NATO’s table. Bar scale 0–6% of GDP; dashed lines at 2% and 3.5%. Equipment share: part of core defence spending used for major equipment, including research and development (guideline: 20%).</p>`);
    A.lineChart(root.querySelector('#b-world'), { height: 300, zones: false, fmt: v => M.usd(v), series: [{ name: 'World military spending', color: 'var(--c1)', tier: 'obs', pts: wv.map((v, i) => [y0 + i, v]).filter(p => p[0] >= 1993) }] });
    const NC = { 'NATO Total': 'var(--c7)', 'NATO Europe and Canada': 'var(--c1)', 'United States': 'var(--c2)' };
    const lines = B.nato.filter(r => NC[r.name]).map(r => ({ name: r.name.replace('NATO Total', 'All NATO').replace('NATO Europe and Canada', 'Europe and Canada'), color: NC[r.name], tier: 'obs', dots: true, pts: ['2014', '2023', '2024', '2025', '2026'].filter(y => r.gdp[y] != null).map(y => [+y, r.gdp[y]]).flatMap(p => p[0] === 2014 ? [p, [2015, null]] : [p]) }));
    A.lineChart(root.querySelector('#b-nato-chart'), { height: 260, zones: false, endLabels: true, fmt: v => v.toFixed(1) + '%', x: [2014, 2026], refLines: [{ v: 2, label: '2% guideline (2014)' }, { v: 3.5, label: 'Hague goal for core defence by 2035: 3.5%', end: true }], series: lines });
    A.bindIsoLinks(root);
  };

  /* ======================= Industry and grey zone ======================= */
  P.industry = async function (root) {
    const [I, mer, port] = await Promise.all([M.industry(), M.loadMap('merchant'), M.loadMap('port_teu')]);
    const tot100 = I.top100agg.reduce((a, r) => a + r.rev, 0);
    const shipY1 = I.ship.y0 + I.ship.world.length - 1, sw = I.ship.world;
    const latest = md => A.isoList.map(i => ({ iso: i, name: A.name(i), r: A.mval(md, i, md.y1) })).filter(x => x.r && x.r.v > 0).sort((a, b) => b.r.v - a.r.v);
    const chn = I.ship.top.find(r => r[0] === 'CHN');
    root.innerHTML = hero('Industry and grey zone', 'Armies run on factories, shipyards, ships, ports and minerals. This page covers the industrial base behind military power and the civilian capacities that become military in a crisis: arms companies, the arms trade, shipbuilding, merchant fleets, container ports and critical minerals.',
      `<div class="row" style="margin-top:12px">${[['i-co', 'Arms companies'], ['i-trade', 'Arms trade'], ['i-ship', 'Shipbuilding'], ['i-sea', 'Merchant fleets and ports'], ['i-min', 'Critical minerals']].map(x => `<a class="btn" href="#" data-go="${x[0]}">${x[1]}</a>`).join('')}</div>`) +
      band('The largest arms companies', `The 100 largest arms-producing and military services companies sold $${(tot100 / 1000).toFixed(0)} billion of arms and military services in 2025. Arms sales are only part of most companies’ revenue (${A.tierChip('obs')}).`,
        `<div class="grid g2"><div><h3>Arms sales of the top 100, by home country</h3>${bars(I.top100agg.map(r => ({ name: `${r.name} (${r.n})`, iso: r.iso || undefined, v: r.rev })), v => '$' + (v / 1000).toFixed(1) + ' bn', { vw: '5.6em' })}<p class="cap">Number of companies in brackets. Trans-European: companies owned across several European countries, such as Airbus.</p></div>
        <div><h3>The top 25</h3><div class="scroll"><table class="mini-table"><thead><tr><th class="n">#</th><th>Company</th><th>Country</th><th class="n">Arms sales</th><th class="n">Change</th><th class="n">Share of revenue</th></tr></thead><tbody>${I.top100.map(t => `<tr><td class="n">${t.rank}</td><td>${A.esc(t.co)}</td><td class="small" style="white-space:nowrap">${t.iso ? link(t.iso) : A.esc(t.name)}</td><td class="n" style="white-space:nowrap">$${(t.rev / 1000).toFixed(1)} bn</td><td class="n">${A.signed(t.chg, 1)}%</td><td class="n">${t.share}%</td></tr>`).join('')}</tbody></table></div><p class="cap">Arms sales in 2025, US dollars; change from 2024 after adjusting for inflation (SIPRI compares both years in constant 2025 dollars); share of revenue: arms sales as a share of the company’s total revenue.</p></div></div><p class="cap">${A.srcLinks(['sipritop'])}.</p>`, 'i-co', true) +
      band('Who sells and who buys weapons', `Transfers of major weapons in 2021–2025, SIPRI trend-indicator values (TIV). TIV measures the volume of weapons by their military capability, not the price paid, so it compares like with like across countries and years (${A.tierChip('obs')}).`,
        `<div class="grid g2"><div><h3>Largest exporters</h3>${bars(I.arms_exp.map(r => ({ name: A.name(r[0]), iso: r[0], v: r[1] })), v => (v / I.arms_exp_total * 100).toFixed(1) + '%', { two: true })}</div><div><h3>Largest importers</h3>${bars(I.arms_imp.map(r => ({ name: A.name(r[0]), iso: r[0], v: r[1] })), v => (v / I.arms_imp_total * 100).toFixed(1) + '%', { two: true })}</div></div><p class="cap">Share of all transfers recorded in 2021–2025 (${M.n(I.arms_exp_total)} million TIV). ${A.srcLinks(['sipri', 'wdi'])}.</p>`, 'i-trade') +
      band('Shipbuilding', `Navies need shipyards, and shipyards that build merchant ships can build or repair warships. China built ${chn ? Math.round(chn[1][chn[1].length - 1] / sw[sw.length - 1] * 100) : '–'}% of the world’s new ships by tonnage in ${shipY1}; ${I.ship.top.slice(0, 3).map(r => A.name(r[0])).join(', ').replace(/, ([^,]*)$/, ' and $1')} together built ${Math.round(I.ship.top.slice(0, 3).reduce((a, r) => a + r[1][r[1].length - 1], 0) / sw[sw.length - 1] * 100)}% (${A.tierChip('obs')}).`,
        `<div id="i-shipchart"></div><div class="scroll" style="margin-top:12px"><table class="mini-table"><thead><tr><th>Country</th><th class="n">${I.ship.y0}</th><th class="n">${shipY1}</th><th class="n">Share ${shipY1}</th></tr></thead><tbody>${I.ship.top.map(r => `<tr><td>${link(r[0])}</td><td class="n">${A.big(r[1][0])}</td><td class="n">${A.big(r[1][r[1].length - 1])}</td><td class="n">${(r[1][r[1].length - 1] / sw[sw.length - 1] * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div><p class="cap">Gross tonnage of ships completed. ${A.srcLinks(['unctad'])}. Tonnage measures size, not complexity: a warship takes far more work per tonne than a bulk carrier.</p>`, 'i-ship') +
      band('Merchant fleets and ports', 'In wartime, merchant ships carry fuel, ammunition and vehicles, and ports become supply hubs. Many ships fly flags of convenience (Panama, Liberia, the Marshall Islands) and belong to owners elsewhere, so flag counts are not the same as control.',
        `<div class="grid g2"><div><h3>Largest merchant fleets by flag</h3>${bars(latest(mer).slice(0, 20).map(x => ({ name: x.name, iso: x.iso, v: x.r.v })), M.n)}<p class="cap">Ships of 1,000 gross tonnes or more, CIA World Factbook final edition (mostly 2023).</p></div>
        <div><h3>Busiest container ports, by country</h3>${bars(latest(port).slice(0, 20).map(x => ({ name: x.name, iso: x.iso, v: x.r.v })), v => A.big(v), { vw: '4.8em' })}<p class="cap">Container traffic in twenty-foot equivalent units (TEU), latest year (${M.srcOf('port_teu')}).</p></div></div>`, 'i-sea') +
      band('Critical minerals', `Missiles, jet engines, radars, night-vision and batteries need minerals whose production is concentrated in a few countries. Share of world production in 2025 for each mineral, top five producers. US Geological Survey, Mineral Commodity Summaries 2026 (${A.tierChip('obs')}; many figures are USGS estimates; W = withheld).`,
        `<div class="grid g3" id="i-mins"></div><p class="cap">${A.srcLinks(['usgs'])}. Rare earths, cobalt, lithium, nickel, natural graphite, tungsten, antimony, niobium and tantalum are mine production; gallium, titanium sponge and magnesium are refinery or smelter output. Shares above 100% from USGS rounding are shown as 100%.</p>`, 'i-min');
    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); });
    const years = d3.range(I.ship.y0, shipY1 + 1);
    const SC = ['var(--c8)', 'var(--c1)', 'var(--c3)'];
    const top3 = I.ship.top.slice(0, 3);
    const ser = top3.map((r, k) => ({ name: A.name(r[0]), color: SC[k], tier: 'obs', pts: years.map((y, i) => [y, r[1][i] / sw[i] * 100]) }));
    ser.push({ name: 'Rest of the world', color: 'light-dark(#9aa7b1,#5d6b75)', tier: 'obs', pts: years.map((y, i) => [y, 100 - top3.reduce((a, r) => a + r[1][i] / sw[i] * 100, 0)]) });
    A.lineChart($('i-shipchart'), { height: 280, zones: false, endLabels: true, fmt: v => v.toFixed(0) + '%', y: [0, 60], series: ser });
    $('i-mins').innerHTML = Object.entries(I.minerals).map(([com, m]) => {
      const P = m.P || {}, w = (P.WLD || [])[0];
      if (!w) return '';
      const rows = Object.entries(P).filter(([k, v]) => k !== 'WLD' && k !== 'OTH' && v[0] > 0).map(([k, v]) => ({ name: A.name(k), iso: k, v: Math.min(100, v[0] / w * 100) })).sort((a, b) => b.v - a.v).slice(0, 5);
      const wh = Object.entries(P).filter(([k, v]) => v[2] === 'W').map(([k]) => A.name(k));
      return `<div class="card"><h3>${A.esc(M.minName(com))}</h3>${bars(rows.map(r => Object.assign(r, { color: r.iso === 'CHN' ? 'var(--c8)' : undefined })), v => v.toFixed(v < 1 ? 1 : 0) + '%', { max: 100 })}<p class="cap">World production ${A.esc(A.big(M.tonnes(w, m.unit)))} tonnes${wh.length ? ` · withheld: ${A.esc(wh.join(', '))}` : ''}</p></div>`;
    }).join('');
    A.bindIsoLinks(root);
  };

  /* ======================= Intelligence ======================= */
  P.intel = async function (root) {
    const I = await M.intel();
    const st = { role: Object.keys(I.roles).includes(A.qs.role) ? A.qs.role : '', reg: '' };
    const isos = Object.keys(I.agencies).filter(i => A.ents[i]).sort((a, b) => A.name(a).localeCompare(A.name(b)));
    const nAg = isos.reduce((a, i) => a + I.agencies[i].length, 0);
    const buds = Object.entries(I.budgets).flatMap(([i, l]) => l.map(b => Object.assign({ iso: i }, b)));
    const fvey = I.pacts.find(p => p.id === 'fvey');
    root.innerHTML = hero('Intelligence', `The main intelligence and security agencies of ${isos.length} countries: ${nAg} agencies, what each one does, and the few budgets that governments publish. Intelligence services are secretive by design, so this page lists only what is public. Roles are simplified: many agencies do several things.`,
      `<div class="row" style="margin-top:12px">${seg('n-role', [['', 'All roles']].concat(Object.entries(M.ROLES)), st.role)}</div>`) +
      band('Published intelligence budgets', 'Only a few governments publish what they spend on intelligence. Amounts are in each country’s own currency.',
        `<div class="scroll"><table class="mini-table"><thead><tr><th>Country</th><th>Budget</th><th>Year</th><th class="n">Amount</th><th>Source</th></tr></thead><tbody>${buds.map(b => `<tr><td>${link(b.iso)}</td><td>${A.esc(b.what)}${b.note ? ` <span class="muted small">${A.esc(b.note)}</span>` : ''}</td><td>${A.esc(b.year)}</td><td class="n" style="white-space:nowrap"><b>${A.esc(b.cur)} ${(b.amount / 1e9).toFixed(2)} bn</b></td><td class="small"><a href="${A.esc(b.url)}" target="_blank" rel="noopener">${A.esc(b.src)}</a></td></tr>`).join('')}</tbody></table></div>
        <p class="cap">The US National Intelligence Program funds the 18 agencies of the intelligence community; the Military Intelligence Program funds the defence department’s own intelligence work. The UK Single Intelligence Account funds MI5, MI6 and GCHQ.</p>`, null, true) +
      (fvey ? band('Five Eyes', A.esc(fvey.desc), `<p>${fvey.members.map(link).join(' · ')}</p><p class="cap"><a href="${A.esc(fvey.src[1])}" target="_blank" rel="noopener">${A.esc(fvey.src[0])}</a></p>`) : '') +
      band('Agencies by country', '', `<div id="n-list"></div><p class="cap">Agency names checked against <a href="${A.esc(I.src[1])}" target="_blank" rel="noopener">${A.esc(I.src[0])}</a> in December 2026; the one-line descriptions are this site’s own summaries. Not every agency is listed; police intelligence units and many military units are left out.</p>`);
    const $ = id => root.querySelector('#' + id);
    function draw() {
      A.setQS({ role: st.role || null });
      $('n-list').innerHTML = `<div class="grid g2">${isos.map(i => { const ag = I.agencies[i].filter(g => !st.role || g[2].includes(st.role)); if (!ag.length) return ''; return `<div class="card"><h3>${link(i)}</h3>${ag.map(M.agencyHTML).join('')}</div>`; }).join('')}</div>`;
    }
    bindSeg(root, 'n-role', v => { st.role = v; draw(); });
    draw();
  };

  /* ======================= Conflict and alliances ======================= */
  P.conflict = async function (root) {
    const [CF, I, dpc] = await Promise.all([M.conflict(), M.intel(), M.loadMap('deaths_pc')]);
    const wy0 = CF.world.y0, n = CF.world.sb.length, wy1 = wy0 + n - 1;
    const tot = i => CF.world.sb[i] + CF.world.ns[i] + CF.world.os[i];
    const ay0 = CF.active.y0, an = CF.active.t['1'].length, ay1 = ay0 + an - 1;
    const act = i => ['1', '2', '3', '4'].reduce((a, t) => a + CF.active.t[t][i], 0), wars = i => ['1', '2', '3', '4'].reduce((a, t) => a + CF.active.w[t][i], 0);
    const peakI = d3.range(n).reduce((a, i) => tot(i) > tot(a) ? i : a, 0);
    const live = CF.list.filter(x => x.last === ay1).sort((a, b) => (b.d25 || 0) - (a.d25 || 0));
    const pact = I.pacts.find(p => p.id === A.qs.pact) || I.pacts[0];
    const st = { year: A.qint('y', wy0, wy1) || wy1, pact: pact.id };
    root.innerHTML = hero('Conflict and alliances', `Every armed conflict since 1946 in which a government fought, and every death in organised violence since 1989, from the Uppsala Conflict Data Program (UCDP), the standard academic record (${A.tierChip('est')}). Then the alliances and defence treaties that commit countries to each other.`) +
      band('', '', `<div class="stats wide">${M.stat('Armed conflicts', String(act(an - 1)), `active in ${ay1}, with a government on at least one side`)}${M.stat('Wars', String(wars(an - 1)), `conflicts with 1,000 or more battle deaths in ${ay1}`)}${M.stat('Deaths in organised violence', A.big(tot(n - 1)), `${wy1}, all three forms`)}${M.stat('Deadliest year since 1989', String(wy0 + peakI), A.big(tot(peakI)) + ' deaths')}</div>`, null, true) +
      `<div class="band sec"><div class="wrap"><div class="grid g2">
        <div><h2>Deaths in organised violence</h2><div id="k-deaths"></div><p class="cap">UCDP best estimates, ${wy0}–${wy1}. State-based: fighting in which a government is a party. Non-state: fighting between armed groups. One-sided: deliberate killing of civilians by a government or armed group. The 1994 peak is the genocide in Rwanda.</p></div>
        <div><h2>Armed conflicts since 1946</h2><div id="k-active"></div><p class="cap">Number of conflicts active each year, by type, and the number of wars (1,000 or more battle deaths). Internationalised: fighting within a state in which foreign troops take part. UCDP/PRIO Armed Conflict Dataset 26.1.</p></div>
      </div></div></div>` +
      band('Where people die', 'Deaths in organised violence per 100,000 people, by country of location. Drag the slider to go back in time.', `<div class="timebar" style="margin-bottom:10px"><span class="yr" id="k-yr"></span><span id="k-sl" style="flex:1;display:flex"></span></div><div id="k-map"></div><div id="k-leg" style="margin-top:8px"></div><p class="cap">${A.esc(A.ind.deaths_pc.desc)} ${A.srcLinks(['ucdp', 'wpp'])}.</p>`) +
      band(`Conflicts active in ${ay1}`, `Ordered by battle deaths in ${ay1}. Red segments mark years at war level.`, `<div class="grid g2">${live.map(x => M.confHTML(x, x.isos[0])).join('')}</div>`) +
      band('Alliances and defence treaties', 'Treaties in which countries promise to help defend each other, plus the Five Eyes intelligence alliance. Choose one to see its members on the map.',
        `<div class="row" style="margin-bottom:10px"><label class="sr" for="k-pact">Alliance</label><select id="k-pact">${I.pacts.map(p => `<option value="${p.id}"${p.id === st.pact ? ' selected' : ''}>${A.esc(p.name)}</option>`).join('')}</select></div>
        <div class="grid g2"><div id="k-amap"></div><div id="k-acard"></div></div>`);
    const $ = id => root.querySelector('#' + id);
    A.lineChart($('k-deaths'), { height: 280, zones: false, endLabels: true, fmt: v => A.big(v), series: [['State-based conflict', 'sb', 'var(--c8)'], ['Non-state fighting', 'ns', 'var(--c4)'], ['One-sided violence', 'os', 'var(--c7)']].map(([nm, k, col]) => ({ name: nm, color: col, tier: 'est', pts: CF.world[k].map((v, i) => [wy0 + i, v]) })) });
    const TC = { 1: 'var(--c7)', 2: 'var(--c8)', 3: 'var(--c2)', 4: 'var(--c4)' };
    const TN = { 1: 'Colonial', 2: 'Between states', 3: 'Within a state', 4: 'Internationalised' };
    A.lineChart($('k-active'), { height: 280, zones: false, endLabels: true, fmt: v => String(Math.round(v)), series: ['3', '4', '2', '1'].map(t => ({ name: TN[t], color: TC[t], tier: 'est', pts: CF.active.t[t].map((v, i) => [ay0 + i, v]) })).concat([{ name: 'Wars', color: 'var(--ink)', tier: 'est', w: 1.4, pts: d3.range(an).map(i => [ay0 + i, wars(i)]) }]) });
    // deaths map
    const scale = A.scaleFor('deaths_pc', dpc);
    const val = iso => { const a = dpc.v[iso]; const v = a ? a[st.year - dpc.y0] : null; return v == null ? null : v; };
    const map = A.worldMap($('k-map'), {
      label: 'Deaths in organised violence per 100,000 people',
      colorOf: iso => { const v = val(iso); return v > 0 ? scale(v) : (v === 0 ? 'light-dark(#f4f1ea,#1d2a33)' : null); },
      tip: (iso, ev, f) => { const v = val(iso); A.tipShow(ev, { h: A.ents[iso] ? A.name(iso) : f.properties.n, rows: [{ k: 'Deaths per 100,000', v: v == null ? 'no data' : v.toFixed(2) }], f: st.year + ' · UCDP' }); },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); },
      title: () => `Deaths in organised violence per 100,000 people, ${st.year}`, source: () => 'Source: UCDP; UN World Population Prospects 2024.',
      csv: () => [['iso3', 'country', 'year', 'deaths per 100,000']].concat(A.isoList.map(i => [i, A.name(i), st.year, val(i) == null ? '' : val(i)]))
    });
    $('k-leg').innerHTML = A.legendHTML('deaths_pc', scale);
    $('k-sl').innerHTML = A.slider('k-range', wy0, wy1, st.year, null);
    const setY = y => { st.year = y; $('k-yr').textContent = y; map.recolor(); A.setQS({ y: y === wy1 ? null : y, pact: st.pact === I.pacts[0].id ? null : st.pact }); };
    $('k-range').addEventListener('input', e => setY(+e.target.value));
    // alliances
    const amap = A.worldMap($('k-amap'), {
      label: 'Members of the selected alliance',
      colorOf: iso => { const p = I.pacts.find(x => x.id === st.pact); return p.members.includes(iso) ? 'var(--c1)' : null; },
      tip: (iso, ev, f) => { const p = I.pacts.find(x => x.id === st.pact); A.tipShow(ev, { h: A.ents[iso] ? A.name(iso) : f.properties.n, rows: [{ k: p.name, v: p.members.includes(iso) ? 'member' : '–' }] }); },
      click: iso => { if (A.ents[iso]) location.hash = 'country-' + iso.toLowerCase(); },
      title: () => I.pacts.find(x => x.id === st.pact).name, source: () => 'Source: see the alliance’s description.',
      csv: () => { const p = I.pacts.find(x => x.id === st.pact); return [['iso3', 'country', 'member of ' + p.name]].concat(p.members.map(i => [i, A.name(i), 'yes'])); }
    });
    function card() {
      const p = I.pacts.find(x => x.id === st.pact);
      $('k-acard').innerHTML = `<div class="card"><h3>${A.esc(p.name)}</h3><p class="small"><b>${A.esc(p.kind)}</b>, since ${p.since}. ${A.esc(p.desc)}</p><p class="small">${p.members.length} members: ${p.members.map(link).join(', ')}</p>${p.note ? `<p class="small muted">${Object.entries(p.note).map(([i, t]) => `${A.esc(A.name(i))}: ${A.esc(t)}`).join('. ')}</p>` : ''}<p class="cap"><a href="${A.esc(p.src[1])}" target="_blank" rel="noopener">${A.esc(p.src[0])}</a></p></div>`;
      amap.recolor();
    }
    $('k-pact').onchange = e => { st.pact = e.target.value; card(); setY(st.year); };
    card(); setY(st.year);
    A.bindIsoLinks(root);
  };

  /* ======================= Sources ======================= */
  P.sources = async function (root) {
    const S = A.src;
    const uses = {
      sipri: 'Military spending (US dollars, share of GDP, share of government spending, per person), 1960–2025, and arms exports and imports (trend-indicator values)',
      wdi: 'The copy of SIPRI’s spending and arms-transfer series used here; armed forces personnel 1985–2020; container port traffic',
      iiss: 'Active, reserve and paramilitary personnel (2025)',
      waf: 'Military aircraft by country, role and type, in service, on order and planned; stealth fighters, bombers, tankers, early-warning and other special-mission aircraft',
      wikieq: 'Tanks, surface warships, attack helicopters and military satellites by country',
      wikisub: 'Submarines by navy and type',
      wikicv: 'Aircraft carriers and amphibious assault ships in service, building and planned',
      fas: 'Nuclear warheads by country and status (2026)',
      nato: 'NATO members’ core defence spending as a share of GDP, 2014–2026, and the share spent on equipment',
      sipritop: 'The 100 largest arms companies and their arms sales in 2025',
      unctad: 'Gross tonnage of ships built by country, 2014–2025',
      usgs: 'Production of 13 critical minerals by country, 2025',
      ucdp: 'Armed conflicts since 1946 and deaths in organised violence since 1989',
      factbook: 'Text on each profile: forces, personnel, service age, deployments, space programmes, terrorist groups, disputes; merchant fleets',
      intel: 'Intelligence agencies and their roles; published intelligence budgets',
      wpp: 'Population, for per-person figures',
      model: 'The power score'
    };
    root.innerHTML = hero('Sources and methods', 'Everything in the Military & Security explorer comes from free, public sources. Nothing is invented: where data do not exist, the explorer shows a gap. Military data are harder to pin down than most statistics, because governments keep secrets and count differently, so every number is labelled with what kind it is.') +
      band('Three kinds of numbers', '', `<div class="grid g3" style="margin-top:12px">
        <div class="card"><p>${A.tierChip('obs')}</p><p class="small">Figures that governments or international organisations publish, or that researchers measure from public records with a published method: SIPRI military spending and arms transfers, NATO’s figures, UNCTAD shipbuilding, USGS mineral production, port traffic, merchant fleets. They can still be revised, and SIPRI estimates some countries’ spending.</p></div>
        <div class="card"><p>${A.tierChip('est')}</p><p class="small">Counts and estimates made by specialists from open sources: personnel (IISS), aircraft (FlightGlobal), ships and tanks (Wikipedia’s compilations of IISS and other sources), nuclear warheads (FAS) and conflict deaths (UCDP). Publications disagree, often by 10% or more, and secrecy makes some figures (North Korea, China’s nuclear arsenal) very uncertain.</p></div>
        <div class="card"><p>${A.tierChip('mod')}</p><p class="small">This site’s own calculations: the power score, per-person rates, totals and shares. Each is explained where it is shown.</p></div>
      </div>`, null, true) +
      band('Datasets', '', `<div class="scroll"><table class="stack srcs-table"><thead><tr><th>Dataset</th><th>Publisher</th><th>Used for</th><th>Licence</th><th>Links</th></tr></thead><tbody>
        ${Object.keys(uses).filter(k => S[k]).map(k => `<tr><td class="rh">${A.esc(S[k].name)}</td><td data-l="Publisher">${A.esc(S[k].org)}</td><td class="small" data-l="Used for">${A.esc(uses[k])}</td><td data-l="Licence">${A.esc(S[k].license || '')}</td><td class="small" data-l="Links"><a href="${A.esc(S[k].url)}" target="_blank" rel="noopener">publisher</a>${S[k].via ? ` · <a href="${A.esc(S[k].via)}" target="_blank" rel="noopener">copy used</a>` : ''}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="cap">Small extracts made from web pages and PDFs (FlightGlobal, Wikipedia tables, FAS, NATO, SIPRI Top 100, UNCTAD, USGS, UCDP) are kept with their SHA-256 checksums in the <a href="https://github.com/Zebromaestro/world-demographic-atlas/tree/main/raw/mil" target="_blank" rel="noopener">raw/mil folder</a> of the code repository, with a note on how each was made. Files derived from Wikipedia are shared under CC BY-SA 4.0.</p>`) +
      band('Indicators', '', `<div class="scroll"><table class="stack"><thead><tr><th>Indicator</th><th>Unit</th><th>Years</th><th>Kind</th><th>Source and definition</th></tr></thead><tbody>
        ${A.meta.ind.map(i => `<tr><td class="rh">${A.esc(i.label)}</td><td class="small" data-l="Unit">${A.esc(i.unit)}</td><td class="num small" data-l="Years">${i.y0 === i.y1 ? i.y0 : i.y0 + '–' + i.y1}</td><td class="small" data-l="Kind">${A.tierChip(A.tier(i.id))}</td><td class="small" data-l="Source">${A.esc(i.desc || '')} ${A.srcLinks(i.src)}</td></tr>`).join('')}
        </tbody></table></div>`) +
      band('Methods and caveats', '', `<div class="grid g2">
        <div><h3>The power score</h3><p class="small">Eight parts, each scored 0–100 against the country with the most: spending (US$, latest year), people (active personnel), air power (combat aircraft, helicopters, special-mission aircraft and tankers), sea power (carriers, cruisers, destroyers, frigates, corvettes, amphibious ships and submarines), land power (tanks), nuclear (warheads), reach and technology (how many of the 11 strategic capabilities a country has, scored out of 11) and industry (arms exports over five years). By default each part uses a log scale on which the leader scores 100 and a country with a thousandth of the leader’s amount scores 0; the square-root option shrinks small countries further. Default weights: spending 25, air 15, sea 15, people 10, nuclear 10, reach 10, industry 10, land 5. A country with no data on a part is scored on the others. The score counts quantities. It cannot see training, readiness, maintenance, munitions stocks, logistics, cyber and electronic warfare, alliances, geography or morale, and it does not predict who would win a war.</p>
        <h3>Counting aircraft</h3><p class="small">FlightGlobal’s directory counts aircraft of all military air arms, not civil government aircraft or drones. Combat aircraft include fighters, attack aircraft and bombers; special-mission aircraft include early warning, maritime patrol, electronic warfare and reconnaissance. This site moves tanker versions listed elsewhere (such as the KC-46, A330 MRTT and KC-130) to tankers. Origin is where the type was designed; licence-built aircraft count with the designer.</p>
        <h3>Counting ships</h3><p class="small">Carriers are split into those that launch conventional jets with catapults or ski-jumps, those that operate jump jets from a full flight deck, and amphibious or helicopter carriers. Surface warship and submarine counts follow Wikipedia’s compilations, which mostly use IISS The Military Balance 2025; they leave out patrol boats, mine warfare and auxiliary ships.</p></div>
        <div><h3>Spending</h3><p class="small">SIPRI’s definition includes the armed forces, defence ministries, paramilitary forces trained for military operations, military space, pensions and military aid. NATO’s definition is similar but not identical, so the two differ slightly. SIPRI’s China and Russia figures are its own estimates, higher than the official budgets. Current dollars use market exchange rates, which understate what countries with low prices get for their money.</p>
        <h3>Arms transfers</h3><p class="small">SIPRI’s trend-indicator value prices each weapon by its capability, not its sale price, and covers major weapons only (aircraft, ships, armoured vehicles, missiles, air defence, sensors). It is a measure of volume, not money.</p>
        <h3>Conflict</h3><p class="small">UCDP counts a conflict when a government fights another government or an organised armed group over government or territory, with at least 25 battle deaths in a year; a war has 1,000 or more. Deaths are best estimates by country of location, so a war fought abroad does not appear in the home country’s deaths. UCDP has no separate code for Palestine and counts deaths in Gaza and the West Bank under Israel.</p>
        <h3>Not covered</h3><p class="small">Missile inventories, drones, cyber forces, special forces, private military companies and munitions stocks have no reliable open, country-by-country data, so they are left out rather than guessed.</p></div>
      </div>`);
  };
})(window.A);
