// Rahmen der App: Kopfzeile, Unterleiste, Seitenleiste, Tastenkürzel, Suche, Einstellungen, Übersetzungs-Popup
import { $, $$, esc, icon, gradeLabel, toast, tts } from './util.js';
import { manifest, entries, load, href } from './data.js';
import { store } from './store.js';
import { translate } from './dictionary.js';

let nav = { tab: null, area: null, entry: null };
let sideState = null;

// ------------------------------------------------------------------ Kopfzeile & Unterleiste
export function renderTabs(activeTab){
  $('#tabs').innerHTML = manifest.tabs.map(t =>
    `<a class="tab ${t.id === activeTab ? 'active' : ''}" href="#/${t.id}">${esc(t.title)}</a>`).join('');
}
export function renderSubbar(tab, activeArea){
  const t = manifest.tabs.find(x => x.id === tab);
  $('#subbar').innerHTML = t ? t.areas.map(a =>
    `<a class="sub ${a.id === activeArea ? 'active' : ''}" href="#/${tab}/${a.id}">${esc(a.title)}</a>`).join('') : '';
}
export function setNav(n){
  nav = n;
  document.body.classList.toggle('home', !n.tab && !n.page);
  document.body.classList.toggle('no-sub', !n.tab);
  renderTabs(n.tab);
  renderSubbar(n.tab, n.area);
  $$('.tool').forEach(t => t.classList.toggle('active', !!n.page && t.getAttribute('href') === '#/' + n.page));
}

// ------------------------------------------------------------------ Seitenleiste
// Lange Titel nur bis zum Doppelpunkt; „A – B“ wird zweizeilig (B klein und grau)
function sideTitle(t){
  t = String(t).split(':')[0];
  const m = t.split(/\s[–—]\s/);
  return m.length > 1 ? `${esc(m[0])}<small style="display:block;color:var(--faint);font-size:12px">${esc(m.slice(1).join(' '))}</small>` : esc(t);
}
// items: [{key, title, grade, href, active, done, subs:[{title, href, active, done, anchor}]}]
export function renderSidebar(items){
  sideState = items;
  document.body.classList.remove('side-rail');
  const side = $('#sidebar');
  document.body.classList.toggle('has-side', !!(items && items.length));
  if(!items || !items.length){ side.innerHTML = ''; return; }
  const tick = `<svg class="done"><use href="#i-check"/></svg>`;
  const klasse = store.settings().klasse;
  side.innerHTML = items.map((it, i) => `
    <a class="side-item ${it.active ? 'active' : ''} ${klasse && it.grade > klasse ? 'later' : ''}" href="${it.href}">${sideTitle(it.title)}${
      it.done ? tick : (it.grade ? `<span class="grade">${gradeLabel(it.grade)}</span>` : '')}</a>
    ${i === 0 ? `<button class="side-collapse" title="Seitenleiste einklappen">${icon('chev')}</button>` : ''}
    ${it.active && it.subs && it.subs.length ? `<div class="side-subs">${it.subs.map(s =>
      `<a class="side-sub ${s.active ? 'active' : ''}" href="${s.href}" ${s.anchor ? `data-anchor="${s.anchor}"` : ''}>${esc(s.title)}${s.done ? '<svg class="done"><use href="#i-check"/></svg>' : ''}</a>`).join('')}</div>` : ''}`).join('');
  const first = side.querySelector('.side-item');
  if(first){ first.style.position = 'relative'; }
  side.querySelector('.side-collapse').style.top = (first.offsetTop + 4) + 'px';
  const act = side.querySelector('.side-item.active');
  if(act){
    const r = act.getBoundingClientRect(), s = side.getBoundingClientRect();
    if(r.top < s.top || r.bottom > s.bottom) act.scrollIntoView({ block: 'nearest' });
  }
}
// ganz schmale Leiste nur mit Symbolen (z. B. Tagesmix)
export function renderRail(items){
  sideState = null;
  const side = $('#sidebar');
  document.body.classList.add('has-side', 'side-rail');
  side.innerHTML = items.map(it => `<a class="rail-btn${it.active ? ' active' : ''}" href="${it.href}" data-tip="${esc(it.tip)}" aria-label="${esc(it.tip)}">${icon(it.icon)}${it.badge ? `<i>${it.badge}</i>` : ''}</a>`).join('');
}
export function refreshSidebar(fn){ if(sideState) renderSidebar(fn(sideState)); }

function applyCollapse(){ document.body.classList.toggle('side-collapsed', !!store.settings().sideCollapsed); }

// ------------------------------------------------------------------ Tastenkürzel
function typing(e){ const t = e.target; return t.matches && t.matches('input, textarea, select, [contenteditable]'); }
function step(list, current, dir){
  if(!list.length) return null;
  const i = list.indexOf(current);
  return list[Math.max(0, Math.min(list.length - 1, (i < 0 ? (dir > 0 ? -1 : list.length) : i) + dir))];
}
function onKey(e){
  if(e.key === 'Escape'){
    if($('.top-menu')){ closeMenu(); return; }
    if(!$('#popover').hidden){ $('#popover').hidden = true; return; }
    if(!$('#overlay').hidden){ closeOverlay(); return; }
    if(typing(e)){ e.target.blur(); return; }
    if(history.state && history.state.idx > 0) history.back();
    else if(location.hash && location.hash !== '#/'){
      // keine Vorgeschichte in der App: eine Ebene nach oben
      const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      location.hash = '#/' + parts.slice(0, parts.length > 3 ? 3 : 0).join('/');
    }
    return;
  }
  if(typing(e) || e.altKey || e.metaKey) return;
  if(!$('#overlay').hidden) return;
  const k = e.key;
  if(e.ctrlKey && (k === 'ArrowLeft' || k === 'ArrowRight')){
    const ids = manifest.tabs.map(t => t.id);
    const next = step(ids, nav.tab, k === 'ArrowRight' ? 1 : -1);
    if(next){ e.preventDefault(); location.hash = '#/' + next; }
    return;
  }
  if(e.ctrlKey) return;
  if((k === 'ArrowLeft' || k === 'ArrowRight') && nav.tab){
    const ids = manifest.tabs.find(t => t.id === nav.tab).areas.map(a => a.id);
    const next = step(ids, nav.area, k === 'ArrowRight' ? 1 : -1);
    if(next && next !== nav.area){ e.preventDefault(); location.hash = `#/${nav.tab}/${next}`; }
    return;
  }
  if(k === 'ArrowUp' || k === 'ArrowDown'){
    // Seitenleiste oder – auf Themenseiten – die Format-Leiste unter dem Titel
    const subs = sideState && sideState.length ? $$('.side-sub') : $$('.fmt-bar .fmt');
    if(subs.length){
      const cur = subs.find(x => x.classList.contains('active')) || null;
      const next = step(subs, cur, k === 'ArrowDown' ? 1 : -1);
      if(next && next !== cur){ e.preventDefault(); next.click(); }
    }
    return;
  }
  if(k === 'h' || k === 'H'){ document.body.classList.toggle('no-head'); return; }
  if(k === '<' || k === '>'){ if(sideState){ store.set('sideCollapsed', !store.settings().sideCollapsed); applyCollapse(); } return; }
  if(k === 'f' || k === 'F'){ e.preventDefault(); openSearch(); return; }
}

// ------------------------------------------------------------------ Overlay
export function openOverlay(html){
  const o = $('#overlay');
  o.innerHTML = html; o.hidden = false;
  return o.firstElementChild;
}
export function closeOverlay(){ const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; }

// ------------------------------------------------------------------ Suche
let index = null;
async function buildIndex(){
  // fertiger Index aus data/suche.json (wird beim Erzeugen der Daten gebaut)
  const docs = await load('suche.json');
  return docs.map(d => ({ title: d.t, where: d.w, link: '#/' + d.k, text: d.x, hay: (d.t + ' ' + d.x).toLowerCase() }));
}
function snippet(text, q){
  const i = text.toLowerCase().indexOf(q);
  if(i < 0) return '';
  const s = Math.max(0, i - 50), part = text.slice(s, i + q.length + 70);
  const j = part.toLowerCase().indexOf(q);
  return (s ? '… ' : '') + esc(part.slice(0, j)) + '<mark>' + esc(part.slice(j, j + q.length)) + '</mark>' + esc(part.slice(j + q.length)) + ' …';
}
export async function openSearch(){
  const box = openOverlay(`<div class="dialog" role="dialog" aria-label="Suche">
    <div class="dialog-head">${icon('search')}<input type="search" placeholder="Thema, Wort oder Satz suchen …" autocomplete="off"></div>
    <div class="dialog-body"><p class="empty">Durchsucht alle Themen, Übungen und Texte.</p></div></div>`);
  const input = box.querySelector('input'), body = box.querySelector('.dialog-body');
  let cur = 0, hits = [];
  input.focus();
  if(!index){ body.innerHTML = '<p class="empty">Inhalte werden geladen …</p>'; index = await buildIndex(); body.innerHTML = '<p class="empty">Durchsucht alle Themen, Übungen und Texte.</p>'; }
  const run = () => {
    const q = input.value.trim().toLowerCase();
    if(q.length < 2){ hits = []; body.innerHTML = '<p class="empty">Durchsucht alle Themen, Übungen und Texte.</p>'; return; }
    const terms = q.split(/\s+/);
    hits = index.filter(d => terms.every(t => d.hay.includes(t)))
      .map(d => ({ d, score: (d.title.toLowerCase().includes(q) ? 0 : 1) }))
      .sort((a, b) => a.score - b.score).slice(0, 40).map(x => x.d);
    cur = 0;
    body.innerHTML = hits.length ? hits.map((h, i) => `<a class="result-item ${i === 0 ? 'cur' : ''}" href="${h.link}">
        <b>${esc(h.title)}</b><small>${esc(h.where)}</small>${h.title.toLowerCase().includes(q) ? '' : `<span class="snip">${snippet(h.text, terms[0])}</span>`}</a>`).join('')
      : `<p class="empty">Nichts gefunden für „${esc(input.value)}“.</p>`;
  };
  input.addEventListener('input', run);
  input.addEventListener('keydown', e => {
    const items = $$('.result-item', body);
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      e.preventDefault(); cur = Math.max(0, Math.min(items.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1)));
      items.forEach((x, i) => x.classList.toggle('cur', i === cur)); items[cur]?.scrollIntoView({ block: 'nearest' });
    }
    if(e.key === 'Enter' && items[cur]){ e.preventDefault(); location.hash = items[cur].getAttribute('href'); closeOverlay(); }
  });
  body.addEventListener('click', e => { if(e.target.closest('.result-item')) closeOverlay(); });
}

// ------------------------------------------------------------------ Einstellungen
function openSettings(){
  const s = store.settings();
  const voices = tts.voices();
  const box = openOverlay(`<div class="dialog" role="dialog" aria-label="Einstellungen">
    <div class="dialog-head"><h3>Einstellungen</h3><button class="icon-btn" data-close>${icon('x')}</button></div>
    <div class="dialog-body pad">
      <div class="setting"><label>Meine Klasse<small>Tagesmix und Prüfungen passen sich an, spätere Themen werden blasser</small></label>
        <select data-klasse><option value="">keine Auswahl</option>${[5, 6, 7, 8, 9, 10, 11, 12].map(k => `<option value="${k}" ${k === s.klasse ? 'selected' : ''}>Klasse ${k}</option>`).join('')}</select></div>
      <div class="setting"><label>Stimme</label>
        <select data-voice><option value="">automatisch (beste Stimme)</option>${voices.map(v => `<option value="${esc(v.name)}" ${v.name === s.voice ? 'selected' : ''}>${esc(v.name.replace(/^Microsoft /, '').replace(/ - English.*$/, ''))} · ${esc(v.lang)}${tts.isNatural(v) ? ' · natürlich' : ''}</option>`).join('')}</select></div>
      ${voices.length && !tts.isNatural(voices[0]) ? `<p class="instruction" style="margin:-6px 0 10px;font-size:13px">Auf diesem Gerät gibt es nur einfache Stimmen. Natürlicher klingt es in Microsoft Edge oder mit einer „Premium“-Stimme (Mac/iPhone: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Englisch).</p>` : ''}
      <div class="setting"><label>Sprechtempo</label>
        <span><input type="range" min="0.6" max="1.2" step="0.05" value="${s.rate || 1}" data-rate> <button class="btn ghost small" data-test>${icon('speaker')} Test</button></span></div>
      <div class="setting"><label>Daten sichern<small>Fortschritt, Wortliste und Karteikarten als Datei</small></label>
        <span><button class="btn ghost small" data-export>${icon('down')} Sichern</button>
        <label class="btn ghost small" style="cursor:pointer">${icon('up')} Laden<input type="file" accept="application/json" hidden data-import></label></span></div>
      <div class="setting"><label>Auf anderes Gerät<small>Stand per QR-Code oder Link übertragen</small></label>
        <button class="btn ghost small" data-transfer>${icon('up')} Übertragen</button></div>
      <div class="setting"><label>Fortschritt zurücksetzen<small>Wortliste und Karteikarten bleiben erhalten</small></label>
        <button class="btn ghost small" data-reset>${icon('trash')} Zurücksetzen</button></div>
      <div class="setting"><label>Tastenkürzel</label>
        <small style="text-align:right;color:var(--muted);line-height:1.7">←/→ Unterbereich · ↑/↓ Seitenleiste · Strg+←/→ Bereich<br>F Suche · H Kopfzeile aus/ein · &lt; Seitenleiste ein/aus · Esc zurück · Rechtsklick oder langes Drücken auf ein Wort = Übersetzung + Wortliste</small></div>
    </div></div>`);
  box.addEventListener('click', e => {
    if(e.target.closest('[data-close]')) closeOverlay();
    if(e.target.closest('[data-test]')) tts.speak('Hello! This is how I sound. Do you like my voice?');
    if(e.target.closest('[data-export]')){
      const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `englisch-fortschritt-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if(e.target.closest('[data-transfer]')) openTransfer();
    if(e.target.closest('[data-reset]') && confirm('Wirklich den gesamten Fortschritt löschen?')){ store.resetProgress(); toast('Fortschritt zurückgesetzt'); }
  });
  box.querySelector('[data-voice]').addEventListener('change', e => { store.set('voice', e.target.value); tts.resetVoices(); });
  box.querySelector('[data-klasse]').addEventListener('change', e => { store.set('klasse', +e.target.value || null); showKlasse(); window.dispatchEvent(new HashChangeEvent('hashchange')); });
  box.querySelector('[data-rate]').addEventListener('change', e => store.set('rate', +e.target.value));
  box.querySelector('[data-import]').addEventListener('change', e => {
    const f = e.target.files[0]; if(!f) return;
    f.text().then(t => { store.importAll(JSON.parse(t)); toast('Daten geladen'); closeOverlay(); window.dispatchEvent(new HashChangeEvent('hashchange')); })
      .catch(() => toast('Die Datei konnte nicht gelesen werden.'));
  });
}

// ------------------------------------------------------------------ Auf anderes Gerät übertragen
async function openTransfer(){
  const { makeLink } = await import('./transfer.js');
  const { link, qrFull, qr } = await makeLink();
  const box = openOverlay(`<div class="dialog transfer" role="dialog" aria-label="Übertragen">
    <div class="dialog-head"><h3>Auf anderes Gerät übertragen</h3><button class="icon-btn" data-close>${icon('x')}</button></div>
    <div class="dialog-body pad">
      ${qr ? `<div class="qr-box">${qr}</div><p class="instruction" style="text-align:center;margin:8px 0 14px">Mit der Handykamera scannen</p>` : ''}
      <div class="transfer-link"><input class="field" readonly value="${esc(link)}"><button class="btn small" data-copy>Link kopieren</button>${navigator.share ? '<button class="btn ghost small" data-share>Teilen</button>' : ''}</div>
      <p class="instruction" style="margin:12px 0 0;font-size:13px">Fortschritt, Wortliste, Karteikarten und Fehlerliste werden auf dem anderen Gerät zusammengeführt, nichts wird überschrieben.${qr && !qrFull ? ' Der QR-Code enthält alles außer der Fehlerliste – die kommt nur per Link mit.' : ''}${!qr ? ' Für einen QR-Code ist der Stand zu groß – schick dir den Link.' : ''}</p>
    </div></div>`);
  box.addEventListener('click', async e => {
    if(e.target.closest('[data-close]')) closeOverlay();
    if(e.target.closest('[data-copy]')){ try { await navigator.clipboard.writeText(link); toast('Link kopiert'); } catch { box.querySelector('input').select(); } }
    if(e.target.closest('[data-share]')) navigator.share({ title: 'Englisch – Lernstand', url: link }).catch(() => {});
  });
}

// ------------------------------------------------------------------ Übersetzung per Rechtsklick
// Wort an einer Bildschirmposition finden – funktioniert in jedem Text der Seite (Übungen, Knöpfe, Tabellen …)
const WORD = /[A-Za-z’'\-]/;
const GERMAN = /[äöüßÄÖÜ]|\b(der|das|und|ist|nicht|mit|ein|eine|zu|den|dem|für|im|auf|oder|wenn|sich|auch|noch|wird|werden|sind|bei|nach|vom|zum|zur|Satz|Wörter|Lösung|Runde|Neu)\b/;
function wordAt(x, y){
  let node, off;
  if(document.caretPositionFromPoint){ const p = document.caretPositionFromPoint(x, y); if(!p) return null; node = p.offsetNode; off = p.offset; }
  else if(document.caretRangeFromPoint){ const r = document.caretRangeFromPoint(x, y); if(!r) return null; node = r.startContainer; off = r.startOffset; }
  if(!node || node.nodeType !== 3) return null;
  const el = node.parentElement;
  if(!el || el.closest('input, textarea, select, #popover, .dialog-head')) return null;
  const t = node.textContent;
  let i = off, j = off;
  while(i > 0 && WORD.test(t[i - 1])) i--;
  while(j < t.length && WORD.test(t[j])) j++;
  let word = t.slice(i, j).replace(/^['’\-]+|['’\-]+$/g, '');
  if(word.length < 2 || !/[a-z]/i.test(word)) return null;
  // Ist die Stelle wirklich getroffen? (sonst liefert der Browser das nächstgelegene Wort)
  const range = document.createRange(); range.setStart(node, i); range.setEnd(node, j);
  const rect = range.getBoundingClientRect();
  if(x < rect.left - 4 || x > rect.right + 4 || y < rect.top - 4 || y > rect.bottom + 4) return null;
  return { word: word.replace(/’/g, "'"), rect, german: GERMAN.test(t) };
}

function placePopover(pop, rect){
  pop.hidden = false;
  const x = Math.min(window.scrollX + rect.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 12);
  pop.style.left = Math.max(8, x) + 'px';
  pop.style.top = (window.scrollY + rect.bottom + 6) + 'px';
}

// Übersetzung zeigen und das Wort gleich in die Wortliste übernehmen
function showPopover(hit){
  const { word, rect } = hit;
  const pop = $('#popover');
  const t = translate(word);
  const source = document.querySelector('.page-head h1')?.textContent || document.title.replace(/ · Englisch$/, '');
  if(t){
    const added = store.addWord(t.lemma, t.de, source);
    pop.innerHTML = `<div class="en">${esc(t.lemma)}</div><div class="de">${esc(t.de)}</div>
      <div class="row"><span class="pop-note">${icon('check')} ${added ? 'in der Wortliste' : 'steht schon in der Wortliste'}</span>
      ${added ? `<button class="btn ghost small" data-undo>Rückgängig</button>` : ''}<button class="btn ghost small" data-say title="Vorlesen">${icon('speaker')}</button></div>`;
    pop.onclick = e => {
      if(e.target.closest('[data-say]')) tts.speak(t.lemma);
      if(e.target.closest('[data-undo]')){ store.removeWord(t.lemma); pop.hidden = true; toast(`„${t.lemma}“ entfernt`); }
    };
  } else {
    pop.innerHTML = `<div class="en">${esc(word.toLowerCase())}</div><div style="font-size:13px;color:#c9ccd3">Noch keine Übersetzung – selbst eintragen:</div>
      <input data-de placeholder="Deutsche Bedeutung"><div class="row"><button class="btn small" data-save>${icon('plus')} Speichern</button><button class="btn ghost small" data-say>${icon('speaker')}</button></div>`;
    pop.onclick = e => {
      if(e.target.closest('[data-say]')) tts.speak(word);
      if(e.target.closest('[data-save]')){
        const de = pop.querySelector('[data-de]').value.trim();
        if(!de) return;
        const en = word.toLowerCase();
        store.addDict(en, de); store.addWord(en, de, source); toast(`„${en}“ in der Wortliste`); pop.hidden = true;
      }
    };
  }
  placePopover(pop, rect);
  const inp = pop.querySelector('[data-de]');
  if(inp){ inp.focus({ preventScroll: true }); inp.addEventListener('keydown', e => { if(e.key === 'Enter') pop.querySelector('[data-save]').click(); }); }
}
// Rechtsklick / langes Drücken: nur englische Wörter; deutsche Texte behalten das normale Menü
function lookupAt(x, y){
  const hit = wordAt(x, y);
  if(!hit) return false;
  // In deutschem Text (Erklärungen, Bedienung) nur die englischen Beispiele – die stehen kursiv oder markiert
  if(hit.german){
    const el = document.elementFromPoint(x, y);
    if(!el || !el.closest('em, mark, i, .w, code, .opt, .tok, .chip, .sig span')) return false;
  }
  showPopover(hit);
  return true;
}

// ------------------------------------------------------------------ Menü oben rechts (alle Werkzeuge)
export function showKlasse(){
  const k = store.settings().klasse, b = $('.menu-kl');
  if(b){ b.textContent = k ? `Kl. ${k}` : ''; b.hidden = !k; }
}
const MENU = [
  { act: 'search', icon: 'search', title: 'Suchen', key: 'F' },
  { href: '#/trainer', icon: 'spark', title: 'Trainer', sub: 'immer neue Aufgaben' },
  { href: '#/wortliste', icon: 'list', title: 'Wortliste', count: () => store.words().length },
  { href: '#/karteikarten', icon: 'cards', title: 'Karteikarten' },
  { href: '#/statistik', icon: 'chart', title: 'Fortschritt' },
  { act: 'settings', icon: 'gear', title: 'Einstellungen' }
];
function closeMenu(){ $('.top-menu')?.remove(); $('.tool-menu')?.setAttribute('aria-expanded', 'false'); }
function openMenu(){
  if($('.top-menu')){ closeMenu(); return; }
  const k = store.settings().klasse, btn = $('.tool-menu'), r = btn.getBoundingClientRect();
  const m = document.createElement('div');
  m.className = 'top-menu';
  m.innerHTML = `<div class="tm-items">${MENU.map(it => {
      const inner = `<span class="tm-ic">${icon(it.icon)}</span><span class="tm-t">${esc(it.title)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.key ? `<kbd>${it.key}</kbd>` : it.count ? `<em>${it.count()}</em>` : ''}`;
      return it.href ? `<a class="tm-item${location.hash.startsWith(it.href) ? ' on' : ''}" href="${it.href}">${inner}</a>` : `<button class="tm-item" data-act="${it.act}">${inner}</button>`;
    }).join('')}</div>
    <div class="tm-kl"><small>Meine Klasse</small><div>${[5, 6, 7, 8, 9, 10, 11, 12].map(n => `<button data-k="${n}" class="${n === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
  m.style.top = (r.bottom + 8) + 'px'; m.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + 'px';
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if(b){ store.set('klasse', store.settings().klasse === +b.dataset.k ? null : +b.dataset.k); showKlasse(); closeMenu(); window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
    const a = e.target.closest('[data-act]');
    if(a){ closeMenu(); a.dataset.act === 'search' ? openSearch() : openSettings(); return; }
    if(e.target.closest('a')) closeMenu();
  });
  document.body.append(m);
  btn.setAttribute('aria-expanded', 'true');
}

// ------------------------------------------------------------------ Start
export function initShell(){
  applyCollapse();
  window.addEventListener('hashchange', closeMenu);
  showKlasse();
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', e => {
    if(e.target.closest('[data-tool="menu"]')){ openMenu(); return; }
    if(!e.target.closest('.top-menu')) closeMenu();
    if(e.target.closest('.side-collapse')){ store.set('sideCollapsed', true); applyCollapse(); }
    if(e.target.closest('#sidebar-open')){ store.set('sideCollapsed', false); applyCollapse(); }
    const a = e.target.closest('.side-sub[data-anchor]');
    if(a){ e.preventDefault(); document.getElementById(a.dataset.anchor)?.dispatchEvent(new CustomEvent('showround')); (document.getElementById(a.dataset.anchor)?.closest('.ex-group') || document.getElementById(a.dataset.anchor))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $$('.side-sub').forEach(x => x.classList.toggle('active', x === a)); }
    if(!e.target.closest('#popover')) $('#popover').hidden = true;
  });
  $('#overlay').addEventListener('mousedown', e => { if(e.target.id === 'overlay') closeOverlay(); });
  document.addEventListener('contextmenu', e => {
    if(Date.now() - lastPress < 800){ e.preventDefault(); return; }
    if(lookupAt(e.clientX, e.clientY)) e.preventDefault();
  });
  // langes Drücken auf Touch-Geräten (iOS kennt kein contextmenu-Ereignis)
  let timer = null, start = null;
  document.addEventListener('touchstart', e => {
    if(e.touches.length !== 1) return;
    const t = e.touches[0]; start = { x: t.clientX, y: t.clientY };
    clearTimeout(timer);
    timer = setTimeout(() => { if(lookupAt(start.x, start.y)){ lastPress = Date.now(); window.getSelection()?.removeAllRanges(); } }, 550);
  }, { passive: true });
  document.addEventListener('touchmove', e => { const t = e.touches[0]; if(start && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 10) clearTimeout(timer); }, { passive: true });
  document.addEventListener('touchend', e => { clearTimeout(timer); if(Date.now() - lastPress < 800) e.preventDefault(); });
}
let lastPress = 0;
