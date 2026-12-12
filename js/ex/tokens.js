// Bausteine in die richtige Reihenfolge bringen: Satzstellung (Wörter) und Anagramme (Buchstaben)
import { esc, icon, shuffleNew } from '../util.js';
import { makeCard } from './card.js';
import { same } from '../check.js';

const KEEP_CAPITAL = /^(I|I'm|Berlin|London|Munich|English|Tom|Monday|Sunday)$/;

function tokenGame({ set, ctx, units, renderContext }){
  let rows;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      rows.forEach((r, i) => {
        const u = units[i], ans = r.answer.map(k => r.pool[k]);
        const ok = ans.join('|') === u.target.join('|') || (!u.cls && ans.length === u.target.length && same(ans.join(' '), [u.target.join(' ')]));
        r.state = ok ? 'ok' : ans.length ? 'bad' : ''; r.wrongAt = ok ? [] : ans.map((t, k) => t !== u.target[k]);
        draw(i);
        if(ok) c++;
      });
      return { correct: c, total: rows.length };
    },
    solve(){ rows.forEach((r, i) => {
      const used = new Set(); r.answer = units[i].target.map(t => { const k = r.pool.findIndex((p, j) => p === t && !used.has(j)); used.add(k); return k; });
      r.state = 'ok'; r.wrongAt = []; draw(i); }); },
    reset: start
  });
  card.body.classList.add('cols2');
  function start(){
    rows = units.map(u => ({ pool: shuffleNew(u.target.map((t, k) => ({ t, k }))).map(x => x.t), answer: [], state: '', wrongAt: [], el: null }));
    card.body.innerHTML = units.map((u, i) => `<div class="order${u.cls ? ' letters' : ''}" data-row="${i}">${renderContext(i)}
      <div class="order-answer"></div><div class="order-pool"></div></div>`).join('');
    rows.forEach((r, i) => { r.el = card.body.querySelector(`[data-row="${i}"]`); draw(i); });
  }
  // erstes Wort im Satz groß anzeigen (nur bei Wörtern, nicht bei Buchstaben)
  const show = (t, k, u) => !u.cls && k === 0 ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  function draw(i){
    const r = rows[i], u = units[i], cls = u.cls || '';
    r.el.classList.toggle('ok', r.state === 'ok'); r.el.classList.toggle('bad', r.state === 'bad');
    r.el.querySelector('.order-answer').innerHTML = (r.answer.length
      ? r.answer.map((p, k) => `<button class="tok placed ${cls}${r.wrongAt[k] ? ' wrong' : ''}" data-from="a" data-k="${k}">${esc(show(r.pool[p], k, u))}</button>`).join('')
      : `<span class="placeholder">${u.cls ? 'Buchstaben antippen …' : 'Wörter antippen …'}</span>`)
      + (r.answer.length && r.answer.length < r.pool.length ? '<span class="caret"></span>' : '')
      + (u.end && r.answer.length ? `<span class="end">${esc(u.end)}</span>` : '')
      + (r.state ? `<span class="o-state">${icon(r.state === 'ok' ? 'check' : 'x')}</span>` : '');
    r.el.querySelector('.order-pool').innerHTML = r.pool.map((t, k) => `<button class="tok ${cls}" data-from="p" data-k="${k}" ${r.answer.includes(k) ? 'disabled' : ''}>${esc(t)}</button>`).join('');
  }
  card.body.addEventListener('click', e => {
    const b = e.target.closest('.tok');
    if(!b || b.disabled) return;
    const i = +b.closest('.order').dataset.row, r = rows[i], k = +b.dataset.k;
    r.state = ''; r.wrongAt = [];
    if(b.dataset.from === 'p') r.answer.push(k);
    else r.answer.splice(k, 1);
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
