// Vokabeltest mit Eintippen – Deutsch → Englisch oder Englisch → Deutsch
// words: [{en, de}] · opts: {id, title, leitner, src, anchor}
import { esc, icon, shuffle, tts } from '../util.js';
import { store } from '../store.js';
import { same } from '../check.js';
import { makeCard } from './card.js';

// mögliche Antworten aus einem Eintrag wie "to look after (sb)" oder "Zahn / Zähne"
const clean = s => s.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
export function altsEn(en){
  const base = en.split(/\s*[/;]\s*|,\s+(?=[a-z])/).map(clean).filter(Boolean);
  return [...new Set(base.flatMap(x => [x, x.replace(/^to /, ''), x.replace(/^(a|an|the) /i, '')]))];
}
export function altsDe(de){
  const base = de.split(/\s*[/,;]\s*/).map(clean).filter(Boolean);
  return [...new Set(base.flatMap(x => [x, x.replace(/^(der|die|das|ein|eine|sich) /i, '')]))];
}

export function vocabTest(words, opts = {}){
  const card = makeCard({ id: opts.id, title: opts.title ?? 'Vokabeltest', anchor: opts.anchor });
  let dirEn = store.settings().vtDir ? store.settings().vtDir === 'en' : true;
  let queue, cur, firstTry, wrong, answered, total;

  const head = () => `<div class="vt-top"><button class="btn ghost small" data-dir>${dirEn ? 'Deutsch' : 'Englisch'} ${icon('swap')} ${dirEn ? 'Englisch' : 'Deutsch'}</button><span class="vt-count"></span></div>`;
  function start(list){
    queue = shuffle(list).map(w => ({ w, tries: 0 })); firstTry = 0; wrong = []; total = queue.length;
    card.body.innerHTML = head() + `<div class="vt-q"></div><div class="vt-row"><input class="blank vt-in" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" data-go>Prüfen</button></div><div class="vt-fb"></div>`;
    next();
  }
  function next(){
    const done = total - queue.length;
    card.body.querySelector('.vt-count').textContent = `${done} / ${total}`;
    if(!queue.length) return finish();
    cur = queue[0]; answered = false;
    const q = dirEn ? cur.w.de : cur.w.en;
    card.body.querySelector('.vt-q').innerHTML = `${esc(q)}${dirEn ? '' : ` <button class="icon-btn plain" data-say title="Vorlesen">${icon('speaker')}</button>`}`;
    const inp = card.body.querySelector('.vt-in');
    inp.value = ''; inp.className = 'blank vt-in'; inp.readOnly = false; inp.placeholder = dirEn ? 'auf Englisch' : 'auf Deutsch';
    inp.focus({ preventScroll: true });
    card.body.querySelector('.vt-fb').innerHTML = '';
    card.body.querySelector('[data-go]').textContent = 'Prüfen';
  }
  function check(){
    const inp = card.body.querySelector('.vt-in');
    if(!inp.value.trim()) return;
    const alts = dirEn ? altsEn(cur.w.en) : altsDe(cur.w.de);
    const ok = same(inp.value, alts);
    inp.classList.add(ok ? 'ok' : 'bad'); inp.readOnly = true; answered = true;
    if(opts.leitner && cur.tries === 0){ const b = store.box(cur.w.en); store.setBox(cur.w.en, ok ? Math.min(5, b + 1) : 1); }
    if(ok){ if(cur.tries === 0) firstTry++; queue.shift(); }
    else { if(cur.tries === 0) wrong.push(cur.w); cur.tries++; queue.push(queue.shift()); }
    const sol = dirEn ? cur.w.en : cur.w.de;
    card.body.querySelector('.vt-fb').innerHTML = ok ? `<div class="gen-fb good">Richtig!${sol.toLowerCase() !== inp.value.trim().toLowerCase() ? ` <span>${esc(sol)}</span>` : ''}</div>`
      : `<div class="gen-fb bad">Richtig wäre: <b>${esc(sol)}</b><span>Das Wort kommt am Ende noch einmal.</span></div>`;
    if(dirEn) tts.speak(cur.w.en.replace(/\(.*?\)/g, ''));
    card.body.querySelector('[data-go]').textContent = 'Weiter';
  }
  function finish(){
    card.result(firstTry, total);
    if(firstTry === total) card.done();
    card.body.innerHTML = head() + `<div style="text-align:center;padding:14px 0">
      <p style="font-size:22px;font-weight:700;margin:0 0 6px">${firstTry} von ${total} beim ersten Versuch richtig</p>
      ${wrong.length ? `<p class="instruction" style="margin:0 0 14px">Schwierig waren: ${wrong.map(w => esc(dirEn ? w.en : w.de)).join(', ')}</p>` : '<p class="instruction" style="margin:0 0 14px">Alles beim ersten Mal gewusst!</p>'}
      <span style="display:inline-flex;gap:8px">${wrong.length ? '<button class="btn" data-again>Schwierige wiederholen</button>' : ''}<button class="btn ghost" data-all>Neuer Durchgang</button></span></div>`;
    card.body.querySelector('.vt-count').textContent = '';
    const w = wrong;
    card.body.querySelector('[data-again]')?.addEventListener('click', () => start(w));
    card.body.querySelector('[data-all]').addEventListener('click', () => start(words));
  }
  card.body.addEventListener('click', e => {
    if(e.target.closest('[data-dir]')){ dirEn = !dirEn; store.set('vtDir', dirEn ? 'en' : 'de'); start(words); return; }
    if(e.target.closest('[data-go]')) answered ? next() : check();
    if(e.target.closest('[data-say]')) tts.speak(cur.w.en.replace(/\(.*?\)/g, ''));
  });
  card.body.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); answered ? next() : check(); } }, true);
  start(words);
  return card.el;
}
