// Gemeinsamer Rahmen für jede Übung: Titel, Bestwert, Prüfen / Lösung / Neu
import { el, esc, icon } from '../util.js';
import { store } from '../store.js';
import { ruleHint } from '../mistakes.js';

export function makeCard({ id, title, check, solve, reset, anchor, rule }){
  const foot = check ? `
    <div class="ex-foot">
      <button class="btn" data-a="check">${icon('check')} Prüfen</button>
      ${solve ? '<button class="btn ghost" data-a="solve">Lösung</button>' : ''}
      ${reset ? `<button class="btn ghost" data-a="reset">${icon('reset')} Neu</button>` : ''}
      <span class="result"></span>
    </div>` : '';
  const card = el(`<section class="card ex" ${anchor ? `id="${anchor}"` : ''}>
      ${title ? `<div class="ex-head"><h3>${esc(title)}</h3><span class="score"></span>${id ? `<button type="button" class="mark-done" data-mark data-tip="Als erledigt abhaken" aria-label="Als erledigt abhaken">${icon('check')}</button>` : ''}</div>` : '<div class="ex-head" hidden><span class="score"></span></div>'}
      <div class="ex-body"></div>${foot}
    </section>`);
  const body = card.querySelector('.ex-body');
  const scoreEl = card.querySelector('.score');
  const resultEl = card.querySelector('.result');
  const hint = rule && check ? ruleHint(rule) : null;
  if(hint){ const f = card.querySelector('.ex-foot'); f ? f.before(hint) : card.append(hint); }

  const markBtn = card.querySelector('[data-mark]');
  const showScore = () => {
    const r = store.result(id) || {}, done = !!id && store.isDone(id);
    markBtn?.classList.toggle('on', done);
    markBtn?.setAttribute('data-tip', done ? 'Erledigt – nochmal klicken zum Zurücknehmen' : 'Als erledigt abhaken');
    if(!scoreEl) return;
    if(!done && !r.total){ scoreEl.textContent = ''; scoreEl.className = 'score'; return; }
    if(done){ scoreEl.innerHTML = `${icon('check')} geschafft`; scoreEl.className = 'score full'; scoreEl.querySelector('svg').style.cssText = 'width:15px;height:15px;vertical-align:-2px;stroke-width:2.6'; }
    else if(r.total) { scoreEl.textContent = `Bestwert ${r.best} / ${r.total}`; scoreEl.className = 'score'; }
  };
  showScore();
  const onProg = () => { if(!card.isConnected) return window.removeEventListener('progress', onProg); showScore(); };
  window.addEventListener('progress', onProg);
  markBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if(store.isDone(id)){ store.setManual(id, false); if(store.isDone(id)) store.markDone(id, false); }
    else store.setManual(id, true);
    showScore();
  });

  const api = {
    el: card, body,
    result(correct, total, save = true){
      if(resultEl){
        resultEl.textContent = `${correct} / ${total} richtig`;
        const q = total ? correct / total : 0;
        resultEl.className = 'result ' + (q === 1 ? 'good' : q >= .6 ? 'mid' : 'low');
      }
      if(save && id){ store.save(id, correct, total); showScore(); }
    },
    clearResult(){ if(resultEl){ resultEl.textContent = ''; resultEl.className = 'result'; } },
    done(){ if(id){ store.markDone(id); showScore(); } }
  };

  card.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if(!b || !card.contains(b)) return;
    if(b.dataset.a === 'check' && check){ const r = check(); if(r){ api.result(r.correct, r.total); if(hint) hint.hidden = r.correct === r.total; } }
    if(b.dataset.a === 'solve' && solve) solve();
    if(b.dataset.a === 'reset' && reset){ reset(); api.clearResult(); if(hint) hint.hidden = true; }
  });
  // Enter springt zur nächsten Lücke, in der letzten wird geprüft
  card.addEventListener('keydown', e => {
    if(e.key !== 'Enter' || !e.target.matches('input.blank')) return;
    e.preventDefault();
    const inputs = [...card.querySelectorAll('input.blank')];
    const i = inputs.indexOf(e.target);
    if(i < inputs.length - 1) inputs[i + 1].focus();
    else card.querySelector('[data-a="check"]')?.click();
  });
  return api;
}

// Breite eines Eingabefelds: gleich für alle Lücken eines Sets (verrät nichts), wächst beim Tippen mit
export function inputWidth(alts){
  const n = Math.max(...alts.map(a => a.length), 4);
  return `${Math.min(Math.max(n + 3, 7), 15)}ch`;
}
document.addEventListener('input', e => {
  const t = e.target;
  if(!t.matches || !t.matches('input.blank:not(.wide):not(.verb-input)')) return;
  if(!t.dataset.w) t.dataset.w = parseFloat(t.style.width) || 9;
  t.style.width = Math.max(+t.dataset.w, t.value.length + 2) + 'ch';
});
