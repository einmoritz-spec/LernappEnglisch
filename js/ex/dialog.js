// Dialoge als Chat: das Gespräch läuft Schritt für Schritt, an markierten Stellen wählt man die eigene Antwort.
// Richtig → die Antwort wird gesendet und es geht weiter; falsch → kurz rot, man versucht es noch einmal.
// {title, situation, lines:[{who, text} | {who, options:[…], correctIndex}]}  – who = "you" für die eigenen Antworten
import { esc, icon, words, tts } from '../util.js';
import { makeCard } from './card.js';
import { shuffleOptions } from './choice.js';

const TONES = ['#1b2b4f', '#e8493a', '#17905f', '#b8860b', '#8b3fd1'];

export function dialog(set0, ctx){
  const set = { ...set0, lines: set0.lines.map(l => l.options ? shuffleOptions(l) : l) };
  const choiceIdx = set.lines.map((l, i) => l.options ? i : -1).filter(i => i >= 0);
  const people = [...new Set(set.lines.filter(l => l.who !== 'you').map(l => l.who))];
  const tone = who => TONES[Math.max(0, people.indexOf(who)) % TONES.length];
  let shown, missed, wrong, busy, finished;

  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor, rule: ctx.rule, check: null });
  card.body.classList.add('chat-body');
  const foot = document.createElement('div');
  foot.className = 'ex-foot';
  foot.innerHTML = `<button class="btn ghost" data-r>${icon('reset')} Neu</button><button class="btn ghost" data-s>Lösung</button><span class="m-count"></span><span class="result"></span>`;
  card.el.append(foot);
  const res = foot.querySelector('.result'), count = foot.querySelector('.m-count');

  const bubble = (l, i) => l.who === 'you' || l.options
    ? `<div class="cm me"><div class="cb">${words(l.options ? l.options[l.correctIndex] : l.text)}</div></div>`
    : `<div class="cm"><span class="av" style="--t:${tone(l.who)}" title="${esc(l.who)}">${esc(l.who.charAt(0).toUpperCase())}</span>
        <div class="cb"><small>${esc(l.who)}</small>${words(l.text)}<button class="cs" data-say="${i}" aria-label="Vorlesen">${icon('speaker')}</button></div></div>`;

  function start(){
    shown = 0; missed = new Set(); wrong = {}; busy = false; finished = false;
    res.textContent = ''; res.className = 'result';
    advance(true);
  }
  // bis zur nächsten eigenen Antwort aufdecken
  function advance(instant){
    let next = set.lines.findIndex((l, i) => i >= shown && l.options);
    if(next < 0) next = set.lines.length;
    if(instant || next === shown){ shown = next; draw(); return finish(); }
    busy = true; draw(true);
    setTimeout(() => { busy = false; shown = next; draw(); finish(); card.body.querySelector('.c-ans')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 650);
  }
  function finish(){
    if(shown < set.lines.length || finished) return;
    finished = true;
    const total = choiceIdx.length, correct = total - missed.size;
    if(!total) return;
    card.result(correct, total);
    if(missed.size <= Math.max(1, Math.floor(total / 10))) card.done();
    res.textContent = missed.size ? `${correct} / ${total} auf Anhieb richtig` : 'Alles auf Anhieb richtig!';
    res.className = 'result ' + (missed.size ? 'mid' : 'good');
  }
  function draw(typing){
    const done = choiceIdx.filter(i => i < shown).length;
    const cur = set.lines[shown];
    const steps = choiceIdx.map(i => `<i class="${i < shown ? (missed.has(i) ? 'miss' : 'ok') : i === shown ? 'cur' : ''}"></i>`).join('');
    card.body.innerHTML = `<div class="c-main"><div class="chat">${set.lines.slice(0, shown).map(bubble).join('')}${typing ? '<div class="cm"><span class="av ghost"></span><div class="cb typing"><i></i><i></i><i></i></div></div>' : ''}</div>
      ${cur && cur.options && !typing ? `<div class="c-ans"><span>Deine Antwort</span>${cur.options.map((o, k) =>
        `<button class="c-opt${(wrong[shown] || []).includes(k) ? ' bad' : ''}" data-o="${k}" ${(wrong[shown] || []).includes(k) ? 'disabled' : ''}>${words(o)}</button>`).join('')}</div>` : ''}</div>
      <aside class="c-side">${set.situation ? `<div class="c-sit">${esc(set.situation)}</div>` : ''}
        ${choiceIdx.length ? `<div class="c-box"><b>Deine Antworten</b><div class="c-steps">${steps}</div></div>` : ''}
        <button class="btn ghost c-play" data-all>${icon('speaker')} Gespräch anhören</button></aside>`;
    count.textContent = choiceIdx.length ? `Antwort ${Math.min(done + (cur?.options ? 1 : 0), choiceIdx.length)} von ${choiceIdx.length}` : '';
  }
  card.body.addEventListener('click', e => {
    if(e.target.closest('[data-all]')){ tts.speak(set.lines.slice(0, shown).map(l => l.options ? l.options[l.correctIndex] : l.text).join(' ')); return; }
    const s = e.target.closest('[data-say]'); if(s){ const l = set.lines[+s.dataset.say]; tts.speak(l.text); return; }
    const b = e.target.closest('.c-opt'); if(!b || b.disabled || busy) return;
    const k = +b.dataset.o, l = set.lines[shown];
    if(k === l.correctIndex){ shown++; advance(false); }
    else {
      missed.add(shown); (wrong[shown] = wrong[shown] || []).push(k);
      b.classList.add('bad', 'shake'); b.disabled = true;
    }
  });
  foot.querySelector('[data-r]').addEventListener('click', start);
  foot.querySelector('[data-s]').addEventListener('click', () => { shown = set.lines.length; finished = true; draw(); count.textContent = ''; });
  start();
  return card.el;
}
