// Grammatikthema: Erklärung, Lückentexte, Übungssätze (4 Stufen), Multiple Choice
import { $, el, esc } from '../util.js';
import { load, href } from '../data.js';
import { store } from '../store.js';
import { renderSet } from '../ex/index.js';
import { pageHead, levelSwitch, metaLine, sidebarFor, setTotals, LEVELS } from './common.js';

const MODES = [['erklaerung', 'Erklärung'], ['lueckentexte', 'Lückentexte'], ['uebungen', 'Übungen'], ['multiple-choice', 'Multiple Choice'], ['mehr', 'Mehr Übungen']];

export async function topicView(entry, mode, level, main){
  const data = await load(entry.file);
  const has = {
    erklaerung: true,
    lueckentexte: !!data.gapTexts && Object.keys(data.gapTexts).length > 0,
    uebungen: !!data.exercises,
    'multiple-choice': !!(data.multipleChoice && data.multipleChoice.length),
    mehr: !!(data.more && data.more.length)
  };
  if(!mode || !has[mode]) mode = 'erklaerung';

  // alle Fortschritts-IDs dieses Themas (für Häkchen in der Seitenleiste)
  const ids = [];
  Object.entries(data.exercises || {}).forEach(([lv, sets]) => sets.forEach((_, i) => ids.push(`${entry.key}/uebungen/${lv}/${i}`)));
  Object.entries(data.gapTexts || {}).forEach(([lv, sets]) => sets.forEach((_, i) => ids.push(`${entry.key}/lueckentexte/${lv}/${i}`)));
  (data.multipleChoice || []).forEach((_, i) => ids.push(`${entry.key}/multiple-choice/${i}`));
  (data.more || []).forEach((_, i) => ids.push(`${entry.key}/mehr/${i}`));
  setTotals(entry.key, ids);

  const subs = MODES.filter(([m]) => has[m]).map(([m, t]) => ({
    title: t, href: href(entry, m), active: m === mode, done: m !== 'erklaerung' && store.prefixDone(`${entry.key}/${m}`)
  }));
  sidebarFor(entry, subs);

  const pool = mode === 'uebungen' ? data.exercises : mode === 'lueckentexte' ? data.gapTexts : null;
  let levelsHtml = '';
  if(pool){
    const avail = LEVELS.map(([k]) => k).filter(k => pool[k] && pool[k].length);
    const remembered = (store.settings().levels || {})[entry.key];
    if(!level || !avail.includes(level)) level = avail.includes(remembered) ? remembered : avail[0];
    const lv = store.settings().levels || {}; lv[entry.key] = level; store.set('levels', lv);
    levelsHtml = levelSwitch(avail, level, k => href(entry, mode, k));
  }
  const modeTitle = MODES.find(([m]) => m === mode)[1];
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry, mode === 'erklaerung' ? '' : modeTitle), levels: levelsHtml });

  if(mode === 'erklaerung'){
    const html = await load(entry.file.replace(/[^/]+$/, data.explanation));
    main.append(el(`<article class="card explain">${html}</article>`));
    const next = MODES.filter(([m]) => has[m] && m !== 'erklaerung');
    main.append(el(`<div style="display:flex;gap:10px;flex-wrap:wrap">${next.map(([m, t]) => `<a class="btn ${m === 'uebungen' ? '' : 'ghost'}" href="${href(entry, m)}">${t}</a>`).join('')}</div>`));
    // Tabellenköpfe für schmale Bildschirme beschriften
    main.querySelectorAll('.explain table').forEach(t => { const r = t.rows[0]; if(r && r.querySelector('th') && !t.tHead){ const h = t.createTHead(); h.append(r); } });
    return;
  }
  if(mode === 'uebungen'){
    const sets = data.exercises[level];
    if(level === 'profi') main.append(el(`<p class="instruction">Profi: mehrere Lücken pro Satz, Signalwörter ohne Hilfe, typische Fallen.</p>`));
    sets.forEach((items, i) => main.append(renderSet('sentences', { items }, {
      id: `${entry.key}/uebungen/${level}/${i}`, rule: entry.key, src: entry.key, title: sets.length > 1 ? `Runde ${i + 1}` : (level === 'profi' ? 'Profi-Runde' : 'Übung')
    })));
  }
  if(mode === 'lueckentexte'){
    data.gapTexts[level].forEach((gt, i) => main.append(renderSet('gaptext', gt, { id: `${entry.key}/lueckentexte/${level}/${i}`, rule: entry.key, src: entry.key })));
  }
  if(mode === 'mehr'){
    data.more.forEach((set, i) => {
      const card = renderSet(set.format, set, { id: `${entry.key}/mehr/${i}`, anchor: `mehr-${i}`, title: set.title, rule: entry.key, src: entry.key });
      if(set.instruction) card.querySelector('.ex-body').insertAdjacentHTML('beforebegin', `<p class="instruction" style="margin:-4px 0 12px">${esc(set.instruction)}</p>`);
      main.append(card);
    });
  }
  if(mode === 'multiple-choice'){
    data.multipleChoice.forEach((set, i) => main.append(renderSet('mc', set, { id: `${entry.key}/multiple-choice/${i}`, rule: entry.key, src: entry.key, title: `Runde ${i + 1}` })));
  }
}
