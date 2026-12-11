// Tagesmix: jeden Tag eine feste Mischung aus offenen Fehlern, Grammatik und Vokabeln der eigenen Klasse
import { el, esc, icon } from '../util.js';
import { load, entries, entryByKey, href } from '../data.js';
import { renderRail } from '../shell.js';
import { store } from '../store.js';
import { renderSet } from '../ex/index.js';
import { pageHead, sidebarFor } from './common.js';

export const today = () => new Date().toLocaleDateString('sv');   // JJJJ-MM-TT in Ortszeit

// gleicher Zufall für denselben Tag – nach dem Neuladen bleibt der Mix gleich
function seeded(seed){
  let h = 1779033703 ^ seed.length;
  for(let i = 0; i < seed.length; i++){ h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const pick = (arr, n, rnd) => { const a = [...arr]; for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

const IDS = d => ['a', 'b', 'c'].map(x => `tagesmix/${d}/${x}`);

// Tag zählt, wenn alle drei Teile geprüft wurden und insgesamt ≥ 80 % richtig waren
export function dayDone(d){
  const rs = IDS(d).map(id => store.result(id));
  if(rs.some(r => !r || !r.total)) return false;
  const best = rs.reduce((a, r) => a + r.best, 0), total = rs.reduce((a, r) => a + r.total, 0);
  return best / total >= 0.8;
}
export function streak(){
  let n = 0;
  const d = new Date();
  if(!dayDone(today())) d.setDate(d.getDate() - 1);     // heute noch offen: Serie zählt bis gestern
  for(;;){ if(!dayDone(d.toLocaleDateString('sv'))) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}

export async function dailyView(entry, main){
  sidebarFor(entry, null);
  const fehler = entries.find(e => e.type === 'mistakes');
  renderRail([{ href: href(entry), icon: 'play', tip: 'Tagesmix', active: true },
    ...(fehler ? [{ href: href(fehler), icon: 'reset', tip: 'Meine Fehler', badge: store.mistakes().length || '' }] : [])]);
  const klasse = store.settings().klasse || 12;
  const d = today(), rnd = seeded(d + klasse);
  const levels = g => g >= klasse ? ['leicht', 'mittel'] : g >= klasse - 2 ? ['mittel', 'schwer'] : ['schwer', 'profi'];

  // Grammatik: bevorzugt Themen, die noch nicht fertig sind
  const topics = entries.filter(e => e.type === 'topic' && (e.grade || 5) <= klasse);
  const open = topics.filter(t => !store.prefixDone(t.key));
  const chosen = pick(open.length >= 3 ? open : topics, 3, rnd);
  const tdata = await Promise.all(chosen.map(t => load(t.file).then(x => ({ t, x }))));
  const sentences = [], mcs = [];
  tdata.forEach(({ t, x }) => {
    const pool = levels(t.grade || 5).flatMap(lv => (x.exercises?.[lv] || []).flat());
    pick(pool, 2, rnd).forEach(it => sentences.push({ ...it, _src: t.key }));
    pick((x.multipleChoice || []).flatMap(s => s.items), 2, rnd).forEach(it => mcs.push({ ...it, _src: t.key }));
  });
  // offene Fehler nach vorn
  const mist = store.mistakes();
  pick(mist.filter(m => m.f === 's'), 3, rnd).forEach(m => sentences.unshift({ ...m.it, _src: m.src }));
  pick(mist.filter(m => m.f === 'm'), 2, rnd).forEach(m => mcs.unshift({ ...m.it, _src: m.src }));

  // Vokabeln: Wörter aus niedrigen Karteikarten-Fächern
  const units = entries.filter(e => e.type === 'vocab' && (e.grade || 5) <= klasse);
  const udata = await Promise.all(units.map(u => load(u.file)));
  const words = udata.flatMap(u => u.words).filter(w => w.example);
  const low = Math.min(...words.map(w => store.box(w.en)));
  const vocab = pick(words.filter(w => store.box(w.en) <= low + 1), 6, rnd).map(w => ({
    sentence: w.example.replace(/\[.*?\]/, `___ (${w.de.split(/[,/]/)[0].trim()})`), answers: [w.example.match(/\[(.*?)\]/)[1]], _en: w.en
  }));

  const s = streak();
  main.innerHTML = pageHead({ title: 'Tagesmix', meta: `Klasse ${klasse} · ${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}` });
  const head = el(`<section class="card daily-head">
      <div><b>${s ? `${s} Tag${s > 1 ? 'e' : ''} in Folge` : 'Starte deine Serie'}</b><small>Ein Tag zählt ab 80 % richtig in allen drei Teilen.</small></div>
      <span class="daily-state"></span></section>`);
  main.append(head);
  const [ida, idb, idc] = IDS(d);
  const ctx = { noMistakes: false };
  // Falsch beantwortet? Dann gleich ein neuer Satz zur selben Regel
  const poolOf = {}, shown = new Set(sentences.map(s => s.sentence));
  tdata.forEach(({ t, x }) => poolOf[t.key] = levels(t.grade || 5).flatMap(lv => (x.exercises?.[lv] || []).flat()));
  let retry = [], timer = null, anchor = null;
  const onItem = (it, ok) => { if(ok || !it._src) return; retry.push(it._src); clearTimeout(timer); timer = setTimeout(showRetry, 0); };
  async function showRetry(){
    const items = [];
    for(const key of retry){
      let pool = poolOf[key];
      if(!pool){ const e = entryByKey(key); if(!e || e.type !== 'topic') continue; const x = await load(e.file); pool = poolOf[key] = Object.values(x.exercises || {}).flat(2); }
      const cand = pool.filter(p => !shown.has(p.sentence));
      if(!cand.length) continue;
      const p = cand[Math.floor(Math.random() * cand.length)];
      shown.add(p.sentence); items.push({ ...p, _src: key });
    }
    retry = [];
    if(!items.length) return;
    const card = renderSet('sentences', { items }, { title: 'Noch einmal – gleiche Regel, neuer Satz', onItem });
    card.classList.add('retry-card');
    anchor.after(card); anchor = card;
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const gram = renderSet('sentences', { items: sentences.slice(0, 8) }, { ...ctx, id: ida, title: 'Grammatik', src: '', onItem });
  anchor = gram;
  main.append(gram);
  main.append(renderSet('mc', { items: mcs.slice(0, 6) }, { ...ctx, id: idb, title: 'Multiple Choice' }));
  main.append(renderSet('sentences', { items: vocab }, { id: idc, title: 'Vokabeln', noMistakes: true,
    onItem: (it, ok) => { const b = store.box(it._en); store.setBox(it._en, ok ? Math.min(5, b + 1) : 1); } }));
  const state = head.querySelector('.daily-state');
  const upd = () => { if(!state.isConnected) return window.removeEventListener('progress', upd);
    state.innerHTML = dayDone(d) ? `${icon('check')} heute geschafft` : ''; };
  window.addEventListener('progress', upd); upd();
}
