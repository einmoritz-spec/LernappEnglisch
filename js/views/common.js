// Gemeinsame Bausteine der Seiten
import { esc, gradeLabel } from '../util.js';
import { areaById, href, entries } from '../data.js';
import { store } from '../store.js';
import { renderSidebar } from '../shell.js';

export const LEVELS = [['leicht', 'Einfach'], ['mittel', 'Mittel'], ['schwer', 'Schwer'], ['profi', 'Profi']];

export function pageHead({ title, meta, levels }){
  return `<div class="page-head"><div><h1>${esc(title)}</h1>${meta ? `<div class="meta">${meta}</div>` : ''}</div>${levels || ''}</div>`;
}
export function levelSwitch(available, current, linkFor){
  return `<nav class="levels">${LEVELS.filter(([k]) => available.includes(k)).map(([k, label]) =>
    `<a class="level ${k} ${k === current ? 'active' : ''}" href="${linkFor(k)}">${label}</a>`).join('')}</nav>`;
}
export const metaLine = (e, extra) => [gradeLabel(e.grade) && `ab ${gradeLabel(e.grade)}`, e.areaTitle, extra].filter(Boolean).map(esc).join(' · ');

// Seitenleiste eines Unterbereichs
export function sidebarFor(entry, subs){
  const list = entries.filter(e => e.tab === entry.tab && e.area === entry.area);
  // ein einzelner Eintrag ohne Abschnitte braucht keine Seitenleiste
  if(list.length === 1 && !(subs && subs.length > 1)){ renderSidebar(null); return; }
  renderSidebar(list.map(e => ({
    key: e.key, title: e.title, grade: e.grade, href: href(e),
    active: e.key === entry.key, done: store.prefixDone(e.key),
    subs: e.key === entry.key ? subs : null
  })));
}

export function setTotals(entryKey, ids){
  store.setTotal(entryKey, ids.length);
  const groups = {};
  ids.forEach(id => { const g = id.split('/').slice(0, 4).join('/'); groups[g] = (groups[g] || 0) + 1; });
  Object.entries(groups).forEach(([g, n]) => store.setTotal(g, n));
}

export function errorBox(msg){
  return `<div class="card"><h3>Hier ist etwas schiefgelaufen</h3><p class="instruction" style="margin:8px 0 0">${esc(msg)}</p></div>`;
}

// Runden einklappen: nur die erste offene (nicht erledigte) Runde ist aufgedeckt, die anderen per Klick
export function collapseRounds(cards, ids){
  if(cards.length < 2) return;
  let open = ids.findIndex(id => !store.isDone(id)); if(open < 0) open = 0;
  const done = ids.map(id => store.isDone(id));
  cards.forEach((c, i) => {
    c.classList.add('collapsible'); c.classList.toggle('collapsed', i !== open);
    c.querySelector('.ex-head')?.addEventListener('click', e => { if(e.target.closest('a, button')) return; c.classList.toggle('collapsed'); });
  });
  // fertige Runde → nächste aufdecken
  const upd = () => {
    if(!cards[0].isConnected) return window.removeEventListener('progress', upd);
    ids.forEach((id, i) => { const d = store.isDone(id); if(d && !done[i]){ const n = cards[i + 1]; if(n && n.classList.contains('collapsed')) n.classList.remove('collapsed'); } done[i] = d; });
  };
  window.addEventListener('progress', upd);
}
