// In Kategorien sortieren: Satz antippen, dann Korb antippen – oder mit der Maus in den Korb ziehen
import { esc, shuffle } from '../util.js';
import { makeCard } from './card.js';

const TONES = ['blue', 'amber', 'green', 'rose', 'violet', 'teal'];

// {title, categories:[…], items:[{text, cat}], reflection?:{prompt, sample}}
export function sort(set, ctx){
  let assign, order, sel = null, checked = false;
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      card.body.querySelectorAll('.sort-cat .tok').forEach(t => {
        const i = +t.dataset.i, ok = set.items[i].cat === assign[i];
        t.classList.add(ok ? 'ok' : 'bad');
        if(ok) c++;
      });
      checked = true;
      return { correct: c, total: set.items.length };
    },
    solve(){ set.items.forEach((it, i) => assign[i] = it.cat); sel = null; draw(); card.body.querySelectorAll('.sort-cat .tok').forEach(t => t.classList.add('ok')); },
    reset: start
  });
  function start(){ assign = {}; sel = null; checked = false; order = shuffle(set.items.map((_, i) => i)); draw(); }
  function draw(){
    const ta = card.body.querySelector('textarea'), keep = ta && ta.value;
    const pool = order.filter(i => assign[i] === undefined);
    const tok = i => `<button class="tok ${sel === i ? 'sel' : ''}" data-i="${i}" draggable="true">${esc(set.items[i].text)}</button>`;
    card.body.innerHTML = `
      <div class="sort-pool${pool.length ? '' : ' empty'}"><div class="sort-left">${pool.length ? `Noch ${pool.length} ${pool.length === 1 ? 'Eintrag' : 'Einträge'}` : 'Alles einsortiert'}</div>${pool.map(tok).join('')}</div>
      <div class="sort-cats n${set.categories.length}">${set.categories.map((c, k) => {
        const inside = order.filter(i => assign[i] === k);
        return `<div class="sort-cat t-${TONES[k % TONES.length]} ${sel !== null ? 'armed' : ''}" data-c="${k}">
          <div class="sort-h"><h4>${esc(c)}</h4><span>${inside.length}</span></div>
          <div class="items-in">${inside.map(tok).join('')}<div class="drop">hier ablegen</div></div></div>`;
      }).join('')}</div>
      ${set.reflection ? `<div class="open-q" style="margin-top:18px"><p>${esc(set.reflection.prompt)}</p>
        <textarea class="field" style="min-height:80px"></textarea>
        <button class="btn ghost small" data-sample style="margin-top:8px">Musterantwort</button>
        <div class="sample" hidden>${esc(set.reflection.sample)}</div></div>` : ''}`;
    if(keep) card.body.querySelector('textarea').value = keep;
  }
  const put = (i, k) => { if(k === null) delete assign[i]; else assign[i] = k; sel = null; if(checked){ checked = false; card.clearResult(); } draw(); };
  card.body.addEventListener('click', e => {
    if(e.target.closest('[data-sample]')){ const s = card.body.querySelector('.sample'); s.hidden = !s.hidden; return; }
    const t = e.target.closest('.tok');
    if(t){
      const i = +t.dataset.i;
      if(t.closest('.sort-cat')) put(i, null);
      else { sel = sel === i ? null : i; draw(); }
      return;
    }
    const c = e.target.closest('.sort-cat');
    if(c && sel !== null) put(sel, +c.dataset.c);
  });
  // Ziehen mit der Maus
  let drag = null;
  card.body.addEventListener('dragstart', e => { const t = e.target.closest('.tok'); if(!t) return; drag = +t.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.textContent); requestAnimationFrame(() => t.classList.add('dragging')); card.body.classList.add('dragging'); });
  card.body.addEventListener('dragend', () => { drag = null; card.body.classList.remove('dragging'); card.body.querySelectorAll('.over').forEach(x => x.classList.remove('over')); card.body.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
  card.body.addEventListener('dragover', e => { const c = e.target.closest('.sort-cat, .sort-pool'); if(c && drag !== null){ e.preventDefault(); card.body.querySelectorAll('.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); } });
  card.body.addEventListener('drop', e => { const c = e.target.closest('.sort-cat, .sort-pool'); if(!c || drag === null) return; e.preventDefault(); const i = drag; drag = null; card.body.classList.remove('dragging'); put(i, c.classList.contains('sort-cat') ? +c.dataset.c : null); });
  start();
  return card.el;
}
