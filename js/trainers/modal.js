// Modalverben-Trainer: Situationen, Bedeutungsunterschiede und Ersatzformen in anderen Zeiten
import { trainer } from '../ex/trainer.js';

// Situationen: Satz mit deutschem Hinweis | Lösungen
const SIT = [
  ['You ___ (nicht dürfen) use your phone during the test.', "mustn't|are not allowed to|aren't allowed to|can't"],
  ['You ___ (nicht müssen) bring anything – there will be lots of food.', "don't have to|needn't|don't need to"],
  ['___ I (dürfen) open the window, please?', 'May|Can|Could'],
  ['You look tired. You ___ (sollten) go to bed earlier.', 'should|ought to'],
  ['My grandma is 85, but she ___ (können) still run a mile.', 'can|is able to'],
  ['Drivers ___ (müssen) stop at a red light.', 'must|have to'],
  ['You ___ (nicht sollten) eat so many sweets.', "shouldn't|should not"],
  ['___ you (können) help me with this box?', 'Can|Could'],
  ['It ___ (könnte) rain later – take an umbrella.', 'might|could|may'],
  ['We ___ (nicht müssen) get up early tomorrow – it\'s Sunday!', "don't have to|needn't|don't need to"],
  ['Visitors ___ (nicht dürfen) feed the animals.', "mustn't|are not allowed to|aren't allowed to|may not"],
  ['I ___ (nicht können) find my keys anywhere.', "can't|cannot"],
  ['You ___ (müssen) wear a helmet when you ride a bike.', 'must|have to|should'],
  ['That ___ (kann nicht) be true – I saw him five minutes ago!', "can't|cannot"],
  ['She has been working all day. She ___ (muss) be exhausted.', 'must'],
  ['___ we (sollen) take a taxi?', 'Shall|Should'],
  ['Students ___ (dürfen) use a dictionary in this exam.', 'may|can|are allowed to'],
  ['You ___ (sollten) see a doctor about that cough.', 'should|ought to'],
  ['He ___ (nicht brauchen) worry – everything is fine.', "needn't|doesn't need to|doesn't have to"],
  ['___ you (können) speak more slowly, please?', 'Could|Can'],
  ['Children under 12 ___ (nicht dürfen) watch this film.', "mustn't|are not allowed to|aren't allowed to|can't|may not"],
  ['I think it ___ (könnte) snow tonight.', 'might|could|may'],
  ['You ___ (müssen) be 18 to vote in Germany.', 'must|have to'],
  ['We ___ (sollten) recycle more plastic.', 'should|ought to']
];
const SUBJ = [['I', 1], ['You', 2], ['He', 3], ['She', 3], ['We', 4], ['They', 4], ['Tom', 3], ['My sister', 3], ['My parents', 4], ['The children', 4]];
const SKILL = ['swim', 'ride a bike', 'speak Spanish', 'play the guitar', 'read', 'drive a car', 'cook pasta', 'ski'];
const DUTY = ['get up at six', 'do the dishes', 'wear a uniform', 'walk to school', 'tidy {poss} room', 'help in the garden', 'take the bus', 'work on Saturday'];
const ALLOW = ['stay up late', 'go to the party', 'use the computer', 'watch TV', 'have a sleepover', 'go out at night'];
const POSS = { I: 'my', You: 'your', He: 'his', She: 'her', We: 'our', They: 'their', Tom: 'his', 'My sister': 'her', 'My parents': 'their', 'The children': 'their' };
// Ersatzformen: [Bedeutung, deutscher Hinweis, Zeit, Signal, Lösungen(p), Liste]
const ERS = [
  ['können', 'Vergangenheit', 'As a child, {s} ___ (können) {x}.', p => ['could', p === 1 || p === 3 ? 'was able to' : 'were able to'], SKILL, true],
  ['können', 'Zukunft', 'Next year {s} ___ (können) {x}.', () => ['will be able to'], SKILL],
  ['können', 'Present Perfect', '{S} ___ (können) {x} since last summer.', p => [p === 3 ? 'has been able to' : 'have been able to'], SKILL],
  ['müssen', 'Vergangenheit', 'Yesterday {s} ___ (müssen) {x}.', () => ['had to'], DUTY],
  ['müssen', 'Zukunft', 'Tomorrow {s} ___ (müssen) {x}.', () => ['will have to'], DUTY],
  ['nicht müssen', 'Vergangenheit', 'Last week {s} ___ (nicht müssen) {x}.', () => ["didn't have to"], DUTY],
  ['nicht müssen', 'Zukunft', 'Next week {s} ___ (nicht müssen) {x}.', () => ["won't have to"], DUTY],
  ['dürfen', 'Vergangenheit', 'Last weekend {s} ___ (dürfen) {x}.', p => [p === 1 || p === 3 ? 'was allowed to' : 'were allowed to', 'could'], ALLOW],
  ['dürfen', 'Zukunft', 'On Saturday {s} ___ (dürfen) {x}.', () => ['will be allowed to'], ALLOW],
  ['nicht dürfen', 'Vergangenheit', 'Yesterday {s} ___ (nicht dürfen) {x}.', p => [p === 1 || p === 3 ? "wasn't allowed to" : "weren't allowed to", "couldn't"], ALLOW]
];
const pick = a => a[Math.floor(Math.random() * a.length)];
const low = s => s === 'I' ? 'I' : s.replace(/^(He|She|We|They|You|My|The)\b/, m => m.toLowerCase());
const PRO = { I: 'I', You: 'you', He: 'he', She: 'she', We: 'we', They: 'they', Tom: 'he', 'My sister': 'she', 'My parents': 'they', 'The children': 'they' };

function make(f, recent){
  for(let i = 0; i < 40; i++){
    const task = pick(f.aufgaben);
    let t;
    if(task === 'situation'){
      const [s, a] = pick(SIT);
      t = { type: 'blanks', sentence: s, blanks: [a.split('|')], badge: 'Situation', info: 'must = müssen · mustn\'t = nicht dürfen · don\'t have to / needn\'t = nicht müssen · should = sollte' };
    }
    if(task === 'ersatz'){
      const E = pick(ERS.filter(e => f.zeiten.includes(e[1]))); if(!E) continue;
      const [S, p] = pick(SUBJ), x = pick(E[4]).replace('{poss}', POSS[S]);
      const sent = E[2].replace('{S}', S).replace('{s}', low(S)).replace('{s2}', PRO[S]).replace('{x}', x);
      t = { type: 'blanks', sentence: sent.charAt(0).toUpperCase() + sent.slice(1), blanks: [E[3](p)], badge: `${E[0]} – ${E[1]}`, info: 'Ersatzformen: can → be able to, must → have to, may → be allowed to' };
    }
    if(!t) continue;
    t.key = t.sentence;
    if(recent.includes(t.key)) continue;
    return t;
  }
  return null;
}

export const modaltrainer = trainer({
  key: 'tr_modal',
  filters: [
    { id: 'aufgaben', label: 'Aufgaben', kind: 'multi', options: [['situation', 'Was passt?'], ['ersatz', 'Ersatzformen']], allLabel: 'alle Aufgaben' },
    { id: 'zeiten', label: 'Ersatzformen', kind: 'multi', options: [['Vergangenheit', 'Vergangenheit'], ['Zukunft', 'Zukunft'], ['Present Perfect', 'Present Perfect']], allLabel: 'alle Zeiten' }
  ],
  defaults: k => ({ aufgaben: k && k < 7 ? ['situation'] : ['situation', 'ersatz'], zeiten: ['Vergangenheit', 'Zukunft', 'Present Perfect'] }),
  make,
  rule: () => '#/grammatik/strukturen/modalverben'
});
