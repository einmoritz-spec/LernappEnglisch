// Passiv-Trainer: Passivformen in allen Zeiten, Aktiv ↔ Passiv, Aktiv oder Passiv erkennen
import { trainer } from '../ex/trainer.js';
import { third, ing, past, pp, cap } from '../gen.js';

// [Verb, Objekt, Mehrzahl?, Handelnde(r) (by …) | '', Mehrzahl der Handelnden?]
const ACTS = [
  ['build', 'the bridge', 0, 'a famous engineer', 0], ['paint', 'the walls', 1, 'my dad', 0], ['clean', 'the classroom', 0, 'the pupils', 1],
  ['write', 'the letter', 0, 'Lisa', 0], ['send', 'the parcels', 1, 'the online shop', 0], ['make', 'the cakes', 1, 'my grandma', 0],
  ['repair', 'the car', 0, 'the mechanic', 0], ['sell', 'the tickets', 1, 'the school office', 0], ['grow', 'the vegetables', 1, 'local farmers', 1],
  ['steal', 'the bike', 0, 'a thief', 0], ['deliver', 'the post', 0, 'Mr Smith', 0], ['wash', 'the dishes', 1, 'the children', 1],
  ['feed', 'the animals', 1, 'the zookeeper', 0], ['check', 'the homework', 0, 'the teacher', 0], ['translate', 'the book', 0, 'a German author', 0],
  ['plant', 'the trees', 1, 'volunteers', 1], ['film', 'the match', 0, 'the BBC', 0], ['cook', 'dinner', 0, 'Dad', 0],
  ['tidy', 'the rooms', 1, 'the cleaners', 1], ['invite', 'the guests', 1, 'the bride', 0], ['print', 'the tickets', 1, 'the travel agent', 0],
  ['design', 'the poster', 0, 'two students', 1], ['bake', 'the bread', 0, 'the baker', 0], ['open', 'the shop', 0, 'the manager', 0],
  ['catch', 'the thief', 0, 'the police', 1], ['find', 'the keys', 1, 'my brother', 0], ['eat', 'the biscuits', 1, 'the dog', 0],
  ['take', 'the photos', 1, 'a professional photographer', 0], ['cut', 'the grass', 0, 'the gardener', 0], ['break', 'the window', 0, 'a football', 0]
];
// Zeitformen: Zeitangabe, Passiv-Form, Aktiv-Form
const T = {
  present: { name: 'Simple Present', time: ['every day', 'every week', 'every morning', 'regularly'],
    pas: pl => [pl ? 'are' : 'is'], act: (v, pl) => pl ? v : third(v) },
  past: { name: 'Simple Past', time: ['yesterday', 'last week', 'in 2019', 'two days ago'],
    pas: pl => [pl ? 'were' : 'was'], act: v => past(v) },
  perfect: { name: 'Present Perfect', time: ['already', 'just', 'recently'],
    pas: pl => [pl ? 'have been' : 'has been'], act: (v, pl) => `${pl ? 'have' : 'has'} ${pp(v)}` },
  future: { name: 'will-Future', time: ['tomorrow', 'next week', 'next year'],
    pas: () => ['will be'], act: v => `will ${v}` },
  modal: { name: 'mit Modalverb', time: ['today', 'soon', 'before Friday'], modal: ['must', 'can', 'should'],
    pas: () => ['must be'], act: v => `must ${v}` },
  progressive: { name: 'Present Progressive', time: ['at the moment', 'right now'],
    pas: pl => [pl ? 'are being' : 'is being'], act: (v, pl) => `${pl ? 'are' : 'is'} ${ing(v)}` },
  pastperfect: { name: 'Past Perfect', time: ['before we arrived', 'by the time we got there'],
    pas: () => ['had been'], act: v => `had ${pp(v)}` }
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const pre = time => /^(already|just|recently)$/.test(time);   // steht zwischen Hilfsverb und Partizip

function passive(a, tk, time, modal){
  const [v, obj, pl, agent] = a, P = pp(v);
  let aux = T[tk].pas(pl)[0];
  if(tk === 'modal') aux = `${modal} be`;
  const by = agent ? ` by ${agent}` : '';
  if(tk === 'perfect' && pre(time)){ const [h, b] = aux.split(' '); return { s: `${cap(obj)} ${h} ${time} ${b} ${P}${by}.`, gap: `${cap(obj)} ___ ${time} ___ (${v})${by}.`, blanks: [[h], [`${b} ${P}`]] }; }
  return { s: `${cap(obj)} ${aux} ${P}${by} ${time}.`, gap: `${cap(obj)} ___ (${tk === 'modal' ? modal + ' / ' : ''}${v})${by} ${time}.`, blanks: [[`${aux} ${P}`]] };
}
function active(a, tk, time, modal){
  const [v, obj, , agent, apl] = a;
  let form = T[tk].act(v, apl);
  if(tk === 'modal') form = `${modal} ${v}`;
  if(tk === 'perfect' && pre(time)){ const [h, ...r] = form.split(' '); return `${cap(agent)} ${h} ${time} ${r.join(' ')} ${obj}.`; }
  return `${cap(agent)} ${form} ${obj} ${time}.`;
}

function make(f, recent){
  for(let i = 0; i < 40; i++){
    const task = pick(f.aufgaben), tk = pick(f.zeiten), a = pick(ACTS), time = pick(T[tk].time), modal = pick(T.modal.modal);
    const P = passive(a, tk, time, modal);
    const info = `Passiv im ${T[tk].name}: ${tk === 'modal' ? 'Modalverb + be' : T[tk].pas(0)[0]} + 3. Form (${pp(a[0])})`;
    let t;
    if(task === 'luecke') t = { type: 'blanks', sentence: P.gap, blanks: P.blanks };
    if(task === 'umformen'){
      if(!a[3]) continue;
      const right = P.s;
      const wrongs = new Set();
      const other = Object.keys(T).filter(x => x !== tk && x !== 'perfect');
      wrongs.add(passive(a, pick(other), time, modal).s.replace(/ (yesterday|last week|in 2019|two days ago|every day|every week|every morning|regularly|tomorrow|next week|next year|at the moment|right now|today|soon|before Friday|already|just|recently|before we arrived|by the time we got there)(\.)$/, ` ${time}.`));
      wrongs.add(right.replace(` ${pp(a[0])}`, ` ${a[0]}`));
      wrongs.add(`${cap(a[3])} ${T[tk].pas(a[4])[0]} ${pp(a[0])} by ${a[1]} ${time}.`);
      const opts = shuffle([right, ...[...wrongs].filter(w => w !== right).slice(0, 2)]);
      if(opts.length < 3) continue;
      t = { type: 'mc', lead: `Aktiv: ${active(a, tk, time, modal)}`, question: 'Wie heißt der Satz im Passiv?', options: opts, correct: opts.indexOf(right) };
    }
    if(task === 'erkennen'){
      if(!a[3]) continue;
      const isP = Math.random() < .5, s = isP ? P.s : active(a, tk, time, modal);
      t = { type: 'mc', question: s, options: ['Aktiv', 'Passiv'], correct: isP ? 1 : 0, lead: 'Aktiv oder Passiv?' };
    }
    if(!t) continue;
    t.badge = T[tk].name; t.info = info; t.key = (t.sentence || t.lead || '') + t.question;
    if(recent.includes(t.key)) continue;
    return t;
  }
  return null;
}

export const passivtrainer = trainer({
  key: 'tr_passiv',
  filters: [
    { id: 'zeiten', label: 'Zeitformen', kind: 'multi', options: Object.entries(T).map(([k, v]) => [k, v.name]), allLabel: 'alle Zeitformen' },
    { id: 'aufgaben', label: 'Aufgaben', kind: 'multi', options: [['luecke', 'Passivform einsetzen'], ['umformen', 'Aktiv → Passiv'], ['erkennen', 'Aktiv oder Passiv?']], allLabel: 'alle Aufgaben' }
  ],
  defaults: k => ({ zeiten: k && k < 9 ? ['present', 'past'] : Object.keys(T), aufgaben: ['luecke', 'umformen', 'erkennen'] }),
  make,
  rule: () => '#/grammatik/strukturen/passiv'
});
