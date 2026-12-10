// Fehler merken und Regel-Hinweise: falsche Antworten landen unter Training › Meine Fehler
import { store } from './store.js';
import { load, entryByKey, href } from './data.js';
import { openOverlay } from './shell.js';
import { esc, icon } from './util.js';

// kind: 's' = Lückensatz {sentence, answers|blanks}, 'm' = Multiple Choice {question, options, correctIndex}
export function note(ctx, kind, item, ok){
  if(!ctx || ctx.noMistakes) return;
  const k = kind + ':' + (item.sentence || item.question);
  if(ok) store.removeMistake(k);
  else {
    const clean = kind === 's' ? { sentence: item.sentence, ...(item.blanks ? { blanks: item.blanks } : { answers: item.answers }) }
      : { question: item.question, options: item.options, correctIndex: item.correctIndex };
    store.addMistake({ k, f: kind, it: clean, src: item._src || ctx.src || '' });
  }
}

// Erklärung eines Grammatikthemas als Fenster über der Übung
export async function openRule(key){
  const e = entryByKey(key);
  if(!e) return;
  const d = await load(e.file);
  const html = await load(e.file.replace(/[^/]+$/, d.explanation));
  const box = openOverlay(`<div class="dialog rule-pop" role="dialog" aria-label="Erklärung">
    <div class="dialog-head"><b style="flex:1">${esc(d.title)}</b><a class="btn ghost small" href="${href(e)}">Ganze Seite</a></div>
    <div class="dialog-body explain">${html}</div></div>`);
  box.querySelector('a').addEventListener('click', () => { document.getElementById('overlay').hidden = true; });
}
export function ruleHint(key){
  const e = entryByKey(key);
  if(!e || e.type !== 'topic') return null;
  const div = document.createElement('div');
  div.className = 'rule-hint'; div.hidden = true;
  div.innerHTML = `<span>Nicht alles richtig – die Regel noch einmal ansehen?</span><a href="#" data-rule>Erklärung: ${esc(e.title)}</a>`;
  div.querySelector('[data-rule]').addEventListener('click', ev => { ev.preventDefault(); openRule(key); });
  return div;
}
