// False-Friends-Trainer: endlos neue Aufgaben aus der False-Friends-Liste
// {source: "wortschatz/false-friends/liste.json"}
// Aufgabenarten: Bedeutung wählen, Lückensatz, Übersetzen (tippen), Stimmt das?, Scheinanglizismen
import { esc, words, tts, toast } from '../util.js';
import { store } from '../store.js';
import { load } from '../data.js';
import { same } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';
import { LEVEL_NAMES, example } from '../views/ff.js';

const KINDS = [['bedeutung', 'Bedeutung wählen'], ['satz', 'Lückensatz'], ['tippen', 'Übersetzen'], ['stimmt', 'Stimmt das?'], ['schein', 'Scheinanglizismen']];
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const first = s => String(s).split(/[;,]/)[0].trim();
const alts = s => String(s).split(/[;,]/).map(x => x.trim()).filter(Boolean);
const bracket = ex => (ex.match(/\[([^\]]+)\]/) || [])[1] || '';

// Aufgabe bauen: { kind, prompt (HTML), options? [Text], correct (Index) | answers [..], word, info }
function makeTask(data, f, recent){
  const pool = data.words.filter(w => f.levels.includes(w.lvl));
  const spool = data.schein.filter(w => f.levels.includes(w.lvl));
  for(let tries = 0; tries < 40; tries++){
    const kind = pick(f.kinds.filter(k => k !== 'schein' || spool.length));
    if(kind === 'schein'){
      const w = pick(spool), others = shuffle(data.schein.filter(x => x !== w)).slice(0, 2).map(x => x.en[0]);
      const opts = shuffle([w.en[0], w.de.toLowerCase(), ...others]);
      const t = { kind, key: 'schein:' + w.de, prompt: `Wie sagt man <b>„${esc(w.de)}“</b> auf Englisch?`, options: opts, correct: opts.indexOf(w.en[0]), word: { en: w.en[0], de: w.de },
        info: `<b>${esc(w.de)}</b> ist ein Scheinanglizismus – richtig: <b>${w.en.map(esc).join(', ')}</b>`, ex: w.ex };
      if(!recent.includes(t.key)) return t; continue;
    }
    if(!pool.length) break;
    const w = pick(pool), key = kind + ':' + w.en;
    if(recent.includes(key)) continue;
    const others = n => shuffle(pool.length > n + 3 ? pool.filter(x => x !== w) : data.words.filter(x => x !== w)).slice(0, n);
    const info = `<b>${esc(w.en)}</b> = ${esc(w.de)} · <span class="ff-no">nicht ${esc(w.fake)}</span> (das heißt <i>${esc(w.fakeEn)}</i>)`;
    const word = { en: w.en, de: first(w.de) };
    if(kind === 'bedeutung'){
      const opts = shuffle([first(w.de), w.fake, ...others(2).map(x => first(x.de))]);
      return { kind, key, prompt: `Was bedeutet <b>„${esc(w.en)}“</b>?`, options: opts, correct: opts.indexOf(first(w.de)), word, info, ex: w.ex };
    }
    if(kind === 'satz'){
      const right = bracket(w.ex), opts = shuffle([right, ...others(3).map(x => bracket(x.ex))]);
      if(new Set(opts.map(o => o.toLowerCase())).size < 4) continue;
      return { kind, key, sentence: w.ex.replace(/\[[^\]]+\]/, '___'), hint: first(w.de), options: opts, correct: opts.indexOf(right), word, info, ex: w.ex };
    }
    if(kind === 'tippen'){
      return { kind, key, prompt: `Wie heißt <b>„${esc(w.fake.replace(/\s*\(.*\)$/, ''))}“</b> auf Englisch?`, trap: w.en, answers: alts(w.fakeEn), word: { en: first(w.fakeEn), de: w.fake.replace(/\s*\(.*\)$/, '') },
        info: `<b>${esc(w.fake)}</b> = ${alts(w.fakeEn).map(esc).join(', ')} · <span class="ff-no">nicht ${esc(w.en)}</span> (${esc(w.en)} = ${esc(w.de)})`, ex: w.ex };
    }
    if(kind === 'stimmt'){
      const truth = Math.random() < .5;
      const claim = truth ? first(w.de) : w.fake;
      return { kind, key, prompt: `<b>„${esc(w.en)}“</b> bedeutet <b>„${esc(claim)}“</b>.`, options: ['stimmt', 'stimmt nicht'], correct: truth ? 0 : 1, word, info, ex: w.ex };
    }
  }
  return null;
}

export function fftrainer(set, ctx){
  const card = makeCard({ id: ctx.id, title: '', anchor: ctx.anchor });
  const KEY = 'ff_trainer';
  const saved = store.settings()[KEY] || {};
  const k = store.settings().klasse || 0;
  const st = {
    f: { levels: k >= 9 ? [1, 2, 3] : k >= 7 ? [1, 2] : [1], kinds: KINDS.map(x => x[0]), ...(saved.f || {}) },
    open: saved.open ?? true, task: saved.task || null, value: saved.value || '', chosen: saved.chosen ?? null, answered: !!saved.answered,
    ok: saved.ok || 0, all: saved.all || 0, streak: saved.streak || 0, recent: saved.recent || []
  };
  const save = () => store.set(KEY, { f: st.f, open: st.open, task: st.task, value: st.value, chosen: st.chosen, answered: st.answered, ok: st.ok, all: st.all, streak: st.streak, recent: st.recent.slice(-30) });
  card.body.innerHTML = `<div class="gf"></div><div class="gen-main">
    <div class="gen-top"><span class="gen-badge"></span><span class="gen-stats"></span></div>
    <div class="ff-task"></div><div class="gen-feedback"></div>
    <div class="gen-foot"><button class="btn" data-go>Prüfen</button><button class="btn ghost" data-skip>Überspringen</button></div></div>`;
  const $ = s => card.body.querySelector(s);
  let data = null;

  const chip = (on, attrs, label) => `<button type="button" class="gf-chip${on ? ' on' : ''}" ${attrs}>${esc(label)}</button>`;
  const toggle = (arr, v) => arr.includes(v) ? (arr.length > 1 ? arr.filter(x => x !== v) : arr) : [...arr, v];
  function drawFilter(){
    const f = st.f;
    const sum = `${f.levels.map(l => LEVEL_NAMES[l]).join(', ')} · ${f.kinds.length === KINDS.length ? 'alle Aufgabenarten' : f.kinds.map(x => KINDS.find(y => y[0] === x)[1]).join(', ')}`;
    $('.gf').innerHTML = `<button type="button" class="gf-head" data-open aria-expanded="${st.open}"><span class="gf-title">Auswahl</span><span class="gf-sum">${esc(sum)}</span><svg class="gf-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="gf-body"${st.open ? '' : ' hidden'}>
        <div class="gf-row"><span class="gf-label">Stufe</span><div class="gf-chips">${Object.entries(LEVEL_NAMES).map(([l, n]) => chip(f.levels.includes(+l), `data-lv="${l}"`, n)).join('')}</div></div>
        <div class="gf-row"><span class="gf-label">Aufgaben</span><div class="gf-chips">${KINDS.map(([x, n]) => chip(f.kinds.includes(x), `data-kind="${x}"`, n)).join('')}</div></div>
      </div>`;
  }
  function drawTask(){
    const t = st.task;
    $('.gen-badge').textContent = KINDS.find(x => x[0] === t.kind)[1];
    let html = '';
    if(t.kind === 'satz') html = `<p class="gen-sentence">${t.sentence.split('___').map(p => words(p)).join(`<span class="ff-gap">${st.answered ? esc(t.options[t.correct]) : '_____'}</span>`)} <span class="ff-hint">(${esc(t.hint)})</span></p>`;
    else html = `<p class="ff-prompt">${t.prompt}</p>`;
    if(t.options) html += `<div class="ff-opts${t.kind === 'stimmt' ? ' two' : ''}">${t.options.map((o, i) => `<button type="button" class="ff-opt${st.answered ? (i === t.correct ? ' ok' : i === st.chosen ? ' bad' : '') : ''}" data-opt="${i}"${st.answered ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    else html += `<input class="field ff-input${st.answered ? (same(st.value, t.answers) ? ' ok' : ' bad') : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.value)}"${st.answered ? ' readonly' : ''} placeholder="auf Englisch">`;
    $('.ff-task').innerHTML = html;
    $('[data-go]').hidden = !!t.options && !st.answered;
    $('[data-go]').textContent = st.answered ? 'Weiter' : 'Prüfen';
    $('[data-skip]').hidden = st.answered;
    $('.gen-feedback').innerHTML = st.answered ? feedback() : '';
  }
  function feedback(){
    const t = st.task, right = t.options ? st.chosen === t.correct : same(st.value, t.answers);
    return `<div class="gen-fb ${right ? 'good' : 'bad'}"><div class="gen-fb-head">${right ? 'Richtig!' : 'Leider falsch.'}</div>
      <div class="gen-why ff-info">${t.info}</div>${t.ex ? `<p class="ff-ex">${example(t.ex)}</p>` : ''}
      <button type="button" class="btn ghost small" data-addw>+ Wortliste</button></div>`;
  }
  function stats(){ $('.gen-stats').innerHTML = st.all ? `<b>${st.ok}</b> von ${st.all} richtig${st.streak > 1 ? ` · Serie ${st.streak}` : ''}` : ''; }
  function next(){
    st.task = makeTask(data, st.f, st.recent); st.value = ''; st.chosen = null; st.answered = false;
    if(!st.task){ $('.ff-task').innerHTML = '<p class="empty">Mit dieser Auswahl gibt es keine Aufgaben.</p>'; return; }
    st.recent = [...st.recent, st.task.key].slice(-30);
    save(); drawTask(); stats();
    $('.ff-input')?.focus({ preventScroll: true });
  }
  function answer(choice){
    const t = st.task;
    if(t.options) st.chosen = choice; else { st.value = $('.ff-input').value; if(!st.value.trim()) return; }
    st.answered = true;
    const right = t.options ? st.chosen === t.correct : same(st.value, t.answers);
    st.all++; if(right){ st.ok++; st.streak++; } else st.streak = 0;
    if(t.options) note(ctx, 'm', { question: (t.sentence ? t.sentence + ` (${t.hint})` : t.prompt.replace(/<[^>]+>/g, '')), options: t.options, correctIndex: t.correct }, right);
    if(st.ok >= 15) card.done();
    card.result(st.ok, st.all, false);
    save(); drawTask(); stats();
    $('[data-go]').focus({ preventScroll: true });
  }
  card.body.addEventListener('click', e => {
    const f = st.f; let changed = false;
    if(e.target.closest('[data-open]')){ st.open = !st.open; save(); drawFilter(); return; }
    const l = e.target.closest('[data-lv]'); if(l){ f.levels = toggle(f.levels, +l.dataset.lv); changed = true; }
    const k = e.target.closest('[data-kind]'); if(k){ f.kinds = toggle(f.kinds, k.dataset.kind); changed = true; }
    if(changed){ drawFilter(); next(); return; }
    const o = e.target.closest('[data-opt]'); if(o && !st.answered){ answer(+o.dataset.opt); return; }
    if(e.target.closest('[data-addw]')){ const w = st.task.word; toast(store.addWord(w.en, w.de, 'False Friends') ? `„${w.en}“ in der Wortliste` : 'Steht schon in der Wortliste'); return; }
    if(e.target.closest('[data-skip]')){ next(); return; }
    if(e.target.closest('[data-go]')) st.answered ? next() : answer();
  });
  card.body.addEventListener('input', e => { if(e.target.matches('.ff-input')){ st.value = e.target.value; save(); } });
  card.body.addEventListener('keydown', e => {
    if(!e.target.closest('.gen-main')) return;
    if(e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); st.answered ? next() : (st.task?.options ? null : answer()); }
    if(!st.answered && st.task?.options && /^[1-4]$/.test(e.key) && !e.target.matches('input')){ answer(+e.key - 1); }
  }, true);

  drawFilter();
  load(set.source).then(d => { data = d; if(st.task && (st.task.options || st.task.answers)){ drawTask(); stats(); } else next(); });
  return card.el;
}
