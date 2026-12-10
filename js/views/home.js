// Startseite
import { el, esc, icon } from '../util.js';
import { manifest, entries } from '../data.js';
import { store } from '../store.js';
import { streak, dayDone, today } from './daily.js';
import { renderSidebar } from '../shell.js';

const TEXT = {
  grammatik: 'Alle Zeiten, if-Sätze, Passiv & Co. – mit Erklärung und vier Stufen',
  wortschatz: 'Themenwortschatz, False Friends und unregelmäßige Verben',
  lesen: 'Texte von Klasse 5 bis 12 mit Fragen und Cloze-Tests',
  hoeren: 'Hörtexte, Dialoge, Diktate und Aussprache',
  schreiben: 'Schreibwerkstatt mit allen Textsorten bis zum Abitur, Mediation, Übersetzen',
  training: 'Satzbau, Fehlersuche, Blitzrunden und Prüfungen'
};

// Bilder für die Bereichs-Kacheln (SVG, nutzt die Schriften der Seite)
const ART = {
  grammatik: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#1b2b4f"/>
    <g font-family="Bricolage Grotesque" font-weight="800" font-size="22">
    <rect x="26" y="34" width="66" height="40" rx="10" fill="#2a3d68"/><text x="59" y="61" text-anchor="middle" fill="#fff">She</text>
    <rect x="102" y="34" width="66" height="40" rx="10" fill="#ffc845"/><text x="135" y="61" text-anchor="middle" fill="#0f1b33">has</text>
    <rect x="178" y="34" width="78" height="40" rx="10" fill="#ffc845"/><text x="217" y="61" text-anchor="middle" fill="#0f1b33">been</text>
    <rect x="266" y="34" width="110" height="40" rx="10" fill="#2a3d68"/><text x="321" y="61" text-anchor="middle" fill="#fff">waiting</text></g>
    <path d="M102 90h154" stroke="#e8493a" stroke-width="4" stroke-linecap="round"/></svg>`,
  wortschatz: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#e8493a"/>
    <g transform="rotate(-6 120 60)"><rect x="40" y="22" width="150" height="80" rx="12" fill="#fff"/><text x="115" y="70" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="26" fill="#0f1b33">apple</text></g>
    <g transform="rotate(5 280 60)"><rect x="205" y="20" width="150" height="80" rx="12" fill="#0f1b33"/><text x="280" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="26" fill="#ffc845">Apfel</text></g></svg>`,
  lesen: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#ffc845"/>
    <path d="M110 28c30-10 60-10 90 4v70c-30-14-60-14-90-4z" fill="#fff"/><path d="M290 28c-30-10-60-10-90 4v70c30-14 60-14 90-4z" fill="#fff"/>
    <g stroke="#1b2b4f" stroke-width="4" stroke-linecap="round" opacity=".55"><path d="M124 46h62M124 60h62M124 74h44M214 46h62M214 60h62M214 74h50"/></g>
    <path d="M200 32v70" stroke="#e8493a" stroke-width="3"/></svg>`,
  hoeren: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#17905f"/>
    <g fill="#fff">${[18,34,56,40,72,90,64,46,80,58,36,26,48,30,20].map((h, i) => `<rect x="${78 + i * 17}" y="${60 - h / 2}" width="9" height="${h}" rx="4.5" opacity="${i % 3 ? .9 : .55}"/>`).join('')}</g></svg>`,
  schreiben: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#2a3d68"/>
    <path d="M60 78c30-40 50 20 80-12s40-30 64 6 52-8 76-14 40 6 60 0" fill="none" stroke="#ffc845" stroke-width="6" stroke-linecap="round"/>
    <g transform="translate(332 40) rotate(40)"><rect x="0" y="0" width="14" height="62" rx="3" fill="#fff"/><path d="M0 62l7 14 7-14z" fill="#e8493a"/></g></svg>`,
  training: `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#0f1b33"/>
    <circle cx="200" cy="64" r="38" fill="none" stroke="#fff" stroke-width="6"/><path d="M200 64V40M200 64l16 12" stroke="#ffc845" stroke-width="6" stroke-linecap="round"/>
    <rect x="190" y="14" width="20" height="10" rx="3" fill="#fff"/>
    <path d="M70 66l12 12 22-26" fill="none" stroke="#17905f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M296 66l12 12 22-26" fill="none" stroke="#e8493a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

const HERO = `<svg class="hero-art" viewBox="0 0 700 420" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
  <g font-family="Bricolage Grotesque" font-weight="800">
    <path d="M300 60h300a28 28 0 0 1 28 28v90a28 28 0 0 1-28 28H420l-44 36v-36h-76a28 28 0 0 1-28-28V88a28 28 0 0 1 28-28z" fill="#e8493a"/>
    <text x="450" y="152" text-anchor="middle" font-size="64" fill="#fff">Hello!</text>
    <path d="M140 230h260a24 24 0 0 1 24 24v72a24 24 0 0 1-24 24h-180l-40 32v-32h-40a24 24 0 0 1-24-24v-72a24 24 0 0 1 24-24z" fill="#ffc845"/>
    <text x="270" y="305" text-anchor="middle" font-size="44" fill="#0f1b33">How are you?</text>
    <path d="M470 262h150a22 22 0 0 1 22 22v52a22 22 0 0 1-22 22h-20v28l-34-28h-96a22 22 0 0 1-22-22v-52a22 22 0 0 1 22-22z" fill="#2a3d68"/>
    <text x="545" y="324" text-anchor="middle" font-size="36" fill="#fff">I'm fine!</text>
  </g></svg>`;

export function homeView(main){
  renderSidebar(null);
  const last = store.last();
  const pct = tab => {
    return Math.round(store.share(entries.filter(e => e.tab === tab)) * 100);
  };
  const count = tab => entries.filter(e => e.tab === tab).length;
  main.innerHTML = '';
  main.append(el(`<div class="home">
    <section class="hero">${HERO}<div class="hero-inner">
      <h1>Englisch üben – <span>Klasse 5 bis 12.</span></h1>
      <p>Grammatik verstehen, Wörter sammeln, Texte lesen und hören. Jedes Thema mit Erklärung und Übungen von „Einfach“ bis „Profi“.</p>
      <div class="hero-actions">
        <a class="continue daily" href="#/training/wiederholen/tagesmix">${icon(dayDone(today()) ? 'check' : 'play')}<span><small>${streak() ? `${streak()} Tag${streak() > 1 ? 'e' : ''} in Folge` : 'Jeden Tag neue Aufgaben'}</small>Tagesmix</span></a>
        <a class="continue" href="#/lernpfad">${icon('list')}<span><small>Alles für deine Klasse</small>Lernpfad${store.settings().klasse ? ` Klasse ${store.settings().klasse}` : ''}</span></a>
        ${last ? `<a class="continue" href="${esc(last.href)}">${icon('play')}<span><small>Weitermachen</small>${esc(last.title)}</span></a>` : ''}
      </div>
      <div class="klasse-pick"><span>Meine Klasse</span>${[5, 6, 7, 8, 9, 10, 11, 12].map(k => `<button data-k="${k}" class="${store.settings().klasse === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    </div></section>
    <div class="home-main">
      <div class="areas">${manifest.tabs.map(t => `
        <a class="area" href="#/${t.id}"><span class="area-art">${ART[t.id] || ''}</span>
          <span class="area-body"><h2>${esc(t.title)}</h2><p>${esc(TEXT[t.id] || '')}</p>
          <span class="bar" title="${pct(t.id)} % erledigt"><i style="width:${pct(t.id)}%"></i></span></span></a>`).join('')}</div>
      <div class="home-strip">
        <a class="mini" href="#/training/pruefung">${icon('check')}<span><b>Prüfung</b><small>Klassenarbeit & Prüfungen</small></span></a>
        <a class="mini" href="#/wortliste">${icon('list')}<span><b>Wortliste</b><small>${store.words().length} Wörter</small></span></a>
        <a class="mini" href="#/karteikarten">${icon('cards')}<span><b>Karteikarten</b><small>Leitner-System</small></span></a>
        <a class="mini" href="#/training/wiederholen/meine-fehler">${icon('reset')}<span><b>Meine Fehler</b><small>${store.mistakes().length} offen</small></span></a>
        <a class="mini" href="#/statistik">${icon('chart')}<span><b>Fortschritt</b><small>${entries.length} Einträge</small></span></a>
      </div>
    </div></div>`));
  main.querySelector('.klasse-pick').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if(!b) return;
    store.set('klasse', store.settings().klasse === +b.dataset.k ? null : +b.dataset.k); homeView(main);
  });
  // Kachelbilder sollen die Fläche ausfüllen
  main.querySelectorAll('.area-art svg').forEach(s => { s.style.width = '100%'; s.style.height = '120px'; s.style.display = 'block'; });
}
