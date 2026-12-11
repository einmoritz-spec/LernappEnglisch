// False Friends: Nachschlage-Liste (False Friends und Scheinanglizismen)
import { load, href, entries } from '../data.js';
import { store } from '../store.js';
import { el, esc, icon, words, tts, toast } from '../util.js';
import { pageHead, sidebarFor } from './common.js';

export const LEVEL_NAMES = { 1: 'Grundlagen', 2: 'Fortgeschritten', 3: 'Profi' };
// Beispielsatz: [Wort] hervorheben, alle Wörter nachschlagbar
export const example = s => String(s).split(/(\[[^\]]*\])/).map(p => /^\[/.test(p) ? `<mark>${words(p.slice(1, -1))}</mark>` : words(p)).join('');

export async function ffListView(entry, main){
  const data = await load(entry.file);
  sidebarFor(entry, null);
  const trainer = entries.find(e => e.area === entry.area && e.format === 'fftrainer');
  main.innerHTML = pageHead({ title: data.title, meta: `${data.words.length} False Friends · ${data.schein.length} Scheinanglizismen` });
  const st = { q: '', lv: 0, view: 'ff' };
  const card = el(`<section class="card ff-list">
    <div class="ff-tools">
      <input type="search" class="field" placeholder="Englisch oder Deutsch suchen …">
      <div class="gf-seg" data-views><button data-view="ff" class="on">False Friends</button><button data-view="schein">Scheinanglizismen</button></div>
      <div class="gf-seg" data-levels><button data-lv="0" class="on">Alle</button>${Object.entries(LEVEL_NAMES).map(([k, v]) => `<button data-lv="${k}">${v}</button>`).join('')}</div>
      ${trainer ? `<a class="btn small" href="${href(trainer)}">${icon('play')} Trainieren</a>` : ''}
    </div>
    <div class="ff-grid"></div></section>`);
  main.append(card);
  const grid = card.querySelector('.ff-grid');
  const norm = s => String(s).toLowerCase();
  function draw(){
    const q = norm(st.q.trim());
    if(st.view === 'ff'){
      const list = data.words.filter(w => (!st.lv || w.lvl === st.lv) && (!q || [w.en, w.de, w.fake, w.fakeEn].some(x => norm(x).includes(q))));
      grid.innerHTML = list.length ? list.map(w => `<article class="ff-item">
        <header><b class="ff-en">${esc(w.en)}</b><span class="ff-de">${esc(w.de)}</span>
          <span class="ff-act"><button class="icon-btn plain" data-say="${esc(w.en)}" data-tip="Vorlesen">${icon('speaker')}</button><button class="icon-btn plain" data-add="${esc(w.en)}" data-de="${esc(w.de)}" data-tip="In die Wortliste">${icon('plus')}</button></span></header>
        <p class="ff-trap"><span>nicht</span> ${esc(w.fake)} <i>→ ${esc(w.fakeEn)}</i></p>
        <p class="ff-ex">${example(w.ex)}</p></article>`).join('') : '<p class="empty">Nichts gefunden.</p>';
    } else {
      const list = data.schein.filter(w => (!st.lv || w.lvl === st.lv) && (!q || [w.de, ...w.en].some(x => norm(x).includes(q))));
      grid.innerHTML = list.length ? list.map(w => `<article class="ff-item">
        <header><b class="ff-en ff-dl">${esc(w.de)}</b><span class="ff-de">gibt es so im Englischen nicht</span>
          <span class="ff-act"><button class="icon-btn plain" data-say="${esc(w.en[0])}" data-tip="Vorlesen">${icon('speaker')}</button><button class="icon-btn plain" data-add="${esc(w.en[0])}" data-de="${esc(w.de)}" data-tip="In die Wortliste">${icon('plus')}</button></span></header>
        <p class="ff-right"><span>richtig</span> ${w.en.map(esc).join(' · ')}</p>
        <p class="ff-ex">${example(w.ex)}</p></article>`).join('') : '<p class="empty">Nichts gefunden.</p>';
    }
  }
  card.querySelector('input').addEventListener('input', e => { st.q = e.target.value; draw(); });
  card.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'); if(v){ st.view = v.dataset.view; card.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b === v)); draw(); }
    const l = e.target.closest('[data-lv]'); if(l){ st.lv = +l.dataset.lv; card.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('on', b === l)); draw(); }
    const s = e.target.closest('[data-say]'); if(s) tts.speak(s.dataset.say, 0.9);
    const a = e.target.closest('[data-add]');
    if(a) toast(store.addWord(a.dataset.add, a.dataset.de, data.title) ? `„${a.dataset.add}“ in der Wortliste` : 'Steht schon in der Wortliste');
  });
  draw();
}
