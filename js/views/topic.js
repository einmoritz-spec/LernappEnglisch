// Grammatikthema: Erklärung, Lückentexte, Übungssätze (4 Stufen), Multiple Choice
import { $, el, esc } from '../util.js';
import { load, href } from '../data.js';
import { store } from '../store.js';
import { renderSet } from '../ex/index.js';
import { pageHead, levelSwitch, metaLine, sidebarFor, setTotals, LEVELS, collapseRounds } from './common.js';

const MODES = [['erklaerung', 'Erklärung'], ['uebungen', 'Sätze ergänzen'], ['lueckentexte', 'Lückentexte'], ['multiple-choice', 'Multiple Choice'], ['mehr', 'Mehr Übungen']];

// „Mehr Übungen“ nach Art getrennt: Sätze bauen, Umformen, Fehler finden, Zuordnen
const KINDS = [['saetze-bauen', 'Sätze bauen'], ['umformen', 'Umformen'], ['fehler', 'Fehler finden'], ['zuordnen', 'Zuordnen']];
function kindOf(set){
  if(set.format === 'order') return 'saetze-bauen';
  if(set.format === 'sort') return 'zuordnen';
  if(set.format === 'free') return /fehler/i.test(set.title || '') ? 'fehler' : 'umformen';
  return 'umformen';
}
// Rundennamen: eigener Name oder „Gemischt“; doppelte Namen werden durchnummeriert
function roundNames(names){
  const all = names.map(n => n || 'Gemischt'), seen = {};
  const count = all.reduce((o, n) => (o[n] = (o[n] || 0) + 1, o), {});
  return all.map(n => count[n] > 1 ? `${n} ${seen[n] = (seen[n] || 0) + 1}` : n);
}
// Übersicht über alle Runden der Seite: anklickbar, erledigte grün
function roundStrip(main, rounds){
  if(rounds.length < 2) return;
  const nav = el(`<nav class="rounds">${rounds.map((r, i) => `<a href="#" data-to="${r.anchor}" data-id="${esc(r.id)}"><b>${i + 1}</b>${esc(r.name)}</a>`).join('')}</nav>`);
  nav.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if(!a) return; e.preventDefault();
    const t = document.getElementById(a.dataset.to); t?.classList.remove('collapsed'); if(t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' }); });
  const upd = () => { if(!nav.isConnected) return window.removeEventListener('progress', upd);
    nav.querySelectorAll('[data-id]').forEach(a => a.classList.toggle('done', store.isDone(a.dataset.id))); };
  window.addEventListener('progress', upd); upd();
  main.append(nav);
}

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

  const more = (data.more || []).map((set, i) => ({ set, i, kind: kindOf(set), id: `${entry.key}/mehr/${i}` }));
  const kinds = KINDS.filter(([k]) => more.some(m => m.kind === k));
  if(mode === 'mehr' && !kinds.some(([k]) => k === level)) level = kinds[0][0];
  const subs = [];
  MODES.filter(([m]) => has[m]).forEach(([m, t]) => {
    if(m === 'mehr') kinds.forEach(([k, kt]) => subs.push({ title: kt, href: href(entry, m, k), active: mode === m && level === k,
      done: more.filter(x => x.kind === k).every(x => store.isDone(x.id)) }));
    else subs.push({ title: t, href: href(entry, m), active: m === mode, done: m !== 'erklaerung' && store.prefixDone(`${entry.key}/${m}`) });
  });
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
  const modeTitle = mode === 'mehr' ? kinds.find(([k]) => k === level)[1] : MODES.find(([m]) => m === mode)[1];
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry, mode === 'erklaerung' ? '' : modeTitle), levels: levelsHtml });

  let R = null;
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
    const names = roundNames(sets.map((_, i) => (data.exerciseTitles?.[level] || [])[i]));
    const rounds = sets.map((_, i) => ({ id: `${entry.key}/uebungen/${level}/${i}`, anchor: `r${i + 1}`, name: names[i] }));
    roundStrip(main, rounds); R = rounds;
    sets.forEach((items, i) => main.append(renderSet('sentences', { items }, {
      id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key, title: names[i]
    })));
  }
  if(mode === 'lueckentexte'){
    const list = data.gapTexts[level];
    const rounds = list.map((gt, i) => ({ id: `${entry.key}/lueckentexte/${level}/${i}`, anchor: `r${i + 1}`, name: gt.title }));
    roundStrip(main, rounds); R = rounds;
    list.forEach((gt, i) => main.append(renderSet('gaptext', gt, { id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key })));
  }
  if(mode === 'mehr'){
    const list = more.filter(m => m.kind === level);
    const names = roundNames(list.map(m => m.set.subtitle));
    const rounds = list.map((m, j) => ({ id: m.id, anchor: `r${j + 1}`, name: names[j] }));
    roundStrip(main, rounds); R = rounds;
    const instr = list.find(m => m.set.instruction)?.set.instruction;
    if(instr) main.append(el(`<p class="instruction">${esc(instr)}</p>`));
    list.forEach((m, j) => main.append(renderSet(m.set.format, m.set, { id: m.id, anchor: rounds[j].anchor, title: names[j], rule: entry.key, src: entry.key })));
  }
  if(mode === 'multiple-choice'){
    const sets = data.multipleChoice;
    const names = roundNames(sets.map(s => /^Runde \d+$/.test(s.title || '') ? '' : s.title));
    const rounds = sets.map((_, i) => ({ id: `${entry.key}/multiple-choice/${i}`, anchor: `r${i + 1}`, name: names[i] }));
    roundStrip(main, rounds); R = rounds;
    sets.forEach((set, i) => main.append(renderSet('mc', set, { id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key, title: names[i] })));
  }
  if(R) collapseRounds(R.map(r => document.getElementById(r.anchor)).filter(Boolean), R.map(r => r.id));
}
