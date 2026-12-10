// Seiten für Übungssammlungen, Vokabeln, Texte, Schreibaufgaben und die Verbliste
import { $, el, esc, icon, paragraphs, words, tts, toast, shuffle } from '../util.js';
import { load, href } from '../data.js';
import { store } from '../store.js';
import { renderSet } from '../ex/index.js';
import { pageHead, metaLine, sidebarFor, setTotals } from './common.js';

// ------------------------------------------------------------------ Übungssammlung (eine Datei, mehrere Sets)
export async function exerciseView(entry, main){
  const data = await load(entry.file);
  const ids = data.sets.map((_, i) => `${entry.key}/${i}`);
  setTotals(entry.key, ids);
  sidebarFor(entry, data.sets.length > 1 ? data.sets.map((s, i) => ({ title: s.title || `Teil ${i + 1}`, href: href(entry), anchor: `set-${i}`, done: store.isDone(ids[i]) })) : null);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry) });
  if(data.instruction) main.append(el(`<p class="instruction">${esc(data.instruction)}</p>`));
  data.sets.forEach((set, i) => main.append(renderSet(data.type, set, { id: ids[i], anchor: `set-${i}`, title: set.title || null, src: entry.key })));
}

// ------------------------------------------------------------------ Themenwortschatz
export async function vocabView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/zuordnen`, idS = `${entry.key}/saetze`;
  const hasEx = data.words.some(w => w.example);
  setTotals(entry.key, hasEx ? [id, idS] : [id]);
  sidebarFor(entry, [{ title: 'Wörter', href: href(entry), anchor: 'woerter' }, { title: 'Zuordnen', href: href(entry), anchor: 'zuordnen', done: store.isDone(id) },
    ...(hasEx ? [{ title: 'Lückensätze', href: href(entry), anchor: 'saetze', done: store.isDone(idS) }] : [])]);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry, `${data.words.length} Wörter`) });
  const card = el(`<section class="card" id="woerter">
      <div class="toolbar">
        <button class="btn ghost small" data-hide>${icon('eye')} Deutsch verdecken</button>
        <a class="btn ghost small" href="#/karteikarten/${entry.area}/${entry.id}">${icon('cards')} Als Karteikarten</a>
        <button class="btn ghost small" data-all>${icon('plus')} Alle in die Wortliste</button>
      </div>
      <div class="vocab-grid">${data.words.map(w => `<div class="vcard" data-en="${esc(w.en)}">
        <svg class="say"><use href="#i-speaker"/></svg><div class="en">${esc(w.en)}</div><div class="de">${esc(w.de)}</div>${w.example ? `<div class="ex-sentence">${words(w.example.replace(/[\[\]]/g, ''))}</div>` : ''}</div>`).join('')}</div>
    </section>`);
  main.append(card);
  card.addEventListener('click', e => {
    if(e.target.closest('[data-hide]')){
      const g = card.querySelector('.vocab-grid'); g.classList.toggle('hide-de');
      g.querySelectorAll('.vcard').forEach(c => c.classList.remove('show'));
      e.target.closest('button').innerHTML = `${icon('eye')} ${g.classList.contains('hide-de') ? 'Deutsch zeigen' : 'Deutsch verdecken'}`;
      return;
    }
    if(e.target.closest('[data-all]')){
      let n = 0; data.words.forEach(w => { if(store.addWord(w.en, w.de, data.title)) n++; });
      toast(n ? `${n} Wörter in die Wortliste übernommen` : 'Alle Wörter stehen schon in der Wortliste'); return;
    }
    const c = e.target.closest('.vcard');
    if(c){
      if(card.querySelector('.vocab-grid').classList.contains('hide-de') && !c.classList.contains('show')) c.classList.add('show');
      else tts.speak(c.dataset.en.replace(/\(.*?\)/g, ''));
    }
  });
  const m = renderSet('match', { pairs: data.words.map(w => ({ left: w.en, right: w.de })) }, { id, anchor: 'zuordnen', title: 'Zuordnen' });
  main.append(m);
  if(hasEx){
    // Lückensätze: das Wort in [Klammern] wird zur Lücke, die deutsche Bedeutung ist der Hinweis
    const items = shuffle(data.words.filter(w => w.example)).map(w => {
      const m = w.example.match(/\[(.*?)\]/);
      return { sentence: w.example.replace(/\[.*?\]/, `___ (${w.de.split(/[,/]/)[0].trim()})`), answers: [m[1]] };
    });
    main.append(renderSet('sentences', { items }, { id: idS, anchor: 'saetze', title: 'Lückensätze', src: entry.key }));
  }
}

// ------------------------------------------------------------------ Lese- und Hörtexte
export async function textView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/fragen`, idT = `${entry.key}/richtig-falsch`;
  setTotals(entry.key, data.trueFalse ? [id, idT] : [id]);
  const subs = [{ title: data.listening ? 'Hören' : 'Text', href: href(entry), anchor: 'text' }, { title: 'Fragen', href: href(entry), anchor: 'fragen', done: store.isDone(id) }];
  if(data.trueFalse) subs.push({ title: 'Richtig oder falsch?', href: href(entry), anchor: 'richtig-falsch', done: store.isDone(idT) });
  if(data.openQuestions?.length) subs.push({ title: 'Eigene Meinung', href: href(entry), anchor: 'vertiefung' });
  sidebarFor(entry, subs);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry) });
  const wrap = el(`<div class="text-wrap"><div class="text-main"></div><div class="text-side"></div></div>`);
  main.append(wrap);
  const left = wrap.querySelector('.text-main'), right = wrap.querySelector('.text-side');

  const textCard = el(`<section class="card" id="text">
      ${data.listening ? `<div class="player">
        <button class="btn" data-play>${icon('play')} Abspielen</button><button class="btn ghost" data-stop>${icon('stop')}</button>
        <label>Tempo <input type="range" min="0.6" max="1.2" step="0.05" value="${store.settings().rate || 0.95}" data-rate></label>
        <button class="btn ghost small" data-show style="margin-left:auto">${icon('eye')} Text zeigen</button></div>` : ''}
      <div class="reading ${data.listening ? 'hidden-text' : ''}">${paragraphs(data.text)}</div></section>`);
  left.append(textCard);
  textCard.addEventListener('click', e => {
    if(e.target.closest('[data-play]')) tts.speak(data.text, +textCard.querySelector('[data-rate]').value);
    if(e.target.closest('[data-stop]')) tts.stop();
    if(e.target.closest('[data-show]')){
      const r = textCard.querySelector('.reading'); r.classList.toggle('hidden-text');
      e.target.closest('button').innerHTML = `${icon('eye')} ${r.classList.contains('hidden-text') ? 'Text zeigen' : 'Text verbergen'}`;
    }
  });
  right.append(renderSet('mc', { items: data.questions }, { id, anchor: 'fragen', title: 'Fragen zum Text', single: true, noMistakes: true }));
  if(data.trueFalse) right.append(renderSet('mc', { items: data.trueFalse }, { id: idT, anchor: 'richtig-falsch', title: 'Richtig, falsch oder nicht im Text?', single: true, keepOrder: true }));
  if(data.openQuestions?.length){
    const oq = el(`<section class="card" id="vertiefung"><div class="ex-head"><h3>Eigene Meinung</h3></div>
      ${data.openQuestions.map((q, i) => `<div class="open-q"><p>${i + 1}. ${words(q.question)}</p>
        <textarea class="field" style="min-height:84px" data-draft="${entry.key}/o${i}">${esc(store.draft(`${entry.key}/o${i}`))}</textarea>
        <button class="btn ghost small" data-sample style="margin-top:6px">Beispielantwort</button>
        <div class="sample" hidden>${words(q.sample)}</div></div>`).join('')}</section>`);
    oq.addEventListener('click', e => { const b = e.target.closest('[data-sample]'); if(b){ const s = b.nextElementSibling; s.hidden = !s.hidden; } });
    oq.addEventListener('input', e => { if(e.target.dataset.draft) store.setDraft(e.target.dataset.draft, e.target.value); });
    left.append(oq);
  }
}

// ------------------------------------------------------------------ Schreiben & Mediation
export async function openView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/fertig`;
  setTotals(entry.key, [id]);
  sidebarFor(entry, null);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry, [data.wordCount, data.timeLimit].filter(Boolean).join(' · ')) });
  const draftKey = entry.key;
  const g = el(`<div class="write-grid">
    <div>
      ${data.germanText ? `<section class="card"><div class="ex-head"><h3>Ausgangstext</h3></div><div class="source">${esc(data.germanText)}</div></section>` : ''}
      <section class="card"><div class="ex-head"><h3>Aufgabe</h3></div><p style="margin:0 0 12px">${data.germanText ? esc(data.prompt) : words(data.prompt)}</p>
        <textarea class="field" style="min-height:300px" placeholder="Dein Text …">${esc(store.draft(draftKey))}</textarea>
        <div class="counter"></div></section>
    </div>
    <div>
      <section class="card"><div class="ex-head"><h3>Checkliste</h3><span class="score"></span></div>
        <ul class="checklist">${data.checklist.map((c, i) => `<li><input type="checkbox" id="c${i}"><label for="c${i}">${esc(c)}</label></li>`).join('')}</ul></section>
      <section class="card"><button class="btn ghost" data-sample>Musterlösung zeigen</button>
        <div class="sample" hidden style="margin-top:12px">${data.sampleSolution}</div></section>
    </div></div>`);
  main.append(g);
  const ta = g.querySelector('textarea'), counter = g.querySelector('.counter');
  const count = () => { const n = (ta.value.match(/[A-Za-zÄÖÜäöüß0-9'’-]+/g) || []).length; counter.textContent = `${n} Wörter`; };
  count();
  ta.addEventListener('input', () => { store.setDraft(draftKey, ta.value); count(); });
  const boxes = [...g.querySelectorAll('.checklist input')];
  const score = g.querySelector('.score');
  if(store.isDone(id)){ boxes.forEach(b => b.checked = true); score.textContent = 'geschafft'; score.className = 'score full'; }
  g.addEventListener('change', e => {
    if(!e.target.matches('.checklist input')) return;
    if(boxes.every(b => b.checked)){ store.markDone(id); score.textContent = 'geschafft'; score.className = 'score full'; toast('Alle Punkte erfüllt – stark!'); }
  });
  g.addEventListener('click', e => { const b = e.target.closest('[data-sample]'); if(b){ const s = b.nextElementSibling; s.hidden = !s.hidden; b.textContent = s.hidden ? 'Musterlösung zeigen' : 'Musterlösung verbergen'; } });
}

// ------------------------------------------------------------------ Liste aller unregelmäßigen Verben
export async function verbListView(entry, main){
  const data = await load(entry.file);
  sidebarFor(entry, null);
  main.innerHTML = pageHead({ title: data.title, meta: `${data.verbs.length} Verben · Grundform – Simple Past – Past Participle` });
  const card = el(`<section class="card"><div class="toolbar"><input type="search" placeholder="Verb oder deutsche Bedeutung suchen …"></div>
    <table class="table"><thead><tr><th>Grundform</th><th>Simple Past</th><th>Past Participle</th><th>Deutsch</th></tr></thead><tbody></tbody></table></section>`);
  main.append(card);
  const body = card.querySelector('tbody'), q = card.querySelector('input');
  const draw = () => {
    const s = q.value.trim().toLowerCase();
    body.innerHTML = data.verbs.filter(v => !s || Object.values(v).some(x => x.toLowerCase().includes(s))).map(v =>
      `<tr><td>${esc(v.base)}</td><td>${esc(v.past)}</td><td>${esc(v.pp)}</td><td style="color:var(--muted)">${esc(v.de)}</td></tr>`).join('');
  };
  q.addEventListener('input', draw); draw();
}
