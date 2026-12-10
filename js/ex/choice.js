// Auswahl-Aufgaben: Multiple Choice, Richtig/Falsch, Form + Begründung
import { esc, words, shuffle } from '../util.js';
import { makeCard } from './card.js';
import { note } from '../mistakes.js';

function optionGroup(options, attrs){
  return `<div class="opts">${options.map((o, k) =>
    `<button class="opt ${String(o).length > 38 ? 'long' : ''}" ${attrs} data-o="${k}">${esc(o)}</button>`).join('')}</div>`;
}
function wireSelect(body){
  body.addEventListener('click', e => {
    const b = e.target.closest('.opt');
    if(!b || b.disabled) return;
    const group = b.parentElement;
    group.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b));
  });
}
const chosen = group => { const s = group.querySelector('.opt.sel'); return s ? +s.dataset.o : -1; };
function mark(group, right){
  const pick = chosen(group);
  group.querySelectorAll('.opt').forEach(x => {
    const k = +x.dataset.o;
    x.classList.remove('ok', 'bad');
    if(k === right) x.classList.add('ok');
    else if(k === pick) x.classList.add('bad');
  });
  return pick === right;
}
const clear = body => body.querySelectorAll('.opt').forEach(x => x.classList.remove('sel', 'ok', 'bad'));

// Antwortmöglichkeiten bei jedem Aufruf neu mischen (sonst lernt man die Position statt der Form)
export function shuffleOptions(it){
  const order = shuffle(it.options.map((_, i) => i));
  return { ...it, options: order.map(i => it.options[i]), correctIndex: order.indexOf(it.correctIndex) };
}

// {title, items:[{question, options, correctIndex}]}
export function mc(set0, ctx){
  const set = ctx.keepOrder ? set0 : { ...set0, items: set0.items.map(shuffleOptions) };
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      card.body.querySelectorAll('.mc-q').forEach((q, i) => {
        const g = q.querySelector('.opts'), picked = chosen(g) >= 0, ok = mark(g, set.items[i].correctIndex);
        if(ok) c++;
        if(picked){ if(!ctx.keepOrder) note(ctx, 'm', set0.items[i], ok); ctx.onItem?.(set0.items[i], ok); }
      });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  const long = set.items.some(it => it.question.length > 90 || it.options.some(o => o.length > 40));
  card.body.innerHTML = `<div class="mc-list ${long || ctx.single ? 'single' : ''}">${set.items.map((it, i) => `
    <div class="mc-q"><p>${i + 1}. ${words(it.question)}</p>${optionGroup(it.options, '')}</div>`).join('')}</div>`;
  wireSelect(card.body);
  return card.el;
}

// {title, items:[{statement, true}]}
export function truefalse(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      let c = 0;
      card.body.querySelectorAll('.tf').forEach((row, i) => { if(mark(row.querySelector('.opts'), set.items[i].true ? 0 : 1)) c++; });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  card.body.innerHTML = set.items.map((it, i) => `
    <div class="tf"><p>${i + 1}. ${words(it.statement)}</p>${optionGroup(['richtig', 'falsch'], '')}</div>`).join('');
  wireSelect(card.body);
  return card.el;
}

// {title, items:[{question, options, correctIndex, reasons, correctReasonIndex}]}
export function mcreason(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      let c = 0;
      card.body.querySelectorAll('.mc-q').forEach((q, i) => {
        const it = set.items[i];
        const [g1, g2] = q.querySelectorAll('.opts');
        const a = mark(g1, it.correctIndex), b = mark(g2, it.correctReasonIndex);
        if(a && b) c++;
      });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  card.body.innerHTML = `<div class="mc-list single">${set.items.map((it, i) => `
    <div class="mc-q"><p>${i + 1}. ${words(it.question)}</p>
      <div class="mc-label">Form</div>${optionGroup(it.options, '')}
      <div class="mc-label">Begründung</div>${optionGroup(it.reasons, '')}
    </div>`).join('')}</div>`;
  wireSelect(card.body);
  return card.el;
}
