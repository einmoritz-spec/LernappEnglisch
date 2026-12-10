// Blitzrunde: 60 Sekunden, so viele richtige Antworten wie möglich
import { esc, shuffle } from '../util.js';
import { same } from '../check.js';
import { store } from '../store.js';
import { makeCard } from './card.js';

// {title, mode:"type"|"choice", items:[{prompt, answer} | {question, options, correctIndex}]}
export function speed(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor });
  const key = ctx.id;
  let st = null;
  const TARGET = Math.min(10, set.items.length);

  function idle(msg){
    card.body.innerHTML = `${msg || ''}
      <p class="instruction" style="margin:0 0 12px">${set.seconds || 60} Sekunden · Rekord: <b>${store.best(key)}</b> richtige Antworten</p>
      <button class="btn red" data-go>Los geht's</button>`;
  }
  function next(){
    if(st.pos >= st.order.length){ st.order = shuffle(set.items.map((_, i) => i)); st.pos = 0; }
    const it = set.items[st.order[st.pos]];
    const top = `<div class="speed-top"><span class="time">${st.left}s</span><span>✓ ${st.ok}</span><span>✗ ${st.bad}</span><span>Serie ${st.streak}</span></div>`;
    if(set.mode === 'choice'){
      card.body.innerHTML = top + (it.text ? `<div class="speed-text">${esc(it.text)}</div>` : '') + `<div class="speed-q${it.text ? ' small' : ''}">${esc(it.question)}</div>
        <div class="opts">${it.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`;
    } else {
      card.body.innerHTML = top + `<div class="speed-q">${esc(it.prompt)}</div>
        <input class="blank" style="width:24ch" autocomplete="off" autocapitalize="off" spellcheck="false"> <button class="btn" data-ok>Weiter</button>`;
      card.body.querySelector('input').focus();
    }
  }
  function answer(ok){
    if(ok){ st.ok++; st.streak++; } else { st.bad++; st.streak = 0; }
    st.pos++; next();
  }
  function stop(){
    clearInterval(st.timer);
    const rec = store.setBest(key, st.ok);
    card.result(Math.min(st.ok, TARGET), TARGET);
    const msg = `<p style="font-size:20px;font-weight:700;margin:0 0 6px">${st.ok} richtig, ${st.bad} falsch${rec ? ' — neuer Rekord!' : ''}</p>`;
    st = null; idle(msg);
  }
  card.body.addEventListener('click', e => {
    if(e.target.closest('[data-go]')){
      st = { order: shuffle(set.items.map((_, i) => i)), pos: 0, ok: 0, bad: 0, streak: 0, left: set.seconds || 60 };
      st.timer = setInterval(() => {
        if(!card.el.isConnected){ clearInterval(st.timer); return; }
        st.left--; const t = card.body.querySelector('.time'); if(t) t.textContent = st.left + 's';
        if(st.left <= 0) stop();
      }, 1000);
      next(); return;
    }
    if(!st) return;
    const it = set.items[st.order[st.pos]];
    const o = e.target.closest('.opt');
    if(o) answer(+o.dataset.k === it.correctIndex);
    if(e.target.closest('[data-ok]')) answer(same(card.body.querySelector('input').value, [].concat(it.answer)));
  });
  card.body.addEventListener('keydown', e => {
    if(e.key === 'Enter' && st && e.target.matches('input')){ e.preventDefault(); e.stopPropagation(); answer(same(e.target.value, [].concat(set.items[st.order[st.pos]].answer))); }
  }, true);
  idle();
  return card.el;
}
