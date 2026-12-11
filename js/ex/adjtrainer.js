// Steigerungs-Trainer: endlos neue Aufgaben zur Steigerung der Adjektive
// Auswahl nach Steigerungsart und Aufgabenart; Stand bleibt gespeichert.
import { esc, words, toast } from '../util.js';
import { store } from '../store.js';
import { same, splitBlanks } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';
import { KINDS, TASKS, adjTask } from '../adj.js';

export function adjtrainer(set, ctx){
  const card = makeCard({ id: ctx.id, title: '', anchor: ctx.anchor });
  const KEY = 'adj_trainer';
  const saved = store.settings()[KEY] || {};
  const k = store.settings().klasse || 0;
  const st = {
    f: { kinds: k && k < 6 ? ['kurz', 'e', 'dopp', 'y'] : KINDS.map(x => x.id), tasks: TASKS.map(x => x.id).filter(t => k >= 7 || t !== 'jedesto'), ...(saved.f || {}) },
    open: saved.open ?? true, task: saved.task || null, values: saved.values || [], chosen: saved.chosen ?? null, answered: !!saved.answered,
    ok: saved.ok || 0, all: saved.all || 0, streak: saved.streak || 0, recent: saved.recent || []
  };
  const save = () => store.set(KEY, { f: st.f, open: st.open, task: st.task, values: st.values, chosen: st.chosen, answered: st.answered, ok: st.ok, all: st.all, streak: st.streak, recent: st.recent.slice(-30) });
  card.body.innerHTML = `<div class="gf"></div><div class="gen-main">
    <div class="gen-top"><span class="gen-badge"></span><span class="gen-stats"></span></div>
    <div class="ff-task"></div><div class="gen-feedback"></div>
    <div class="gen-foot"><button class="btn" data-go>Prüfen</button><button class="btn ghost" data-skip>Überspringen</button></div></div>`;
  const $ = s => card.body.querySelector(s);
  const chip = (on, attrs, label, title = '') => `<button type="button" class="gf-chip${on ? ' on' : ''}" ${attrs}${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</button>`;
  const toggle = (arr, v) => arr.includes(v) ? (arr.length > 1 ? arr.filter(x => x !== v) : arr) : [...arr, v];

  function drawFilter(){
    const f = st.f;
    const sum = `${f.kinds.length === KINDS.length ? 'alle Steigerungsarten' : f.kinds.map(x => KINDS.find(y => y.id === x).title).join(', ')} · ${f.tasks.length === TASKS.length ? 'alle Aufgaben' : `${f.tasks.length} Aufgabenarten`}`;
    $('.gf').innerHTML = `<button type="button" class="gf-head" data-open aria-expanded="${st.open}"><span class="gf-title">Auswahl</span><span class="gf-sum">${esc(sum)}</span><svg class="gf-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="gf-body"${st.open ? '' : ' hidden'}>
        <div class="gf-row"><span class="gf-label">Steigerung</span><div class="gf-chips">${KINDS.map(x => chip(f.kinds.includes(x.id), `data-kind="${x.id}"`, x.title, x.ex)).join('')}</div></div>
        <div class="gf-row"><span class="gf-label">Aufgaben</span><div class="gf-chips">${TASKS.map(x => chip(f.tasks.includes(x.id), `data-task="${x.id}"`, x.title)).join('')}</div></div>
      </div>`;
  }
  const right = () => { const t = st.task; return t.options ? st.chosen === t.correct : t.blanks.every((b, i) => same(st.values[i] || '', b)); };
  function drawTask(){
    const t = st.task;
    $('.gen-badge').textContent = TASKS.find(x => x.id === t.task).title;
    let html;
    if(t.options){
      html = `<p class="ff-prompt">${words(t.question).replace('___', '<span class="ff-gap">_____</span>')}</p><div class="ff-opts">${t.options.map((o, i) =>
        `<button type="button" class="ff-opt${st.answered ? (i === t.correct ? ' ok' : i === st.chosen ? ' bad' : '') : ''}" data-opt="${i}"${st.answered ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    } else {
      const parts = splitBlanks(t.sentence);
      html = `<p class="gen-sentence">${parts.map((p, i) => words(p) + (i < parts.length - 1 ? `<input class="blank${st.answered ? (same(st.values[i] || '', t.blanks[i]) ? ' ok' : ' bad') : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.values[i] || '')}"${st.answered ? ' readonly' : ''}>` : '')).join('')}</p>`;
    }
    $('.ff-task').innerHTML = html;
    $('[data-go]').hidden = !!t.options && !st.answered;
    $('[data-go]').textContent = st.answered ? 'Weiter' : 'Prüfen';
    $('[data-skip]').hidden = st.answered;
    if(st.answered){
      const ok = right();
      const sol = t.options ? '' : `<p class="gen-solution">${splitBlanks(t.sentence).map((p, i) => words(i ? p.replace(/^\s*\([^)]*\)/, '') : p) + (i < t.blanks.length ? `<b>${esc(t.blanks[i][0])}</b>` : '')).join('')}</p>`;
      $('.gen-feedback').innerHTML = `<div class="gen-fb ${ok ? 'good' : 'bad'}"><div class="gen-fb-head">${ok ? 'Richtig!' : 'Nicht ganz – so ist es richtig:'}</div>${ok ? '' : sol}
        <div class="gen-why">${esc(t.info)}<a href="#/grammatik/satzbau/adjektive" class="gen-rule">Regel ansehen</a></div></div>`;
    } else $('.gen-feedback').innerHTML = '';
  }
  function stats(){ $('.gen-stats').innerHTML = st.all ? `<b>${st.ok}</b> von ${st.all} richtig${st.streak > 1 ? ` · Serie ${st.streak}` : ''}` : ''; }
  function next(){
    st.task = adjTask({ ...st.f, recent: st.recent }); st.values = []; st.chosen = null; st.answered = false;
    if(!st.task){ $('.ff-task').innerHTML = '<p class="empty">Mit dieser Auswahl gibt es keine Aufgaben.</p>'; return; }
    st.recent = [...st.recent, st.task.sentence || st.task.question].slice(-30);
    save(); drawTask(); stats();
    card.body.querySelector('.ff-task input')?.focus({ preventScroll: true });
  }
  function answer(choice){
    const t = st.task;
    if(t.options) st.chosen = choice;
    else { st.values = [...card.body.querySelectorAll('.ff-task input')].map(i => i.value); if(st.values.every(v => !v.trim())) return; }
    st.answered = true;
    const ok = right();
    st.all++; if(ok){ st.ok++; st.streak++; } else st.streak = 0;
    if(t.options) note(ctx, 'm', { question: t.question, options: t.options, correctIndex: t.correct }, ok);
    else note(ctx, 's', { sentence: t.sentence, blanks: t.blanks }, ok);
    if(st.ok >= 15) card.done();
    card.result(st.ok, st.all, false);
    save(); drawTask(); stats();
    $('[data-go]').focus({ preventScroll: true });
  }
  card.body.addEventListener('click', e => {
    const f = st.f; let changed = false;
    if(e.target.closest('[data-open]')){ st.open = !st.open; save(); drawFilter(); return; }
    const kk = e.target.closest('[data-kind]'); if(kk){ f.kinds = toggle(f.kinds, kk.dataset.kind); changed = true; }
    const tt = e.target.closest('[data-task]'); if(tt){ f.tasks = toggle(f.tasks, tt.dataset.task); changed = true; }
    if(changed){ drawFilter(); next(); return; }
    const o = e.target.closest('[data-opt]'); if(o && !st.answered){ answer(+o.dataset.opt); return; }
    if(e.target.closest('[data-skip]')){ next(); return; }
    if(e.target.closest('[data-go]')) st.answered ? next() : answer();
  });
  card.body.addEventListener('input', e => { if(e.target.matches('.ff-task input')){ st.values = [...card.body.querySelectorAll('.ff-task input')].map(i => i.value); save(); } });
  card.body.addEventListener('keydown', e => {
    if(!e.target.closest('.gen-main') || e.key !== 'Enter') return;
    e.preventDefault(); e.stopPropagation();
    const inputs = [...card.body.querySelectorAll('.ff-task input')], i = inputs.indexOf(e.target);
    if(!st.answered && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus();
    else st.answered ? next() : (st.task?.options ? null : answer());
  }, true);
  drawFilter();
  if(st.task) { drawTask(); stats(); } else next();
  return card.el;
}
