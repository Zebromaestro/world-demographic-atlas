/* Learning Japanese: sentence builder.
   Pick a template, swap in words, and see the Japanese, the English, a word-by-word breakdown and the pronunciation. */
(function () {
  'use strict';
  const JP = window.JP, S = JP.S, esc = JP.esc, md = JP.md;
  const V = id => JP.V[id];

  /* nouns: id -> [with a/an (or mass), plural (null = uncountable), definite, general (for "I like …")] */
  const N = {
    food: {sushi: ['sushi', 'plates of sushi', 'the sushi', 'sushi'], 'ramen': ['ramen', 'bowls of ramen', 'the ramen', 'ramen'], gohan: ['rice', 'bowls of rice', 'the rice', 'rice'], niku: ['meat', null, 'the meat', 'meat'], sakana: ['fish', null, 'the fish', 'fish'],
      yasai: ['vegetables', null, 'the vegetables', 'vegetables'], tamago: ['an egg', 'eggs', 'the egg', 'eggs'], pan: ['bread', null, 'the bread', 'bread'], keki: ['a cake', 'cakes', 'the cake', 'cake'], karaage: ['fried chicken', 'portions of fried chicken', 'the fried chicken', 'fried chicken'],
      onigiri: ['a rice ball', 'rice balls', 'the rice ball', 'rice balls'], bento: ['a boxed lunch', 'boxed lunches', 'the boxed lunch', 'boxed lunches'], kudamono: ['fruit', null, 'the fruit', 'fruit']},
    drink: {mizu: ['water', 'glasses of water', 'the water', 'water'], kohi: ['a coffee', 'coffees', 'the coffee', 'coffee'], ocha: ['a green tea', 'green teas', 'the tea', 'green tea'], kocha: ['a black tea', 'black teas', 'the black tea', 'black tea'],
      biru: ['a beer', 'beers', 'the beer', 'beer'], 'o-sake': ['sake', null, 'the sake', 'alcohol'], gyunyu: ['milk', null, 'the milk', 'milk']},
    place: {eki: ['a station', null, 'the station', 'stations'], toire: ['a toilet', null, 'the toilet', 'toilets'], hoteru: ['a hotel', null, 'the hotel', 'hotels'], konbini: ['a convenience store', null, 'the convenience store', 'convenience stores'],
      kuko: ['an airport', null, 'the airport', 'airports'], byoin: ['a hospital', null, 'the hospital', 'hospitals'], ginko: ['a bank', null, 'the bank', 'banks'], resutoran: ['a restaurant', null, 'the restaurant', 'restaurants'],
      koban: ['a police box', null, 'the police box', 'police boxes'], deguchi: ['an exit', null, 'the exit', 'exits'], tokyo: ['Tokyo', null, 'Tokyo', 'Tokyo'], kyoto: ['Kyoto', null, 'Kyoto', 'Kyoto'], osaka: ['Osaka', null, 'Osaka', 'Osaka'],
      nihon: ['Japan', null, 'Japan', 'Japan'], 'fuji-san': ['Mount Fuji', null, 'Mount Fuji', 'Mount Fuji'], kaisha: ['the office', null, 'the office', 'the office'], daigaku: ['university', null, 'the university', 'university']},
    thing: {kippu: ['a ticket', 'tickets', 'the ticket', 'tickets'], chizu: ['a map', 'maps', 'the map', 'maps'], kasa: ['an umbrella', 'umbrellas', 'the umbrella', 'umbrellas'], saifu: ['a wallet', 'wallets', 'my wallet', 'wallets'],
      sumaho: ['a smartphone', 'smartphones', 'my phone', 'smartphones'], kaban: ['a bag', 'bags', 'my bag', 'bags'], pasupoto: ['a passport', 'passports', 'my passport', 'passports'], kagi: ['a key', 'keys', 'the key', 'keys'],
      menyu: ['a menu', 'menus', 'the menu', 'menus'], fukuro: ['a carrier bag', 'carrier bags', 'the bag', 'bags'], reshito: ['a receipt', 'receipts', 'the receipt', 'receipts'], juudenki: ['a charger', 'chargers', 'the charger', 'chargers'],
      omiyage: ['a souvenir', 'souvenirs', 'the souvenir', 'souvenirs'], kutsu: ['shoes', null, 'my shoes', 'shoes'], hon: ['a book', 'books', 'the book', 'books'], shashin: ['a photo', 'photos', 'the photo', 'photos'],
      'kado-thing': ['a card', 'cards', 'my card', 'cards'], fuku: ['clothes', null, 'the clothes', 'clothes'], kuruma: ['a car', 'cars', 'the car', 'cars']},
    fun: {eiga: ['a film', 'films', 'the film', 'films'], ongaku: ['music', null, 'the music', 'music'], uta: ['a song', 'songs', 'the song', 'songs'], ryori: ['cooking', null, 'the cooking', 'cooking'], gemu: ['video games', null, 'the game', 'video games'],
      supotsu: ['sport', null, 'sport', 'sport'], karaoke: ['karaoke', null, 'karaoke', 'karaoke'], nihongo: ['Japanese', null, 'Japanese', 'Japanese'], eigo: ['English', null, 'English', 'English']},
    person: {tomodachi: ['a friend', 'friends', 'my friend', 'friends'], kazoku: ['my family', null, 'my family', 'my family'], sensei: ['the teacher', null, 'the teacher', 'teachers']},
    vehicle: {densha: ['a train', null, 'the train', 'trains'], chikatetsu: ['the subway', null, 'the subway', 'the subway'], basu: ['a bus', null, 'the bus', 'buses'], takushi: ['a taxi', null, 'the taxi', 'taxis'], shinkansen: ['the bullet train', null, 'the bullet train', 'the bullet train'], hikoki: ['a plane', null, 'the plane', 'planes']}
  };
  const CITY = ['tokyo', 'kyoto', 'osaka', 'nihon'], SIGHT = ['fuji-san'], PLURAL = ['yasai', 'kutsu', 'fuku'];
  const NOUN = {};
  for (const [cat, list] of Object.entries(N)) for (const [id, en] of Object.entries(list)) if (V(id)) {
    const kind = cat !== 'place' ? cat : CITY.includes(id) ? 'city' : SIGHT.includes(id) ? 'sight' : 'building';
    NOUN[id] = {id, cat, kind, w: V(id), en, pl: PLURAL.includes(id)};
  }
  const ofCats = cats => Object.values(NOUN).filter(n => cats.includes(n.cat));
  const ofIds = ids => ids.map(i => NOUN[i]).filter(Boolean);
  /* verbs: [id, base, past, -ing, preposition before the object, objects, Japanese particle for the object] */
  const NEEDS_OBJ = ['kau', 'miru', 'au', 'noru', 'yomu', 'tsukau', 'toru', 'sagasu'];
  const VB = [
    ['taberu', 'eat', 'ate', 'eating', '', ofCats(['food'])],
    ['nomu', 'drink', 'drank', 'drinking', '', ofCats(['drink'])],
    ['kau', 'buy', 'bought', 'buying', '', ofCats(['thing', 'food', 'drink'])],
    ['iku', 'go', 'went', 'going', 'to', ofCats(['place']), 'ni'],
    ['kaeru', 'go back', 'went back', 'going back', 'to', ofIds(['hoteru', 'tokyo', 'kyoto', 'osaka', 'nihon', 'kaisha']), 'ni'],
    ['miru', 'see', 'saw', 'seeing', '', ofIds(['eiga', 'shashin', 'menyu', 'chizu', 'fuji-san'])],
    ['au', 'meet', 'met', 'meeting', '', ofCats(['person']), 'ni'],
    ['matsu', 'wait', 'waited', 'waiting', 'for', [...ofCats(['person']), ...ofIds(['basu', 'densha', 'takushi'])]],
    ['noru', 'take', 'took', 'taking', '', ofCats(['vehicle']), 'ni'],
    ['yomu', 'read', 'read', 'reading', '', ofIds(['hon', 'menyu', 'chizu'])],
    ['tsukau', 'use', 'used', 'using', '', ofIds(['kado-thing', 'sumaho', 'toire', 'juudenki', 'chizu'])],
    ['toru', 'take', 'took', 'taking', '', ofIds(['shashin'])],
    ['hanasu', 'speak', 'spoke', 'speaking', '', ofIds(['nihongo', 'eigo'])],
    ['benkyo-suru', 'study', 'studied', 'studying', '', ofIds(['nihongo', 'eigo'])],
    ['utau', 'sing', 'sang', 'singing', '', ofIds(['uta'])],
    ['unten-suru', 'drive', 'drove', 'driving', '', ofIds(['kuruma'])],
    ['sagasu', 'look', 'looked', 'looking', 'for', ofCats(['thing'])],
    ['oyogu', 'swim', 'swam', 'swimming', '', []],
    ['aruku', 'walk', 'walked', 'walking', '', []],
    ['yasumu', 'rest', 'rested', 'resting', '', []],
    ['hataraku', 'work', 'worked', 'working', '', []],
    ['tetsudau', 'help', 'helped', 'helping', '', []],
    ['neru', 'go to bed', 'went to bed', 'going to bed', '', []],
    ['okiru', 'get up', 'got up', 'getting up', '', []]
  ].filter(v => V(v[0])).map(v => ({id: v[0], w: V(v[0]), en: v.slice(1, 4), prep: v[4], objs: v[5], pt: v[6] || 'o', req: NEEDS_OBJ.includes(v[0])}));
  const VERB = Object.fromEntries(VB.map(v => [v.id, v]));
  /* adjectives: [romaji, English, comparative, kinds of noun (or noun ids) it suits, Japanese spelling if the word list gives two] */
  const ALL = ['food', 'drink', 'city', 'sight', 'building', 'thing', 'fun', 'vehicle'];
  const HARD = ['nihongo', 'eigo', 'ryori', 'gemu', 'supotsu', 'karaoke'];
  const ADJ = [['oishii', 'delicious', 'more delicious', ['food', 'drink']], ['takai', 'expensive', 'more expensive', ['food', 'drink', 'thing', 'city', 'hoteru', 'resutoran', 'vehicle']],
    ['yasui', 'cheap', 'cheaper', ['food', 'drink', 'thing', 'city', 'hoteru', 'resutoran', 'vehicle']], ['ōkii', 'big', 'bigger', ['city', 'sight', 'building', 'thing', 'vehicle']],
    ['chiisai', 'small', 'smaller', ['city', 'building', 'thing', 'vehicle']], ['atsui', 'hot', 'hotter', ['city']], ['samui', 'cold', 'colder', ['city', 'sight']], ['tsumetai', 'cold', 'colder', ['drink']],
    ['atarashii', 'new', 'newer', ['building', 'thing', 'vehicle']], ['furui', 'old', 'older', ['building', 'thing', 'city']], ['omoshiroi', 'interesting', 'more interesting', ['fun', 'city', 'hon']],
    ['tsumaranai', 'boring', 'more boring', ['fun', 'hon']], ['muzukashii', 'difficult', 'more difficult', HARD], ['kantan', 'easy', 'easier', HARD], ['ii', 'good', 'better', ALL],
    ['tanoshii', 'fun', 'more fun', ['fun', 'city']], ['karai', 'spicy', 'spicier', ['food']], ['amai', 'sweet', 'sweeter', ['food', 'drink']], ['tōi', 'far', 'farther', ['city', 'sight', 'building']],
    ['chikai', 'close', 'closer', ['city', 'sight', 'building']], ['kirei', 'beautiful', 'more beautiful', ['city', 'sight', 'building', 'thing']], ['shizuka', 'quiet', 'quieter', ['city', 'building', 'vehicle']],
    ['nigiyaka', 'lively', 'livelier', ['city', 'eki', 'resutoran', 'konbini']], ['benri', 'convenient', 'more convenient', ['building', 'thing', 'vehicle']], ['yūmei', 'famous', 'more famous', ['city', 'sight', 'food']],
    ['hayai', 'fast', 'faster', ['vehicle'], '速い'], ['osoi', 'slow', 'slower', ['vehicle'], '遅い'], ['kawaii', 'cute', 'cuter', ['thing']], ['kakkoii', 'cool', 'cooler', ['thing', 'vehicle']]]
    .map(([ro, en, more, fits, ja]) => { const w = JP.VL.find(x => x.ro === ro && x.a); return w && {id: w.id, w: ja ? Object.assign({}, w, {ja}) : w, en, more, fits}; }).filter(Boolean);
  const ADJM = Object.fromEntries(ADJ.map(a => [a.id, a]));
  const suits = (a, n) => !n || a.fits.includes(n.kind) || a.fits.includes(n.id);
  const sameGroup = (a, b) => { const g = k => (k === 'drink' ? 'food' : k === 'sight' ? 'city' : k); return g(a.kind) === g(b.kind); };
  const TIMES = {'': ['', '', ''], kyo: ['kyō', '今日', 'today'], ashita: ['ashita', '明日', 'tomorrow'], kino: ['kinō', '昨日', 'yesterday'], mainichi: ['mainichi', '毎日', 'every day'], ima: ['ima', '今', 'now'], shumatsu: ['shūmatsu', '週末', 'at the weekend'], raishu: ['raishū', '来週', 'next week'], senshu: ['senshū', '先週', 'last week']};
  const PLACES_DE = {'': null, resutoran: 'at a restaurant', hoteru: 'at the hotel', eki: 'at the station', uchi: 'at home', kaisha: 'at work', konbini: 'at a convenience store', tokyo: 'in Tokyo', kyoto: 'in Kyoto', kafe: 'at a café'};
  const NUMS = {'': null, hitotsu: [1, 'one'], futatsu: [2, 'two'], mittsu: [3, 'three'], yottsu: [4, 'four'], itsutsu: [5, 'five']};

  /* chunk = [romaji, Japanese, gloss] */
  const nounChunk = (n, part, gloss) => [n.w.ro + (part ? ' ' + part[0] : ''), n.w.ja + (part ? part[1] : ''), gloss];
  const P = {o: ['o', 'を'], ni: ['ni', 'に'], ga: ['ga', 'が'], wa: ['wa', 'は'], de: ['de', 'で'], yori: ['yori', 'より'], mo: ['mo', 'も']};
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const objEn = (v, n, form) => (v.prep ? v.prep + ' ' : '') + (form === 'def' || v.prep === 'to' ? n.en[2] : n.en[0]);
  const vForm = (v, f) => JP.verb(v.w, f);

  const T = [
    {id: 'give', title: 'X, please', en: 'Asking for something', pat: 'kudasai', slots: [['obj', 'Thing', () => ofCats(['food', 'drink', 'thing']).filter(n => !['kutsu', 'fuku', 'kuruma', 'kado-thing'].includes(n.id))], ['num', 'How many', s => (NOUN[s.obj] && NOUN[s.obj].en[1] ? NUMS : {'': null})]], opts: [['style', ['kudasai', 'onegaishimasu']]],
      build(s) {
        const n = NOUN[s.obj], num = NUMS[s.num];
        const ch = [nounChunk(n, P.o, n.en[0] + ' · o marks the thing')];
        if (num) ch.push([s.num, V(s.num).ja, num[1] + ' (counter for things)']);
        ch.push(s.style === 'onegaishimasu' ? ['onegaishimasu', 'お願いします', 'please (soft)'] : ['kudasai', 'ください', 'please give me']);
        const one = () => /^an? /.test(n.en[0]) ? n.en[0].replace(/^an? /, 'one ') : 'one ' + n.en[1].replace(/^(bowl|plate|glass|portion|cup)(es|s) of/, '$1 of');
        const en = cap(num ? (num[0] === 1 ? one() : num[1] + ' ' + n.en[1]) : n.en[0]) + ', please.';
        return {ch, en, note: 'Numbers go after the thing and its particle. In speech the *o* is often dropped.'};
      }},
    {id: 'want', title: 'I want X', en: 'Wanting a thing', pat: 'tai', slots: [['obj', 'Thing', () => ofCats(['food', 'drink', 'thing'])]], opts: [['pol', ['positive', 'negative', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [nounChunk(n, s.pol === 'negative' ? P.wa : P.ga, n.en[0] + (s.pol === 'negative' ? ' · wa for contrast' : ' · ga marks what you want'))];
        if (s.pol === 'negative') ch.push(c ? ['hoshikunai', 'ほしくない', 'don’t want'] : ['hoshikunai desu', 'ほしくないです', 'don’t want (polite)']);
        else if (s.pol === 'question') ch.push(c ? ['hoshii?', 'ほしい？', 'want? (rising tone)'] : ['hoshii desu ka', 'ほしいですか', 'do you want?']);
        else ch.push(c ? ['hoshii', 'ほしい', 'want'] : ['hoshii desu', 'ほしいです', 'want (polite)']);
        const en = s.pol === 'negative' ? `I don’t want ${n.en[0]}.` : s.pol === 'question' ? `Do you want ${n.en[0]}?` : `I want ${n.en[0]}.`;
        return {ch, en, note: 'In shops and restaurants, *X o kudasai* sounds more polite than *hoshii*.'};
      }},
    {id: 'where', title: 'Where is X?', en: 'Finding places and things', pat: 'aru', slots: [['obj', 'Place or thing', () => ofCats(['place', 'thing'])]], opts: [['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], c = s.reg === 'casual';
        return {ch: [nounChunk(n, P.wa, n.en[2] + ' · wa = as for'), ['doko', 'どこ', 'where'], c ? ['?', '？', 'rising tone'] : ['desu ka', 'ですか', 'is it? (polite question)']].filter(x => x[0] !== '?'),
          en: `Where is ${n.en[2]}?`, note: 'Start with *Sumimasen* (excuse me) when you ask a stranger.', casualTail: c};
      }},
    {id: 'there', title: 'Is there X near here?', en: 'Asking if something exists', pat: 'aru', slots: [['obj', 'Place', () => ofCats(['place']).filter(n => !/^[A-Z]|the office|university|Japan/.test(n.en[0]))]], opts: [['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], c = s.reg === 'casual';
        return {ch: [['kono chikaku ni', 'この近くに', 'near here · ni = where something is'], nounChunk(n, c ? null : P.wa, n.en[0]), c ? ['aru?', 'ある？', 'is there? (casual)'] : ['arimasu ka', 'ありますか', 'is there? (polite)']],
          en: `Is there ${n.en[0]} near here?`, note: '*arimasu* is for things and places; for people and animals use *imasu*.'};
      }},
    {id: 'like', title: 'I like X', en: 'Likes and dislikes', pat: 'suki', slots: [['obj', 'Thing', () => ofCats(['food', 'drink', 'fun', 'thing'])]], opts: [['deg', ['like', 'love', 'not really', 'dislike', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], c = s.reg === 'casual', g = n.en[3];
        const m = {like: [P.ga, c ? ['suki', '好き', 'like'] : ['suki desu', '好きです', 'like (polite)'], `I like ${g}.`],
          love: [P.ga, c ? ['daisuki', '大好き', 'love'] : ['daisuki desu', '大好きです', 'love (polite)'], `I love ${g}.`],
          'not really': [P.wa, c ? ['amari suki ja nai', 'あまり好きじゃない', 'don’t really like'] : ['amari suki ja nai desu', 'あまり好きじゃないです', 'don’t really like (polite)'], `I don’t really like ${g}.`],
          dislike: [P.ga, c ? ['kirai', '嫌い', 'dislike'] : ['kirai desu', '嫌いです', 'dislike (polite, but strong)'], `I don’t like ${g}.`],
          question: [P.wa, c ? ['suki?', '好き？', 'like? (rising tone)'] : ['suki desu ka', '好きですか', 'do you like?'], `Do you like ${g}?`]}[s.deg];
        return {ch: [nounChunk(n, m[0], g + ' · ' + m[0][0] + (m[0][0] === 'ga' ? ' marks what is liked' : ' = as for')), m[1]], en: m[2], note: '*kirai* is strong. *amari suki ja nai* (not really my thing) is gentler.'};
      }},
    {id: 'wantto', title: 'I want to … ', en: 'Wanting to do something', pat: 'tai', slots: [['verb', 'Action', () => VB], ['obj', 'Object', null]], opts: [['pol', ['positive', 'negative', 'past', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n) + ' · ' + v.pt + (v.pt === 'o' ? ' marks the object' : ' = to')));
        const st = vForm(v, 'stem');
        const end = {positive: c ? ['tai', 'たい', 'want to'] : ['tai desu', 'たいです', 'want to (polite)'], negative: c ? ['takunai', 'たくない', 'don’t want to'] : ['takunai desu', 'たくないです', 'don’t want to (polite)'],
          past: c ? ['takatta', 'たかった', 'wanted to'] : ['takatta desu', 'たかったです', 'wanted to (polite)'], question: c ? ['tai?', 'たい？', 'want to? (rising)'] : ['tai desu ka', 'たいですか', 'do you want to?']}[s.pol];
        ch.push([st.ro + end[0], st.ja + end[1], v.en[0] + ' · stem + ' + end[2]]);
        const o = n ? ' ' + objEn(v, n) : '';
        const en = {positive: `I want to ${v.en[0]}${o}.`, negative: `I don’t want to ${v.en[0]}${o}.`, past: `I wanted to ${v.en[0]}${o}.`, question: `Do you want to ${v.en[0]}${o}?`}[s.pol];
        return {ch, en, note: 'Take the -masu form, drop -masu, add -tai. It changes like an i-adjective: -takunai, -takatta.'};
      }},
    {id: 'please', title: 'Please do …', en: 'Asking someone to do something', pat: 'te', slots: [['verb', 'Action', () => VB.filter(v => !['neru', 'okiru'].includes(v.id))], ['obj', 'Object', null]], opts: [['pol', ['do', 'don’t']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual', neg = s.pol === 'don’t';
        const ch = [];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n, 'def') + ' · ' + v.pt));
        const f = vForm(v, neg ? 'naide' : 'te');
        ch.push([f.ro, f.ja, neg ? 'not ' + v.en[0] + ' · plain negative + de' : v.en[0] + ' · te-form']);
        if (!c) ch.push(['kudasai', 'ください', 'please']);
        const o = n ? ' ' + objEn(v, n, 'def') : '';
        return {ch, en: neg ? `Please don’t ${v.en[0]}${o}.` : `Please ${v.en[0]}${o}.`, note: c ? 'With friends the bare te-form is a request.' : 'Softer still: *-te moraemasu ka* (could you…?).'};
      }},
    {id: 'may', title: 'May I …?', en: 'Asking permission', pat: 'temoii', slots: [['verb', 'Action', () => VB.filter(v => !['neru', 'okiru', 'au', 'oyogu'].includes(v.id))], ['obj', 'Object', null]], opts: [['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n, 'def') + ' · ' + v.pt));
        const f = vForm(v, 'te');
        ch.push([f.ro + ' mo', f.ja + 'も', v.en[0] + ' · te-form + mo (even if)']);
        ch.push(c ? ['ii?', 'いい？', 'is it OK? (casual)'] : ['ii desu ka', 'いいですか', 'is it OK?']);
        return {ch, en: `May I ${v.en[0]}${n ? ' ' + objEn(v, n, 'def') : ''}?`, note: 'Answers: *Hai, dōzo* (go ahead) or *Sumimasen, chotto…* (sorry, not really).'};
      }},
    {id: 'can', title: 'I can …', en: 'Saying what you can do', pat: 'dekiru', slots: [['verb', 'Action', () => VB], ['obj', 'Object', null]], opts: [['pol', ['can', 'can’t', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n) + ' · ' + v.pt));
        const d = vForm(v, 'dict');
        ch.push([d.ro + ' koto ga', d.ja + 'ことが', v.en[0] + ' · dictionary form + koto ga (the act of …)']);
        ch.push({can: c ? ['dekiru', 'できる', 'can'] : ['dekimasu', 'できます', 'can (polite)'], 'can’t': c ? ['dekinai', 'できない', 'can’t'] : ['dekimasen', 'できません', 'can’t (polite)'], question: c ? ['dekiru?', 'できる？', 'can you? (rising)'] : ['dekimasu ka', 'できますか', 'can you?']}[s.pol]);
        const o = n ? ' ' + objEn(v, n) : '';
        return {ch, en: {can: `I can ${v.en[0]}${o}.`, 'can’t': `I can’t ${v.en[0]}${o}.`, question: `Can you ${v.en[0]}${o}?`}[s.pol], note: 'Natives often use the shorter potential form (e.g. *hanasemasu*, *taberaremasu*); both are correct.'};
      }},
    {id: 'doing', title: 'I am …-ing', en: 'What you are doing now', pat: 'teiru', slots: [['verb', 'Action', () => VB.filter(v => !['neru', 'okiru'].includes(v.id))], ['obj', 'Object', null]], opts: [['pol', ['positive', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [['ima', '今', 'now']];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n) + ' · ' + v.pt));
        const f = vForm(v, 'te');
        ch.push([f.ro, f.ja, v.en[0] + ' · te-form']);
        ch.push(s.pol === 'question' ? (c ? ['ru?', 'る？', 'are you …-ing? (casual -teru)'] : ['imasu ka', 'いますか', 'are you …-ing?']) : (c ? ['ru', 'る', '…-ing (casual -teru)'] : ['imasu', 'います', 'am …-ing (polite)']));
        if (c) { const l = ch.pop(), t = ch.pop(); ch.push([t[0] + l[0], t[1] + l[1], t[2] + ' + ' + l[2]]); }
        const o = n ? ' ' + objEn(v, n) : '';
        return {ch, en: s.pol === 'question' ? `Are you ${v.en[2]}${o} now?` : `I’m ${v.en[2]}${o} now.`, note: '-te imasu also describes states: *Tōkyō ni sunde imasu* (I live in Tokyo).'};
      }},
    {id: 'lets', title: 'Let’s … / Shall we …?', en: 'Suggestions and invitations', pat: 'masho', slots: [['verb', 'Action', () => VB.filter(v => !['neru', 'okiru', 'tetsudau', 'tsukau', 'sagasu'].includes(v.id))], ['obj', 'Object', null]], opts: [['kind', ['let’s', 'would you like to', 'shall we']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        const ch = [['issho ni', '一緒に', 'together']];
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n) + ' · ' + v.pt));
        let f, en;
        const o = n ? ' ' + objEn(v, n) : '';
        if (s.kind === 'let’s') { f = c ? vForm(v, 'vol') : vForm(v, 'mashou'); ch.push([f.ro, f.ja, c ? 'let’s (casual -ō form)' : 'let’s (-mashō)']); en = `Let’s ${v.en[0]}${o} together.`; }
        else if (s.kind === 'shall we') { f = c ? vForm(v, 'vol') : vForm(v, 'mashou'); ch.push([f.ro + ' ka', f.ja + 'か', 'shall we? (-mashō ka)']); en = `Shall we ${v.en[0]}${o} together?`; }
        else { f = c ? vForm(v, 'nai') : vForm(v, 'masenka'); ch.push([f.ro + (c ? '?' : ''), f.ja + (c ? '？' : ''), c ? 'won’t you? (plain negative, rising)' : 'won’t you? (polite invitation)']); en = `Would you like to ${v.en[0]}${o} together?`; }
        return {ch, en, note: 'Inviting with the negative (*-masen ka*) leaves room to say no, which sounds polite.'};
      }},
    {id: 'do', title: 'I do / did …', en: 'Statements with time and place', pat: 'masu', slots: [['time', 'When', TIMES], ['place', 'Where (de)', PLACES_DE], ['verb', 'Action', () => VB], ['obj', 'Object', null]], opts: [['tense', ['now / future', 'past']], ['pol', ['positive', 'negative', 'question']], ['reg', ['polite', 'casual']]],
      build(s) {
        const v = VERB[s.verb], n = NOUN[s.obj], c = s.reg === 'casual';
        let past = s.tense === 'past';
        const tm = TIMES[s.time] || TIMES[''];
        let fixed = '';
        if (['kino', 'senshu'].includes(s.time) && !past) { past = true; fixed = 'Changed to the past tense to match the time word.'; }
        if (['ashita', 'raishu'].includes(s.time) && past) { past = false; fixed = 'Changed to the present/future to match the time word.'; }
        const ch = [];
        if (tm[0]) ch.push([tm[0], tm[1], tm[2] + ' (no particle needed)']);
        if (s.place && v.prep !== 'to') { const pw = V(s.place) || NOUN[s.place].w; ch.push([pw.ro + ' de', pw.ja + 'で', PLACES_DE[s.place] + ' · de = where it happens']); }
        if (n) ch.push(nounChunk(n, P[v.pt], objEn(v, n) + ' · ' + v.pt + (v.pt === 'o' ? ' marks the object' : ' = to / onto')));
        const neg = s.pol === 'negative', q = s.pol === 'question';
        const form = c ? (past ? (neg ? 'nakatta' : 'ta') : (neg ? 'nai' : 'dict')) : (past ? (neg ? 'masendeshita' : 'mashita') : (neg ? 'masen' : 'masu'));
        const f = vForm(v, form);
        ch.push([f.ro + (q ? (c ? '?' : ' ka') : ''), f.ja + (q ? (c ? '？' : 'か') : ''), v.en[0] + ' · ' + {masu: 'polite present/future', masen: 'polite negative', mashita: 'polite past', masendeshita: 'polite past negative', dict: 'plain (casual) form', nai: 'plain negative', ta: 'plain past', nakatta: 'plain past negative'}[form] + (q ? ' + question' : '')]);
        const o = n ? ' ' + objEn(v, n) : '';
        const where = s.place && v.prep !== 'to' ? ' ' + PLACES_DE[s.place] : '';
        const when = tm[2] ? ' ' + (past && s.time === 'ima' ? 'just now' : tm[2]) : '';
        const fut = ['kyo', 'ashita', 'raishu', 'shumatsu', 'ima'].includes(s.time);
        let en;
        if (past) en = q ? `Did you ${v.en[0]}${o}${where}${when}?` : neg ? `I didn’t ${v.en[0]}${o}${where}${when}.` : `I ${v.en[1]}${o}${where}${when}.`;
        else if (fut) en = q ? `Will you ${v.en[0]}${o}${where}${when}?` : neg ? `I won’t ${v.en[0]}${o}${where}${when}.` : `I’ll ${v.en[0]}${o}${where}${when}.`;
        else en = q ? `Do you ${v.en[0]}${o}${where}${when}?` : neg ? `I don’t ${v.en[0]}${o}${where}${when}.` : `I ${v.en[0]}${o}${where}${when}.`;
        return {ch, en, note: fixed || (s.place && v.prep === 'to' ? 'With a verb of going, the place takes *ni* (to), so the *de* place is left out.' : 'Order: time → place → object → verb. The verb always comes last.')};
      }},
    {id: 'describe', title: 'X is (adjective)', en: 'Describing things', pat: 'adj', slots: [['obj', 'Thing', () => ofCats(['food', 'drink', 'place', 'thing', 'fun', 'vehicle'])], ['adj', 'Adjective', s => ADJ.filter(a => suits(a, NOUN[s.obj]))]], opts: [['tense', ['is', 'is not', 'was', 'was not']], ['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], a = ADJM[s.adj] || ADJM.ii, c = s.reg === 'casual';
        const k = {is: 'pos', 'is not': 'neg', was: 'past', 'was not': 'negpast'}[s.tense];
        let f = JP.adj(a.w, k);
        if (c) {
          if (a.w.a === 'na') f = {ro: f.ro.replace(/ ja nakatta desu$/, ' ja nakatta').replace(/ ja nai desu$/, ' ja nai').replace(/ deshita$/, ' datta').replace(/ desu$/, ' da'),
            ja: f.ja.replace(/じゃなかったです$/, 'じゃなかった').replace(/じゃないです$/, 'じゃない').replace(/でした$/, 'だった').replace(/です$/, 'だ')};
          else f = {ro: f.ro.replace(/ desu$/, ''), ja: f.ja.replace(/です$/, '')};
        }
        const typ = a.w.a === 'na' ? 'na-adjective' : 'i-adjective';
        const be = (n.pl ? {is: 'are', 'is not': 'aren’t', was: 'were', 'was not': 'weren’t'} : {is: 'is', 'is not': 'isn’t', was: 'was', 'was not': 'wasn’t'})[s.tense];
        return {ch: [nounChunk(n, P.wa, n.en[2] + ' · wa = as for'), [f.ro, f.ja, a.en + ' · ' + typ + ', ' + s.tense]], en: `${cap(n.en[2])} ${be} ${a.en}.`,
          note: typ === 'i-adjective' ? (a.w.a === 'ii' ? '*ii* is irregular: it becomes *yo-* before endings (*yokunai*, *yokatta*).' : 'i-adjectives change their own ending: -kunai, -katta, -kunakatta.') + (c ? ' Casual speech simply drops *desu*.' : '') : 'na-adjectives work like nouns: ja nai, deshita.' + (c ? ' Casual speech uses *da* / *datta*.' : '')};
      }},
    {id: 'compare', title: 'A is more … than B', en: 'Comparisons', pat: 'yori',
      slots: [['obj', 'A', () => ofCats(['food', 'drink', 'place', 'vehicle', 'fun'])], ['obj2', 'B', s => ofCats(['food', 'drink', 'place', 'vehicle', 'fun']).filter(m => NOUN[s.obj] && m.id !== s.obj && sameGroup(NOUN[s.obj], m))],
        ['adj', 'Adjective', s => ADJ.filter(a => suits(a, NOUN[s.obj]) && suits(a, NOUN[s.obj2]))]], opts: [['reg', ['polite', 'casual']]],
      build(s) {
        const n = NOUN[s.obj], m = NOUN[s.obj2] || n, a = ADJM[s.adj] || ADJM.ii, c = s.reg === 'casual';
        const f = a.w.a === 'na' ? (c ? {ro: a.w.ro + ' da', ja: a.w.ja + 'だ'} : JP.adj(a.w, 'pos')) : (c ? {ro: a.w.ro, ja: a.w.ja} : JP.adj(a.w, 'pos'));
        const gen = x => (x.kind === 'building' ? x.en[2] : x.en[3]);
        const are = /s$/.test(gen(n)) && n.kind !== 'building' ? 'are' : 'is';
        return {ch: [nounChunk(n, P.wa, gen(n) + ' · wa = as for'), nounChunk(m, P.yori, gen(m) + ' · yori = than'), [f.ro, f.ja, a.en + ' (Japanese adjectives have no “-er” form)']],
          en: `${cap(gen(n))} ${are} ${a.more} than ${gen(m)}.`, note: 'To ask which: *A to B to, dochira ga … desu ka*. To answer: *A no hō ga … desu*.'};
      }}
  ];

  /* objects that suit the chosen verb */
  const objList = (t, s) => { const v = VERB[s.verb]; return v ? v.objs : []; };

  JP.Builder = function (el) {
    const st = JP.builderState || (JP.builderState = {t: 'give'});
    function stateFor(t) {
      const s = st[t.id] || (st[t.id] = {});
      for (const [k, , src] of t.slots) {
        const list = listFor(t, s, k, src);
        const keys = list ? (Array.isArray(list) ? list.map(x => x.id) : Object.keys(list)) : [];
        const free = k === 'obj' && t.slots.some(x => x[0] === 'verb');
        if (s[k] == null || (!keys.includes(s[k]) && !(free && s[k] === '' && !(VERB[s.verb] || {}).req))) {
          if (free) s[k] = keys[0] || '';
          else if (k === 'obj2') s[k] = keys[1] || keys[0];
          else s[k] = keys[0];
        }
      }
      for (const [k, vals] of t.opts) if (!vals.includes(s[k])) s[k] = vals[0];
      return s;
    }
    function listFor(t, s, k, src) {
      if (k === 'obj' && t.slots.some(x => x[0] === 'verb')) return objList(t, s);
      if (typeof src === 'function') return src(s);
      return src;
    }
    function render() {
      const t = T.find(x => x.id === st.t) || T[0];
      const s = stateFor(t);
      const r = t.build(s);
      const ro = r.ch.map(c => c[0]).join(' ').replace(/ \?$/, '?') + (/[?？]$/.test(r.ch[r.ch.length - 1][1]) || /\?$/.test(r.ch[r.ch.length - 1][0]) ? '' : r.en.endsWith('?') && !/ka$/.test(r.ch[r.ch.length - 1][0]) ? '?' : r.en.endsWith('?') ? '?' : '.');
      const ja = r.ch.map(c => c[1]).join('') + (/[？]$/.test(r.ch[r.ch.length - 1][1]) ? '' : r.en.endsWith('?') && /か$/.test(r.ch[r.ch.length - 1][1]) ? '。' : r.en.endsWith('?') ? '？' : '。');
      const roCap = ro.charAt(0).toUpperCase() + ro.slice(1);
      const g = JP.GRAM[t.pat];
      const sel = (k, label, src) => {
        const list = listFor(t, s, k, src);
        if (!list || (Array.isArray(list) && !list.length)) return k === 'obj' ? `<label class="bsl"><span>${esc(label)}</span><select disabled><option>(none for this verb)</option></select></label>` : '';
        const opts = Array.isArray(list)
          ? list.map(x => `<option value="${esc(x.id)}"${x.id === s[k] ? ' selected' : ''}>${esc(x.w.ro)} · ${esc(x.en && x.en[0] ? (Array.isArray(x.en) ? x.en[0] : x.en) : x.w.en)}</option>`)
          : Object.entries(list).map(([id, v]) => `<option value="${esc(id)}"${id === s[k] ? ' selected' : ''}>${id ? esc((V(id) ? V(id).ro : TIMES[id] ? TIMES[id][0] : id)) + ' · ' + esc(Array.isArray(v) ? v[v.length - 1] : v) : '(none)'}</option>`);
        const opt0 = k === 'obj' && t.slots.some(x => x[0] === 'verb') && !(VERB[s.verb] || {}).req ? `<option value=""${!s[k] ? ' selected' : ''}>(no object)</option>` : '';
        return `<label class="bsl"><span>${esc(label)}</span><select data-k="${k}">${opt0}${opts.join('')}</select></label>`;
      };
      el.innerHTML = `<div class="builder">
        <div class="btpl" role="tablist" aria-label="Sentence templates">${T.map(x => `<button type="button" role="tab" aria-selected="${x.id === t.id}" class="bt${x.id === t.id ? ' on' : ''}" data-t="${x.id}"><b>${esc(x.title)}</b><small>${esc(x.en)}</small></button>`).join('')}</div>
        <div class="bmain">
          <div class="bctl card">${t.slots.map(([k, label, src]) => sel(k, label, src)).join('')}
            ${t.opts.map(([k, vals]) => `<div class="bopt" role="radiogroup" aria-label="${esc(k)}">${vals.map(v => `<button type="button" role="radio" aria-checked="${s[k] === v}" class="chip${s[k] === v ? ' on' : ''}" data-o="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`).join('')}
            <button type="button" class="btn ghost" data-rand>Surprise me</button></div>
          <div class="bout card">
            <div class="bro ro">${esc(roCap)}</div>
            ${S.set.script ? `<div class="bja" lang="ja">${esc(ja)}</div>` : ''}
            <div class="ben">${esc(r.en)}</div>
            <div class="row">${JP.sayBtns(r.say ? r.say : ja)}<button type="button" class="btn ghost" data-copy>Copy</button></div>
            <table class="bbreak"><thead><tr><th>Romaji</th><th>Japanese</th><th>What it does</th></tr></thead><tbody>${r.ch.map(c => `<tr><td class="ro">${esc(c[0])}</td><td lang="ja">${esc(c[1])}</td><td>${esc(c[2])}</td></tr>`).join('')}</tbody></table>
            <p class="small muted">${md(r.note || '')}${g ? ` <a href="#/grammar/${g.id}">Grammar: ${esc(g.title)} →</a>` : ''}</p>
          </div></div></div>`;
      el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.t = b.dataset.t; const x = el.querySelector('.btpl').scrollLeft; render(); el.querySelector('.btpl').scrollLeft = x; });
      el.querySelectorAll('select[data-k]').forEach(x => x.onchange = () => { s[x.dataset.k] = x.value; render(); });
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { s[b.dataset.o] = b.dataset.v; render(); });
      el.querySelector('[data-rand]').onclick = () => {
        for (const [k, , src] of t.slots) {
          if (k === 'verb') { const l = listFor(t, s, k, src); s.verb = l[Math.floor(Math.random() * l.length)].id; }
        }
        for (const [k, , src] of t.slots) {
          if (k === 'verb') continue;
          const l = listFor(t, s, k, src); if (!l) continue;
          const keys = Array.isArray(l) ? l.map(x => x.id) : Object.keys(l);
          if (keys.length) s[k] = keys[Math.floor(Math.random() * keys.length)];
        }
        for (const [k, vals] of t.opts) if (k !== 'reg') s[k] = vals[Math.floor(Math.random() * vals.length)];
        render();
      };
      el.querySelector('[data-copy]').onclick = () => {
        const txt = roCap + '\n' + ja + '\n' + r.en;
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => JP.toast('Copied'), () => JP.toast('Copy is not available here'));
      };
    }
    render();
  };
  JP.Builder.T = T; JP.Builder.lists = {NOUN, VERB, ADJM};
})();
