// Lückensätze und Lückentexte
import { esc, words, shuffle } from '../util.js';
import { same, splitBlanks, blanksOf } from '../check.js';
import { makeCard, inputWidth } from './card.js';
import { note } from '../mistakes.js';

function sentenceHtml(sentence, width, item){
  const parts = splitBlanks(sentence);
  return parts.map((p, b) => words(p) + (b < parts.length - 1
    ? `<input class="blank" data-i="${item}" data-b="${b}" style="width:${width}" autocomplete="off" autocapitalize="off" spellcheck="false">`
    : '')).join('');
}

function checker(card, getAlts, onItem){
  const inputs = () => [...card.body.querySelectorAll('input.blank')];
  return {
    check(){
      const groups = new Map();
      inputs().forEach(inp => {
        inp.parentElement.querySelectorAll('.solution').forEach(s => s.remove());
        const ok = same(inp.value, getAlts(+inp.dataset.i, +inp.dataset.b));
        inp.classList.toggle('ok', ok); inp.classList.toggle('bad', !ok);
        const g = inp.dataset.i;
        groups.set(g, (groups.get(g) ?? true) && ok);
      });
      if(onItem) groups.forEach((ok, i) => {
        const filled = inputs().some(inp => inp.dataset.i === i && inp.value.trim());
        if(filled || ok) onItem(+i, ok);
      });
      const vals = [...groups.values()];
      return { correct: vals.filter(Boolean).length, total: vals.length };
    },
    solve(){
      inputs().forEach(inp => {
        if(inp.classList.contains('ok')) return;
        if(inp.nextElementSibling?.classList.contains('solution')) return;
        const s = document.createElement('span');
        s.className = 'solution';
        s.textContent = getAlts(+inp.dataset.i, +inp.dataset.b)[0];
        inp.after(s);
      });
    },
    reset(){
      inputs().forEach(inp => { inp.value = ''; inp.classList.remove('ok', 'bad'); });
      card.body.querySelectorAll('.solution').forEach(s => s.remove());
    }
  };
}

// items: [{sentence, answers} | {sentence, blanks}]
export function sentences(set, ctx){
  const items = set.items || set;
  const handlers = {};
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check: () => handlers.check(), solve: () => handlers.solve(), reset: () => handlers.reset() });
  // gleiche Breite für alle Lücken eines Sets – die Feldlänge verrät sonst die Lösung
  const width = inputWidth(items.flatMap(it => blanksOf(it).map(a => a[0])));
  card.body.innerHTML = `<div class="items ${ctx.single ? 'single' : ''}">${items.map((it, i) =>
    `<div class="item"><div>${sentenceHtml(it.sentence, width, i)}</div></div>`).join('')}</div>`;
  Object.assign(handlers, checker(card, (i, b) => blanksOf(items[i])[b] || [], (i, ok) => { note(ctx, 's', items[i], ok); ctx.onItem?.(items[i], ok); }));
  return card.el;
}

// {title, text, blanks:[[…]], words?}
export function gaptext(set, ctx){
  const handlers = {};
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check: () => handlers.check(), solve: () => handlers.solve(), reset: () => handlers.reset() });
  const parts = splitBlanks(set.text);
  const width = inputWidth(set.blanks.map(a => a[0]));
  const html = parts.map((p, b) => words(p) + (b < parts.length - 1
    ? `<input class="blank" data-i="${b}" data-b="0" style="width:${width}" autocomplete="off" autocapitalize="off" spellcheck="false">` : '')).join('');
  card.body.innerHTML = `${set.words ? `<div class="wordbank">${shuffle(set.words).map(w => `<span class="chip">${esc(w)}</span>`).join('')}</div>` : ''}
    <div class="gaptext">${html}</div>`;
  Object.assign(handlers, checker(card, i => set.blanks[i] || []));
  return card.el;
}
