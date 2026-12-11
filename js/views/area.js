// Übersicht eines Bereichs (z. B. False Friends): schöne Startseite ohne Seitenleiste,
// erst ein Klick auf einen Eintrag führt in die Ansicht mit Seitenleiste.
import { el, esc, gradeLabel } from '../util.js';
import { entries, href } from '../data.js';
import { store } from '../store.js';
import { renderSidebar } from '../shell.js';

const TRAINER = ['generator', 'fftrainer', 'adjtrainer', 'irrtrainer'];
const kind = e => TRAINER.includes(e.format) ? 'Trainer' : ({ topic: 'Thema', exercise: 'Übung', vocab: 'Wortschatz', text: 'Text', open: 'Schreiben',
  verblist: 'Liste', fflist: 'Liste', guide: 'Anleitung', exam: 'Prüfung', mistakes: 'Fehler', daily: 'Tagesmix' }[e.type] || 'Übung');
const featured = e => TRAINER.includes(e.format) || ['verblist', 'fflist', 'daily'].includes(e.type);
const split = t => { const m = String(t).split(/\s[–—]\s/); return [m[0], m.slice(1).join(' – ')]; };

export function areaView(tab, area, main){
  renderSidebar(null);
  const list = entries.filter(e => e.tab === tab.id && e.area === area.id);
  const klasse = store.settings().klasse;
  const pct = e => e.n ? Math.round(store.share([e]) * 100) : null;
  const all = Math.round(store.share(list) * 100);
  const card = (e, big, noGrade) => {
    const [t, sub] = split(e.title), p = pct(e);
    return `<a class="ov-card${big ? ' big' : ''}${klasse && e.grade > klasse ? ' later' : ''}" href="${href(e)}">
      <span class="ov-kind k-${kind(e) === 'Trainer' || kind(e) === 'Liste' ? 'tr' : e.type}">${kind(e)}</span>
      <b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}
      <span class="ov-foot">${e.grade && !noGrade ? `<em>${esc(gradeLabel(e.grade))}</em>` : ''}${!big && p ? `<span class="ov-bar"><i style="width:${p}%"></i></span>${p === 100 ? '<svg class="ov-done"><use href="#i-check"/></svg>' : ''}` : ''}</span></a>`;
  };
  const top = list.filter(featured), rest = list.filter(e => !featured(e));
  const grades = [...new Set(rest.map(e => e.grade || 0))].sort((a, b) => (a || 99) - (b || 99));
  const grouped = rest.length > 6 && grades.length > 1;
  main.innerHTML = '';
  main.append(el(`<div class="ov">
    <header class="ov-head"><div><h1>${esc(area.title)}</h1><p>${list.length} Einträge${list.some(e => e.n) ? ` · ${all} % erledigt` : ''}</p></div>
      ${all ? `<span class="ov-bar big"><i style="width:${all}%"></i></span>` : ''}</header>
    ${top.length ? `<div class="ov-grid feat">${top.map(e => card(e, true)).join('')}</div>` : ''}
    ${grouped ? grades.map(g => `<section class="ov-sec${klasse === g ? ' mine' : ''}"><h2>${g ? `Klasse ${g}` : 'Übungen'}${klasse === g ? '<span>deine Klasse</span>' : ''}</h2>
      <div class="ov-grid">${rest.filter(e => (e.grade || 0) === g).map(e => card(e, false, true)).join('')}</div></section>`).join('')
      : `<div class="ov-grid">${rest.map(e => card(e)).join('')}</div>`}
  </div>`));
}
