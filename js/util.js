// Kleine Hilfsfunktionen für DOM, Text und Sprachausgabe
import { store } from './store.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

export function el(html){
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

export function shuffle(arr){
  const a = [...arr];
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Mischen, aber nie in der Originalreihenfolge (bei mehr als einem Element)
export function shuffleNew(arr, same = (a, b) => a === b){
  if(arr.length < 2) return [...arr];
  for(let n = 0; n < 12; n++){ const s = shuffle(arr); if(!s.every((x, i) => same(x, arr[i]))) return s; }
  return [...arr].reverse();
}

// Englische Wörter anklickbar machen (Rechtsklick = Übersetzung)
export function words(text){
  return String(text ?? '').split(/([A-Za-z][A-Za-z'’-]*)/).map((part, i) =>
    i % 2 ? `<span class="w">${esc(part)}</span>` : esc(part)).join('');
}
export function paragraphs(text, withWords = true){
  return String(text).split(/\n\s*\n/).map(p => `<p>${withWords ? words(p) : esc(p)}</p>`).join('');
}

export function slug(s){
  return String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}

export function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2200);
}

export const gradeLabel = g => g ? `Kl. ${g}` : '';

// ------------------------------------------------------------------ Sprachausgabe
export const tts = {
  ok: 'speechSynthesis' in window,
  voices(){ return this.ok ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : []; },
  pick(){
    const list = this.voices();
    const wanted = store.settings().voice;
    return list.find(v => v.name === wanted) || list.find(v => /en-GB/i.test(v.lang)) || list[0] || null;
  },
  speak(text, rate, onend){
    if(!this.ok){ toast('Dein Browser kann leider nicht vorlesen.'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = this.pick();
    if(v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.rate = rate || store.settings().rate || 0.95;
    if(onend) u.onend = onend;
    speechSynthesis.speak(u);
  },
  stop(){ if(this.ok) speechSynthesis.cancel(); }
};
if(tts.ok) speechSynthesis.onvoiceschanged = () => {};
