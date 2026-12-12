// Seiten für Übungssammlungen, Vokabeln, Texte, Schreibaufgaben und die Verbliste
import { $, el, esc, icon, paragraphs, words, tts, toast, shuffle } from '../util.js';
import { load, href } from '../data.js';
import { store } from '../store.js';
import { vocabTest } from '../ex/vocabtest.js';
import { renderSet } from '../ex/index.js';
import { pageHead, metaLine, sidebarFor, setTotals, collapseRounds } from './common.js';

// ------------------------------------------------------------------ Übungssammlung (eine Datei, mehrere Sets)
export async function exerciseView(entry, main){
  const data = await load(entry.file);
  const ids = data.sets.map((_, i) => `${entry.key}/${i}`);
  setTotals(entry.key, ids);
  sidebarFor(entry, data.sets.length > 1 ? data.sets.map((s, i) => ({ title: s.title || `Teil ${i + 1}`, href: href(entry), anchor: `set-${i}`, done: store.isDone(ids[i]) })) : null);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry) });
  if(data.instruction) main.append(el(`<p class="instruction">${esc(data.instruction)}</p>`));
  const cards = data.sets.map((set, i) => main.appendChild(renderSet(data.type, set, { id: ids[i], anchor: `set-${i}`, labels: data.labels, title: data.sets.length > 1 ? (set.title || `Teil ${i + 1}`) : (set.title && set.title !== data.title ? set.title : ''), src: entry.key })));
  if(cards.every(c => c.querySelector('.ex-head:not([hidden])'))) collapseRounds(cards, ids);
}

// ------------------------------------------------------------------ Themenwortschatz
export async function vocabView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/zuordnen`, idS = `${entry.key}/saetze`;
  const hasEx = data.words.some(w => w.example);
  setTotals(entry.key, hasEx ? [id, idS] : [id]);
  sidebarFor(entry, [{ title: 'Wörter', href: href(entry), anchor: 'woerter' }, { title: 'Zuordnen', href: href(entry), anchor: 'zuordnen', done: store.isDone(id) },
    ...(hasEx ? [{ title: 'Lückensätze', href: href(entry), anchor: 'saetze', done: store.isDone(idS) }] : []),
    { title: 'Vokabeltest', href: href(entry), anchor: 'test', done: store.isDone(`${entry.key}/test`) }]);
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
  const m = renderSet('match', { pairs: data.words.map(w => ({ left: w.en, right: w.de })) }, { id, anchor: 'zuordnen', title: 'Zuordnen', labels: ['Englisch', 'Deutsch'] });
  main.append(m);
  if(hasEx){
    // Lückensätze: das Wort in [Klammern] wird zur Lücke, die deutsche Bedeutung ist der Hinweis
    const items = shuffle(data.words.filter(w => w.example)).map(w => {
      const m = w.example.match(/\[(.*?)\]/);
      return { sentence: w.example.replace(/\[.*?\]/, `___ (${w.de.split(/[,/]/)[0].trim()})`), answers: [m[1]] };
    });
    main.append(renderSet('sentences', { items }, { id: idS, anchor: 'saetze', title: 'Lückensätze', src: entry.key }));
  }
  main.append(vocabTest(data.words, { id: `${entry.key}/test`, anchor: 'test', title: 'Vokabeltest' }));
}

// ------------------------------------------------------------------ Lese- und Hörtexte
// Hör-Lückentext: aus dem Hörtext werden inhaltlich wichtige Wörter herausgenommen (immer dieselben)
const STOP = new Set('about after again always because before being between could didn every first going great little maybe might never other people really should something still their there these thing things think those through today together tomorrow usually where which while would years yesterday'.split(' '));
export function makeCloze(text, n = 10){
  const sents = text.replace(/\n+/g, ' ').replace(/\b[A-Z][a-z]+:\s/g, '').split(/(?<=[.!?])\s+/);
  const step = Math.max(1, Math.floor(sents.length / n));
  const blanks = [];
  const out = sents.map((s, i) => {
    if(i % step || blanks.length >= n) return s;
    // längstes passendes Wort im Satz (kein Name, kein Füllwort)
    const cands = [...s.matchAll(/(?<![A-Za-z'’-])([a-z][a-z]{4,})(?![A-Za-z'’-])/g)].filter(m => !STOP.has(m[1]));
    if(!cands.length) return s;
    const m = cands.sort((a, b) => b[1].length - a[1].length)[0];
    blanks.push([m[1]]);
    return s.slice(0, m.index) + '___' + s.slice(m.index + m[1].length);
  });
  return { title: 'Hör-Lückentext', text: out.join(' '), blanks };
}

// Lückentext aus dem Text selbst: die Schlüsselwörter (einzelne Wörter) werden beim ersten Vorkommen zur Lücke, mit Wortkasten
function keywordCloze(data){
  const blanks = [], used = [];
  const text = data.text.replace(/\n\s*\n/g, "\n");
  const found = data.keywords.filter(k => !/\s/.test(k.en))
    .map(k => ({ k: k.en, m: text.match(new RegExp(`(?<![A-Za-z'’-])${k.en}(?![A-Za-z'’-])`)) }))
    .filter(x => x.m).sort((a, b) => a.m.index - b.m.index);
  if(found.length < 6) return null;
  let out = '', pos = 0;
  found.forEach(x => { out += text.slice(pos, x.m.index) + '___'; pos = x.m.index + x.k.length; blanks.push([x.k]); used.push(x.k); });
  out += text.slice(pos);
  return { title: 'Lückentext', text: out, blanks, words: used };
}

function autoCloze(text){
  const c = makeCloze(text.replace(/\n\s*\n/g, '\n'), 10);
  if(c.blanks.length < 5) return null;
  return { title: 'Lückentext', text: c.text, blanks: c.blanks, words: c.blanks.map(b => b[0]) };
}

// Reihenfolge: erste Sätze der Absätze, bei Dialogen die Redebeiträge, bei kurzen Texten gleichmäßig verteilte Sätze
const clip = s => s.length > 170 ? s.slice(0, s.lastIndexOf(' ', 160)) + ' …' : s;
const spread = (arr, n) => arr.length <= n ? arr : Array.from({ length: n }, (_, k) => arr[Math.round(k * (arr.length - 1) / (n - 1))]);
const sentencesOf = t => t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["”’]?)\s+(?=["“A-Z])/);
function makeSequence(text){
  const paras = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  let items, title;
  if(lines.length >= 6 && lines.filter(l => /^[A-Z][\w .'-]{1,24}:\s/.test(l)).length >= lines.length * .6){
    items = spread(lines, 7); title = 'Bring das Gespräch in die richtige Reihenfolge';
  } else if(paras.length >= 4){
    items = spread(paras.map(p => sentencesOf(p)[0]), 7); title = 'In welcher Reihenfolge kommen die Abschnitte?';
  } else {
    items = spread(sentencesOf(text), 6); title = 'Was passiert zuerst? Bring die Sätze in die Reihenfolge des Textes';
  }
  items = [...new Set(items.map(clip))];
  return items.length >= 4 ? { title, items } : null;
}

export async function textView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/fragen`, idT = `${entry.key}/richtig-falsch`, idL = `${entry.key}/hoerluecken`, idK = `${entry.key}/lueckentext`;
  const idR = `${entry.key}/reihenfolge`;
  // Lückentext: aus den Schlüsselwörtern, sonst automatisch (bei Hörtexten gibt es den Hör-Lückentext)
  const cloze = data.listening ? null : (data.keywords && keywordCloze(data)) || autoCloze(data.text);
  const seq = makeSequence(data.text);
  setTotals(entry.key, [id, ...(data.trueFalse ? [idT] : []), ...(data.listening ? [idL] : []), ...(cloze ? [idK] : []), ...(seq ? [idR] : [])]);
  const subs = [{ title: data.listening ? 'Hören' : 'Text', href: href(entry), anchor: 'text' }, { title: 'Fragen', href: href(entry), anchor: 'fragen', done: store.isDone(id) }];
  if(data.trueFalse) subs.push({ title: 'Richtig oder falsch?', href: href(entry), anchor: 'richtig-falsch', done: store.isDone(idT) });
  if(seq) subs.push({ title: 'Reihenfolge', href: href(entry), anchor: 'reihenfolge', done: store.isDone(idR) });
  if(data.listening) subs.push({ title: 'Hör-Lückentext', href: href(entry), anchor: 'hoerluecken', done: store.isDone(idL) });
  if(cloze) subs.push({ title: 'Lückentext', href: href(entry), anchor: 'lueckentext', done: store.isDone(idK) });
  if(data.keywords) subs.push({ title: 'Schlüsselwörter', href: href(entry), anchor: 'schluesselwoerter' });
  if(data.openQuestions?.length) subs.push({ title: 'Eigene Meinung', href: href(entry), anchor: 'vertiefung' });
  sidebarFor(entry, subs);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry) });
  const wrap = el(`<div class="text-wrap"><div class="text-main"></div><div class="text-side"></div></div>`);
  main.append(wrap);
  const left = wrap.querySelector('.text-main'), right = wrap.querySelector('.text-side');

  const textCard = el(`<section class="card" id="text">
      ${data.listening ? `<div class="player">
        <button class="btn" data-play>${icon('play')} Abspielen</button><button class="btn ghost" data-stop>${icon('stop')}</button>
        <label>Tempo <input type="range" min="0.6" max="1.2" step="0.05" value="${store.settings().rate || 1}" data-rate></label>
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
  const qc = right.appendChild(renderSet('mc', { items: data.questions }, { id, anchor: 'fragen', title: 'Fragen zum Text', single: true, noMistakes: true }));
  const rc = [qc], rid = [id], rn = ['Fragen'];
  if(data.trueFalse){
    rc.push(right.appendChild(renderSet('mc', { items: data.trueFalse }, { id: idT, anchor: 'richtig-falsch', title: 'Richtig, falsch oder nicht im Text?', single: true, keepOrder: true })));
    rid.push(idT); rn.push('Richtig / falsch');
  }
  if(seq){
    rc.push(right.appendChild(renderSet('sequence', seq, { id: idR, anchor: 'reihenfolge', title: seq.title })));
    rid.push(idR); rn.push('Reihenfolge');
  }
  if(rc.length > 1) collapseRounds(rc, rid, rn);
  if(data.listening){
    // Lückentext zum Mithören: Abspielen und dabei die fehlenden Wörter eintragen
    const cl = renderSet('gaptext', makeCloze(data.text), { id: idL, anchor: 'hoerluecken', noMistakes: true });
    cl.querySelector('.ex-body').insertAdjacentHTML('beforebegin', `<p class="instruction" style="margin:-4px 0 12px">Hör den Text noch einmal (oben auf „Abspielen“) und trage die fehlenden Wörter ein.</p>`);
    left.append(cl);
  }
  if(data.keywords){
    const kc = el(`<section class="card" id="schluesselwoerter"><div class="ex-head"><h3>Schlüsselwörter</h3>
      <span style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost small" href="#/karteikarten/${entry.area}/${entry.id}">${icon('cards')} Als Karteikarten</a>
      <button class="btn ghost small" data-all>${icon('plus')} Alle in die Wortliste</button></span></div>
      <div class="vocab-grid">${data.keywords.map(w => `<div class="vcard" data-en="${esc(w.en)}"><svg class="say"><use href="#i-speaker"/></svg><div class="en">${esc(w.en)}</div><div class="de">${esc(w.de)}</div></div>`).join('')}</div></section>`);
    kc.addEventListener('click', e => {
      if(e.target.closest('[data-all]')){
        let n = 0; data.keywords.forEach(w => { if(store.addWord(w.en, w.de, data.title)) n++; });
        toast(n ? `${n} Wörter in die Wortliste übernommen` : 'Alle Wörter stehen schon in der Wortliste'); return;
      }
      const c = e.target.closest('.vcard'); if(c) tts.speak(c.dataset.en);
    });
    right.append(kc);
  }
  if(cloze) left.insertBefore(renderSet('gaptext', cloze, { id: idK, anchor: 'lueckentext', noMistakes: true }), textCard.nextSibling);
  if(data.openQuestions?.length){
    const oq = el(`<section class="card" id="vertiefung"><div class="ex-head"><h3>Eigene Meinung</h3></div>
      ${data.openQuestions.map((q, i) => `<div class="open-q"><p>${i + 1}. ${words(q.question)}</p>
        <textarea class="field" style="min-height:84px" data-draft="${entry.key}/o${i}">${esc(store.draft(`${entry.key}/o${i}`))}</textarea>
        <button class="btn ghost small" data-sample style="margin-top:6px">Beispielantwort</button>
        <div class="sample" hidden>${words(q.sample)}</div></div>`).join('')}</section>`);
    oq.addEventListener('click', e => { const b = e.target.closest('[data-sample]'); if(b){ const s = b.nextElementSibling; s.hidden = !s.hidden; } });
    oq.addEventListener('input', e => { if(e.target.dataset.draft) store.setDraft(e.target.dataset.draft, e.target.value); });
    (data.keywords ? right : left).append(oq);
  }
}

// ------------------------------------------------------------------ Schreiben & Mediation
// Felder: prompt | tasks:[{prompt, sample}], guide (HTML: Aufbau, Redemittel), sourceTitle + sourceText | sourceHtml,
// germanText (Mediation), wordCount, timeLimit, sampleSolution, checklist
export async function openView(entry, main){
  const data = await load(entry.file);
  const id = `${entry.key}/fertig`;
  setTotals(entry.key, [id]);
  const tasks = data.tasks || [{ prompt: data.prompt, sample: data.sampleSolution }];
  const subs = [
    ...(data.guide ? [{ title: 'So geht\'s', href: href(entry), anchor: 'guide' }] : []),
    ...(data.sourceText || data.sourceHtml || data.sourceLines || data.germanText ? [{ title: 'Vorlage', href: href(entry), anchor: 'vorlage' }] : []),
    { title: tasks.length > 1 ? 'Aufgaben' : 'Aufgabe', href: href(entry), anchor: 'aufgabe' }];
  sidebarFor(entry, subs.length > 1 ? subs : null);
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry, [data.wordCount, data.timeLimit].filter(Boolean).join(' · ')) });
  const en = t => /[äöüß]/.test(t) || /\b(der|die|das|und|ist|nicht|eine?)\b/.test(t) ? esc(t) : words(t);
  const g = el(`<div class="write-grid">
    <div>
      ${data.guide ? `<details class="card guide" id="guide"><summary><h3>So geht's <small>Aufbau, Redemittel, Tipps</small></h3></summary><div class="explain">${data.guide}</div></details>` : ''}
      ${data.germanText ? `<section class="card" id="vorlage"><div class="ex-head"><h3>Ausgangstext</h3></div><div class="source">${esc(data.germanText).replace(/\n\n/g, '<br><br>')}</div></section>` : ''}
      ${data.sourceText || data.sourceHtml || data.sourceLines ? `<section class="card" id="vorlage"><div class="ex-head"><h3>${esc(data.sourceTitle || 'Text')}</h3></div><div class="source reading">${data.sourceLines ? numbered(data.sourceLines) : data.sourceHtml || paragraphs(data.sourceText)}</div></section>` : ''}
      <section class="card" id="aufgabe">${tasks.map((t, i) => `<div class="w-task">
        <div class="ex-head"><h3>${tasks.length > 1 ? `Aufgabe ${i + 1}` : 'Aufgabe'}</h3></div><p style="margin:0 0 12px">${en(tasks.length > 1 ? t.prompt.replace(/^\d+\.\s*/, '') : t.prompt)}</p>
        <textarea class="field" style="min-height:${tasks.length > 1 ? 200 : 300}px" placeholder="Dein Text …" data-k="${i}">${esc(store.draft(i ? `${entry.key}/${i}` : entry.key))}</textarea>
        <div class="counter"></div>
        ${t.sample ? `<button class="btn ghost small" data-sample style="margin-top:8px">Musterlösung zeigen</button><div class="sample" hidden style="margin-top:10px">${t.sample}</div>` : ''}</div>`).join('<hr class="w-sep">')}</section>
    </div>
    <div class="w-side">
      <section class="card"><div class="ex-head"><h3>Checkliste</h3><span class="score"></span></div>
        <ul class="checklist">${data.checklist.map((c, i) => `<li><input type="checkbox" id="c${i}"><label for="c${i}">${esc(c)}</label></li>`).join('')}</ul></section>
    </div></div>`);
  main.append(g);
  const count = ta => { const n = (ta.value.match(/[A-Za-zÄÖÜäöüß0-9'’-]+/g) || []).length; ta.nextElementSibling.textContent = `${n} Wörter`; };
  g.querySelectorAll('textarea').forEach(ta => { count(ta); ta.addEventListener('input', () => { store.setDraft(+ta.dataset.k ? `${entry.key}/${ta.dataset.k}` : entry.key, ta.value); count(ta); }); });
  const boxes = [...g.querySelectorAll('.checklist input')];
  const score = g.querySelector('.score');
  if(store.isDone(id)){ boxes.forEach(b => b.checked = true); score.textContent = 'geschafft'; score.className = 'score full'; }
  g.addEventListener('change', e => {
    if(!e.target.matches('.checklist input')) return;
    if(boxes.every(b => b.checked)){ store.markDone(id); score.textContent = 'geschafft'; score.className = 'score full'; toast('Alle Punkte erfüllt – stark!'); }
  });
  g.addEventListener('click', e => { const b = e.target.closest('[data-sample]'); if(b){ const s = b.nextElementSibling; s.hidden = !s.hidden; b.textContent = s.hidden ? 'Musterlösung zeigen' : 'Musterlösung verbergen'; } });
}

// Text mit Zeilennummern (jede 5. Zeile), Absätze als Abstand – wie in Klausuren
function numbered(lines){
  let n = 0;
  return `<div class="lined">${lines.map(l => l === '' ? '<div class="ln-gap"></div>'
    : (n++, `<div class="ln"><span>${n % 5 === 0 ? n : ''}</span><p>${words(l)}</p></div>`)).join('')}</div>`;
}

// ------------------------------------------------------------------ Nachschlagen (Operatoren, Stilmittel …)
export async function guideView(entry, main){
  const html = await load(entry.file);
  sidebarFor(entry, null);
  main.innerHTML = pageHead({ title: entry.title.replace(/\u00ad/g, ''), meta: metaLine(entry) });
  main.append(el(`<article class="card explain">${html}</article>`));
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
