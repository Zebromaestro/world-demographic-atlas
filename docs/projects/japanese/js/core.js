/* Learning Japanese: core helpers.
   Vocabulary index, verb and adjective forms, romaji answer checking, saved progress, spaced repetition and audio. */
(function () {
  'use strict';
  const JP = window.JP;

  /* ---------- small utilities ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  JP.esc = esc;
  /* light markup used in the course text: **bold**, *romaji* */
  JP.md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i class="ro">$1</i>');
  JP.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  JP.pick = (a, n) => JP.shuffle(a).slice(0, n);
  JP.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const DAY = 864e5;

  /* ---------- vocabulary index ---------- */
  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  JP.V = {}; JP.VL = [];
  for (const [cat, list] of Object.entries(JP.RAW_VOCAB)) for (const e of list) {
    const x = e[4] || {};
    let id = x.id || fold(e[0]);
    if (JP.V[id]) id += '-' + cat;
    const w = {id, ro: e[0], ja: e[1], en: e[2], l: e[3], cat, n: x.n, x: x.x, r: x.r, v: x.v, a: x.a, s: x.s, alt: x.alt || []};
    JP.V[id] = w; JP.VL.push(w);
  }
  JP.CAT = Object.fromEntries(JP.CATS);
  for (const L of JP.LESSONS) L.words = JP.VL.filter(w => w.l === L.n);
  JP.TALK = Object.fromEntries(JP.TALKS.map(t => [t.id, t]));
  JP.GRAM = Object.fromEntries(JP.GRAMMAR.map(g => [g.id, g]));
  JP.PARTICLES = new Set(['wa', 'ga', 'o', 'ni', 'de', 'e', 'to', 'mo', 'no', 'ka', 'kara', 'made', 'yori', 'ya', 'ne', 'yo']);

  /* ---------- verbs ---------- */
  const ROW_R = {u: ['wa', 'i', 'u', 'e', 'o'], tsu: ['ta', 'chi', 'tsu', 'te', 'to'], ru: ['ra', 'ri', 'ru', 're', 'ro'], mu: ['ma', 'mi', 'mu', 'me', 'mo'], bu: ['ba', 'bi', 'bu', 'be', 'bo'], nu: ['na', 'ni', 'nu', 'ne', 'no'], ku: ['ka', 'ki', 'ku', 'ke', 'ko'], gu: ['ga', 'gi', 'gu', 'ge', 'go'], su: ['sa', 'shi', 'su', 'se', 'so']};
  const ROW_K = {u: 'わいうえお', tsu: 'たちつてと', ru: 'らりるれろ', mu: 'まみむめも', bu: 'ばびぶべぼ', nu: 'なにぬねの', ku: 'かきくけこ', gu: 'がぎぐげご', su: 'さしすせそ'};
  const TE = {u: ['tte', 'って'], tsu: ['tte', 'って'], ru: ['tte', 'って'], mu: ['nde', 'んで'], bu: ['nde', 'んで'], nu: ['nde', 'んで'], ku: ['ite', 'いて'], gu: ['ide', 'いで'], su: ['shite', 'して']};
  const LONG = {o: 'ō'};
  function uEnding(ro) {
    if (ro.endsWith('tsu')) return 'tsu';
    const two = ro.slice(-2);
    if (ROW_R[two]) return two;
    if (/[aiueo]u$/.test(ro)) return 'u';
    return null;
  }
  /* Returns {ro, ja, say} for a verb in a given form.
     forms: dict masu masen mashita masendeshita mashou masenka te ta nai nakatta naide tai takunai vol */
  JP.verb = function (w, form) {
    let preRo = '', preJa = '', ro = w.ro, ja = w.ja, cls = w.v;
    if (cls === 'suru') { preRo = ro.slice(0, -4); preJa = ja.slice(0, -2); ro = 'suru'; ja = 'する'; }
    let iR, iK, aR, aK, teR, teK, volR, volK;
    if (cls === 'ru') {
      const sR = ro.slice(0, -2), sK = ja.slice(0, -1);
      iR = aR = sR; iK = aK = sK; teR = sR + 'te'; teK = sK + 'て'; volR = sR + 'yō'; volK = sK + 'よう';
    } else if (cls === 'suru') {
      iR = 'shi'; iK = 'し'; aR = 'shi'; aK = 'し'; teR = 'shite'; teK = 'して'; volR = 'shiyō'; volK = 'しよう';
    } else if (cls === 'kuru') {
      const k = ja.slice(0, -1); // 来
      iR = 'ki'; iK = k; aR = 'ko'; aK = k; teR = 'kite'; teK = k + 'て'; volR = 'koyō'; volK = k + 'よう';
    } else {
      const end = uEnding(ro), sR = ro.slice(0, -end.length), sK = ja.slice(0, -1), R = ROW_R[end], K = ROW_K[end];
      iR = sR + R[1]; iK = sK + K[1]; aR = sR + R[0]; aK = sK + K[0];
      teR = sR + TE[end][0]; teK = sK + TE[end][1];
      if (cls === 'iku') { teR = sR + 'tte'; teK = sK + 'って'; }
      volR = sR + R[4].slice(0, -1) + LONG.o; volK = sK + K[4] + 'う';
    }
    const kanaKuru = cls === 'kuru';
    const S = (r, k, say) => ({ro: preRo + r, ja: preJa + k, say: say ? preJa + say : null});
    const ta = s => s.replace(/te$/, 'ta').replace(/de$/, 'da').replace(/て$/, 'た').replace(/で$/, 'だ');
    switch (form) {
      case 'dict': return S(ro, ja);
      case 'masu': return S(iR + 'masu', iK + 'ます', kanaKuru && 'きます');
      case 'masen': return S(iR + 'masen', iK + 'ません', kanaKuru && 'きません');
      case 'mashita': return S(iR + 'mashita', iK + 'ました', kanaKuru && 'きました');
      case 'masendeshita': return S(iR + 'masen deshita', iK + 'ませんでした', kanaKuru && 'きませんでした');
      case 'mashou': return S(iR + 'mashō', iK + 'ましょう', kanaKuru && 'きましょう');
      case 'masenka': return S(iR + 'masen ka', iK + 'ませんか', kanaKuru && 'きませんか');
      case 'stem': return S(iR, iK);
      case 'te': return S(teR, teK, kanaKuru && 'きて');
      case 'ta': return S(ta(teR), ta(teK), kanaKuru && 'きた');
      case 'nai': return cls === 'aru' ? S('nai', 'ない') : S(aR + 'nai', aK + 'ない', kanaKuru && 'こない');
      case 'nakatta': return cls === 'aru' ? S('nakatta', 'なかった') : S(aR + 'nakatta', aK + 'なかった', kanaKuru && 'こなかった');
      case 'naide': return cls === 'aru' ? S('naide', 'ないで') : S(aR + 'naide', aK + 'ないで', kanaKuru && 'こないで');
      case 'tai': return S(iR + 'tai', iK + 'たい', kanaKuru && 'きたい');
      case 'takunai': return S(iR + 'takunai', iK + 'たくない', kanaKuru && 'きたくない');
      case 'takatta': return S(iR + 'takatta', iK + 'たかった', kanaKuru && 'きたかった');
      case 'vol': return S(volR, volK, kanaKuru && 'こよう');
    }
    return S(ro, ja);
  };
  JP.VERB_FORMS = [['masu', 'polite: do / will do'], ['masen', 'polite: don’t'], ['mashita', 'polite: did'], ['masendeshita', 'polite: didn’t'],
    ['dict', 'plain (dictionary form)'], ['nai', 'plain: don’t'], ['ta', 'plain: did'], ['te', 'te-form (please…, -ing, and…)'], ['tai', 'want to'], ['mashou', 'let’s']];
  JP.verbClass = w => ({ru: 'ru-verb', u: 'u-verb', iku: 'u-verb (irregular te-form)', aru: 'u-verb (negative: nai)', suru: 'irregular (suru)', kuru: 'irregular (kuru)'}[w.v]);

  /* ---------- adjectives ---------- */
  JP.adj = function (w, form) {
    const a = w.a;
    if (a === 'na') {
      const m = {pos: [w.ro + ' desu', w.ja + 'です'], neg: [w.ro + ' ja nai desu', w.ja + 'じゃないです'], past: [w.ro + ' deshita', w.ja + 'でした'], negpast: [w.ro + ' ja nakatta desu', w.ja + 'じゃなかったです'], noun: [w.ro + ' na', w.ja + 'な'], plain: [w.ro, w.ja]}[form];
      return {ro: m[0], ja: m[1]};
    }
    let bR = w.ro.slice(0, -1), bK = w.ja.slice(0, -1);
    if (a === 'ii') { bR = w.ro.slice(0, -2) + 'yo'; bK = w.ja.slice(0, -2) + 'よ'; }
    const m = {pos: [w.ro + ' desu', w.ja + 'です'], neg: [bR + 'kunai desu', bK + 'くないです'], past: [bR + 'katta desu', bK + 'かったです'], negpast: [bR + 'kunakatta desu', bK + 'くなかったです'], noun: [w.ro, w.ja], plain: [w.ro, w.ja],
      pneg: [bR + 'kunai', bK + 'くない'], ppast: [bR + 'katta', bK + 'かった']}[form];
    return {ro: m[0], ja: m[1]};
  };

  /* ---------- romaji answer checking ---------- */
  const KANA = {};
  ('あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo')
    .split(' ').forEach(p => { KANA[p[0]] = p.slice(1); });
  const SMALL = {'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o', 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o'};
  function kanaToRomaji(s) {
    s = s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === 'っ') { const n = KANA[s[i + 1]] || ''; out += n.startsWith('ch') ? 't' : n[0] || ''; continue; }
      if (c === 'ー') { const m = out.match(/[aiueo]$/); out += m ? m[0] : ''; continue; }
      if (SMALL[c]) {
        const v = SMALL[c];
        if (/(shi|chi|ji)$/.test(out)) out = out.slice(0, -1) + v;
        else if (/i$/.test(out)) out = out.slice(0, -1) + 'y' + v;
        else out = out.slice(0, -1) + v;
        continue;
      }
      out += KANA[c] != null ? KANA[c] : c;
    }
    return out;
  }
  JP.kanaToRomaji = kanaToRomaji;
  /* light form: lower case, no macrons or punctuation, single spaces */
  JP.light = s => kanaToRomaji(String(s).normalize('NFC').toLowerCase())
    .replace(/[āâ]/g, 'a').replace(/[īî]/g, 'i').replace(/[ūû]/g, 'u').replace(/[ēê]/g, 'e').replace(/[ōô]/g, 'o')
    .replace(/[‘’'`´"“”.,!?、。！？「」…—–~・:;()]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  /* canonical form: spelling variants (Hepburn/Kunrei, long vowels, wo/o, ha/wa) collapse to one string */
  function canon(s) {
    let t = ' ' + JP.light(s) + ' ';
    t = t.replace(/ wo /g, ' o ').replace(/ ha /g, ' wa ').replace(/ he /g, ' e ');
    t = t.replace(/konnichiha/g, 'konnichiwa').replace(/konbanha/g, 'konbanwa');
    t = t.replace(/\s+/g, '');
    t = t.replace(/wo/g, 'o');
    t = t.replace(/cch/g, 'tch').replace(/sh([aiueo])/g, (m, v) => v === 'i' ? 'si' : 'sy' + v).replace(/ch([aiueo])/g, (m, v) => v === 'i' ? 'ti' : 'ty' + v)
      .replace(/ts(u)/g, 't$1').replace(/f(u)/g, 'h$1').replace(/jy?([aiueo])/g, (m, v) => v === 'i' ? 'zi' : 'zy' + v).replace(/di/g, 'zi').replace(/du/g, 'zu');
    t = t.replace(/m(?=[bpm])/g, 'n').replace(/nn/g, 'n');
    t = t.replace(/oh(?=[^aiueoy]|$)/g, 'o');
    t = t.replace(/ou/g, 'o').replace(/ei/g, 'e').replace(/([aiueo])\1+/g, '$1');
    return t;
  }
  JP.canon = canon;
  /* expand "(optional)" and "[a|b]" in accepted answers */
  function expand(s) {
    let outs = [''];
    const re = /\(([^()]*)\)|\[([^\[\]]*)\]|([^(\[]+)/g;
    let m;
    while ((m = re.exec(s))) {
      let opts;
      if (m[1] != null) opts = ['', m[1]];
      else if (m[2] != null) opts = m[2].split('|');
      else opts = [m[3]];
      const next = [];
      for (const o of outs) for (const p of opts) next.push(o + p);
      outs = next.slice(0, 256);
    }
    return outs.map(x => x.replace(/\s+/g, ' ').trim());
  }
  JP.expand = expand;
  function lev(a, b) {
    const d = Array.from({length: a.length + 1}, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  JP.lev = lev;
  /* check a romaji answer. answers: list of accepted strings (expansion syntax allowed); pat: optional regex on the light form */
  JP.check = function (input, answers, pat) {
    const inp = String(input || '').trim();
    if (!inp) return {ok: false, empty: true};
    const all = [];
    for (const a of answers) for (const e of expand(a)) all.push(e);
    const ci = canon(inp);
    const strict = s => s.normalize('NFC').toLowerCase().replace(/-/g, ' ').replace(/[^a-zāīūēō ]/g, '').replace(/\s+/g, ' ').trim();
    for (const a of all) if (canon(a) === ci) return {ok: true, exact: strict(a) === strict(inp), best: a};
    if (pat && new RegExp(pat).test(JP.light(inp))) return {ok: true, free: true, best: answers[0]};
    // one small slip inside a longer word (not a particle) is accepted, with a note
    const ti = JP.light(inp).split(' ');
    for (const a of all) {
      const ta = JP.light(a).split(' ');
      if (ta.length !== ti.length) continue;
      const diff = ta.map((t, i) => [t, ti[i]]).filter(([x, y]) => canon(x) !== canon(y));
      if (diff.length === 1) {
        const [x, y] = diff[0];
        if (x.length >= 4 && !JP.PARTICLES.has(x) && lev(canon(x), canon(y)) <= 1) return {ok: true, typo: true, best: a};
      }
    }
    let best = answers[0], bd = 1e9;
    for (const a of all) { const d = lev(canon(a), ci); if (d < bd) { bd = d; best = a; } }
    return {ok: false, best, close: bd <= 2};
  };
  /* English answers (meanings): forgiving match against any listed meaning */
  const enNorm = s => String(s).toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[’']/g, '').replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(to|a|an|the|its|it is|is|im|i am|my|your)\b/g, ' ').replace(/\s+/g, ' ').trim();
  JP.meanings = en => en.split(/[;\/,]| or /).map(enNorm).filter(Boolean);
  JP.checkEn = function (input, en) {
    const i = enNorm(input || '');
    if (!i) return {ok: false, empty: true};
    for (const m of JP.meanings(en)) {
      if (m === i) return {ok: true};
      const mw = m.split(' '), iw = i.split(' ');
      if (mw.length > 1 && iw.length >= 1 && (m.startsWith(i + ' ') || i.startsWith(m + ' ')) && Math.abs(mw.length - iw.length) <= 1) return {ok: true};
      if (m.length >= 5 && lev(m, i) <= (m.length >= 9 ? 2 : 1)) return {ok: true, typo: true};
    }
    return {ok: false};
  };

  /* ---------- saved progress (this browser only) ---------- */
  const KEY = 'jp-course-v1';
  const blank = () => ({v: 1, lessons: {}, srs: {}, miss: {}, star: {}, log: {}, newDay: {}, final: null, quizzes: [],
    set: {voice: 'auto', voiceName: '', rate: 0.95, slow: 0.6, newPerDay: 15, script: true, autoplay: true}});
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { S = blank(); }
  const B = blank();
  for (const k in B) if (S[k] == null) S[k] = B[k];
  for (const k in B.set) if (S.set[k] == null) S.set[k] = B.set[k];
  JP.S = S;
  let saveTimer = null;
  JP.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }, 150);
  };
  JP.saveNow = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  JP.reset = () => { localStorage.removeItem(KEY); location.reload(); };
  JP.studied = function (n) { const d = JP.today(); S.log[d] = (S.log[d] || 0) + (n || 1); JP.save(); };
  JP.lesson = n => S.lessons[n] || (S.lessons[n] = {sec: {}, best: null, opened: null});
  JP.streak = function () {
    let n = 0; const d = new Date();
    if (!S.log[JP.today()]) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (!S.log[k]) return n;
      n++; d.setDate(d.getDate() - 1);
    }
  };
  JP.missed = function (ids, wrong) {
    for (const id of ids || []) if (JP.V[id]) {
      if (wrong) S.miss[id] = (S.miss[id] || 0) + 1;
      else if (S.miss[id]) S.miss[id] = Math.max(0, S.miss[id] - 0.5);
    }
    JP.save();
  };
  JP.difficult = () => JP.VL.filter(w => S.star[w.id] || (S.miss[w.id] || 0) >= 1 || ((S.srs[w.id] || {}).l || 0) >= 2)
    .sort((a, b) => ((S.miss[b.id] || 0) + ((S.srs[b.id] || {}).l || 0) * 2 + (S.star[b.id] ? 3 : 0)) - ((S.miss[a.id] || 0) + ((S.srs[a.id] || {}).l || 0) * 2 + (S.star[a.id] ? 3 : 0)));

  /* ---------- spaced repetition (SM-2 style) ---------- */
  JP.srsAdd = function (ids) { let n = 0; for (const id of ids) if (!S.srs[id] && JP.V[id]) { S.srs[id] = {r: 0, i: 0, e: 2.5, d: 0, l: 0, n: 1}; n++; } JP.save(); return n; };
  JP.srsDue = function () {
    const now = Date.now(), due = [], fresh = [];
    for (const [id, c] of Object.entries(S.srs)) { if (!JP.V[id]) continue; if (c.n) fresh.push(id); else if (c.d <= now) due.push(id); }
    due.sort((a, b) => S.srs[a].d - S.srs[b].d);
    const t = JP.today(); const used = S.newDay[t] || 0;
    fresh.sort((a, b) => JP.V[a].l - JP.V[b].l);
    return {due, fresh: fresh.slice(0, Math.max(0, S.set.newPerDay - used)), freshTotal: fresh.length};
  };
  /* next state for grade 0 again, 1 hard, 2 good, 3 easy */
  JP.srsNext = function (c, g) {
    c = Object.assign({}, c);
    const was = c.n; delete c.n;
    if (g === 0) { c.l = (c.l || 0) + (c.r ? 1 : 0); c.r = 0; c.i = 0; c.e = Math.max(1.3, c.e - 0.2); c.d = Date.now() + 10 * 60e3; return c; }
    if (g === 1) { c.e = Math.max(1.3, c.e - 0.15); c.i = c.r === 0 ? 1 : Math.max(1, Math.round(c.i * 1.2)); }
    if (g === 2) c.i = c.r === 0 ? 1 : c.r === 1 ? 3 : Math.round(c.i * c.e);
    if (g === 3) { c.i = c.r === 0 ? 4 : Math.round(c.i * c.e * 1.3); c.e += 0.15; }
    c.i = Math.min(c.i, 365); c.r++; c.d = Date.now() + c.i * DAY; c.was = was ? 1 : 0;
    return c;
  };
  JP.srsGrade = function (id, g) {
    const c = S.srs[id] || {r: 0, i: 0, e: 2.5, d: 0, l: 0, n: 1};
    if (c.n) { const t = JP.today(); S.newDay = {[t]: (S.newDay[t] || 0) + 1}; }
    const nx = JP.srsNext(c, g); delete nx.was;
    S.srs[id] = nx; JP.studied(); JP.save();
  };
  JP.ivlLabel = function (c, g) {
    const nx = JP.srsNext(c, g);
    if (g === 0) return '10 min';
    const d = nx.i; return d < 30 ? d + (d === 1 ? ' day' : ' days') : d < 365 ? Math.round(d / 30) + ' mo' : '1 yr';
  };

  /* ---------- audio ---------- */
  /* FNV-1a hash of "voice|text": file name of the recorded clip, if one exists */
  function fnv(str) {
    const b = new TextEncoder().encode(str); let h = 0x811c9dc5;
    for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  JP.fnv = fnv;
  JP.sayText = function (t) { t = String(t); for (const [a, b] of JP.SAY_FIX) t = t.split(a).join(b); return t.trim(); };
  const CLIPS = new Set((JP.CLIPS || '').split(' ').filter(Boolean));
  const MALE = /otoya|hattori|keita|ichiro|daichi|naoki|takumi|kenji|male|男/i;
  const A = JP.audio = {
    voices: [], clipEl: null, current: null, token: 0,
    hasClips: CLIPS.size > 0,
    load() {
      if (!('speechSynthesis' in window)) return;
      const all = speechSynthesis.getVoices();
      A.voices = all.filter(v => /^ja([-_]|$)/i.test(v.lang));
      const rank = v => (/google/i.test(v.name) ? 0 : /natural|neural|online|enhanced|premium|siri/i.test(v.name) ? 1 : /kyoko|o-ren|nanami|haruka|ayumi/i.test(v.name) ? 2 : 3) + (v.localService ? 0 : 0.5);
      A.voices.sort((a, b) => rank(a) - rank(b));
      document.dispatchEvent(new CustomEvent('jp-voices'));
    },
    deviceVoice(g) {
      if (!A.voices.length) return null;
      if (S.set.voiceName) { const v = A.voices.find(x => x.name === S.set.voiceName); if (v) return v; }
      if (g === 'm') { const m = A.voices.find(v => MALE.test(v.name)); if (m) return m; }
      return A.voices.find(v => !MALE.test(v.name)) || A.voices[0];
    },
    clipFor(text, g) {
      const t = JP.sayText(text);
      for (const v of [g || 'f', g === 'm' ? 'f' : 'm']) { const h = fnv(v + '|' + t); if (CLIPS.has(h)) return 'audio/' + h + '.mp3'; }
      return null;
    },
    mode() { return S.set.voice; },
    /* what will play: 'device', 'clip' or null */
    route(text, g) {
      const m = S.set.voice, dv = A.voices.length > 0, clip = A.hasClips && A.clipFor(text, g);
      if (m === 'clips') return clip ? 'clip' : dv ? 'device' : null;
      if (m === 'device') return dv ? 'device' : clip ? 'clip' : null;
      return dv ? 'device' : clip ? 'clip' : null;
    },
    stop() {
      A.token++;
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      if (A.clipEl) { A.clipEl.pause(); A.clipEl = null; }
      if (A.current) { A.current.classList.remove('playing'); A.current = null; }
    },
    play(text, opt) {
      opt = opt || {};
      A.stop();
      const token = ++A.token;
      const btn = opt.btn || null;
      let fired = false, tm = null;
      // a playback that was stopped by a newer one must not trigger its follow-up (e.g. the next line of a dialogue)
      const done = () => {
        if (fired) return; fired = true; clearTimeout(tm);
        if (btn) btn.classList.remove('playing');
        if (A.current === btn) A.current = null;
        if (token === A.token && opt.onend) opt.onend();
      };
      if (btn) { btn.classList.add('playing'); A.current = btn; }
      const how = A.route(text, opt.g);
      if (!how) { fired = true; if (btn) btn.classList.remove('playing'); JP.toast('No Japanese voice found on this device. Open Settings for help.'); return false; }
      const say = JP.sayText(text);
      // some browsers never fire "end": give up after a generous time
      tm = setTimeout(done, 3000 + say.length * (opt.slow ? 480 : 280));
      if (how === 'clip') {
        const el = new Audio(A.clipFor(text, opt.g));
        el.preservesPitch = true; el.playbackRate = opt.slow ? 0.72 : 1;
        el.onended = done; el.onerror = done; A.clipEl = el;
        el.play().catch(done);
        return true;
      }
      const u = new SpeechSynthesisUtterance(say);
      u.lang = 'ja-JP';
      const v = A.deviceVoice(opt.g); if (v) u.voice = v;
      u.rate = opt.slow ? S.set.slow : S.set.rate;
      // only one voice? lower it a little for male speakers so dialogues stay easy to follow
      if (opt.g === 'm' && v && !MALE.test(v.name)) u.pitch = 0.8;
      u.onend = done; u.onerror = done;
      A._u = u; // keep a reference: some browsers drop the utterance (and its events) otherwise
      speechSynthesis.speak(u);
      return true;
    }
  };
  if ('speechSynthesis' in window) {
    A.load();
    speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', A.load) : (speechSynthesis.onvoiceschanged = A.load);
    setTimeout(A.load, 600); setTimeout(A.load, 2000);
  }
  /* audio buttons: <button data-say="日本語" data-g="f">; data-slow for slow speed */
  JP.sayBtns = function (text, g, small) {
    if (!text) return '';
    const t = esc(text);
    return `<span class="says${small ? ' sm' : ''}"><button type="button" class="say" data-say="${t}" data-g="${g || 'f'}" title="Listen" aria-label="Listen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor"/><path d="M13 6.5a5 5 0 0 1 0 7M15.5 4a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button><button type="button" class="say slow" data-say="${t}" data-g="${g || 'f'}" data-slow="1" title="Listen slowly" aria-label="Listen slowly">slow</button></span>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-say]');
    if (!b) return;
    e.preventDefault();
    if (b.classList.contains('playing')) { A.stop(); return; }
    A.play(b.dataset.say, {slow: !!b.dataset.slow, g: b.dataset.g, btn: b});
  });

  /* small notice at the bottom of the screen */
  JP.toast = function (msg) {
    let t = document.getElementById('jp-toast');
    if (!t) { t = document.createElement('div'); t.id = 'jp-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800);
  };
})();
