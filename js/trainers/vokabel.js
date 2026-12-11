// Vokabel-Trainer: alle Themenwortschätze gemischt – Auswahl nach Thema (nach Klassen gruppiert) und Aufgabenart
import { trainer } from '../ex/trainer.js';
import { entries, load } from '../data.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const themes = () => entries.filter(e => e.type === 'vocab');
const groups = () => {
  const g = {};
  themes().forEach(e => { const k = e.grade ? `Klasse ${e.grade}` : 'Weitere'; (g[k] = g[k] || []).push([e.id, e.title.split(' – ')[0]]); });
  return Object.entries(g).sort((a, b) => (parseInt(a[0].slice(7)) || 99) - (parseInt(b[0].slice(7)) || 99)).map(([label, options]) => ({ label, options }));
};
// englische Antworten: „to look after“ → auch „look after“; „/“ trennt Varianten
const enAlts = en => String(en).split(/\s*\/\s*|\s*;\s*/).flatMap(x => [x, x.replace(/^to /, ''), x.replace(/\s*\(.*?\)\s*/g, ' ').trim()]).filter((x, i, a) => x && a.indexOf(x) === i);
const firstDe = de => String(de).split(/\s*[;,]\s*/)[0];

function make(f, recent, data){
  const pool = data.filter(w => f.themen.includes(w.theme));
  if(pool.length < 4) return null;
  for(let i = 0; i < 40; i++){
    const task = pick(f.aufgaben), w = pick(pool), key = task + ':' + w.en;
    if(recent.includes(key)) continue;
    const base = { word: { en: w.en, de: w.de }, info: `${w.en} = ${w.de} · Thema: ${w.themeTitle}`, key };
    if(task === 'deen') return { ...base, type: 'type', question: `${w.de} – auf Englisch:`, answers: enAlts(w.en), badge: 'Deutsch → Englisch' };
    if(task === 'ende'){
      const others = shuffle(pool.filter(x => x.de !== w.de)).slice(0, 3).map(x => firstDe(x.de));
      const opts = shuffle([firstDe(w.de), ...others]);
      if(new Set(opts).size < 4) continue;
      return { ...base, type: 'mc', question: `Was bedeutet „${w.en}“?`, options: opts, correct: opts.indexOf(firstDe(w.de)), badge: 'Englisch → Deutsch' };
    }
    if(task === 'satz'){
      if(!w.example || !/\[.+\]/.test(w.example)) continue;
      const word = w.example.match(/\[([^\]]+)\]/)[1];
      return { ...base, type: 'blanks', sentence: w.example.replace(/\[[^\]]+\]/, `___ (${firstDe(w.de)})`), blanks: [[word]], badge: 'Lückensatz' };
    }
    if(task === 'wahl'){
      if(!w.example || !/\[.+\]/.test(w.example)) continue;
      const word = w.example.match(/\[([^\]]+)\]/)[1];
      const others = shuffle(pool.filter(x => x.example && x.en !== w.en)).slice(0, 3).map(x => x.example.match(/\[([^\]]+)\]/)?.[1]).filter(Boolean);
      const opts = shuffle([word, ...others]);
      if(new Set(opts.map(o => o.toLowerCase())).size < 4) continue;
      return { ...base, type: 'mc', question: w.example.replace(/\[[^\]]+\]/, '___'), options: opts, correct: opts.indexOf(word), badge: 'Welches Wort passt?' };
    }
  }
  return null;
}

export const vokabeltrainer = trainer({
  key: 'tr_vokabel',
  source: 'Vokabel-Trainer',
  get filters(){
    return [
      { id: 'themen', label: 'Themen', kind: 'pick', groups: groups(), allLabel: 'alle Themen' },
      { id: 'aufgaben', label: 'Aufgaben', kind: 'multi', options: [['deen', 'Deutsch → Englisch'], ['ende', 'Englisch → Deutsch'], ['satz', 'Lückensatz'], ['wahl', 'Welches Wort passt?']], allLabel: 'alle Aufgaben' }
    ];
  },
  defaults: k => {
    const t = themes();
    const mine = k ? t.filter(e => (e.grade || 0) === k || (e.grade || 0) === k - 1) : t;
    return { themen: (mine.length ? mine : t).map(e => e.id), aufgaben: ['deen', 'ende', 'satz', 'wahl'] };
  },
  load: async () => {
    const out = [];
    await Promise.all(themes().map(async e => { const d = await load(e.file); d.words.forEach(w => out.push({ ...w, theme: e.id, themeTitle: e.title.split(' – ')[0] })); }));
    return out;
  },
  make
});
