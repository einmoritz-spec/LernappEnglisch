// Übersicht aller Trainer (endlos neue Aufgaben) – Karten führen zum jeweiligen Trainer
import { el, esc } from '../util.js';
import { entries, href } from '../data.js';
import { store } from '../store.js';
import { renderSidebar } from '../shell.js';
import { pageHead } from './common.js';

const LIST = [
  { group: 'Grammatik', find: e => e.id === 'zeiten-generator', key: 'gen_tenses', color: '#1b2b4f', word: 'has been', text: 'Alle Zeitformen in immer neuen Sätzen – Aussagen, Fragen, Verneinungen, zwei Zeiten in einem Satz.', tags: ['11 Zeitformen', '3 Satzarten', '3 Stufen'] },
  { group: 'Grammatik', find: e => e.id === 'if-generator', key: 'gen_if', color: '#2a3d68', word: 'if …', text: 'if-Sätze Typ I, II und III – Lücke im if-Satz, im Hauptsatz oder in beiden.', tags: ['3 Typen', '3 Stufen'] },
  { group: 'Grammatik', find: e => e.format === 'adjtrainer', key: 'adj_trainer', color: '#e8493a', word: 'bigger', text: 'Steigerung der Adjektive: Formen, than, Superlativ, as … as, je … desto und typische Fehler.', tags: ['6 Steigerungsarten', '6 Aufgabenarten'] },
  { group: 'Wortschatz', find: e => e.format === 'irrtrainer', key: 'irr_trainer', color: '#17905f', word: 'went', text: 'Unregelmäßige Verben: Formen, Deutsch → Englisch und Sätze im Simple Past, Present Perfect, Past Perfect.', tags: ['146 Verben', '6 Aufgabenarten', 'Verbmuster'] },
  { group: 'Wortschatz', find: e => e.format === 'fftrainer', key: 'ff_trainer', color: '#c07a00', word: 'gift ≠ Gift', text: 'False Friends und Scheinanglizismen: Bedeutung wählen, Lückensätze, übersetzen, stimmt das?', tags: ['106 False Friends', '20 Scheinanglizismen'] },
  { group: 'Wortschatz', href: '#/vokabeltest', key: null, color: '#0f1b33', word: 'Apfel?', title: 'Vokabeltest', area: 'Meine Wortliste', text: 'Die Wörter aus deiner Wortliste abfragen – Deutsch → Englisch oder umgekehrt, schwierige Wörter kommen wieder.', tags: () => [`${store.words().length} Wörter`] },
  { group: 'Täglich', find: e => e.type === 'daily', key: null, color: '#ffc845', ink: '#0f1b33', word: 'heute', text: 'Jeden Tag eine feste Mischung aus Grammatik, Vokabeln und deinen offenen Fehlern.', tags: ['passend zu deiner Klasse'] }
];

export function trainerView(main){
  renderSidebar(null);
  main.innerHTML = pageHead({ title: 'Trainer', meta: 'Immer neue Aufgaben – mit eigener Auswahl' });
  const groups = [...new Set(LIST.map(x => x.group))];
  const card = x => {
    const e = x.find ? entries.find(x.find) : null;
    if(x.find && !e) return '';
    const s = x.key ? store.settings()[x.key] : null;
    const tags = typeof x.tags === 'function' ? x.tags() : x.tags;
    return `<a class="tr-card" href="${x.href || href(e)}">
      <span class="tr-art" style="background:${x.color};color:${x.ink || '#fff'}"><b>${esc(x.word)}</b></span>
      <span class="tr-body"><small>${esc(x.area || e.areaTitle || '')}</small><h3>${esc(x.title || e.title.split(' – ')[0])}</h3><p>${esc(x.text)}</p>
        <span class="tr-tags">${tags.map(t => `<i>${esc(t)}</i>`).join('')}</span>
        ${s && s.all ? `<span class="tr-last">Zuletzt: <b>${s.ok}</b> von ${s.all} richtig</span>` : ''}</span></a>`;
  };
  main.append(el(`<div class="tr">${groups.map(g => `<section class="tr-sec"><h2>${g}</h2><div class="tr-grid">${LIST.filter(x => x.group === g).map(card).join('')}</div></section>`).join('')}</div>`));
}
