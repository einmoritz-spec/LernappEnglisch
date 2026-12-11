// Steigerung der Adjektive: Wortliste, Formen und Satzvorlagen für den Steigerungs-Trainer
// Arten: kurz (-er/-est), e (nur -r/-st), dopp (Verdopplung), y (-ier/-iest), lang (more/most), unr (unregelmäßig)
export const KINDS = [
  { id: 'kurz', title: '-er / -est', ex: 'tall – taller – tallest' },
  { id: 'e', title: 'auf -e', ex: 'nice – nicer – nicest' },
  { id: 'dopp', title: 'Verdopplung', ex: 'big – bigger – biggest' },
  { id: 'y', title: '-y → -ier', ex: 'happy – happier – happiest' },
  { id: 'lang', title: 'more / most', ex: 'interesting – more … – most …' },
  { id: 'unr', title: 'unregelmäßig', ex: 'good – better – best' }
];

// [Grundform, Art, Deutsch, Vergleich [A, B], Superlativ-Satz mit ___]
const RAW = [
  ['tall', 'kurz', 'groß', ['My brother', 'my dad'], 'The Burj Khalifa is the ___ building in the world.'],
  ['small', 'kurz', 'klein', ['A mouse', 'a rat'], 'The hummingbird is one of the ___ birds in the world.'],
  ['old', 'kurz', 'alt', ['My grandma', 'my grandpa'], 'This is the ___ house in our village.'],
  ['young', 'kurz', 'jung', ['My sister', 'me'], 'Lena is the ___ player in the team.'],
  ['fast', 'kurz', 'schnell', ['A cheetah', 'a lion'], 'The cheetah is the ___ animal on land.'],
  ['slow', 'kurz', 'langsam', ['The bus', 'the train'], 'The snail is one of the ___ animals I know.'],
  ['long', 'kurz', 'lang', ['The Nile', 'the Rhine'], 'The Nile is one of the ___ rivers on Earth.'],
  ['short', 'kurz', 'kurz', ['This film', 'the last one'], 'December 21st is the ___ day of the year in Germany.'],
  ['cheap', 'kurz', 'billig', ['The bus ticket', 'the train ticket'], 'This is the ___ hotel in town.'],
  ['cold', 'kurz', 'kalt', ['January', 'October'], 'Antarctica is the ___ place on Earth.'],
  ['high', 'kurz', 'hoch', ['The Zugspitze', 'the Brocken'], 'Mount Everest is the ___ mountain in the world.'],
  ['strong', 'kurz', 'stark', ['An elephant', 'a horse'], 'Tom is the ___ boy in our class.'],
  ['clean', 'kurz', 'sauber', ['My room', 'my brother\'s room'], 'Our kitchen is the ___ room in the flat.'],
  ['rich', 'kurz', 'reich', ['My uncle', 'my aunt'], 'He is one of the ___ men in the country.'],
  ['quick', 'kurz', 'schnell', ['The new laptop', 'the old one'], 'What is the ___ way to the station?'],
  ['loud', 'kurz', 'laut', ['A drum', 'a flute'], 'This is the ___ concert I have ever been to.'],
  ['warm', 'kurz', 'warm', ['Spain', 'Norway'], 'July is usually the ___ month of the year.'],
  ['kind', 'kurz', 'nett', ['Mrs Lee', 'Mr Smith'], 'She is the ___ person I know.'],
  ['nice', 'e', 'schön, nett', ['The weather today', 'the weather yesterday'], 'This is the ___ café in town.'],
  ['large', 'e', 'groß', ['Russia', 'Canada'], 'Russia is the ___ country in the world.'],
  ['safe', 'e', 'sicher', ['The new bridge', 'the old one'], 'This is the ___ place to cross the road.'],
  ['wide', 'e', 'breit', ['The Amazon', 'the Thames'], 'The Amazon is the ___ river in the world.'],
  ['brave', 'e', 'mutig', ['My little sister', 'my big brother'], 'He was the ___ firefighter in the city.'],
  ['wise', 'e', 'weise', ['My grandpa', 'me'], 'She is the ___ woman in the village.'],
  ['strange', 'e', 'seltsam', ['This story', 'the last one'], 'That was the ___ dream I have ever had.'],
  ['late', 'e', 'spät', ['The second bus', 'the first one'], 'What is the ___ time we can arrive?'],
  ['cute', 'e', 'süß', ['The kitten', 'the puppy'], 'This is the ___ baby panda in the zoo.'],
  ['rude', 'e', 'unhöflich', ['The new waiter', 'the old one'], 'He was the ___ customer of the day.'],
  ['big', 'dopp', 'groß', ['An elephant', 'a hippo'], 'The blue whale is the ___ animal in the world.'],
  ['hot', 'dopp', 'heiß', ['Spain', 'Germany'], 'Today is the ___ day of the year.'],
  ['thin', 'dopp', 'dünn', ['This book', 'that one'], 'This is the ___ laptop on the market.'],
  ['sad', 'dopp', 'traurig', ['The ending of the film', 'the book'], 'That was the ___ day of my life.'],
  ['wet', 'dopp', 'nass', ['Manchester', 'London'], 'This is the ___ summer we have had for years.'],
  ['fit', 'dopp', 'fit', ['My mum', 'my dad'], 'She is the ___ person in our family.'],
  ['fat', 'dopp', 'dick', ['Our cat', 'our neighbour\'s cat'], 'That is the ___ pig on the farm.'],
  ['slim', 'dopp', 'schlank', ['The new phone', 'the old one'], 'This is the ___ phone they have ever made.'],
  ['flat', 'dopp', 'flach', ['The Netherlands', 'Switzerland'], 'The Netherlands is one of the ___ countries in Europe.'],
  ['happy', 'y', 'glücklich', ['My dog', 'my cat'], 'That was the ___ day of my life.'],
  ['easy', 'y', 'leicht', ['Maths', 'physics'], 'This is the ___ exercise in the book.'],
  ['funny', 'y', 'lustig', ['This joke', 'the last one'], 'Ben is the ___ boy in our class.'],
  ['busy', 'y', 'beschäftigt', ['My mum', 'my dad'], 'Saturday is the ___ day in the shop.'],
  ['heavy', 'y', 'schwer', ['My school bag', 'yours'], 'This is the ___ box of all.'],
  ['early', 'y', 'früh', ['The first train', 'the bus'], 'What is the ___ time you can come?'],
  ['dirty', 'y', 'schmutzig', ['My trainers', 'my boots'], 'This is the ___ car in the car park.'],
  ['lazy', 'y', 'faul', ['Our cat', 'our dog'], 'He is the ___ student in the class.'],
  ['angry', 'y', 'wütend', ['The teacher', 'the head teacher'], 'That was the ___ I have ever seen him.'],
  ['noisy', 'y', 'laut', ['Our street', 'your street'], 'This is the ___ classroom in the school.'],
  ['pretty', 'y', 'hübsch', ['This dress', 'that one'], 'It is the ___ village in the area.'],
  ['healthy', 'y', 'gesund', ['Fruit', 'chocolate'], 'Vegetables are among the ___ things you can eat.'],
  ['lucky', 'y', 'glücklich (Glück habend)', ['My cousin', 'me'], 'She is the ___ person I know – she always wins.'],
  ['tiny', 'y', 'winzig', ['A bee', 'a butterfly'], 'This is the ___ flat I have ever seen.'],
  ['interesting', 'lang', 'interessant', ['The book', 'the film'], 'History is the ___ subject at school.'],
  ['beautiful', 'lang', 'schön', ['The lake', 'the river'], 'This is the ___ beach in Portugal.'],
  ['expensive', 'lang', 'teuer', ['A car', 'a bike'], 'This is the ___ phone in the shop.'],
  ['difficult', 'lang', 'schwierig', ['Question 5', 'question 4'], 'This was the ___ test of the year.'],
  ['dangerous', 'lang', 'gefährlich', ['A shark', 'a dolphin'], 'This is the ___ road in the area.'],
  ['exciting', 'lang', 'spannend', ['The second half', 'the first half'], 'That was the ___ match of the season.'],
  ['important', 'lang', 'wichtig', ['Health', 'money'], 'This is the ___ rule of all.'],
  ['comfortable', 'lang', 'bequem', ['The new sofa', 'the old one'], 'This is the ___ chair in the house.'],
  ['popular', 'lang', 'beliebt', ['Football', 'handball'], 'Football is the ___ sport in Germany.'],
  ['famous', 'lang', 'berühmt', ['The Eiffel Tower', 'the Louvre'], 'She is one of the ___ singers in the world.'],
  ['boring', 'lang', 'langweilig', ['This lesson', 'the last one'], 'That was the ___ film I have ever seen.'],
  ['careful', 'lang', 'vorsichtig', ['My mum', 'my dad'], 'He is the ___ driver I know.'],
  ['modern', 'lang', 'modern', ['The new station', 'the old one'], 'This is the ___ building in the city.'],
  ['useful', 'lang', 'nützlich', ['A smartphone', 'a watch'], 'This is the ___ app on my phone.'],
  ['delicious', 'lang', 'köstlich', ['Grandma\'s cake', 'the cake from the shop'], 'This is the ___ pizza in town.'],
  ['intelligent', 'lang', 'intelligent', ['A dolphin', 'a fish'], 'She is one of the ___ students in our year.'],
  ['colourful', 'lang', 'bunt', ['Autumn', 'winter'], 'This is the ___ market in the city.'],
  ['helpful', 'lang', 'hilfsbereit', ['The new librarian', 'the old one'], 'He is the ___ person in the office.'],
  ['deep', 'kurz', 'tief', ['The Pacific', 'the Atlantic'], 'Lake Baikal is the ___ lake in the world.'],
  ['bright', 'kurz', 'hell', ['The sun', 'the moon'], 'Sirius is the ___ star in the night sky.'],
  ['dark', 'kurz', 'dunkel', ['The forest', 'the park'], 'December has the ___ evenings of the year.'],
  ['smart', 'kurz', 'klug', ['A dolphin', 'a goldfish'], 'She is the ___ student in our class.'],
  ['sweet', 'kurz', 'süß', ['Honey', 'sugar'], 'These are the ___ strawberries I have ever eaten.'],
  ['quiet', 'kurz', 'ruhig, leise', ['The library', 'the canteen'], 'This is the ___ room in the house.'],
  ['close', 'e', 'nah', ['The bakery', 'the supermarket'], 'Who is your ___ friend?'],
  ['fine', 'e', 'fein', ['This sand', 'the sand on the other beach'], 'This is the ___ chocolate in the shop.'],
  ['pale', 'e', 'blass', ['Tom', 'his brother'], 'She was the ___ person in the room after the boat trip.'],
  ['sad', 'dopp', 'traurig', ['This song', 'the last one'], 'That was the ___ film I have seen this year.'],
  ['red', 'dopp', 'rot', ['Your face', 'a tomato'], 'These are the ___ apples on the tree.'],
  ['mad', 'dopp', 'verrückt', ['His new idea', 'the old one'], 'That was the ___ idea I have ever heard.'],
  ['crazy', 'y', 'verrückt', ['My brother', 'my sister'], 'This is the ___ rollercoaster in the park.'],
  ['friendly', 'y', 'freundlich', ['The new neighbours', 'the old ones'], 'She is the ___ waitress in the café.'],
  ['ugly', 'y', 'hässlich', ['This jumper', 'that one'], 'It was the ___ building in the street.'],
  ['sunny', 'y', 'sonnig', ['Spain', 'Scotland'], 'Yesterday was the ___ day of the month.'],
  ['tidy', 'y', 'ordentlich', ['My desk', 'my brother\'s desk'], 'Her room is the ___ room in the house.'],
  ['dry', 'y', 'trocken', ['The desert', 'the steppe'], 'The Atacama is one of the ___ places on Earth.'],
  ['wealthy', 'y', 'wohlhabend', ['Her uncle', 'her aunt'], 'He is one of the ___ men in the city.'],
  ['successful', 'lang', 'erfolgreich', ['The second album', 'the first one'], 'She is the ___ singer in the country.'],
  ['exhausting', 'lang', 'anstrengend', ['The hike', 'the bike ride'], 'That was the ___ day of the trip.'],
  ['peaceful', 'lang', 'friedlich', ['The village', 'the city'], 'This is the ___ place I know.'],
  ['crowded', 'lang', 'überfüllt', ['The train', 'the bus'], 'Oxford Street is one of the ___ streets in London.'],
  ['convenient', 'lang', 'praktisch, günstig', ['The bus', 'the tram'], 'What is the ___ time for you?'],
  ['reliable', 'lang', 'zuverlässig', ['The new car', 'the old one'], 'He is the ___ player in the team.'],
  ['amazing', 'lang', 'erstaunlich', ['The second show', 'the first one'], 'This is the ___ view I have ever seen.'],
  ['generous', 'lang', 'großzügig', ['My aunt', 'my uncle'], 'She is the ___ person I know.'],
  ['good', 'unr', 'gut', ['This pizza', 'the last one'], 'This is the ___ day of the holidays.'],
  ['bad', 'unr', 'schlecht', ['The weather today', 'the weather yesterday'], 'That was the ___ film of the year.'],
  ['far', 'unr', 'weit', ['Australia', 'America'], 'Pluto is one of the ___ objects from the sun.'],
  ['little', 'unr', 'wenig', ['I have ___ time than you.|less', ''], 'He has the ___ money of all of us.'],
  ['much', 'unr', 'viel', ['She has ___ homework than me.|more', ''], 'Who has the ___ money in your family?']
];
const IRR = { good: ['better', 'best'], bad: ['worse', 'worst'], far: ['farther|further', 'farthest|furthest'], little: ['less', 'least'], much: ['more', 'most'] };
export function forms(a, k){
  if(IRR[a]) return [IRR[a][0].split('|'), IRR[a][1].split('|')];
  if(k === 'lang') return [[`more ${a}`], [`most ${a}`]];
  if(k === 'e') return [[a + 'r'], [a + 'st']];
  if(k === 'dopp') return [[a + a.slice(-1) + 'er'], [a + a.slice(-1) + 'est']];
  if(k === 'y') return [[a.slice(0, -1) + 'ier'], [a.slice(0, -1) + 'iest']];
  return [[a + 'er'], [a + 'est']];
}
// typische falsche Formen (für „Welche Form ist richtig?“)
function wrong(a, k, which){
  const [c, s] = forms(a, k), right = which === 0 ? c[0] : s[0];
  const er = which === 0 ? 'er' : 'est', mm = which === 0 ? 'more' : 'most';
  const out = new Set();
  if(k === 'lang') { out.add(a + er); out.add(`${mm} ${a}${er}`); }
  else if(k === 'unr') { out.add(a + er); out.add(`${mm} ${a}`); out.add(which === 0 ? `more ${right}` : `most ${right}`); }
  else {
    out.add(`${mm} ${right}`);
    if(k === 'dopp') out.add(a + er);
    if(k === 'y') out.add(a + er);
    if(k === 'e') out.add(a + er);
    out.add(`${mm} ${a}`);
  }
  out.delete(right);
  return [...out];
}
export const ADJ = RAW.map(([a, k, de, cmp, sup]) => ({ a, k, de, cmp, sup }));

const pick = l => l[Math.floor(Math.random() * l.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const lowFirst = s => s.replace(/^(A|An|The|My|Our|Your|This|That)\b/, m => m.toLowerCase());
const isAre = s => /^(The Netherlands|Maths|Physics|The Pacific|The Atlantic|Honey|Your face|This sand)$/i.test(s) ? 'is' : /^(I|you|we|they)$/i.test(s) || / and /.test(s) || /s$/.test(s.split(' ').pop()) && !/(ss|us|is)$/.test(s.split(' ').pop()) ? 'are' : 'is';

export const TASKS = [
  { id: 'formen', title: 'Formen bilden' },
  { id: 'vergleich', title: 'Vergleich mit than' },
  { id: 'superlativ', title: 'Superlativ' },
  { id: 'asas', title: 'as … as' },
  { id: 'wahl', title: 'Welche Form ist richtig?' },
  { id: 'jedesto', title: 'je … desto' }
];
const JEDESTO = [
  ['The ___ (old) you get, the ___ (wise) you become.', 'older', 'wiser'],
  ['The ___ (much) you practise, the ___ (good) you get.', 'more', 'better'],
  ['The ___ (long) we waited, the ___ (angry) we got.', 'longer', 'angrier'],
  ['The ___ (early) you start, the ___ (soon) you finish.', 'earlier', 'sooner'],
  ['The ___ (hot) it is, the ___ (much) water you need.', 'hotter', 'more'],
  ['The ___ (expensive) the hotel, the ___ (comfortable) the beds.', 'more expensive', 'more comfortable'],
  ['The ___ (big) the city, the ___ (noisy) it is.', 'bigger', 'noisier'],
  ['The ___ (difficult) the test, the ___ (proud) I am when I pass it.', 'more difficult', 'prouder'],
  ['The ___ (little) you sleep, the ___ (tired) you feel.', 'less', 'more tired'],
  ['The ___ (fast) you drive, the ___ (dangerous) it gets.', 'faster', 'more dangerous']
];

// opts: { kinds: [...], tasks: [...], recent: [] }
export function adjTask({ kinds, tasks, recent = [] }){
  const pool = ADJ.filter(x => kinds.includes(x.k));
  for(let i = 0; i < 40; i++){
    const t = pick(tasks.length ? tasks : ['formen']);
    if(t === 'jedesto'){
      const [s, x, y] = pick(JEDESTO);
      if(recent.includes(s)) continue;
      return { task: t, sentence: s, blanks: [[x], [y]], info: 'je … desto: The + Komparativ …, the + Komparativ …' };
    }
    if(!pool.length) return null;
    const w = pick(pool), [c, s] = forms(w.a, w.k), kt = KINDS.find(k => k.id === w.k).title;
    const info = `${w.a} – ${c[0]} – the ${s[0]} · ${kt}`;
    let task;
    if(t === 'formen') task = { task: t, sentence: `${w.a} (${w.de}) → ___ → the ___`, blanks: [c, s], info };
    if(t === 'vergleich'){
      if(!w.cmp[1]){ const [sent, ans] = w.cmp[0].split('|'); task = { task: t, sentence: sent.replace('___', `___ (${w.a})`), blanks: [[ans]], info }; }
      else { const [A, B] = w.cmp; task = { task: t, sentence: `${A} ${isAre(A)} ___ (${w.a}) than ${B}.`, blanks: [c], info }; }
    }
    if(t === 'superlativ') task = { task: t, sentence: w.sup.replace('___', `___ (${w.a})`), blanks: [s], info };
    if(t === 'asas'){
      if(!w.cmp[1]) continue;
      const [A, B] = w.cmp, be = isAre(A);
      if(['far', 'little', 'much'].includes(w.a)) continue;
      const v = Math.random() < .5 ? 0 : Math.random() < .5 ? 1 : 2;
      if(v === 0){
        const opts = shuffle([`not as ${w.a} as`, `as ${w.a} as`, `${c[0]} than`]);
        task = { task: t, question: `${A} ${be} ${c[0]} than ${B}. → ${cap(B)} ${isAre(B)} ___ ${lowFirst(A)}.`, options: opts, correct: opts.indexOf(`not as ${w.a} as`), info: 'not as … as = weniger … als' };
      } else if(v === 1) task = { task: t, sentence: `${A} ${be} just as ___ (${w.a}) as ${B} – they are the same.`, blanks: [[w.a]], info: 'as + Grundform + as = genauso … wie' };
      else task = { task: t, sentence: `${A} ${be} not as ___ (${w.a}) as ${B}.`, blanks: [[w.a]], info: 'not as + Grundform + as = nicht so … wie' };
    }
    if(t === 'wahl'){
      const which = Math.random() < .5 ? 0 : 1, right = which ? `the ${s[0]}` : c[0];
      const wr = wrong(w.a, w.k, which).slice(0, 2).map(x => which ? `the ${x}` : x);
      if(wr.length < 2) continue;
      const opts = shuffle([right, ...wr]);
      task = { task: t, question: `${which ? 'Superlativ' : 'Komparativ'} von „${w.a}“:`, options: opts, correct: opts.indexOf(right), info };
    }
    if(!task) continue;
    const key = task.sentence || task.question;
    if(recent.includes(key)) continue;
    task.word = { en: w.a, de: w.de };
    return task;
  }
  return null;
}
