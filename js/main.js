// Start der App und Navigation über die Adresse (#/bereich/unterbereich/eintrag/…)
import { trainerView } from './views/trainer.js';
import { areaView } from './views/area.js';
import { ffListView } from './views/ff.js';
import { $ } from './util.js';
import { init, manifest, entries, tabById, areaById, href } from './data.js';
import { store } from './store.js';
import { initShell, setNav, renderSidebar, closeOverlay } from './shell.js';
import { initDictionary } from './dictionary.js';
import { homeView } from './views/home.js';
import { topicView } from './views/topic.js';
import { exerciseView, vocabView, textView, openView, verbListView, guideView } from './views/pages.js';
import { examView } from './views/exam.js';
import { dailyView } from './views/daily.js';
import { wordListView, flashcardsView, statsView, mistakesView, vocabTestView, learnPathView } from './views/tools.js';
import { errorBox, pageHead } from './views/common.js';
import { el, esc, toast } from './util.js';

// Übertragungs-Link öffnen: Zusammenfassung zeigen, dann zusammenführen
async function transferView(main, code){
  const { readLink, summary, merge } = await import('./transfer.js');
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Lernstand übernehmen' });
  let o;
  try { o = await readLink(code); } catch { main.append(el('<section class="card"><p class="empty">Dieser Link ist leider beschädigt oder unvollständig.</p></section>')); return; }
  const s = summary(o);
  const card = el(`<section class="card"><p style="margin:0 0 6px;font-size:18px"><b>${s.exercises}</b> erledigte Übungen · <b>${s.words}</b> Wörter in der Wortliste${s.mistakes != null ? ` · <b>${s.mistakes}</b> Fehler zum Wiederholen` : ''}</p>
    <p class="instruction" style="margin:0 0 16px">Wird mit dem Stand auf diesem Gerät zusammengeführt – hier geht nichts verloren.</p>
    <span style="display:inline-flex;gap:8px"><button class="btn red" data-merge>Übernehmen</button><a class="btn ghost" href="#/">Abbrechen</a></span></section>`);
  main.append(card);
  card.querySelector('[data-merge]').addEventListener('click', () => { merge(o); store.reload(); toast('Lernstand übernommen'); location.replace('#/'); });
}

const main = $('#main');
let navIdx = -1;   // Position im Verlauf der App (für Esc = zurück)

async function route(){
  closeOverlay();
  $('#popover').hidden = true;
  if(history.state && typeof history.state.idx === 'number') navIdx = history.state.idx;
  else { navIdx++; history.replaceState({ idx: navIdx }, ''); }
  const parts = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
  const [a, b, c, d, e] = parts;
  window.scrollTo(0, 0);
  try {
    if(!a){ setNav({}); return homeView(main); }
    if(a === 'wortliste'){ setNav({ page: a }); return wordListView(main); }
    if(a === 'karteikarten'){ setNav({ page: a }); return flashcardsView(main, b && c ? `${b}/${c}` : null); }
    if(a === 'uebertragen' && b){ setNav({ page: a }); document.title = 'Lernstand übernehmen · Englisch'; return transferView(main, parts.slice(1).join('/')); }
    if(a === 'lernpfad'){ setNav({ page: a }); document.title = 'Lernpfad · Englisch'; return learnPathView(main, b); }
    if(a === 'vokabeltest'){ setNav({ page: 'wortliste' }); return vocabTestView(main); }
    if(a === 'trainer'){ setNav({ page: a }); document.title = 'Trainer · Englisch'; return trainerView(main); }
    if(a === 'statistik'){ setNav({ page: a }); return statsView(main); }

    const tab = tabById(a);
    if(!tab){ location.replace('#/'); return; }
    const area = areaById(a, b);
    if(!area){ location.replace(`#/${a}/${tab.areas[0].id}`); return; }
    if(!c){ setNav({ tab: a, area: b }); document.title = `${area.title} · Englisch`; return areaView(tab, area, main); }
    const entry = entries.find(x => x.tab === a && x.area === b && x.id === c);
    if(!entry){ location.replace(href(entries.find(x => x.tab === a && x.area === b))); return; }

    setNav({ tab: a, area: b, entry: c });
    document.title = `${entry.title} · Englisch`;
    store.setLast({ href: location.hash, title: entry.title });
    main.innerHTML = '';
    if(entry.type === 'topic') await topicView(entry, d, e, main);
    else if(entry.type === 'exercise') await exerciseView(entry, main);
    else if(entry.type === 'vocab') await vocabView(entry, main);
    else if(entry.type === 'text') await textView(entry, main);
    else if(entry.type === 'open') await openView(entry, main);
    else if(entry.type === 'verblist') await verbListView(entry, main);
    else if(entry.type === 'fflist') await ffListView(entry, main);
    else if(entry.type === 'guide') await guideView(entry, main);
    else if(entry.type === 'exam') await examView(entry, main);
    else if(entry.type === 'mistakes') mistakesView(entry, main);
    else if(entry.type === 'daily') await dailyView(entry, main);
    const trainer = /^generator$|trainer$/.test(entry.format || '');
    if(!trainer && !['daily', 'mistakes', 'fflist', 'verblist'].includes(entry.type)) markEntry(entry);
    backToArea(entry);
  } catch(err){
    console.error(err);
    main.innerHTML = errorBox(err.message);
  } finally {
    if(!a) document.title = 'Englisch';
    fromPath();
  }
}

// Zurück zur Übersicht des Bereichs (oben links)
function backToArea(entry){
  if(main.querySelector('.area-back')) return;
  main.prepend(el(`<a class="lp-back area-back" href="#/${entry.tab}/${entry.area}"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg><span>${esc(entry.areaTitle)}</span></a>`));
}

// Ganzen Eintrag selbst als erledigt abhaken (Knopf im Seitenkopf)
function markEntry(entry){
  const h1 = main.querySelector('.page-head h1'); if(!h1) return;
  const btn = el(`<button type="button" class="mark-entry"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`);
  const draw = () => { const done = store.prefixDone(entry.key);
    btn.classList.toggle('on', done);
    const tip = done ? (store.isManual(entry.key) ? 'Erledigt – klicken zum Zurücknehmen' : 'Erledigt – alle Übungen geschafft') : 'Als erledigt abhaken';
    btn.dataset.tip = tip; btn.setAttribute('aria-label', tip); };
  btn.addEventListener('click', () => store.setManual(entry.key, !store.isManual(entry.key)));
  const upd = () => { if(!btn.isConnected) return window.removeEventListener('progress', upd); draw(); };
  window.addEventListener('progress', upd);
  h1.append(btn); draw();
}

// Vom Lernpfad aus geöffnet: Seitenleiste eingeklappt, oben ein Pfeil zurück zum Lernpfad
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#/"]');
  if(!link || !location.hash.startsWith('#/lernpfad')) return;
  const to = link.getAttribute('href');
  if(to.startsWith('#/lernpfad')) return;
  sessionStorage.setItem('lpFrom', JSON.stringify({ back: location.hash, to: to.split('/').slice(0, 4).join('/') }));
}, true);
function fromPath(){
  let lp = null;
  try { lp = JSON.parse(sessionStorage.getItem('lpFrom') || 'null'); } catch {}
  const here = location.hash;
  if(!lp || here.startsWith('#/lernpfad') || !(here === lp.to || here.startsWith(lp.to + '/'))){
    if(lp && !here.startsWith(lp.to)) sessionStorage.removeItem('lpFrom');
    if(document.body.classList.contains('from-lp')) document.body.classList.toggle('side-collapsed', !!store.settings().sideCollapsed);
    document.body.classList.remove('from-lp');
    return;
  }
  document.body.classList.add('from-lp', 'side-collapsed');
  const k = (lp.back.match(/lernpfad\/(\d+)/) || [])[1];
  main.querySelector('.lp-back')?.remove();
  main.querySelector('.area-back')?.remove();
  main.prepend(el(`<a class="lp-back" href="${lp.back}"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg><span>Lernpfad${k ? ` <small>Klasse ${k}</small>` : ''}</span></a>`));
}

// Häkchen in der Seitenleiste aktuell halten
window.addEventListener('progress', () => {
  document.querySelectorAll('.side-item').forEach(a => {
    const key = a.getAttribute('href').replace(/^#\//, '');
    const done = store.prefixDone(key), tick = a.querySelector('.done');
    if(done && !tick){ a.querySelector('.grade')?.remove(); a.insertAdjacentHTML('beforeend', '<svg class="done"><use href="#i-check"/></svg>'); }
    if(!done && tick) tick.remove();
  });
  document.querySelectorAll('.side-sub').forEach(s => {
    const anchor = s.dataset.anchor, h = s.getAttribute('href').replace(/^#\//, '');
    const key = anchor && anchor.startsWith('set-') ? `${h}/${anchor.slice(4)}` : (anchor ? `${h}/${anchor === 'zuordnen' ? 'zuordnen' : anchor}` : h);
    const done = anchor ? store.isDone(key) : store.prefixDone(h);
    const tick = s.querySelector('.done');
    if(done && !tick) s.insertAdjacentHTML('beforeend', '<svg class="done"><use href="#i-check"/></svg>');
    if(!done && tick) tick.remove();
  });
});

(async function start(){
  try {
    await init();
    initShell();
    await initDictionary().catch(() => {});
    window.addEventListener('hashchange', route);
    route();
    // offline nutzbar (nur über https bzw. localhost)
    if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch(err){
    main.innerHTML = errorBox('Die Inhalte konnten nicht geladen werden. Die App muss über einen Webserver geöffnet werden (z. B. GitHub Pages), nicht direkt als Datei. ' + err.message);
  }
})();
