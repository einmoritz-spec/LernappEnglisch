// Bausteine in die richtige Reihenfolge bringen: Satzstellung (Wörter) und Anagramme (Buchstaben)
import { esc, shuffleNew } from '../util.js';
import { makeCard } from './card.js';
import { same } from '../check.js';

const KEEP_CAPITAL = /^(I|I'm|Berlin|London|Munich|English|Tom|Monday|Sunday)$/;

function tokenGame({ set, ctx, units, renderContext, solutionText }){
  let rows;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      rows.forEach((r, i) => {
        const ok = r.answer.join('|') === units[i].target.join('|') || (!units[i].cls && r.pool.length === 0 && same(r.answer.join(' '), [units[i].target.join(' ')]));
        r.el.classList.toggle('ok', ok); r.el.classList.toggle('bad', !ok);
        if(ok) c++;
      });
      return { correct: c, total: rows.length };
    },
    solve(){ rows.forEach((r, i) => { r.answer = [...units[i].target]; r.pool = []; draw(i); r.el.classList.add('ok'); }); },
    reset: start
  });
  card.body.classList.add('cols2');
  function start(){
    rows = units.map(u => ({ pool: shuffleNew(u.target.map((t, k) => ({ t, k }))).map(x => x.t), answer: [], el: null }));
    card.body.innerHTML = units.map((u, i) => `<div class="order" data-row="${i}">${renderContext(i)}
      <div class="order-answer"></div><div class="order-pool"></div></div>`).join('');
    rows.forEach((r, i) => { r.el = card.body.querySelector(`[data-row="${i}"]`); draw(i); });
  }
  function draw(i){
    const r = rows[i], cls = units[i].cls || '';
    r.el.querySelector('.order-answer').innerHTML = r.answer.length
      ? r.answer.map((t, k) => `<button class="tok placed ${cls}" data-from="a" data-k="${k}">${esc(t)}</button>`).join('') + (units[i].end ? `<span>${esc(units[i].end)}</span>` : '')
      : '<span class="placeholder">Antippen in der richtigen Reihenfolge …</span>';
    r.el.querySelector('.order-pool').innerHTML = r.pool.map((t, k) => `<button class="tok ${cls}" data-from="p" data-k="${k}">${esc(t)}</button>`).join('');
  }
  card.body.addEventListener('click', e => {
    const b = e.target.closest('.tok');
    if(!b) return;
    const i = +b.closest('.order').dataset.row, r = rows[i], k = +b.dataset.k;
    r.el.classList.remove('ok', 'bad');
    if(b.dataset.from === 'p') r.answer.push(r.pool.splice(k, 1)[0]);
    else r.pool.push(r.answer.splice(k, 1)[0]);
    draw(i);
  });
  start();
  return card.el;
}

// {title, items:["She always eats breakfast at seven.", …]}
export function order(set, ctx){
  const units = set.items.map(sentence => {
    const m = sentence.match(/^(.*?)([.?!]*)$/);
    const toks = m[1].split(/\s+/);
    if(!KEEP_CAPITAL.test(toks[0])) toks[0] = toks[0].charAt(0).toLowerCase() + toks[0].slice(1);
    return { target: toks, end: m[2] };
  });
  return tokenGame({ set, ctx, units, renderContext: () => '' });
}

// {title, items:[{context, answer}]}
export function anagram(set, ctx){
  const units = set.items.map(it => ({ target: it.answer.split(''), cls: 'letter' }));
  return tokenGame({ set, ctx, units, renderContext: i => `<p class="context">${esc(set.items[i].context)}</p>` });
}
