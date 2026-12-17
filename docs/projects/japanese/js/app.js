/* Learning Japanese: pages and navigation.
   Routes: #/ dashboard · #/lessons · #/lesson/N · #/words · #/grammar[/id] · #/talk[/id[/practice]] · #/builder
   #/review[/cards|/practice/<mode>|/difficult] · #/final · #/sounds · #/settings */
(function () {
  'use strict';
  const JP = window.JP, S = JP.S, P = JP.P, esc = JP.esc, md = JP.md;
  const app = document.getElementById('app');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const NL = JP.LESSONS.length;
  const PASS = 80, FINAL_PASS = 70;

  /* ---------- small pieces ---------- */
  const say = (w, g, sm) => JP.sayBtns(w.s || w.ja, g, sm);
  const jaT = (ja, cls) => S.set.script ? `<span class="ja${cls ? ' ' + cls : ''}" lang="ja">${esc(ja)}</span>` : '';
  const REG = {polite: ['polite', 'Polite: safe with anyone'], casual: ['casual', 'Casual: friends and family only'], formal: ['very polite', 'Very polite: you will mostly hear it from staff'], avoid: ['use with care', 'Can sound rude or cold: see the note']};
  const regBadge = w => w.r ? `<span class="badge r-${w.r}" title="${esc(REG[w.r][1])}">${esc(REG[w.r][0])}</span>` : '';
  const kindBadge = w => w.v ? `<span class="badge k">${esc(JP.verbClass(w))}</span>` : w.a ? `<span class="badge k">${w.a === 'na' ? 'na-adjective' : 'i-adjective' + (w.a === 'ii' ? ' (irregular)' : '')}</span>` : '';
  const star = id => `<button type="button" class="star" data-star="${esc(id)}" aria-pressed="${!!S.star[id]}" title="${S.star[id] ? 'Remove from' : 'Add to'} my difficult words" aria-label="Mark as difficult">${S.star[id] ? '★' : '☆'}</button>`;
  const status = n => { const l = S.lessons[n]; if (!l) return 'new'; if (l.best != null && l.best >= PASS) return 'done'; return l.opened ? 'started' : 'new'; };
  const STATUS = {done: 'Passed', started: 'In progress', new: 'Not started'};
  const nextLesson = () => { for (const L of JP.LESSONS) if (status(L.n) !== 'done') return L; return null; };
  const furthest = () => Math.max(1, ...JP.LESSONS.filter(L => S.lessons[L.n] && S.lessons[L.n].opened).map(L => L.n));
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : (b || a + 's'));
  const exItem = (e, g, note) => `<li class="ex"><div class="exl"><div class="ro">${esc(e[0])}</div>${jaT(e[1])}<div class="en">${esc(e[2])}</div>${note ? `<div class="small muted">${md(note)}</div>` : ''}</div>${JP.sayBtns(e[1], g)}</li>`;
  const cellHTML = c => {
    if (typeof c !== 'string' || !c.includes('|')) return md(String(c));
    const [r, j] = c.split('|');
    return `<span class="ro">${esc(r)}</span>${S.set.script ? `<br><span class="ja" lang="ja">${esc(j)}</span>` : ''} ${JP.sayBtns(j.split(' / ')[0], 'f', true)}`;
  };
  function srsCounts() {
    const d = JP.srsDue();
    let learned = 0, strong = 0;
    for (const c of Object.values(S.srs)) { if (!c.n && c.r >= 1) learned++; if (c.i >= 21) strong++; }
    return {due: d.due.length, fresh: d.fresh.length, freshTotal: d.freshTotal, total: Object.keys(S.srs).length, learned, strong};
  }
  function page(html, cls) { app.innerHTML = `<div class="page ${cls || ''}">${html}</div>`; }
  function hero(kicker, title, lede, extra) {
    return `<section class="jhero band"><div class="wrap">${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${extra || ''}</div></section>`;
  }

  /* ---------- dashboard ---------- */
  function dashboard() {
    const c = srsCounts(), nx = nextLesson(), passed = JP.LESSONS.filter(L => status(L.n) === 'done').length;
    const days = Object.keys(S.log).length, streak = JP.streak();
    const first = !Object.keys(S.lessons).length;
    const todo = c.due + c.fresh;
    const stats = [[passed + '/' + NL, 'lessons passed'], [c.learned, 'words practised'], [c.strong, 'words in long-term memory'], [todo, 'cards to review today'], [streak, streak === 1 ? 'day streak' : 'days in a row'], [days, 'days studied']];
    const heat = (() => {
      const out = [], d = new Date(); d.setDate(d.getDate() - 34);
      for (let i = 0; i < 35; i++) {
        const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const v = S.log[k] || 0; out.push(`<i class="h${v === 0 ? 0 : v < 10 ? 1 : v < 30 ? 2 : 3}" title="${k}: ${v} answers or reviews"></i>`);
        d.setDate(d.getDate() + 1);
      }
      return out.join('');
    })();
    const weeks = JP.WEEKS.map((wk, i) => {
      const ls = JP.LESSONS.filter(L => L.week === i + 1);
      return `<div class="wk"><h3>Week ${i + 1} · ${esc(wk)}</h3><div class="plan">${ls.map(L => {
        const st = status(L.n), b = (S.lessons[L.n] || {}).best;
        return `<a class="day st-${st}${nx && nx.n === L.n ? ' next' : ''}" href="#/lesson/${L.n}"><span class="dn">Day ${L.n}</span><b>${esc(L.title)}</b><span class="ds">${st === 'done' ? '✓ ' + b + '%' : st === 'started' ? (b != null ? 'Best ' + b + '%' : 'Started') : ''}</span></a>`;
      }).join('')}</div></div>`;
    }).join('');
    const f = S.final;
    page(hero('Personal projects · 30-day course', 'Learning Japanese',
      'Practical, conversational Japanese for complete beginners. About 400 high-frequency words and 20 sentence patterns, chosen so you can build your own sentences, taught through romaji with Japanese script and audio for everything.',
      `<div class="stats6">${stats.map(s => `<div class="st"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>`) + `
      <section class="band"><div class="wrap">
        <div class="grid g2 today">
          <div class="card big">
            <p class="kicker2">${first ? 'Start here' : nx ? 'Continue' : 'Course complete'}</p>
            ${nx ? `<h2>Day ${nx.n}: ${esc(nx.title)}</h2><ul class="goals">${nx.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
              <div class="row"><a class="btn primary" href="#/lesson/${nx.n}">${status(nx.n) === 'started' ? 'Continue' : 'Start'} lesson ${nx.n} →</a>${todo ? `<a class="btn" href="#/review/cards">Review ${plural(todo, 'card')} first</a>` : ''}</div>`
              : `<h2>All 30 lessons passed</h2><p>${f && f.best >= FINAL_PASS ? 'You have also passed the final assessment. Keep your words fresh with daily flashcards.' : 'Take the final assessment to check everything you have learned.'}</p><div class="row"><a class="btn primary" href="#/final">Final assessment →</a><a class="btn" href="#/review">Review centre</a></div>`}
          </div>
          <div class="card">
            <h3>Your daily routine (30–45 minutes)</h3>
            <ol class="routine">
              <li><b>Flashcards, 5–10 min.</b> Clear the cards that are due. ${todo ? `<a href="#/review/cards">${plural(todo, 'card')} waiting</a>.` : 'Nothing due right now.'}</li>
              <li><b>New lesson, 20–25 min.</b> Listen to every word and example, say them aloud, and copy the word table and pattern into your notebook.</li>
              <li><b>Write it down, 5–10 min.</b> Do the handwritten exercises from memory, then check.</li>
              <li><b>Mastery check, 5 min.</b> Score ${PASS}% or more to pass the lesson. If you miss, review and retry tomorrow.</li>
            </ol>
            <div class="heat" aria-label="Study activity, last 5 weeks">${heat}</div><p class="tiny muted">Your last five weeks: each square is a day.</p>
          </div>
        </div>
      </div></section>
      <section class="band sec"><div class="wrap">
        <div class="row"><h2>The 30-day plan</h2><span class="spacer"></span><a class="btn ghost" href="#/lessons">All lessons with goals</a></div>
        <p class="intro">Go at your own pace: one lesson a day is the plan, but repeat a day whenever you need to. Every lesson has new words, a pronunciation tip, a short grammar point, examples, a conversation, exercises to write by hand, a review of earlier lessons and a short mastery check.</p>
        ${weeks}
        <a class="final-tile card" href="#/final"><b>Final assessment</b><span>30 questions across real situations, listening, grammar, sentences and vocabulary. Pass mark ${FINAL_PASS}%.</span><span class="ds">${f ? 'Best: ' + f.best + '%' + (f.best >= FINAL_PASS ? ' ✓ passed' : '') : 'Recommended after day 30'}</span></a>
      </div></section>
      <section class="band sec"><div class="wrap grid g3">
        <div><h3>Romaji first</h3><p class="small muted">Everything is written in romaji (Japanese in the Latin alphabet), with the Japanese script beside it so you get used to seeing it. You never need to read kana or kanji. Long vowels are marked: <span class="ro">ō</span> is said for two beats. <a href="#/sounds">How to read romaji</a>.</p></div>
        <div><h3>Listen to everything</h3><p class="small muted">Every word and sentence has a speaker button, and a <b>slow</b> button. Audio uses your device’s own Japanese voice, or recorded clips when your device has none. <a href="#/settings">Audio settings</a>.</p></div>
        <div><h3>Your notebook</h3><p class="small muted">Give each lesson a page: copy the word table, the sentence pattern and three examples of your own. Writing by hand fixes words in memory far better than reading. Each lesson can also be printed.</p></div>
      </div></section>`, 'dash');
  }

  /* ---------- all lessons ---------- */
  function lessons() {
    page(hero('Learning Japanese', 'Lessons', 'Thirty lessons in five weeks. Each takes 30–45 minutes. You can open any lesson at any time, but they build on each other, so the order matters.') + `
      <section class="band"><div class="wrap">${JP.WEEKS.map((wk, i) => `<h2 class="wkh">Week ${i + 1} · ${esc(wk)}</h2><div class="lgrid">${JP.LESSONS.filter(L => L.week === i + 1).map(L => {
        const st = status(L.n), b = (S.lessons[L.n] || {}).best;
        return `<a class="lcard card st-${st}" href="#/lesson/${L.n}"><span class="dn">Day ${L.n} · ${STATUS[st]}${b != null ? ' · best ' + b + '%' : ''}</span><h3>${esc(L.title)}</h3><ul>${L.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul><span class="small muted">${plural(L.words.length, 'new word')} · ${L.gram.ids.map(id => esc(JP.GRAM[id].title)).join(' · ') || 'politeness basics'}</span></a>`;
      }).join('')}</div>`).join('')}
      <a class="final-tile card" href="#/final"><b>Final assessment</b><span>Check everything from the course in 30 questions.</span></a></div></section>`);
  }

  /* ---------- grammar block ---------- */
  function gramHTML(g, opts) {
    opts = opts || {};
    const tbl = g.table ? `<div class="tscroll"><table class="gtab"><thead><tr>${g.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map(r => `<tr>${r.map(c => `<td>${cellHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const cas = g.casual && g.casual.length ? `<h4>Polite and casual</h4><div class="tscroll"><table class="gtab"><thead><tr><th>Polite</th><th>Casual</th><th>Note</th></tr></thead><tbody>${g.casual.map(r => `<tr><td class="ro">${esc(r[0])}</td><td class="ro">${esc(r[1])}</td><td>${md(r[2] || '')}</td></tr>`).join('')}</tbody></table></div>` : '';
    return `<div class="gram">
      <div class="formula"><div class="f1">${md(g.formula[0])}</div><div class="f2">${esc(g.formula[1])}</div></div>
      <p class="gist">${md(g.gist)}</p>
      ${g.body.map(p => `<p>${md(p)}</p>`).join('')}${tbl}
      <h4>Examples</h4><ul class="exs">${g.examples.map(e => exItem(e, 'f', e[3])).join('')}</ul>
      ${cas}${g.tips && g.tips.length ? `<h4>Tips</h4><ul class="tips">${g.tips.map(t => `<li>${md(t)}</li>`).join('')}</ul>` : ''}
      ${opts.link ? `<p class="small"><a href="#/grammar/${g.id}">Open “${esc(g.title)}” in the grammar reference →</a></p>` : ''}</div>`;
  }

  /* ---------- one lesson ---------- */
  const SECS = [['words', 'New words'], ['sounds', 'Pronunciation'], ['grammar', 'Grammar'], ['examples', 'Examples'], ['talk', 'Conversation'], ['write', 'Write it down'], ['review', 'Review'], ['mastery', 'Mastery check']];
  function wordTable(ws) {
    return `<div class="tscroll"><table class="words"><thead><tr><th>Romaji</th>${S.set.script ? '<th>Japanese</th>' : ''}<th>English</th><th>Notes</th><th><span class="sr">Audio and star</span></th></tr></thead><tbody>${ws.map(w => `<tr>
      <td class="ro wro">${esc(w.ro)}</td>${S.set.script ? `<td lang="ja" class="ja">${esc(w.ja)}</td>` : ''}<td>${esc(w.en)}</td>
      <td class="small">${regBadge(w)}${kindBadge(w)}${w.v ? ` polite: <span class="ro">${esc(JP.verb(w, 'masu').ro)}</span>` : ''}${w.n ? `<div class="muted">${md(w.n)}</div>` : ''}${w.x ? `<div class="wx"><span class="ro">${esc(w.x[0])}</span> ${JP.sayBtns(w.x[1], 'f', true)}<br><span class="muted">${esc(w.x[2])}</span></div>` : ''}</td>
      <td class="acts">${say(w)}${star(w.id)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function lesson(n) {
    const L = JP.LESSONS[n - 1];
    if (!L) return notFound();
    const st = JP.lesson(n);
    if (!st.opened) { st.opened = JP.today(); JP.save(); }
    const added = JP.srsAdd(L.words.map(w => w.id));
    const done = k => !!st.sec[k];
    const tick = k => `<button type="button" class="tick${done(k) ? ' on' : ''}" data-tick="${k}" aria-pressed="${done(k)}">${done(k) ? '✓ Done' : 'Mark as done'}</button>`;
    const sec = (k, title, body, sub) => `<section class="lsec" id="s-${k}"><div class="lsh"><h2><span class="sn">${SECS.findIndex(s => s[0] === k) + 1}</span>${title}</h2>${k === 'mastery' || k === 'review' ? '' : tick(k)}</div>${sub ? `<p class="intro">${sub}</p>` : ''}${body}</section>`;
    const prev = JP.LESSONS[n - 2], next = JP.LESSONS[n];
    const nDone = SECS.filter(s => done(s[0])).length;
    const talks = L.talk.map(id => JP.TALK[id]).filter(Boolean);
    page(`<section class="jhero band lhero"><div class="wrap">
        <p class="kicker"><a href="#/">Learning Japanese</a> · Week ${L.week} · Day ${L.n} of ${NL}</p>
        <h1>${esc(L.title)}</h1>
        <div class="lgoals"><b>By the end of this lesson you can:</b><ul>${L.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
        <nav class="toc" aria-label="Lesson sections">${SECS.map(([k, t], i) => `<a href="#/lesson/${n}/${k}" class="${done(k) ? 'on' : ''}"><span>${i + 1}</span>${t}</a>`).join('')}</nav>
        <div class="row lmeta"><span>${nDone} of ${SECS.length} sections done${st.best != null ? ` · best mastery score ${st.best}%` : ''}</span><span class="spacer"></span><button type="button" class="btn" data-print>Print or save as PDF</button></div>
      </div></section>
      <div class="band lbody"><div class="wrap narrow">
      ${added && n > 1 ? `<p class="note small">${plural(added, 'word')} from this lesson added to your flashcards.</p>` : ''}
      ${sec('words', 'New words', wordTable(L.words) + `<div class="row"><button type="button" class="btn" data-wq>Quick practice: these words</button><span class="small muted">Tip: copy this table into your notebook, saying each word aloud as you write it.</span></div><div class="wq"></div>`,
        `${plural(L.words.length, 'word or phrase', 'words and phrases')}. Press the speaker to hear each one, or <b>slow</b> to hear it slowly. ☆ marks a word as difficult so it comes back more often.`)}
      ${sec('sounds', 'Pronunciation: ' + esc(L.pron.title), `<p>${md(L.pron.text)}</p><ul class="exs">${L.pron.say.map(e => `<li class="ex"><div class="exl"><div class="ro">${esc(e[0])}</div>${jaT(e[1])}<div class="en">${esc(e[2])}</div></div>${JP.sayBtns(e[3] || e[1])}</li>`).join('')}</ul><p class="small"><a href="#/sounds">The full pronunciation guide →</a></p>`)}
      ${sec('grammar', 'Grammar', `${L.gram.text.map(p => `<p>${md(p)}</p>`).join('')}${L.gram.ids.map(id => JP.GRAM[id] ? `<details class="gcard"${L.gram.ids.length === 1 ? ' open' : ''}><summary><b>${esc(JP.GRAM[id].title)}</b><span class="ro">${md(JP.GRAM[id].formula[0])}</span></summary>${gramHTML(JP.GRAM[id], {link: true})}</details>` : '').join('')}
        ${L.culture ? `<aside class="culture"><b>Culture note</b><p>${md(L.culture)}</p></aside>` : ''}`)}
      ${sec('examples', 'Examples', `<div class="row"><button type="button" class="btn" data-playall>▶ Play all</button><label class="chk"><input type="checkbox" data-hideen> Hide English (test yourself)</label></div><ul class="exs" id="lex">${L.ex.map(e => exItem(e, 'f', (e[3] || {}).n)).join('')}</ul>`,
        'Listen, then read each sentence aloud. Then hide the English and check that you can still understand every sentence.')}
      ${sec('talk', 'Conversation', talks.map(t => `<div class="talkbox card" data-talk="${t.id}"><div class="row"><h3>${esc(t.title)}</h3><span class="spacer"></span><div class="seg" role="group" aria-label="Mode"><button type="button" aria-pressed="true" data-mode="listen">Listen and read</button><button type="button" aria-pressed="false" data-mode="practice">Your turn</button></div></div><p class="small muted">${md(t.scene)}</p><div class="talkin"></div>${t.notes && t.notes.length ? `<div class="tnotes">${t.notes.map(x => `<p class="small">${md(x)}</p>`).join('')}</div>` : ''}</div>`).join(''),
        'First listen and read. Then choose <b>Your turn</b>: the other person speaks, and you type your replies in romaji. Different wording is accepted when it fits.')}
      ${sec('write', 'Write it down', `<ol class="write">${L.write.map(w => `<li><p>${md(w[0])}</p><button type="button" class="linkbtn" data-ans>Show answer</button><div class="ans" hidden>${md(w[1])}</div></li>`).join('')}</ol><button type="button" class="btn ghost" data-allans>Show all answers</button>`,
        'Write your answers by hand in your notebook, from memory, before you look. Saying them aloud as you write helps too.')}
      ${sec('review', 'Review of earlier lessons', `<div class="qhost" id="rvq"><div class="row"><button type="button" class="btn primary" data-rv>Start the review (${n > 1 ? 'about 8 questions' : '5 questions'})</button><span class="small muted">${n > 1 ? 'Words and sentences from earlier lessons, with extra weight on words you found hard.' : 'A first look at today’s words.'}</span></div></div>`)}
      ${sec('mastery', 'Mastery check', `<div class="qhost" id="msq"><div class="row"><button type="button" class="btn primary" data-ms>Start the mastery check (10 questions)</button><span class="small muted">Pass mark ${PASS}%.${st.best != null ? ` Your best so far: <b>${st.best}%</b>.` : ''}</span></div></div>`,
        'Mostly typing answers from memory, with a little listening and word order. Romaji spelling variations are accepted.')}
      <nav class="lnav">${prev ? `<a class="btn" href="#/lesson/${prev.n}">← Day ${prev.n}: ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/lesson/${next.n}">Day ${next.n}: ${esc(next.title)} →</a>` : `<a class="btn primary" href="#/final">Final assessment →</a>`}</nav>
      </div></div>`, 'lesson');
    // wiring
    $$('[data-tick]').forEach(b => b.onclick = () => { const k = b.dataset.tick; st.sec[k] = !st.sec[k]; JP.save(); b.classList.toggle('on', st.sec[k]); b.setAttribute('aria-pressed', st.sec[k]); b.textContent = st.sec[k] ? '✓ Done' : 'Mark as done'; tocSync(); });
    function tocSync() { $$('.toc a').forEach((a, i) => a.classList.toggle('on', !!st.sec[SECS[i][0]])); const t = $('.lmeta span'); if (t) t.textContent = `${SECS.filter(s => st.sec[s[0]]).length} of ${SECS.length} sections done${st.best != null ? ` · best mastery score ${st.best}%` : ''}`; }
    $('[data-print]').onclick = () => window.print();
    $('[data-wq]').onclick = () => {
      const ws = L.words.filter(w => w.ro.length > 1);
      const make = () => JP.shuffle(ws).slice(0, 8).map((w, i) => [P.e2j, P.j2e, P.dict][i % 3](w));
      JP.Quiz($('.wq'), make(), {title: 'These words', kind: 'words', remake: make});
    };
    $('[data-hideen]').onchange = e => $('#lex').classList.toggle('noen', e.target.checked);
    $('[data-playall]').onclick = () => {
      const btns = $$('#lex .say:not(.slow)'); let k = 0;
      const step = () => { if (k >= btns.length) return; const b = btns[k++]; b.scrollIntoView({block: 'nearest', behavior: 'smooth'}); JP.audio.play(b.dataset.say, {btn: b, onend: () => setTimeout(step, 600)}); };
      step();
    };
    $$('.talkbox').forEach(box => {
      const t = JP.TALK[box.dataset.talk], inner = $('.talkin', box);
      const set = m => { $$('[data-mode]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); JP.audio.stop(); JP.Talk(inner, t, m); };
      $$('[data-mode]', box).forEach(b => b.onclick = () => set(b.dataset.mode));
      set('listen');
    });
    $$('[data-ans]').forEach(b => b.onclick = () => { const a = b.nextElementSibling; a.hidden = !a.hidden; b.textContent = a.hidden ? 'Show answer' : 'Hide answer'; });
    $('[data-allans]').onclick = e => { const show = $$('.write .ans').some(a => a.hidden); $$('.write .ans').forEach(a => a.hidden = !show); $$('[data-ans]').forEach(b => b.textContent = show ? 'Hide answer' : 'Show answer'); e.target.textContent = show ? 'Hide all answers' : 'Show all answers'; };
    $('[data-rv]').onclick = () => JP.Quiz($('#rvq'), P.reviewFor(n), {title: 'Review', kind: 'review', remake: () => P.reviewFor(n), onDone: () => { st.sec.review = true; JP.save(); tocSync(); }});
    $('[data-ms]').onclick = () => JP.Quiz($('#msq'), P.mastery(L), {title: 'Mastery check', kind: 'mastery', pass: PASS, remake: () => P.mastery(L),
      passText: next ? `Lesson passed! Day ${next.n} is ready when you are.` : 'Lesson passed! You have finished all 30 lessons: try the final assessment.',
      failText: `Not yet: you need ${PASS}%. Look again at the missed items, then try a new set.`,
      backHref: next ? '#/lesson/' + next.n : '#/final', backText: next ? 'Next lesson →' : 'Final assessment →',
      onDone: pct => { st.best = Math.max(st.best || 0, pct); if (pct >= PASS) { st.sec.mastery = true; st.passed = st.passed || JP.today(); } JP.save(); tocSync(); }});
  }

  /* ---------- word library ---------- */
  const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function words(q) {
    const f = {q: q.get('q') || '', cat: q.get('cat') || '', l: q.get('l') || '', star: q.get('star') === '1'};
    page(hero('Learning Japanese', 'Word library', `All ${JP.VL.length} words and phrases in the course, by topic. Search in romaji, English or Japanese. Open a word to see its forms, notes and an example.`) + `
      <section class="band"><div class="wrap">
        <div class="wfilters card">
          <input type="search" class="plain wsearch" placeholder="Search: taberu, eat, 食べる…" value="${esc(f.q)}" aria-label="Search words" autocomplete="off" spellcheck="false">
          <select class="wl" aria-label="Lesson"><option value="">All lessons</option>${JP.LESSONS.map(L => `<option value="${L.n}"${+f.l === L.n ? ' selected' : ''}>Day ${L.n}: ${esc(L.title)}</option>`).join('')}</select>
          <label class="chk"><input type="checkbox" class="wstar"${f.star ? ' checked' : ''}> ★ Difficult words only</label>
        </div>
        <div class="cats" role="group" aria-label="Topic"><button type="button" class="chip${!f.cat ? ' on' : ''}" data-cat="">All topics</button>${JP.CATS.map(([k, t]) => `<button type="button" class="chip${f.cat === k ? ' on' : ''}" data-cat="${k}">${esc(t)}</button>`).join('')}</div>
        <p class="small muted wcount"></p>
        <div class="wlist"></div>
      </div></section>`);
    const list = $('.wlist');
    function draw() {
      const raw = f.q.trim(), qq = /[\u3040-\u30ff]/.test(raw) && !/[\u4e00-\u9fff]/.test(raw) ? fold(JP.kanaToRomaji(raw)) : fold(raw);
      let ws = JP.VL.filter(w => (!f.cat || w.cat === f.cat) && (!f.l || w.l === +f.l) && (!f.star || S.star[w.id]) &&
        (!qq || fold(w.ro).includes(qq) || JP.canon(w.ro).startsWith(JP.canon(qq)) || (w.v && qq.length > 3 && JP.VERB_FORMS.some(([k]) => fold(JP.verb(w, k).ro) === qq)) || fold(w.en).includes(qq) || w.ja.includes(f.q.trim()) || (w.s && w.s.includes(f.q.trim())) || JP.canon(w.ro) === JP.canon(qq)));
      if (qq) {
        // best matches first: exact meaning or romaji, then whole-word starts, then anything containing the text
        const rank = w => { const ro = fold(w.ro), en = fold(w.en); const ms = JP.meanings(w.en);
          if (ro === qq || ms.includes(qq) || w.ja === f.q.trim()) return 0;
          if (ro.startsWith(qq) || new RegExp('(^|[^a-z])' + qq.replace(/[^a-z0-9 ]/g, '') + '([^a-z]|$)').test(en)) return 1;
          if (new RegExp('(^|[^a-z])' + qq.replace(/[^a-z0-9 ]/g, '')).test(en)) return 2; return 3; };
        ws.sort((a, b) => rank(a) - rank(b));
      }
      $('.wcount').textContent = `${ws.length} of ${JP.VL.length} words`;
      const byCat = f.cat || qq || f.l || f.star ? [[null, ws]] : JP.CATS.map(([k, t]) => [t, ws.filter(w => w.cat === k)]);
      list.innerHTML = byCat.map(([t, arr]) => arr.length ? `${t ? `<h2 class="wcat">${esc(t)} <small>${arr.length}</small></h2>` : ''}<ul class="wrows">${arr.map(w => `<li class="wrow" data-id="${esc(w.id)}">
          <button type="button" class="wopen" aria-expanded="false"><span class="ro wro">${esc(w.ro)}</span>${jaT(w.ja)}<span class="wen">${esc(w.en)}</span>${regBadge(w)}<span class="wday">Day ${w.l}</span></button>${say(w)}${star(w.id)}<div class="wmore" hidden></div></li>`).join('')}</ul>` : '').join('') || '<p class="muted">No words match. Try fewer letters, or another topic.</p>';
    }
    function sync() {
      const p = new URLSearchParams(); if (f.q) p.set('q', f.q); if (f.cat) p.set('cat', f.cat); if (f.l) p.set('l', f.l); if (f.star) p.set('star', '1');
      history.replaceState(null, '', '#/words' + (p.toString() ? '?' + p : ''));
    }
    let tm;
    $('.wsearch').oninput = e => { f.q = e.target.value; clearTimeout(tm); tm = setTimeout(() => { draw(); sync(); }, 120); };
    $('.wl').onchange = e => { f.l = e.target.value; draw(); sync(); };
    $('.wstar').onchange = e => { f.star = e.target.checked; draw(); sync(); };
    $$('[data-cat]').forEach(b => b.onclick = () => { f.cat = b.dataset.cat; $$('[data-cat]').forEach(x => x.classList.toggle('on', x === b)); draw(); sync(); });
    list.addEventListener('click', e => {
      const b = e.target.closest('.wopen'); if (!b) return;
      const li = b.closest('.wrow'), more = $('.wmore', li), w = JP.V[li.dataset.id];
      const open = more.hidden;
      if (open) more.innerHTML = wordDetail(w);
      more.hidden = !open; b.setAttribute('aria-expanded', open);
    });
    draw();
  }
  function wordDetail(w) {
    let forms = '';
    if (w.v) forms = `<table class="forms"><tbody>${JP.VERB_FORMS.map(([k, lab]) => { const f = JP.verb(w, k); return `<tr><th>${esc(lab)}</th><td class="ro">${esc(f.ro)}</td>${S.set.script ? `<td lang="ja">${esc(f.ja)}</td>` : ''}<td>${JP.sayBtns(f.say || f.ja, 'f', true)}</td></tr>`; }).join('')}</tbody></table>`;
    else if (w.a && !['suki', 'kirai', 'daisuki', 'hoshii'].includes(w.id)) forms = `<table class="forms"><tbody>${[['pos', 'is'], ['neg', 'is not'], ['past', 'was'], ['negpast', 'was not']].map(([k, lab]) => { const f = JP.adj(w, k); return `<tr><th>${lab}</th><td class="ro">${esc(f.ro)}</td>${S.set.script ? `<td lang="ja">${esc(f.ja)}</td>` : ''}<td>${JP.sayBtns(f.ja, 'f', true)}</td></tr>`; }).join('')}</tbody></table>`;
    const L = JP.LESSONS[w.l - 1];
    return `<div class="wd">${kindBadge(w)}${w.r ? `<p class="small"><b>${esc(REG[w.r][0])}:</b> ${esc(REG[w.r][1])}</p>` : ''}${w.n ? `<p class="small">${md(w.n)}</p>` : ''}
      ${w.x ? `<div class="wx"><span class="ro">${esc(w.x[0])}</span> ${JP.sayBtns(w.x[1], 'f', true)}${S.set.script ? `<br><span class="ja" lang="ja">${esc(w.x[1])}</span>` : ''}<br><span class="muted">${esc(w.x[2])}</span></div>` : ''}
      ${w.alt && w.alt.length ? `<p class="small muted">Also written: ${w.alt.map(a => `<span class="ro">${esc(a)}</span>`).join(', ')}</p>` : ''}${forms}
      <p class="small"><a href="#/lesson/${w.l}">Taught on day ${w.l}: ${esc(L ? L.title : '')} →</a></p></div>`;
  }

  /* ---------- grammar ---------- */
  function grammarList() {
    const gs = JP.GRAMMAR.slice().sort((a, b) => a.lesson - b.lesson);
    page(hero('Learning Japanese', 'Grammar reference', 'Twenty sentence patterns cover most everyday conversation. Learn each one as a template: keep the frame, swap the words. Every pattern has examples with audio, and polite and casual versions.') + `
      <section class="band"><div class="wrap">
        <div class="card cheat"><h3>The patterns at a glance</h3><p class="small muted">A one-page summary for your notebook.</p><div class="tscroll"><table class="gtab"><thead><tr><th>Pattern</th><th>Meaning</th><th>Day</th></tr></thead><tbody>${gs.map(g => `<tr><td><a href="#/grammar/${g.id}">${md(g.formula[0])}</a></td><td>${esc(g.formula[1])}</td><td>${g.lesson}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="ggrid">${gs.map(g => `<a class="card gtile" href="#/grammar/${g.id}"><span class="dn">Day ${g.lesson}</span><h3>${esc(g.title)}</h3><div class="f1">${md(g.formula[0])}</div><p class="small muted">${md(g.gist)}</p></a>`).join('')}</div>
        <p class="small"><a href="#/builder">Try the patterns in the sentence builder →</a></p>
      </div></section>`);
  }
  function grammar(id) {
    const gs = JP.GRAMMAR.slice().sort((a, b) => a.lesson - b.lesson), i = gs.findIndex(g => g.id === id), g = gs[i];
    if (!g) return notFound();
    const used = JP.LESSONS.filter(L => L.gram.ids.includes(id));
    page(hero(`<a href="#/grammar">Grammar</a> · Day ${g.lesson}`, esc(g.title), md(g.gist)) + `
      <section class="band"><div class="wrap narrow">${gramHTML(g)}
        <p class="small">Taught in: ${used.map(L => `<a href="#/lesson/${L.n}">Day ${L.n}: ${esc(L.title)}</a>`).join(' · ')}</p>
        <nav class="lnav">${gs[i - 1] ? `<a class="btn" href="#/grammar/${gs[i - 1].id}">← ${esc(gs[i - 1].title)}</a>` : '<span></span>'}${gs[i + 1] ? `<a class="btn" href="#/grammar/${gs[i + 1].id}">${esc(gs[i + 1].title)} →</a>` : ''}</nav>
      </div></section>`);
  }

  /* ---------- conversations ---------- */
  function talkList() {
    page(hero('Learning Japanese', 'Conversations', `${JP.TALKS.length} short conversations from real situations: introductions, cafés and restaurants, shops, trains and taxis, hotels, making friends, problems and emergencies, and a date. Listen first, then take your part.`) + `
      <section class="band"><div class="wrap"><div class="tgrid">${JP.TALKS.map(t => `<div class="card ttile"><span class="dn">Day ${t.l}</span><h3>${esc(t.title)}</h3><p class="small muted">${md(t.scene)}</p><div class="row"><a class="btn" href="#/talk/${t.id}">Listen and read</a><a class="btn ghost" href="#/talk/${t.id}/practice">Your turn</a></div></div>`).join('')}</div></div></section>`);
  }
  function talk(id, mode) {
    const i = JP.TALKS.findIndex(t => t.id === id), t = JP.TALKS[i];
    if (!t) return notFound();
    const m = mode === 'practice' ? 'practice' : 'listen';
    page(hero(`<a href="#/talk">Conversations</a> · <a href="#/lesson/${t.l}">Day ${t.l}</a>`, esc(t.title), md(t.scene)) + `
      <section class="band"><div class="wrap narrow">
        <div class="row"><div class="seg" role="group" aria-label="Mode"><button type="button" aria-pressed="${m === 'listen'}" data-m="listen">Listen and read</button><button type="button" aria-pressed="${m === 'practice'}" data-m="practice">Your turn</button></div><span class="small muted">${Object.entries(t.roles).map(([k, r]) => `<span class="who r-${k}">${esc(r[0])}</span>`).join(' ')}</span></div>
        ${m === 'practice' ? '<p class="small muted">The other person speaks; you type your replies in romaji and press Enter. Your own wording is accepted when it fits.</p>' : ''}
        <div class="talkin"></div>
        ${t.notes && t.notes.length ? `<aside class="culture"><b>Notes</b>${t.notes.map(x => `<p>${md(x)}</p>`).join('')}</aside>` : ''}
        <nav class="lnav">${JP.TALKS[i - 1] ? `<a class="btn" href="#/talk/${JP.TALKS[i - 1].id}">← ${esc(JP.TALKS[i - 1].title)}</a>` : '<span></span>'}${JP.TALKS[i + 1] ? `<a class="btn" href="#/talk/${JP.TALKS[i + 1].id}">${esc(JP.TALKS[i + 1].title)} →</a>` : ''}</nav>
      </div></section>`);
    $$('[data-m]').forEach(b => b.onclick = () => { location.hash = '#/talk/' + id + (b.dataset.m === 'practice' ? '/practice' : ''); });
    JP.Talk($('.talkin'), t, m);
  }

  /* ---------- sentence builder ---------- */
  function builder() {
    page(hero('Learning Japanese', 'Sentence builder', 'Pick a pattern, swap in words, and see the sentence in romaji and Japanese, with its English meaning, a word-by-word breakdown and audio. Copy the ones you like into your notebook.') + `<section class="band"><div class="wrap"><div id="bld"></div></div></section>`);
    JP.Builder($('#bld'));
  }

  /* ---------- review centre ---------- */
  const MODES = [['e2j', 'English → Japanese words', 'See the English, type the Japanese.'], ['j2e', 'Japanese → English words', 'See and hear the Japanese, type the meaning.'],
    ['listen', 'Listening', 'Type what you hear, or pick what it means.'], ['sent', 'Make sentences', 'Translate whole sentences into Japanese.'],
    ['fill', 'Particles', 'Fill in the missing particle.'], ['order', 'Word order', 'Rebuild a sentence from its words.'],
    ['talk', 'Conversation replies', 'Reply to someone in a real situation.'], ['mixed', 'Mixed quiz', 'A bit of everything.']];
  function poolTo(to) {
    const words = JP.VL.filter(w => w.l <= to && w.ro.length > 1), sents = JP.SENTS.filter(s => s.l <= to);
    const lines = []; for (const t of JP.TALKS) if (t.l <= to) t.lines.forEach((ln, k) => { if (ln[0] === 'y') lines.push([t, k]); });
    return {words, sents, lines};
  }
  function practiceItems(mode, to, n) {
    n = n || 10;
    const {words, sents, lines} = poolTo(to);
    const sh = JP.shuffle, pick = JP.pick;
    switch (mode) {
      case 'e2j': return pick(words, n).map(P.e2j);
      case 'j2e': return pick(words, n).map(P.j2e);
      case 'listen': return sh([...pick(words, Math.ceil(n / 2)).map(P.dict), ...pick(sents, Math.floor(n / 2)).map(s => P.listenMc(s, sents))]);
      case 'sent': return pick(sents, n).map(P.e2js);
      case 'fill': return sh(sents).map(P.fill).filter(Boolean).slice(0, n);
      case 'order': return sh(sents).map(P.order).filter(Boolean).slice(0, n);
      case 'talk': return pick(lines, n).map(([t, k]) => P.respond(t, k));
      default: return sh([...pick(words, 2).map(P.e2j), ...pick(words, 2).map(P.j2e), ...pick(words, 1).map(P.dict), ...pick(sents, 2).map(P.e2js),
        ...sh(sents).map(P.fill).filter(Boolean).slice(0, 1), ...sh(sents).map(P.order).filter(Boolean).slice(0, 1), ...pick(lines, 1).map(([t, k]) => P.respond(t, k))]);
    }
  }
  function review(q) {
    const c = srsCounts(), to = furthest(), hard = JP.difficult();
    const recent = S.quizzes.slice(-12).reverse();
    page(hero('Learning Japanese', 'Review centre', 'Flashcards bring words back just before you would forget them. Practice drills train each skill on everything you have studied so far.') + `
      <section class="band"><div class="wrap">
        <div class="grid g2">
          <div class="card big"><h2>Flashcards</h2>
            <p>${c.due ? `<b>${plural(c.due, 'card')}</b> due for review` : 'No reviews due'}${c.fresh ? ` and <b>${c.fresh}</b> new today` : ''}. ${plural(c.total, 'word')} in your deck; ${c.strong} in long-term memory.</p>
            <div class="row"><a class="btn primary${c.due + c.fresh ? '' : ' dis'}" href="#/review/cards">${c.due + c.fresh ? 'Start flashcards' : 'Nothing due'}</a><span class="small muted">Space shows the answer, keys 1–4 grade it.</span></div>
            <p class="small muted">Words join your deck when you open their lesson. Grade honestly: <b>Again</b> brings a card back in 10 minutes, <b>Easy</b> pushes it days ahead. New cards per day: ${S.set.newPerDay} (change in <a href="#/settings">Settings</a>).</p>
            <div class="row"><label class="small">Add every word up to <select class="addto" aria-label="Lesson">${JP.LESSONS.map(L => `<option value="${L.n}"${L.n === to ? ' selected' : ''}>day ${L.n}</option>`).join('')}</select></label><button type="button" class="btn ghost" data-addto>Add to deck</button></div>
          </div>
          <div class="card"><h2>Difficult words</h2>
            ${hard.length ? `<p class="small muted">Words you starred, missed, or forgot in flashcards.</p><ul class="hard">${hard.slice(0, 12).map(w => `<li><span class="ro">${esc(w.ro)}</span> ${jaT(w.ja)} <span class="muted small">${esc(w.en)}</span>${say(w, 'f', true)}${star(w.id)}</li>`).join('')}</ul>
              <div class="row"><a class="btn" href="#/review/difficult">Practise ${hard.length > 12 ? 'the top 12' : 'them'}</a><a class="btn ghost" href="#/words?star=1">Starred words</a></div>` : '<p class="muted">None yet. Words you miss, forget or star with ☆ collect here.</p>'}
          </div>
        </div>
        <h2 class="mt">Practice drills</h2>
        <div class="row"><label>Use lessons 1 to <select class="drillto" aria-label="Up to lesson">${JP.LESSONS.map(L => `<option value="${L.n}"${L.n === to ? ' selected' : ''}>${L.n}</option>`).join('')}</select></label><span class="small muted">Each drill is 10 questions, freshly mixed every time.</span></div>
        <div class="mgrid">${MODES.map(([k, t, d]) => `<a class="card mtile" data-mode="${k}" href="#/review/practice/${k}?to=${to}"><b>${esc(t)}</b><span class="small muted">${esc(d)}</span></a>`).join('')}</div>
        ${recent.length ? `<h3 class="mt">Recent scores</h3><div class="scores">${recent.map(r => `<span class="sc ${r.s >= 80 ? 'good' : r.s >= 60 ? 'mid' : 'bad'}" title="${new Date(r.t).toLocaleString()}"><b>${r.s}%</b>${esc(r.k)}</span>`).join('')}</div>` : ''}
      </div></section>`);
    $('.drillto').onchange = e => $$('[data-mode]').forEach(a => a.href = `#/review/practice/${a.dataset.mode}?to=${e.target.value}`);
    $('[data-addto]').onclick = () => { const n = +$('.addto').value; const k = JP.srsAdd(JP.VL.filter(w => w.l <= n).map(w => w.id)); JP.toast(k ? plural(k, 'word') + ' added to your deck.' : 'Those words are already in your deck.'); review(q); };
  }
  function reviewCards() {
    const d = JP.srsDue(), ids = [...d.due, ...d.fresh];
    page(hero('<a href="#/review">Review centre</a>', 'Flashcards', ids.length ? `${plural(d.due.length, 'review')} and ${plural(d.fresh.length, 'new card')}. Say the answer aloud before you turn the card.` : 'Nothing is due right now.') + `<section class="band"><div class="wrap narrow"><div id="cards"></div></div></section>`);
    if (!ids.length) { $('#cards').innerHTML = `<div class="card"><p>${Object.keys(S.srs).length ? 'All caught up. Cards come back when they are due, so a little every day works best.' : 'Your deck is empty. Open a lesson to add its words.'}</p><div class="row"><a class="btn" href="#/review">Review centre</a>${nextLesson() ? `<a class="btn primary" href="#/lesson/${nextLesson().n}">Go to day ${nextLesson().n}</a>` : ''}</div></div>`; return; }
    JP.Cards($('#cards'), ids);
  }
  function reviewPractice(mode, q) {
    const to = Math.min(NL, Math.max(1, +q.get('to') || furthest())), m = MODES.find(x => x[0] === mode) || MODES[MODES.length - 1];
    page(hero('<a href="#/review">Review centre</a>', esc(m[1]), `${esc(m[2])} Lessons 1 to ${to}.`) + `<section class="band"><div class="wrap narrow"><div id="drill"></div></div></section>`);
    const make = () => practiceItems(m[0], to);
    JP.Quiz($('#drill'), make(), {title: m[1], kind: m[0], remake: make, backHref: '#/review', backText: 'Review centre'});
  }
  function reviewDifficult() {
    const hard = JP.difficult().slice(0, 12);
    page(hero('<a href="#/review">Review centre</a>', 'Difficult words', 'Your hardest words, in both directions. Words you get right drop down the list.') + `<section class="band"><div class="wrap narrow"><div id="drill"></div></div></section>`);
    if (!hard.length) { $('#drill').innerHTML = '<p class="muted">No difficult words yet.</p>'; return; }
    const make = () => JP.shuffle(JP.difficult().slice(0, 12)).slice(0, 10).map((w, i) => (i % 2 ? P.j2e : P.e2j)(w));
    JP.Quiz($('#drill'), make(), {title: 'Difficult words', kind: 'difficult', remake: make, backHref: '#/review', backText: 'Review centre'});
  }

  /* ---------- final assessment ---------- */
  const FSEC = [['vocab', 'Vocabulary', 5], ['listen', 'Listening', 5], ['grammar', 'Grammar', 6], ['sent', 'Sentences', 6], ['real', 'Real situations', 8]];
  function finalItems() {
    const {words, sents, lines} = poolTo(NL), sh = JP.shuffle, pick = JP.pick;
    const tag = (arr, sec) => arr.map(x => Object.assign(x, {sec}));
    const later = sents.filter(s => s.l >= 8);
    return [
      ...tag([...pick(words, 3).map(P.e2j), ...pick(words, 2).map(P.j2e)], 'vocab'),
      ...tag([...pick(sents, 3).map(s => P.listenMc(s, sents)), ...pick(words.filter(w => w.ro.length > 3), 2).map(P.dict)], 'listen'),
      ...tag([...sh(later).map(P.fill).filter(Boolean).slice(0, 3), ...sh(later).map(P.order).filter(Boolean).slice(0, 3)], 'grammar'),
      ...tag(pick(later, 6).map(P.e2js), 'sent'),
      ...tag(pick(lines.filter(([t, k]) => t.l >= 5), 8).map(([t, k]) => P.respond(t, k)), 'real')
    ];
  }
  function finalTest() {
    const f = S.final, passed = JP.LESSONS.filter(L => status(L.n) === 'done').length;
    page(hero('Learning Japanese', 'Final assessment', `Thirty questions that bring the whole course together. Pass mark ${FINAL_PASS}%. Take it as often as you like: every attempt is a new mix.`) + `
      <section class="band"><div class="wrap narrow"><div id="final">
        <div class="card">
          <h3>What it covers</h3>
          <ul>${FSEC.map(s => `<li><b>${s[1]}</b> (${s[2]} questions)${{vocab: ': words in both directions', listen: ': understand and write down what you hear', grammar: ': particles and word order', sent: ': say whole sentences in Japanese', real: ': reply to people in shops, stations, hotels and conversations'}[s[0]]}</li>`).join('')}</ul>
          <p class="small muted">Almost every answer is typed from memory, so allow 20–30 minutes. Romaji spelling variations are accepted. ${passed < NL ? `You have passed ${passed} of ${NL} lessons; the test draws on all of them, so it is best taken after day 30.` : 'You have passed every lesson: good luck!'}</p>
          ${f ? `<p>Best score: <b>${f.best}%</b>${f.best >= FINAL_PASS ? ' (passed)' : ''} · last attempt ${f.last}%.</p>` : ''}
          <button type="button" class="btn primary" data-go>Start the final assessment</button>
        </div></div><div id="fres"></div></div></section>`);
    $('[data-go]').onclick = () => {
      JP.Quiz($('#final'), finalItems(), {title: 'Final assessment', kind: 'final', pass: FINAL_PASS, remake: finalItems,
        passText: 'Passed! You can now get by in everyday Japanese conversations. Keep your flashcards going to hold on to it.', failText: `Not yet: the pass mark is ${FINAL_PASS}%. Review the weaker sections below, then try again.`,
        onDone: (pct, res) => {
          const secs = {};
          for (const r of res) { const k = r.it.sec || 'vocab'; secs[k] = secs[k] || [0, 0]; secs[k][1]++; if (r.ok) secs[k][0]++; }
          S.final = {t: Date.now(), last: pct, best: Math.max(pct, (S.final || {}).best || 0), secs}; JP.save();
          $('#fres').innerHTML = `<div class="card"><h3>By section</h3>${FSEC.map(([k, t]) => { const v = secs[k] || [0, 0], p = v[1] ? Math.round(v[0] / v[1] * 100) : 0; return `<div class="bar"><span>${t}</span><i><b style="width:${p}%" class="${p >= FINAL_PASS ? 'good' : 'bad'}"></b></i><span class="num">${v[0]}/${v[1]}</span></div>`; }).join('')}
            <p class="small muted">To strengthen a section, use the matching drill in the <a href="#/review">review centre</a>.</p></div>`;
        }});
      $('#final').scrollIntoView({block: 'start'});
    };
  }

  /* ---------- pronunciation guide ---------- */
  function sounds() {
    page(hero('Learning Japanese', 'Sounds and romaji', 'Japanese pronunciation is simpler than English: five vowels, very regular spelling, and an even rhythm. These are the few things that differ from English, with audio for every example.') + `
      <section class="band"><div class="wrap narrow">
        <div class="card"><h2>Reading romaji</h2><p class="small muted">This course uses Hepburn romaji, the system on Japanese road signs and station names. Vowels sound as in Spanish or Italian; consonants mostly as in English.</p>
          <div class="tscroll"><table class="gtab"><thead><tr><th>Spelling</th>${S.set.script ? '<th>Kana</th>' : ''}<th>How to say it</th><th>Example</th></tr></thead><tbody>${JP.ROMAJI.map(r => `<tr><td class="ro"><b>${esc(r[0])}</b></td>${S.set.script ? `<td lang="ja">${esc(r[1])}</td>` : ''}<td>${esc(r[2])}</td><td><span class="ro">${esc(r[3])}</span> ${jaT(r[4])} <span class="muted small">${esc(r[5])}</span> ${JP.sayBtns(r[4], 'f', true)}</td></tr>`).join('')}</tbody></table></div></div>
        ${JP.SOUNDS.map(s => `<section class="lsec" id="snd-${s.id}"><h2>${esc(s.title)}</h2>${s.text.map(p => `<p>${md(p)}</p>`).join('')}<ul class="exs two">${s.ex.map(e => `<li class="ex"><div class="exl"><div class="ro">${esc(e[0])}</div>${jaT(e[1])}<div class="en">${esc(e[2])}</div></div>${JP.sayBtns(e[3] || e[1])}</li>`).join('')}</ul></section>`).join('')}
        <section class="lsec"><h2>Pronunciation tips in the lessons</h2><ul class="cols">${JP.LESSONS.map(L => `<li><a href="#/lesson/${L.n}/sounds">Day ${L.n}: ${esc(L.pron.title)}</a></li>`).join('')}</ul></section>
      </div></section>`);
  }

  /* ---------- settings ---------- */
  function settings() {
    const A = JP.audio, v = A.voices;
    page(hero('Learning Japanese', 'Settings', 'Audio, display and study options. Your progress is saved only in this browser, on this device.') + `
      <section class="band"><div class="wrap narrow">
        <div class="card"><h2>Audio</h2>
          <div class="vstatus small"></div>
          <fieldset class="opts"><legend>Where the audio comes from</legend>
            ${[['auto', 'Automatic', 'Your device’s Japanese voice when it has one, otherwise the recorded clips.'], ['device', 'Device voice', 'Always use the voice built into your device or browser.'], ['clips', 'Recordings', 'Prefer the recorded clips (made with a free text-to-speech model); conjugated forms in the word library still use the device voice.']].map(([k, t, d]) => `<label class="radio"><input type="radio" name="voice" value="${k}"${S.set.voice === k ? ' checked' : ''}> <span><b>${t}</b><small>${d}</small></span></label>`).join('')}
          </fieldset>
          <label class="field">Japanese voice on this device <select class="vsel"><option value="">Best available</option>${v.map(x => `<option${S.set.voiceName === x.name ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          <label class="field">Normal speed <input type="range" min="0.6" max="1.2" step="0.05" value="${S.set.rate}" class="rate"> <output>${S.set.rate}</output></label>
          <label class="field">Slow speed <input type="range" min="0.35" max="0.9" step="0.05" value="${S.set.slow}" class="slowr"> <output>${S.set.slow}</output></label>
          <div class="row"><button type="button" class="btn" data-test>▶ Test: こんにちは、よろしくお願いします</button><button type="button" class="btn ghost" data-tests>Test slowly</button></div>
          <details class="help"><summary>No Japanese voice? How to add one</summary>
            <ul class="small">
              <li><b>iPhone and iPad:</b> Settings → Accessibility → Spoken Content → Voices → Japanese, then download a voice (for example Kyoko or Otoya).</li>
              <li><b>Mac:</b> System Settings → Accessibility → Spoken Content → System voice → Manage Voices → Japanese.</li>
              <li><b>Android:</b> Settings → Accessibility → Text-to-speech output → Speech Services by Google → Install voice data → Japanese.</li>
              <li><b>Windows:</b> Settings → Time &amp; language → Speech → Add voices → Japanese. Microsoft Edge also has natural online voices.</li>
              <li><b>Chrome on a computer</b> includes an online Google Japanese voice.</li>
            </ul><p class="small muted">After adding a voice, reload this page. Until then, the recorded clips are used where available.</p></details>
        </div>
        <div class="card"><h2>Display and study</h2>
          <label class="radio"><input type="checkbox" class="opt-script"${S.set.script ? ' checked' : ''}> <span><b>Show Japanese script</b><small>Kana and kanji next to the romaji. Recommended: you will start to recognise common words.</small></span></label>
          <label class="radio"><input type="checkbox" class="opt-auto"${S.set.autoplay ? ' checked' : ''}> <span><b>Play audio automatically</b><small>In flashcards, quizzes and conversation practice.</small></span></label>
          <label class="field">New flashcards per day <input type="number" min="5" max="60" step="5" value="${S.set.newPerDay}" class="opt-new"></label>
        </div>
        <div class="card"><h2>Your progress</h2>
          <p class="small muted">Saved in this browser only: nothing is sent anywhere. To move to another device, or to keep a backup, download your progress and load it there.</p>
          <div class="row"><button type="button" class="btn" data-export>Download progress (.json)</button><label class="btn ghost filebtn">Load progress…<input type="file" accept=".json,application/json" class="sr" data-import></label><span class="spacer"></span><button type="button" class="btn danger" data-reset>Reset everything</button></div>
        </div>
        <div class="card"><h2>About this course</h2>
          <p class="small">A personal project on World in Numbers: a free, 30-day course in practical spoken Japanese. The course text, word lists, dialogues and exercises were written for this site; Japanese readings were checked with the OpenJTalk dictionary. Romaji follows the Hepburn system with long vowels marked.</p>
          <p class="small">Audio: your device’s own Japanese voice through the Web Speech API, and, as a fallback, clips generated with <a href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noopener">Kokoro-82M</a> (Apache 2.0 licence). Synthetic voices are good but not perfect: pitch accent in particular can differ from a native speaker’s.</p>
          <p class="small muted">Code: MIT licence, on <a href="https://github.com/Zebromaestro/world-demographic-atlas" target="_blank" rel="noopener">GitHub</a>.</p>
        </div>
      </div></section>`);
    const st = () => {
      const r = A.route('こんにちは'), dv = A.deviceVoice();
      $('.vstatus').innerHTML = `<p class="note">${dv ? `Japanese voice found: <b>${esc(dv.name)}</b>.` : 'No Japanese voice found on this device yet.'} ${A.hasClips ? 'Recorded clips are available for every word and sentence in the lessons.' : ''} Now playing from: <b>${r === 'device' ? 'device voice' : r === 'clip' ? 'recorded clips' : 'nothing'}</b>.</p>`;
    };
    st();
    document.addEventListener('jp-voices', st, {once: true});
    $$('input[name=voice]').forEach(r => r.onchange = () => { S.set.voice = r.value; JP.save(); st(); });
    $('.vsel').onchange = e => { S.set.voiceName = e.target.value; JP.save(); st(); };
    const rng = (sel, key) => { const el = $(sel); el.oninput = () => { S.set[key] = +el.value; el.nextElementSibling.textContent = el.value; JP.save(); }; };
    rng('.rate', 'rate'); rng('.slowr', 'slow');
    $('[data-test]').onclick = e => JP.audio.play('こんにちは、よろしくお願いします。', {btn: e.currentTarget});
    $('[data-tests]').onclick = e => JP.audio.play('こんにちは、よろしくお願いします。', {btn: e.currentTarget, slow: true});
    $('.opt-script').onchange = e => { S.set.script = e.target.checked; JP.save(); };
    $('.opt-auto').onchange = e => { S.set.autoplay = e.target.checked; JP.save(); };
    $('.opt-new').onchange = e => { S.set.newPerDay = Math.max(5, Math.min(60, +e.target.value || 15)); JP.save(); };
    $('[data-export]').onclick = () => {
      JP.saveNow();
      const blob = new Blob([JSON.stringify(S, null, 1)], {type: 'application/json'});
      const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: 'japanese-progress-' + JP.today() + '.json'});
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    $('[data-import]').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        const d = JSON.parse(t);
        if (!d || typeof d !== 'object' || !d.srs || !d.lessons) throw new Error('not a progress file');
        localStorage.setItem('jp-course-v1', JSON.stringify(d)); location.reload();
      }).catch(() => JP.toast('That file is not a progress file from this course.'));
    };
    $('[data-reset]').onclick = () => { if (confirm('Delete all your progress, flashcards and settings on this device? This cannot be undone.')) JP.reset(); };
  }

  function notFound() {
    page(hero('Learning Japanese', 'Page not found', 'That page does not exist. <a href="#/">Back to the dashboard</a>.'));
  }

  /* ---------- star toggles (anywhere) ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-star]'); if (!b) return;
    const id = b.dataset.star; S.star[id] = !S.star[id]; if (!S.star[id]) delete S.star[id]; JP.save();
    $$(`[data-star="${CSS.escape(id)}"]`).forEach(x => { x.textContent = S.star[id] ? '★' : '☆'; x.setAttribute('aria-pressed', !!S.star[id]); x.title = (S.star[id] ? 'Remove from' : 'Add to') + ' my difficult words'; });
    if (S.star[id]) JP.srsAdd([id]);
  });

  /* ---------- router ---------- */
  const TITLES = {'': 'Dashboard', lessons: 'Lessons', lesson: 'Lesson', words: 'Word library', grammar: 'Grammar', talk: 'Conversations', builder: 'Sentence builder', review: 'Review', final: 'Final assessment', sounds: 'Sounds and romaji', settings: 'Settings'};
  let lastKey = '';
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent), q = new URLSearchParams(qs || '');
    const top = parts[0] || '';
    JP.audio.stop();
    // a section link inside the lesson that is already open just scrolls
    const key = top + '/' + (parts[1] || '');
    if (top === 'lesson' && parts[2] && key === lastKey && document.getElementById('s-' + parts[2])) { document.getElementById('s-' + parts[2]).scrollIntoView({block: 'start'}); return; }
    lastKey = key;
    switch (top) {
      case '': dashboard(); break;
      case 'lessons': lessons(); break;
      case 'lesson': lesson(+parts[1] || 1); break;
      case 'words': words(q); break;
      case 'grammar': parts[1] ? grammar(parts[1]) : grammarList(); break;
      case 'talk': parts[1] ? talk(parts[1], parts[2]) : talkList(); break;
      case 'builder': builder(); break;
      case 'review': parts[1] === 'cards' ? reviewCards() : parts[1] === 'practice' ? reviewPractice(parts[2], q) : parts[1] === 'difficult' ? reviewDifficult() : review(q); break;
      case 'final': finalTest(); break;
      case 'sounds': sounds(); break;
      case 'settings': settings(); break;
      default: notFound();
    }
    const navKey = {lesson: 'lessons'}[top] || top;
    $$('#jnav a').forEach(a => { if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const t = top === 'lesson' && JP.LESSONS[(+parts[1] || 1) - 1] ? 'Day ' + parts[1] + ': ' + JP.LESSONS[+parts[1] - 1].title : TITLES[top] || 'Learning Japanese';
    document.title = t + ' · Learning Japanese · World in Numbers';
    if (top === 'lesson' && parts[2] && document.getElementById('s-' + parts[2])) document.getElementById('s-' + parts[2]).scrollIntoView({block: 'start'});
    else window.scrollTo(0, 0);
  }
  window.addEventListener('beforeprint', () => $$('details.gcard').forEach(d => { d.open = true; }));
  window.addEventListener('hashchange', route);
  route();
})();
