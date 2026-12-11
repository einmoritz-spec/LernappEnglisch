// Präpositionen-Trainer: Zeit (in/on/at), Ort, Adjektiv + Präposition, Verb + Präposition
import { trainer } from '../ex/trainer.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
// Zeit: [Präposition, Ausdrücke], dazu passende Satzrahmen
const TIME = {
  at: ['seven o\'clock', 'half past three', 'midnight', 'lunchtime', 'night', 'the weekend', 'Christmas', 'noon', 'the end of the lesson', 'sunrise'],
  on: ['Monday', 'Friday evening', 'my birthday', '12 May', 'Christmas Day', 'Sunday morning', 'New Year\'s Eve', 'the first day of school', 'Tuesdays'],
  in: ['May', '2015', 'the summer', 'the morning', 'the evening', 'winter', 'the 21st century', 'the afternoon', 'the holidays', 'the 1990s']
};
const TFRAME = ['We have a party ___ {x}.', 'The museum is closed ___ {x}.', 'I always feel tired ___ {x}.', 'Let\'s meet ___ {x}.', 'Something strange happened ___ {x}.', 'My cousins visit us ___ {x}.'];
const TBAD = { '2015': 1, 'the 21st century': 1, 'the 1990s': 1, 'Christmas Day': 0 };
const TFRAME_YEAR = ['Tom was born ___ {x}.', 'This house was built ___ {x}.', 'My parents met ___ {x}.'];
// Ort: Satz | Lösung
const PLACE = [
  ['The cat is sleeping ___ the sofa.', 'on'], ['There is some milk ___ the fridge.', 'in'], ['Wait for me ___ the bus stop.', 'at'], ['The picture is ___ the wall.', 'on'],
  ['My keys are ___ my bag.', 'in'], ['We met ___ the station.', 'at'], ['She lives ___ London.', 'in'], ['He is sitting ___ the back of the classroom.', 'at'],
  ['There\'s a spider ___ the ceiling.', 'on'], ['I read it ___ a magazine.', 'in'], ['They are ___ school right now.', 'at'], ['Put the plates ___ the table.', 'on'],
  ['My grandma lives ___ the second floor.', 'on'], ['The children are playing ___ the garden.', 'in'], ['I\'ll see you ___ the party.', 'at'], ['The car is parked ___ front of the house.', 'in'],
  ['There\'s a nice café ___ the corner.', 'on|at'], ['We stayed ___ a hotel.', 'in|at'], ['He was ___ hospital for a week.', 'in'], ['Let\'s sit ___ the shade.', 'in'],
  ['The book is ___ the shelf.', 'on'], ['She\'s waiting ___ the entrance.', 'at'], ['We swam ___ the sea.', 'in'], ['I saw it ___ TV.', 'on'],
  ['The dog ran ___ the road.', 'across|along|into|onto'], ['He jumped ___ the pool.', 'into|in'], ['The ball rolled ___ the table.', 'under|off'], ['The plane flew ___ the clouds.', 'above|over|through']
];
// Adjektiv/Verb + Präposition: [Ausdruck, Präposition, Ergänzungen]
const ADJ = [['good', 'at', ['maths', 'drawing', 'football']], ['interested', 'in', ['history', 'art', 'animals']], ['afraid', 'of', ['spiders', 'the dark', 'dogs']],
  ['proud', 'of', ['her brother', 'the team', 'his work']], ['tired', 'of', ['the rain', 'waiting']],
  ['keen', 'on', ['football', 'cooking']], ['different', 'from', ['his sister', 'the others']], ['responsible', 'for', ['the class pet', 'the money']],
  ['angry', 'with', ['her brother', 'me']], ['worried', 'about', ['the test', 'her grandma']], ['excited', 'about', ['the trip', 'the holidays']],
  ['bored', 'with', ['the lesson', 'the game']], ['married', 'to', ['a doctor', 'an artist']], ['similar', 'to', ['mine', 'the old one']],
  ['fond', 'of', ['cats', 'chocolate']], ['jealous', 'of', ['his friend', 'her sister']], ['nice', 'to', ['everybody', 'the new girl']]];
const VERB = [['listen', 'to', ['music', 'the teacher']], ['wait', 'for', ['the bus', 'my friend']], ['look', 'after', ['the baby', 'the dog']], 
  ['apologise', 'for', ['the mistake', 'being late']], ['think', 'about', ['the problem', 'the holidays']],
  ['dream', 'of', ['a big house', 'becoming famous']], ['agree', 'with', ['you', 'my parents']], ['laugh', 'at', ['the joke', 'the clown']], ['look', 'for', ['my keys', 'a job']],
  ['ask', 'for', ['help', 'the bill']], ['pay', 'for', ['the tickets', 'lunch']], ['believe', 'in', ['ghosts', 'yourself']],
  ['complain', 'about', ['the food', 'the noise']], ['concentrate', 'on', ['your work', 'the game']], ['shout', 'at', ['the dog', 'the referee']]];
const SUBJ = [['I', 'am', 'am', 1], ['She', 'is', 'is', 3], ['Tom', 'is', 'is', 3], ['We', 'are', 'are', 4], ['My parents', 'are', 'are', 4], ['He', 'is', 'is', 3]];
const third = v => /(s|sh|ch|x|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';

function make(f, recent){
  for(let i = 0; i < 40; i++){
    const task = pick(f.arten);
    let s, ans, info, badge;
    if(task === 'zeit'){
      const prep = pick(Object.keys(TIME)), x = pick(TIME[prep]);
      s = (TBAD[x] ? pick(TFRAME_YEAR) : pick(TFRAME)).replace('{x}', x); ans = [prep];
      if(x === 'the weekend') ans.push('on');
      badge = 'Zeit'; info = 'at + Uhrzeit, Feste, night, the weekend · on + Tag, Datum · in + Monat, Jahr, Jahreszeit, Tageszeit';
    }
    if(task === 'ort'){ const [a, b] = pick(PLACE); s = a; ans = b.split('|'); badge = 'Ort'; info = 'in = in etwas drin · on = auf einer Fläche · at = an einem Punkt / Treffpunkt'; }
    if(task === 'adj'){ const [a, p, c] = pick(ADJ), [S, be] = pick(SUBJ); s = `${S} ${be} ${a} ___ ${pick(c)}.`; ans = [p]; badge = 'Adjektiv + Präposition'; info = `${a} ${p}`; }
    if(task === 'verb'){
      const [v, p, c] = pick(VERB), [S, , , pr] = pick(SUBJ), when = pick(['often', 'never', 'always', '']);
      const form = pr === 3 ? third(v) : v;
      s = `${S}${when ? ' ' + when : ''} ${form} ___ ${pick(c)}.`; ans = [p]; badge = 'Verb + Präposition'; info = `${v} ${p}`;
    }
    if(!s || recent.includes(s)) continue;
    return { type: 'blanks', sentence: s, blanks: [ans], badge, info, key: s };
  }
  return null;
}

export const praeptrainer = trainer({
  key: 'tr_praep',
  filters: [{ id: 'arten', label: 'Bereiche', kind: 'multi', options: [['zeit', 'Zeit: in / on / at'], ['ort', 'Ort'], ['adj', 'Adjektiv + Präposition'], ['verb', 'Verb + Präposition']], allLabel: 'alle Bereiche' }],
  defaults: k => ({ arten: k && k < 7 ? ['zeit', 'ort'] : ['zeit', 'ort', 'adj', 'verb'] }),
  make,
  rule: t => t.badge === 'Zeit' || t.badge === 'Ort' ? '#/grammatik/satzbau/praepositionen' : '#/grammatik/satzbau/praepositionalverben'
});
