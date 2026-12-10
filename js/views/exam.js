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
