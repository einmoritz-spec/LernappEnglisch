// Hör-Aufgaben: Diktat und Minimalpaare (Sprachausgabe des Browsers)
import { esc, icon, tts, toast } from '../util.js';
import { makeCard } from './card.js';

const tidy = t => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// Wortweiser Vergleich (längste gemeinsame Teilfolge): richtige Wörter grün, falsche rot,
// fehlende unterstrichen, überflüssige durchgestrichen
function wordDiff(target, given){
  const a = tidy(target).split(' '), b = tidy(given).split(' ');
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for(let i = a.length - 1; i >= 0; i--) for(let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while(i < a.length || j < b.length){
    if(i < a.length && j < b.length && a[i] === b[j]){ out.push(`<span class="right">${esc(a[i])}</span>`); i++; j++; }
    else if(i < a.length && j < b.length && L[i + 1][j + 1] === L[i][j]){ out.push(`<span class="wrong" title="geschrieben: ${esc(b[j])}">${esc(a[i])}</span>`); i++; j++; }
    else if(j < b.length && (i >= a.length || L[i][j + 1] >= L[i + 1][j])){ out.push(`<span class="extra">${esc(b[j])}</span>`); j++; }
    else { out.push(`<span class="miss">${esc(a[i])}</span>`); i++; }
  }
  return out.join(' ');
}

// {title, items:[{text}]}
export function dictation(set, ctx){
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      let c = 0;
      card.body.querySelectorAll('.free').forEach((row, i) => {
        const target = set.items[i].text, given = row.querySelector('input').value;
        const ok = tidy(given) === tidy(target), empty = !given.trim();
        row.querySelector('input').classList.toggle('ok', ok); row.querySelector('input').classList.toggle('bad', !ok && !empty);
        if(!ok && given.trim()){ row.querySelector('.diff').innerHTML = wordDiff(target, given); row.querySelector('.diff').hidden = false; }
        else row.querySelector('.diff').hidden = true;
        if(ok) c++;
      });
      return { correct: c, total: set.items.length };
    },
    solve(){ card.body.querySelectorAll('.free').forEach((row, i) => { const d = row.querySelector('.diff'); d.textContent = set.items[i].text; d.hidden = false; }); },
    reset(){ card.body.querySelectorAll('.free').forEach(row => { row.querySelector('input').value = ''; row.querySelector('input').className = 'blank wide'; row.querySelector('.diff').hidden = true; }); }
  });
  card.body.innerHTML = `<p class="instruction" style="margin:0 0 6px">Exakt mitschreiben – mit Großschreibung und Satzzeichen.</p>` + set.items.map((it, i) => `
    <div class="free" style="display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center">
      <button class="icon-btn" data-say="${i}" title="Vorlesen">${icon('speaker')}</button>
      <input class="blank wide" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Satz ${i + 1}">
      <div></div><div class="diff" hidden></div>
    </div>`).join('');
  card.body.addEventListener('click', e => {
    const b = e.target.closest('[data-say]');
    if(b) tts.speak(set.items[+b.dataset.say].text, 0.85);
  });
  return card.el;
}

// {title, pairs:[{a, ade, b, bde}]}
export function minpairs(set, ctx){
  const done = new Set();
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor });
  card.body.innerHTML = `<div class="pairs">${set.pairs.map((p, i) => `
    <div class="pair" data-i="${i}">
      <span class="word" data-say="${esc(p.a)}"><span class="say-b">${icon('speaker')}</span><b>${esc(p.a)}</b><small>${esc(p.ade)}</small></span>
      <span class="vs">vs.</span>
      <span class="word" data-say="${esc(p.b)}"><span class="say-b">${icon('speaker')}</span><b>${esc(p.b)}</b><small>${esc(p.bde)}</small></span>
      <span class="quiz"><button class="btn small ghost" data-test>${icon('speaker')} Hörtest</button></span>
    </div>`).join('')}</div><p class="mp-count">0 / ${set.pairs.length} Paare erkannt</p>`;
  card.body.addEventListener('click', e => {
    const s = e.target.closest('[data-say]');
    if(s){ tts.speak(s.dataset.say, 0.8); return; }
    const row = e.target.closest('.pair'); if(!row) return;
    const p = set.pairs[+row.dataset.i];
    if(e.target.closest('[data-test]')){
      const pick = Math.random() < .5 ? 'a' : 'b';
      row.dataset.pick = pick;
      tts.speak(p[pick], 0.8);
      row.querySelector('.quiz').innerHTML = `<button class="opt" data-g="a">${esc(p.a)}</button><button class="opt" data-g="b">${esc(p.b)}</button><button class="icon-btn" data-again title="Nochmal">${icon('speaker')}</button>`;
      return;
    }
    if(e.target.closest('[data-again]')){ tts.speak(p[row.dataset.pick], 0.8); return; }
    const g = e.target.closest('[data-g]');
    if(g){
      const ok = g.dataset.g === row.dataset.pick;
      g.classList.add(ok ? 'ok' : 'bad');
      if(ok){ done.add(+row.dataset.i); row.classList.add('won'); card.body.querySelector('.mp-count').textContent = `${done.size} / ${set.pairs.length} Paare erkannt`; if(done.size === set.pairs.length){ card.result(done.size, set.pairs.length); toast('Alle Paare richtig erkannt!'); } }
      setTimeout(() => { row.querySelector('.quiz').innerHTML = `<button class="btn small ghost" data-test>${icon('speaker')} ${row.classList.contains('won') ? 'Nochmal testen' : 'Hörtest'}</button>`; }, ok ? 700 : 1200);
    }
  });
  return card.el;
}
