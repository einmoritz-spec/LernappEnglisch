// Satz-Generator: unendlich viele neue Aufgaben (Zeitformen, if-Sätze)
// {title, mode: "tenses" | "if"}
import { esc } from '../util.js';
import { store } from '../store.js';
import { same, splitBlanks } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';
import { tenseTask, ifTask, TENSE_LEVELS, IF_LEVELS } from '../gen.js';

export function generator(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor });
  const levels = set.mode === 'if' ? IF_LEVELS : TENSE_LEVELS;
  const k = store.settings().klasse || 0;
  let level = set.mode === 'if' ? levels[k >= 9 ? 2 : k >= 8 ? 1 : 0] : levels[k >= 8 ? 2 : k >= 6 ? 1 : k ? 0 : 1];
  let task, answered = false, ok = 0, all = 0, streak = 0;
  const make = () => set.mode === 'if' ? ifTask(level.types) : tenseTask(level.tenses);

  card.body.innerHTML = `<div class="gen-levels">${levels.map(l => `<button class="chip-btn${l === level ? ' on' : ''}" data-l="${l.id}">${esc(l.title)}</button>`).join('')}</div>
    <div class="gen-stats"></div><div class="gen-task"></div><div class="gen-feedback"></div>
    <div class="ex-foot" style="margin-top:12px"><button class="btn" data-go>Prüfen</button></div>`;
  const $ = s => card.body.querySelector(s);
  const stats = () => { $('.gen-stats').innerHTML = all ? `<b>${ok}</b> von ${all} richtig · Serie ${streak}` : ''; };

  function next(){
    task = make(); answered = false;
    const parts = splitBlanks(task.sentence);
    $('.gen-task').innerHTML = `<p class="gen-sentence">${parts.map((p, i) => esc(p) + (i < parts.length - 1 ? `<input class="blank" autocomplete="off" autocapitalize="off" spellcheck="false" data-i="${i}">` : '')).join('')}</p>`;
    $('.gen-feedback').innerHTML = '';
    $('[data-go]').textContent = 'Prüfen';
    $('.gen-task input')?.focus({ preventScroll: true });
    stats();
  }
  function check(){
    const inputs = [...card.body.querySelectorAll('.gen-task input')];
    const groups = task.blanks || [task.answers];
    const right = inputs.every((inp, i) => same(inp.value, groups[i]));
    inputs.forEach((inp, i) => { inp.classList.add(same(inp.value, groups[i]) ? 'ok' : 'bad'); inp.readOnly = true; });
    all++; if(right){ ok++; streak++; } else streak = 0;
    note(ctx, 's', task.blanks ? { sentence: task.sentence, blanks: task.blanks } : { sentence: task.sentence, answers: task.answers }, right);
    $('.gen-feedback').innerHTML = `<div class="gen-fb ${right ? 'good' : 'bad'}">${right ? 'Richtig!' : `Richtig wäre: <b>${esc(groups.map(g => g[0]).join(' … '))}</b>`}
      <span>${esc(task.tense)} – ${esc(task.why)}</span></div>`;
    answered = true; $('[data-go]').textContent = 'Weiter';
    if(ok >= 10) card.done();
    card.result(ok, all, false);
    stats();
  }
  card.body.addEventListener('click', e => {
    const l = e.target.closest('[data-l]');
    if(l){ level = levels.find(x => x.id === l.dataset.l); card.body.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', b === l)); next(); return; }
    if(e.target.closest('[data-go]')) answered ? next() : check();
  });
  card.body.addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    e.preventDefault(); e.stopPropagation();
    const inputs = [...card.body.querySelectorAll('.gen-task input')], i = inputs.indexOf(e.target);
    if(!answered && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus();
    else answered ? next() : check();
  }, true);
  next();
  return card.el;
}
