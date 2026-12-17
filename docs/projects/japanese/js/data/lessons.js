/* The 30-day course. Each lesson:
   goals, pron (pronunciation tip with spoken examples), gram (lesson notes + grammar pattern ids),
   ex (example sentences: [romaji, Japanese, English, {alt, n}]), talk (conversation ids),
   write (handwritten exercises: [prompt, answer]), culture (optional note).
   Alternative answers: (x) = optional, [a|b] = either. Words come from vocab.js by lesson number. */
window.JP = window.JP || {};
JP.WEEKS = ['First words', 'Getting around', 'Expressing yourself', 'Real conversations', 'Final week'];
JP.LESSONS = [
{
  n: 1, week: 1, title: 'Sounds and greetings',
  goals: ['Say the five Japanese vowels and keep an even rhythm', 'Greet people at any time of day, politely or casually', 'Thank, apologise and get attention with “sumimasen”'],
  pron: {title: 'Five vowels, even beats', text: 'Japanese has only five vowels, always said the same way: **a** (f*a*ther), **i** (m*ee*t), **u** (f*oo*d, but with relaxed lips), **e** (g*e*t), **o** (*o*rder). Every syllable gets the same short beat: *ko-n-ni-chi-wa* is five even beats. A macron (ō, ū) means the vowel is held for two beats. Between consonants, and at the end of *desu* and *-masu*, the **u** is often whispered: *sumimasen* sounds like “s’mimasen”.',
    say: [['a, i, u, e, o', 'あ、い、う、え、お', 'the five vowels'], ['ohayō', 'おはよう', 'o-ha-yo-o: the ō is two beats'], ['sumimasen', 'すみません', 'su is whispered'], ['arigatō', 'ありがとう', 'a-ri-ga-to-o']]},
  gram: {ids: [], text: ['**Politeness is built into the words.** Japanese changes its words to suit the person you are talking to. With strangers, shop staff, older people and at work, use the polite forms. With friends, family and children, use the casual forms.', 'Many greetings become polite by adding *gozaimasu*: *ohayō* → *ohayō gozaimasu*, *arigatō* → *arigatō gozaimasu*. When in doubt, use the longer, polite version: nobody minds extra politeness from a visitor.', '*sumimasen* is your Swiss-army knife: “excuse me” to get attention, “sorry” for a small slip, and “thank you (for your trouble)”.']},
  ex: [
    ['Ohayō gozaimasu.', 'おはようございます。', 'Good morning.'],
    ['Konnichiwa.', 'こんにちは。', 'Hello.'],
    ['Konbanwa.', 'こんばんは。', 'Good evening.'],
    ['Dōmo arigatō gozaimasu.', 'どうもありがとうございます。', 'Thank you very much.'],
    ['Sumimasen!', 'すみません！', 'Excuse me! (to get attention)'],
    ['Hai, onegaishimasu.', 'はい、お願いします。', 'Yes, please.'],
    ['Dōzo.', 'どうぞ。', 'Go ahead. / Here you are.'],
    ['Jā ne!', 'じゃあね！', 'See you! (casual)', {alt: ['jaa ne']}],
    ['Oyasuminasai.', 'おやすみなさい。', 'Good night.']
  ],
  talk: ['greet'],
  write: [
    ['Write the polite greeting for 8 am, 1 pm and 8 pm.', 'ohayō gozaimasu · konnichiwa · konbanwa'],
    ['Write the casual version of “good morning” and of “thanks”.', 'ohayō · arigatō'],
    ['You bump into someone on the train. What do you say?', 'Sumimasen.'],
    ['A shop assistant hands you your change. Thank them politely.', 'Arigatō gozaimasu. (Dōmo arigatō gozaimasu.)'],
    ['Write the five vowels and how they sound in English.', 'a (ah) · i (ee) · u (oo) · e (eh) · o (oh)'],
    ['What is the difference between “dōzo” and “onegaishimasu”?', '“Dōzo” offers (go ahead / here you are). “Onegaishimasu” asks (please, I’d like…).']
  ],
  culture: 'A small nod or bow goes with most greetings. Handshakes are not usual between Japanese people, but many will happily shake hands with a visitor. You do not need to bow deeply; copying the other person’s bow is always safe.'
},
{
  n: 2, week: 1, title: 'Introducing yourself',
  goals: ['Introduce yourself with your name, nationality and job', 'Build sentences with “X wa Y desu”', 'Know when to leave out “I”'],
  pron: {title: 'The Japanese r, and long e', text: 'The Japanese **r** is a quick tap of the tongue behind the teeth, somewhere between English r, l and d. Don’t roll it or curl it: *arigatō*, *yoroshiku*, *Igirisu*. The spelling **ei** is usually said as a long e: *sensei* = “sen-sē”, *gakusei* = “gaku-sē”.',
    say: [['yoroshiku', 'よろしく', 'r is a light tap'], ['Igirisu', 'イギリス', 'the UK'], ['sensei', '先生', 'sen-sē'], ['gakusei', '学生', 'gaku-sē']]},
  gram: {ids: ['desu'], text: ['A self-introduction has three lines: *Hajimemashite.* → *[Name] desu.* → *Yoroshiku onegaishimasu.*', 'To add facts, repeat the pattern **X wa Y desu**. Once people know you are talking about yourself, leave out *watashi wa*: *Amerikajin desu. Gakusei desu.*', 'Nationality = country + *jin*: *Nihonjin* (Japanese), *Amerikajin*, *Igirisujin*, *Kanadajin*, *Ōsutorariajin*.']},
  ex: [
    ['Hajimemashite. Emma desu.', 'はじめまして。エマです。', 'Nice to meet you. I’m Emma.'],
    ['Watashi wa Amerikajin desu.', '私はアメリカ人です。', 'I’m American.', {alt: ['Amerikajin desu']}],
    ['Gakusei desu.', '学生です。', 'I’m a student.', {alt: ['watashi wa gakusei desu']}],
    ['Kaishain desu.', '会社員です。', 'I’m an office worker.', {alt: ['watashi wa kaishain desu']}],
    ['Tanaka-san wa sensei desu.', '田中さんは先生です。', 'Ms Tanaka is a teacher.'],
    ['Igirisujin desu.', 'イギリス人です。', 'I’m British.', {alt: ['watashi wa igirisujin desu']}],
    ['O-namae wa?', 'お名前は？', 'Your name? (polite)', {alt: ['onamae wa nan desu ka']}],
    ['Yoroshiku onegaishimasu.', 'よろしくお願いします。', 'Nice to meet you. (Please treat me kindly.)']
  ],
  talk: ['intro'],
  write: [
    ['Write your own three-line self-introduction.', 'Hajimemashite. [your name] desu. Yoroshiku onegaishimasu.'],
    ['Add two more lines: your nationality and your job.', 'e.g. Igirisujin desu. Kaishain desu.'],
    ['Translate: I am a student.', 'Gakusei desu. (Watashi wa gakusei desu.)'],
    ['Translate: Mr Sato is Japanese.', 'Satō-san wa Nihonjin desu.'],
    ['Why is “Emma-san desu” wrong when you talk about yourself?', 'Never put -san after your own name.'],
    ['Write the word for a person from Japan, America and Britain.', 'Nihonjin · Amerikajin · Igirisujin']
  ],
  culture: 'Japanese people often give their family name first, and many will introduce themselves by family name only: *Tanaka desu*. Use the name they give you, plus *-san*.'
},
{
  n: 3, week: 1, title: 'Questions and saying no',
  goals: ['Ask yes/no questions with “ka”', 'Ask what, who and where', 'Say “it isn’t” with “ja nai desu”'],
  pron: {title: 'Question tone', text: 'In polite speech, *ka* already makes a question, so your voice can stay fairly flat or rise gently on *ka*. In casual speech there is no *ka*: the rising tone alone makes the question. *desu ka* is said “dess ka”.',
    say: [['Gakusei desu ka.', '学生ですか。', 'Are you a student?'], ['Sō desu ka.', 'そうですか。', 'I see. (falling)'], ['Hontō?', '本当？', 'Really? (rising, casual)']]},
  gram: {ids: ['question', 'neg'], text: ['Add *ka* to any polite sentence to make it a question. Word order stays the same.', 'Question words go where the answer will go: *O-kuni wa doko desu ka?* → *Amerika desu.*', 'For “is not”, replace *desu* with *ja nai desu* (or the more formal *ja arimasen*). *Chigaimasu* (“that’s different”) is a polite way to say “No, that’s not right.”']},
  ex: [
    ['Gakusei desu ka.', '学生ですか。', 'Are you a student?'],
    ['Iie, gakusei ja nai desu.', 'いいえ、学生じゃないです。', 'No, I’m not a student.', {alt: ['iie, gakusei ja arimasen', 'iie, gakusei de wa arimasen', 'iie gakusei dewa nai desu']}],
    ['Nihonjin desu ka.', '日本人ですか。', 'Are you Japanese?'],
    ['Chigaimasu. Igirisujin desu.', '違います。イギリス人です。', 'No, I’m British.', {alt: ['iie, igirisujin desu']}],
    ['O-kuni wa doko desu ka.', 'お国はどこですか。', 'Where are you from?', {alt: ['okuni wa dochira desu ka']}],
    ['Kare wa tomodachi desu.', '彼は友達です。', 'He’s my friend.'],
    ['Dare desu ka.', '誰ですか。', 'Who is it?'],
    ['Nan desu ka.', '何ですか。', 'What is it?'],
    ['Sō desu ka.', 'そうですか。', 'I see. / Is that so?']
  ],
  talk: ['wherefrom'],
  write: [
    ['Turn into a question: Nihonjin desu.', 'Nihonjin desu ka.'],
    ['Answer “no”: Sensei desu ka.', 'Iie, sensei ja nai desu. (Iie, sensei ja arimasen.)'],
    ['Translate: Who is he?', 'Kare wa dare desu ka.'],
    ['Translate: Where are you from? (polite)', 'O-kuni wa doko desu ka. / O-kuni wa dochira desu ka.'],
    ['Write two ways to say “is not”.', 'ja nai desu · ja arimasen'],
    ['Write a short exchange: ask someone if they are a student; they say no, they’re an office worker.', 'Gakusei desu ka. — Iie, gakusei ja nai desu. Kaishain desu.']
  ]
},
{
  n: 4, week: 1, title: 'This, that and whose',
  goals: ['Point at things with kore, sore and are', 'Use kono, sono and ano before a noun', 'Say whose something is with “no”'],
  pron: {title: 'Long and short vowels change meaning', text: 'A long vowel is held for twice as long, and it can change the word completely. Practise these pairs slowly, then at normal speed.',
    say: [['obasan', 'おばさん', 'aunt; middle-aged woman'], ['obāsan', 'おばあさん', 'grandmother; elderly woman'], ['koko', 'ここ', 'here'], ['kōkō', '高校', 'high school'], ['ie', '家', 'house'], ['iie', 'いいえ', 'no']]},
  gram: {ids: ['kosoado'], text: ['ko- = near me, so- = near you, a- = over there, do- = which?', '*kore / sore / are* stand alone. *kono / sono / ano* need a noun after them. *koko / soko / asoko* are places.', '**A no B** = A’s B: *watashi no kaban* (my bag), *tomodachi no namae* (my friend’s name). Whose? = *dare no*.']},
  ex: [
    ['Kore wa nan desu ka.', 'これは何ですか。', 'What is this?'],
    ['Are wa nan desu ka.', 'あれは何ですか。', 'What is that over there?'],
    ['Sore wa watashi no saifu desu.', 'それは私の財布です。', 'That’s my wallet.'],
    ['Kono kaban wa dare no desu ka.', 'このかばんは誰のですか。', 'Whose bag is this?', {alt: ['kore wa dare no kaban desu ka']}],
    ['Tomodachi no sumaho desu.', '友達のスマホです。', 'It’s my friend’s phone.'],
    ['Ano hito wa Tanaka-san desu.', 'あの人は田中さんです。', 'That person is Mr Tanaka.'],
    ['Koko wa doko desu ka.', 'ここはどこですか。', 'Where am I? (Where is this place?)'],
    ['Dore desu ka.', 'どれですか。', 'Which one?']
  ],
  talk: ['wallet'],
  write: [
    ['Draw a 3×3 grid (near me / near you / over there) and fill in kore–sore–are, kono–sono–ano, koko–soko–asoko.', 'kore sore are · kono sono ano · koko soko asoko'],
    ['Translate: This is my bag.', 'Kore wa watashi no kaban desu.'],
    ['Translate: Whose wallet is this?', 'Kore wa dare no saifu desu ka. (Kono saifu wa dare no desu ka.)'],
    ['Fill in “that … over there”: ___ hito wa sensei desu.', 'Ano hito wa sensei desu.'],
    ['Translate: my friend’s name', 'tomodachi no namae'],
    ['What is wrong with “kono wa nan desu ka”?', '“kono” needs a noun after it. Say “kore wa nan desu ka”.']
  ]
},
{
  n: 5, week: 1, title: 'Numbers and prices',
  goals: ['Count from 0 to 99,999', 'Understand prices in yen', 'Ask how much something is and buy it with “kudasai”'],
  pron: {title: 'Sound changes in numbers', text: 'A few combinations change sound to be easier to say: **300 = sanbyaku**, **600 = roppyaku**, **800 = happyaku**, **3,000 = sanzen**, **8,000 = hassen**. Learn these five by heart.',
    say: [['sanbyaku', '三百', '300'], ['roppyaku', '六百', '600'], ['happyaku', '八百', '800', 'はっぴゃく'], ['sanzen', '三千', '3,000'], ['hassen', '八千', '8,000']]},
  gram: {ids: ['kudasai'], text: ['Numbers are built like Lego: *ni-jū* (2×10) = 20, *ni-jū-go* = 25, *yon-hyaku* = 400, *sen-go-hyaku* = 1,500.', 'Japanese counts in ten-thousands: *ichi-man* = 10,000, *ni-man* = 20,000, *jū-man* = 100,000.', 'Ask the price with *Ikura desu ka*. Buy with *X o kudasai* (please give me X). Pointing and saying *Kore o kudasai* works everywhere.']},
  ex: [
    ['Kore wa ikura desu ka.', 'これはいくらですか。', 'How much is this?', {alt: ['kore ikura desu ka', 'ikura desu ka']}],
    ['Sen-en desu.', '千円です。', 'It’s 1,000 yen.'],
    ['Sanbyaku-gojū-en desu.', '三百五十円です。', 'It’s 350 yen.'],
    ['Kore o kudasai.', 'これをください。', 'This one, please.', {alt: ['kore kudasai', 'kore o onegaishimasu']}],
    ['Sore o kudasai.', 'それをください。', 'That one, please.', {alt: ['sore kudasai', 'sore o onegaishimasu']}],
    ['Ni-man-en desu.', '二万円です。', 'It’s 20,000 yen.'],
    ['Happyaku-en desu ka.', '八百円ですか。', 'Is it 800 yen?'],
    ['Sen-roppyaku-en desu.', '千六百円です。', 'It’s 1,600 yen.']
  ],
  talk: ['kiosk'],
  write: [
    ['Write in romaji: 15, 42, 99', 'jū-go · yon-jū-ni · kyū-jū-kyū'],
    ['Write in romaji: 300, 600, 800', 'sanbyaku · roppyaku · happyaku'],
    ['Write in romaji: 1,000, 3,000, 8,000, 10,000', 'sen · sanzen · hassen · ichi-man'],
    ['Say the price: ¥1,980', 'sen-kyū-hyaku-hachi-jū-en'],
    ['How do you ask the price of something in your hand?', 'Kore wa ikura desu ka.'],
    ['Translate: That one (near you), please.', 'Sore o kudasai.']
  ],
  culture: 'Prices on shelves may be shown before tax (税抜, zeinuki) or with tax (税込, zeikomi). Cash is still common, but cards and phone payment are accepted in most shops in cities. There is no tipping.'
},
{
  n: 6, week: 1, title: 'At the café: counting and ordering',
  goals: ['Count things with hitotsu, futatsu, mittsu…', 'Order several items with “to” (and)', 'Say “me too” with “mo”, and “no thanks”'],
  pron: {title: 'Double consonants: a tiny pause', text: 'A double consonant (kk, tt, pp, ss) means a short silent beat, as if you stop for a moment before the sound. *mittsu* = mi-(pause)-tsu. It changes meanings: *kite* (come) vs *kitte* (stamp).',
    say: [['mittsu', '三つ', 'three (things)'], ['yottsu', '四つ', 'four (things)'], ['kite', '来て', 'come'], ['kitte', '切手', 'stamp']]},
  gram: {ids: ['kudasai'], text: ['For things you order or buy, count with *hitotsu, futatsu, mittsu, yottsu, itsutsu*. The number comes after the thing and its particle: *Kōhī o futatsu kudasai*.', '*to* joins nouns: *kōhī to kēki* (coffee and cake). *mo* means “too” and replaces *wa* or *o*: *Watashi mo* (Me too).', 'Saying no thanks: *Daijōbu desu* (I’m fine) or *Kekkō desu* (No thank you), often with a small wave of the hand.']},
  ex: [
    ['Kōhī o futatsu kudasai.', 'コーヒーを二つください。', 'Two coffees, please.', {alt: ['kōhī (o) futatsu [kudasai|onegaishimasu]']}],
    ['Kōhī to kēki o kudasai.', 'コーヒーとケーキをください。', 'A coffee and a cake, please.', {alt: ['kōhī to kēki (o) [kudasai|onegaishimasu]']}],
    ['Watashi mo kōhī o onegaishimasu.', '私もコーヒーをお願いします。', 'I’ll have a coffee too.', {alt: ['watashi mo kōhī (o) [kudasai|onegaishimasu]']}],
    ['O-mizu o kudasai.', 'お水をください。', 'Water, please.', {alt: ['(o)mizu (o) [kudasai|onegaishimasu]']}],
    ['Ocha o mittsu onegaishimasu.', 'お茶を三つお願いします。', 'Three teas, please.', {alt: ['ocha (o) mittsu [kudasai|onegaishimasu]']}],
    ['Bīru o hitotsu kudasai.', 'ビールを一つください。', 'One beer, please.', {alt: ['bīru (o) hitotsu [kudasai|onegaishimasu]']}],
    ['Ikutsu desu ka.', 'いくつですか。', 'How many?'],
    ['Daijōbu desu.', '大丈夫です。', 'I’m fine (no thanks).'],
    ['Kekkō desu.', '結構です。', 'No, thank you.']
  ],
  talk: ['cafe'],
  write: [
    ['Count from one to five things.', 'hitotsu · futatsu · mittsu · yottsu · itsutsu'],
    ['Translate: Two teas, please.', 'Ocha o futatsu kudasai.'],
    ['Translate: A coffee and a cake, please.', 'Kōhī to kēki o kudasai.'],
    ['Your friend orders a coffee. Say “Me too”.', 'Watashi mo (kōhī o onegaishimasu).'],
    ['A waiter offers more water. Refuse politely.', 'Daijōbu desu. / Kekkō desu.'],
    ['Write “kite” and “kitte” and their meanings. Say both aloud.', 'kite = come · kitte = stamp']
  ]
},
{
  n: 7, week: 1, title: 'Reactions, and when you don’t understand',
  goals: ['Keep a conversation going with reactions like hontō, naruhodo and ne', 'Ask people to repeat, slow down, or switch to English', 'Review everything from week 1'],
  pron: {title: 'n is a full beat', text: 'The syllable **n** (ん) takes a whole beat of its own: *Ni-ho-n*, *ko-n-ni-chi-wa*, *su-mi-ma-se-n*. Before p, b and m it sounds like m: *sanpo* ≈ “sampo”. When n comes before a vowel, romaji writes n’ to show the break: *kin’yōbi* = kin-yō-bi, not ki-nyō-bi.',
    say: [['Nihon', '日本', 'Ni-ho-n: three beats'], ['konnichiwa', 'こんにちは', 'five beats'], ['sanpo', '散歩', 'a walk'], ['kin’yōbi', '金曜日', 'Friday']]},
  gram: {ids: [], text: ['**ne** at the end of a sentence asks for agreement (“…isn’t it?”): *Sugoi desu ne*. **yo** gives new information (“…you know”): *Oishii desu yo*.', 'Japanese listeners give lots of small reactions while you talk (*ē, hai, sō desu ka, naruhodo*). Doing the same makes you sound natural and attentive.', 'When you get lost: *Sumimasen, wakarimasen* → *Mō ichido onegaishimasu* (once more, please) → *Yukkuri onegaishimasu* (slowly, please). For words: *Kore wa Nihongo de nan to iimasu ka* (How do you say this in Japanese?).']},
  ex: [
    ['Sumimasen, wakarimasen.', 'すみません、わかりません。', 'Sorry, I don’t understand.'],
    ['Mō ichido onegaishimasu.', 'もう一度お願いします。', 'Once more, please.'],
    ['Yukkuri onegaishimasu.', 'ゆっくりお願いします。', 'Slowly, please.'],
    ['Eigo o hanasemasu ka.', '英語を話せますか。', 'Can you speak English?', {alt: ['eigo [ga|wa] hanasemasu ka', 'eigo wa daijōbu desu ka']}],
    ['Nihongo ga sukoshi wakarimasu.', '日本語が少しわかります。', 'I understand a little Japanese.', {alt: ['nihongo [ga|wa] sukoshi wakarimasu']}],
    ['Kore wa Nihongo de nan to iimasu ka.', 'これは日本語で何と言いますか。', 'How do you say this in Japanese?'],
    ['Hontō desu ka.', '本当ですか。', 'Really?'],
    ['Sugoi desu ne!', 'すごいですね！', 'That’s amazing!'],
    ['Ēto… chotto wakarimasen.', 'えーと…ちょっとわかりません。', 'Um… I don’t quite understand.']
  ],
  talk: ['repair'],
  write: [
    ['Write three phrases for when you don’t understand.', 'Wakarimasen. · Mō ichido onegaishimasu. · Yukkuri onegaishimasu.'],
    ['Add “ne” to agree warmly: Sugoi desu.', 'Sugoi desu ne.'],
    ['Translate: I understand a little Japanese.', 'Nihongo ga sukoshi wakarimasu.'],
    ['Translate: How do you say this in Japanese?', 'Kore wa Nihongo de nan to iimasu ka.'],
    ['Week 1 review: write the numbers 1 to 10 from memory.', 'ichi ni san yon go roku nana hachi kyū jū'],
    ['Week 1 review: write a mini-conversation where you greet someone, give your name and ask where they are from.', 'Konnichiwa. Hajimemashite, [name] desu. O-kuni wa doko desu ka.']
  ],
  culture: 'If you try Japanese, many people will praise you warmly (“Nihongo jōzu desu ne!”) after just a few words. A modest reply is expected: *Iie, mada mada desu* (No, I still have a long way to go).'
},
{
  n: 8, week: 2, title: 'Where is it?',
  goals: ['Ask where places and things are', 'Say there is / isn’t with arimasu and imasu', 'Describe positions: on, under, in front of, next to'],
  pron: {title: 'tsu and fu', text: '**tsu** is the “ts” at the end of “cats”, plus a soft u: *futatsu*, *tsugi*. **fu** is gentler than English f: blow softly through nearly closed lips, without touching your teeth: *fukuro*, *futari*.',
    say: [['futatsu', '二つ', 'two (things)'], ['tsugi', '次', 'next'], ['fukuro', '袋', 'bag'], ['futari', '二人', 'two people']]},
  gram: {ids: ['aru'], text: ['*X wa doko desu ka* is the easiest way to ask where something is.', '**arimasu** is for things, **imasu** for people and animals. The place of existence takes *ni*.', 'Position words follow the place with *no*: *eki no mae* (in front of the station), *kaban no naka* (inside the bag).']},
  ex: [
    ['Sumimasen, toire wa doko desu ka.', 'すみません、トイレはどこですか。', 'Excuse me, where is the toilet?', {alt: ['toire wa doko desu ka']}],
    ['Asoko desu.', 'あそこです。', 'It’s over there.'],
    ['Kono chikaku ni konbini wa arimasu ka.', 'この近くにコンビニはありますか。', 'Is there a convenience store near here?', {alt: ['chikaku ni konbini wa arimasu ka', 'kono chikaku ni konbini ga arimasu ka']}],
    ['Eki no mae ni arimasu.', '駅の前にあります。', 'It’s in front of the station.', {alt: ['eki no mae desu']}],
    ['Kaban no naka ni saifu ga arimasu.', 'かばんの中に財布があります。', 'The wallet is in the bag.'],
    ['Tomodachi wa eki ni imasu.', '友達は駅にいます。', 'My friend is at the station.'],
    ['Konbini no tonari desu.', 'コンビニの隣です。', 'It’s next to the convenience store.'],
    ['Tanaka-san wa imasu ka.', '田中さんはいますか。', 'Is Mr Tanaka here?']
  ],
  talk: ['toilet'],
  write: [
    ['Translate: Where is the station?', 'Eki wa doko desu ka.'],
    ['arimasu or imasu? (a) a cat (b) a toilet (c) my friend', '(a) imasu (b) arimasu (c) imasu'],
    ['Translate: It’s next to the station.', 'Eki no tonari desu. (Eki no tonari ni arimasu.)'],
    ['Translate: Is there a convenience store near here?', 'Kono chikaku ni konbini wa arimasu ka.'],
    ['Draw a box and write ue, shita, naka, mae, ushiro and tonari around it.', 'ue = on/above · shita = under · naka = inside · mae = front · ushiro = behind · tonari = next to'],
    ['Translate: There’s a wallet on the table.', 'Tēburu no ue ni saifu ga arimasu.']
  ]
},
{
  n: 9, week: 2, title: 'Your first verbs',
  goals: ['Use eight key verbs in their polite -masu forms', 'Say what you do, will do, did and didn’t do', 'Use “o” for objects and “ni” for destinations'],
  pron: {title: 'Whispered i and u', text: 'In *-mashita* the i is whispered: it sounds like “mash’ta”. *-masu* sounds like “mas”. This is normal Japanese, not lazy speech; copying it makes you sound far more natural.',
    say: [['tabemashita', '食べました', 'ate (tabe-mash’ta)'], ['ikimasu', '行きます', 'go (iki-mas)'], ['shimasu', 'します', 'do'], ['kimashita', '来ました', 'came']]},
  gram: {ids: ['masu'], text: ['Polite verbs end in **-masu** (do / will do), **-masen** (don’t / won’t), **-mashita** (did) and **-masen deshita** (didn’t).', 'The verb goes last. The thing you act on takes *o*: *Sushi o tabemasu*. A destination takes *ni* (or *e*): *Kyōto ni ikimasu*.', 'Time words like *kyō* (today), *ashita* (tomorrow), *kinō* (yesterday) and *ima* (now) usually come first and need no particle.']},
  ex: [
    ['Kyō wa nani o shimasu ka.', '今日は何をしますか。', 'What are you doing today?', {alt: ['kyō nani o shimasu ka']}],
    ['Ashita Kyōto ni ikimasu.', '明日京都に行きます。', 'I’ll go to Kyoto tomorrow.', {alt: ['ashita (wa) kyōto [ni|e] ikimasu', 'kyōto [ni|e] ashita ikimasu']}],
    ['Kinō sushi o tabemashita.', '昨日寿司を食べました。', 'I ate sushi yesterday.', {alt: ['kinō (wa) sushi (o) tabemashita']}],
    ['Kōhī o nomimasu ka.', 'コーヒーを飲みますか。', 'Do you drink coffee?', {alt: ['kōhī (wa) nomimasu ka']}],
    ['Bīru wa nomimasen.', 'ビールは飲みません。', 'I don’t drink beer.', {alt: ['bīru o nomimasen']}],
    ['Ashita Tōkyō ni kaerimasu.', '明日東京に帰ります。', 'I’m going back to Tokyo tomorrow.', {alt: ['ashita (wa) tōkyō [ni|e] kaerimasu']}],
    ['Tomodachi ga Nihon ni kimasu.', '友達が日本に来ます。', 'A friend is coming to Japan.'],
    ['Kinō wa nani mo shimasen deshita.', '昨日は何もしませんでした。', 'I didn’t do anything yesterday.', {n: '*nani mo* + negative = nothing.'}],
    ['Rāmen o tabemashita.', 'ラーメンを食べました。', 'I ate ramen.']
  ],
  talk: ['today'],
  write: [
    ['Write the -masu, -masen and -mashita forms of taberu, nomu and iku.', 'tabemasu tabemasen tabemashita · nomimasu nomimasen nomimashita · ikimasu ikimasen ikimashita'],
    ['Translate: I’ll go to Osaka tomorrow.', 'Ashita Ōsaka ni ikimasu.'],
    ['Translate: I ate ramen yesterday.', 'Kinō rāmen o tabemashita.'],
    ['Translate: I don’t drink coffee.', 'Kōhī wa nomimasen. (Kōhī o nomimasen.)'],
    ['Write three things you will do tomorrow.', 'e.g. Ashita kōhī o nomimasu. Sushi o tabemasu. Tōkyō ni ikimasu.'],
    ['Which verb looks like a ru-verb but is an u-verb: taberu, miru, kaeru?', 'kaeru (kaerimasu)']
  ]
},
{
  n: 10, week: 2, title: 'Telling the time',
  goals: ['Ask and tell the time', 'Talk about your daily routine', 'Use “ni” with clock times and “kara … made” (from … until)'],
  pron: {title: 'Blended sounds: kyō, jū, ryo', text: 'Sounds like **kyo, ju, ryo, sho** are a single beat, not two: *kyō* is “kyoh”, not “ki-yo”. *jū* (ten) is one beat plus a long u. Compare *kyū* (nine) and *jū* (ten).',
    say: [['kyō', '今日', 'today'], ['jū', '十', 'ten'], ['kyū', '九', 'nine'], ['ryokō', '旅行', 'trip']]},
  gram: {ids: ['particles'], text: ['Clock time = number + *ji* (o’clock) + number + *fun / pun* (minutes). *han* = half past: *shichi-ji han* (7:30). *gozen* = a.m., *gogo* = p.m., placed before the time.', 'Watch the special readings: *yo-ji* (4:00), *shichi-ji* (7:00), *ku-ji* (9:00), and *ippun, sanpun, juppun*.', 'Clock times take *ni*: *roku-ji ni okimasu*. Words like *mainichi, kyō, ashita* take no particle. *kara* = from, *made* = until.']},
  ex: [
    ['Ima nan-ji desu ka.', '今何時ですか。', 'What time is it now?', {alt: ['nan-ji desu ka']}],
    ['San-ji han desu.', '三時半です。', 'It’s half past three.'],
    ['Mainichi shichi-ji ni okimasu.', '毎日七時に起きます。', 'I get up at seven every day.'],
    ['Nan-ji ni nemasu ka.', '何時に寝ますか。', 'What time do you go to bed?'],
    ['Ku-ji kara go-ji made desu.', '九時から五時までです。', 'It’s from nine to five.'],
    ['Gogo ni-ji ni ikimasu.', '午後二時に行きます。', 'I’ll go at 2 pm.'],
    ['Jū-ji jū-go-fun desu.', '十時十五分です。', 'It’s 10:15.'],
    ['Itsu kimasu ka.', 'いつ来ますか。', 'When are you coming?'],
    ['Mise wa nan-ji made desu ka.', '店は何時までですか。', 'Until what time is the shop open?']
  ],
  talk: ['hours'],
  write: [
    ['Write these times: 4:00, 7:30, 9:15, 1:10 pm', 'yo-ji · shichi-ji han · ku-ji jū-go-fun · gogo ichi-ji juppun'],
    ['Translate: I get up at six every day.', 'Mainichi roku-ji ni okimasu.'],
    ['Translate: What time do you go to bed?', 'Nan-ji ni nemasu ka.'],
    ['Which of these need “ni”: san-ji, ashita, gogo roku-ji, mainichi?', 'san-ji ni, gogo roku-ji ni. (ashita and mainichi take no particle.)'],
    ['Write your day: four sentences with a time and a verb.', 'e.g. Shichi-ji ni okimasu. Hachi-ji ni kōhī o nomimasu. …'],
    ['Translate: The shop is open from 10 to 8.', 'Mise wa jū-ji kara hachi-ji made desu.']
  ]
},
{
  n: 11, week: 2, title: 'Days and plans',
  goals: ['Name the days of the week', 'Talk about plans for this week and next', 'Use “de” for where you do things and “to” for “with”'],
  pron: {title: 'Pitch, not stress', text: 'Japanese uses **pitch** (high and low notes), not the heavy stress of English. Some words differ only in pitch: *hashi* can be chopsticks (high-low) or bridge (low-high); *ame* can be rain (high-low) or candy (low-high). Don’t worry: context almost always makes it clear. Just keep syllables even and don’t punch any of them.',
    say: [['hashi', '箸', 'chopsticks'], ['hashi', '橋', 'bridge'], ['ame', '雨', 'rain'], ['ame', '飴', 'candy']]},
  gram: {ids: ['particles'], text: ['Days end in *-yōbi*: getsu (moon), ka (fire), sui (water), moku (wood), kin (gold), do (earth), nichi (sun). Days take *ni*: *doyōbi ni*.', '**ni vs de**: *ni* = where you go or where something is; *de* = where an action happens. *Tōkyō ni ikimasu* / *Tōkyō de hatarakimasu*.', '*to* after a person = with: *tomodachi to* (with a friend).']},
  ex: [
    ['Kyō wa nan-yōbi desu ka.', '今日は何曜日ですか。', 'What day is it today?'],
    ['Kin’yōbi desu.', '金曜日です。', 'It’s Friday.'],
    ['Shūmatsu wa nani o shimasu ka.', '週末は何をしますか。', 'What are you doing at the weekend?'],
    ['Doyōbi ni tomodachi to Kyōto ni ikimasu.', '土曜日に友達と京都に行きます。', 'On Saturday I’m going to Kyoto with a friend.', {alt: ['doyōbi (ni) tomodachi to kyōto [ni|e] ikimasu', 'tomodachi to doyōbi (ni) kyōto [ni|e] ikimasu']}],
    ['Raishū wa yasumi desu.', '来週は休みです。', 'Next week I’m off.'],
    ['Tōkyō de hatarakimasu.', '東京で働きます。', 'I work in Tokyo.'],
    ['Mainichi Nihongo o benkyō shimasu.', '毎日日本語を勉強します。', 'I study Japanese every day.', {alt: ['mainichi nihongo (o) benkyō shimasu']}],
    ['Getsuyōbi kara kin’yōbi made hatarakimasu.', '月曜日から金曜日まで働きます。', 'I work Monday to Friday.']
  ],
  talk: ['weekend'],
  write: [
    ['Write the days from Monday to Sunday.', 'getsuyōbi · kayōbi · suiyōbi · mokuyōbi · kin’yōbi · doyōbi · nichiyōbi'],
    ['ni or de? Tōkyō __ ikimasu / Tōkyō __ hatarakimasu / san-ji __ okimasu', 'ni · de · ni'],
    ['Translate: I study Japanese on Sundays.', 'Nichiyōbi ni Nihongo o benkyō shimasu.'],
    ['Translate: Next week I’ll go to Osaka with a friend.', 'Raishū tomodachi to Ōsaka ni ikimasu.'],
    ['Write your plans for this weekend in 2–3 sentences.', 'e.g. Doyōbi ni tomodachi to Shibuya ni ikimasu. Nichiyōbi wa yasumi desu.'],
    ['Translate: What are you doing at the weekend?', 'Shūmatsu wa nani o shimasu ka.']
  ]
},
{
  n: 12, week: 2, title: 'Asking for directions',
  goals: ['Stop someone politely and ask the way', 'Understand right, left, straight on and landmarks', 'Ask “Is it far?” and understand “about … minutes on foot”'],
  pron: {title: 'Hold the double consonants', text: 'Directions are full of double consonants: *massugu* (straight on: ma-s-su-gu), *itte* (go), *magatte* (turn). Pause on the doubled sound; without it, *itte* (go) turns into *ite* (be).',
    say: [['massugu', 'まっすぐ', 'straight ahead'], ['itte kudasai', '行ってください', 'please go'], ['magatte kudasai', '曲がってください', 'please turn'], ['watatte', '渡って', 'cross (and)']]},
  gram: {ids: ['aru'], text: ['To ask: *[place] wa doko desu ka*, or more softly *[place] ni ikitai n desu ga…* (I’d like to get to … but…). The trailing *ga…* invites help.', 'You will hear fixed requests like *massugu itte kudasai* (go straight) and *migi ni magatte kudasai* (turn right). They use the te-form, which lesson 20 explains; for now, learn them as phrases.', 'Distances: *aruite go-fun* (five minutes on foot), *gurai* = about. *Tsugi no kado* = the next corner; *futatsu-me no kado* = the second corner.']},
  ex: [
    ['Sumimasen, eki wa doko desu ka.', 'すみません、駅はどこですか。', 'Excuse me, where is the station?', {alt: ['eki wa doko desu ka']}],
    ['Eki ni ikitai n desu ga…', '駅に行きたいんですが…', 'I’d like to get to the station…', {alt: ['eki ni ikitai n desu kedo', 'eki ni ikitai desu']}],
    ['Massugu itte kudasai.', 'まっすぐ行ってください。', 'Go straight ahead.'],
    ['Tsugi no kado o migi ni magatte kudasai.', '次の角を右に曲がってください。', 'Turn right at the next corner.'],
    ['Shingō o watatte, hidari desu.', '信号を渡って、左です。', 'Cross at the lights and it’s on the left.'],
    ['Koko kara tōi desu ka.', 'ここから遠いですか。', 'Is it far from here?', {alt: ['tōi desu ka']}],
    ['Aruite go-fun gurai desu.', '歩いて五分ぐらいです。', 'About five minutes on foot.'],
    ['Kono chizu no doko desu ka.', 'この地図のどこですか。', 'Where is it on this map?']
  ],
  talk: ['directions'],
  write: [
    ['Translate: Excuse me, where is the station?', 'Sumimasen, eki wa doko desu ka.'],
    ['Translate: Is it far?', 'Tōi desu ka.'],
    ['Draw a small map and label migi, hidari, massugu, kado and shingō.', 'migi = right · hidari = left · massugu = straight · kado = corner · shingō = traffic light'],
    ['What does “Futatsu-me no kado o hidari ni magatte kudasai” mean?', 'Turn left at the second corner.'],
    ['Translate: About ten minutes on foot.', 'Aruite juppun gurai desu.'],
    ['Write a polite way to start asking a stranger for the way to Asakusa.', 'Sumimasen, Asakusa ni ikitai n desu ga…']
  ],
  culture: 'Street addresses in Japan rarely follow street names, so even locals use maps and landmarks. People are very willing to help; some will walk you all the way there. Police boxes (kōban) give directions too.'
},
{
  n: 13, week: 2, title: 'Trains, taxis and airports',
  goals: ['Buy tickets and find the right platform', 'Take a taxi and give your destination', 'Use “de” for transport, and “ni” / “o” with getting on and off'],
  pron: {title: 'Borrowed words', text: 'Words borrowed from English get Japanese vowels after their consonants and Japanese rhythm: *takushī* (ta-ku-shī), *basu* (ba-su), *chekkuin*. Say them the Japanese way and people understand much more easily.',
    say: [['takushī', 'タクシー', 'taxi'], ['basu', 'バス', 'bus'], ['kōhī', 'コーヒー', 'coffee'], ['hoteru', 'ホテル', 'hotel']]},
  gram: {ids: ['particles'], text: ['Means of transport take *de*: *densha de* (by train), *takushī de* (by taxi). On foot is *aruite*.', 'Get on = *[vehicle] ni norimasu*. Get off = *[vehicle / station] o orimasu*. Change trains = *norikaemasu*.', 'In a taxi just say the destination + *made onegaishimasu*. At the end: *Koko de daijōbu desu* (Here is fine).']},
  ex: [
    ['Shinjuku made ikura desu ka.', '新宿までいくらですか。', 'How much is it to Shinjuku?'],
    ['Kono densha wa Kyōto ni ikimasu ka.', 'この電車は京都に行きますか。', 'Does this train go to Kyoto?', {alt: ['kono densha wa kyōto [ni|e|made] ikimasu ka']}],
    ['Nan-bansen desu ka.', '何番線ですか。', 'Which platform is it?'],
    ['Shinkansen de Ōsaka ni ikimasu.', '新幹線で大阪に行きます。', 'I’ll go to Osaka by bullet train.', {alt: ['shinkansen de ōsaka [ni|e] ikimasu', 'ōsaka [ni|e] shinkansen de ikimasu']}],
    ['Doko de norikaemasu ka.', 'どこで乗り換えますか。', 'Where do I change trains?'],
    ['Tsugi no eki de orimasu.', '次の駅で降ります。', 'I get off at the next station.'],
    ['Kūkō made onegaishimasu.', '空港までお願いします。', 'To the airport, please.'],
    ['Koko de daijōbu desu.', 'ここで大丈夫です。', 'Here is fine. (to a taxi driver)'],
    ['Basu de ikimasu.', 'バスで行きます。', 'I’ll go by bus.']
  ],
  talk: ['train', 'taxi'],
  write: [
    ['Translate: To the station, please. (in a taxi)', 'Eki made onegaishimasu.'],
    ['Translate: Does this train go to Tokyo?', 'Kono densha wa Tōkyō ni ikimasu ka.'],
    ['Translate: I’ll go by bus.', 'Basu de ikimasu.'],
    ['Translate: Where is the exit?', 'Deguchi wa doko desu ka.'],
    ['Ask which platform.', 'Nan-bansen desu ka.'],
    ['Write: get on the train / get off the train.', 'densha ni norimasu · densha o orimasu']
  ],
  culture: 'Most travellers use a rechargeable IC card (Suica, PASMO, ICOCA) for trains and buses, and it works in many shops. Talking on the phone in trains is frowned upon; quiet conversation is fine.'
},
{
  n: 14, week: 2, title: 'Checking in to a hotel',
  goals: ['Check in and check out of a hotel', 'Ask about Wi-Fi, breakfast and luggage', 'Review week 2: places, verbs, time and transport'],
  pron: {title: 'Week 2 sound review', text: 'Say each word slowly, then at normal speed. Watch the double consonants (chekku), the long vowels (chōshoku) and the whispered u (desu).',
    say: [['chekkuin', 'チェックイン', 'check-in'], ['chōshoku', '朝食', 'breakfast'], ['nimotsu', '荷物', 'luggage'], ['pasuwādo', 'パスワード', 'password']]},
  gram: {ids: ['aru', 'masu'], text: ['Hotel staff use very polite Japanese (keigo), such as *o-machi kudasai* (please wait) and *kochira e dōzo* (this way, please). You do not need to speak keigo back; clear polite Japanese is perfect.', 'Useful frames: *X o onegaishimasu* (X, please), *X wa nan-ji kara desu ka* (from what time is X?), *X wa arimasu ka* (is there X?).', 'Two you will meet properly later: *Yoyaku shite imasu* (I have a reservation; lesson 22) and *Nimotsu o azukete mo ii desu ka* (May I leave my bags?; lesson 23). Learn them as phrases now.']},
  ex: [
    ['Chekkuin o onegaishimasu.', 'チェックインをお願いします。', 'I’d like to check in.', {alt: ['chekkuin onegaishimasu']}],
    ['Yoyaku shite imasu. Sumisu desu.', '予約しています。スミスです。', 'I have a reservation. The name is Smith.'],
    ['Ni-haku desu.', '二泊です。', 'Two nights.'],
    ['Chōshoku wa nan-ji kara desu ka.', '朝食は何時からですか。', 'What time is breakfast from?'],
    ['Wi-Fi no pasuwādo wa nan desu ka.', 'Wi-Fiのパスワードは何ですか。', 'What’s the Wi-Fi password?', {alt: ['waifai no pasuwādo wa nan desu ka']}],
    ['Nimotsu o azukete mo ii desu ka.', '荷物を預けてもいいですか。', 'May I leave my luggage?'],
    ['Chekkuauto wa nan-ji desu ka.', 'チェックアウトは何時ですか。', 'What time is check-out?'],
    ['Heya ni jūdenki wa arimasu ka.', '部屋に充電器はありますか。', 'Is there a charger in the room?', {alt: ['heya ni juudenki wa arimasu ka']}]
  ],
  talk: ['hotel'],
  write: [
    ['Translate: I have a reservation.', 'Yoyaku shite imasu.'],
    ['Translate: What time is check-out?', 'Chekkuauto wa nan-ji desu ka.'],
    ['Translate: Is there Wi-Fi in the room?', 'Heya ni Wi-Fi wa arimasu ka.'],
    ['Ask if you can leave your luggage.', 'Nimotsu o azukete mo ii desu ka.'],
    ['Week 2 review: write three sentences about tomorrow, each with a time, a place and a verb.', 'e.g. Ashita ku-ji ni eki de tomodachi ni aimasu.'],
    ['Week 2 review: you are lost. Write how you ask for the station and whether it is far.', 'Sumimasen, eki wa doko desu ka. Tōi desu ka.']
  ],
  culture: 'Many hotels and all traditional inns (ryokan) provide slippers and a robe (yukata). In a ryokan, take your shoes off at the entrance and never step on the tatami mats in slippers.'
},
{
  n: 15, week: 3, title: 'At the restaurant',
  goals: ['Handle arriving, ordering and paying', 'Understand what staff will say to you', 'Order with “X ni shimasu” and ask for recommendations'],
  pron: {title: 'Polite o- and go-', text: 'Many everyday words get a polite **o-** or **go-** in front: *o-mizu* (water), *o-kaikei* (the bill), *go-yoyaku* (your reservation), *go-chūmon* (your order). Staff use them all the time; you can use the common ones too.',
    say: [['o-mizu', 'お水', 'water (polite)'], ['o-kaikei', 'お会計', 'the bill'], ['go-chūmon', 'ご注文', 'your order'], ['o-hashi', 'お箸', 'chopsticks']]},
  gram: {ids: ['kudasai'], text: ['Staff: *Nan-mei sama desu ka* (How many people?) → you: *Futari desu*. People counter: *hitori, futari, san-nin, yo-nin*.', 'Ordering: *X o kudasai*, *X o onegaishimasu*, or *X ni shimasu* (I’ll go with X), which sounds natural after looking at the menu.', 'Paying: *O-kaikei onegaishimasu*. In most restaurants you pay at the register by the door, not at the table.']},
  ex: [
    ['Irasshaimase! Nan-mei sama desu ka.', 'いらっしゃいませ！何名様ですか。', 'Welcome! How many people?'],
    ['Futari desu.', '二人です。', 'Two people.'],
    ['Menyū o onegaishimasu.', 'メニューをお願いします。', 'The menu, please.', {alt: ['menyū (o) [kudasai|onegaishimasu]']}],
    ['Osusume wa nan desu ka.', 'おすすめは何ですか。', 'What do you recommend?'],
    ['Jā, kore ni shimasu.', 'じゃあ、これにします。', 'Then I’ll have this.', {alt: ['kore ni shimasu', 'jaa kore ni shimasu']}],
    ['O-nomimono wa ikaga desu ka.', 'お飲み物はいかがですか。', 'Would you like something to drink?'],
    ['O-kaikei onegaishimasu.', 'お会計お願いします。', 'The bill, please.', {alt: ['okaikei (o) onegaishimasu']}],
    ['Gochisōsama deshita. Oishikatta desu.', 'ごちそうさまでした。おいしかったです。', 'Thank you for the meal. It was delicious.']
  ],
  talk: ['restaurant'],
  write: [
    ['What will staff ask when you walk in? Answer for three people.', 'Nan-mei sama desu ka. — San-nin desu.'],
    ['Translate: What do you recommend?', 'Osusume wa nan desu ka.'],
    ['Translate: I’ll have this.', 'Kore ni shimasu.'],
    ['Translate: The bill, please.', 'O-kaikei onegaishimasu.'],
    ['Write what you say before and after eating.', 'Itadakimasu. · Gochisōsama deshita.'],
    ['Translate: Do you have an English menu?', 'Eigo no menyū wa arimasu ka.']
  ],
  culture: 'Call staff with a clear “Sumimasen!” (many tables also have a call button). Slurping noodles is fine. Don’t tip; saying “gochisōsama deshita” on the way out is the thank-you.'
},
{
  n: 16, week: 3, title: 'Food and what you like',
  goals: ['Name common foods and drinks', 'Say what you like, love and don’t like', 'Soften a dislike with “amari … ja nai”'],
  pron: {title: 'Long ii and whispered u', text: 'Keep the double **ii** long in *oishii* (o-i-shi-i). In *suki* and *daisuki* the u is whispered: “ski”, “dai-ski”.',
    say: [['oishii', 'おいしい', 'delicious'], ['suki', '好き', 'like'], ['daisuki', '大好き', 'love'], ['kirai', '嫌い', 'dislike']]},
  gram: {ids: ['suki'], text: ['Liking is said with *ga*: **X ga suki desu** (I like X). *daisuki* = love, *kirai* = dislike.', '*kirai* is strong. To be gentle: *amari suki ja nai desu* (I don’t really like it). *amari* always goes with a negative.', 'Asking: *Nani ga suki desu ka*. Foods you can’t eat: *X wa tabemasen* (I don’t eat X) or *X nashi de onegaishimasu* (without X, please).']},
  ex: [
    ['Sushi ga daisuki desu.', '寿司が大好きです。', 'I love sushi.'],
    ['Sakana wa amari suki ja nai desu.', '魚はあまり好きじゃないです。', 'I don’t really like fish.', {alt: ['sakana [wa|ga] amari suki ja arimasen', 'sakana [wa|ga] amari suki ja nai desu']}],
    ['Nani ga suki desu ka.', '何が好きですか。', 'What do you like?'],
    ['Niku to yasai o tabemasu.', '肉と野菜を食べます。', 'I eat meat and vegetables.'],
    ['O-sake wa nomimasu ka.', 'お酒は飲みますか。', 'Do you drink alcohol?', {alt: ['osake (o) nomimasu ka']}],
    ['Niku wa tabemasen.', '肉は食べません。', 'I don’t eat meat.', {alt: ['niku o tabemasen']}],
    ['Karaage ya onigiri ga suki desu.', '唐揚げやおにぎりが好きです。', 'I like things like fried chicken and rice balls.'],
    ['Wasabi nashi de onegaishimasu.', 'わさびなしでお願いします。', 'Without wasabi, please.']
  ],
  talk: ['foodtalk'],
  write: [
    ['Write three foods you like and one you don’t, in full sentences.', 'e.g. Rāmen ga suki desu. … Sakana wa amari suki ja nai desu.'],
    ['Translate: I love ramen.', 'Rāmen ga daisuki desu.'],
    ['Make it gentler: Sakana ga kirai desu.', 'Sakana wa amari suki ja nai desu.'],
    ['Translate: What do you like?', 'Nani ga suki desu ka.'],
    ['Translate: Without meat, please.', 'Niku nashi de onegaishimasu.'],
    ['Translate: Do you drink beer?', 'Bīru wa nomimasu ka.']
  ]
},
{
  n: 17, week: 3, title: 'Describing things: i-adjectives',
  goals: ['Use twenty common adjectives', 'Say is, isn’t, was and wasn’t with i-adjectives', 'Put adjectives in front of nouns'],
  pron: {title: 'One-word reactions', text: 'Japanese speakers react with a single adjective all the time: *Oishii!* (tasty!), *Samui!* (cold!), *Takai!* (pricey!), *Sugoi!* Say them with feeling and a falling tone.',
    say: [['Oishii!', 'おいしい！', 'Tasty!'], ['Samui!', '寒い！', 'Cold!'], ['Takai!', '高い！', 'Expensive!'], ['Kawaii!', 'かわいい！', 'Cute!']]},
  gram: {ids: ['adj'], text: ['i-adjectives change their own ending: *takai* → *takakunai* (not expensive) → *takakatta* (was expensive) → *takakunakatta* (wasn’t). Add *desu* to keep it polite.', '*ii* (good) is irregular: *yokunai, yokatta*.', 'In front of a noun, nothing changes: *takai hoteru*, *atarashii kaban*. Ask what kind with *donna*: *Donna hito desu ka* (What kind of person?).']},
  ex: [
    ['Kono rāmen wa totemo oishii desu.', 'このラーメンはとてもおいしいです。', 'This ramen is very tasty.'],
    ['Kyō wa atsui desu ne.', '今日は暑いですね。', 'It’s hot today, isn’t it?'],
    ['Kore wa chotto takai desu.', 'これはちょっと高いです。', 'This is a little expensive.'],
    ['Samukunai desu.', '寒くないです。', 'It isn’t cold.', {alt: ['samuku nai desu', 'samuku arimasen']}],
    ['Kinō no rāmen wa oishikatta desu.', '昨日のラーメンはおいしかったです。', 'Yesterday’s ramen was delicious.'],
    ['Nihongo wa muzukashii desu ka.', '日本語は難しいですか。', 'Is Japanese difficult?'],
    ['Atarashii kaban o kaimashita.', '新しいかばんを買いました。', 'I bought a new bag.'],
    ['Ii desu ne!', 'いいですね！', 'That’s nice! / Sounds good!'],
    ['Donna hito desu ka. — Yasashii hito desu.', 'どんな人ですか。—優しい人です。', 'What kind of person are they? — A kind person.']
  ],
  talk: ['tasting'],
  write: [
    ['Write the four forms of “takai”: is, isn’t, was, wasn’t.', 'takai desu · takakunai desu · takakatta desu · takakunakatta desu'],
    ['Translate: It’s not expensive.', 'Takakunai desu.'],
    ['Translate: It was very delicious.', 'Totemo oishikatta desu.'],
    ['Write the opposites of ōkii, takai (price), atsui, atarashii, ii.', 'chiisai · yasui · samui · furui · warui'],
    ['Write the forms of “ii”: isn’t good, was good.', 'yokunai desu · yokatta desu'],
    ['Describe your home town in three sentences.', 'e.g. Chiisai machi desu. Fuyu wa samui desu. Tabemono wa oishii desu.']
  ]
},
{
  n: 18, week: 3, title: 'Feelings and na-adjectives',
  goals: ['Use na-adjectives like kirei, shizuka and benri', 'Say how you feel', 'Ask and answer “How was it?”'],
  pron: {title: 'kirei vs kirai', text: 'Careful: **kirei** (pretty, clean; the ei is a long e) and **kirai** (dislike; ai as in “eye”) are easy to mix up, with very different results!',
    say: [['kirei', 'きれい', 'pretty; clean'], ['kirai', '嫌い', 'dislike'], ['tanoshii', '楽しい', 'fun'], ['shizuka', '静か', 'quiet']]},
  gram: {ids: ['adj'], text: ['na-adjectives work like nouns: *shizuka desu*, *shizuka ja nai desu*, *shizuka deshita*. In front of a noun they add *na*: *shizuka na heya*.', 'Some feeling words are i-adjectives: *tanoshii* (fun), *ureshii* (glad), *isogashii* (busy), *sabishii* (lonely). Past: *tanoshikatta desu*.', '“How was it?” = *Dō deshita ka*. “I’m tired” uses the past tense: *tsukaremashita*.']},
  ex: [
    ['Kyōto wa kirei deshita.', '京都はきれいでした。', 'Kyoto was beautiful.'],
    ['Kono heya wa shizuka desu ne.', 'この部屋は静かですね。', 'This room is quiet, isn’t it?'],
    ['Konbini wa totemo benri desu.', 'コンビニはとても便利です。', 'Convenience stores are very handy.'],
    ['Shūmatsu wa hima desu ka.', '週末は暇ですか。', 'Are you free this weekend?'],
    ['Kyō wa isogashii desu.', '今日は忙しいです。', 'I’m busy today.'],
    ['Ryokō wa dō deshita ka. — Tanoshikatta desu!', '旅行はどうでしたか。—楽しかったです！', 'How was your trip? — It was fun!'],
    ['Chotto tsukaremashita.', 'ちょっと疲れました。', 'I’m a little tired.'],
    ['Shizuka na tokoro ga suki desu.', '静かなところが好きです。', 'I like quiet places.'],
    ['Yūmei na mise desu.', '有名な店です。', 'It’s a famous shop.']
  ],
  talk: ['howwasit'],
  write: [
    ['Sort into i- and na-adjectives: kirei, takai, shizuka, tanoshii, benri, isogashii.', 'i: takai, tanoshii, isogashii · na: kirei, shizuka, benri'],
    ['Translate: The hotel was quiet.', 'Hoteru wa shizuka deshita.'],
    ['Translate: a famous shop', 'yūmei na mise'],
    ['Someone asks “Dō deshita ka?” Answer: It was fun.', 'Tanoshikatta desu.'],
    ['Translate: It isn’t convenient.', 'Benri ja nai desu.'],
    ['Write two sentences about how you feel today.', 'e.g. Kyō wa genki desu. Demo, chotto tsukaremashita.']
  ]
},
{
  n: 19, week: 3, title: 'What you want',
  goals: ['Say what you want with “hoshii”', 'Say what you want to do with “-tai”', 'Ask politely for help with “-tai n desu ga…”'],
  pron: {title: 'ai and ei', text: '**ai** sounds like “eye”, two vowels gliding: *tai*, *hai*, *kaimono*. Don’t let *-tai desu* become “-tie dez”: keep the a open.',
    say: [['tabetai', '食べたい', 'want to eat'], ['ikitai', '行きたい', 'want to go'], ['kaimono', '買い物', 'shopping'], ['hoshii', 'ほしい', 'want']]},
  gram: {ids: ['tai'], text: ['A thing: **X ga hoshii desu**. An action: drop *-masu*, add **-tai desu**: *ikimasu* → *ikitai desu*.', 'Both conjugate like i-adjectives: *ikitakunai desu* (don’t want to go), *ikitakatta desu* (wanted to go).', 'To ask a stranger for help, state your wish and trail off: *Shibuya ni ikitai n desu ga…* People will understand you need help.']},
  ex: [
    ['Omiyage ga hoshii desu.', 'お土産がほしいです。', 'I want some souvenirs.'],
    ['Fuji-san o mitai desu.', '富士山を見たいです。', 'I want to see Mount Fuji.', {alt: ['fuji-san [o|ga] mitai desu']}],
    ['Nani ga tabetai desu ka.', '何が食べたいですか。', 'What do you want to eat?', {alt: ['nani o tabetai desu ka']}],
    ['Rāmen ga tabetai desu.', 'ラーメンが食べたいです。', 'I want to eat ramen.', {alt: ['rāmen o tabetai desu']}],
    ['Kyō wa yasumitai desu.', '今日は休みたいです。', 'I want to rest today.'],
    ['Shashin o toritai n desu ga…', '写真を撮りたいんですが…', 'I’d like to take a photo… (could you help?)', {alt: ['shashin o toritai desu']}],
    ['Issho ni ikitai desu.', '一緒に行きたいです。', 'I want to go together.'],
    ['Tomodachi ni aitai desu.', '友達に会いたいです。', 'I want to see my friends.'],
    ['Sakana wa tabetakunai desu.', '魚は食べたくないです。', 'I don’t want to eat fish.']
  ],
  talk: ['wishes'],
  write: [
    ['Make -tai forms: tabemasu, ikimasu, mimasu, kaimasu.', 'tabetai · ikitai · mitai · kaitai'],
    ['Translate: I want to go to Kyoto.', 'Kyōto ni ikitai desu.'],
    ['Translate: I don’t want to eat fish.', 'Sakana wa tabetakunai desu.'],
    ['Translate: I want a new bag.', 'Atarashii kaban ga hoshii desu.'],
    ['Write three things you want to do in Japan.', 'e.g. Fuji-san o mitai desu. Onsen ni ikitai desu. Rāmen ga tabetai desu.'],
    ['Write a polite way to ask a stranger for help taking a photo.', 'Sumimasen, shashin o toritai n desu ga…']
  ]
},
{
  n: 20, week: 3, title: 'The te-form: please do…',
  goals: ['Make the te-form of any verb', 'Ask people to do things with “-te kudasai”', 'Ask people not to do things with “-naide kudasai”'],
  pron: {title: 'The te-form sounds', text: 'Listen for the little changes: *matte* (tt), *nonde* (nd), *kaite* (it), *hanashite* (shit). Say each verb in the list, then its te-form.',
    say: [['matsu → matte', '待つ → 待って', 'wait'], ['nomu → nonde', '飲む → 飲んで', 'drink'], ['kaku → kaite', '書く → 書いて', 'write'], ['hanasu → hanashite', '話す → 話して', 'speak']]},
  gram: {ids: ['te'], text: ['ru-verbs: drop -ru, add -te (*taberu → tabete*). u-verbs change by their last sound: -u/-tsu/-ru → -tte, -mu/-bu/-nu → -nde, -ku → -ite, -gu → -ide, -su → -shite. Irregular: *shite, kite, itte*.', '**te-form + kudasai** = please do: *matte kudasai*.', '**plain negative + -de kudasai** = please don’t: *irenaide kudasai* (please don’t put it in).']},
  ex: [
    ['Chotto matte kudasai.', 'ちょっと待ってください。', 'Please wait a moment.'],
    ['Mō sukoshi yukkuri hanashite kudasai.', 'もう少しゆっくり話してください。', 'Please speak a little more slowly.', {alt: ['yukkuri hanashite kudasai']}],
    ['Koko ni kaite kudasai.', 'ここに書いてください。', 'Please write it here.'],
    ['Shashin o totte kudasai.', '写真を撮ってください。', 'Please take a photo (of us).'],
    ['Michi o oshiete kudasai.', '道を教えてください。', 'Please tell me the way.'],
    ['Sumimasen, tetsudatte kudasai.', 'すみません、手伝ってください。', 'Excuse me, please help me.'],
    ['Wasabi o irenaide kudasai.', 'わさびを入れないでください。', 'Please don’t put wasabi in.'],
    ['Koko de tomete kudasai.', 'ここで止めてください。', 'Please stop here.'],
    ['Mō ichido itte kudasai.', 'もう一度言ってください。', 'Please say it again.']
  ],
  talk: ['photo'],
  write: [
    ['Make te-forms: matsu, kaku, nomu, hanasu, taberu, suru, iku.', 'matte · kaite · nonde · hanashite · tabete · shite · itte'],
    ['Translate: Please wait a moment.', 'Chotto matte kudasai.'],
    ['Translate: Please speak slowly.', 'Yukkuri hanashite kudasai.'],
    ['Translate: Please don’t put wasabi in.', 'Wasabi o irenaide kudasai.'],
    ['Translate: Please write it here.', 'Koko ni kaite kudasai.'],
    ['Write three requests you could make in a taxi or a shop.', 'e.g. Koko de tomete kudasai. · Kore o misete kudasai. · Chotto matte kudasai.']
  ]
},
{
  n: 21, week: 3, title: 'Shopping',
  goals: ['Ask for sizes, colours and prices', 'Pay by card or cash, and shop tax-free', 'Review week 3: food, adjectives, wants and requests'],
  pron: {title: 'Week 3 sound review', text: 'Practise the colour words and shop phrases. Remember: *menzei* has a long e (men-zē), and *reshīto* has a long ī.',
    say: [['aka', '赤', 'red'], ['ao', '青', 'blue'], ['menzei', '免税', 'tax-free'], ['reshīto', 'レシート', 'receipt']]},
  gram: {ids: ['kudasai', 'te'], text: ['Asking for options: *Motto ōkii saizu wa arimasu ka* (a bigger size?), *Chigau iro wa arimasu ka* (another colour?).', 'Looking: *Kore o misete kudasai* (Please show me this). Trying on: *Shichaku shite mo ii desu ka* (lesson 23).', 'Paying: *Kādo de ii desu ka* (Is card OK?), *Genkin de* (in cash). Staff often ask *Fukuro wa irimasu ka* (Do you need a bag?): answer *Daijōbu desu* or *Onegaishimasu*.']},
  ex: [
    ['Kore no chigau iro wa arimasu ka.', 'これの違う色はありますか。', 'Do you have this in another colour?'],
    ['Motto chiisai saizu wa arimasu ka.', 'もっと小さいサイズはありますか。', 'Do you have a smaller size?'],
    ['Shichaku shite mo ii desu ka.', '試着してもいいですか。', 'May I try it on?'],
    ['Kore o misete kudasai.', 'これを見せてください。', 'Please show me this.'],
    ['Kādo de ii desu ka.', 'カードでいいですか。', 'Is card OK?', {alt: ['kādo wa tsukaemasu ka', 'kādo de daijōbu desu ka']}],
    ['Menzei dekimasu ka.', '免税できますか。', 'Can I get it tax-free?'],
    ['Fukuro wa irimasu ka. — Daijōbu desu.', '袋は要りますか。—大丈夫です。', 'Do you need a bag? — No, I’m fine.'],
    ['Jā, kore o kudasai.', 'じゃあ、これをください。', 'OK, I’ll take this.', {alt: ['kore o kudasai', 'jaa kore o kudasai']}],
    ['Kutsu o sagashite imasu.', '靴を探しています。', 'I’m looking for shoes.']
  ],
  talk: ['shopping'],
  write: [
    ['Translate: Do you have a bigger size?', 'Motto ōkii saizu wa arimasu ka.'],
    ['Translate: Can I pay by card?', 'Kādo de ii desu ka. (Kādo wa tsukaemasu ka.)'],
    ['Translate: Please show me that one (near you).', 'Sore o misete kudasai.'],
    ['A clerk asks “Fukuro wa irimasu ka?” Say no politely.', 'Daijōbu desu.'],
    ['Week 3 review: write something you like, something you want to do, and a polite request.', 'e.g. Sushi ga suki desu. Kyōto ni ikitai desu. Yukkuri hanashite kudasai.'],
    ['Week 3 review: describe yesterday’s meal with two adjectives in the past.', 'e.g. Oishikatta desu. Demo, chotto takakatta desu.']
  ],
  culture: 'Shops hand change and receipts on a small tray; put your money on the tray rather than in the clerk’s hand. Tax-free shopping needs your passport and a minimum spend.'
},
{
  n: 22, week: 4, title: 'Right now, and where you live: -te imasu',
  goals: ['Say what you are doing right now', 'Talk about where you live, your work and your family', 'Use mō (already) and mada (not yet)'],
  pron: {title: 'Natural speed', text: 'In everyday speech *-te imasu* is often shortened to *-te masu* (polite) or *-teru* (casual). Recognise both: *shitte imasu* → *shittemasu* → *shitteru*.',
    say: [['shitte imasu', '知っています', 'I know'], ['shittemasu', '知ってます', 'I know (spoken)'], ['shitteru', '知ってる', 'I know (casual)'], ['sunde imasu', '住んでいます', 'I live']]},
  gram: {ids: ['teiru'], text: ['te-form + *imasu* = doing right now (*tabete imasu*), or a lasting state (*kekkon shite imasu*, *Tōkyō ni sunde imasu*).', '*shitte imasu* = I know. But “I don’t know” is **shirimasen**.', '*mō* + past = already: *mō tabemashita*. *mada* = not yet: *Mada desu*.']},
  ex: [
    ['Ima nani o shite imasu ka.', '今何をしていますか。', 'What are you doing now?'],
    ['Tomodachi o matte imasu.', '友達を待っています。', 'I’m waiting for a friend.'],
    ['Rondon ni sunde imasu.', 'ロンドンに住んでいます。', 'I live in London.'],
    ['Kekkon shite imasu. Kodomo ga futari imasu.', '結婚しています。子供が二人います。', 'I’m married. I have two children.'],
    ['Ame ga futte imasu.', '雨が降っています。', 'It’s raining.'],
    ['Ano mise o shitte imasu ka. — Iie, shirimasen.', 'あの店を知っていますか。—いいえ、知りません。', 'Do you know that shop? — No, I don’t.'],
    ['Mō tabemashita ka. — Iie, mada desu.', 'もう食べましたか。—いいえ、まだです。', 'Have you eaten yet? — No, not yet.'],
    ['Kasa o motte imasu ka.', '傘を持っていますか。', 'Do you have an umbrella (with you)?'],
    ['Nihongo o benkyō shite imasu.', '日本語を勉強しています。', 'I’m studying Japanese.']
  ],
  talk: ['family'],
  write: [
    ['Translate: I’m studying Japanese.', 'Nihongo o benkyō shite imasu.'],
    ['Translate: Where do you live?', 'Doko ni sunde imasu ka.'],
    ['Translate: I don’t know.', 'Shirimasen.'],
    ['Answer with “not yet”: Mō kaimashita ka?', 'Iie, mada desu.'],
    ['Describe your family in three sentences.', 'e.g. Kyōdai ga futari imasu. Okāsan wa sensei desu. …'],
    ['Translate: It’s raining.', 'Ame ga futte imasu.']
  ]
},
{
  n: 23, week: 4, title: 'Permission and rules',
  goals: ['Ask permission with “-te mo ii desu ka”', 'Understand rules: “-te wa ikemasen” and “dame”', 'Say what you have to do with “-nai to ikemasen”'],
  pron: {title: 'Sound check', text: 'Say these smoothly as one phrase each. The *mo ii* glides together: “te-mo-ii”.',
    say: [['totte mo ii desu ka', '撮ってもいいですか', 'may I take (a photo)?'], ['suwatte mo ii desu ka', '座ってもいいですか', 'may I sit?'], ['dame desu', 'だめです', 'it’s not allowed'], ['ikemasen', 'いけません', 'must not']]},
  gram: {ids: ['temoii'], text: ['**te-form + mo ii desu ka** = May I…? Answers: *Hai, dōzo* / *Sumimasen, chotto…*', '**te-form + wa ikemasen** = must not; *dame desu* is the everyday version. Signs often say *go-enryo kudasai* (please refrain).', 'Plain negative (*ikanai, tabenai, shinai*) + **to ikemasen** = have to. Casual: *ikanakya*.']},
  ex: [
    ['Koko ni suwatte mo ii desu ka. — Hai, dōzo.', 'ここに座ってもいいですか。—はい、どうぞ。', 'May I sit here? — Yes, go ahead.'],
    ['Shashin o totte mo ii desu ka.', '写真を撮ってもいいですか。', 'May I take a photo?'],
    ['Kādo o tsukatte mo ii desu ka.', 'カードを使ってもいいですか。', 'May I use a card?'],
    ['Toire o karite mo ii desu ka.', 'トイレを借りてもいいですか。', 'May I use the toilet?'],
    ['Koko de tabako o sutte wa ikemasen.', 'ここでたばこを吸ってはいけません。', 'You must not smoke here.'],
    ['Kutsu o nuide kudasai.', '靴を脱いでください。', 'Please take off your shoes.'],
    ['Kore wa dame desu ka.', 'これはだめですか。', 'Is this not allowed?'],
    ['Mō kaeranai to ikemasen.', 'もう帰らないといけません。', 'I have to go home now.'],
    ['Pasupōto ga hitsuyō desu ka.', 'パスポートが必要ですか。', 'Do I need my passport?']
  ],
  talk: ['rules'],
  write: [
    ['Translate: May I sit here?', 'Koko ni suwatte mo ii desu ka.'],
    ['Translate: May I use the toilet?', 'Toire o karite mo ii desu ka.'],
    ['Make plain negatives: iku, taberu, suru, kaeru.', 'ikanai · tabenai · shinai · kaeranai'],
    ['Translate: I have to go now.', 'Mō ikanai to ikemasen.'],
    ['Translate: You must not take photos here.', 'Koko de shashin o totte wa ikemasen.'],
    ['Write two rules for your home using “-te wa ikemasen”.', 'e.g. Heya de tabako o sutte wa ikemasen.']
  ],
  culture: 'Rules are rarely said bluntly. “Chotto…” with a sucked-in breath, or “Sore wa chotto muzukashii desu” (that’s a bit difficult) usually means no.'
},
{
  n: 24, week: 4, title: 'What you can do',
  goals: ['Say what you can and can’t do', 'Talk about skills modestly (jōzu, heta)', 'Say how often you do things'],
  pron: {title: 'Potential forms you will hear', text: 'Natives often say “can” with a special form. You don’t need to build it yet, just recognise the -e- or -rare- in the middle: *hanasemasu* (can speak), *taberaremasu* (can eat), *tsukaemasu* (can use).',
    say: [['hanasemasu', '話せます', 'can speak'], ['taberaremasu', '食べられます', 'can eat'], ['tsukaemasu', '使えます', 'can use'], ['oyogemasen', '泳げません', 'can’t swim']]},
  gram: {ids: ['dekiru'], text: ['**X ga dekimasu** = I can do X (with an activity noun). **verb + koto ga dekimasu** = I can [verb].', 'Praise others with *jōzu*: *Uta ga jōzu desu ne!* About yourself, be modest: *Mada heta desu* or *Iie, mada mada desu*.', 'How often: *itsumo* (always), *yoku* (often), *tokidoki* (sometimes), *amari … -masen* (not often), *zenzen … -masen* (never/not at all).']},
  ex: [
    ['Nihongo ga sukoshi dekimasu.', '日本語が少しできます。', 'I can speak a little Japanese.'],
    ['Hashi de taberu koto ga dekimasu ka.', '箸で食べることができますか。', 'Can you eat with chopsticks?'],
    ['Kuruma no unten ga dekimasu.', '車の運転ができます。', 'I can drive.', {alt: ['kuruma o unten suru koto ga dekimasu', 'unten ga dekimasu']}],
    ['Zenzen oyogemasen.', '全然泳げません。', 'I can’t swim at all.'],
    ['Nihongo ga jōzu desu ne! — Iie, mada mada desu.', '日本語が上手ですね！—いいえ、まだまだです。', 'Your Japanese is good! — No, I still have a long way to go.'],
    ['Ryōri ga heta desu.', '料理が下手です。', 'I’m bad at cooking.'],
    ['Uta ga jōzu desu ne.', '歌が上手ですね。', 'You sing well!'],
    ['Tokidoki ryōri o shimasu.', '時々料理をします。', 'I sometimes cook.'],
    ['Yoku karaoke ni ikimasu.', 'よくカラオケに行きます。', 'I often go to karaoke.']
  ],
  talk: ['skills'],
  write: [
    ['Translate: I can speak a little Japanese.', 'Nihongo ga sukoshi dekimasu.'],
    ['Translate: Can you drive?', 'Unten ga dekimasu ka.'],
    ['Reply modestly to: Nihongo ga jōzu desu ne!', 'Iie, mada mada desu.'],
    ['Translate: I can’t eat meat.', 'Niku ga taberaremasen. (Niku wa tabemasen.)'],
    ['Write three things you can do and one you can’t.', 'e.g. Ryōri ga dekimasu. … Zenzen oyogemasen.'],
    ['Translate: I sometimes go to karaoke.', 'Tokidoki karaoke ni ikimasu.']
  ]
},
{
  n: 25, week: 4, title: 'Making friends: invitations',
  goals: ['Invite someone and suggest a plan', 'Accept warmly or decline politely', 'Swap contact details'],
  pron: {title: 'Warm intonation', text: 'Invitations sound friendlier with a gentle rise on *ka* and a slight lift on *ne*: *Ikimasen ka?* — *Ii desu ne!*',
    say: [['Ikimasen ka.', '行きませんか。', 'Won’t you come?'], ['Ii desu ne!', 'いいですね！', 'Sounds good!'], ['Ikimashō!', '行きましょう！', 'Let’s go!'], ['Zehi!', 'ぜひ！', 'I’d love to!']]},
  gram: {ids: ['masho'], text: ['Invite with **-masen ka** (“won’t you…?”). Agree with **-mashō** (“let’s”). Offer with **-mashō ka** (“shall I/we…?”).', 'Going to do something: masu-stem + *ni ikimasu*: *nomi ni ikimasu* (go for a drink).', 'Saying no without saying no: *Sumimasen, doyōbi wa chotto…* and stop. Add *Mata kondo onegaishimasu* (maybe next time).']},
  ex: [
    ['Kondo issho ni nomi ni ikimasen ka.', '今度一緒に飲みに行きませんか。', 'Would you like to go for a drink together sometime?'],
    ['Ii desu ne! Zehi!', 'いいですね！ぜひ！', 'Sounds great! I’d love to!'],
    ['Doyōbi wa dō desu ka.', '土曜日はどうですか。', 'How about Saturday?'],
    ['Sumimasen, doyōbi wa chotto…', 'すみません、土曜日はちょっと…', 'Sorry, Saturday is a bit… (difficult)'],
    ['Nan-ji ni aimashō ka.', '何時に会いましょうか。', 'What time shall we meet?'],
    ['Shichi-ji ni eki no mae de aimashō.', '七時に駅の前で会いましょう。', 'Let’s meet in front of the station at seven.', {alt: ['eki no mae de shichi-ji ni aimashō']}],
    ['Rain o kōkan shimasen ka.', 'LINEを交換しませんか。', 'Shall we swap LINE?', {alt: ['renrakusaki o kōkan shimasen ka']}],
    ['Tanoshimi ni shite imasu.', '楽しみにしています。', 'I’m looking forward to it.'],
    ['Mata kondo onegaishimasu.', 'また今度お願いします。', 'Maybe next time.']
  ],
  talk: ['invite'],
  write: [
    ['Invite a friend to eat ramen together.', 'Issho ni rāmen o tabemasen ka.'],
    ['Accept the invitation warmly.', 'Ii desu ne! Zehi! (Ikimashō.)'],
    ['Decline politely for Sunday.', 'Sumimasen, nichiyōbi wa chotto…'],
    ['Translate: Let’s meet at six.', 'Roku-ji ni aimashō.'],
    ['Translate: Shall we swap contact details?', 'Renrakusaki o kōkan shimasen ka.'],
    ['Translate: I’m looking forward to it.', 'Tanoshimi ni shite imasu.']
  ],
  culture: 'At group meals people often split the bill evenly (warikan). The first drink is usually ordered together and toasted with “Kanpai!”. Pour for others; someone will pour for you.'
},
{
  n: 26, week: 4, title: 'Casual speech',
  goals: ['Know when casual speech is appropriate', 'Turn polite sentences into casual ones', 'Recognise slang, and what to avoid'],
  pron: {title: 'Casual rhythm', text: 'Casual speech is quicker and drops sounds: *shite iru* → *shiteru*, *sore wa* → *sorya*, *nani shite iru no* → *nani shiteru no*. Questions rely on rising tone.',
    say: [['Nani shiteru?', '何してる？', 'What are you up to?'], ['Mō tabeta?', 'もう食べた？', 'Have you eaten?'], ['Sō nan da.', 'そうなんだ。', 'Oh, I see.'], ['Ikō!', '行こう！', 'Let’s go!']]},
  gram: {ids: ['casual'], text: ['Casual = plain forms: *taberu / tabenai / tabeta / tabenakatta*, *da* (or nothing) instead of *desu*.', 'Particles *wa, ga, o* drop easily; questions just rise in tone: *Ashita hima?*', 'Use it with friends and anyone who uses it with you first. Keep polite speech with staff, strangers and older people. Never use *omae* or *ore* with people you just met.']},
  ex: [
    ['Ashita hima?', '明日暇？', 'Free tomorrow?'],
    ['Un, hima da yo.', 'うん、暇だよ。', 'Yeah, I’m free.', {alt: ['un, hima']}],
    ['Nani shiteru?', '何してる？', 'What are you up to?', {alt: ['nani shite iru']}],
    ['Mō tabeta? — Uun, mada.', 'もう食べた？—ううん、まだ。', 'Have you eaten yet? — Nah, not yet.'],
    ['Kore, oishii ne!', 'これ、おいしいね！', 'This is tasty, huh!'],
    ['Sō nan da.', 'そうなんだ。', 'Oh, I see.'],
    ['Ja, issho ni ikō!', 'じゃ、一緒に行こう！', 'Then let’s go together!', {alt: ['jaa issho ni ikō']}],
    ['Maji de?', 'マジで？', 'Seriously?'],
    ['Kyō wa ikanai.', '今日は行かない。', 'I’m not going today.']
  ],
  talk: ['casual'],
  write: [
    ['Make casual: Ikimasu ka?', 'Iku?'],
    ['Make casual: Tabemashita.', 'Tabeta.'],
    ['Make casual: Hima desu ka?', 'Hima?'],
    ['Make polite: Kore, ii ne.', 'Kore, ii desu ne.'],
    ['Make casual: Nomimasen.', 'Nomanai.'],
    ['Which should you never say to someone you just met: omae, boku, yabai, sumimasen?', 'omae (rude). yabai is slang, fine only with friends.']
  ]
},
{
  n: 27, week: 4, title: 'Hobbies, work and reasons',
  goals: ['Talk about your hobbies, job and studies', 'Give reasons with “kara”', 'Join ideas with kedo, demo, soshite and the te-form'],
  pron: {title: 'Linking sentences', text: 'Pause slightly after *kara* and *kedo*: they end the first half of the sentence. *Ame desu kara, | takushī de ikimasu.*',
    say: [['shumi', '趣味', 'hobby'], ['ongaku', '音楽', 'music'], ['eiga', '映画', 'film'], ['dōshite', 'どうして', 'why']]},
  gram: {ids: ['kara'], text: ['**Reason + kara, result**: *Ame desu kara, takushī de ikimasu*. Answering “why?”: *[reason] kara desu*.', '**A kedo, B** = A, but B (*ga* is the polite version). *demo* = “But…” at the start of a new sentence.', 'te-form chains actions: *Okite, kōhī o nonde, dekakemasu* (I get up, drink coffee and go out).']},
  ex: [
    ['Shumi wa nan desu ka. — Ongaku to ryōri desu.', '趣味は何ですか。—音楽と料理です。', 'What are your hobbies? — Music and cooking.'],
    ['Yoku eiga o mimasu.', 'よく映画を見ます。', 'I often watch films.'],
    ['Kaisha de hataraite imasu.', '会社で働いています。', 'I work at a company.'],
    ['Daigaku de Nihongo o benkyō shite imasu.', '大学で日本語を勉強しています。', 'I study Japanese at university.'],
    ['Dōshite Nihongo o benkyō shite imasu ka.', 'どうして日本語を勉強していますか。', 'Why are you studying Japanese?'],
    ['Nihon no eiga ga suki da kara desu.', '日本の映画が好きだからです。', 'Because I like Japanese films.'],
    ['Shigoto wa isogashii desu kedo, tanoshii desu.', '仕事は忙しいですけど、楽しいです。', 'Work is busy, but fun.', {alt: ['shigoto wa isogashii desu ga, tanoshii desu']}],
    ['Shūmatsu wa sanpo shite, sorekara eiga o mimasu.', '週末は散歩して、それから映画を見ます。', 'At weekends I go for a walk, and then I watch a film.'],
    ['Ame desu kara, kyō wa uchi ni imasu.', '雨ですから、今日はうちにいます。', 'It’s raining, so I’m staying home today.']
  ],
  talk: ['hobbies'],
  write: [
    ['Translate: My hobby is music.', 'Shumi wa ongaku desu.'],
    ['Translate: It’s expensive, so I won’t buy it.', 'Takai desu kara, kaimasen.'],
    ['Join with kedo: Nihongo wa muzukashii desu. Omoshiroi desu.', 'Nihongo wa muzukashii desu kedo, omoshiroi desu.'],
    ['Answer in Japanese: Dōshite Nihongo o benkyō shite imasu ka?', 'e.g. Nihon ni ikitai kara desu.'],
    ['Write three sentences about your job or studies.', 'e.g. Kaishain desu. Ginkō de hataraite imasu. Shigoto wa isogashii desu kedo, omoshiroi desu.'],
    ['Translate: I get up, drink coffee, and go to work.', 'Okite, kōhī o nonde, kaisha ni ikimasu.']
  ]
},
{
  n: 28, week: 4, title: 'Comparisons, opinions and experiences',
  goals: ['Compare two things and say which you prefer', 'Say what you like most', 'Give opinions with “to omoimasu” and talk about experiences'],
  pron: {title: 'hō and hō', text: 'In *no hō ga* (the … one), *hō* is a long o: “hoh”. *dochira* has a clear chi: “do-chi-ra”.',
    say: [['kochira no hō ga', 'こちらの方が', 'this one is more…'], ['dochira', 'どちら', 'which (of two)'], ['ichiban', '一番', 'the most'], ['omoimasu', '思います', 'I think']]},
  gram: {ids: ['yori', 'omou'], text: ['**A wa B yori [adj] desu** = A is more [adj] than B. **A no hō ga [adj] desu** = A is the more [adj] one.', 'Asking: *A to B to, dochira ga [adj] desu ka*. Most: *ichiban*.', 'Opinion: plain form + *to omoimasu*. Experience: ta-form + *koto ga arimasu*.']},
  ex: [
    ['Tōkyō to Ōsaka to, dochira ga suki desu ka.', '東京と大阪と、どちらが好きですか。', 'Which do you like better, Tokyo or Osaka?'],
    ['Ōsaka no hō ga suki desu.', '大阪の方が好きです。', 'I like Osaka better.'],
    ['Densha wa basu yori hayai desu.', '電車はバスより速いです。', 'The train is faster than the bus.'],
    ['Nihon no tabemono de, nani ga ichiban suki desu ka.', '日本の食べ物で、何が一番好きですか。', 'Which Japanese food do you like most?'],
    ['Kono hoteru wa ii to omoimasu.', 'このホテルはいいと思います。', 'I think this hotel is good.'],
    ['Dō omoimasu ka.', 'どう思いますか。', 'What do you think?'],
    ['Watashi mo sō omoimasu.', '私もそう思います。', 'I think so too.'],
    ['Sushi o tabeta koto ga arimasu ka. — Hai, arimasu.', '寿司を食べたことがありますか。—はい、あります。', 'Have you ever eaten sushi? — Yes, I have.'],
    ['Nihon wa hajimete desu.', '日本は初めてです。', 'It’s my first time in Japan.']
  ],
  talk: ['opinions'],
  write: [
    ['Translate: Which do you like better, coffee or tea?', 'Kōhī to kōcha to, dochira ga suki desu ka.'],
    ['Translate: I like tea better.', 'Kōcha no hō ga suki desu.'],
    ['Translate: Tokyo is bigger than London.', 'Tōkyō wa Rondon yori ōkii desu.'],
    ['Translate: I think it’s expensive.', 'Takai to omoimasu.'],
    ['Translate: Have you ever been to Kyoto?', 'Kyōto ni itta koto ga arimasu ka.'],
    ['Write your favourite food, film and place using “ichiban”.', 'e.g. Tabemono wa sushi ga ichiban suki desu.']
  ]
},
{
  n: 29, week: 5, title: 'Problems and emergencies',
  goals: ['Get help in an emergency', 'Describe pain and feeling unwell', 'Report a lost item and say you are lost'],
  pron: {title: 'Say it clearly', text: 'In an emergency, short and loud beats perfect grammar. Practise these until they come out without thinking.',
    say: [['Tasukete!', '助けて！', 'Help!'], ['Kyūkyūsha!', '救急車！', 'Ambulance!'], ['Keisatsu!', '警察！', 'Police!'], ['Kaji da!', '火事だ！', 'Fire!']]},
  gram: {ids: ['te', 'aru'], text: ['Calling for help: *[person/vehicle] o yonde kudasai* (please call …).', 'Pain: *[body part] ga itai desu*. Feeling ill: *guai ga warui desu*. Allergies: *[food] no arerugī ga arimasu*.', 'Problems in the past tense: *nakushimashita* (I lost), *wasuremashita* (I left it behind), *michi ni mayoimashita* (I got lost). Emergency numbers: **110** police, **119** ambulance and fire.']},
  ex: [
    ['Tasukete!', '助けて！', 'Help!'],
    ['Kyūkyūsha o yonde kudasai!', '救急車を呼んでください！', 'Please call an ambulance!'],
    ['Keisatsu o yonde kudasai.', '警察を呼んでください。', 'Please call the police.'],
    ['Saifu o nakushimashita.', '財布をなくしました。', 'I lost my wallet.'],
    ['Michi ni mayoimashita.', '道に迷いました。', 'I’m lost.'],
    ['Onaka ga itai desu.', 'お腹が痛いです。', 'My stomach hurts.'],
    ['Chikaku ni byōin wa arimasu ka.', '近くに病院はありますか。', 'Is there a hospital nearby?', {alt: ['kono chikaku ni byōin wa arimasu ka']}],
    ['Ebi no arerugī ga arimasu.', 'エビのアレルギーがあります。', 'I’m allergic to shrimp.'],
    ['Densha ni kasa o wasuremashita.', '電車に傘を忘れました。', 'I left my umbrella on the train.'],
    ['Daijōbu desu ka.', '大丈夫ですか。', 'Are you OK?']
  ],
  talk: ['lost', 'pharmacy'],
  write: [
    ['Write the emergency numbers for police and for an ambulance.', '110 (police) · 119 (ambulance and fire)'],
    ['Translate: Please call an ambulance.', 'Kyūkyūsha o yonde kudasai.'],
    ['Translate: I lost my passport.', 'Pasupōto o nakushimashita.'],
    ['Translate: My head hurts.', 'Atama ga itai desu.'],
    ['Translate: I’m allergic to eggs.', 'Tamago no arerugī ga arimasu.'],
    ['Translate: Is there a police box near here?', 'Kono chikaku ni kōban wa arimasu ka.']
  ],
  culture: 'Japan is very safe, and lost wallets are often handed in. Ask at the station office or the nearest kōban; they will write a lost-property report. For non-emergency help in English, the Japan Visitor Hotline (JNTO) runs 24 hours.'
},
{
  n: 30, week: 5, title: 'Compliments, romance and goodbyes',
  goals: ['Give natural compliments on personality, skills and looks', 'Show interest and ask someone out, respectfully', 'Review the course and get ready for the final assessment'],
  pron: {title: 'Say it softly', text: 'Compliments and feelings sound sincere when said gently and a little slowly. End with a soft *ne*: *Suteki desu ne.*',
    say: [['Suteki desu ne.', '素敵ですね。', 'That’s lovely.'], ['Kakkoii desu ne.', 'かっこいいですね。', 'You look cool.'], ['Mata aitai desu.', 'また会いたいです。', 'I’d like to see you again.'], ['Suki desu.', '好きです。', 'I like you.']]},
  gram: {ids: ['masho', 'suki'], text: ['Compliments: *[thing] ga suteki desu ne*, *[skill] ga jōzu desu ne*, or simply *[adjective] desu ne*. Personality compliments (*yasashii*, *omoshiroi*) are safest; comments on someone’s body are not.', 'Asking out uses the invitation form: *Kondo, futari de dēto shimasen ka* (Would you like to go on a date, just the two of us?).', 'Feelings: *Issho ni iru to tanoshii desu* (I have fun when I’m with you). A confession: *Suki desu. Tsukiatte kudasai*. *Aishiteru* (I love you) is very heavy; many couples rarely say it.']},
  ex: [
    ['Egao ga suteki desu ne.', '笑顔が素敵ですね。', 'You have a lovely smile.'],
    ['Sono fuku, kawaii desu ne.', 'その服、かわいいですね。', 'Those clothes are cute.'],
    ['Yasashii desu ne.', '優しいですね。', 'You’re so kind.'],
    ['Kakkoii desu ne.', 'かっこいいですね。', 'You look cool.'],
    ['Issho ni iru to tanoshii desu.', '一緒にいると楽しいです。', 'I have fun when I’m with you.'],
    ['Kondo, futari de dēto shimasen ka.', '今度、二人でデートしませんか。', 'Would you like to go on a date sometime, just the two of us?'],
    ['Mata aitai desu.', 'また会いたいです。', 'I’d like to see you again.'],
    ['Suki desu. Tsukiatte kudasai.', '好きです。付き合ってください。', 'I like you. Will you go out with me?'],
    ['Mata aimashō. Ki o tsukete!', 'また会いましょう。気をつけて！', 'Let’s meet again. Take care!']
  ],
  talk: ['date', 'farewell'],
  write: [
    ['Write two compliments about personality.', 'Yasashii desu ne. · Omoshiroi desu ne.'],
    ['Translate: I’d like to see you again.', 'Mata aitai desu.'],
    ['Translate: Would you like to go to a café together sometime?', 'Kondo issho ni kafe ni ikimasen ka.'],
    ['Which sounds more mature as a compliment to an adult woman: kawaii, or kirei / suteki?', 'kirei or suteki'],
    ['How do you say goodbye to a friend who is going on a trip?', 'Ki o tsukete! (Ki o tsukete kudasai.)'],
    ['Final review: write a six-line self-introduction with your job, hobbies, what you like and why you study Japanese.', 'e.g. Hajimemashite. [name] desu. Igirisujin desu. Kaishain desu. Shumi wa ryōri desu. Nihon ni ikitai kara, Nihongo o benkyō shite imasu. Yoroshiku onegaishimasu.']
  ],
  culture: 'Dating culture in Japan is often gradual: group outings first, then a clear confession (kokuhaku) before people consider themselves a couple. Public displays of affection are low-key. Compliments on clothes, smile or kindness land well; comments on weight, skin or body feel intrusive. If someone answers vaguely (“Sō desu ne…”, “Chotto…”), take it as a polite no.'
}
];
