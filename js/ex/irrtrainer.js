// Verben-Trainer: endlos neue Aufgaben zu den unregelmäßigen Verben
// {source: "wortschatz/verben/liste.json"} – Auswahl nach Aufgabenart, Verbmuster und Umfang; Stand bleibt gespeichert.
import { esc, words } from '../util.js';
import { store } from '../store.js';
import { load } from '../data.js';
import { same, splitBlanks } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';
import { COMP, COMMON } from '../irr.js';

const TASKS = [['formen', 'Formen bilden'], ['deutsch', 'Deutsch → Englisch'], ['past', 'Simple Past'], ['perfect', 'Present Perfect'], ['pastperfect', 'Past Perfect'], ['wahl', 'Welche Form?']];
const PATTERNS = [['aaa', 'A-A-A', 'cut – cut – cut'], ['abb', 'A-B-B', 'buy – bought – bought'], ['aba', 'A-B-A', 'come – came – come'], ['abc', 'A-B-C', 'go – went – gone']];
const SCOPE = [['common', 'Grundwortschatz'], ['all', 'alle Verben']];
const SUBJ = [['I', 1, 'my'], ['You', 2, 'your'], ['He', 3, 'his'], ['She', 3, 'her'], ['We', 4, 'our'], ['They', 4, 'their'], ['Tom', 3, 'his'], ['Emma', 3, 'her'],
  ['My parents', 4, 'their'], ['Our teacher', 3, 'her'], ['The children', 4, 'their'], ['My best friend', 3, 'his'], ['Grandpa', 3, 'his']];
const T = {
  past: { name: 'Simple Past', aff: ['{S} {V} {C} yesterday.', 'Last weekend {s} {V} {C}.', '{S} {V} {C} two days ago.', 'In 2020 {s} {V} {C}.', 'Last summer {s} {V} {C}.'],
    neg: ['{S} {N} {C} last night.', '{S} {N} {C} last week.'], q: ['{Q} {s} {V} {C} last week?', 'Why {Q} {s} {V} {C} yesterday?'] },
  perfect: { name: 'Present Perfect', aff: ['{S} {A} already {V} {C}.', '{S} {A} just {V} {C}.', '{S} {A} never {V} {C} before.', '{S} {V} {C} three times this year.'],
    neg: ['{S} {N} {C} yet.'], q: ['{Q} {s} ever {V} {C}?', '{Q} {s} {V} {C} yet?'] },
  pastperfect: { name: 'Past Perfect', aff: ['By the time we arrived, {s} {V} {C}.', '{S} {A} already {V} {C} when I called.', 'When Mum got home, {s} {A} already {V} {C}.'],
    neg: ['By the time the lesson started, {s} {N} {C}.'], q: ['{Q} {s} already {V} {C} when the film started?'] }
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const alts = s => String(s).split('/').flatMap(x => /\(e\)$/.test(x) ? [x.replace('(e)', ''), x.replace('(e)', 'e')] : [x.trim()]);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function pattern(v){
  const b = v.base, p = alts(v.past)[0], pp = alts(v.pp)[0];
  if(b === p && p === pp) return 'aaa';
  if(p === pp) return 'abb';
  if(b === pp) return 'aba';
  return 'abc';
}

function makeTask(list, f, recent){
  let pool = list.filter(v => v.base !== 'be' && f.patterns.includes(pattern(v)) && (f.scope === 'all' || COMMON.has(v.base)));
  if(!pool.length) return null;
  for(let i = 0; i < 40; i++){
    const task = pick(f.tasks), v = pick(pool);
    const past = alts(v.past), pp = alts(v.pp), info = `${v.base} – ${v.past} – ${v.pp} · ${v.de}`;
    let t;
    if(task === 'formen') t = { sentence: `${v.base} (${v.de.split(',')[0]}) → ___ → ___`, blanks: [past, pp] };
    if(task === 'deutsch') t = { sentence: `${v.de.split(',')[0]} → ___ → ___ → ___`, blanks: [[v.base], past, pp] };
    if(task === 'wahl'){
      const which = Math.random() < .5 ? 'past' : 'pp', right = which === 'past' ? past[0] : pp[0];
      const wrong = [...new Set([v.base + (v.base.endsWith('e') ? 'd' : 'ed'), which === 'past' ? pp[0] : past[0], v.base])].filter(x => !alts(which === 'past' ? v.past : v.pp).includes(x)).slice(0, 2);
      if(wrong.length < 2) continue;
      const opts = shuffle([right, ...wrong]);
      t = { question: `${which === 'past' ? 'Simple Past' : 'Past Participle (3. Form)'} von „${v.base}“:`, options: opts, correct: opts.indexOf(right) };
    }
    if(T[task]){
      if(!COMP[v.base]) continue;
      const kinds = f.kinds.filter(k => T[task][k]?.length); if(!kinds.length) continue;
      const kind = pick(kinds), tpl = pick(T[task][kind]);
      const [S, p, poss] = pick(kind === 'q' ? SUBJ.filter(s => s[1] !== 1) : SUBJ);
      const c = pick(COMP[v.base]).replace(/\{poss\}/g, poss);
      const have = p === 3 ? 'has' : 'have', aux = task === 'past' ? 'did' : task === 'perfect' ? have : 'had';
      const sub = S === 'I' ? 'I' : S.replace(/^(He|She|We|They|You|My|Our|The)\b/, m => m.toLowerCase());
      let sentence = tpl, blanks = [];
      const hint = `(${v.base})`;
      if(kind === 'q'){ sentence = sentence.replace('{Q}', '___').replace('{V}', `___ ${hint}`); blanks = [[aux], task === 'past' ? [v.base] : pp]; }
      else if(kind === 'neg'){ sentence = sentence.replace('{N}', `___ (not / ${v.base})`); blanks = [task === 'past' ? [`didn't ${v.base}`] : pp.map(x => `${aux}n't ${x}`)]; }
      else if(sentence.includes('{A}')){ sentence = sentence.replace('{A}', '___').replace('{V}', `___ ${hint}`); blanks = [[aux], pp]; }
      else { sentence = sentence.replace('{V}', `___ ${hint}`); blanks = [task === 'past' ? past : pp.map(x => `${aux} ${x}`)]; }
      sentence = sentence.replace('{S}', S).replace('{s}', sub).replace('{C}', c);
      if(/^___/.test(sentence)) blanks[0] = blanks[0].map(cap);
      t = { sentence, blanks, tense: T[task].name };
    }
    if(!t) continue;
    const key = t.sentence || t.question;
    if(recent.includes(key)) continue;
    return { task, info, ...t };
  }
  return null;
}

export function irrtrainer(set, ctx){
  const card = makeCard({ id: ctx.id, title: '', anchor: ctx.anchor });
  const KEY = 'irr_trainer';
  const saved = store.settings()[KEY] || {};
  const k = store.settings().klasse || 0;
  const st = {
    f: { tasks: k && k < 6 ? ['formen', 'deutsch', 'past', 'wahl'] : TASKS.map(x => x[0]), patterns: PATTERNS.map(x => x[0]), scope: k && k < 8 ? 'common' : 'all', kinds: ['aff', 'neg', 'q'], ...(saved.f || {}) },
    open: saved.open ?? true, task: saved.task || null, values: saved.values || [], chosen: saved.chosen ?? null, answered: !!saved.answered,
    ok: saved.ok || 0, all: saved.all || 0, streak: saved.streak || 0, recent: saved.recent || []
  };
  const save = () => store.set(KEY, { f: st.f, open: st.open, task: st.task, values: st.values, chosen: st.chosen, answered: st.answered, ok: st.ok, all: st.all, streak: st.streak, recent: st.recent.slice(-40) });
  card.body.innerHTML = `<div class="gf"></div><div class="gen-main">
    <div class="gen-top"><span class="gen-badge"></span><span class="gen-stats"></span></div>
    <div class="ff-task"></div><div class="gen-feedback"></div>
    <div class="gen-foot"><button class="btn" data-go>Prüfen</button><button class="btn ghost" data-skip>Überspringen</button></div></div>`;
  const $ = s => card.body.querySelector(s);
  let list = null;
  const chip = (on, attrs, label, title = '') => `<button type="button" class="gf-chip${on ? ' on' : ''}" ${attrs}${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</button>`;
  const toggle = (arr, v) => arr.includes(v) ? (arr.length > 1 ? arr.filter(x => x !== v) : arr) : [...arr, v];

  function drawFilter(){
    const f = st.f;
    const sum = `${f.tasks.length === TASKS.length ? 'alle Aufgaben' : f.tasks.map(x => TASKS.find(y => y[0] === x)[1]).join(', ')} · ${SCOPE.find(s => s[0] === f.scope)[1]}`;
    $('.gf').innerHTML = `<button type="button" class="gf-head" data-open aria-expanded="${st.open}"><span class="gf-title">Auswahl</span><span class="gf-sum">${esc(sum)}</span><svg class="gf-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="gf-body"${st.open ? '' : ' hidden'}>
        <div class="gf-row"><span class="gf-label">Aufgaben</span><div class="gf-chips">${TASKS.map(([x, n]) => chip(f.tasks.includes(x), `data-task="${x}"`, n)).join('')}</div></div>
        <div class="gf-row"><span class="gf-label">Satzart</span><div class="gf-chips">${[['aff', 'Aussage'], ['neg', 'Verneinung'], ['q', 'Frage']].map(([x, n]) => chip(f.kinds.includes(x), `data-kind="${x}"`, n)).join('')}</div></div>
        <div class="gf-row"><span class="gf-label">Verbmuster</span><div class="gf-chips">${PATTERNS.map(([x, n, ex]) => chip(f.patterns.includes(x), `data-pat="${x}"`, n, ex)).join('')}</div></div>
        <div class="gf-row"><span class="gf-label">Verben</span><div class="gf-seg">${SCOPE.map(([x, n]) => `<button type="button" data-scope="${x}" class="${f.scope === x ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      </div>`;
  }
  const right = () => { const t = st.task; return t.options ? st.chosen === t.correct : t.blanks.every((b, i) => same(st.values[i] || '', b)); };
  function drawTask(){
    const t = st.task;
    $('.gen-badge').textContent = t.tense || TASKS.find(x => x[0] === t.task)[1];
    let html;
    if(t.options) html = `<p class="ff-prompt">${esc(t.question)}</p><div class="ff-opts">${t.options.map((o, i) =>
      `<button type="button" class="ff-opt${st.answered ? (i === t.correct ? ' ok' : i === st.chosen ? ' bad' : '') : ''}" data-opt="${i}"${st.answered ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    else {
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
        <div class="gen-why">${esc(t.info)}<a href="#/wortschatz/verben/liste" class="gen-rule">Liste ansehen</a></div></div>`;
    } else $('.gen-feedback').innerHTML = '';
  }
  function stats(){ $('.gen-stats').innerHTML = st.all ? `<b>${st.ok}</b> von ${st.all} richtig${st.streak > 1 ? ` · Serie ${st.streak}` : ''}` : ''; }
  function next(){
    st.task = makeTask(list, st.f, st.recent); st.values = []; st.chosen = null; st.answered = false;
    if(!st.task){ $('.ff-task').innerHTML = '<p class="empty">Mit dieser Auswahl gibt es keine Aufgaben.</p>'; return; }
    st.recent = [...st.recent, st.task.sentence || st.task.question].slice(-40);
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
    const a = e.target.closest('[data-task]'); if(a){ f.tasks = toggle(f.tasks, a.dataset.task); changed = true; }
    const b = e.target.closest('[data-kind]'); if(b){ f.kinds = toggle(f.kinds, b.dataset.kind); changed = true; }
    const c = e.target.closest('[data-pat]'); if(c){ f.patterns = toggle(f.patterns, c.dataset.pat); changed = true; }
    const d = e.target.closest('[data-scope]'); if(d){ f.scope = d.dataset.scope; changed = true; }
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
  load(set.source).then(d => { list = d.verbs; if(st.task){ drawTask(); stats(); } else next(); });
  return card.el;
}
