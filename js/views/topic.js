// Grammatikthema: Erklärung, Lückentexte, Übungssätze (4 Stufen), Multiple Choice
import { $, el, esc, icon } from '../util.js';
import { load, href } from '../data.js';
import { store } from '../store.js';
import { renderSet } from '../ex/index.js';
import { pageHead, levelSwitch, metaLine, sidebarFor, setTotals, LEVELS, collapseRounds } from './common.js';

const MODES = [['erklaerung', 'Erklärung'], ['uebungen', 'Sätze ergänzen'], ['lueckentexte', 'Lückentexte'], ['multiple-choice', 'Multiple Choice'], ['mehr', 'Mehr Übungen']];

// „Mehr Übungen“ nach Art getrennt: Sätze bauen, Umformen, Fehler finden, Zuordnen
const KINDS = [['saetze-bauen', 'Sätze bauen'], ['umformen', 'Umformen'], ['fehler', 'Fehler finden'], ['zuordnen', 'Zuordnen']];
const ICONS = { erklaerung: 'book', uebungen: 'pen', lueckentexte: 'gap', 'multiple-choice': 'mc', 'saetze-bauen': 'blocks', umformen: 'swap', fehler: 'bug', zuordnen: 'link' };
function kindOf(set){
  if(set.format === 'order') return 'saetze-bauen';
  if(set.format === 'sort' || set.format === 'match') return 'zuordnen';
  if(set.format === 'spot') return 'fehler';
  if(set.format === 'free') return /fehler/i.test(set.title || '') ? 'fehler' : 'umformen';
  return 'umformen';
}
// Rundennamen: eigener Name oder „Gemischt“; doppelte Namen werden durchnummeriert
function roundNames(names){
  const all = names.map(n => n || 'Gemischt'), seen = {};
  const count = all.reduce((o, n) => (o[n] = (o[n] || 0) + 1, o), {});
  return all.map(n => count[n] > 1 ? `${n} ${seen[n] = (seen[n] || 0) + 1}` : n);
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
  // Formate als Leiste auf der Seite (statt Seitenleiste): Erklärung | Übungsformate mit Stand
  const roundIds = m => ids.filter(id => id.startsWith(`${entry.key}/${m}/`));
  const fmts = [];
  MODES.filter(([m]) => has[m]).forEach(([m, t]) => {
    if(m === 'mehr') kinds.forEach(([k, kt]) => fmts.push({ key: k, title: kt, href: href(entry, m, k), active: mode === m && level === k,
      ids: more.filter(x => x.kind === k).map(x => x.id) }));
    else fmts.push({ key: m, title: t, href: href(entry, m), active: m === mode, ids: m === 'erklaerung' ? null : roundIds(m) });
  });
  const count = () => fmts.forEach(f => { if(f.ids){ f.done = f.ids.filter(id => store.isDone(id)).length; f.total = f.ids.length; } });
  const barHtml = () => fmts.map((f, i) => `<a class="fmt ${f.active ? 'active' : ''} ${f.ids ? '' : 'learn'}" href="${f.href}">${icon(ICONS[f.key])}<span class="fmt-t">${esc(f.title)}<small>${
    !f.ids ? 'Regeln &amp; Beispiele' : f.done === f.total ? '<svg class="fmt-ok"><use href="#i-check"/></svg>geschafft' : `${f.done} / ${f.total} ${f.total === 1 ? 'Runde' : 'Runden'}`}</small></span>${
    f.total ? `<i class="fmt-p"><b style="width:${f.done / f.total * 100}%"></b></i>` : ''}</a>`).join('');
  count();
  sidebarFor(entry, null);
  const fmtBar = el(`<nav class="fmt-bar${fmts.length > 7 ? " many" : ""}" style="--half:${100 / Math.ceil(fmts.length / 2)}%">${barHtml()}</nav>`);
  const updBar = () => { if(!fmtBar.isConnected) return window.removeEventListener('progress', updBar); count(); fmtBar.innerHTML = barHtml(); };
  window.addEventListener('progress', updBar);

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
  main.innerHTML = pageHead({ title: data.title, meta: metaLine(entry), levels: levelsHtml });
  main.querySelector('.page-head').after(fmtBar);

  let R = null;
  if(mode === 'erklaerung'){
    const html = await load(entry.file.replace(/[^/]+$/, data.explanation));
    main.append(el(`<article class="card explain">${html}</article>`));
    // nach der Erklärung: das nächste offene Format als große Karte
    const practice = fmts.filter(f => f.ids);
    const nx = practice.find(f => f.done < f.total) || practice[0];
    if(nx){
      const lvN = mode => Object.keys((mode === 'uebungen' ? data.exercises : data.gapTexts) || {}).length;
      const info = [`${nx.total} ${nx.total === 1 ? 'Runde' : 'Runden'}`, (nx.key === 'uebungen' || nx.key === 'lueckentexte') && lvN(nx.key) > 1 ? `in ${lvN(nx.key)} Stufen` : '',
        nx.done ? `${nx.done} geschafft` : ''].filter(Boolean).join(' · ');
      main.append(el(`<a class="next-card" href="${nx.href}"><span class="nc-ic">${icon(ICONS[nx.key])}</span>
        <span class="nc-t"><small>${nx.done ? 'Weiter üben' : 'Jetzt üben'}</small><b>${esc(nx.title)}</b><span>${info}</span></span>${icon('arrow')}</a>`));
    }
    // Tabellenköpfe für schmale Bildschirme beschriften
    main.querySelectorAll('.explain table').forEach(t => { const r = t.rows[0]; if(r && r.querySelector('th') && !t.tHead){ const h = t.createTHead(); h.append(r); } });
    return;
  }
  if(mode === 'uebungen'){
    const sets = data.exercises[level];
    const names = roundNames(sets.map((_, i) => (data.exerciseTitles?.[level] || [])[i]));
    const rounds = sets.map((_, i) => ({ id: `${entry.key}/uebungen/${level}/${i}`, anchor: `r${i + 1}`, name: names[i] }));
    R = rounds;
    sets.forEach((items, i) => main.append(renderSet('sentences', { items }, {
      id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key, title: names[i]
    })));
  }
  if(mode === 'lueckentexte'){
    const list = data.gapTexts[level];
    const rounds = list.map((gt, i) => ({ id: `${entry.key}/lueckentexte/${level}/${i}`, anchor: `r${i + 1}`, name: gt.title }));
    R = rounds;
    list.forEach((gt, i) => main.append(renderSet('gaptext', gt, { id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key })));
  }
  if(mode === 'mehr'){
    const list = more.filter(m => m.kind === level);
    const names = roundNames(list.map(m => m.set.subtitle));
    const rounds = list.map((m, j) => ({ id: m.id, anchor: `r${j + 1}`, name: names[j] }));
    R = rounds;
    // Anweisung: einmal oben, wenn alle Runden dieselbe haben – sonst in jeder Runde
    const instrs = [...new Set(list.map(m => m.set.instruction).filter(Boolean))];
    if(instrs.length === 1) main.append(el(`<p class="instruction">${esc(instrs[0])}</p>`));
    list.forEach((m, j) => {
      const c = main.appendChild(renderSet(m.set.format, m.set, { id: m.id, anchor: rounds[j].anchor, title: names[j], rule: entry.key, src: entry.key }));
      if(instrs.length > 1 && m.set.instruction) c.querySelector('.ex-body').insertAdjacentHTML('beforebegin', `<p class="instruction round-instr">${esc(m.set.instruction)}</p>`);
    });
  }
  if(mode === 'multiple-choice'){
    const sets = data.multipleChoice;
    const names = roundNames(sets.map(s => /^Runde \d+$/.test(s.title || '') ? '' : s.title));
    const rounds = sets.map((_, i) => ({ id: `${entry.key}/multiple-choice/${i}`, anchor: `r${i + 1}`, name: names[i] }));
    R = rounds;
    sets.forEach((set, i) => main.append(renderSet('mc', set, { id: rounds[i].id, anchor: rounds[i].anchor, rule: entry.key, src: entry.key, title: names[i] })));
  }
  if(R) collapseRounds(R.map(r => document.getElementById(r.anchor)), R.map(r => r.id), R.map(r => r.name));
}
