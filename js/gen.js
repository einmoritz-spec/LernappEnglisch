// Satz-Generator: baut ständig neue Aufgaben zu Zeitformen und if-Sätzen
// Jede Aufgabe: { sentence: "… ___ (verb) …", answers: [...], tense, why }

const IRR = {
  be: ['was', 'been'], have: ['had', 'had'], do: ['did', 'done'], go: ['went', 'gone'], eat: ['ate', 'eaten'], drink: ['drank', 'drunk'],
  write: ['wrote', 'written'], read: ['read', 'read'], buy: ['bought', 'bought'], take: ['took', 'taken'], make: ['made', 'made'],
  meet: ['met', 'met'], ride: ['rode', 'ridden'], see: ['saw', 'seen'], swim: ['swam', 'swum'], sing: ['sang', 'sung'],
  give: ['gave', 'given'], get: ['got', 'got'], find: ['found', 'found'], lose: ['lost', 'lost'], win: ['won', 'won'],
  forget: ['forgot', 'forgotten'], break: ['broke', 'broken'], speak: ['spoke', 'spoken'], send: ['sent', 'sent'], spend: ['spent', 'spent'],
  build: ['built', 'built'], teach: ['taught', 'taught'], catch: ['caught', 'caught'], leave: ['left', 'left'], run: ['ran', 'run'],
  sleep: ['slept', 'slept'], fly: ['flew', 'flown'], draw: ['drew', 'drawn'], wear: ['wore', 'worn'], sell: ['sold', 'sold'],
  tell: ['told', 'told'], know: ['knew', 'known'], begin: ['began', 'begun'], bring: ['brought', 'brought'], hear: ['heard', 'heard']
};
const SUBJ = [
  { s: 'I', p: 1 }, { s: 'You', p: 2 }, { s: 'He', p: 3 }, { s: 'She', p: 3 }, { s: 'We', p: 4 }, { s: 'They', p: 4 },
  { s: 'Tom', p: 3 }, { s: 'My sister', p: 3 }, { s: 'My parents', p: 4 }, { s: 'Lisa and Ben', p: 4 }, { s: 'Our teacher', p: 3 }, { s: 'The children', p: 4 }
];
// Verb + passende Ergänzungen (Verb mit Partikel: nur das erste Wort wird gebeugt)
const VERBS = [
  ['play', ['football', 'the guitar', 'computer games', 'tennis']], ['watch', ['TV', 'a film', 'the match']], ['eat', ['pizza', 'an apple', 'fish and chips']],
  ['drink', ['orange juice', 'tea', 'hot chocolate']], ['write', ['an email', 'a letter', 'a story']], ['read', ['a book', 'the newspaper', 'a comic']],
  ['visit', ['our grandma', 'London', 'the museum']], ['buy', ['some bread', 'a magazine', 'fresh vegetables']], ['cook', ['dinner', 'pasta', 'a curry']],
  ['clean', ['the kitchen', 'the car', 'the windows']], ['ride', ['a bike', 'a horse']], ['meet', ['friends', 'Tom', 'the neighbours']],
  ['learn', ['English', 'the new words', 'the guitar']], ['make', ['a cake', 'sandwiches', 'a video']], ['take', ['the bus', 'photos', 'the dog for a walk']],
  ['listen to', ['music', 'the radio', 'a podcast']], ['go', ['to school', 'to the cinema', 'swimming', 'shopping']], ['tidy', ['the room', 'the garage']],
  ['study', ['for the test', 'history']], ['help', ['our neighbour', 'Dad in the garden']], ['swim', ['in the lake', 'in the sea']],
  ['send', ['a message', 'a postcard']], ['sing', ['a song', 'in the choir']], ['draw', ['a picture', 'a map']], ['wash', ['the dishes', 'the car']],
  ['phone', ['Grandpa', 'the doctor']], ['fly', ['to Spain', 'to New York']], ['write', ['a blog post']], ['carry', ['the bags', 'the boxes']], ['plan', ['a trip', 'a party']]
];

const pick = a => a[Math.floor(Math.random() * a.length)];
const VOW = /[aeiou]/;
const third = v => { if(v === 'have') return 'has'; if(v === 'be') return 'is'; if(/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es'; if(/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies'; return v + 's'; };
const dbl = v => /^[^aeiou]*[aeiou][bdgmnprt]$/.test(v) && !/w$|x$|y$/.test(v);
const ing = v => { if(v === 'be') return 'being'; if(/ie$/.test(v)) return v.slice(0, -2) + 'ying'; if(/[^e]e$/.test(v) && v !== 'be') return v.slice(0, -1) + 'ing'; if(dbl(v)) return v + v.slice(-1) + 'ing'; return v + 'ing'; };
const past = v => { if(IRR[v]) return IRR[v][0]; if(/e$/.test(v)) return v + 'd'; if(/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied'; if(dbl(v)) return v + v.slice(-1) + 'ed'; return v + 'ed'; };
const pp = v => IRR[v] ? IRR[v][1] : past(v);
const be = (p, t) => t === 'past' ? (p === 1 || p === 3 ? 'was' : 'were') : (p === 1 ? 'am' : p === 3 ? 'is' : 'are');
const have = p => p === 3 ? 'has' : 'have';
const split = verb => { const [v, ...rest] = verb.split(' '); return [v, rest.length ? ' ' + rest.join(' ') : '']; };

// Formen bilden: f(verb, person, neg) → [richtige Antworten]
const FORMS = {
  'simple-present': (v, p, neg) => neg ? [`${p === 3 ? "doesn't" : "don't"} ${v}`] : [p === 3 ? third(v) : v],
  'present-progressive': (v, p, neg) => [`${be(p)}${neg ? ' not' : ''} ${ing(v)}`],
  'simple-past': (v, p, neg) => neg ? [`didn't ${v}`] : [past(v)],
  'past-progressive': (v, p, neg) => [`${be(p, 'past')}${neg ? ' not' : ''} ${ing(v)}`],
  'present-perfect': (v, p, neg) => [`${have(p)}${neg ? ' not' : ''} ${pp(v)}`],
  'past-perfect': (v, p, neg) => [`had${neg ? ' not' : ''} ${pp(v)}`],
  'will-future': (v, p, neg) => [`will${neg ? ' not' : ''} ${v}`, `${be(p)}${neg ? ' not' : ''} going to ${v}`],
  'going-to': (v, p, neg) => [`${be(p)}${neg ? ' not' : ''} going to ${v}`, `${be(p)}${neg ? ' not' : ''} ${ing(v)}`],
  'present-perfect-progressive': (v, p) => [`${have(p)} been ${ing(v)}`]
};
// Signalwörter und Satzmuster ({S} Subjekt, {V} Lücke, {C} Ergänzung)
const PATTERNS = {
  'simple-present': { name: 'Simple Present', why: 'Gewohnheit / regelmäßig', pats: ['{S} {V} {C} every day.', '{S} usually {V} {C} on Saturdays.', '{S} {V} {C} twice a week.', 'On Mondays, {s} {V} {C}.'], adv: true },
  'present-progressive': { name: 'Present Progressive', why: 'passiert gerade jetzt', pats: ['Look! {S} {V} {C}.', '{S} {V} {C} at the moment.', '{S} {V} {C} right now.'] },
  'simple-past': { name: 'Simple Past', why: 'abgeschlossen, Zeitpunkt in der Vergangenheit', pats: ['{S} {V} {C} yesterday.', '{S} {V} {C} last weekend.', 'Two days ago, {s} {V} {C}.', 'In 2019, {s} {V} {C}.'] },
  'past-progressive': { name: 'Past Progressive', why: 'war gerade im Gange (zu einem Zeitpunkt / als etwas passierte)', pats: ['At eight o\'clock last night, {s} {V} {C}.', 'When the phone rang, {s} {V} {C}.', '{S} {V} {C} when the lights went out.'] },
  'present-perfect': { name: 'Present Perfect', why: 'Ergebnis zählt jetzt / bis jetzt, ohne genauen Zeitpunkt', pats: ['{S} {V} already {C}.', '{S} {V} just {C}.', '{S} {V} never {C} before.', '{S} {V} {C} three times this year.'], split: true },
  'past-perfect': { name: 'Past Perfect', why: 'noch früher als eine andere Handlung in der Vergangenheit', pats: ['Before the guests arrived, {s} {V} {C}.', 'When I got home, {s} {V} already {C}.', '{S} {V} {C} before the film started.'], split: true },
  'will-future': { name: 'will-Future', why: 'Vermutung / Vorhersage über die Zukunft', pats: ['I think {s} {V} {C} tomorrow.', 'Maybe {s} {V} {C} at the weekend.', 'I\'m sure {s} {V} {C} one day.'] },
  'going-to': { name: 'going to-Future', why: 'fester Plan / Absicht', pats: ['{S} {V} {C} next Saturday – it\'s all planned.', 'Tomorrow {s} {V} {C} – that\'s the plan.', 'Next week {s} {V} {C}. That\'s what {s} {have} decided.'] },
  'present-perfect-progressive': { name: 'Present Perfect Progressive', why: 'dauert seit … bis jetzt an', pats: ['{S} {V} {C} for two hours.', '{S} {V} {C} since nine o\'clock.', '{S} {V} {C} all morning.'] }
};
const NEG_PATS = { 'simple-present': '{S} {V} {C} on Sundays.', 'simple-past': '{S} {V} {C} yesterday.', 'present-progressive': '{S} {V} {C} at the moment.', 'will-future': 'I\'m afraid {s} {V} {C} tomorrow.', 'present-perfect': '{S} {V} {C} yet.' };

// Stufen: welche Zeiten ab welcher Klasse gemischt werden
export const TENSE_LEVELS = [
  { id: 'kl5', title: 'Klasse 5', tenses: ['simple-present', 'present-progressive', 'simple-past'] },
  { id: 'kl6', title: 'Klasse 6', tenses: ['simple-present', 'present-progressive', 'simple-past', 'past-progressive', 'present-perfect', 'will-future', 'going-to'] },
  { id: 'kl8', title: 'ab Klasse 8', tenses: ['simple-present', 'present-progressive', 'simple-past', 'past-progressive', 'present-perfect', 'past-perfect', 'will-future', 'going-to', 'present-perfect-progressive'] }
];

export function tenseTask(tenses){
  const t = pick(tenses), P = PATTERNS[t];
  const [verb, comp] = pick(VERBS), [v, part] = split(verb), c = pick(comp);
  // Present Perfect Progressive: nur Verben, die dauern können
  if(t === 'present-perfect-progressive' && /^(send|phone|buy|fly|make)$/.test(v)) return tenseTask(tenses);
  const S = pick(SUBJ);
  const neg = !!NEG_PATS[t] && Math.random() < .2;
  let pat = neg ? NEG_PATS[t] : pick(P.pats);
  const answers = FORMS[t](v, S.p, neg);
  let hint = `${neg ? 'not ' : ''}${v}`;
  let sentence;
  // „already/just/never“ steht zwischen have und Partizip → zwei Lücken
  if(P.split && /\{V\} (already|just|never) /.test(pat)){
    const [aux, ...rest] = answers[0].split(' ');
    sentence = pat.replace('{V}', `___ (${hint})`).replace(/ (already|just|never) /, ' $1 ___ ').replace(/\(([^)]*)\) (already|just|never) ___/, '$2 ___ ($1)');
    sentence = fill(sentence, S, c, part);
    return { sentence, blanks: [[aux], [rest.join(' ') + part]], tense: P.name, why: P.why };
  }
  sentence = fill(pat.replace('{V}', `___ (${hint})`), S, c, part);
  return { sentence, answers: answers.map(a => a + part), tense: P.name, why: neg ? P.why + ' · verneint' : P.why };
}
function fill(pat, S, c, part){
  const lower = /^(I)$/.test(S.s) ? S.s : S.s.replace(/^(He|She|We|They|You|My|Our|The)\b/, m => m.toLowerCase());
  return pat.replace('{S}', S.s).replace(/\{s\}/g, lower).replace('{have}', S.p === 3 ? 'has' : 'have').replace('{C}', c).replace(/\s+([.,!])/g, '$1').replace(part ? /___ \(([^)]*)\)/ : /$^/, `___ ($1${part})`);
}

// ------------------------------------------------------------------ if-Sätze
const IF = [
  ['it', 'rain', 'tomorrow', 'we', 'stay', 'at home'], ['I', 'have', 'enough money', 'I', 'buy', 'a new bike'],
  ['you', 'study', 'hard', 'you', 'pass', 'the test'], ['she', 'miss', 'the bus', 'she', 'be', 'late for school'],
  ['we', 'leave', 'now', 'we', 'catch', 'the train'], ['he', 'eat', 'all the cake', 'he', 'feel', 'sick'],
  ['they', 'win', 'the match', 'they', 'get', 'the cup'], ['I', 'see', 'Tom', 'I', 'tell', 'him the news'],
  ['you', 'ask', 'her', 'she', 'help', 'you'], ['the weather', 'be', 'nice', 'we', 'go', 'to the beach'],
  ['I', 'find', 'your keys', 'I', 'give', 'them back to you'], ['we', 'take', 'a taxi', 'we', 'arrive', 'on time'],
  ['my parents', 'let', 'me', 'I', 'go', 'to the party'], ['Tom', 'practise', 'more', 'he', 'play', 'in the team']
];
const SUBJ_P = s => /^(I)$/.test(s) ? 1 : /^(you|we|they|my parents)$/.test(s) ? 2 : 3;
export const IF_LEVELS = [
  { id: 'typ1', title: 'Typ I', types: [1] }, { id: 'typ12', title: 'Typ I + II', types: [1, 2] }, { id: 'typ123', title: 'Typ I, II + III', types: [1, 2, 3] }
];
export function ifTask(types){
  const type = pick(types), [cs, cv, cr, ms, mv, mr] = pick(IF);
  const pc = SUBJ_P(cs), pm = SUBJ_P(ms);
  // eine der beiden Satzhälften ist die Lücke
  const gapMain = Math.random() < .55;
  let condForm, mainForm, why;
  if(type === 1){ condForm = cv === 'be' ? be(pc) : pc === 3 ? third(cv) : cv; mainForm = [`will ${mv}`]; why = 'Typ I: if + Simple Present → will + Grundform (realistisch)'; }
  if(type === 2){ condForm = cv === 'be' ? 'were' : past(cv); mainForm = [`would ${mv}`]; why = 'Typ II: if + Simple Past → would + Grundform (unwahrscheinlich, gedacht)'; }
  if(type === 3){ condForm = `had ${pp(cv)}`; mainForm = [`would have ${pp(mv)}`]; why = 'Typ III: if + Past Perfect → would have + Partizip (Vergangenheit, nicht mehr änderbar)'; }
  const cond = `If ${cs} ${gapMain ? condForm : `___ (${cv})`} ${cr}`, main = `${ms} ${gapMain ? `___ (${mv})` : mainForm[0]} ${mr}`;
  const sentence = `${cond}, ${main}.`;
  const answers = gapMain ? mainForm : [condForm];
  if(type === 2 && !gapMain && cv === 'be') answers.push('was');
  return { sentence, answers, tense: `if-Satz Typ ${type === 1 ? 'I' : type === 2 ? 'II' : 'III'}`, why };
}
