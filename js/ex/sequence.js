// Reihenfolge herstellen: Abschnitte/Sätze ziehen oder mit den Pfeilen verschieben
import { esc, shuffle, icon } from '../util.js';
import { makeCard } from './card.js';

// {title, items:[…] in richtiger Reihenfolge}
export function sequence(set, ctx){
  let order, state = null;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      state = order.map((i, p) => i === p);
      draw();
      return { correct: state.filter(Boolean).length, total: order.length };
    },
    solve(){ order = set.items.map((_, i) => i); state = order.map(() => true); draw(); },
    reset: start
  });
  function start(){
    const n = set.items.length;
    do { order = shuffle(set.items.map((_, i) => i)); } while(n > 2 && order.filter((x, p) => x === p).length > 1);
    state = null; draw();
  }
  function draw(){
    card.body.innerHTML = `<ol class="seq">${order.map((i, p) => `
      <li class="seq-row ${state ? (state[p] ? 'ok' : 'bad') : ''}" draggable="true" data-p="${p}">
        <span class="seq-n">${p + 1}</span>
        <span class="seq-grip" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="seq-t">${esc(set.items[i])}</span>
        <span class="seq-mv"><button type="button" data-mv="-1" ${p ? '' : 'disabled'} aria-label="nach oben">${icon('cup')}</button><button type="button" data-mv="1" ${p < order.length - 1 ? '' : 'disabled'} aria-label="nach unten">${icon('cdown')}</button></span>
      </li>`).join('')}</ol>`;
  }
  const move = (from, to) => {
    if(to < 0 || to >= order.length || from === to) return;
    const [x] = order.splice(from, 1); order.splice(to, 0, x);
    if(state){ state = null; card.clearResult(); }
    draw();
    const row = card.body.querySelector(`.seq-row[data-p="${to}"]`);
    row?.classList.add('moved');
  };
  card.body.addEventListener('click', e => {
    const b = e.target.closest('[data-mv]'); if(!b) return;
    const p = +b.closest('.seq-row').dataset.p, to = p + +b.dataset.mv;
    move(p, to);
    card.body.querySelector(`.seq-row[data-p="${to}"] [data-mv="${b.dataset.mv}"]`)?.focus();
  });
  let drag = null;
  card.body.addEventListener('dragstart', e => { const r = e.target.closest('.seq-row'); if(!r) return; drag = +r.dataset.p; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); requestAnimationFrame(() => r.classList.add('dragging')); });
  card.body.addEventListener('dragend', () => { drag = null; card.body.querySelectorAll('.dragging,.over-top,.over-bot').forEach(x => x.classList.remove('dragging', 'over-top', 'over-bot')); });
  card.body.addEventListener('dragover', e => {
    const r = e.target.closest('.seq-row'); if(!r || drag === null) return;
    e.preventDefault();
    const top = e.clientY < r.getBoundingClientRect().top + r.offsetHeight / 2;
    card.body.querySelectorAll('.over-top,.over-bot').forEach(x => x.classList.remove('over-top', 'over-bot'));
    r.classList.add(top ? 'over-top' : 'over-bot');
  });
  card.body.addEventListener('drop', e => {
    const r = e.target.closest('.seq-row'); if(!r || drag === null) return;
    e.preventDefault();
    let to = +r.dataset.p + (r.classList.contains('over-bot') ? 1 : 0);
    if(drag < to) to--;
    const from = drag; drag = null;
    move(from, to);
  });
  start();
  return card.el;
}
