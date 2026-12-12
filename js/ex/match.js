// Zuordnen: links antippen, dann rechts das Passende (oder umgekehrt).
// Gefundene Paare bekommen eine eigene Farbe und eine Verbindungslinie.
import { esc, shuffle, icon } from '../util.js';
import { makeCard } from './card.js';

const COLORS = ['#17905f', '#2a6fdb', '#c2410c', '#8b3fd1', '#0e8a9a', '#b8860b', '#d6336c', '#4d6b1f', '#1b2b4f', '#a0522d', '#5b6ee1', '#0f766e'];

// {title, pairs:[{left, right}], labels?:[links, rechts]}
export function match(set, ctx){
  let state;
  const labels = set.labels || ctx.labels;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, check: null });
  const foot = document.createElement('div');
  foot.className = 'ex-foot';
  foot.innerHTML = `<button class="btn ghost" data-r>${icon('reset')} Neu mischen</button><span class="m-count"></span><span class="result"></span>`;
  card.el.append(foot);
  const res = foot.querySelector('.result'), count = foot.querySelector('.m-count');

  function start(){
    state = { left: shuffle(set.pairs.map((_, i) => i)), right: shuffle(set.pairs.map((_, i) => i)), done: [], selL: null, selR: null, misses: 0, wrong: new Set(), flash: null };
    res.textContent = ''; res.className = 'result';
    draw();
  }
  const colorOf = i => { const k = state.done.indexOf(i); return k < 0 ? '' : COLORS[k % COLORS.length]; };
  function draw(){
    const btn = (side, i, text) => {
      const c = colorOf(i), sel = (side === 'l' ? state.selL : state.selR) === i, bad = state.flash && state.flash[side] === i;
      return `<button class="mbtn${c ? ' done' : ''}${sel ? ' sel' : ''}${bad ? ' bad' : ''}" data-s="${side}" data-i="${i}" ${c ? `disabled style="--c:${c}"` : ''}><span>${esc(text)}</span></button>`;
    };
    card.body.innerHTML = `<div class="match${labels ? ' labelled' : ''}">
      ${labels ? `<div class="match-lbl">${esc(labels[0])}</div><div></div><div class="match-lbl">${esc(labels[1])}</div>` : ''}
      <div class="match-col">${state.left.map(i => btn('l', i, set.pairs[i].left)).join('')}</div>
      <svg class="match-lines" aria-hidden="true"></svg>
      <div class="match-col">${state.right.map(i => btn('r', i, set.pairs[i].right)).join('')}</div></div>`;
    lines();
    count.textContent = `${state.done.length} / ${set.pairs.length} Paare`;
  }
  // Verbindungslinien zwischen den gefundenen Paaren
  function lines(){
    const svg = card.body.querySelector('.match-lines'); if(!svg) return;
    const box = svg.getBoundingClientRect(); if(!box.width) return;
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = state.done.map(i => {
      const a = card.body.querySelector(`[data-s="l"][data-i="${i}"]`).getBoundingClientRect();
      const b = card.body.querySelector(`[data-s="r"][data-i="${i}"]`).getBoundingClientRect();
      const y1 = a.top + a.height / 2 - box.top, y2 = b.top + b.height / 2 - box.top, w = box.width, c = colorOf(i);
      return `<path d="M0 ${y1} C ${w * .5} ${y1}, ${w * .5} ${y2}, ${w} ${y2}" stroke="${c}"/><circle cx="2" cy="${y1}" r="4" fill="${c}"/><circle cx="${w - 2}" cy="${y2}" r="4" fill="${c}"/>`;
    }).join('');
  }
  new ResizeObserver(lines).observe(card.body);

  card.body.addEventListener('click', e => {
    const b = e.target.closest('.mbtn');
    if(!b || b.disabled || state.flash) return;
    const i = +b.dataset.i;
    if(b.dataset.s === 'l') state.selL = state.selL === i ? null : i; else state.selR = state.selR === i ? null : i;
    if(state.selL !== null && state.selR !== null){
      if(state.selL === state.selR){
        state.done.push(state.selL); state.selL = state.selR = null; draw();
        if(state.done.length === set.pairs.length){
          // Paare, bei denen man sich vertan hat, zählen nicht als richtig – ein Haken gibt es bis ca. 10 % Fehlversuche
          const total = set.pairs.length, correct = total - state.wrong.size;
          card.result(correct, total);
          if(state.misses <= Math.max(1, Math.floor(total / 10))) card.done();
          res.textContent = state.misses ? `Alle gefunden · ${state.misses} Fehlversuch${state.misses > 1 ? 'e' : ''}` : 'Alle gefunden, ohne Fehler!';
          res.className = 'result ' + (state.misses ? 'mid' : 'good');
        }
      } else {
        state.misses++; state.wrong.add(state.selL); state.wrong.add(state.selR);
        state.flash = { l: state.selL, r: state.selR }; draw();
        setTimeout(() => { state.flash = null; state.selL = state.selR = null; draw(); }, 520);
      }
    } else draw();
  });
  foot.querySelector('[data-r]').addEventListener('click', start);
  start();
  return card.el;
}
