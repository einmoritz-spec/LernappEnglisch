// Satz-Generator: unendlich viele neue Aufgaben (Zeitformen, if-Sätze)
// {title, mode: "tenses" | "if"}
// Der Stand (Filter, aktueller Satz, Eingaben, Bilanz) bleibt gespeichert – man kann zwischendurch
// eine Regel nachlesen und landet beim Zurückkommen wieder beim selben Satz.
import { esc, words } from '../util.js';
import { store } from '../store.js';
import { same, splitBlanks } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';
import { tenseTask, ifTask, TENSES, TENSE_IDS, PRESETS, IF_TYPES } from '../gen.js';

const LEVELS = [
  { id: 1, title: 'Leicht', note: 'Zeitform wird angezeigt, Signalwörter sind markiert' },
  { id: 2, title: 'Mittel', note: 'ohne Hinweise – Signalwörter selbst erkennen' },
  { id: 3, title: 'Schwer', note: 'zwei Zeitformen in einem Satz, knifflige Fälle' }
];
const KINDS = [['aff', 'Aussage'], ['neg', 'Verneinung'], ['q', 'Frage']];
const GAPS = [['if', 'Lücke im if-Satz'], ['main', 'Lücke im Hauptsatz']];
const GROUPS = ['Gegenwart', 'Vergangenheit', 'Zukunft'];
const strip = s => String(s).replace(/\[|\]/g, '');

function defaults(mode){
  const k = store.settings().klasse || 0;
  if(mode === 'if') return { types: k >= 9 ? [1, 2, 3] : k >= 8 ? [1, 2] : [1], gaps: ['if', 'main'], level: 2 };
  const pre = PRESETS[k >= 7 ? 2 : k >= 6 ? 1 : k ? 0 : 1];
  return { tenses: [...pre.tenses], kinds: ['aff', 'neg', 'q'], level: k && k < 6 ? 1 : 2 };
}

// Text mit Wort-Markierung (Rechtsklick / langes Drücken → übersetzen, in die Wortliste)
function textHtml(text, marks){
  return String(text).split(/(\[[^\]]*\])/).map(p => /^\[/.test(p)
    ? (marks ? `<mark class="sig">${words(p.slice(1, -1))}</mark>` : words(p.slice(1, -1)))
    : words(p)).join('');
}

export function generator(set, ctx){
  const mode = set.mode === 'if' ? 'if' : 'tenses';
  const KEY = `gen_${mode}`;
  const card = makeCard({ id: ctx.id, title: '', anchor: ctx.anchor });
  const saved = store.settings()[KEY] || {};
  const st = {
    f: { ...defaults(mode), ...(saved.f || {}) },
    open: saved.open ?? true,
    task: saved.task || null, values: saved.values || [], answered: !!saved.answered,
    ok: saved.ok || 0, all: saved.all || 0, streak: saved.streak || 0, by: saved.by || {}, recent: saved.recent || []
  };
  const save = () => store.set(KEY, { f: st.f, open: st.open, task: st.task, values: st.values, answered: st.answered, ok: st.ok, all: st.all, streak: st.streak, by: st.by, recent: st.recent.slice(-25) });

  card.body.innerHTML = `<div class="gf"></div>
    <div class="gen-main">
      <div class="gen-top"><span class="gen-badge" hidden></span><span class="gen-stats"></span></div>
      <div class="gen-task"></div><div class="gen-feedback"></div>
      <div class="gen-foot"><button class="btn" data-go>Prüfen</button><button class="btn ghost" data-skip>Überspringen</button><span class="gen-tally"></span></div>
    </div>`;
  const $ = s => card.body.querySelector(s);

  // ---------------------------------------------------------------- Filter
  const chip = (on, attrs, label, title = '') => `<button type="button" class="gf-chip${on ? ' on' : ''}" ${attrs}${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</button>`;
  function summary(){
    const f = st.f, lv = LEVELS.find(l => l.id === f.level).title;
    if(mode === 'if') return `${f.types.map(t => IF_TYPES[t - 1].title).join(', ')} · ${lv}`;
    const n = f.tenses.length;
    return `${n === TENSE_IDS.length ? 'alle Zeitformen' : n === 1 ? TENSES[f.tenses[0]].name : `${n} Zeitformen`} · ${f.kinds.map(k => KINDS.find(x => x[0] === k)[1]).join(', ')} · ${lv}`;
  }
  function drawFilter(){
    const f = st.f;
    const preset = mode === 'tenses' ? PRESETS.find(p => p.tenses.length === f.tenses.length && p.tenses.every(t => f.tenses.includes(t))) : null;
    const rows = mode === 'if' ? `
      <div class="gf-row"><span class="gf-label">Typen</span><div class="gf-chips">${IF_TYPES.map(t => chip(f.types.includes(t.id), `data-type="${t.id}"`, t.title, t.note)).join('')}</div></div>
      <div class="gf-row"><span class="gf-label">Lücke</span><div class="gf-chips">${GAPS.map(([g, l]) => chip(f.gaps.includes(g), `data-gap="${g}"`, l)).join('')}</div></div>`
    : `
      <div class="gf-row gf-tenses"><span class="gf-label">Zeitformen</span><div class="gf-groups">
        ${GROUPS.map(g => `<div class="gf-group"><small>${g}</small><div class="gf-chips">${TENSE_IDS.filter(t => TENSES[t].group === g).map(t => chip(f.tenses.includes(t), `data-t="${t}"`, TENSES[t].name)).join('')}</div></div>`).join('')}
      </div><div class="gf-presets">${PRESETS.map(p => `<button type="button" data-preset="${p.id}" class="${preset === p ? 'on' : ''}">${esc(p.title)}</button>`).join('')}</div></div>
      <div class="gf-row"><span class="gf-label">Satzart</span><div class="gf-chips">${KINDS.map(([k, l]) => chip(f.kinds.includes(k), `data-kind="${k}"`, l)).join('')}</div></div>`;
    $('.gf').innerHTML = `<button type="button" class="gf-head" data-open aria-expanded="${st.open}"><span class="gf-title">Auswahl</span><span class="gf-sum">${esc(summary())}</span><svg class="gf-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="gf-body"${st.open ? '' : ' hidden'}>${rows}
        <div class="gf-row"><span class="gf-label">Schwierigkeit</span><div class="gf-seg">${LEVELS.map(l => `<button type="button" data-level="${l.id}" class="${f.level === l.id ? 'on' : ''}">${l.title}</button>`).join('')}</div>
          <span class="gf-note">${esc(LEVELS.find(l => l.id === f.level).note)}</span></div>
      </div>`;
  }
  const toggle = (arr, v) => arr.includes(v) ? (arr.length > 1 ? arr.filter(x => x !== v) : arr) : [...arr, v];

  // ---------------------------------------------------------------- Aufgabe
  function make(){
    const o = { ...st.f, recent: st.recent };
    return mode === 'if' ? ifTask(o) : tenseTask(o);
  }
  function drawTask(){
    const t = st.task, marks = st.f.level === 1;
    const parts = splitBlanks(t.sentence);
    $('.gen-task').innerHTML = `<p class="gen-sentence">${parts.map((p, i) => textHtml(p, marks) + (i < parts.length - 1
      ? `<input class="blank" autocomplete="off" autocapitalize="off" spellcheck="false" data-i="${i}" value="${esc(st.values[i] || '')}">` : '')).join('')}</p>`;
    const badge = $('.gen-badge');
    badge.hidden = !marks; badge.textContent = t.tense;
    $('[data-go]').textContent = st.answered ? 'Weiter' : 'Prüfen';
    $('[data-skip]').hidden = st.answered;
    if(st.answered) showResult(false); else $('.gen-feedback').innerHTML = '';
  }
  function next(){
    st.task = make(); st.values = []; st.answered = false;
    st.recent = [...st.recent, strip(st.task.sentence)].slice(-25);
    save(); drawTask(); stats();
    $('.gen-task input')?.focus({ preventScroll: true });
  }
  function filled(){
    const parts = splitBlanks(st.task.sentence);
    return parts.map((p, i) => textHtml(i ? p.replace(/^\s*\([^)]*\)/, '') : p, false) + (i < parts.length - 1 ? `<b>${esc(st.task.blanks[i][0])}</b>` : '')).join('');
  }
  function showResult(){
    const t = st.task, inputs = [...card.body.querySelectorAll('.gen-task input')];
    const right = inputs.every((inp, i) => same(inp.value, t.blanks[i]));
    inputs.forEach((inp, i) => { inp.classList.add(same(inp.value, t.blanks[i]) ? 'ok' : 'bad'); inp.readOnly = true; });
    const area = t.area || 'zeiten';
    $('.gen-feedback').innerHTML = `<div class="gen-fb ${right ? 'good' : 'bad'}">
      <div class="gen-fb-head">${right ? 'Richtig!' : 'Nicht ganz – so ist es richtig:'}</div>
      ${right ? '' : `<p class="gen-solution">${filled()}</p>`}
      <div class="gen-why"><b>${esc(t.tense)}</b> – ${esc(t.why)}<a href="#/grammatik/${area}/${t.topic}" class="gen-rule">Regel ansehen</a></div></div>`;
    $('[data-go]').textContent = 'Weiter';
    $('[data-skip]').hidden = true;
    return right;
  }
  function check(){
    const inputs = [...card.body.querySelectorAll('.gen-task input')];
    if(inputs.every(i => !i.value.trim())){ inputs[0]?.focus(); return; }
    st.values = inputs.map(i => i.value);
    st.answered = true;
    const right = showResult();
    st.all++; if(right){ st.ok++; st.streak++; } else st.streak = 0;
    const b = st.by[st.task.tense] || [0, 0]; b[1]++; if(right) b[0]++; st.by[st.task.tense] = b;
    note(ctx, 's', { sentence: strip(st.task.sentence), blanks: st.task.blanks }, right);
    if(st.ok >= 10) card.done();
    card.result(st.ok, st.all, false);
    save(); stats();
  }
  function stats(){
    $('.gen-stats').innerHTML = st.all ? `<b>${st.ok}</b> von ${st.all} richtig${st.streak > 1 ? ` · Serie ${st.streak}` : ''}` : '';
    const weak = Object.entries(st.by).filter(([, [o, a]]) => a >= 2).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1]).slice(0, 4);
    $('.gen-tally').innerHTML = weak.length ? `${weak.map(([n, [o, a]]) => `<span class="${o / a < .6 ? 'low' : ''}">${esc(n)} ${o}/${a}</span>`).join('')}<button type="button" data-reset title="Bilanz zurücksetzen">↺</button>` : '';
  }

  // ---------------------------------------------------------------- Ereignisse
  card.body.addEventListener('click', e => {
    const f = st.f; let changed = false;
    if(e.target.closest('[data-open]')){ st.open = !st.open; save(); drawFilter(); return; }
    const t = e.target.closest('[data-t]'); if(t){ f.tenses = toggle(f.tenses, t.dataset.t); changed = true; }
    const p = e.target.closest('[data-preset]'); if(p){ f.tenses = [...PRESETS.find(x => x.id === p.dataset.preset).tenses]; changed = true; }
    const k = e.target.closest('[data-kind]'); if(k){ f.kinds = toggle(f.kinds, k.dataset.kind); changed = true; }
    const ty = e.target.closest('[data-type]'); if(ty){ f.types = toggle(f.types, +ty.dataset.type); changed = true; }
    const g = e.target.closest('[data-gap]'); if(g){ f.gaps = toggle(f.gaps, g.dataset.gap); changed = true; }
    const l = e.target.closest('[data-level]'); if(l){ f.level = +l.dataset.level; changed = true; }
    if(changed){ drawFilter(); next(); return; }
    if(e.target.closest('[data-reset]')){ st.ok = st.all = st.streak = 0; st.by = {}; save(); stats(); card.result(0, 0, false); return; }
    if(e.target.closest('[data-skip]')){ next(); return; }
    if(e.target.closest('[data-go]')) st.answered ? next() : check();
  });
  card.body.addEventListener('input', e => {
    if(!e.target.matches('.gen-task input')) return;
    st.values = [...card.body.querySelectorAll('.gen-task input')].map(i => i.value); save();
  });
  card.body.addEventListener('keydown', e => {
    if(e.key !== 'Enter' || !e.target.closest('.gen-main')) return;
    e.preventDefault(); e.stopPropagation();
    const inputs = [...card.body.querySelectorAll('.gen-task input')], i = inputs.indexOf(e.target);
    if(!st.answered && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus();
    else st.answered ? next() : check();
  }, true);

  drawFilter();
  if(st.task && st.task.blanks){ drawTask(); stats(); } else next();
  return card.el;
}
