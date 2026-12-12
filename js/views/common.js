// Gemeinsame Bausteine der Seiten
import { el, esc, icon, gradeLabel } from '../util.js';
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
// Seitenleiste nur für die aktuelle Aufgabe: Titel + ihre Abschnitte. Ohne Abschnitte keine Seitenleiste.
// (Alle Einträge eines Bereichs zeigt die Übersichtsseite des Bereichs.)
export function sidebarFor(entry, subs){
  // nur Abschnitte auf derselben Seite (Anker) → keine Seitenleiste, man scrollt einfach
  if(!(subs && subs.length > 1) || subs.every(x => x.anchor)){ renderSidebar(null); return; }
  renderSidebar([{ key: entry.key, title: entry.title, href: href(entry), active: true, done: store.prefixDone(entry.key), subs }]);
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

// Runden als Reiter: alle Runden einer Seite stecken in einer Karte, oben die Reiter mit Stand-Punkt,
// rechts der Rundenfortschritt und Bestwert/Abhaken der aktiven Runde. Angezeigt wird die erste offene Runde.
export function collapseRounds(cards, ids, names){
  if(cards.length < 2) return;
  names = names || cards.map((c, i) => c.querySelector('.ex-head h3')?.textContent || `Runde ${i + 1}`);
  const group = el(`<section class="card ex-group"><div class="rt-bar"><nav class="rt-tabs">${names.map((n, i) =>
      `<button type="button" class="rt" data-r="${i}"><span class="rt-dot"></span>${esc(n)}</button>`).join('')}</nav>
    <div class="rt-side"><span class="rt-count"></span><span class="rt-prog"><i></i></span><span class="rt-slot"></span></div></div></section>`);
  cards[0].before(group);
  const tabs = [...group.querySelectorAll('.rt')], slot = group.querySelector('.rt-slot');
  const heads = cards.map(c => c.querySelector('.ex-head'));
  cards.forEach(c => { c.classList.add('in-group'); group.append(c); });
  let cur = -1;
  const show = i => {
    if(i === cur) return;
    if(cur >= 0 && heads[cur]) cards[cur].prepend(heads[cur]);
    cur = i;
    cards.forEach((c, k) => c.hidden = k !== i);
    tabs.forEach((t, k) => t.classList.toggle('on', k === i));
    if(heads[i]) slot.append(heads[i]);
    cards[i].querySelector('.rt-next')?.remove();
  };
  const upd = () => {
    if(!group.isConnected) return window.removeEventListener('progress', upd);
    let n = 0;
    tabs.forEach((t, k) => { const d = store.isDone(ids[k]), r = store.result(ids[k]);
      if(d) n++; t.classList.toggle('done', d); t.classList.toggle('half', !d && !!(r && r.total)); });
    group.querySelector('.rt-count').textContent = `${n} / ${ids.length}`;
    group.querySelector('.rt-prog i').style.width = `${n / ids.length * 100}%`;
    // Runde geschafft → Knopf zur nächsten offenen Runde
    const c = cards[cur], nx = ids.findIndex((id, k) => k > cur && !store.isDone(id));
    if(c && store.isDone(ids[cur]) && nx > 0 && !c.querySelector('.rt-next')){
      const foot = c.querySelector('.ex-foot') || c.appendChild(el('<div class="ex-foot"></div>'));
      const b = el(`<button type="button" class="btn rt-next">Weiter: ${esc(names[nx])} ${icon('chev')}</button>`);
      b.addEventListener('click', () => { show(nx); group.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      foot.append(b);
    }
  };
  group.querySelector('.rt-tabs').addEventListener('click', e => { const t = e.target.closest('.rt'); if(t) show(+t.dataset.r); });
  // Sprung von außen (Seitenleiste, Links mit Anker)
  cards.forEach((c, k) => c.addEventListener('showround', () => show(k)));
  const first = ids.findIndex(id => !store.isDone(id));
  show(first < 0 ? 0 : first);
  window.addEventListener('progress', upd); upd();
}
