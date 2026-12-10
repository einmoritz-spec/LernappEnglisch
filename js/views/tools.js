// Werkzeuge aus der Kopfzeile: Wortliste, Karteikarten, Fortschritt
import { el, esc, icon, shuffle, tts, toast } from '../util.js';
import { manifest, entries, load, href, entryByKey } from '../data.js';
import { store } from '../store.js';
import { renderSidebar } from '../shell.js';
import { translate } from '../dictionary.js';
import { pageHead, sidebarFor } from './common.js';
import { renderSet } from '../ex/index.js';

// ------------------------------------------------------------------ Wortliste
export function wordListView(main){
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Meine Wortliste', meta: 'Wörter per Rechtsklick in jedem englischen Text sammeln' });
  const card = el(`<section class="card">
    <div class="toolbar">
      <input type="text" data-en placeholder="Englisch"><input type="text" data-de placeholder="Deutsch">
      <button class="btn" data-add>${icon('plus')} Hinzufügen</button>
      <span style="flex:1"></span>
      <button class="btn ghost small" data-hide>${icon('eye')} Deutsch verdecken</button>
      <a class="btn ghost small" href="#/karteikarten">${icon('cards')} Üben</a>
      <button class="btn ghost small" data-csv>${icon('down')} CSV</button>
      <button class="btn ghost small" data-clear>${icon('trash')} Leeren</button>
    </div><div data-list></div></section>`);
  main.append(card);
  let hide = false;
  const draw = () => {
    const list = store.words();
    card.querySelector('[data-list]').innerHTML = list.length ? `<table class="table"><thead><tr><th>Englisch</th><th>Deutsch</th><th>Gefunden in</th><th>Fach</th><th></th></tr></thead><tbody>
      ${list.map(w => `<tr><td>${esc(w.en)}</td><td>${hide ? `<button class="btn ghost small" data-reveal>zeigen</button><span hidden>${esc(w.de)}</span>` : esc(w.de)}</td>
        <td style="color:var(--muted);font-size:14px">${esc(w.source || '')}</td><td style="color:var(--muted)">${store.box(w.en)}/5</td>
        <td style="text-align:right"><button class="icon-btn" data-del="${esc(w.en)}" title="Entfernen">${icon('x')}</button></td></tr>`).join('')}</tbody></table>`
      : `<p class="empty">Noch leer. Klicke in einem englischen Text mit der rechten Maustaste auf ein Wort.</p>`;
  };
  draw();
  const en = card.querySelector('[data-en]'), de = card.querySelector('[data-de]');
  en.addEventListener('change', () => { if(!de.value){ const t = translate(en.value.trim()); if(t) de.value = t.de; } });
  card.addEventListener('click', e => {
    if(e.target.closest('[data-add]')){
      if(!en.value.trim() || !de.value.trim()) return;
      store.addDict(en.value.trim().toLowerCase(), de.value.trim());
      if(!store.addWord(en.value.trim(), de.value.trim(), 'selbst eingetragen')) toast('Steht schon in der Liste');
      en.value = de.value = ''; en.focus(); draw();
    }
    const d = e.target.closest('[data-del]'); if(d){ store.removeWord(d.dataset.del); draw(); }
    if(e.target.closest('[data-reveal]')){ const b = e.target.closest('[data-reveal]'); b.nextElementSibling.hidden = false; b.remove(); }
    if(e.target.closest('[data-hide]')){ hide = !hide; draw(); }
    if(e.target.closest('[data-clear]') && store.words().length && confirm('Wirklich alle Wörter löschen?')){ store.clearWords(); draw(); }
    if(e.target.closest('[data-csv]')){
      const rows = [['Englisch', 'Deutsch', 'Quelle'], ...store.words().map(w => [w.en, w.de, w.source || ''])];
      const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'wortliste.csv'; a.click();
    }
  });
  de.addEventListener('keydown', e => { if(e.key === 'Enter') card.querySelector('[data-add]').click(); });
}

// ------------------------------------------------------------------ Karteikarten (Leitner-System)
export async function flashcardsView(main, unitPath){
  renderSidebar(null);
  let words, title = 'Karteikarten', meta = 'Aus deiner Wortliste · Fach 1 kommt am häufigsten dran';
  if(unitPath){
    const e = entries.find(x => x.key === `wortschatz/${unitPath}`);
    if(e){ const d = await load(e.file); words = d.words; title = d.title; meta = 'Karteikarten · Themenwortschatz'; }
  }
  if(!words) words = store.words();
  main.innerHTML = pageHead({ title, meta });
  if(!words.length){
    main.append(el(`<section class="card"><p class="empty">Deine Wortliste ist noch leer. Sammle Wörter per Rechtsklick oder übe einen <a href="#/wortschatz/themen">Themenwortschatz</a>.</p></section>`));
    return;
  }
  let reverse = false;
  // niedrige Fächer zuerst, innerhalb gemischt
  const deck = () => { const byBox = {}; words.forEach(w => (byBox[store.box(w.en)] ||= []).push(w)); return Object.keys(byBox).sort().flatMap(b => shuffle(byBox[b])); };
  let cards = deck(), pos = 0, known = 0, again = 0;
  const card = el(`<section class="card"></section>`);
  main.append(card);
  const draw = () => {
    const boxes = [1, 2, 3, 4, 5].map(b => `<div class="box"><b>${words.filter(w => store.box(w.en) === b).length}</b>Fach ${b}</div>`).join('');
    if(pos >= cards.length){
      card.innerHTML = `<div style="text-align:center;padding:20px 0"><h3 style="font-size:26px">Runde geschafft</h3>
        <p class="instruction" style="margin:8px 0 16px">Gewusst: ${known} · Nochmal: ${again}</p>
        <button class="btn" data-new>Neue Runde</button></div><div class="boxes">${boxes}</div>`;
      return;
    }
    const w = cards[pos];
    const front = reverse ? w.de : w.en, back = reverse ? w.en : w.de;
    card.innerHTML = `<div class="toolbar" style="justify-content:space-between"><span class="instruction" style="margin:0">Karte ${pos + 1} von ${cards.length} · Fach ${store.box(w.en)}</span>
        <span style="display:flex;gap:8px"><button class="icon-btn" data-say title="Vorlesen">${icon('speaker')}</button><button class="btn ghost small" data-dir>${reverse ? 'Deutsch → Englisch' : 'Englisch → Deutsch'}</button></span></div>
      <div class="flash"><div class="flash-inner"><div class="flash-face">${esc(front)}</div><div class="flash-face flash-back">${esc(back)}</div></div></div>
      <div class="flash-actions" hidden><button class="btn ghost" data-k="0">Nochmal</button><button class="btn" data-k="1">${icon('check')} Gewusst</button></div>
      <p class="instruction" style="text-align:center;margin:10px 0 0" data-tipline>Karte antippen oder Leertaste zum Umdrehen</p>
      <div class="boxes">${boxes}</div>`;
  };
  const flip = () => { const f = card.querySelector('.flash'); if(!f) return; f.classList.toggle('flipped'); card.querySelector('.flash-actions').hidden = !f.classList.contains('flipped'); card.querySelector('[data-tipline]').hidden = f.classList.contains('flipped'); };
  const answer = ok => { const w = cards[pos]; const b = store.box(w.en); store.setBox(w.en, ok ? Math.min(5, b + 1) : 1); ok ? known++ : again++; pos++; draw(); };
  card.addEventListener('click', e => {
    if(e.target.closest('.flash')) flip();
    const k = e.target.closest('[data-k]'); if(k) answer(k.dataset.k === '1');
    if(e.target.closest('[data-new]')){ cards = deck(); pos = known = again = 0; draw(); }
    if(e.target.closest('[data-dir]')){ reverse = !reverse; draw(); }
    if(e.target.closest('[data-say]')) tts.speak(cards[pos].en);
  });
  const keys = e => {
    if(!card.isConnected){ document.removeEventListener('keydown', keys); return; }
    if(e.target.matches('input,textarea')) return;
    if(e.key === ' '){ e.preventDefault(); flip(); }
    if(!card.querySelector('.flash-actions')?.hidden){ if(e.key === '1') answer(false); if(e.key === '2') answer(true); }
  };
  document.addEventListener('keydown', keys);
  draw();
}

// ------------------------------------------------------------------ Fortschritt
export function statsView(main){
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Mein Fortschritt', meta: 'Balken = erledigte Übungen · Häkchen, wenn eine Übung einmal komplett richtig war' });
  let all = 0, done = 0;
  const grid = el(`<div class="stats"></div>`);
  manifest.tabs.forEach(tab => {
    const rows = tab.areas.map(a => {
      const list = entries.filter(e => e.tab === tab.id && e.area === a.id && e.n);
      if(!list.length) return '';
      const d = list.filter(e => store.prefixDone(e.key)).length;
      all += list.length; done += d;
      const pct = Math.round(store.share(list) * 100);
      return `<a class="stat-row" href="#/${tab.id}/${a.id}" style="text-decoration:none"><span>${esc(a.title)}</span><span class="stat-bar"><i style="width:${pct}%"></i></span><span class="num">${d}/${list.length}</span></a>`;
    }).join('');
    grid.append(el(`<section class="card"><div class="ex-head"><h3>${esc(tab.title)}</h3></div>${rows}</section>`));
  });
  const pct = Math.round(store.share(entries) * 100);
  main.append(el(`<section class="card"><div class="stat-row" style="grid-template-columns:1fr 2fr 70px;font-size:18px"><b>Insgesamt</b><span class="stat-bar" style="height:12px"><i style="width:${pct}%"></i></span><span class="num" style="font-size:16px">${pct} %</span></div>
    <p class="instruction" style="margin:6px 0 0">${done} von ${all} Einträgen vollständig erledigt · ${store.words().length} Wörter in der Wortliste</p></section>`), grid);
}

// ------------------------------------------------------------------ Meine Fehler
// Falsch beantwortete Sätze und Fragen aus allen Übungen. Richtig gelöst → verschwindet aus der Liste.
export function mistakesView(entry, main){
  sidebarFor(entry, null);
  const list = store.mistakes();
  const sents = list.filter(m => m.f === 's'), mcs = list.filter(m => m.f === 'm');
  main.innerHTML = pageHead({ title: 'Meine Fehler', meta: list.length ? `${list.length} offen · richtig gelöst verschwinden sie` : '' });
  if(!list.length){
    main.append(el(`<section class="card"><p style="margin:0">Keine offenen Fehler. Alles, was du in Übungen falsch beantwortest, landet hier zum Wiederholen.</p></section>`));
    return;
  }
  const onItem = (it, ok) => { if(ok) store.removeMistake((it.sentence ? 's:' + it.sentence : 'm:' + it.question)); };
  const sources = ms => [...new Set(ms.map(m => entryByKey(m.src)?.title).filter(Boolean))].slice(0, 6).join(', ');
  if(sents.length){
    const pick = shuffle(sents).slice(0, 10);
    main.append(renderSet('sentences', { items: pick.map(m => m.it) }, { title: `Lückensätze (${Math.min(10, sents.length)} von ${sents.length})`, noMistakes: true, onItem }));
    main.lastElementChild.querySelector('.ex-head').insertAdjacentHTML('beforeend', `<span class="from-tag">${esc(sources(pick))}</span>`);
  }
  if(mcs.length){
    const pick = shuffle(mcs).slice(0, 10);
    main.append(renderSet('mc', { items: pick.map(m => m.it) }, { title: `Multiple Choice (${Math.min(10, mcs.length)} von ${mcs.length})`, noMistakes: true, onItem }));
    main.lastElementChild.querySelector('.ex-head').insertAdjacentHTML('beforeend', `<span class="from-tag">${esc(sources(pick))}</span>`);
  }
  const bar = el(`<div style="display:flex;gap:10px"><button class="btn" data-next>${icon('reset')} Neue Runde</button><button class="btn ghost" data-clear>${icon('trash')} Liste leeren</button></div>`);
  bar.querySelector('[data-next]').onclick = () => { mistakesView(entry, main); window.scrollTo(0, 0); };
  bar.querySelector('[data-clear]').onclick = () => { if(confirm('Alle gemerkten Fehler löschen?')){ store.clearMistakes(); mistakesView(entry, main); } };
  main.append(bar);
}
