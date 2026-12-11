// Question-Tags-Trainer: das passende Anhängsel finden
import { trainer } from '../ex/trainer.js';
import { third, past, pp } from '../gen.js';

const SUBJ = [['You', 'you', 2], ['He', 'he', 3], ['She', 'she', 3], ['We', 'we', 4], ['They', 'they', 4], ['Tom', 'he', 3], ['Emma', 'she', 3],
  ['Your parents', 'they', 4], ['Your sister', 'she', 3], ['The film', 'it', 3], ['Mr Brown', 'he', 3], ['The children', 'they', 4]];
const PEOPLE = SUBJ.filter(s => s[1] !== 'it');
const ADJ = ['tired', 'late', 'at home', 'from Spain', 'hungry', 'really clever', 'very busy', 'in the garden'];
const ADJ_IT = ['boring', 'really long', 'very funny', 'great'];
const VERB = [['play', 'football'], ['like', 'pizza'], ['live', 'in Berlin'], ['speak', 'French'], ['eat', 'meat'], ['go', 'to the gym'], ['watch', 'a lot of TV'], ['drive', 'to work']];
const PERF = [['finish', 'the project'], ['see', 'this film'], ['eat', 'lunch'], ['buy', 'the tickets'], ['be', 'to London'], ['do', 'the homework']];
const MOD = [['can', 'swim'], ['will', 'help us'], ['should', 'call the doctor'], ['can', 'speak Italian'], ['will', 'come tomorrow'], ['would', 'like a drink']];
const SPECIAL = [
  ["I'm late again, ___?", "aren't I"], ["Let's go to the cinema, ___?", 'shall we'], ['Open the window, ___?', 'will you|won\'t you|could you|can you|would you'],
  ['Nobody called, ___?', 'did they'], ['Everybody is here, ___?', "aren't they"], ['There is a problem, ___?', "isn't there"], ['Nothing happened, ___?', 'did it'],
  ["Don't forget your keys, ___?", 'will you'], ['There were lots of people, ___?', "weren't there"], ['Everyone liked the film, ___?', "didn't they"],
  ['I am right, ___?', "aren't I"], ["Let's not argue, ___?", 'shall we'], ['Somebody has eaten my sandwich, ___?', "haven't they"], ['No one was hurt, ___?', 'were they'],
  ['You never listen, ___?', 'do you'], ['She hardly ever cries, ___?', 'does she']
];
const pick = a => a[Math.floor(Math.random() * a.length)];
const n = s => s + "n't";

function make(f, recent){
  for(let i = 0; i < 40; i++){
    const z = pick(f.zeiten), neg = f.form.includes('neg') && (!f.form.includes('pos') || Math.random() < .5);
    let s, tag, info;
    if(z === 'special'){ const [a, b] = pick(SPECIAL); s = a; tag = b.split('|'); info = 'Sonderfälle: I am → aren\'t I · Let\'s → shall we · Befehl → will you · nobody/nothing/never → positives Tag'; }
    else {
      const [S, pro, p] = pick(z === 'be' ? SUBJ : PEOPLE);
      if(z === 'be'){ const aux = p === 3 ? 'is' : 'are'; const x = pro === 'it' ? pick(ADJ_IT) : pick(ADJ); s = `${S} ${neg ? n(aux) : aux} ${x}, ___?`; tag = [`${neg ? aux : n(aux)} ${pro}`]; }
      if(z === 'bepast'){ const aux = p === 3 ? 'was' : 'were'; s = `${S} ${neg ? n(aux) : aux} ${pick(ADJ)} yesterday, ___?`; tag = [`${neg ? aux : n(aux)} ${pro}`]; }
      if(z === 'present'){ const [v, c] = pick(VERB), d = p === 3 ? 'does' : 'do'; s = `${S} ${neg ? `${n(d)} ${v}` : (p === 3 ? third(v) : v)} ${c}, ___?`; tag = [`${neg ? d : n(d)} ${pro}`]; }
      if(z === 'past'){ const [v, c] = pick(VERB); s = `${S} ${neg ? `didn't ${v}` : past(v)} ${c}, ___?`; tag = [`${neg ? 'did' : "didn't"} ${pro}`]; }
      if(z === 'perfect'){ const [v, c] = pick(PERF), h = p === 3 ? 'has' : 'have'; s = `${S} ${neg ? n(h) : h} ${v === 'be' ? 'been' : pp(v)} ${c}, ___?`; tag = [`${neg ? h : n(h)} ${pro}`]; }
      if(z === 'modal'){ const [m, x] = pick(MOD); s = `${S} ${neg ? (m === 'will' ? "won't" : m === 'can' ? "can't" : n(m)) : m} ${x}, ___?`; tag = [`${neg ? m : (m === 'will' ? "won't" : m === 'can' ? "can't" : n(m))} ${pro}`]; }
      info = 'Hilfsverb aus dem Satz wiederholen (ohne Hilfsverb: do/does/did) · positiver Satz → verneintes Tag, verneinter Satz → positives Tag · Pronomen statt Name';
    }
    if(!s || recent.includes(s)) continue;
    return { type: 'blanks', sentence: s, blanks: [tag], badge: { be: 'be', bepast: 'was / were', present: 'Simple Present', past: 'Simple Past', perfect: 'Present Perfect', modal: 'Modalverben & will', special: 'Sonderfälle' }[z], info, key: s };
  }
  return null;
}

export const tagstrainer = trainer({
  key: 'tr_tags',
  filters: [
    { id: 'zeiten', label: 'Satztyp', kind: 'multi', options: [['be', 'is / are'], ['bepast', 'was / were'], ['present', 'Simple Present'], ['past', 'Simple Past'], ['perfect', 'Present Perfect'], ['modal', 'can / will / should'], ['special', 'Sonderfälle']], allLabel: 'alle Satztypen' },
    { id: 'form', label: 'Satz', kind: 'multi', options: [['pos', 'bejaht'], ['neg', 'verneint']], allLabel: 'bejaht und verneint' }
  ],
  defaults: () => ({ zeiten: ['be', 'bepast', 'present', 'past', 'perfect', 'modal', 'special'], form: ['pos', 'neg'] }),
  make,
  rule: () => '#/grammatik/satzbau/question-tags'
});
