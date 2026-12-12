// Werkzeuge aus der Kopfzeile: Wortliste, Karteikarten, Fortschritt
import { el, esc, icon, shuffle, tts, toast } from '../util.js';
import { manifest, entries, load, href, entryByKey } from '../data.js';
import { store } from '../store.js';
import { renderSidebar, renderRail } from '../shell.js';
import { translate } from '../dictionary.js';
import { pageHead, sidebarFor } from './common.js';
import { renderSet } from '../ex/index.js';
import { vocabTest } from '../ex/vocabtest.js';

// ------------------------------------------------------------------ Wortliste
export function wordListView(main){
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Meine Wortliste' });
  const card = el(`<section class="card wl">
    <div class="toolbar">
      <input type="text" data-en placeholder="Englisch"><input type="text" data-de placeholder="Deutsch">
      <button class="btn" data-add>${icon('plus')} Hinzufügen</button>
      <span style="flex:1"></span>
      <button class="btn ghost small" data-dir></button>
      <button class="icon-btn plain" data-hide></button>
      <a class="btn small" href="#/karteikarten">${icon('cards')} Üben</a>
      <a class="btn ghost small" href="#/vokabeltest">${icon('check')} Test</a>
      <button class="icon-btn plain" data-csv data-tip="Als CSV herunterladen">${icon('down')}</button>
      <button class="icon-btn plain" data-clear data-tip="Liste leeren">${icon('trash')}</button>
    </div><div data-list></div></section>`);
  main.append(card);
  let hide = false;
  const deFirst = () => store.settings().wlDir === 'de';
  // Fach 1–5: Klick auf einen Punkt setzt das Fach direkt
  const dots = (n, en) => `<span class="wl-box" data-word="${esc(en)}" aria-label="Fach ${n} von 5">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-box="${i}" class="${i <= n ? 'on' : ''}" title="Fach ${i}"></button>`).join('')}<b>${n}</b></span>`;
  const draw = () => {
    const list = store.words(), rev = deFirst();
    const dirBtn = card.querySelector('[data-dir]');
    dirBtn.innerHTML = `${rev ? 'Deutsch' : 'Englisch'} ${icon('swap')} ${rev ? 'Englisch' : 'Deutsch'}`;
    dirBtn.dataset.tip = 'Richtung tauschen';
    const hb = card.querySelector('[data-hide]');
    hb.innerHTML = icon(hide ? 'eye-off' : 'eye');
    hb.dataset.tip = hide ? `${rev ? 'Englisch' : 'Deutsch'} zeigen` : `${rev ? 'Englisch' : 'Deutsch'} verdecken`;
    hb.classList.toggle('on', hide);
    const key = w => (rev ? w.de : w.en).replace(/^(to|a|an|the|der|die|das|ein|eine|sich)\s+/i, '');
    const sorted = [...list].sort((x, y) => key(x).localeCompare(key(y), 'de', { sensitivity: 'base' }));
    card.querySelector('[data-list]').innerHTML = list.length ? `<p class="wl-count">${list.length} ${list.length === 1 ? 'Wort' : 'Wörter'}</p><ul class="wl-list">
      ${sorted.map(w => {
        const a = rev ? w.de : w.en, b = rev ? w.en : w.de;
        return `<li><button class="wl-say" data-say="${esc(w.en)}" data-tip="Vorlesen">${icon('speaker')}</button>
          <span class="wl-a${rev ? '' : ' en'}">${esc(a)}</span>
          <span class="wl-b${hide ? ' hid' : ''}${rev ? ' en' : ''}" ${hide ? 'data-reveal' : ''}>${esc(b)}</span>
          ${dots(store.box(w.en), w.en)}
          <button class="wl-del" data-del="${esc(w.en)}" data-tip="Entfernen">${icon('x')}</button></li>`;
      }).join('')}</ul>`
      : `<p class="empty">Noch leer. Klicke in einem englischen Text mit der rechten Maustaste auf ein Wort oder halte es gedrückt.</p>`;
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
    const bx = e.target.closest('[data-box]');
    if(bx){ const wrap = bx.closest('.wl-box'), n = +bx.dataset.box; store.setBox(wrap.dataset.word, n);
      wrap.querySelectorAll('[data-box]').forEach(b => b.classList.toggle('on', +b.dataset.box <= n)); wrap.querySelector('b').textContent = n; wrap.setAttribute('aria-label', `Fach ${n} von 5`); }
    const s = e.target.closest('[data-say]'); if(s) tts.speak(s.dataset.say, 0.9);
    const r = e.target.closest('[data-reveal]'); if(r){ r.classList.toggle('hid'); }
    if(e.target.closest('[data-hide]')){ hide = !hide; draw(); }
    if(e.target.closest('[data-dir]')){ store.set('wlDir', deFirst() ? 'en' : 'de'); draw(); }
    if(e.target.closest('[data-clear]') && store.words().length && confirm('Wirklich alle Wörter löschen?')){ store.clearWords(); draw(); }
    if(e.target.closest('[data-csv]')){
      const rows = [['Englisch', 'Deutsch'], ...store.words().map(w => [w.en, w.de])];
      const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'wortliste.csv'; a.click();
    }
  });
  de.addEventListener('keydown', e => { if(e.key === 'Enter') card.querySelector('[data-add]').click(); });
  // beim Überfahren zeigt die Zahl das Fach, das ein Klick setzen würde
  card.addEventListener('mouseover', e => { const bx = e.target.closest('[data-box]'); if(bx) bx.parentElement.querySelector('b').textContent = bx.dataset.box; });
  card.addEventListener('mouseout', e => { const w = e.target.closest('.wl-box'); if(w && !w.contains(e.relatedTarget)) w.querySelector('b').textContent = store.box(w.dataset.word); });
}

// ------------------------------------------------------------------ Lernpfad: alle Inhalte einer Klasse in sinnvoller Reihenfolge
const KAT = [
  ['G', 'Grammatik', e => e.tab === 'grammatik' && e.type === 'topic'],
  ['W', 'Wortschatz', e => e.tab === 'wortschatz' && e.type !== 'guide'],
  ['L', 'Lesen', e => e.tab === 'lesen' && e.type !== 'guide'],
  ['H', 'Hören', e => e.tab === 'hoeren' && e.type !== 'guide'],
  ['S', 'Schreiben', e => e.tab === 'schreiben' && e.type !== 'guide']
];
const PRE = { diktat: 'Diktat', aussprache: 'Aussprache', dialoge: 'Dialog', mediation: 'Sprachmittlung', uebersetzen: 'Übersetzen', literatur: 'Literatur', werkstatt: '' };
const label = e => { const [a, b] = e.title.split(' – '), pre = PRE[e.area];
  if(pre && b && a.trim() === pre) return `<small class="lp-pre">${pre}</small> ${esc(b)}`;
  return `${pre ? `<small class="lp-pre">${pre}</small> ` : ''}${esc(a)}`; };
export function learnPathView(main, g){
  renderSidebar(null);
  const grade = +g || store.settings().klasse || 5;
  const pools = KAT.map(([k, name, f]) => entries.filter(e => (e.grade === grade) && f(e)).map(e => ({ e, k, name })));
  // Etappen: reihum je ein Grammatikthema, ein Wortschatzthema, ein Text und eine Schreibaufgabe
  const stages = [];
  const n = Math.max(pools[0].length, Math.ceil(pools.reduce((a, p) => a + p.length, 0) / 4), 1);
  for(let i = 0; i < n; i++) stages.push([]);
  const texts = []; for(let i = 0; i < Math.max(pools[2].length, pools[3].length); i++){ if(pools[2][i]) texts.push(pools[2][i]); if(pools[3][i]) texts.push(pools[3][i]); }
  // gleichmäßig verteilen, Reihenfolge bleibt erhalten (Lesen und Hören abwechselnd)
  [pools[0], pools[1], texts, pools[4]].forEach(p => p.forEach((it, i) => stages[Math.min(n - 1, Math.floor(i * n / p.length))].push(it)));
  const order = 'GWLHS';
  stages.forEach(s => s.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)));
  const all = stages.flat();
  const prog = it => it.e.n ? Math.min(1, store.share([it.e])) : 0;
  const done = it => store.prefixDone(it.e.key) || prog(it) >= 1;
  const nextIt = all.find(it => !done(it));
  const total = all.length ? Math.round(all.reduce((a, it) => a + (done(it) ? 1 : prog(it)), 0) / all.length * 100) : 0;
  main.innerHTML = pageHead({ title: `Lernpfad Klasse ${grade}`, meta: `${all.length} Einträge in ${stages.filter(s => s.length).length} Etappen` });
  const box = el(`<div class="lp">
    <div class="lp-top"><div class="gen-levels">${[5, 6, 7, 8, 9, 10, 11, 12].map(k => `<a class="chip-btn${k === grade ? ' on' : ''}" href="#/lernpfad/${k}">${k}</a>`).join('')}</div>
      <span class="stat-bar lp-bar"><i style="width:${total}%"></i></span><b class="lp-pct">${total} %</b>
      ${nextIt ? `<a class="btn red" href="${href(nextIt.e)}">${icon('play')} Weiter: ${esc(nextIt.e.title.split(' – ')[0])}</a>` : '<span class="lp-done">Alles geschafft!</span>'}</div>
    <div class="lp-grid">${stages.filter(s => s.length).map((s, i) => {
      const d = s.filter(done).length;
      return `<section class="card lp-stage${d === s.length ? ' complete' : ''}"><div class="ex-head"><h3>Etappe ${i + 1}</h3><span class="score">${d} / ${s.length}</span></div>
        <ul>${s.map(it => `<li class="${done(it) ? 'ok' : ''}${it === nextIt ? ' next' : ''}"><span class="lp-k k${it.k}">${it.name}</span>
          <a href="${href(it.e)}">${label(it.e)}</a>
          ${done(it) ? `<svg class="done"><use href="#i-check"/></svg>` : prog(it) > 0 ? `<small>${Math.round(prog(it) * 100)} %</small>` : ''}</li>`).join('')}</ul></section>`;
    }).join('')}</div></div>`);
  main.append(box);
}

// ------------------------------------------------------------------ Vokabeltest mit der eigenen Wortliste
export function vocabTestView(main){
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Vokabeltest', meta: 'Aus deiner Wortliste' });
  const words = store.words();
  if(!words.length){ main.append(el(`<section class="card"><p class="empty">Deine Wortliste ist noch leer.</p></section>`)); return; }
  main.append(vocabTest(words, { title: `${words.length} Wörter`, leitner: true }));
}

// ------------------------------------------------------------------ Karteikarten (Leitner-System)
export async function flashcardsView(main, unitPath){
  renderSidebar(null);
  let words, title = 'Karteikarten', meta = 'Aus deiner Wortliste · Fach 1 kommt am häufigsten dran';
  if(unitPath){
    const e = entries.find(x => x.key === `wortschatz/${unitPath}`) || entries.find(x => x.key === `lesen/${unitPath}` || x.key === `hoeren/${unitPath}`);
    if(e){ const d = await load(e.file); words = d.words || d.keywords; title = d.title; meta = d.words ? 'Karteikarten · Themenwortschatz' : 'Karteikarten · Schlüsselwörter zum Text'; }
  }
  if(!words) words = store.words();
  main.innerHTML = pageHead({ title, meta });
  if(!words.length){
    main.append(el(`<section class="card"><p class="empty">Deine Wortliste ist noch leer. Sammle Wörter per Rechtsklick oder übe einen <a href="#/wortschatz/themen">Themenwortschatz</a>.</p></section>`));
    return;
  }
  let reverse = !unitPath && store.settings().wlDir === 'de';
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
        <span style="display:flex;gap:8px"><button class="icon-btn" data-say title="Vorlesen">${icon('speaker')}</button><button class="btn ghost small" data-dir>${reverse ? 'Deutsch' : 'Englisch'} ${icon('swap')} ${reverse ? 'Englisch' : 'Deutsch'}</button></span></div>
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
    if(e.target.closest('[data-dir]')){ reverse = !reverse; if(!unitPath) store.set('wlDir', reverse ? 'de' : 'en'); draw(); }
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
  const daily = entries.find(e => e.type === 'daily');
  if(daily) renderRail([{ href: href(daily), icon: 'play', tip: 'Tagesmix' }, { href: href(entry), icon: 'reset', tip: 'Meine Fehler', active: true, badge: store.mistakes().length || '' }]);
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
