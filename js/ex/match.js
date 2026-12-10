// Zuordnen: links anklicken, dann rechts das Passende
import { esc, shuffle } from '../util.js';
import { makeCard } from './card.js';

// {title, pairs:[{left, right}]}
export function match(set, ctx){
  let state;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, check: null });
  const foot = document.createElement('div');
  foot.className = 'ex-foot';
  foot.innerHTML = `<button class="btn ghost" data-r>Neu mischen</button><span class="result"></span>`;
  card.el.append(foot);
  const res = foot.querySelector('.result');

  function start(){
    state = { left: shuffle(set.pairs.map((_, i) => i)), right: shuffle(set.pairs.map((_, i) => i)), done: new Set(), selL: null, selR: null, misses: 0, wrong: new Set() };
    res.textContent = ''; res.className = 'result';
    draw();
  }
  function draw(){
    const btn = (side, i, text) => `<button class="mbtn ${state.done.has(i) ? 'done' : ''} ${(side === 'l' ? state.selL : state.selR) === i ? 'sel' : ''}"
      data-s="${side}" data-i="${i}" ${state.done.has(i) ? 'disabled' : ''}>${esc(text)}</button>`;
    card.body.innerHTML = `<div class="match">
      <div class="match-col">${state.left.map(i => btn('l', i, set.pairs[i].left)).join('')}</div>
      <div class="match-col">${state.right.map(i => btn('r', i, set.pairs[i].right)).join('')}</div></div>`;
  }
  card.body.addEventListener('click', e => {
    const b = e.target.closest('.mbtn');
    if(!b || b.disabled) return;
    const i = +b.dataset.i;
    if(b.dataset.s === 'l') state.selL = state.selL === i ? null : i; else state.selR = state.selR === i ? null : i;
    if(state.selL !== null && state.selR !== null){
      if(state.selL === state.selR){
        state.done.add(state.selL); state.selL = state.selR = null; draw();
        if(state.done.size === set.pairs.length){
          // Paare, bei denen man sich vertan hat, zählen nicht als richtig – ein Haken gibt es bis ca. 10 % Fehlversuche
          const total = set.pairs.length, correct = total - state.wrong.size;
          card.result(correct, total);
          if(state.misses <= Math.max(1, Math.floor(total / 10))) card.done();
          res.textContent = state.misses ? `Alle gefunden · ${state.misses} Fehlversuch${state.misses > 1 ? 'e' : ''}` : 'Alle gefunden, ohne Fehler!';
          res.className = 'result ' + (state.misses ? 'mid' : 'good');
        }
      } else {
        state.misses++; state.wrong.add(state.selL); state.wrong.add(state.selR); draw();
        const m = card.body.querySelector('.match');
        m.classList.add('shake');
        setTimeout(() => { state.selL = state.selR = null; draw(); }, 420);
      }
    } else draw();
  });
  foot.querySelector('[data-r]').addEventListener('click', start);
  start();
  return card.el;
}
