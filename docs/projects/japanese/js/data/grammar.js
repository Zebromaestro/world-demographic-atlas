/* Grammar reference: twenty sentence patterns.
   Text markup: **bold**, *romaji* (shown in the Japanese colour). Examples: [romaji, Japanese, English, note?].
   Tables: {head: [...], rows: [[...], ...]} (cells may hold "romaji|Japanese"). */
window.JP = window.JP || {};
JP.GRAMMAR = [
{
  id: 'desu', title: 'X is Y: the basic sentence', lesson: 2,
  formula: ['X *wa* Y *desu*.', 'X is Y.'],
  gist: 'Name a topic with *wa*, then say what it is, ending with *desu*.',
  body: [
    'Japanese puts the verb (or *desu*, “is”) at the **end** of the sentence. English says “I am a student”; Japanese says “I *wa* student *desu*”: *Watashi wa gakusei desu*.',
    '*wa* marks the **topic**: “as for X…”. *desu* works like “is / am / are” and makes the sentence polite. It does not change for I, you, he, she or they.',
    'Japanese **leaves out** anything that is already clear, especially “I” and “you”. After your name has been said once, just say *Gakusei desu* (I’m a student). Saying *watashi wa* in every sentence sounds unnatural.',
    'There are no words for “a” or “the”, and nouns have no plural: *hon* is “a book”, “the book” or “books”.'
  ],
  examples: [
    ['Watashi wa Emma desu.', '私はエマです。', 'I’m Emma.'],
    ['Gakusei desu.', '学生です。', 'I’m a student.', '“Watashi wa” is left out: it is obvious.'],
    ['Tanaka-san wa sensei desu.', '田中さんは先生です。', 'Mr Tanaka is a teacher.'],
    ['Kyō wa nichiyōbi desu.', '今日は日曜日です。', 'Today is Sunday.']
  ],
  casual: [['Gakusei desu.', 'Gakusei da. / Gakusei.', 'Among friends *desu* becomes *da*, or is simply dropped.']],
  tips: ['Never add *-san* to your own name.', 'In casual speech *wa* itself is often dropped: *Watashi, gakusei.*']
},
{
  id: 'neg', title: 'Is not, was, was not', lesson: 3,
  formula: ['X *wa* Y *ja nai desu*.', 'X is not Y.'],
  gist: 'Swap *desu* for its negative or past forms.',
  body: [
    'The four forms of *desu* cover present and past, positive and negative. Only the end of the sentence changes.',
    '*ja nai desu* and *ja arimasen* mean the same thing. *ja arimasen* is a little more formal; *ja nai desu* is what most people say. In writing you will see *de wa arimasen*.'
  ],
  table: {head: ['', 'Polite', 'Casual'], rows: [
    ['is', 'desu|です', 'da|だ'],
    ['is not', 'ja nai desu / ja arimasen|じゃないです / じゃありません', 'ja nai|じゃない'],
    ['was', 'deshita|でした', 'datta|だった'],
    ['was not', 'ja nakatta desu / ja arimasen deshita|じゃなかったです / じゃありませんでした', 'ja nakatta|じゃなかった']
  ]},
  examples: [
    ['Nihonjin ja nai desu.', '日本人じゃないです。', 'I’m not Japanese.'],
    ['Kinō wa yasumi deshita.', '昨日は休みでした。', 'Yesterday was a day off.'],
    ['Kore wa watashi no kaban ja arimasen.', 'これは私のかばんじゃありません。', 'This isn’t my bag.'],
    ['Tanoshii ryokō deshita.', '楽しい旅行でした。', 'It was a fun trip.', 'Adjectives ending in -i have their own negative and past forms (lesson 17).']
  ],
  tips: ['To say “no, that’s not right”, *chigaimasu* (it’s different) is common and polite.']
},
{
  id: 'question', title: 'Asking questions', lesson: 3,
  formula: ['… *desu ka*.', 'Is it …?'],
  gist: 'Add *ka* to the end. Put question words where the answer would go.',
  body: [
    'To make a question, add *ka* at the end of a polite sentence. Word order does **not** change: *Gakusei desu* (You’re a student) → *Gakusei desu ka* (Are you a student?).',
    'Question words sit exactly where the answer will go: *Eki wa doko desu ka* (Where is the station?) → *Eki wa asoko desu* (The station is over there).',
    'Answer with *hai* (yes) or *iie* (no), then repeat the verb: *Hai, gakusei desu* / *Iie, gakusei ja nai desu*. Repeating the verb sounds more natural than a bare *hai*.',
    'In casual speech, drop *ka* and raise your voice: *Gakusei?* Casual questions with *ka* can sound blunt.'
  ],
  table: {head: ['Word', 'Meaning', 'Example'], rows: [
    ['nan / nani|何 / 何', 'what', 'Kore wa nan desu ka.|これは何ですか。'],
    ['dare|誰', 'who', 'Dare desu ka.|誰ですか。'],
    ['doko|どこ', 'where', 'Toire wa doko desu ka.|トイレはどこですか。'],
    ['itsu|いつ', 'when', 'Itsu desu ka.|いつですか。'],
    ['ikura|いくら', 'how much', 'Ikura desu ka.|いくらですか。'],
    ['dō|どう', 'how', 'Dō desu ka.|どうですか。'],
    ['dōshite|どうして', 'why', 'Dōshite desu ka.|どうしてですか。']
  ]},
  examples: [
    ['Amerikajin desu ka.', 'アメリカ人ですか。', 'Are you American?'],
    ['Hai, sō desu.', 'はい、そうです。', 'Yes, that’s right.'],
    ['Ano hito wa dare desu ka.', 'あの人は誰ですか。', 'Who is that person?'],
    ['O-namae wa nan desu ka.', 'お名前は何ですか。', 'What is your name?']
  ],
  casual: [['Nan desu ka.', 'Nani? / Nan de?', 'Casual questions just rise in tone.']],
  tips: ['Say *nan* before d, t and n (nan desu ka) and *nani* before particles (nani o, nani ga).']
},
{
  id: 'kosoado', title: 'This, that, and ’s', lesson: 4,
  formula: ['*kore* / *kono* + noun / *koko*', 'this / this … / here'],
  gist: 'ko- = near me, so- = near you, a- = over there, do- = which.',
  body: [
    'Japanese has a neat system: **ko-** (near the speaker), **so-** (near the listener), **a-** (away from both), **do-** (question).',
    '*kore / sore / are / dore* stand alone as “this one”. *kono / sono / ano / dono* must be followed by a noun: *kono kaban* (this bag). *koko / soko / asoko / doko* are places.',
    'The particle *no* joins two nouns: **A no B** = “A’s B” or “the B of A”. *Watashi no kaban* (my bag), *Nihon no kuruma* (a Japanese car), *eki no mae* (in front of the station). If the second noun is obvious it can be dropped: *Watashi no desu* (It’s mine).'
  ],
  table: {head: ['', 'near me', 'near you', 'over there', 'which?'], rows: [
    ['thing', 'kore|これ', 'sore|それ', 'are|あれ', 'dore|どれ'],
    ['+ noun', 'kono|この', 'sono|その', 'ano|あの', 'dono|どの'],
    ['place', 'koko|ここ', 'soko|そこ', 'asoko|あそこ', 'doko|どこ'],
    ['polite / direction', 'kochira|こちら', 'sochira|そちら', 'achira|あちら', 'dochira|どちら']
  ]},
  examples: [
    ['Kore wa nan desu ka.', 'これは何ですか。', 'What is this?'],
    ['Sore wa watashi no saifu desu.', 'それは私の財布です。', 'That’s my wallet.'],
    ['Ano hito wa tomodachi desu.', 'あの人は友達です。', 'That person is my friend.'],
    ['Kono sumaho wa dare no desu ka.', 'このスマホは誰のですか。', 'Whose phone is this?']
  ],
  tips: ['Pointing at a menu item and saying *Kore o kudasai* works anywhere.', 'Mistake: *kono wa* ✗ → *kore wa* ✓. *kono* needs a noun after it.']
},
{
  id: 'kudasai', title: 'Asking for things (and how many)', lesson: 5,
  formula: ['X *o* (number) *kudasai*.', 'X, please. / Could I have (number) X?'],
  gist: 'Name the thing, add *o*, then *kudasai* or *onegaishimasu*.',
  body: [
    '*kudasai* means “please give me”. *o* marks the thing you want. In speech *o* is often dropped: *Kore, kudasai.*',
    '*onegaishimasu* is a little softer and can be used for services as well as things: *Eki made onegaishimasu* (To the station, please – in a taxi).',
    'Numbers go **after** the thing and its particle, right before the verb: *Kōhī o futatsu kudasai* (Two coffees, please). For small objects and orders use *hitotsu, futatsu, mittsu…*; for people *hitori, futari, san-nin…*',
    'Join nouns with *to* (and): *Kōhī to kēki o kudasai* (A coffee and a cake, please).'
  ],
  table: {head: ['Count', 'Things', 'People'], rows: [
    ['1', 'hitotsu|一つ', 'hitori|一人'], ['2', 'futatsu|二つ', 'futari|二人'], ['3', 'mittsu|三つ', 'san-nin|三人'],
    ['4', 'yottsu|四つ', 'yo-nin|四人'], ['5', 'itsutsu|五つ', 'go-nin|五人'], ['how many?', 'ikutsu|いくつ', 'nan-nin|何人']
  ]},
  examples: [
    ['Kore o kudasai.', 'これをください。', 'This one, please.'],
    ['Bīru o futatsu kudasai.', 'ビールを二つください。', 'Two beers, please.'],
    ['Mizu to ocha o onegaishimasu.', '水とお茶をお願いします。', 'Water and tea, please.'],
    ['Kore wa ikura desu ka.', 'これはいくらですか。', 'How much is this?']
  ],
  casual: [['Kore o kudasai.', 'Kore chōdai.', '*chōdai* is casual and a bit childish; staff and strangers always get *kudasai*.']],
  tips: ['“No thank you”: *Kekkō desu* or *Daijōbu desu*, with a small wave of the hand.']
},
{
  id: 'aru', title: 'There is, where is: arimasu and imasu', lesson: 8,
  formula: ['(place) *ni* X *ga arimasu / imasu*.', 'There is X (in the place).'],
  gist: '*arimasu* for things, *imasu* for people and animals. Location takes *ni*.',
  body: [
    'Japanese has two verbs for “there is”: **arimasu** for objects, plants and events, **imasu** for people and animals.',
    'The place of existence takes *ni*: *Eki no mae ni konbini ga arimasu* (There’s a convenience store in front of the station).',
    'To ask where something is, the simplest pattern is *X wa doko desu ka*. To ask whether something exists or is available, use *X wa arimasu ka*: in a shop it means “Do you have X?”.',
    '**wa or ga?** Use *ga* when you introduce something new (“there is **a** cat”); use *wa* when talking about something already known (“**the** cat is…”). For a beginner: *ga* with *arimasu/imasu* for new things, *wa* for questions about known things.',
    '“I have…” is often said with *arimasu / imasu*: *Jikan ga arimasen* (I don’t have time), *Kyōdai ga imasu* (I have siblings).'
  ],
  table: {head: ['', 'things', 'people / animals'], rows: [
    ['there is', 'arimasu|あります', 'imasu|います'], ['there isn’t', 'arimasen|ありません', 'imasen|いません'],
    ['there was', 'arimashita|ありました', 'imashita|いました'], ['casual', 'aru / nai|ある / ない', 'iru / inai|いる / いない']
  ]},
  examples: [
    ['Toire wa doko desu ka.', 'トイレはどこですか。', 'Where is the toilet?'],
    ['Kono chikaku ni konbini wa arimasu ka.', 'この近くにコンビニはありますか。', 'Is there a convenience store near here?'],
    ['Eki no mae ni arimasu.', '駅の前にあります。', 'It’s in front of the station.'],
    ['Tomodachi ga Ōsaka ni imasu.', '友達が大阪にいます。', 'I have a friend in Osaka.'],
    ['Eigo no menyū wa arimasu ka.', '英語のメニューはありますか。', 'Do you have an English menu?']
  ],
  tips: ['Position words use *no*: *tēburu no ue* (on the table), *eki no chikaku* (near the station).']
},
{
  id: 'masu', title: 'Verbs: the polite -masu forms', lesson: 9,
  formula: ['(time) (place) X *o* verb-*masu*.', 'I (will) do …'],
  gist: 'Every polite verb ends in -masu (do/will do), -masen (don’t), -mashita (did), -masen deshita (didn’t).',
  body: [
    'Japanese verbs have no “future tense”: *-masu* covers “I do” and “I will do”. Context or a time word makes it clear: *Ashita ikimasu* (I’ll go tomorrow).',
    'Verbs don’t change for I/you/he/they. *Tabemasu* = I eat, you eat, she eats, they eat.',
    'The verb goes last. Everything else comes before it, usually in this order: **time → place → object → verb**: *Ashita, Shibuya de kutsu o kaimasu* (Tomorrow I’ll buy shoes in Shibuya).',
    'Dictionaries list the plain form (*taberu*, *iku*). To make -masu: **ru-verbs** drop -ru (*taberu → tabemasu*); **u-verbs** change the last -u to -i (*nomu → nomimasu*, *kau → kaimasu*, *matsu → machimasu*); the two irregulars are *suru → shimasu* and *kuru → kimasu*. You can learn the -masu forms directly at first.'
  ],
  table: {head: ['', 'eat (ru)', 'drink (u)', 'go (u)', 'do (irr.)'], rows: [
    ['do / will do', 'tabemasu|食べます', 'nomimasu|飲みます', 'ikimasu|行きます', 'shimasu|します'],
    ['don’t / won’t', 'tabemasen|食べません', 'nomimasen|飲みません', 'ikimasen|行きません', 'shimasen|しません'],
    ['did', 'tabemashita|食べました', 'nomimashita|飲みました', 'ikimashita|行きました', 'shimashita|しました'],
    ['didn’t', 'tabemasen deshita|食べませんでした', 'nomimasen deshita|飲みませんでした', 'ikimasen deshita|行きませんでした', 'shimasen deshita|しませんでした']
  ]},
  examples: [
    ['Mainichi kōhī o nomimasu.', '毎日コーヒーを飲みます。', 'I drink coffee every day.'],
    ['Ashita Kyōto ni ikimasu.', '明日京都に行きます。', 'I’ll go to Kyoto tomorrow.'],
    ['Kinō sushi o tabemashita.', '昨日寿司を食べました。', 'I ate sushi yesterday.'],
    ['O-sake wa nomimasen.', 'お酒は飲みません。', 'I don’t drink alcohol.', '*wa* replaces *o* to contrast: “alcohol, I don’t drink”.']
  ],
  tips: ['*-masu* and *-mashita* are often said “-mas” and “-mash’ta”: the u and i go quiet.']
},
{
  id: 'particles', title: 'The particle map: o, ni, e, de, to, kara, made', lesson: 11,
  formula: ['Time *ni* · place *de* · person *to* · thing *o* · verb', 'Each part of the sentence carries a small tag.'],
  gist: 'Particles come after the word they mark, like tags. They tell you each word’s job, so word order is flexible.',
  body: [
    'English shows a word’s job by its position. Japanese shows it with a **particle after the word**. That is why the order of the parts before the verb can change without changing the meaning.',
    '**ni vs de**, the most common mix-up: *ni* is where something **is** or **goes** (*Tōkyō ni imasu*, *Tōkyō ni ikimasu*); *de* is where an action **happens** (*Tōkyō de hatarakimasu*).',
    '*ni* also marks **clock times and dates** (*san-ji ni*, *getsuyōbi ni*), but not relative words like *kyō, ashita, mainichi, ima*, which take no particle.',
    '*de* also means “by / with / in”: *densha de* (by train), *hashi de* (with chopsticks), *Eigo de* (in English).'
  ],
  table: {head: ['Particle', 'Job', 'Example'], rows: [
    ['wa|は', 'topic: as for…', 'Watashi wa…|私は…'],
    ['ga|が', 'subject; with suki, hoshii, dekiru, aru', 'Neko ga imasu.|猫がいます。'],
    ['o|を', 'object of an action', 'Mizu o nomimasu.|水を飲みます。'],
    ['ni|に', 'time; destination; where something is; to a person', 'San-ji ni eki ni ikimasu.|三時に駅に行きます。'],
    ['e|へ', 'towards (like ni for direction)', 'Nihon e ikimasu.|日本へ行きます。'],
    ['de|で', 'where an action happens; by means of', 'Densha de ikimasu.|電車で行きます。'],
    ['to|と', 'and (nouns); with (a person)', 'Tomodachi to ikimasu.|友達と行きます。'],
    ['mo|も', 'also, too (replaces wa/ga/o)', 'Watashi mo ikimasu.|私も行きます。'],
    ['no|の', '’s, of', 'Watashi no kaban|私のかばん'],
    ['kara / made|から / まで', 'from / until, as far as', 'Ku-ji kara go-ji made|九時から五時まで'],
    ['ka|か', 'question (end of sentence)', 'Ikimasu ka.|行きますか。']
  ]},
  examples: [
    ['Doyōbi ni tomodachi to Shibuya de eiga o mimasu.', '土曜日に友達と渋谷で映画を見ます。', 'On Saturday I’ll watch a film with a friend in Shibuya.'],
    ['Densha de kūkō ni ikimasu.', '電車で空港に行きます。', 'I’ll go to the airport by train.'],
    ['Ashita mo hatarakimasu.', '明日も働きます。', 'I work tomorrow too.'],
    ['Ku-ji kara go-ji made hatarakimasu.', '九時から五時まで働きます。', 'I work from nine to five.']
  ],
  casual: [['Kōhī o nomimasu ka.', 'Kōhī nomu?', 'Casual speech drops *o*, *wa* and *ga* freely, never *ni*, *de* or *to*.']],
  tips: ['If unsure, put the time first and the verb last; the rest can be in any order.']
},
{
  id: 'suki', title: 'Likes, skills and understanding: X ga suki desu', lesson: 16,
  formula: ['X *ga suki desu*.', 'I like X.'],
  gist: 'Some “feeling” words take *ga* for the thing liked, wanted, understood or can be done.',
  body: [
    'In Japanese, “like” is a describing word (*suki* = liked) rather than a verb. So you say “X is liked”: *Sushi ga suki desu*.',
    'The same *ga* goes with *kirai* (dislike), *daisuki* (love), *jōzu* (good at), *heta* (bad at), *hoshii* (want), *wakarimasu* (understand) and *dekimasu* (can).',
    'Negatives: *suki ja nai desu* (I don’t like it). To soften: *amari suki ja nai desu* (I don’t really like it). *kirai desu* is strong.',
    'Asking: *Nani ga suki desu ka* (What do you like?), *Donna ongaku ga suki desu ka* (What kind of music do you like?).'
  ],
  examples: [
    ['Rāmen ga daisuki desu.', 'ラーメンが大好きです。', 'I love ramen.'],
    ['Sakana wa amari suki ja nai desu.', '魚はあまり好きじゃないです。', 'I don’t really like fish.'],
    ['Nihon no eiga ga suki desu.', '日本の映画が好きです。', 'I like Japanese films.'],
    ['Eigo ga wakarimasu ka.', '英語がわかりますか。', 'Do you understand English?']
  ],
  casual: [['Suki desu.', 'Suki. / Suki da yo.', '*Suki da yo* to a person is a love confession!']],
  tips: ['To like doing something: verb + *no ga suki desu*: *Ryōri suru no ga suki desu* (I like cooking).']
},
{
  id: 'adj', title: 'Describing things: adjectives', lesson: 17,
  formula: ['X *wa* adjective *desu*. / adjective + noun', 'X is … / a … thing'],
  gist: 'Two kinds of adjective: -i adjectives change their ending; na-adjectives work like nouns.',
  body: [
    '**i-adjectives** end in -i (*takai, oishii, samui*). They change their own ending for negative and past: *takai → takakunai* (not expensive) → *takakatta* (was expensive). Then add *desu* to stay polite.',
    '**na-adjectives** (*kirei, shizuka, benri, genki*) behave like nouns: they use *ja nai desu, deshita*. Before a noun they add *na*: *shizuka na heya* (a quiet room).',
    'Watch out: *kirei* and *kirai* end in -i but are na-adjectives. *ii* (good) is irregular: *yokunai, yokatta*.',
    'Before a noun, i-adjectives need nothing: *takai kuruma* (an expensive car), *oishii rāmen*.'
  ],
  table: {head: ['', 'i-adjective: takai', 'na-adjective: shizuka', 'irregular: ii'], rows: [
    ['is', 'takai desu|高いです', 'shizuka desu|静かです', 'ii desu|いいです'],
    ['is not', 'takakunai desu|高くないです', 'shizuka ja nai desu|静かじゃないです', 'yokunai desu|よくないです'],
    ['was', 'takakatta desu|高かったです', 'shizuka deshita|静かでした', 'yokatta desu|よかったです'],
    ['was not', 'takakunakatta desu|高くなかったです', 'shizuka ja nakatta desu|静かじゃなかったです', 'yokunakatta desu|よくなかったです'],
    ['+ noun', 'takai hoteru|高いホテル', 'shizuka na hoteru|静かなホテル', 'ii hoteru|いいホテル']
  ]},
  examples: [
    ['Kono rāmen wa totemo oishii desu.', 'このラーメンはとてもおいしいです。', 'This ramen is very tasty.'],
    ['Kyō wa samukunai desu.', '今日は寒くないです。', 'It isn’t cold today.'],
    ['Kyōto wa kirei deshita.', '京都はきれいでした。', 'Kyoto was beautiful.'],
    ['Shizuka na resutoran ga ii desu.', '静かなレストランがいいです。', 'A quiet restaurant would be good.']
  ],
  casual: [['Oishii desu!', 'Oishii! / Umai!', 'Casual just drops *desu*. For na-adjectives: *Kirei!* or *Kirei da ne*.']],
  tips: ['Small, natural reactions: *Oishii!*, *Samui!*, *Kirei!*, *Takai!* — said on their own, they are perfectly normal.']
},
{
  id: 'tai', title: 'I want (a thing) / I want to (do)', lesson: 19,
  formula: ['X *ga hoshii desu*. / (X *o*) verb-*tai desu*.', 'I want X. / I want to …'],
  gist: '*hoshii* for things; verb stem + *tai* for actions.',
  body: [
    '**Wanting a thing**: *X ga hoshii desu* (I want X). *hoshii* is an i-adjective: *hoshikunai* (don’t want), *hoshikatta* (wanted).',
    '**Wanting to do**: take the -masu form, drop *-masu*, add *-tai desu*: *tabemasu → tabetai desu* (I want to eat), *ikimasu → ikitai desu*. -tai also conjugates like an i-adjective: *ikitakunai desu* (I don’t want to go).',
    'Use these for yourself. Asking “Do you want to…?” with *-tai desu ka* is fine with friends, but to invite someone *-masen ka* (lesson 25) is more polite.',
    'In shops and restaurants, a direct “I want” sounds blunt. *X o kudasai*, *X ni shimasu* (I’ll have X) or *X o onegaishimasu* are better there. A soft and very natural way to start a request: *Eki ni ikitai n desu ga…* (I’d like to get to the station, but…).'
  ],
  examples: [
    ['Atarashii sumaho ga hoshii desu.', '新しいスマホがほしいです。', 'I want a new smartphone.'],
    ['Fuji-san ni ikitai desu.', '富士山に行きたいです。', 'I want to go to Mount Fuji.'],
    ['Nani ga tabetai desu ka.', '何が食べたいですか。', 'What do you want to eat?', 'With -tai, *o* can become *ga*. Both are correct.'],
    ['Kyō wa nomitakunai desu.', '今日は飲みたくないです。', 'I don’t want to drink today.'],
    ['Asakusa ni ikitai n desu ga…', '浅草に行きたいんですが…', 'I’d like to go to Asakusa… (could you help?)']
  ],
  casual: [['Ikitai desu.', 'Ikitai!', 'Casual just drops *desu*.']],
  tips: ['*-tai n desu ga…* trailing off politely is how Japanese people ask strangers for help.']
},
{
  id: 'te', title: 'The te-form: please do …', lesson: 20,
  formula: ['verb-*te kudasai*. / verb-*naide kudasai*.', 'Please do … / Please don’t …'],
  gist: 'The te-form is the joining form of a verb. + *kudasai* makes a polite request.',
  body: [
    'The **te-form** is the most useful verb form after -masu. It makes requests (*-te kudasai*), ongoing actions (*-te imasu*), permission (*-te mo ii*) and joins sentences.',
    '**ru-verbs**: drop -ru, add -te: *taberu → tabete*, *miseru → misete*.',
    '**u-verbs** depend on the last sound: -u, -tsu, -ru → **-tte** (*kau → katte*, *matsu → matte*, *kaeru → kaette*); -mu, -bu, -nu → **-nde** (*nomu → nonde*, *asobu → asonde*); -ku → **-ite** (*kaku → kaite*); -gu → **-ide** (*oyogu → oyoide*); -su → **-shite** (*hanasu → hanashite*).',
    '**Irregular**: *suru → shite*, *kuru → kite*, and *iku → itte*.',
    '“Please don’t”: plain negative + *-de kudasai*: *tabenai → tabenaide kudasai*, *iwanai → iwanaide kudasai*.'
  ],
  table: {head: ['Ending', 'Example', 'te-form'], rows: [
    ['-ru (ru-verb)', 'taberu|食べる', 'tabete|食べて'],
    ['-u, -tsu, -ru', 'kau, matsu, kaeru|買う、待つ、帰る', 'katte, matte, kaette|買って、待って、帰って'],
    ['-mu, -bu, -nu', 'nomu, asobu|飲む、遊ぶ', 'nonde, asonde|飲んで、遊んで'],
    ['-ku / -gu', 'kaku, oyogu|書く、泳ぐ', 'kaite, oyoide|書いて、泳いで'],
    ['-su', 'hanasu|話す', 'hanashite|話して'],
    ['irregular', 'suru, kuru, iku|する、来る、行く', 'shite, kite, itte|して、来て、行って']
  ]},
  examples: [
    ['Chotto matte kudasai.', 'ちょっと待ってください。', 'Please wait a moment.'],
    ['Mō ichido itte kudasai.', 'もう一度言ってください。', 'Please say it again.'],
    ['Yukkuri hanashite kudasai.', 'ゆっくり話してください。', 'Please speak slowly.'],
    ['Koko ni kaite kudasai.', 'ここに書いてください。', 'Please write it here.'],
    ['Wasabi o irenaide kudasai.', 'わさびを入れないでください。', 'Please don’t put wasabi in.']
  ],
  casual: [['Matte kudasai.', 'Matte!', 'With friends, the bare te-form is a request. *Chotto matte* = wait a sec.']],
  tips: ['Even softer and very polite: *-te moraemasu ka* (could you…?) and *-te itadakemasen ka* (would you mind…?). You will hear these often.']
},
{
  id: 'teiru', title: 'I am doing: -te imasu', lesson: 22,
  formula: ['verb-*te imasu*.', 'I am …-ing / I am in the state of …'],
  gist: 'te-form + *imasu* = an action in progress, a habit, or a lasting state.',
  body: [
    '**Ongoing action**: *Ima tabete imasu* (I’m eating now). *Ame ga futte imasu* (It’s raining).',
    '**Lasting state** from a past change: *Kekkon shite imasu* (I’m married, literally “I have married and am in that state”), *Tōkyō ni sunde imasu* (I live in Tokyo), *Shitte imasu* (I know).',
    '**Habit or job**: *Ginkō de hataraite imasu* (I work at a bank).',
    'In speech the *i* often drops: *tabete masu*, casual *tabeteru*.'
  ],
  examples: [
    ['Ima nani o shite imasu ka.', '今何をしていますか。', 'What are you doing now?'],
    ['Nihongo o benkyō shite imasu.', '日本語を勉強しています。', 'I’m studying Japanese.'],
    ['Rondon ni sunde imasu.', 'ロンドンに住んでいます。', 'I live in London.'],
    ['Kekkon shite imasu ka.', '結婚していますか。', 'Are you married?'],
    ['Sumimasen, shirimasen.', 'すみません、知りません。', 'Sorry, I don’t know.', 'Negative of *shitte imasu* is *shirimasen*.']
  ],
  casual: [['Nani o shite imasu ka.', 'Nani shiteru?', 'A very common casual opener in chat: “What are you up to?”']],
  tips: ['“Looking for…” in shops: *X o sagashite imasu*.']
},
{
  id: 'temoii', title: 'May I? Must not. Must.', lesson: 23,
  formula: ['verb-*te mo ii desu ka*.', 'May I …?'],
  gist: 'Permission with *-te mo ii*, rules with *-te wa ikemasen / dame*, obligation with *-nai to ikemasen*.',
  body: [
    '**Asking permission**: te-form + *mo ii desu ka* (literally “even if I do it, is it good?”): *Shashin o totte mo ii desu ka* (May I take a photo?). Answers: *Hai, dōzo* (Yes, go ahead) or *Sumimasen, chotto…* (Sorry, it’s a bit…).',
    '**Not allowed**: te-form + *wa ikemasen* (formal) or *wa dame desu* (everyday). Signs and staff often say *X wa go-enryo kudasai* (please refrain from X) — very polite, but it means no.',
    '**Must**: negative plain form minus -i + *-kereba narimasen* is the textbook form. In speech, the easier *-nai to ikemasen* is common: *Ikanai to ikemasen* (I have to go). Casual: *ikanakya* (gotta go).',
    '**Need**: *X ga hitsuyō desu* (X is necessary), or with things, *X ga irimasu* (I need X).'
  ],
  examples: [
    ['Koko ni suwatte mo ii desu ka.', 'ここに座ってもいいですか。', 'May I sit here?'],
    ['Kādo de haratte mo ii desu ka.', 'カードで払ってもいいですか。', 'Can I pay by card?'],
    ['Koko de tabako o sutte wa ikemasen.', 'ここでたばこを吸ってはいけません。', 'You must not smoke here.'],
    ['Mō kaeranai to ikemasen.', 'もう帰らないといけません。', 'I have to go home now.'],
    ['Pasupōto ga hitsuyō desu.', 'パスポートが必要です。', 'A passport is required.']
  ],
  casual: [['Ii desu ka.', 'Ii?', 'Casual: *Kore tsukatte mo ii?* (Can I use this?). Answer: *Ii yo* (Sure).']],
  tips: ['Plain negative: ru-verbs drop -ru + nai (*tabenai*); u-verbs change -u to -a + nai (*ikanai*, *kawanai*); *shinai*, *konai*.']
},
{
  id: 'dekiru', title: 'I can: dekimasu', lesson: 24,
  formula: ['X *ga dekimasu*. / verb (plain) + *koto ga dekimasu*.', 'I can (do) X.'],
  gist: '*dekimasu* means “can”. Attach it to a noun with *ga*, or to a verb with *koto ga*.',
  body: [
    'With an activity noun: *Nihongo ga dekimasu* (I can speak Japanese), *Ryōri ga dekimasu* (I can cook), *Kādo ga dekimasu ka* (Can I use a card?).',
    'With a verb: dictionary form + *koto ga dekimasu*: *Hashi de taberu koto ga dekimasu* (I can eat with chopsticks).',
    'Japanese people more often use the **potential form**: ru-verbs → *-rareru* (*taberareru*), u-verbs → -e + ru (*hanaseru*, *yomeru*, *ikeru*). Polite: *hanasemasu, taberaremasu*. You don’t need to make these yet; just recognise them: *Eigo o hanasemasu ka* (Can you speak English?), *Kore wa taberaremasen* (I can’t eat this).',
    'Modesty matters: add *sukoshi* (a little) or *mada heta desu* (I’m still bad at it).'
  ],
  examples: [
    ['Nihongo ga sukoshi dekimasu.', '日本語が少しできます。', 'I can speak a little Japanese.'],
    ['Kuruma o unten suru koto ga dekimasu.', '車を運転することができます。', 'I can drive a car.'],
    ['Kādo wa tsukaemasu ka.', 'カードは使えますか。', 'Can I use a card?', 'Potential of *tsukau*.'],
    ['Niku ga taberaremasen.', '肉が食べられません。', 'I can’t eat meat.'],
    ['Zenzen oyogemasen.', '全然泳げません。', 'I can’t swim at all.']
  ],
  casual: [['Dekimasu.', 'Dekiru. / Dekiru yo.', '']],
  tips: ['*dekimasu* also means “it will be ready”: *Ato go-fun de dekimasu* (It’ll be ready in five minutes).']
},
{
  id: 'masho', title: 'Let’s … / Would you like to …? / Shall I …?', lesson: 25,
  formula: ['verb-*masen ka*. / verb-*mashō*.', 'Won’t you…? / Let’s…'],
  gist: '*-masen ka* invites, *-mashō* agrees or proposes, *-mashō ka* offers.',
  body: [
    '**Inviting**: the negative question *-masen ka* (“won’t you…?”) is the polite way to invite: *Issho ni nomi ni ikimasen ka* (Would you like to go for a drink together?). It gives the other person room to say no.',
    '**Let’s**: *-mashō* (*Ikimashō!* = Let’s go!). Use it to accept an invitation or to suggest something already agreed.',
    '**Shall I / shall we?**: *-mashō ka*: *Shashin o torimashō ka* (Shall I take a photo for you?).',
    'Saying no politely: hesitate. *Sumimasen, ashita wa chotto…* (Sorry, tomorrow is a bit…). The unfinished sentence is the refusal; nobody expects a reason.',
    'Purpose of going: masu-stem + *ni ikimasu*: *nomi ni ikimasu* (go for a drink), *tabe ni ikimasu* (go to eat).'
  ],
  examples: [
    ['Kondo issho ni gohan o tabemasen ka.', '今度一緒にご飯を食べませんか。', 'Would you like to have dinner together sometime?'],
    ['Ii desu ne. Ikimashō!', 'いいですね。行きましょう！', 'Sounds good. Let’s go!'],
    ['Nan-ji ni aimashō ka.', '何時に会いましょうか。', 'What time shall we meet?'],
    ['Nimotsu o mochimashō ka.', '荷物を持ちましょうか。', 'Shall I carry your bags?'],
    ['Sumimasen, kyō wa chotto…', 'すみません、今日はちょっと…', 'Sorry, today is a bit… (no)']
  ],
  casual: [['Ikimasen ka. / Ikimashō.', 'Ikanai? / Ikō!', 'Casual invitations: plain negative with rising tone; “let’s” becomes -ō: *ikō, tabeyō, shiyō*.']],
  tips: ['Swapping contact details: *Rain (LINE) kōkan shimasen ka*.']
},
{
  id: 'casual', title: 'Casual speech: the plain forms', lesson: 26,
  formula: ['plain form (+ *yo / ne*)', 'Talking with friends'],
  gist: 'With friends, family and younger people, drop -masu and desu and use plain forms.',
  body: [
    '**When**: friends, partners, family, children, people clearly younger who use casual speech with you. **Not**: staff, strangers, older people, anyone at work above you. When unsure, stay polite. Switching to casual too early can feel presumptuous; when someone switches to casual with you, you can follow.',
    'Plain forms: *taberu / tabenai / tabeta / tabenakatta*. For nouns and na-adjectives *desu → da* (often dropped). i-adjectives drop *desu*: *oishii, oishikatta*.',
    'Casual speech also **drops particles** (*Kōhī nomu?*), uses rising tone instead of *ka* (*Iku?*), and adds *yo, ne, yo ne* a lot.',
    'Common casual words: *un* (yeah), *uun* (nah), *sō da ne* (right), *honto?* (really?), *sō nan da* (oh, I see), *ja ne / mata ne* (bye).',
    'Plain past of u-verbs follows the te-form pattern with -ta/-da: *nonde → nonda*, *itte → itta*, *katte → katta*.'
  ],
  table: {head: ['Polite', 'Casual', 'Meaning'], rows: [
    ['tabemasu|食べます', 'taberu|食べる', 'eat'], ['tabemasen|食べません', 'tabenai|食べない', 'don’t eat'],
    ['tabemashita|食べました', 'tabeta|食べた', 'ate'], ['tabemasen deshita|食べませんでした', 'tabenakatta|食べなかった', 'didn’t eat'],
    ['ikimasu|行きます', 'iku|行く', 'go'], ['ikimasen|行きません', 'ikanai|行かない', 'don’t go'], ['ikimashita|行きました', 'itta|行った', 'went'],
    ['shimasu / kimasu|します / 来ます', 'suru / kuru|する / 来る', 'do / come'], ['shimasen / kimasen|しません / 来ません', 'shinai / konai|しない / 来ない', 'don’t do / come'],
    ['desu|です', 'da (or nothing)|だ', 'is'], ['ja nai desu|じゃないです', 'ja nai|じゃない', 'is not'], ['deshita|でした', 'datta|だった', 'was']
  ]},
  examples: [
    ['Ashita hima?', '明日暇？', 'Free tomorrow?'],
    ['Un, hima da yo.', 'うん、暇だよ。', 'Yeah, I’m free.'],
    ['Mō tabeta?', 'もう食べた？', 'Have you eaten yet?'],
    ['Uun, mada.', 'ううん、まだ。', 'Nah, not yet.'],
    ['Ja, issho ni ikō!', 'じゃ、一緒に行こう！', 'Then let’s go together!']
  ],
  tips: ['Men’s and women’s casual speech differ a little (*boku/ore*, *-zo*, *-wa yo*), but the forms above are neutral and safe for anyone.', 'Inappropriate: *omae* (you), *mazui* about someone’s cooking, *ore* in polite company, and *yabai* at work.']
},
{
  id: 'kara', title: 'Because, but, and then: joining sentences', lesson: 27,
  formula: ['A *kara*, B. / A *kedo*, B. / A-*te*, B.', 'Because A, B. / A, but B. / A and then B.'],
  gist: '*kara* (because) and *kedo/ga* (but) attach to the end of the first sentence. The te-form chains actions.',
  body: [
    '**Because**: put *kara* after the reason: *Samui desu kara, uchi ni imasu* (Because it’s cold, I’ll stay home). Reason first, result second: the opposite of English “I’ll stay home because it’s cold”. Answering “why?”, just say the reason + *kara desu*: *Nihon ga suki da kara desu*.',
    '**But**: *kedo* (spoken) or *ga* (polite) after the first sentence: *Oishii desu kedo, takai desu* (It’s tasty but expensive). At the start of a sentence use *demo*.',
    '**And then**: the te-form joins actions in order: *Asa okite, kōhī o nonde, kaisha ni ikimasu* (I get up, drink coffee and go to work). The last verb sets the tense for all.',
    'Sentence starters: *soshite* (and), *sorekara* (after that), *demo* (but), *dakara* (so).',
    'Softening requests: a sentence ending in *…n desu kedo / n desu ga* hints “… so could you help?”: *Wi-Fi ga tsukaenai n desu kedo…* (The Wi-Fi isn’t working…).'
  ],
  examples: [
    ['Ame desu kara, takushī de ikimasu.', '雨ですから、タクシーで行きます。', 'It’s raining, so I’ll go by taxi.'],
    ['Nihongo wa muzukashii desu kedo, omoshiroi desu.', '日本語は難しいですけど、面白いです。', 'Japanese is difficult but interesting.'],
    ['Dōshite Nihon ni kimashita ka. — Anime ga suki da kara desu.', 'どうして日本に来ましたか。—アニメが好きだからです。', 'Why did you come to Japan? — Because I like anime.'],
    ['Shinjuku de kaimono shite, sorekara rāmen o tabemashita.', '新宿で買い物して、それからラーメンを食べました。', 'I shopped in Shinjuku and then ate ramen.']
  ],
  casual: [['… desu kara.', '… da kara. / … kara.', 'Casual: *Tsukareta kara, kaeru ne* (I’m tired, so I’ll head home).']],
  tips: ['With nouns and na-adjectives, casual “because” needs *da*: *ame da kara*.']
},
{
  id: 'yori', title: 'Comparing: more than, the most', lesson: 28,
  formula: ['A *wa* B *yori* adjective *desu*. / A *no hō ga* adjective *desu*.', 'A is more … than B.'],
  gist: 'Japanese adjectives don’t change for “-er” or “-est”. *yori* = than, *hō ga* = the … one, *ichiban* = most.',
  body: [
    '**More than**: *A wa B yori takai desu* (A is more expensive than B). The adjective itself stays the same.',
    '**Asking which**: *A to B to, dochira ga ii desu ka* (Between A and B, which is better?). Answer with *hō*: *A no hō ga ii desu* (A is better). Casual: *dotchi ga ii?*',
    '**The most**: *ichiban* + adjective: *Nani ga ichiban suki desu ka* (What do you like most?). With a group: *Nihon de ichiban takai yama* (the highest mountain in Japan).',
    '**The same**: *onaji*: *Onaji desu* (It’s the same).'
  ],
  examples: [
    ['Tōkyō wa Ōsaka yori ōkii desu.', '東京は大阪より大きいです。', 'Tokyo is bigger than Osaka.'],
    ['Kōhī to kōcha to, dochira ga suki desu ka.', 'コーヒーと紅茶と、どちらが好きですか。', 'Which do you like better, coffee or tea?'],
    ['Kōhī no hō ga suki desu.', 'コーヒーの方が好きです。', 'I like coffee better.'],
    ['Nihon no tabemono de, sushi ga ichiban suki desu.', '日本の食べ物で、寿司が一番好きです。', 'Of Japanese food, I like sushi the most.'],
    ['Densha no hō ga hayai desu yo.', '電車の方が早いですよ。', 'The train is faster, you know.']
  ],
  casual: [['Dochira ga ii desu ka.', 'Dotchi ga ii?', '']],
  tips: ['Shop staff may offer: *Kochira no hō ga yasui desu yo* (This one is cheaper).']
},
{
  id: 'omou', title: 'I think … / I have done …', lesson: 28,
  formula: ['plain form + *to omoimasu*. / verb-*ta koto ga arimasu*.', 'I think that … / I have (ever) …'],
  gist: 'Opinions with *to omoimasu*; life experience with the plain past + *koto ga arimasu*.',
  body: [
    '**Opinion**: put a plain sentence before *to omoimasu*: *Oishii to omoimasu* (I think it’s tasty), *Ame ga furu to omoimasu* (I think it will rain). With nouns and na-adjectives add *da*: *Kirei da to omoimasu*.',
    'Asking an opinion: *Dō omoimasu ka* (What do you think?). Softer statements of opinion are very Japanese; *to omoimasu* turns a blunt claim into a polite one.',
    '**Experience**: plain past (the ta-form) + *koto ga arimasu*: *Sushi o tabeta koto ga arimasu* (I have eaten sushi). Asking: *Nihon ni itta koto ga arimasu ka* (Have you ever been to Japan?). Never: *-ta koto ga arimasen*.',
    'The ta-form is the te-form with *a*: *tabete → tabeta*, *itte → itta*, *nonde → nonda*.'
  ],
  examples: [
    ['Kono eiga wa omoshiroi to omoimasu.', 'この映画は面白いと思います。', 'I think this film is interesting.'],
    ['Tabun daijōbu da to omoimasu.', '多分大丈夫だと思います。', 'I think it’ll probably be fine.'],
    ['Nihon wa dō omoimasu ka.', '日本はどう思いますか。', 'What do you think of Japan?'],
    ['Fuji-san ni nobotta koto ga arimasu ka.', '富士山に登ったことがありますか。', 'Have you ever climbed Mount Fuji?'],
    ['Iie, mada arimasen.', 'いいえ、まだありません。', 'No, not yet.']
  ],
  casual: [['… to omoimasu.', '… to omou. / … kana.', '*kana* at the end = “I wonder / maybe”: *Ame furu kana* (I wonder if it’ll rain).']],
  tips: ['Agreeing: *Watashi mo sō omoimasu* (I think so too).']
}
];
