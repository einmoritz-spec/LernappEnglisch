// Übersicht eines Bereichs (z. B. Zeiten): Trainer als Banner, darunter die Einträge als Zeitleiste nach Klassen,
// mit Filter nach Klasse und Stand. Erst ein Klick auf einen Eintrag führt in die Ansicht mit Seitenleiste.
import { el, esc, icon } from '../util.js';
import { entries, href } from '../data.js';
import { store } from '../store.js';
import { renderSidebar } from '../shell.js';

const isTrainer = e => /trainer$|^generator$/.test(e.format || '');
const KIND = { topic: 'Thema', exercise: 'Übung', vocab: 'Wortschatz', text: 'Text', open: 'Schreiben',
  verblist: 'Liste', fflist: 'Liste', guide: 'Nachschlagen', exam: 'Prüfung', mistakes: 'Fehler', daily: 'Tagesmix' };
const kind = e => isTrainer(e) ? 'Trainer' : (KIND[e.type] || 'Übung');
const featured = e => isTrainer(e) || ['verblist', 'fflist', 'daily'].includes(e.type);
const split = t => { const m = String(t).split(/\s[–—]\s/); return [m[0], m.slice(1).join(' – ')]; };
const filters = {};   // Filter je Bereich, bleibt während der Sitzung erhalten

const pctOf = e => e.n ? Math.round(store.share([e]) * 100) : 0;
const isDone = e => store.prefixDone(e.key);

function featCard(e){
  const [t, sub] = split(e.title);
  return `<a class="ar-feat" href="${href(e)}"><span class="ar-feat-ic">${icon(isTrainer(e) ? 'play' : 'list')}</span>
    <span class="ar-feat-tx"><em>${kind(e)}</em><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    <span class="ar-feat-go">Starten</span></a>`;
}

function card(e, mixed, klasse){
  const [t, sub] = split(e.title), done = isDone(e), p = done ? 100 : pctOf(e);
  const n = e.n || 0, filled = done ? n : Math.round(n * p / 100);
  const parts = Object.entries(e.parts || {}).filter(([, k]) => k > 0);
  const share = ([m, k]) => done ? 100 : Math.round(Math.min(1, store.countDone(`${e.key}/${m}/`) / k) * 100);
  const state = done ? `<span class="ar-state done">${icon('check')}</span>`
    : p ? `<span class="ar-state ring" style="--p:${p}"></span>` : '';
  const unit = n === 1 ? 'Übung' : 'Übungen';
  const meta = [mixed && kind(e), n && `${n} ${unit}`].filter(Boolean).join(' · ') || kind(e);
  const seg = parts.length > 1 ? `<span class="ar-seg">${parts.map(x => `<i style="--f:${share(x)}%"></i>`).join('')}</span>`
    : n > 1 && n <= 10 ? `<span class="ar-seg">${Array.from({ length: n }, (_, k) => `<i style="--f:${k < filled ? 100 : 0}%"></i>`).join('')}</span>`
    : n ? `<span class="ar-seg"><i style="--f:${p}%"></i></span>` : '';
  return `<a class="ar-card${done ? ' done' : p ? ' go' : ''}${klasse && e.grade > klasse ? ' later' : ''}" href="${href(e)}">
    <span class="ar-top"><b>${esc(t)}</b>${state}</span>${sub ? `<small>${esc(sub)}</small>` : ''}
    ${seg}
    <span class="ar-meta">${esc(meta)}</span></a>`;
}

export function areaView(tab, area, main){
  renderSidebar(null);
  const list = entries.filter(e => e.tab === tab.id && e.area === area.id);
  const klasse = store.settings().klasse;
  const top = list.filter(featured), rest = list.filter(e => !featured(e));
  const grades = [...new Set(rest.map(e => e.grade || 0))].sort((a, b) => (a || 99) - (b || 99));
  const grouped = rest.length > 5 && grades.length > 1;
  const mixed = new Set(rest.map(kind)).size > 1;
  const key = `${tab.id}/${area.id}`;
  const f = filters[key] || (filters[key] = { grade: null, status: null });
  const tracked = rest.filter(e => e.n);
  const doneN = tracked.filter(isDone).length;

  main.innerHTML = '';
  const root = el(`<div class="ar">
    <header class="ar-head"><div><h1>${esc(area.title)}</h1>
      <p>${rest.length} ${rest.length === 1 ? 'Eintrag' : 'Einträge'}${doneN ? ` · ${doneN} erledigt` : ''}</p></div>
      <nav class="ar-filter"></nav></header>
    ${top.length ? `<div class="ar-feats">${top.map(featCard).join('')}</div>` : ''}
    <div class="ar-list"></div></div>`);
  main.append(root);
  const nav = root.querySelector('.ar-filter'), box = root.querySelector('.ar-list');

  function drawFilter(){
    const chip = (attr, val, label, on, tip) => `<button type="button" data-${attr}="${val}" class="${on ? 'on' : ''}"${tip ? ` data-tip="${tip}"` : ''}>${label}</button>`;
    const gr = grouped ? grades.filter(Boolean).map(g => chip('g', g, g, f.grade === g, g === klasse ? 'deine Klasse' : '')).join('') : '';
    const st = tracked.length ? chip('s', 'open', 'Offen', f.status === 'open') + chip('s', 'done', 'Erledigt', f.status === 'done') : '';
    nav.innerHTML = (gr || st) ? chip('all', 1, 'Alle', !f.grade && !f.status) + gr + (gr && st ? '<span class="sep"></span>' : '') + st : '';
  }
  function draw(){
    const keep = e => (!f.grade || e.grade === f.grade) && (!f.status || (f.status === 'done') === isDone(e));
    const shown = rest.filter(keep);
    if(!shown.length){ box.innerHTML = '<p class="ar-empty">Hier ist nichts – anderer Filter?</p>'; return; }
    if(!grouped){ box.innerHTML = `<div class="ar-grid flat">${shown.map(e => card(e, mixed, klasse)).join('')}</div>`; return; }
    box.innerHTML = grades.map(g => {
      const items = shown.filter(e => (e.grade || 0) === g);
      if(!items.length) return '';
      return `<section class="ar-row${klasse === g ? ' mine' : ''}"><div class="ar-kl">${g ? `<b>${g}</b><span>${klasse === g ? 'deine Klasse' : 'Klasse'}</span>` : '<b class="any">✦</b><span>alle Klassen</span>'}</div>
        <div class="ar-grid">${items.map(e => card(e, mixed, klasse)).join('')}</div></section>`;
    }).join('');
  }
  nav.addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.all){ f.grade = null; f.status = null; }
    if(b.dataset.g){ const g = +b.dataset.g; f.grade = f.grade === g ? null : g; }
    if(b.dataset.s){ f.status = f.status === b.dataset.s ? null : b.dataset.s; }
    drawFilter(); draw();
  });
  drawFilter(); draw();
}
