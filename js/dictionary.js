// Wörterbuch für die Rechtsklick-Übersetzung: findet auch gebeugte Formen (went → go, cities → city)
import { load, entries } from './data.js';
import { store } from './store.js';

let dict = {}, forms = {};

export async function initDictionary(){
  const d = await load('woerterbuch.json');
  dict = { ...d.words }; forms = d.forms || {};
  // Vokabeln aus dem Themenwortschatz ergänzen
  const units = entries.filter(e => e.type === 'vocab');
  const lists = await Promise.all(units.map(u => load(u.file).catch(() => null)));
  lists.forEach(l => l && l.words.forEach(w => {
    const k = w.en.toLowerCase().replace(/^to\s+/, '').replace(/\s*\(.*?\)\s*/g, '').trim();
    if(!dict[k]) dict[k] = w.de;
  }));
}

function candidates(w){
  const c = [w];
  if(forms[w]) c.push(forms[w]);
  if(/ies$/.test(w)) c.push(w.slice(0, -3) + 'y');
  if(/(sses|shes|ches|xes|zes|oes)$/.test(w)) c.push(w.slice(0, -2));
  if(/s$/.test(w) && w.length > 3) c.push(w.slice(0, -1));
  if(/'s$/.test(w)) c.push(w.slice(0, -2));
  for(const [suf, min] of [['ing', 5], ['ed', 4], ['er', 4], ['est', 5]]){
    if(w.endsWith(suf) && w.length > min){
      const b = w.slice(0, -suf.length);
      c.push(b, b + 'e');
      if(/([b-df-hj-np-tv-z])\1$/.test(b)) c.push(b.slice(0, -1));
      if(/i$/.test(b)) c.push(b.slice(0, -1) + 'y');
    }
  }
  if(/ly$/.test(w)){ c.push(w.slice(0, -2)); if(/ily$/.test(w)) c.push(w.slice(0, -3) + 'y'); }
  return c;
}

export function translate(word){
  const w = word.toLowerCase().replace(/[’]/g, "'").replace(/^'+|'+$/g, '');
  const own = store.dict();
  for(const c of candidates(w)){
    if(own[c]) return { lemma: c, de: own[c] };
    if(dict[c]) return { lemma: c, de: dict[c] };
  }
  return null;
}
