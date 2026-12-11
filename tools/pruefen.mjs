// Prüft alle Inhaltsdateien auf typische Fehler.  Aufruf:  node tools/pruefen.mjs
import { readFileSync } from 'node:fs';
const root = new URL('../data/', import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const manifest = read('manifest.json');
let fehler = 0, dateien = 0;
const melde = (datei, text) => { fehler++; console.log(`✗ ${datei}: ${text}`); };
const lueckenZahl = s => (String(s).match(/___/g) || []).length;

function pruefeSatz(datei, it, wo){
  const blanks = it.blanks || [it.answers];
  if(!blanks || blanks.some(b => !Array.isArray(b) || !b.length)) return melde(datei, `${wo}: Antworten fehlen – „${it.sentence}“`);
  if(lueckenZahl(it.sentence) !== blanks.length) melde(datei, `${wo}: ${lueckenZahl(it.sentence)} Lücke(n), aber ${blanks.length} Antwort-Gruppe(n) – „${it.sentence}“`);
  for(const m of String(it.sentence).matchAll(/\(([^)]*)\)/g))
    if(/\b\w+(ing|ed)\b/.test(m[1]) && !/\b(going|allowed|interesting|boring|exciting|surprising|amazing|bring|sing|ring|need|succeed|feed|bleed|speed|proceed|hard-working|red|sleeping|running|wooden|tired|bored|interested)\b/.test(m[1]))
      melde(datei, `${wo}: Hinweis „(${m[1]})“ enthält vermutlich eine schon gebeugte Form`);
}
function pruefeMC(datei, it, wo){
  if(!Array.isArray(it.options) || it.correctIndex == null || it.correctIndex >= it.options.length) melde(datei, `${wo}: correctIndex passt nicht zu den Optionen`);
}

for(const tab of manifest.tabs) for(const area of tab.areas) for(const e of area.entries){
  if(!e.file) continue;
  dateien++;
  if(e.type === 'guide'){ try { readFileSync(new URL(e.file, root), 'utf8'); } catch { melde(e.file, 'Datei fehlt'); } continue; }
  let d;
  try { d = read(e.file); } catch(err){ melde(e.file, 'nicht lesbar: ' + err.message); continue; }
  if(e.type === 'topic'){
    try { readFileSync(new URL(e.file.replace(/[^/]+$/, d.explanation), root)); } catch { melde(e.file, 'Erklärung (HTML) fehlt'); }
    Object.entries(d.exercises || {}).forEach(([lv, sets]) => sets.forEach((set, i) => set.forEach((it, k) => pruefeSatz(e.file, it, `${lv} Runde ${i + 1} Nr. ${k + 1}`))));
    Object.entries(d.gapTexts || {}).forEach(([lv, list]) => list.forEach(g => { if(lueckenZahl(g.text) !== g.blanks.length) melde(e.file, `Lückentext „${g.title}“: Zahl der Lücken passt nicht`); }));
    // Wortkasten mit genau so vielen Wörtern wie Lücken verrät die letzten Lösungen (Ausschlussprinzip)
    Object.entries(d.gapTexts || {}).forEach(([lv, list]) => list.forEach(g => { if(g.words && g.words.length <= new Set(g.blanks.map(b => b[0])).size) melde(e.file, `Lückentext „${g.title}“: Wortkasten ohne zusätzliche Ablenker`); }));
    // Mehr Übungen
    (d.more || []).forEach((m, k) => {
      const wo = `Mehr Übungen ${k + 1} (${m.format})`;
      if(!['order', 'free', 'sort', 'spot', 'match', 'mc', 'sentences'].includes(m.format)) melde(e.file, `${wo}: unbekanntes Format`);
      if(m.format === 'spot') m.items.forEach(it => { const n = it.sentence.split(' ').length, w = [].concat(it.wrong); if(w.some(x => x < 0 || x >= n) || !it.answers?.length) melde(e.file, `${wo}: „${it.sentence}“ – falsches Wort außerhalb des Satzes`); });
      if(m.format === 'match' && new Set(m.pairs.map(p => p.right)).size !== m.pairs.length) melde(e.file, `${wo}: doppelte rechte Seite`);
      if(m.format === 'free') m.items.forEach(it => { if(!it.answers?.length) melde(e.file, `${wo}: Lösung fehlt bei „${it.task}“`); });
    });
    (d.multipleChoice || []).forEach((s, i) => s.items.forEach((it, k) => pruefeMC(e.file, it, `MC ${i + 1}.${k + 1}`)));
  }
  if(e.type === 'exercise'){
    d.sets.forEach((s, i) => {
      if(d.type === 'mc') s.items.forEach((it, k) => pruefeMC(e.file, it, `Set ${i + 1} Nr. ${k + 1}`));
      if(d.type === 'gaptext' && lueckenZahl(s.text) !== s.blanks.length) melde(e.file, `Set ${i + 1}: Zahl der Lücken passt nicht`);
      if(d.type === 'sort') s.items.forEach(it => { if(it.cat >= s.categories.length) melde(e.file, `„${it.text}“: Kategorie existiert nicht`); });
    });
  }
  if(e.type === 'text') d.questions.forEach((q, k) => pruefeMC(e.file, q, `Frage ${k + 1}`));
}
console.log(fehler ? `\n${fehler} Problem(e) in ${dateien} Dateien gefunden.` : `✓ ${dateien} Dateien geprüft – alles in Ordnung.`);
process.exit(fehler ? 1 : 0);
