// In Kategorien sortieren: Element antippen, dann Kategorie antippen
import { esc, shuffle } from '../util.js';
import { makeCard } from './card.js';

// {title, categories:[…], items:[{text, cat}], reflection?:{prompt, sample}}
export function sort(set, ctx){
  let assign, order, sel = null;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      card.body.querySelectorAll('.sort-cat .tok').forEach(t => {
        const i = +t.dataset.i, ok = set.items[i].cat === assign[i];
        t.classList.add(ok ? 'ok' : 'bad');
        if(ok) c++;
      });
      return { correct: c, total: set.items.length };
    },
    solve(){ set.items.forEach((it, i) => assign[i] = it.cat); sel = null; draw(); card.body.querySelectorAll('.sort-cat .tok').forEach(t => t.classList.add('ok')); },
    reset: start
  });
  function start(){ assign = {}; sel = null; order = shuffle(set.items.map((_, i) => i)); draw(); }
  function draw(){
    const pool = order.filter(i => assign[i] === undefined);
    const tok = i => `<button class="tok ${sel === i ? 'sel' : ''}" data-i="${i}">${esc(set.items[i].text)}</button>`;
    card.body.innerHTML = `
      <div class="sort-pool">${pool.length ? pool.map(tok).join('') : '<span class="placeholder">Alles einsortiert.</span>'}</div>
      <div class="sort-cats">${set.categories.map((c, k) => `
        <div class="sort-cat ${sel !== null ? 'armed' : ''}" data-c="${k}"><h4>${esc(c)}</h4>
          <div class="items-in">${order.filter(i => assign[i] === k).map(tok).join('')}</div></div>`).join('')}</div>
      ${set.reflection ? `<div class="open-q" style="margin-top:18px"><p>${esc(set.reflection.prompt)}</p>
        <textarea class="field" style="min-height:80px"></textarea>
        <button class="btn ghost small" data-sample style="margin-top:8px">Musterantwort</button>
        <div class="sample" hidden>${esc(set.reflection.sample)}</div></div>` : ''}`;
  }
  card.body.addEventListener('click', e => {
    if(e.target.closest('[data-sample]')){ const s = card.body.querySelector('.sample'); s.hidden = !s.hidden; return; }
    const t = e.target.closest('.tok');
    if(t){
      const i = +t.dataset.i;
      if(t.closest('.sort-cat')){ delete assign[i]; sel = null; }
      else sel = sel === i ? null : i;
      const ta = card.body.querySelector('textarea'), keep = ta && ta.value;
      draw(); if(keep) card.body.querySelector('textarea').value = keep;
      return;
    }
    const c = e.target.closest('.sort-cat');
    if(c && sel !== null){
      assign[sel] = +c.dataset.c; sel = null;
      const ta = card.body.querySelector('textarea'), keep = ta && ta.value;
      draw(); if(keep) card.body.querySelector('textarea').value = keep;
    }
  });
  start();
  return card.el;
}
