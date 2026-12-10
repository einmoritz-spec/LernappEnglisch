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
  const side = $('#sidebar');
  document.body.classList.toggle('has-side', !!(items && items.length));
  if(!items || !items.length){ side.innerHTML = ''; return; }
  const tick = `<svg class="done"><use href="#i-check"/></svg>`;
  side.innerHTML = items.map((it, i) => `
    <a class="side-item ${it.active ? 'active' : ''}" href="${it.href}">${sideTitle(it.title)}${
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
  if((k === 'ArrowUp' || k === 'ArrowDown') && sideState && sideState.length){
    const cur = sideState.find(s => s.active);
    const next = step(sideState, cur, k === 'ArrowDown' ? 1 : -1);
    if(next && next !== cur){ e.preventDefault(); location.hash = next.href; }
    return;
  }
  if(k === 'h' || k === 'H'){ document.body.classList.toggle('no-head'); return; }
  if(k === 'f' || k === 'F'){ e.preventDefault(); openSearch(); return; }
}

// ------------------------------------------------------------------ Overlay
function openOverlay(html){
  const o = $('#overlay');
  o.innerHTML = html; o.hidden = false;
  return o.firstElementChild;
}
export function closeOverlay(){ const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; }

// ------------------------------------------------------------------ Suche
let index = null;
async function buildIndex(){
  const docs = [];
  const add = (title, where, link, text) => docs.push({ title, where, link, text, hay: (title + ' ' + text).toLowerCase() });
  await Promise.all(entries.map(async e => {
    const where = `${e.tabTitle} · ${e.areaTitle}`;
    if(!e.file){ add(e.title, where, href(e), ''); return; }
    let d; try { d = await load(e.file); } catch { return; }
    const texts = [];
    const walk = v => { if(typeof v === 'string') texts.push(v); else if(Array.isArray(v)) v.forEach(walk); else if(v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if(!/^(file|id|type|mode|correctIndex|cat|grade)$/.test(k)) walk(x); }); };
    walk(d);
    if(e.type === 'topic'){
      try { const html = await load(e.file.replace(/[^/]+$/, d.explanation)); texts.push(html.replace(/<[^>]+>/g, ' ')); } catch {}
    }
    add(e.title, where, href(e), texts.join(' ').replace(/\s+/g, ' '));
  }));
  return docs;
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
      <div class="setting"><label>Stimme</label>
        <select data-voice><option value="">automatisch (britisch)</option>${voices.map(v => `<option ${v.name === s.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
      <div class="setting"><label>Sprechtempo</label>
        <span><input type="range" min="0.6" max="1.2" step="0.05" value="${s.rate || 0.95}" data-rate> <button class="btn ghost small" data-test>${icon('speaker')} Test</button></span></div>
      <div class="setting"><label>Daten sichern<small>Fortschritt, Wortliste und Karteikarten als Datei</small></label>
        <span><button class="btn ghost small" data-export>${icon('down')} Sichern</button>
        <label class="btn ghost small" style="cursor:pointer">${icon('up')} Laden<input type="file" accept="application/json" hidden data-import></label></span></div>
      <div class="setting"><label>Fortschritt zurücksetzen<small>Wortliste und Karteikarten bleiben erhalten</small></label>
        <button class="btn ghost small" data-reset>${icon('trash')} Zurücksetzen</button></div>
      <div class="setting"><label>Tastenkürzel</label>
        <small style="text-align:right;color:var(--muted);line-height:1.7">←/→ Unterbereich · ↑/↓ Seitenleiste · Strg+←/→ Bereich<br>F Suche · H Kopfzeile aus/ein · Esc zurück · Rechtsklick auf Wort = Übersetzung</small></div>
    </div></div>`);
  box.addEventListener('click', e => {
    if(e.target.closest('[data-close]')) closeOverlay();
    if(e.target.closest('[data-test]')) tts.speak('Hello! How are you today?');
    if(e.target.closest('[data-export]')){
      const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `englisch-fortschritt-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if(e.target.closest('[data-reset]') && confirm('Wirklich den gesamten Fortschritt löschen?')){ store.resetProgress(); toast('Fortschritt zurückgesetzt'); }
  });
  box.querySelector('[data-voice]').addEventListener('change', e => store.set('voice', e.target.value));
  box.querySelector('[data-rate]').addEventListener('change', e => store.set('rate', +e.target.value));
  box.querySelector('[data-import]').addEventListener('change', e => {
    const f = e.target.files[0]; if(!f) return;
    f.text().then(t => { store.importAll(JSON.parse(t)); toast('Daten geladen'); closeOverlay(); window.dispatchEvent(new HashChangeEvent('hashchange')); })
      .catch(() => toast('Die Datei konnte nicht gelesen werden.'));
  });
}

// ------------------------------------------------------------------ Übersetzung per Rechtsklick
function showPopover(target){
  const word = target.textContent.replace(/[’]/g, "'");
  const pop = $('#popover');
  const t = translate(word);
  const r = target.getBoundingClientRect();
  pop.innerHTML = t
    ? `<div class="en">${esc(t.lemma)}</div><div class="de">${esc(t.de)}</div>
       <div class="row"><button class="btn small" data-add>${icon('plus')} Wortliste</button><button class="btn ghost small" data-say>${icon('speaker')}</button></div>`
    : `<div class="en">${esc(word.toLowerCase())}</div><div style="font-size:13px;color:#c9ccd3">Noch keine Übersetzung – selbst eintragen:</div>
       <input data-de placeholder="Deutsche Bedeutung"><div class="row"><button class="btn small" data-save>${icon('plus')} Speichern</button><button class="btn ghost small" data-say>${icon('speaker')}</button></div>`;
  pop.hidden = false;
  const x = Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 12);
  pop.style.left = x + 'px';
  pop.style.top = (window.scrollY + r.bottom + 6) + 'px';
  pop.onclick = e => {
    const source = document.querySelector('.page-head h1')?.textContent || '';
    if(e.target.closest('[data-say]')) tts.speak(t ? t.lemma : word);
    if(e.target.closest('[data-add]')){ toast(store.addWord(t.lemma, t.de, source) ? `„${t.lemma}“ in der Wortliste` : 'Steht schon in der Wortliste'); pop.hidden = true; }
    if(e.target.closest('[data-save]')){
      const de = pop.querySelector('[data-de]').value.trim();
      if(!de) return;
      const en = word.toLowerCase();
      store.addDict(en, de); store.addWord(en, de, source); toast(`„${en}“ gespeichert`); pop.hidden = true;
    }
  };
  pop.querySelector('[data-de]')?.focus();
  pop.querySelector('[data-de]')?.addEventListener('keydown', e => { if(e.key === 'Enter') pop.querySelector('[data-save]').click(); });
}

// ------------------------------------------------------------------ Start
export function initShell(){
  applyCollapse();
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', e => {
    if(e.target.closest('[data-tool="search"]')) openSearch();
    if(e.target.closest('[data-tool="settings"]')) openSettings();
    if(e.target.closest('.side-collapse')){ store.set('sideCollapsed', true); applyCollapse(); }
    if(e.target.closest('#sidebar-open')){ store.set('sideCollapsed', false); applyCollapse(); }
    const a = e.target.closest('.side-sub[data-anchor]');
    if(a){ e.preventDefault(); document.getElementById(a.dataset.anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $$('.side-sub').forEach(x => x.classList.toggle('active', x === a)); }
    if(!e.target.closest('#popover')) $('#popover').hidden = true;
  });
  $('#overlay').addEventListener('mousedown', e => { if(e.target.id === 'overlay') closeOverlay(); });
  document.addEventListener('contextmenu', e => {
    const w = e.target.closest('.w');
    if(!w) return;
    e.preventDefault(); showPopover(w);
  });
}
