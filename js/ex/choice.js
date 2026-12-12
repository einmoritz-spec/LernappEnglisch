// Auswahl-Aufgaben: Multiple Choice, Richtig/Falsch, Form + Begründung
import { esc, words, shuffle } from '../util.js';
import { makeCard } from './card.js';
import { note } from '../mistakes.js';

// Betonte Silbe: „pho-TO-graph“ → betonte Silbe fett unterstrichen, alles klein
function stress(o){
  const t = String(o), parts = t.split('-');
  if(parts.length < 2 || !/^[A-Za-z-]+$/.test(t)) return esc(t);
  const up = parts.filter(x => x.length > 1 && x === x.toUpperCase());
  if(up.length !== 1 || parts.some(x => x !== x.toLowerCase() && x !== x.toUpperCase())) return esc(t);
  return parts.map(x => x === up[0] ? `<u>${esc(x.toLowerCase())}</u>` : esc(x)).join('-');
}
const KEYS = 'ABCDEF';
function optionGroup(options, attrs, keys = true){
  return `<div class="opts">${options.map((o, k) =>
    `<button class="opt ${String(o).length > 34 ? 'long' : ''}${stress(o).includes('<u>') ? ' nw' : ''}" ${attrs} data-o="${k}">${keys ? `<kbd class="key">${KEYS[k]}</kbd>` : ''}<span>${stress(o)}</span></button>`).join('')}</div>`;
}
// Auswahl; die Frage merkt sich, dass sie beantwortet ist (für Tastatur und Anzeige)
function pick(b){
  const group = b.parentElement;
  group.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b));
  const q = b.closest('.mc-q, .tf');
  if(q){ q.classList.add('answered'); q.classList.remove('ok', 'bad'); }
}
function wireSelect(body){
  body.addEventListener('click', e => {
    const b = e.target.closest('.opt');
    if(!b || b.disabled) return;
    pick(b);
    const q = b.closest('.mc-q'); if(q) focusQ(body, nextQ(body, q));
  });
  body.addEventListener('mouseover', e => { const q = e.target.closest('.mc-q'); if(q) focusQ(body, q, true); });
  activeBody = body;
  body.addEventListener('pointerdown', () => activeBody = body);
}
// Tastatur: A–D wählt in der aktuellen Frage, Enter prüft
let activeBody = null;
const nextQ = (body, q) => { const all = [...body.querySelectorAll('.mc-q')], i = all.indexOf(q);
  return all.slice(i + 1).find(x => !x.classList.contains('answered')) || all.find(x => !x.classList.contains('answered')) || null; };
function focusQ(body, q, soft){
  if(!soft || !body.querySelector('.mc-q.cur:hover')) body.querySelectorAll('.mc-q.cur').forEach(x => x.classList.remove('cur'));
  if(q) q.classList.add('cur');
}
document.addEventListener('keydown', e => {
  if(!activeBody || !activeBody.isConnected || activeBody.offsetParent === null) return;
  if(e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toUpperCase();
  if(KEYS.includes(k) && k.length === 1){
    const q = activeBody.querySelector('.mc-q.cur') || activeBody.querySelector('.mc-q:not(.answered)');
    const b = q?.querySelectorAll('.opts')[0]?.querySelectorAll('.opt')[KEYS.indexOf(k)];
    if(!b) return;
    e.preventDefault(); pick(b); focusQ(activeBody, nextQ(activeBody, q));
    if(q.getBoundingClientRect().bottom > innerHeight - 80) q.nextElementSibling?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else if(e.key === 'Enter'){
    const btn = activeBody.closest('.card')?.querySelector('[data-a="check"]');
    if(btn){ e.preventDefault(); btn.click(); }
  }
});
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
const clear = body => { body.querySelectorAll('.opt').forEach(x => x.classList.remove('sel', 'ok', 'bad'));
  body.querySelectorAll('.mc-q, .tf').forEach(q => q.classList.remove('ok', 'bad', 'answered', 'cur')); };
const state = (q, ok, picked) => { q.classList.toggle('ok', ok); q.classList.toggle('bad', !ok && picked); q.classList.toggle('miss', !ok && !picked); };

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
        state(q, ok, picked);
        if(ok) c++;
        if(picked){ if(!ctx.keepOrder) note(ctx, 'm', set0.items[i], ok); ctx.onItem?.(set0.items[i], ok); }
      });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  const long = set.items.some(it => it.question.length > 90 || it.options.some(o => o.length > 40));
  card.body.innerHTML = `<div class="mc-list ${long || ctx.single ? 'single' : ''}">${set.items.map((it, i) => `
    <div class="mc-q"><p><span class="qn">${i + 1}</span><span>${words(it.question)}</span></p>${optionGroup(it.options, '')}</div>`).join('')}</div>`;
  wireSelect(card.body);
  return card.el;
}

// {title, items:[{statement, true}]}
export function truefalse(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      let c = 0;
      card.body.querySelectorAll('.tf').forEach((row, i) => { const g = row.querySelector('.opts'), picked = chosen(g) >= 0, ok = mark(g, set.items[i].true ? 0 : 1); state(row, ok, picked); if(ok) c++; });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  card.body.innerHTML = set.items.map((it, i) => `
    <div class="tf"><p><span class="qn">${i + 1}</span><span>${words(it.statement)}</span></p>${optionGroup(['richtig', 'falsch'], '', false)}</div>`).join('');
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
        state(q, a && b, chosen(g1) >= 0 || chosen(g2) >= 0);
        if(a && b) c++;
      });
      return { correct: c, total: set.items.length };
    },
    reset: () => clear(card.body)
  });
  card.body.innerHTML = `<div class="mc-list single">${set.items.map((it, i) => `
    <div class="mc-q"><p><span class="qn">${i + 1}</span><span>${words(it.question)}</span></p>
      <div class="mc-label">Form</div>${optionGroup(it.options, '', false)}
      <div class="mc-label">Begründung</div>${optionGroup(it.reasons, '', false)}
    </div>`).join('')}</div>`;
  wireSelect(card.body);
  return card.el;
}
