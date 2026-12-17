/* Learning Japanese: exercises, quizzes, flashcards and conversation practice. */
(function () {
  'use strict';
  const JP = window.JP, S = JP.S, esc = JP.esc, md = JP.md;
  const P = JP.P = {};

  /* ---------- sentence pool and tokens ---------- */
  JP.SENTS = [];
  for (const L of JP.LESSONS) for (const e of L.ex) JP.SENTS.push({ro: e[0], ja: e[1], en: e[2], alt: (e[3] || {}).alt || [], l: L.n});
  const TOKS = new Set();
  for (const s of JP.SENTS) JP.light(s.ro).split(' ').slice(1).forEach(t => TOKS.add(t));
  for (const w of JP.VL) TOKS.add(JP.light(w.ro));
  /* tokens of a sentence for re-ordering and blanks: punctuation removed, sentence-initial capital dropped unless a name */
  P.tokens = function (ro) {
    const raw = ro.replace(/[—–]/g, ' ').split(/\s+/).map(t => t.replace(/^[“"'(]+|[.,!?…”"')]+$/g, '')).filter(t => t && /[a-zA-Zāīūēō]/.test(t));
    if (raw.length && TOKS.has(JP.light(raw[0])) && !/^(Nihon|Tōkyō|Kyōto|Ōsaka|Eigo|Nihongo|Amerika|Igirisu|Fuji)/.test(raw[0])) raw[0] = raw[0][0].toLowerCase() + raw[0].slice(1);
    return raw;
  };
  /* the words a sentence uses, for the "difficult words" list */
  P.idsIn = function (ro) {
    const l = ' ' + JP.light(ro) + ' ', out = [];
    for (const w of JP.VL) {
      if (w.cat === 'part' || w.ro.length < 3) continue;
      const k = ' ' + JP.light(w.ro.replace(/^-/, '')) + ' ';
      if (l.includes(k)) out.push(w.id);
    }
    return out.slice(0, 6);
  };

  /* accepted romaji for a word */
  P.wordAnswers = function (w) {
    const a = [w.ro, ...w.alt];
    if (w.ro.startsWith('-')) a.push(w.ro.slice(1));
    if (w.v) { a.push(JP.verb(w, 'masu').ro); }
    if (w.a === 'na') a.push(w.ro + ' desu'); else if (w.a) a.push(w.ro + ' desu');
    // other words with the same first meaning are also right
    const first = JP.meanings(w.en)[0];
    for (const o of JP.VL) if (o !== w && JP.meanings(o.en)[0] === first) { a.push(o.ro); if (o.v) a.push(JP.verb(o, 'masu').ro); }
    return a;
  };
  P.promptEn = w => w.en + (w.r === 'casual' ? ' (casual)' : '') + (w.cat === 'part' ? ' (particle)' : '');

  /* ---------- item makers ---------- */
  P.e2j = w => ({type: 'e2j', ids: [w.id], q: P.promptEn(w), ans: P.wordAnswers(w), show: w, label: 'Say it in Japanese (type romaji)'});
  P.j2e = w => ({type: 'j2e', ids: [w.id], show: w, en: w.en, label: 'What does it mean? (type English)'});
  P.dict = w => ({type: 'listen', ids: [w.id], show: w, ans: [w.ro, ...w.alt], label: 'Listen and type what you hear (romaji)'});
  P.e2js = s => ({type: 'e2js', ids: P.idsIn(s.ro), q: s.en, ans: [s.ro, ...(s.alt || [])], show: s, label: 'Say it in Japanese (type romaji)'});
  P.listenMc = function (s, pool) {
    const others = JP.pick(pool.filter(o => o.en !== s.en && o.ro !== s.ro), 3).map(o => o.en);
    const opts = JP.shuffle([s.en, ...others]);
    return {type: 'mc', ids: P.idsIn(s.ro), show: s, opts, correct: opts.indexOf(s.en), label: 'Listen. What does it mean?', audio: true};
  };
  P.fill = function (s) {
    const toks = P.tokens(s.ro);
    const idx = toks.map((t, i) => [t, i]).filter(([t]) => JP.PARTICLES.has(JP.light(t)) && !['ne', 'yo'].includes(JP.light(t)));
    if (!idx.length) return null;
    const [tok, i] = idx[Math.floor(Math.random() * idx.length)];
    const ok = new Set([tok]);
    for (const a of (s.alt || [])) for (const e of JP.expand(a)) {
      const t2 = P.tokens(e);
      if (t2.length === toks.length && t2.every((x, j) => j === i || JP.canon(x) === JP.canon(toks[j]))) ok.add(t2[i]);
    }
    return {type: 'fill', ids: P.idsIn(s.ro), show: s, toks, at: i, ans: [...ok], label: 'Fill in the missing particle'};
  };
  P.order = function (s) {
    const toks = P.tokens(s.ro);
    if (toks.length < 3 || toks.length > 11) return null;
    let sh = JP.shuffle(toks), tries = 0;
    while (sh.join(' ') === toks.join(' ') && tries++ < 5) sh = JP.shuffle(toks);
    return {type: 'order', ids: P.idsIn(s.ro), show: s, toks: sh, ans: [s.ro, ...(s.alt || [])], label: 'Put the words in order'};
  };
  P.respond = function (t, k) {
    const ln = t.lines[k], o = ln[4] || {};
    let prev = null;
    for (let j = k - 1; j >= 0; j--) if (t.lines[j][0] !== 'y') { prev = t.lines[j]; break; }
    return {type: 'respond', ids: P.idsIn(ln[1]), talk: t, prev, q: o.t, ans: [ln[1], ...(o.alt || [])], pat: o.pat, show: {ro: ln[1], ja: ln[2], en: ln[3]}, label: t.title};
  };
  P.selfJ2E = s => ({type: 'self', ids: P.idsIn(s.ro), show: s, label: 'Read and listen. Do you understand it?'});

  /* a lesson's mastery check: ten items, mostly active recall */
  P.mastery = function (L) {
    const words = L.words.filter(w => w.ro.length > 1);
    const sents = JP.SENTS.filter(s => s.l === L.n);
    const ws = JP.shuffle(words), ss = JP.shuffle(sents);
    const items = [];
    ws.slice(0, 3).forEach(w => items.push(P.e2j(w)));
    ws.slice(3, 5).forEach(w => items.push(P.j2e(w)));
    if (ws[5]) items.push(P.dict(ws[5]));
    ss.slice(0, 2).forEach(s => items.push(P.e2js(s)));
    for (const s of ss.slice(2)) { const f = P.fill(s); if (f) { items.push(f); break; } }
    for (const s of ss.slice(2).reverse()) { const o = P.order(s); if (o) { items.push(o); break; } }
    while (items.length < 10 && ws.length > items.length) items.push(P.e2j(ws[items.length % ws.length]));
    return items.slice(0, 10);
  };
  /* review of earlier lessons, weighted to words you found hard */
  P.reviewFor = function (n) {
    const before = JP.VL.filter(w => w.l < n && w.ro.length > 1);
    if (!before.length) return P.mastery(JP.LESSONS[n - 1]).slice(0, 5);
    const hard = before.filter(w => S.miss[w.id] || S.star[w.id]);
    const recent = before.filter(w => w.l >= n - 3);
    const pickW = JP.shuffle([...JP.pick(hard, 2), ...JP.pick(recent, 3), ...JP.pick(before, 3)]).filter((w, i, a) => a.indexOf(w) === i).slice(0, 4);
    const sents = JP.SENTS.filter(s => s.l < n);
    const items = pickW.map((w, i) => i % 2 ? P.j2e(w) : P.e2j(w));
    const s1 = JP.pick(sents, 3);
    if (s1[0]) items.push(P.e2js(s1[0]));
    if (s1[1]) items.push(P.listenMc(s1[1], sents));
    const f = s1[2] && P.fill(s1[2]); if (f) items.push(f);
    return items;
  };

  /* ---------- quiz runner ---------- */
  JP.Quiz = function (el, items, opt) {
    opt = opt || {};
    items = items.filter(Boolean);
    let i = 0, answered = false, results = [];
    const rows = [];
    function show() {
      answered = false;
      const it = items[i];
      const pct = Math.round(i / items.length * 100);
      el.innerHTML = `<div class="quiz">
        <div class="qhead"><span>${opt.title ? esc(opt.title) + ' · ' : ''}Question ${i + 1} of ${items.length}</span><div class="qbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div>
        <div class="qcard">${body(it)}</div>
        <div class="qfb" aria-live="polite"></div></div>`;
      wire(it);
    }
    const jpLine = (s, g) => `<div class="qjp"><div class="ro">${esc(s.ro)}</div>${S.set.script ? `<div class="ja" lang="ja">${esc(s.ja)}</div>` : ''}${JP.sayBtns(s.s || s.ja, g)}</div>`;
    const input = (ph) => `<form class="qform" autocomplete="off"><input class="qin" type="text" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${esc(ph || 'Type romaji…')}" aria-label="Your answer"><button class="btn primary" type="submit">Check</button><button class="btn ghost" type="button" data-skip>Show answer</button></form>`;
    function body(it) {
      const lab = `<p class="qlab">${esc(it.label)}</p>`;
      switch (it.type) {
        case 'e2j': case 'e2js': return lab + `<p class="qprompt">${esc(it.q)}</p>` + input();
        case 'j2e': return lab + jpLine(it.show) + input('Type the meaning in English…');
        case 'listen': return lab + `<div class="qlisten">${JP.sayBtns(it.show.s || it.show.ja)}</div>` + input();
        case 'mc': return lab + `<div class="qlisten">${JP.sayBtns(it.show.ja)}</div><div class="qopts">${it.opts.map((o, k) => `<button type="button" class="btn opt" data-opt="${k}"><b>${k + 1}</b> ${esc(o)}</button>`).join('')}</div>`;
        case 'fill': return lab + `<p class="qsub">${esc(it.show.en)}</p><form class="qform fillf" autocomplete="off"><span class="filltext">${it.toks.map((t, k) => k === it.at ? `<input class="qin blank" type="text" size="5" autocapitalize="off" spellcheck="false" aria-label="Missing particle">` : esc(t)).join(' ')}</span><span class="row"><button class="btn primary" type="submit">Check</button><button class="btn ghost" type="button" data-skip>Show answer</button></span></form>`;
        case 'order': return lab + `<p class="qsub">${esc(it.show.en)}</p><div class="ordout" aria-label="Your sentence"></div><div class="ordin">${it.toks.map((t, k) => `<button type="button" class="tok" data-k="${k}">${esc(t)}</button>`).join('')}</div><div class="row"><button class="btn primary" type="button" data-check>Check</button><button class="btn ghost" type="button" data-clear>Clear</button><button class="btn ghost" type="button" data-skip>Show answer</button></div>`;
        case 'respond': {
          const r = it.talk.roles;
          return lab + `<p class="qsub">${md(it.talk.scene)}</p>` + (it.prev ? `<div class="qprev"><span class="who">${esc(r[it.prev[0]][0])}:</span> ${jpLine({ro: it.prev[1], ja: it.prev[2]}, r[it.prev[0]][1])}<div class="tiny muted">${esc(it.prev[3])}</div></div>` : '') + `<p class="qprompt">${esc(it.q)}</p>` + input('Type your reply in romaji…');
        }
        case 'self': return lab + jpLine(it.show) + `<div class="row"><button class="btn primary" type="button" data-reveal>Show the meaning</button></div>`;
      }
      return '';
    }
    function wire(it) {
      const f = el.querySelector('.qform'), inp = el.querySelector('.qin');
      if (f) f.addEventListener('submit', e => { e.preventDefault(); if (answered) return next(); grade(it, inp.value); });
      const sk = el.querySelector('[data-skip]'); if (sk) sk.onclick = () => grade(it, '', true);
      if (inp) setTimeout(() => inp.focus(), 30);
      if (it.type === 'listen' || it.type === 'mc' || (it.type === 'j2e' && S.set.autoplay)) setTimeout(() => { const b = el.querySelector('.qcard .say'); if (b) b.click(); }, 250);
      if (it.type === 'mc') el.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { if (!answered) grade(it, +b.dataset.opt); });
      if (it.type === 'order') {
        const out = el.querySelector('.ordout'), pool = el.querySelector('.ordin');
        pool.addEventListener('click', e => { const b = e.target.closest('.tok'); if (!b || answered) return; out.appendChild(b); });
        out.addEventListener('click', e => { const b = e.target.closest('.tok'); if (!b || answered) return; pool.appendChild(b); });
        el.querySelector('[data-clear]').onclick = () => [...out.children].forEach(b => pool.appendChild(b));
        el.querySelector('[data-check]').onclick = () => { if (answered) return next(); grade(it, [...out.children].map(b => b.textContent).join(' ')); };
      }
      if (it.type === 'self') el.querySelector('[data-reveal]').onclick = () => {
        answered = true;
        el.querySelector('.qfb').innerHTML = `<div class="fb neutral"><p class="big">${esc(it.show.en)}</p><p>Did you understand it?</p><div class="row"><button class="btn good" data-self="1">Yes</button><button class="btn bad" data-self="0">Not really</button></div></div>`;
        el.querySelectorAll('[data-self]').forEach(b => b.onclick = () => { record(it, b.dataset.self === '1', ''); next(); });
      };
    }
    function record(it, ok, given) {
      results.push({it, ok, given});
      JP.missed(it.ids, !ok);
      JP.studied();
    }
    function grade(it, val, skipped) {
      if (answered) return;
      answered = true;
      let ok = false, r = {}, note = '';
      if (skipped) ok = false;
      else if (it.type === 'j2e') { r = JP.checkEn(val, it.en); ok = r.ok; }
      else if (it.type === 'mc') ok = val === it.correct;
      else if (it.type === 'fill') { r = JP.check(val, it.ans); ok = r.ok; }
      else { r = JP.check(val, it.ans, it.pat); ok = r.ok; }
      if (ok && r.typo) note = 'Accepted, but check the spelling.';
      else if (ok && r.free) note = 'Good: that fits. Here is one model answer.';
      else if (ok && r.exact === false) note = 'Correct. Standard spelling, with long vowels marked: <b>' + esc(r.best) + '</b>';
      else if (!ok && r.close) note = 'Very close. Compare carefully with the answer below.';
      if (ok && it.type === 'e2j' && r.best && JP.canon(r.best) !== JP.canon(it.show.ro) && !JP.canon(r.best).startsWith(JP.canon(it.show.ro).slice(0, 3))) note = 'Also correct. The word from this lesson: <b>' + esc(it.show.ro) + '</b>';
      record(it, ok, val);
      const s = it.show, g = it.talk ? (it.talk.roles.y || [])[1] : 'f';
      const shown = it.type === 'fill' ? {ro: s.ro, ja: s.ja, en: s.en} : s;
      const extra = it.type === 'e2j' || it.type === 'j2e' || it.type === 'listen' ? (s.n ? `<p class="small muted">${md(s.n)}</p>` : '') : '';
      const right = it.type === 'fill' ? `<p>Missing particle: <b class="ro">${esc(it.ans.join(' / '))}</b></p>` : '';
      const given = typeof val === 'string' && val.trim() ? `<p class="small">You wrote: <span class="ro">${esc(val)}</span></p>` : '';
      const override = !ok && (it.type === 'j2e') && val && val.trim() ? `<button type="button" class="linkbtn" data-override>I was right</button>` : '';
      el.querySelector('.qfb').innerHTML = `<div class="fb ${ok ? 'good' : 'bad'}">
        <p class="verdict">${ok ? '✓ Correct' : skipped ? 'Answer' : '✗ Not quite'}</p>${note ? `<p class="small">${note}</p>` : ''}${right}
        <div class="qjp"><div class="ro">${esc(shown.ro)}</div>${S.set.script ? `<div class="ja" lang="ja">${esc(shown.ja)}</div>` : ''}${JP.sayBtns(shown.s || shown.ja, g)}</div>
        <p class="en">${esc(shown.en)}</p>${extra}${ok ? '' : given}
        <div class="row"><button type="button" class="btn primary" data-next>${i + 1 < items.length ? 'Next' : 'See results'} →</button>${override}</div></div>`;
      const nb = el.querySelector('[data-next]'); nb.onclick = next; setTimeout(() => nb.focus(), 30);
      const ov = el.querySelector('[data-override]');
      if (ov) ov.onclick = () => { results[results.length - 1].ok = true; JP.missed(it.ids, false); S.miss[it.ids[0]] = Math.max(0, (S.miss[it.ids[0]] || 1) - 1); ov.replaceWith(Object.assign(document.createElement('span'), {className: 'small', textContent: 'Counted as correct.'})); };
      if (!ok && it.type !== 'mc') { const b = el.querySelector('.qfb .say'); if (b) setTimeout(() => b.click(), 150); }
      else if (ok && (it.type === 'e2j' || it.type === 'e2js' || it.type === 'respond')) { const b = el.querySelector('.qfb .say'); if (b && S.set.autoplay) setTimeout(() => b.click(), 150); }
    }
    function next() {
      i++;
      if (i < items.length) return show();
      finish();
    }
    function finish() {
      const score = results.filter(r => r.ok).length, pct = Math.round(score / results.length * 100);
      const missed = results.filter(r => !r.ok);
      S.quizzes.push({t: Date.now(), k: opt.kind || 'practice', s: pct}); if (S.quizzes.length > 200) S.quizzes.shift(); JP.save();
      const pass = opt.pass != null ? pct >= opt.pass : null;
      el.innerHTML = `<div class="quiz done"><div class="score ${pass === false ? 'bad' : 'good'}"><span class="num">${score}/${results.length}</span><span>${pct}%</span></div>
        ${opt.pass != null ? `<p class="lede">${pass ? esc(opt.passText || 'Passed! Well done.') : esc(opt.failText || 'Not yet: review the missed items and try again.')}</p>` : ''}
        ${missed.length ? `<h3>To review</h3><ul class="missed">${missed.map(r => `<li><span class="ro">${esc(r.it.show.ro)}</span> <span class="ja" lang="ja">${esc(r.it.show.ja)}</span> ${JP.sayBtns(r.it.show.s || r.it.show.ja, 'f', true)}<br><span class="muted small">${esc(r.it.show.en)}</span></li>`).join('')}</ul>` : '<p>No mistakes. Excellent.</p>'}
        <div class="row">${missed.length ? '<button type="button" class="btn" data-again>Practise the missed ones</button>' : ''}<button type="button" class="btn" data-redo>New set</button>${opt.backHref ? `<a class="btn ghost" href="${opt.backHref}">${esc(opt.backText || 'Back')}</a>` : ''}</div></div>`;
      const ag = el.querySelector('[data-again]'); if (ag) ag.onclick = () => JP.Quiz(el, missed.map(r => Object.assign({}, r.it)), Object.assign({}, opt, {onDone: null, kind: 'retry'}));
      el.querySelector('[data-redo]').onclick = () => opt.remake ? JP.Quiz(el, opt.remake(), opt) : JP.Quiz(el, JP.shuffle(items), opt);
      if (opt.onDone) opt.onDone(pct, results);
    }
    if (!items.length) { el.innerHTML = '<p class="muted">Nothing to practise here yet.</p>'; return; }
    show();
  };
  /* Enter on the feedback "Next" button is handled by the button itself; keys 1–4 pick multiple-choice options */
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    const n = +e.key;
    if (n >= 1 && n <= 4) { const b = document.querySelector(`.quiz [data-opt="${n - 1}"]`); if (b) { b.click(); e.preventDefault(); } }
  });

  /* ---------- flashcards ---------- */
  JP.Cards = function (el, ids, opt) {
    opt = opt || {};
    let q = ids.slice(), done = 0, again = 0, k = 0;
    const start = q.length;
    function show() {
      if (!q.length) return finish();
      const id = q[0], w = JP.V[id], c = S.srs[id] || {r: 0, i: 0, e: 2.5, d: 0, l: 0, n: 1};
      const dir = opt.dir || (c.n || c.r % 2 === 0 ? 'je' : 'ej');
      const front = dir === 'je'
        ? `<div class="cfront"><p class="clab">What does this mean?</p><div class="cbig ro">${esc(w.ro)}</div>${S.set.script ? `<div class="cja" lang="ja">${esc(w.ja)}</div>` : ''}${JP.sayBtns(w.s || w.ja)}</div>`
        : `<div class="cfront"><p class="clab">How do you say this in Japanese?</p><div class="cbig">${esc(P.promptEn(w))}</div><form class="cform" autocomplete="off"><input class="qin" type="text" autocapitalize="off" spellcheck="false" placeholder="Type it to check yourself (optional)" aria-label="Your answer"></form></div>`;
      el.innerHTML = `<div class="cards"><div class="qhead"><span>${q.length} card${q.length === 1 ? '' : 's'} left${c.n ? ' · <b>new word</b>' : ''}</span><div class="qbar"><i style="width:${Math.round(done / Math.max(1, start + again) * 100)}%"></i></div></div>
        <div class="card flash">${front}<div class="cback" hidden></div>
        <div class="row center"><button type="button" class="btn primary" data-flip>Show answer <kbd>Space</kbd></button></div>
        <div class="grades" hidden>${['Again', 'Hard', 'Good', 'Easy'].map((g, gi) => `<button type="button" class="btn g${gi}" data-grade="${gi}"><b>${g}</b><small>${JP.ivlLabel(c, gi)}</small><kbd>${gi + 1}</kbd></button>`).join('')}</div></div></div>`;
      const inp = el.querySelector('.cform .qin');
      if (inp) { setTimeout(() => inp.focus(), 30); el.querySelector('.cform').onsubmit = e => { e.preventDefault(); flip(); }; }
      if (dir === 'je' && S.set.autoplay) setTimeout(() => { const b = el.querySelector('.cfront .say'); if (b) b.click(); }, 200);
      el.querySelector('[data-flip]').onclick = flip;
      el.querySelectorAll('[data-grade]').forEach(b => b.onclick = () => grade(+b.dataset.grade));
      function flip() {
        const back = el.querySelector('.cback');
        if (!back.hidden) return;
        let verdict = '';
        if (inp && inp.value.trim()) { const r = JP.check(inp.value, P.wordAnswers(w)); verdict = `<p class="verdict ${r.ok ? 'good' : 'bad'}">${r.ok ? '✓ You got it' : '✗ You wrote: ' + esc(inp.value)}</p>`; }
        back.innerHTML = verdict + (dir === 'je' ? `<div class="cbig">${esc(w.en)}</div>` : `<div class="cbig ro">${esc(w.ro)}</div>${S.set.script ? `<div class="cja" lang="ja">${esc(w.ja)}</div>` : ''}${JP.sayBtns(w.s || w.ja)}`)
          + (w.v ? `<p class="small">Polite: <span class="ro">${esc(JP.verb(w, 'masu').ro)}</span> · te-form: <span class="ro">${esc(JP.verb(w, 'te').ro)}</span></p>` : '')
          + (w.n ? `<p class="small muted">${md(w.n)}</p>` : '')
          + (w.x ? `<div class="cex"><span class="ro">${esc(w.x[0])}</span> ${JP.sayBtns(w.x[1], 'f', true)}<br><span class="ja" lang="ja">${esc(w.x[1])}</span><br><span class="muted">${esc(w.x[2])}</span></div>` : '');
        back.hidden = false;
        el.querySelector('[data-flip]').parentNode.hidden = true;
        el.querySelector('.grades').hidden = false;
        if (dir === 'ej' && S.set.autoplay) setTimeout(() => { const b = back.querySelector('.say'); if (b) b.click(); }, 150);
      }
      el._flip = flip;
      el._grade = g => { if (!el.querySelector('.grades').hidden) grade(g); };
    }
    function grade(g) {
      const id = q.shift();
      JP.srsGrade(id, g);
      if (g === 0) { S.miss[id] = (S.miss[id] || 0) + 1; q.push(id); again++; JP.save(); }
      else done++;
      k++;
      show();
    }
    function finish() {
      el._flip = el._grade = null;
      el.innerHTML = `<div class="quiz done"><div class="score good"><span class="num">${k}</span><span>reviews</span></div><p class="lede">${opt.doneText || 'Done for now. Cards come back when they are due, so a little every day works best.'}</p><div class="row"><a class="btn" href="#/review">Review centre</a><a class="btn ghost" href="#/">Dashboard</a></div></div>`;
      if (opt.onDone) opt.onDone();
    }
    show();
  };
  document.addEventListener('keydown', e => {
    const el = document.querySelector('.cards');
    if (!el) return;
    const host = el.parentNode;
    if (e.target.matches('input, textarea, select') && e.key !== 'Enter') return;
    if ((e.key === ' ' || e.key === 'Enter') && host._flip && !e.target.matches('button')) { e.preventDefault(); host._flip(); }
    else if (['1', '2', '3', '4'].includes(e.key) && host._grade && !e.target.matches('input')) { e.preventDefault(); host._grade(+e.key - 1); }
  });

  /* ---------- conversations ---------- */
  JP.Talk = function (el, t, mode) {
    const roles = t.roles;
    const who = r => `<span class="who r-${r}">${esc(roles[r][0])}</span>`;
    const line = (ln, opts) => `<div class="tl r-${ln[0]}${opts && opts.hideEn ? '' : ''}">${who(ln[0])}<div class="tb"><div class="ro">${esc(ln[1])}</div>${S.set.script ? `<div class="ja" lang="ja">${esc(ln[2])}</div>` : ''}<div class="en">${esc(ln[3])}</div></div>${JP.sayBtns(ln[2], roles[ln[0]][1], true)}</div>`;
    if (mode !== 'practice') {
      el.innerHTML = `<div class="talk"><div class="row"><button type="button" class="btn" data-playall>▶ Play the whole conversation</button><label class="chk"><input type="checkbox" data-hideen> Hide English</label></div>
        <div class="tlines">${t.lines.map(ln => line(ln)).join('')}</div></div>`;
      el.querySelector('[data-hideen]').onchange = e => el.querySelector('.tlines').classList.toggle('noen', e.target.checked);
      el.querySelector('[data-playall]').onclick = () => {
        const btns = [...el.querySelectorAll('.tl .say:not(.slow)')];
        let k = 0;
        const step = () => { if (k >= btns.length) return; const b = btns[k++]; b.scrollIntoView({block: 'nearest', behavior: 'smooth'}); JP.audio.play(b.dataset.say, {g: b.dataset.g, btn: b, onend: () => setTimeout(step, 450)}); };
        step();
      };
      return;
    }
    // practice: you play the "You" part
    let k = 0, score = 0, turns = 0;
    el.innerHTML = `<div class="talk practice"><div class="tlines"></div><div class="tturn"></div></div>`;
    const box = el.querySelector('.tlines'), turn = el.querySelector('.tturn');
    function step() {
      if (k >= t.lines.length) {
        turn.innerHTML = `<div class="fb good"><p class="verdict">Conversation complete</p><p>${score} of ${turns} replies accepted.</p><div class="row"><button type="button" class="btn" data-restart>Practise again</button></div></div>`;
        turn.querySelector('[data-restart]').onclick = () => JP.Talk(el, t, 'practice');
        JP.studied(); return;
      }
      const ln = t.lines[k];
      if (ln[0] !== 'y') {
        box.insertAdjacentHTML('beforeend', line(ln));
        const b = box.lastElementChild.querySelector('.say:not(.slow)');
        k++;
        if (S.set.autoplay && b) JP.audio.play(ln[2], {g: roles[ln[0]][1], btn: b, onend: () => setTimeout(step, 300)}) || setTimeout(step, 600);
        else setTimeout(step, 500);
        box.lastElementChild.scrollIntoView({block: 'nearest', behavior: 'smooth'});
        return;
      }
      const o = ln[4] || {};
      turns++;
      turn.innerHTML = `<div class="yourturn"><p class="qlab">Your turn</p><p class="qprompt">${esc(o.t || 'Reply.')}</p>${o.h ? `<p class="small muted">Hint: ${esc(o.h)}</p>` : ''}
        <form class="qform" autocomplete="off"><input class="qin" type="text" autocapitalize="off" spellcheck="false" placeholder="Type your reply in romaji…" aria-label="Your reply"><button class="btn primary" type="submit">Say it</button><button class="btn ghost" type="button" data-hint>Show a model answer</button></form><div class="qfb"></div></div>`;
      const inp = turn.querySelector('.qin'); setTimeout(() => inp.focus(), 30);
      let tried = 0;
      const accept = (ok, given, note) => {
        if (ok) score++;
        box.insertAdjacentHTML('beforeend', `<div class="tl r-y ${ok ? '' : 'missed'}">${who('y')}<div class="tb">${given ? `<div class="ro">${esc(given)}</div>` : ''}<div class="model">${given && ok ? 'Model: ' : ''}<span class="ro">${esc(ln[1])}</span>${S.set.script ? ` <span class="ja" lang="ja">${esc(ln[2])}</span>` : ''}</div><div class="en">${esc(ln[3])}</div>${note ? `<div class="small muted">${note}</div>` : ''}</div>${JP.sayBtns(ln[2], roles.y[1], true)}</div>`);
        const b = box.lastElementChild.querySelector('.say:not(.slow)');
        k++; turn.innerHTML = '';
        box.lastElementChild.scrollIntoView({block: 'nearest', behavior: 'smooth'});
        if (S.set.autoplay && b) JP.audio.play(ln[2], {g: roles.y[1], btn: b, onend: () => setTimeout(step, 350)}) || setTimeout(step, 700);
        else setTimeout(step, 700);
      };
      turn.querySelector('form').onsubmit = e => {
        e.preventDefault();
        const r = JP.check(inp.value, [ln[1], ...(o.alt || [])], o.pat);
        if (r.ok) return accept(true, inp.value, r.free ? 'Your own answer fits.' : r.typo ? 'Accepted (small spelling slip).' : '');
        tried++;
        if (tried < 2) { turn.querySelector('.qfb').innerHTML = `<div class="fb bad"><p>${r.close ? 'Very close. ' : ''}Not quite. Try again, or show a model answer.</p></div>`; inp.select(); return; }
        accept(false, inp.value, 'Compare your reply with the model.');
      };
      turn.querySelector('[data-hint]').onclick = () => accept(false, '', '');
    }
    step();
  };
})();
