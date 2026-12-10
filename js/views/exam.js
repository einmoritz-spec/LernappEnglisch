// Prüfungen: zufällige Aufgaben aus Grammatik oder Wortschatz bis zur gewählten Klasse, mit Zeitlimit
import { el, esc, icon, shuffle, words } from '../util.js';
import { load, entries } from '../data.js';
import { store } from '../store.js';
import { same, splitBlanks, blanksOf } from '../check.js';
import { inputWidth } from '../ex/card.js';
import { shuffleOptions } from '../ex/choice.js';
import { pageHead, sidebarFor, setTotals } from './common.js';
import { note } from '../mistakes.js';

const CONF = {
  mc:   { n: 20, min: 12, label: 'Grammatik-Prüfung', text: '20 Multiple-Choice-Fragen aus allen Themen · 12 Minuten' },
  type: { n: 15, min: 15, label: 'Profi-Prüfung', text: '15 Sätze aus den Stufen „Schwer“ und „Profi“ selbst ausfüllen · 15 Minuten' },
  vocab: { n: 20, min: 10, label: 'Wortschatz-Prüfung', text: '20 Wörter von Deutsch nach Englisch · 10 Minuten' }
};
let timer = null;

async function pool(mode, grade){
  const list = entries.filter(e => (mode === 'vocab' ? e.type === 'vocab' : e.type === 'topic') && (e.grade || 5) <= grade);
  const files = await Promise.all(list.map(t => load(t.file).then(d => ({ t, d })).catch(() => null)));
  const out = [];
  files.filter(Boolean).forEach(({ t, d }) => {
    const tag = { from: t.title, src: t.key };
    if(mode === 'mc') (d.multipleChoice || []).forEach(s => s.items.forEach(it => out.push({ ...it, ...tag })));
    else if(mode === 'vocab') d.words.forEach(w => {
      const alts = w.en.split(/\s*[/,]\s*/).flatMap(x => [x, x.replace(/^to /, '')]);
      if(alts.some(x => x.toLowerCase() === w.de.toLowerCase())) return;   // „Hobby → hobby“ wäre geschenkt
      out.push({ sentence: `${w.de} → ___`, answers: [w.en, ...alts], ...tag });
    });
    else ['schwer', 'profi'].forEach(lv => (d.exercises?.[lv] || []).forEach(set => set.forEach(it => out.push({ ...it, ...tag }))));
  });
  // keine doppelten Fragen
  const seen = new Set();
  return shuffle(out).filter(it => { const k = it.question || it.sentence; if(seen.has(k)) return false; seen.add(k); return true; });
}

export async function examView(entry, main){
  clearInterval(timer);
  if(entry.mode === 'klassenarbeit') return classTestView(entry, main);
  const conf = CONF[entry.mode];
  const id = `${entry.key}/bestanden`;
  setTotals(entry.key, [id]);
  sidebarFor(entry, null);
  const r = store.result(id);
  main.innerHTML = pageHead({ title: conf.label, meta: conf.text });
  const start = el(`<section class="card"><p style="margin:0 0 14px">Die Aufgaben werden jedes Mal neu gemischt. Bestanden ist die Prüfung ab 80 %.</p>
    ${r && r.total ? `<p class="instruction" style="margin:0 0 14px">Bisher bestes Ergebnis: <b>${r.best} / ${r.total}</b></p>` : ''}
    <div class="exam-opts"><label for="exam-grade">Stoff bis</label>
      <select id="exam-grade" class="field" style="width:auto;padding:6px 10px">${[5, 6, 7, 8, 9, 10, 11, 12].map(g => `<option value="${g}" ${g === (store.settings().examGrade || store.settings().klasse || 12) ? 'selected' : ''}>Klasse ${g}</option>`).join('')}</select></div>
    <button class="btn red" data-start>Prüfung starten</button></section>`);
  main.append(start);
  start.querySelector('select').addEventListener('change', e => store.set('examGrade', +e.target.value));
  start.querySelector('[data-start]').addEventListener('click', async () => {
    const grade = +start.querySelector('select').value;
    const items = (await pool(entry.mode, grade)).slice(0, conf.n).map(it => entry.mode === 'mc' ? shuffleOptions(it) : it);
    run(entry, main, conf, items, id);
  });
}

function run(entry, main, conf, items, id){
  let left = conf.min * 60, submitted = false;
  main.innerHTML = pageHead({ title: conf.label, meta: conf.text });
  const bar = el(`<div class="exam-bar"><span class="time"></span><button class="btn" data-submit>Abgeben</button><span class="result" style="font-weight:700"></span></div>`);
  const card = el(`<section class="card"></section>`);
  main.append(bar, card);
  if(entry.mode === 'mc'){
    card.innerHTML = `<div class="mc-list">${items.map((it, i) => `<div class="mc-q"><p>${i + 1}. ${words(it.question)}</p>
      <div class="opts">${it.options.map((o, k) => `<button class="opt" data-o="${k}">${esc(o)}</button>`).join('')}</div></div>`).join('')}</div>`;
    card.addEventListener('click', e => { const b = e.target.closest('.opt'); if(!b || submitted) return; b.parentElement.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); });
  } else {
    const width = inputWidth(items.flatMap(it => blanksOf(it).map(a => a[0])));   // gleiche Breite für alle Lücken
    card.innerHTML = `<div class="items single">${items.map((it, i) => {
      const parts = splitBlanks(it.sentence);
      return `<div class="item"><div>${parts.map((p, b) => words(p) + (b < parts.length - 1 ? `<input class="blank" data-i="${i}" data-b="${b}" style="width:${width}" autocomplete="off" autocapitalize="off" spellcheck="false">` : '')).join('')}
        <small style="color:var(--faint);margin-left:8px">${esc(it.from)}</small></div></div>`; }).join('')}</div>`;
  }
  const time = bar.querySelector('.time');
  const tick = () => { time.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
  tick();
  timer = setInterval(() => { if(!bar.isConnected){ clearInterval(timer); return; } left--; tick(); if(left <= 0) submit(); }, 1000);

  function submit(){
    if(submitted) return; submitted = true; clearInterval(timer);
    let c = 0;
    if(entry.mode === 'mc'){
      card.querySelectorAll('.mc-q').forEach((q, i) => {
        const pick = q.querySelector('.opt.sel'); const k = pick ? +pick.dataset.o : -1;
        q.querySelectorAll('.opt').forEach(x => { const o = +x.dataset.o; if(o === items[i].correctIndex) x.classList.add('ok'); else if(o === k) x.classList.add('bad'); });
        if(k === items[i].correctIndex) c++;
        if(k >= 0) note({ src: items[i].src }, 'm', items[i], k === items[i].correctIndex);
      });
    } else {
      const ok = new Map();
      card.querySelectorAll('input.blank').forEach(inp => {
        const i = +inp.dataset.i, alts = blanksOf(items[i])[+inp.dataset.b];
        const good = same(inp.value, alts);
        inp.classList.add(good ? 'ok' : 'bad'); inp.disabled = true;
        if(!good){ const s = document.createElement('span'); s.className = 'solution'; s.textContent = alts[0]; inp.after(s); }
        ok.set(i, (ok.get(i) ?? true) && good);
      });
      if(entry.mode !== 'vocab') ok.forEach((good, i) => note({ src: items[i].src }, 's', items[i], good));
      c = [...ok.values()].filter(Boolean).length;
    }
    const pct = Math.round(c / items.length * 100), passed = pct >= 80;
    store.save(id, c, items.length);
    if(passed) store.markDone(id);
    const res = bar.querySelector('.result');
    res.textContent = `${c} / ${items.length} richtig (${pct} %) – ${passed ? 'bestanden!' : 'noch nicht bestanden'}`;
    res.style.color = passed ? 'var(--ok)' : 'var(--bad)';
    const btn = bar.querySelector('[data-submit]');
    btn.innerHTML = `${icon('reset')} Neue Prüfung`; btn.onclick = () => examView(entry, main);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  bar.querySelector('[data-submit]').addEventListener('click', submit, { once: true });
}

// ------------------------------------------------------------------ Klassenarbeit: Themen wählen, gemischte Aufgaben, Note
const NOTE = pct => pct >= 92 ? 1 : pct >= 81 ? 2 : pct >= 67 ? 3 : pct >= 50 ? 4 : pct >= 30 ? 5 : 6;

async function classTestView(entry, main){
  const id = `${entry.key}/bestanden`;
  setTotals(entry.key, [id]);
  sidebarFor(entry, null);
  const st = store.settings();
  let grade = st.examGrade || st.klasse || 7;
  main.innerHTML = pageHead({ title: 'Klassenarbeit', meta: 'Themen auswählen · gemischte Aufgaben · mit Note' });
  const card = el(`<section class="card ka"></section>`);
  main.append(card);
  const group = (list, g) => list.filter(e => (e.grade || 5) === g);
  const draw = () => {
    const gram = entries.filter(e => e.type === 'topic' && e.tab === 'grammatik' && (e.grade || 5) <= grade);
    const voc = entries.filter(e => e.type === 'vocab' && (e.grade || 5) <= grade);
    const block = (title, list) => {
      const grades = [...new Set(list.map(e => e.grade || 5))].sort((a, b) => b - a);
      return `<div class="ka-col"><h4>${title}</h4>${grades.map(g => `<details ${g === grade ? 'open' : ''}><summary>Klasse ${g} <small>${group(list, g).length}</small></summary>
        ${group(list, g).map(e => `<label class="ka-item"><input type="checkbox" value="${esc(e.key)}" ${g === grade ? 'checked' : ''}> ${esc(e.title.split(' – ')[0])}</label>`).join('')}</details>`).join('')}</div>`;
    };
    card.innerHTML = `<div class="ka-opts">
        <label>Klasse <select class="field" data-grade>${[5, 6, 7, 8, 9, 10, 11, 12].map(g => `<option value="${g}" ${g === grade ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label>Aufgaben <select class="field" data-n>${[15, 25, 35].map(n => `<option ${n === 25 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="ka-check"><input type="checkbox" data-time checked> 45 Minuten</label>
        <span style="flex:1"></span><button class="btn red" data-start>Klassenarbeit starten</button></div>
      <div class="ka-grid">${block('Grammatik', gram)}${block('Wortschatz', voc)}</div>`;
  };
  draw();
  card.addEventListener('change', e => { if(e.target.matches('[data-grade]')){ grade = +e.target.value; store.set('examGrade', grade); draw(); } });
  card.addEventListener('click', async e => {
    if(!e.target.closest('[data-start]')) return;
    const keys = [...card.querySelectorAll('.ka-item input:checked')].map(i => i.value);
    if(!keys.length){ toastMsg(card, 'Bitte mindestens ein Thema auswählen.'); return; }
    const n = +card.querySelector('[data-n]').value, timed = card.querySelector('[data-time]').checked;
    const items = await classPool(keys, n);
    runMixed(entry, main, items, id, timed ? 45 : 0);
  });
}
function toastMsg(card, msg){ let p = card.querySelector('.ka-msg'); if(!p){ p = el('<p class="ka-msg"></p>'); card.prepend(p); } p.textContent = msg; }

async function classPool(keys, n){
  const list = entries.filter(e => keys.includes(e.key));
  const pools = await Promise.all(list.map(async t => {
    const d = await load(t.file).catch(() => null); if(!d) return [];
    const tag = { from: t.title.split(' – ')[0], src: t.key };
    const out = [];
    if(t.type === 'vocab') d.words.forEach(w => {
      const alts = w.en.split(/\s*[/;]\s*/).map(x => x.replace(/\(.*?\)/g, '').trim()).flatMap(x => [x, x.replace(/^to /, '')]);
      if(alts.some(x => x.toLowerCase() === w.de.toLowerCase())) return;
      out.push({ sentence: `${w.de} → ___`, answers: [w.en, ...alts], ...tag, vocab: true });
    });
    else {
      ['mittel', 'schwer'].forEach(lv => (d.exercises?.[lv] || []).forEach(set => set.forEach(it => out.push({ ...it, ...tag }))));
      (d.multipleChoice || []).forEach(s => s.items.forEach(it => out.push(shuffleOptions({ ...it, ...tag }))));
    }
    return shuffle(out);
  }));
  // gleichmäßig auf die Themen verteilen
  const out = [];
  for(let round = 0; out.length < n && pools.some(p => p.length > round); round++) pools.forEach(p => { if(p[round] && out.length < n) out.push(p[round]); });
  return shuffle(out);
}

function runMixed(entry, main, items, id, minutes){
  clearInterval(timer);
  let left = minutes * 60, submitted = false;
  main.innerHTML = pageHead({ title: 'Klassenarbeit', meta: `${items.length} Aufgaben${minutes ? ` · ${minutes} Minuten` : ''}` });
  const bar = el(`<div class="exam-bar"><span class="time"></span><button class="btn" data-submit>Abgeben</button><span class="result" style="font-weight:700"></span></div>`);
  const card = el(`<section class="card"></section>`);
  main.append(bar, card);
  const width = inputWidth(items.filter(it => !it.options).flatMap(it => blanksOf(it).map(a => a[0])));
  card.innerHTML = `<div class="ka-list">${items.map((it, i) => it.options
    ? `<div class="mc-q ka-q" data-i="${i}"><p>${i + 1}. ${words(it.question)} <small class="ka-from">${esc(it.from)}</small></p><div class="opts">${it.options.map((o, k) => `<button class="opt" data-o="${k}">${esc(o)}</button>`).join('')}</div></div>`
    : `<div class="ka-q ka-type" data-i="${i}"><div>${i + 1}. ${splitBlanks(it.sentence).map((p, b, arr) => words(p) + (b < arr.length - 1 ? `<input class="blank" data-b="${b}" style="width:${width}" autocomplete="off" autocapitalize="off" spellcheck="false">` : '')).join('')} <small class="ka-from">${esc(it.from)}</small></div></div>`).join('')}</div>`;
  card.addEventListener('click', e => { const b = e.target.closest('.opt'); if(!b || submitted) return; b.parentElement.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); });
  const time = bar.querySelector('.time');
  const tick = () => { time.textContent = minutes ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : ''; };
  tick();
  if(minutes) timer = setInterval(() => { if(!bar.isConnected){ clearInterval(timer); return; } left--; tick(); if(left <= 0) submit(); }, 1000);
  function submit(){
    if(submitted) return; submitted = true; clearInterval(timer);
    let c = 0;
    card.querySelectorAll('.ka-q').forEach(q => {
      const it = items[+q.dataset.i];
      if(it.options){
        const pick = q.querySelector('.opt.sel'), k = pick ? +pick.dataset.o : -1;
        q.querySelectorAll('.opt').forEach(x => { const o = +x.dataset.o; if(o === it.correctIndex) x.classList.add('ok'); else if(o === k) x.classList.add('bad'); });
        if(k === it.correctIndex) c++;
        note({ src: it.src }, 'm', it, k === it.correctIndex);
      } else {
        let good = true;
        q.querySelectorAll('input.blank').forEach(inp => {
          const alts = blanksOf(it)[+inp.dataset.b], ok = same(inp.value, alts);
          inp.classList.add(ok ? 'ok' : 'bad'); inp.disabled = true; good = good && ok;
          if(!ok){ const s = document.createElement('span'); s.className = 'solution'; s.textContent = alts[0]; inp.after(s); }
        });
        if(good) c++;
        if(!it.vocab) note({ src: it.src }, 's', it, good);
      }
    });
    const pct = Math.round(c / items.length * 100), note6 = NOTE(pct);
    store.save(id, c, items.length);
    if(note6 <= 2) store.markDone(id);
    const res = bar.querySelector('.result');
    res.innerHTML = `${c} / ${items.length} Punkte (${pct} %) · <span class="ka-note n${note6}">Note ${note6}</span>`;
    const btn = bar.querySelector('[data-submit]');
    btn.innerHTML = `${icon('reset')} Neue Klassenarbeit`; btn.onclick = () => classTestView(entry, main);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  bar.querySelector('[data-submit]').addEventListener('click', submit, { once: true });
}
