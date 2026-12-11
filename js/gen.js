// Satz-Generator: baut ständig neue Aufgaben zu Zeitformen und if-Sätzen.
// Aufgabe: { sentence: "… ___ (verb) …", blanks: [[…], …], tense, topic, why, kind, sig }
// Im Satz markieren [eckige Klammern] Signalwörter (auf „Leicht“ hervorgehoben).

// ------------------------------------------------------------------ Verbformen
const IRR = {
  be: ['was', 'been'], have: ['had', 'had'], do: ['did', 'done'], go: ['went', 'gone'], eat: ['ate', 'eaten'], drink: ['drank', 'drunk'],
  write: ['wrote', 'written'], read: ['read', 'read'], buy: ['bought', 'bought'], take: ['took', 'taken'], make: ['made', 'made'],
  meet: ['met', 'met'], ride: ['rode', 'ridden'], see: ['saw', 'seen'], swim: ['swam', 'swum'], sing: ['sang', 'sung'],
  give: ['gave', 'given'], get: ['got', 'got'], find: ['found', 'found'], lose: ['lost', 'lost'], win: ['won', 'won'],
  forget: ['forgot', 'forgotten'], break: ['broke', 'broken'], speak: ['spoke', 'spoken'], send: ['sent', 'sent'], spend: ['spent', 'spent'],
  build: ['built', 'built'], teach: ['taught', 'taught'], catch: ['caught', 'caught'], leave: ['left', 'left'], run: ['ran', 'run'],
  sleep: ['slept', 'slept'], fly: ['flew', 'flown'], draw: ['drew', 'drawn'], wear: ['wore', 'worn'], sell: ['sold', 'sold'],
  tell: ['told', 'told'], know: ['knew', 'known'], begin: ['began', 'begun'], bring: ['brought', 'brought'], hear: ['heard', 'heard'],
  ring: ['rang', 'rung'], steal: ['stole', 'stolen'], feel: ['felt', 'felt'], let: ['let', 'let'], forgive: ['forgave', 'forgiven'], hurt: ['hurt', 'hurt'],
  become: ['became', 'become'], pay: ['paid', 'paid'], travel: ['travelled', 'travelled'], come: ['came', 'come'], feed: ['fed', 'fed'], drive: ['drove', 'driven'], grow: ['grew', 'grown'],
  climb: null, throw: ['threw', 'thrown'], fall: ['fell', 'fallen'], keep: ['kept', 'kept'], put: ['put', 'put'], cut: ['cut', 'cut']
};
const ING = { begin: 'beginning', forget: 'forgetting', be: 'being', die: 'dying', lie: 'lying', travel: 'travelling' };
const third = v => { if(v === 'have') return 'has'; if(v === 'be') return 'is'; if(/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es'; if(/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies'; return v + 's'; };
const dbl = v => /^[^aeiou]*[aeiou][bdgmnprt]$/.test(v);
const ing = v => { if(ING[v]) return ING[v]; if(/ie$/.test(v)) return v.slice(0, -2) + 'ying'; if(/[^e]e$/.test(v)) return v.slice(0, -1) + 'ing'; if(dbl(v)) return v + v.slice(-1) + 'ing'; return v + 'ing'; };
const past = v => { if(IRR[v]) return IRR[v][0]; if(/e$/.test(v)) return v + 'd'; if(/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied'; if(dbl(v)) return v + v.slice(-1) + 'ed'; return v + 'ed'; };
const pp = v => IRR[v] ? IRR[v][1] : past(v);
const be = (p, t) => t === 'past' ? (p === 1 || p === 3 ? 'was' : 'were') : (p === 1 ? 'am' : p === 3 ? 'is' : 'are');
const beNeg = (p, t) => t === 'past' ? (p === 1 || p === 3 ? "wasn't" : "weren't") : (p === 1 ? 'am not' : p === 3 ? "isn't" : "aren't");
const have = p => p === 3 ? 'has' : 'have';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export { third, ing, past, pp, be, beNeg, have, cap };

// ------------------------------------------------------------------ Bausteine
// p: 1 = I, 2 = you, 3 = he/she/it, 4 = we/they
const SUBJ = [
  { s: 'I', p: 1, pro: 'I', poss: 'my' }, { s: 'You', p: 2, pro: 'you', poss: 'your' }, { s: 'He', p: 3, pro: 'he', poss: 'his' },
  { s: 'She', p: 3, pro: 'she', poss: 'her' }, { s: 'We', p: 4, pro: 'we', poss: 'our' }, { s: 'They', p: 4, pro: 'they', poss: 'their' },
  { s: 'Tom', p: 3, pro: 'he', poss: 'his' }, { s: 'Emma', p: 3, pro: 'she', poss: 'her' }, { s: 'Jonas', p: 3, pro: 'he', poss: 'his' },
  { s: 'Mia', p: 3, pro: 'she', poss: 'her' }, { s: 'My sister', p: 3, pro: 'she', poss: 'her' }, { s: 'My brother', p: 3, pro: 'he', poss: 'his' },
  { s: 'My parents', p: 4, pro: 'they', poss: 'their' }, { s: 'Lisa and Ben', p: 4, pro: 'they', poss: 'their' }, { s: 'Grandpa', p: 3, pro: 'he', poss: 'his' },
  { s: 'Mrs Miller', p: 3, pro: 'she', poss: 'her' }, { s: 'Our neighbours', p: 4, pro: 'they', poss: 'their' }, { s: 'The twins', p: 4, pro: 'they', poss: 'their' },
  { s: 'My best friend and I', p: 4, pro: 'we', poss: 'our' }, { s: 'Mr Brown', p: 3, pro: 'he', poss: 'his' }
];
// Verb, Ergänzungen, Art: d = kann dauern (Verlaufsformen), p = punktuell (keine Verlaufsform)
const VERBS = [
  ['play', ['football', 'the piano', 'chess', 'computer games', 'tennis with {poss} cousin', 'cards'], 'd'],
  ['watch', ['a film', 'the news', 'a documentary about sharks', 'the match on TV'], 'd'],
  ['eat', ['breakfast', 'pizza', 'lunch in the canteen', 'an ice cream'], 'd'],
  ['drink', ['a cup of tea', 'hot chocolate', 'orange juice'], 'd'],
  ['write', ['an email', 'a story', 'a postcard to {poss} grandma', 'a blog post'], 'd'],
  ['read', ['a book', 'the newspaper', 'a comic', 'a long article about space'], 'd'],
  ['visit', ['{poss} grandparents', 'the museum', 'London', 'an old castle'], ''],
  ['buy', ['some bread', 'a new jacket', 'concert tickets', 'fresh vegetables at the market'], ''],
  ['cook', ['dinner', 'spaghetti', 'a vegetable curry'], 'd'],
  ['clean', ['the kitchen', 'the bathroom', 'the car', '{poss} bike'], 'd'],
  ['ride', ['a horse', '{poss} bike to school'], 'd'],
  ['meet', ['{poss} friends', 'the new neighbours', '{poss} cousins in town'], ''],
  ['learn', ['English', 'the new words', 'a poem by heart'], 'd'],
  ['make', ['a cake', 'sandwiches', 'a short video', 'pancakes'], 'd'],
  ['take', ['the bus', 'photos of the lake', 'the dog for a walk'], ''],
  ['listen to', ['music', 'the radio', 'a podcast'], 'd'],
  ['go', ['to school', 'to the cinema', 'swimming', 'shopping', 'to the gym'], ''],
  ['tidy', ['{poss} room', 'the garage'], 'd'],
  ['study', ['for the test', 'history', 'for the exams'], 'd'],
  ['help', ['the neighbours', '{poss} dad in the garden'], 'd'],
  ['swim', ['in the lake', 'in the sea'], 'd'],
  ['send', ['a message', 'a postcard'], ''],
  ['sing', ['a song', 'in the school choir'], 'd'],
  ['draw', ['a picture', 'a map of the town'], 'd'],
  ['wash', ['the dishes', 'the car'], 'd'],
  ['phone', ['{poss} grandpa', 'the doctor'], ''],
  ['fly', ['to Spain', 'to New York'], ''],
  ['carry', ['the heavy bags', 'the boxes upstairs'], 'd'],
  ['plan', ['a trip to the coast', 'a surprise party'], 'd'],
  ['paint', ['the fence', 'the kitchen walls'], 'd'],
  ['work', ['in the garden', 'on a school project'], 'd'],
  ['wait', ['for the bus', 'for {poss} pizza'], 'd'],
  ['build', ['a treehouse', 'a sandcastle'], 'd'],
  ['repair', ['the bike', 'the old radio'], 'd'],
  ['bake', ['bread', 'cookies'], 'd'],
  ['wear', ['a blue jacket', '{poss} new trainers'], 'd'],
  ['run', ['in the park', 'along the river'], 'd'],
  ['drive', ['to work', 'the van'], 'd'],
  ['speak', ['English', 'to the head teacher'], 'd'],
  ['climb', ['a tree', 'the hill behind the school'], 'd'],
  ['feed', ['the cat', 'the ducks'], ''],
  ['grow', ['tomatoes', 'vegetables in the garden'], 'd'],
  ['lose', ['{poss} keys', 'the match'], 'p'],
  ['find', ['a wallet', '{poss} old diary'], 'p'],
  ['break', ['a glass', 'the window'], 'p'],
  ['forget', ['{poss} homework', 'Mum\'s birthday'], 'p'],
  ['win', ['the match', 'a prize'], 'p'],
  ['catch', ['the train', 'a big fish'], 'p'],
  ['sell', ['{poss} old bike', 'lemonade'], ''],
  ['teach', ['the children a song', 'maths'], 'd'],
  ['bring', ['a cake', 'the dog'], ''],
  ['practise', ['the piano', 'for the concert', 'penalties'], 'd'],
  ['revise', ['for the maths test', 'the new vocabulary'], 'd'],
  ['train', ['for the marathon', 'with the team'], 'd'],
  ['explore', ['the old town', 'the forest'], 'd'],
  ['hike', ['in the mountains', 'along the coast'], 'd'],
  ['score', ['a goal', 'two points'], 'p'],
  ['borrow', ['a book from the library', '{poss} sister\'s bike'], ''],
  ['organise', ['a school party', 'a bake sale'], 'd'],
  ['rehearse', ['for the school play', 'the song'], 'd'],
  ['film', ['a video for {poss} channel', 'the concert'], 'd'],
  ['decorate', ['the classroom', '{poss} room'], 'd'],
  ['chat', ['with {poss} friends online', 'with the neighbours'], 'd']
];
// Lebenserfahrungen (ever / never … before)
const EXP = [['ride', 'a horse'], ['eat', 'sushi'], ['see', 'a whale'], ['fly', 'in a helicopter'], ['visit', 'New York'], ['swim', 'in the ocean'],
  ['climb', 'a mountain'], ['meet', 'a famous person'], ['win', 'a prize'], ['break', '{poss} arm'], ['sing', 'on a stage'], ['play', 'golf'],
  ['cook', 'a three-course meal'], ['see', 'snow in April'], ['lose', '{poss} passport'], ['drive', 'a tractor'], ['build', 'a snowman'], ['write', 'a poem']];
// Pflichten und Freizeit für Sätze mit zwei Handlungen
const CHORE = [['do', '{poss} homework'], ['tidy', '{poss} room'], ['clean', 'the kitchen'], ['wash', 'the dishes'], ['finish', '{poss} project'],
  ['write', '{poss} essay'], ['feed', 'the cat'], ['pack', '{poss} bag'], ['take', 'the rubbish out']];
const FUN = [['go', 'to bed'], ['watch', 'a film'], ['phone', '{poss} grandma'], ['meet', '{poss} friends'], ['go', 'swimming'], ['play', 'computer games'],
  ['read', 'a comic'], ['listen to', 'music'], ['have', 'a pizza'], ['go', 'for a walk']];
// Vermutungen über die Zukunft
const FUT = [['win', 'the match'], ['pass', 'the exam'], ['like', 'the new teacher'], ['find', '{poss} keys'], ['enjoy', 'the trip'], ['get', 'a good mark'],
  ['be', 'late'], ['live', 'on Mars'], ['become', 'a doctor'], ['learn', 'to drive'], ['need', 'help with the project'], ['have', 'a great time'],
  ['remember', 'the answer'], ['visit', 'us again'], ['travel', 'around the world'], ['get', 'the job']];
// Gewohnheiten und was heute anders ist
const HAB = [['play', 'football'], ['go', 'swimming'], ['read', 'comics'], ['watch', 'TV'], ['ride', '{poss} bike'], ['meet', '{poss} friends'],
  ['walk', 'the dog'], ['play', 'the piano'], ['go', 'to the gym'], ['listen to', 'music']];
const TODAY = [['tidy', '{poss} room'], ['clean', 'the kitchen'], ['help', '{poss} grandma'], ['study', 'for a test'], ['wash', 'the car'],
  ['paint', 'the fence'], ['wait', 'for the plumber'], ['bake', 'a cake for the party']];
// anstrengend (… so I'm tired)
const TIRING = [['work', 'in the garden'], ['study', 'for the exams'], ['carry', 'heavy boxes'], ['run', 'in the park'], ['clean', 'the house'],
  ['paint', 'the fence'], ['help', '{poss} dad in the garden'], ['play', 'tennis'], ['tidy', 'the garage'], ['swim', 'in the lake']];
// Ereignisse, die eine Handlung unterbrechen
const EVENT = [['the phone', 'ring', ''], ['it', 'start', 'to rain'], ['the lights', 'go', 'out'], ['somebody', 'knock', 'at the door'],
  ['the teacher', 'come', 'into the room'], ['a dog', 'start', 'to bark'], ['the fire alarm', 'go', 'off'], ['the doorbell', 'ring', '']];
const BEFORE = [['the guests', 'arrive', ''], ['the film', 'start', ''], ['the bus', 'come', ''], ['the lesson', 'begin', ''], ['our parents', 'get', 'home'], ['the shop', 'close', '']];

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

// ------------------------------------------------------------------ Zeitformen
// form(v, p, kind) → { a: Antwortgruppen für die Lücken, show: Anzeige }
// kind: aff = Aussage, neg = Verneinung, q = Frage (zwei Lücken: Hilfsverb + Verb)
const F = {
  'simple-present': {
    aff: (v, p) => [[p === 3 ? third(v) : v]],
    neg: (v, p) => [[`${p === 3 ? "doesn't" : "don't"} ${v}`]],
    q: (v, p) => [[p === 3 ? 'does' : 'do'], [v]] },
  'present-progressive': {
    aff: (v, p) => [[`${be(p)} ${ing(v)}`]],
    neg: (v, p) => [[`${beNeg(p)} ${ing(v)}`]],
    q: (v, p) => [[be(p)], [ing(v)]] },
  'simple-past': {
    aff: v => [[past(v)]],
    neg: v => [[`didn't ${v}`]],
    q: v => [['did'], [v]] },
  'past-progressive': {
    aff: (v, p) => [[`${be(p, 'past')} ${ing(v)}`]],
    neg: (v, p) => [[`${beNeg(p, 'past')} ${ing(v)}`]],
    q: (v, p) => [[be(p, 'past')], [ing(v)]] },
  'present-perfect': {
    aff: (v, p) => [[`${have(p)} ${pp(v)}`]],
    neg: (v, p) => [[`${have(p)}n't ${pp(v)}`]],
    q: (v, p) => [[have(p)], [pp(v)]],
    split: (v, p) => [[have(p)], [pp(v)]] },
  'past-perfect': {
    aff: v => [[`had ${pp(v)}`]],
    neg: v => [[`hadn't ${pp(v)}`]],
    q: v => [['had'], [pp(v)]],
    split: v => [['had'], [pp(v)]] },
  'present-perfect-progressive': {
    aff: (v, p) => [[`${have(p)} been ${ing(v)}`]],
    neg: (v, p) => [[`${have(p)}n't been ${ing(v)}`]],
    q: (v, p) => [[have(p)], [`been ${ing(v)}`]] },
  'will-future': {
    aff: (v, p) => [[`will ${v}`, `${be(p)} going to ${v}`]],
    neg: (v, p) => [[`won't ${v}`, `${beNeg(p)} going to ${v}`]],
    q: v => [['will'], [v]] },
  'going-to': {
    aff: (v, p) => [[`${be(p)} going to ${v}`, `${be(p)} ${ing(v)}`]],
    neg: (v, p) => [[`${beNeg(p)} going to ${v}`, `${beNeg(p)} ${ing(v)}`]],
    q: (v, p) => [[be(p)], [`going to ${v}`, ing(v)]] },
  'future-progressive': {
    aff: v => [[`will be ${ing(v)}`]],
    neg: v => [[`won't be ${ing(v)}`]],
    q: v => [['will'], [`be ${ing(v)}`]] },
  'future-perfect': {
    aff: v => [[`will have ${pp(v)}`]],
    neg: v => [[`won't have ${pp(v)}`]],
    q: v => [['will'], [`have ${pp(v)}`]] }
};

// Satzmuster: {S} Subjekt, {s} Subjekt im Satz, {pro} Pronomen, {poss} Possessiv, {V} Lücke mit Verb, {Q} Hilfsverb-Lücke,
// {A} Hilfsverb-Lücke vor Adverb (dann {V} = Partizip), {C} Ergänzung, {have}/{be} passend zum Pronomen.
// Präfix exp| / dur| wählt die Verbgruppe (Erfahrungen / nur Verben, die dauern können).
export const TENSES = {
  'simple-present': { name: 'Simple Present', group: 'Gegenwart', topic: 'simple-present', why: 'Gewohnheit, Regelmäßigkeit oder Fakt – Signalwörter wie every, usually, often',
    aff: ['{S} {V} {C} [every weekend].', '{S} [usually] {V} {C} after school.', '{S} {V} {C} [twice a week].', '[On Saturdays] {s} [always] {V} {C}.', '{S} [often] {V} {C} in the evening.', '[Every summer] {s} {V} {C}.', '{S} [sometimes] {V} {C} with {poss} friends.'],
    neg: ['{S} {V} {C} [on Sundays].', '{S} {V} {C} [very often].', '{S} {V} {C} [during the week].'],
    q: ['{Q} {s} {V} {C} [every weekend]?', '{Q} {s} [often] {V} {C}?', '[How often] {Q} {s} {V} {C}?', 'hab|Where {Q} {s} [usually] {V} {C}?', 'hab|When {Q} {s} [normally] {V} {C}?', 'hab|Why {Q} {s} [always] {V} {C} on Fridays?'] },
  'present-progressive': { name: 'Present Progressive', group: 'Gegenwart', topic: 'present-progressive', why: 'passiert genau jetzt oder gerade in dieser Zeit – Signalwörter wie now, at the moment, Look!',
    aff: ['dur|[Look!] {S} {V} {C}.', 'dur|{S} {V} {C} [at the moment].', 'dur|{S} {V} {C} [right now].', 'dur|{S} {V} {C} [now], so {pro} can\'t come to the phone.', 'dur|[This week] {s} {V} {C} every afternoon.'],
    neg: ['dur|{S} {V} {C} [at the moment].', 'dur|{S} {V} {C} [right now] – {pro} {be} busy with something else.'],
    q: ['dur|{Q} {s} {V} {C} [right now]?', 'dur|Why {Q} {s} {V} {C} [at the moment]?'] },
  'simple-past': { name: 'Simple Past', group: 'Vergangenheit', topic: 'simple-past', why: 'abgeschlossen, mit Zeitpunkt in der Vergangenheit – yesterday, last …, ago, in 2019',
    aff: ['{S} {V} {C} [yesterday].', '{S} {V} {C} [last weekend].', '[Two days ago] {s} {V} {C}.', '[In 2019] {s} {V} {C}.', '[Last summer] {s} {V} {C}.', '{S} {V} {C} [the day before yesterday].'],
    neg: ['{S} {V} {C} [yesterday].', '{S} {V} {C} [last week].'],
    q: ['{Q} {s} {V} {C} [last weekend]?', '{Q} {s} {V} {C} [yesterday]?', 'Why {Q} {s} {V} {C} [last night]?', 'When {Q} {s} [last] {V} {C}?'] },
  'past-progressive': { name: 'Past Progressive', group: 'Vergangenheit', topic: 'past-progressive', why: 'war zu einem Zeitpunkt in der Vergangenheit gerade im Gange',
    aff: ['dur|[At eight o\'clock last night] {s} {V} {C}.', 'dur|[This time yesterday] {s} {V} {C}.', 'dur|[At 5 p.m. yesterday] {s} {V} {C}.'],
    neg: ['dur|[At nine o\'clock yesterday] {s} {V} {C}.'],
    q: ['dur|{Q} {s} {V} {C} [at seven o\'clock last night]?', 'dur|What {Q} {s} {V} [this time yesterday]?|0'] },
  'present-perfect': { name: 'Present Perfect', group: 'Gegenwart', topic: 'present-perfect', why: 'Ergebnis oder Erfahrung bis jetzt, ohne genauen Zeitpunkt – already, just, never, ever, yet',
    aff: ['chore|{S} {A} [already] {V} {C}.', 'chore|{S} {A} [just] {V} {C}.', 'exp|{S} {A} [never] {V} {C} [before].', '{S} {V} {C} [three times this year].', 'exp|{S} {V} {C} [twice] in {poss} life.'],
    neg: ['chore|{S} {V} {C} [yet].', 'exp|{S} {V} {C} [so far].'],
    q: ['exp|{Q} {s} [ever] {V} {C}?', 'chore|{Q} {s} {V} {C} [yet]?', '[How often] {Q} {s} {V} {C} [this month]?', 'chore|Why {Q} {s} [already] {V} {C}?'] },
  'past-perfect': { name: 'Past Perfect', group: 'Vergangenheit', topic: 'past-perfect', why: 'noch früher als eine andere Handlung in der Vergangenheit',
    aff: ['chore|[By the time the guests arrived], {s} {V} {C}.', 'chore|[When Mum got home], {s} {A} [already] {V} {C}.', 'chore|[By ten o\'clock] {s} {A} [already] {V} {C}.', 'exp|{S} {A} [never] {V} {C} [before] that trip.'],
    neg: ['chore|[When the bus arrived], {s} {V} {C} [yet].', 'exp|{S} {V} {C} [before] that day.'],
    q: ['chore|{Q} {s} {V} {C} [before the party started]?', 'chore|{Q} {s} [already] {V} {C} [when Dad came home]?'] },
  'present-perfect-progressive': { name: 'Present Perfect Progressive', group: 'Gegenwart', topic: 'present-perfect-progressive', why: 'hat in der Vergangenheit angefangen und dauert bis jetzt – for, since, all morning',
    aff: ['dur|{S} {V} {C} [for two hours].', 'dur|{S} {V} {C} [since nine o\'clock].', 'dur|{S} {V} {C} [all morning].', 'dur|{S} {V} {C} [for ages].'],
    neg: ['dur|{S} {V} {C} [for very long].'],
    q: ['dur|[How long] {Q} {s} {V} {C}?', 'dur|{Q} {s} {V} {C} [all afternoon]?', 'dur|Why {Q} {s} {V} {C} [since this morning]?'] },
  'will-future': { name: 'will-Future', group: 'Zukunft', topic: 'will-future', why: 'Vermutung oder Vorhersage – I think, maybe, probably, I\'m sure',
    aff: ['fut|[I think] {s} {V} {C}.', 'fut|[Maybe] {s} {V} {C} [next year].', 'fut|[I\'m sure] {s} {V} {C}.', 'fut|[I hope] {s} {V} {C}.'],
    neg: ['fut|[I\'m afraid] {s} {V} {C}.', 'fut|{S} [probably] {V} {C}.'],
    q: ['fut|{Q} {s} {V} {C}, [do you think]?', 'fut|[Do you think] {s} {V} {C}?|1'] },
  'going-to': { name: 'going to-Future', group: 'Zukunft', topic: 'going-to-future', why: 'Plan oder feste Absicht – schon entschieden',
    aff: ['{S} {V} {C} [next Saturday] – [it\'s all planned].', '[Tomorrow] {s} {V} {C} – {pro} {have} [already decided].', '[Next summer] {s} {V} {C}. [That\'s the plan.]'],
    neg: ['{S} {V} {C} [this weekend] – [{pro} {have} changed the plan].'],
    q: ['{Q} {s} {V} {C} [this weekend]?', 'When {Q} {s} {V} {C}?', 'Why {Q} {s} {V} {C} [tomorrow]?'] },
  'future-progressive': { name: 'Future Progressive', group: 'Zukunft', topic: 'future-advanced', why: 'wird zu einem Zeitpunkt in der Zukunft gerade im Gange sein',
    aff: ['dur|[This time tomorrow] {s} {V} {C}.', 'dur|[At eight o\'clock tonight] {s} {V} {C}.', 'dur|[This time next week] {s} {V} {C}.'],
    neg: ['dur|[At ten tomorrow] {s} {V} {C} – call later.'],
    q: ['dur|{Q} {s} {V} {C} [at seven tonight]?'] },
  'future-perfect': { name: 'Future Perfect', group: 'Zukunft', topic: 'future-advanced', why: 'wird bis zu einem Zeitpunkt in der Zukunft abgeschlossen sein – by …',
    aff: ['chore|[By Friday] {s} {V} {C}.', 'chore|[By the time you arrive], {s} {V} {C}.', 'chore|[By eight o\'clock] {s} {V} {C}.'],
    neg: ['chore|[By tonight] {s} {V} {C}.'],
    q: ['chore|{Q} {s} {V} {C} [by six o\'clock]?'] }
};
export const TENSE_IDS = Object.keys(TENSES);
export const PRESETS = [
  { id: 'kl5', title: 'Kl. 5', tenses: ['simple-present', 'present-progressive', 'simple-past'] },
  { id: 'kl6', title: 'Kl. 6', tenses: ['simple-present', 'present-progressive', 'simple-past', 'past-progressive', 'present-perfect', 'will-future', 'going-to'] },
  { id: 'kl8', title: 'Kl. 7/8', tenses: ['simple-present', 'present-progressive', 'simple-past', 'past-progressive', 'present-perfect', 'past-perfect', 'present-perfect-progressive', 'will-future', 'going-to'] },
  { id: 'alle', title: 'Alle', tenses: TENSE_IDS }
];

// Zwei Handlungen in einem Satz (Schwer): nur, wenn alle beteiligten Zeiten gewählt sind
const HARD = [
  { tenses: ['simple-present', 'present-progressive'], why: 'Gewohnheit (usually → Simple Present) gegen gerade jetzt (today → Present Progressive)',
    make: S => { const a = pickPair(HAB), b = pickPair(TODAY); return [`{S} [usually] ${slot(a, S, 'simple-present')} ${a.c} in the afternoon, but [today] {pro} ${slot(b, S, 'present-progressive')} ${b.c}.`]; } },
  { tenses: ['past-progressive', 'simple-past'], why: 'lief gerade (Past Progressive), als etwas dazwischenkam (Simple Past)',
    make: S => { const a = pickVerb('dur'), e = pick(EVENT); return [`{S} ${slot(a, S, 'past-progressive')} ${a.c} [when] ${e[0]} ${slotEv(e, 'simple-past')}${e[2] ? ' ' + e[2] : ''}.`]; } },
  { tenses: ['past-progressive', 'simple-past'], why: 'while + Hintergrund (Past Progressive), dann das Ereignis (Simple Past)',
    make: S => { const a = pickVerb('dur'), e = pick(EVENT); return [`[While] {s} ${slot(a, S, 'past-progressive')} ${a.c}, ${e[0]} ${slotEv(e, 'simple-past')}${e[2] ? ' ' + e[2] : ''}.`]; } },
  { tenses: ['past-perfect', 'simple-past'], why: 'was vorher fertig war → Past Perfect, das spätere Ereignis → Simple Past',
    make: S => { const a = pickPair(CHORE), e = pick(BEFORE); return [`[By the time] ${e[0]} ${slotEv(e, 'simple-past')}${e[2] ? ' ' + e[2] : ''}, {s} ${slot(a, S, 'past-perfect')} ${a.c}.`]; } },
  { tenses: ['past-perfect', 'simple-past'], why: 'erst das eine (Past Perfect), danach das andere (Simple Past)',
    make: S => { const a = pickPair(CHORE), b = pickPair(FUN); return [`[After] {s} ${slot(a, S, 'past-perfect', ['simple-past'])} ${a.c}, {pro} ${slot(b, S, 'simple-past')} ${b.c}.`]; } },
  { tenses: ['simple-present', 'will-future'], why: 'Nebensatz mit as soon as / when steht im Simple Present, der Hauptsatz im will-Future',
    make: S => { const a = pickPair(CHORE), b = pickPair(FUN); return [`[As soon as] {s} ${slot(a, S, 'simple-present')} ${a.c}, {pro} ${slot(b, S, 'will-future')} ${b.c}.`]; } },
  { tenses: ['present-perfect-progressive', 'simple-present'], why: 'dauert seit … an (Present Perfect Progressive) – die Folge jetzt (Simple Present)',
    make: S => { const a = pickPair(TIRING); return [`{S} ${slot(a, S, 'present-perfect-progressive')} ${a.c} [since this morning], so {pro} ${slotBe(S)} tired [now].`]; } },
  { tenses: ['present-perfect', 'simple-past'], why: 'mit Zeitpunkt (yesterday) → Simple Past, ohne / bis jetzt (yet) → Present Perfect',
    make: S => { const a = pickPair(CHORE), b = pickPair(CHORE.filter(x => x !== a.raw)); return [`[Yesterday] {s} ${slot(a, S, 'simple-past')} ${a.c}, but [today] {pro} ${slot(b, S, 'present-perfect', null, 'neg')} ${b.c} [yet].`]; } },
  { tenses: ['simple-past', 'present-perfect'], why: 'Erfahrung bis heute (ever) → Present Perfect, abgeschlossener Zeitpunkt (last year) → Simple Past',
    make: S => { const a = pickPair(EXP.filter(x => !x[1].includes('{poss}'))); return [`{Q} you [ever] ${slotQ(a, 'present-perfect')} ${a.c}? – Yes, I ${slot(a, { p: 1 }, 'simple-past')} ${a.c} [last year].`, { qAux: 'have' }]; } },
  { tenses: ['future-perfect', 'simple-present'], why: 'bis dahin abgeschlossen → Future Perfect, Nebensatz mit by the time → Simple Present',
    make: S => { const a = pickPair(CHORE), e = pick(BEFORE); return [`[By the time] ${e[0]} ${slotEv(e, 'simple-present')}${e[2] ? ' ' + e[2] : ''}, {s} ${slot(a, S, 'future-perfect')} ${a.c}.`]; } }
];

// ------------------------------------------------------------------ Bauen
let SLOTS = [];
const verbParts = verb => { const [v, ...rest] = verb.split(' '); return [v, rest.length ? ' ' + rest.join(' ') : '']; };
function pickVerb(kind, not){
  const list = VERBS.filter(x => x[0] !== not && (kind !== 'dur' || x[2] === 'd') && (kind !== 'hab' || x[2] !== 'p'));
  const [verb, comps] = pick(list);
  return { verb, c: pick(comps) };
}
function pickPair(list){ const raw = pick(list); return { raw, verb: raw[0], c: raw[1] }; }
// Lücke anlegen und Antwort merken; alt = weitere Zeiten, die hier auch richtig sind
function slot(a, S, tense, alt, kind = 'aff'){
  const [v, part] = verbParts(a.verb);
  const groups = F[tense][kind](v, S.p);
  if(alt) alt.forEach(t => groups[0].push(...F[t][kind](v, S.p)[0]));
  SLOTS.push({ answers: groups[0].map(x => x + part), tense });
  return `___ (${kind === 'neg' ? 'not / ' : ''}${a.verb})`;
}
function slotQ(a, tense){
  const [v, part] = verbParts(a.verb);
  SLOTS.push({ answers: F[tense].q(v, 1)[1].map(x => x + part), tense });
  return `___ (${a.verb})`;
}
function slotEv(e, tense){
  const p = /^(the guests|our parents)$/.test(e[0]) ? 4 : 3;
  SLOTS.push({ answers: F[tense].aff(e[1], p)[0], tense });
  return `___ (${e[1]})`;
}
function slotBe(S){ SLOTS.push({ answers: [be(S.p)], tense: 'simple-present' }); return '___ (be)'; }

function lowerSubj(S){ return S.s === 'I' ? 'I' : S.s.replace(/^(He|She|We|They|You|My|Our|The|Mrs|Mr)\b/, m => /^(Mrs|Mr)$/.test(m) ? m : m.toLowerCase()); }
function fillTokens(str, S){
  return str.replace(/\{S\}/g, S.s).replace(/\{s\}/g, lowerSubj(S)).replace(/\{pro\}/g, S.pro).replace(/\{poss\}/g, S.poss)
    .replace(/\{have\}/g, have(S.p === 1 ? 1 : S.p)).replace(/\{be\}/g, be(S.p));
}
const strip = s => s.replace(/\[|\]/g, '');

// eine Zeitform, ein Satz
function single(t, kind){
  const T = TENSES[t];
  let tpl = pick(T[kind]);
  let pool = 'any';
  const m = tpl.match(/^(exp|dur|chore|fut|hab)\|/); if(m){ pool = m[1]; tpl = tpl.slice(m[0].length); }
  const flag = (tpl.match(/\|(\w)$/) || [])[1]; tpl = tpl.replace(/\|\w$/, '');
  if(flag === 'exp') pool = 'exp';
  const S = pick(kind === 'q' ? SUBJ.filter(x => x.p !== 1 && !/ I$/.test(x.s)) : SUBJ);
  const POOLS = { exp: EXP, chore: CHORE, fut: FUT, hab: HAB };
  let a = POOLS[pool] ? pickPair(POOLS[pool]) : pickVerb(pool === 'dur' || /progressive/.test(t) ? 'dur' : t === 'simple-present' ? 'hab' : '');
  if(/progressive/.test(t) && VERBS.find(x => x[0] === a.verb)?.[2] === 'p') a = pickVerb('dur');
  const [v, part] = verbParts(a.verb);
  let blanks, sentence = tpl;
  // „What … doing?“: das Verb ist do
  if(flag === '0'){ const g = F[t].q('do', S.p); sentence = sentence.replace('{Q}', '___').replace('{V}', '___ (do)'); blanks = g; }
  else if(kind === 'q' && sentence.includes('{Q}')){
    const g = F[t].q(v, S.p);
    blanks = [g[0], g[1].map(x => x + part)];
    sentence = sentence.replace('{Q}', '___').replace('{V}', `___ (${a.verb})`);
  } else if(sentence.includes('{A}')){
    const g = F[t].split(v, S.p);
    blanks = [g[0], g[1].map(x => x + part)];
    sentence = sentence.replace('{A}', '___').replace('{V}', `___ (${a.verb})`);
  } else {
    const k = kind === 'q' ? 'aff' : kind;   // „Do you think … will …?“: Aussageform in der Frage
    const g = F[t][k](v, S.p);
    blanks = [g[0].map(x => x + part)];
    sentence = sentence.replace('{V}', `___ (${kind === 'neg' ? 'not / ' : ''}${a.verb})`);
  }
  sentence = fillTokens(sentence.replace('{C}', a.c), S);
  if(/^___/.test(sentence)) blanks[0] = blanks[0].map(cap);
  return { sentence, blanks, tense: T.name, topic: T.topic, why: T.why + (kind === 'neg' ? ' · verneint' : kind === 'q' ? ' · Frage' : ''), kind, tenses: [t] };
}

function hard(h){
  SLOTS = [];
  const S = pick(SUBJ);
  const [raw, opt] = h.make(S);
  let sentence = fillTokens(raw, S), blanks = SLOTS.map(x => x.answers);
  if(opt?.qAux){ sentence = sentence.replace('{Q}', '___'); blanks = [['Have'], ...blanks]; }
  const names = [...new Set(SLOTS.map(x => TENSES[x.tense]?.name).filter(Boolean))];
  return { sentence, blanks, tense: names.join(' + '), topic: TENSES[h.tenses[0]].topic, why: h.why, kind: 'aff', tenses: h.tenses, hard: true };
}

// ------------------------------------------------------------------ Ausgewählte Sätze (handgeschrieben)
// [Zeit, Art, Stufe, Satz, Lösungen („;“ trennt Lücken, „|“ Alternativen)]
const FIXED = [
  ['simple-present', 'aff', 1, 'Water ___ (boil) at 100 degrees.', 'boils'],
  ['simple-present', 'aff', 2, 'The train to Leipzig ___ (leave) [at 7:15] every morning.', 'leaves'],
  ['simple-present', 'aff', 2, 'The sun ___ (rise) in the east.', 'rises'],
  ['simple-present', 'q', 3, 'Who ___ (teach) you French?', 'teaches'],
  ['simple-present', 'neg', 2, 'Penguins ___ (not / fly).', "don't fly"],
  ['simple-present', 'aff', 3, 'Neither of my parents ___ (speak) Spanish.', 'speaks|speak'],
  ['present-progressive', 'aff', 1, '[Listen!] Somebody ___ (sing) in the bathroom.', 'is singing'],
  ['present-progressive', 'aff', 2, '[Be quiet!] The baby ___ (sleep).', 'is sleeping'],
  ['present-progressive', 'aff', 3, 'The climate ___ (change), and summers ___ (get) hotter.', 'is changing;are getting'],
  ['present-progressive', 'aff', 3, 'He ___ [always] ___ (lose) his keys! It\'s so annoying.', 'is;losing'],
  ['simple-past', 'aff', 2, 'Columbus ___ (reach) America [in 1492].', 'reached'],
  ['simple-past', 'q', 3, 'Who ___ (break) the window?', 'broke'],
  ['simple-past', 'aff', 2, 'The Titanic ___ (sink) [in 1912].', 'sank'],
  ['simple-past', 'neg', 2, 'We ___ (not / know) the way, so we asked a police officer.', "didn't know"],
  ['past-progressive', 'aff', 3, '[While] the teacher ___ (explain) the rule, two students ___ (whisper).', 'was explaining;were whispering'],
  ['past-progressive', 'q', 2, 'What ___ you ___ (do) [when the lights went out]?', 'were;doing'],
  ['present-perfect', 'aff', 2, 'Oh no! I ___ (lose) my phone. I can\'t find it anywhere.', 'have lost'],
  ['present-perfect', 'aff', 3, 'This is the best pizza I ___ [ever] ___ (eat).', 'have;eaten'],
  ['present-perfect', 'aff', 3, 'I ___ (know) Lisa [since] we were five.', 'have known'],
  ['present-perfect', 'q', 2, '[How long] ___ you ___ (have) your dog?', 'have;had'],
  ['present-perfect', 'aff', 2, 'Where\'s Dad? – He ___ (go) to the supermarket.', 'has gone'],
  ['past-perfect', 'aff', 2, 'When we reached the station, the train ___ [already] ___ (leave).', 'had;left'],
  ['past-perfect', 'aff', 3, 'She didn\'t recognise him because he ___ (grow) a beard.', 'had grown'],
  ['past-perfect', 'aff', 3, 'If I ___ (know) about the party, I would have come.', 'had known'],
  ['present-perfect-progressive', 'aff', 2, 'Your eyes are red. ___ you ___ (cry)?', 'have;been crying'],
  ['present-perfect-progressive', 'aff', 2, 'It ___ (rain) [since Monday] – the garden is a lake.', 'has been raining'],
  ['present-perfect-progressive', 'aff', 3, 'I\'m out of breath because I ___ (run).', 'have been running'],
  ['will-future', 'aff', 1, 'It\'s cold in here. – I ___ (close) the window.', 'will close'],
  ['will-future', 'aff', 2, 'I promise I ___ (not / tell) anyone.', "won't tell"],
  ['will-future', 'aff', 3, '[If] it rains tomorrow, we ___ (stay) at home.', 'will stay'],
  ['will-future', 'q', 2, 'The bag is heavy. – ___ I ___ (help) you?', 'shall;help'],
  ['going-to', 'aff', 1, '[Look at those clouds!] It ___ (rain).', 'is going to rain'],
  ['going-to', 'aff', 2, '[Careful!] You ___ (fall) off that ladder!', 'are going to fall'],
  ['going-to', 'aff', 2, 'We\'ve bought paint because we ___ (paint) the kitchen.', 'are going to paint|are painting'],
  ['going-to', 'aff', 3, 'I ___ (call) you yesterday, but I forgot.', 'was going to call'],
  ['future-progressive', 'aff', 3, '[Don\'t call at eight] – we ___ (have) dinner then.', 'will be having'],
  ['future-perfect', 'aff', 3, '[By 2040] scientists ___ (find) a cure for many diseases.', 'will have found']
].map(([t, kind, lvl, sentence, ans]) => ({ t, kind, lvl, sentence, blanks: ans.split(';').map(g => g.split('|')) }));

function fixed(f){
  const T = TENSES[f.t];
  const blanks = f.blanks.map(g => [...g]);
  if(/^___/.test(strip(f.sentence))) blanks[0] = blanks[0].map(cap);
  return { sentence: f.sentence, blanks, tense: T.name, topic: T.topic, why: T.why, kind: f.kind, tenses: [f.t], fixed: true };
}

// ------------------------------------------------------------------ Auswahl
// opts: { tenses: [...], kinds: ['aff','neg','q'], level: 1–3, recent: [Sätze] }
export function tenseTask({ tenses, kinds, level = 2, recent = [] }){
  tenses = tenses.filter(t => TENSES[t]); if(!tenses.length) tenses = PRESETS[0].tenses;
  kinds = kinds.length ? kinds : ['aff'];
  for(let tries = 0; tries < 30; tries++){
    let task;
    const r = Math.random();
    const hards = level >= 3 && kinds.includes('aff') ? HARD.filter(h => h.tenses.every(t => tenses.includes(t))) : [];
    const fix = FIXED.filter(f => tenses.includes(f.t) && kinds.includes(f.kind) && f.lvl <= level && (level < 3 || f.lvl >= 2));
    if(hards.length && r < .45) task = hard(pick(hards));
    else if(fix.length && r < (hards.length ? .6 : .2)) task = fixed(pick(fix));
    else {
      const t = pick(tenses), k = pick(kinds.filter(k => TENSES[t][k]?.length));
      if(!k) continue;
      task = single(t, k);
    }
    if(!recent.includes(strip(task.sentence))) return task;
  }
  return single(tenses[0], 'aff');
}

// ------------------------------------------------------------------ if-Sätze
// [if-Subjekt, Verb, Rest | Hauptsatz-Subjekt, Verb, Rest]
const IF = [
  ['it', 'rain', '', 'we', 'stay', 'at home'], ['I', 'have', 'enough money', 'I', 'buy', 'a new bike'],
  ['you', 'study', 'hard', 'you', 'pass', 'the test'], ['she', 'miss', 'the bus', 'she', 'be', 'late for school'],
  ['we', 'leave', 'earlier', 'we', 'catch', 'the train'], ['he', 'eat', 'all the cake', 'he', 'feel', 'sick'],
  ['they', 'win', 'the match', 'they', 'get', 'the cup'], ['I', 'see', 'Tom', 'I', 'tell', 'him the news'],
  ['you', 'ask', 'her', 'she', 'help', 'you'], ['the weather', 'be', 'nice', 'we', 'go', 'to the beach'],
  ['I', 'find', 'your keys', 'I', 'give', 'them back to you'], ['we', 'take', 'a taxi', 'we', 'arrive', 'on time'],
  ['my parents', 'let', 'me', 'I', 'go', 'to the party'], ['Tom', 'practise', 'more', 'he', 'play', 'in the first team'],
  ['you', 'heat', 'ice', 'it', 'melt', ''], ['I', 'live', 'by the sea', 'I', 'go', 'surfing every day'],
  ['she', 'know', 'the answer', 'she', 'tell', 'us'], ['we', 'have', 'a dog', 'we', 'walk', 'in the park every morning'],
  ['you', 'water', 'the plants', 'they', 'grow', 'faster'], ['he', 'apologise', 'to her', 'she', 'forgive', 'him'],
  ['I', 'be', 'you', 'I', 'talk', 'to the teacher'], ['they', 'invite', 'us', 'we', 'come', 'to the wedding'],
  ['the bus', 'be', 'late', 'we', 'walk', 'to school'], ['you', 'press', 'this button', 'the machine', 'start', ''],
  ['I', 'win', 'the lottery', 'I', 'travel', 'around the world'], ['Mia', 'get', 'up earlier', 'she', 'have', 'time for breakfast'],
  ['we', 'recycle', 'more', 'there', 'be', 'less rubbish'], ['he', 'wear', 'a helmet', 'he', 'not hurt', 'his head']
];
const SUBJ_P = s => /^I$/.test(s) ? 1 : /^(you|we|they|my parents)$/.test(s) ? 2 : 3;
export const IF_TYPES = [
  { id: 1, title: 'Typ I', note: 'real möglich' }, { id: 2, title: 'Typ II', note: 'unwahrscheinlich' }, { id: 3, title: 'Typ III', note: 'Vergangenheit' }
];
const pres = (v, p) => v === 'be' ? be(p === 2 ? 4 : p) : p === 3 ? third(v) : v;
// gap: 'if' | 'main' | 'both'
export function ifTask({ types, gaps = ['if', 'main'], level = 2, recent = [] }){
  types = types.length ? types : [1];
  for(let tries = 0; tries < 30; tries++){
    const type = pick(types), [cs, cv0, cr, ms, mv0, mr] = pick(IF);
    if(type === 1 && cs === 'I' && cv0 === 'be' && ms === 'I') continue; // „If I am you“ gibt es nicht
    const pc = SUBJ_P(cs);
    const negMain = /^not /.test(mv0), mv = mv0.replace(/^not /, '');
    let gap = level >= 3 ? 'both' : pick(gaps.length ? gaps : ['main']);
    let cond, main, why;
    if(type === 1){ cond = [pres(cv0, pc)]; main = [negMain ? `won't ${mv}` : `will ${mv}`]; why = 'Typ I: if + Simple Present → will + Grundform (realistisch möglich)'; }
    if(type === 2){ cond = cv0 === 'be' ? ['were', ...(pc !== 2 ? ['was'] : [])] : [past(cv0)]; main = [negMain ? `wouldn't ${mv}` : `would ${mv}`]; why = 'Typ II: if + Simple Past → would + Grundform (unwahrscheinlich oder nur gedacht)'; }
    if(type === 3){ cond = [`had ${pp(cv0)}`]; main = [negMain ? `wouldn't have ${pp(mv)}` : `would have ${pp(mv)}`]; why = 'Typ III: if + Past Perfect → would have + Partizip (Vergangenheit, nicht mehr änderbar)'; }
    // „Typ I mit ice/melt“ ist ein Fakt → Typ 0 wäre auch richtig
    if(type === 1 && cv0 === 'heat') main.push(third(mv));
    const hintM = `${negMain ? 'not / ' : ''}${mv}`;
    // Hauptsatz vorn nur, wenn kein Pronomen auf etwas im if-Satz verweist
    const front = Math.random() < .7 || level < 2 || !/^(I|we|you)$/.test(ms) || /\b(them|him|her|it)\b/.test(mr);
    const ifPart = `[If] ${cs} ${gap === 'main' ? cond[0] : `___ (${cv0})`}${cr ? ' ' + cr : ''}`;
    const mainPart = `${ms} ${gap === 'if' ? main[0] : `___ (${hintM})`}${mr ? ' ' + mr : ''}`;
    const sentence = front ? `${ifPart}, ${mainPart}.` : `${cap(mainPart)} ${ifPart.replace('[If]', '[if]')}.`;
    const order = front ? [cond, main] : [main, cond];
    const blanks = gap === 'both' ? order : [gap === 'if' ? cond : main];
    if(recent.includes(strip(sentence))) continue;
    return { sentence, blanks, tense: `if-Satz Typ ${['I', 'II', 'III'][type - 1]}`, topic: `conditional-${type}`, area: 'strukturen', why, kind: 'aff', tenses: [type] };
  }
  return ifTask({ types: [1], level: 1 });
}
