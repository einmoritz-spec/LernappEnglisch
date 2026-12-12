// Nach jeder Änderung an data/ ausführen:  node tools/index.mjs
// Schreibt
//   • in data/manifest.json die Anzahl der Übungen je Eintrag (n, parts) – für Häkchen und Fortschrittsbalken,
//   • data/suche.json – den Suchindex (Taste F),
//   • data/dateien.json – die Dateiliste für die Offline-Nutzung (sw.js).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const read = rel => { const t = fs.readFileSync(path.join(DATA, rel), 'utf8'); return rel.endsWith('.json') ? JSON.parse(t) : t; };
const write = (rel, v) => fs.writeFileSync(path.join(DATA, rel), rel === 'manifest.json' ? JSON.stringify(v, null, 1) + '\n' : JSON.stringify(v));

const manifest = read('manifest.json');
const docs = [];
const sum = o => Object.values(o || {}).reduce((a, sets) => a + sets.length, 0);
manifest.tabs.forEach(tab => tab.areas.forEach(area => area.entries.forEach(e => {
  const key = `${tab.id}/${area.id}/${e.id}`, where = `${tab.title} · ${area.title}`;
  delete e.n; delete e.parts;
  if(!e.file){ if(e.type === 'exam') e.n = 1; docs.push({ k: key, t: e.title.replace(/\u00ad/g, ''), w: where, x: '' }); return; }
  const d = read(e.file);
  if(e.type === 'guide'){ docs.push({ k: key, t: e.title.replace(/\u00ad/g, ''), w: where, x: d.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') }); return; }
  if(e.type === 'topic'){
    e.parts = { uebungen: sum(d.exercises), lueckentexte: sum(d.gapTexts), 'multiple-choice': (d.multipleChoice || []).length, ...(d.more ? { mehr: d.more.length } : {}) };
    e.n = Object.values(e.parts).reduce((a, b) => a + b, 0);
  }
  else if(e.type === 'exercise') e.n = d.sets.length;
  else if(e.type === 'vocab') e.n = d.words.some(w => w.example) ? 2 : 1;
  else if(e.type === 'text') e.n = 1 + (d.trueFalse ? 1 : 0) + 1 + 1; // Fragen, Richtig/falsch, (Hör-)Lückentext, Reihenfolge
  else if(e.type === 'open') e.n = 1;
  const texts = [];
  const walk = v => { if(typeof v === 'string') texts.push(v); else if(Array.isArray(v)) v.forEach(walk);
    else if(v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if(!/^(file|id|type|mode|correctIndex|cat|grade|explanation)$/.test(k)) walk(x); }); };
  walk(d);
  if(e.type === 'topic') texts.push(read(e.file.replace(/[^/]+$/, d.explanation)).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' '));
  docs.push({ k: key, t: e.title.replace(/\u00ad/g, ''), w: where, x: [...new Set(texts)].join(' ').replace(/\s+/g, ' ').trim() });
})));
write('manifest.json', manifest);
write('suche.json', docs);

const list = (dir, filter = () => true) => {
  const out = [];
  (function scan(d){ fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(f => {
    const rel = d + '/' + f.name; if(f.isDirectory()) scan(rel); else if(filter(f.name)) out.push(rel); }); })(dir);
  return out.sort();
};
const files = list('data', n => n !== 'dateien.json').map(f => f.slice(5));
const app = ['index.html', 'manifest.webmanifest', ...list('css'), ...list('js'), ...list('assets', n => !/LICENSE|\.txt$/.test(n))];
const hash = crypto.createHash('sha1');
[...app, ...files.map(f => 'data/' + f)].forEach(f => hash.update(f).update(fs.readFileSync(path.join(ROOT, f))));
write('dateien.json', { version: hash.digest('hex').slice(0, 10), app, files });
console.log(`✓ ${docs.length} Einträge gezählt, Suchindex und Dateiliste (${app.length + files.length} Dateien) geschrieben.`);
