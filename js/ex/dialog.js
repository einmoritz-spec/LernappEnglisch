// Dialoge: an markierten Stellen die passende Antwort auswählen
// {title, situation, lines:[{who, text} | {who, options:[…], correctIndex}]}  – who = "you" für die eigenen Antworten
import { esc, icon, words, tts } from '../util.js';
import { makeCard } from './card.js';
import { shuffleOptions } from './choice.js';

export function dialog(set0, ctx){
  const set = { ...set0, lines: set0.lines.map(l => l.options ? shuffleOptions(l) : l) };
  const choices = () => [...card.body.querySelectorAll('.dl-choice')];
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule,
    check(){
      let c = 0;
      choices().forEach(ch => {
        const l = set.lines[+ch.dataset.l], pick = ch.querySelector('.opt.sel');
        ch.querySelectorAll('.opt').forEach(o => { o.classList.remove('ok', 'bad'); if(+o.dataset.o === l.correctIndex) o.classList.add('ok'); else if(o === pick) o.classList.add('bad'); });
        if(pick && +pick.dataset.o === l.correctIndex) c++;
      });
      return { correct: c, total: choices().length };
    },
    reset(){ choices().forEach(ch => ch.querySelectorAll('.opt').forEach(o => o.classList.remove('sel', 'ok', 'bad'))); }
  });
  card.body.innerHTML = `${set.situation ? `<p class="instruction" style="margin:0 0 14px">${esc(set.situation)}</p>` : ''}<div class="dl">${set.lines.map((l, i) => l.options
    ? `<div class="dl-line you dl-choice" data-l="${i}"><span class="dl-who">Du</span><div class="opts">${l.options.map((o, k) => `<button class="opt" data-o="${k}">${esc(o)}</button>`).join('')}</div></div>`
    : `<div class="dl-line ${l.who === 'you' ? 'you' : ''}"><span class="dl-who">${esc(l.who === 'you' ? 'Du' : l.who)}</span><div class="dl-bubble">${words(l.text)}<button class="icon-btn dl-say" data-say="${i}" title="Vorlesen">${icon('speaker')}</button></div></div>`).join('')}</div>`;
  card.body.addEventListener('click', e => {
    const s = e.target.closest('[data-say]'); if(s){ const l = set.lines[+s.dataset.say]; tts.speak(l.who === 'you' ? l.text : `${l.who}: ${l.text}`); return; }
    const b = e.target.closest('.opt'); if(!b) return;
    b.parentElement.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o === b));
  });
  return card.el;
}
