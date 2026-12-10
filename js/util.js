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
  return String(text ?? '').split(/([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]*)/).map((part, i) =>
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
// Wählt die natürlichste englische Stimme, die das Gerät hat (Edge: „Natural“, Safari: „Premium/Enhanced“,
// Chrome: „Google UK English“), liest Satz für Satz und gibt Dialogen verschiedene Stimmen – ohne die Namen vorzulesen.
const FEMALE = /sonia|libby|maisie|abbie|bella|hollie|emma|amy|serena|kate|martha|stephanie|fiona|moira|tessa|karen|samantha|aria|jenny|ava|allison|susan|catherine|natasha|female|zira|hazel|olivia|lily|isabella/i;
const MALE = /ryan|thomas|elliot|ethan|noah|oliver|daniel|arthur|george|alfie|guy|brian|andrew|eric|christopher|roger|alex|fred|liam|william|james|male|david|mark|lewis/i;
function quality(v){
  let q = 0;
  if(/natural|neural|online/i.test(v.name)) q += 60;          // Microsoft Edge (sehr gut)
  if(/premium/i.test(v.name)) q += 55;                         // Apple Premium
  if(/enhanced|siri/i.test(v.name)) q += 45;                   // Apple Enhanced
  if(/^google/i.test(v.name)) q += 35;                         // Chrome-Netzwerkstimmen
  if(/espeak|festival|pico|mbrola/i.test(v.name)) q -= 60;     // sehr roboterhaft
  if(/en[-_]GB/i.test(v.lang)) q += 12; else if(/en[-_](IE|AU|NZ)/i.test(v.lang)) q += 6; else if(/en[-_]US/i.test(v.lang)) q += 4;
  if(v.localService === false) q += 5;
  return q;
}
const SPEAKER_F = /^(leah|priya|amara|laura|emily|emma|mia|sophie|lucy|hannah|lena|anna|lisa|sara|sarah|jo|ms|mrs|grandma|mum|mother|woman|girl|nurse|aoife|ellie|nora|ava|zoe|chloe|olivia)\b/i;
const SPEAKER_M = /^(sam|jake|jamie|tom|ben|max|paul|leo|jonas|daniel|mark|mr|man|boy|grandpa|dad|father|james|george|ryan|josh|luke|noah|liam|oliver)\b/i;
const gender = v => FEMALE.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : '?';
let queue = [], speaking = false, cbEnd = null;
const castCache = {};   // Sprecher → Stimme, bleibt gleich, solange die Seite offen ist

export const tts = {
  ok: 'speechSynthesis' in window,
  voices(){ return this.ok ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => quality(b) - quality(a)) : []; },
  isNatural: v => quality(v) >= 35,
  pick(){
    const list = this.voices();
    const wanted = store.settings().voice;
    return list.find(v => v.name === wanted) || list[0] || null;
  },
  // eine zweite, gut klingende Stimme mit anderem Geschlecht (für Dialoge)
  partner(main){
    const list = this.voices().filter(v => v !== main && quality(v) >= quality(main) - 25);
    const g = gender(main);
    return list.find(v => gender(v) !== g && gender(v) !== '?' && v.lang.slice(0, 2) === 'en')
      || list.find(v => gender(v) !== g) || list[0] || main;
  },
  // Stimme für eine Sprecherrolle: passend zum Vornamen (Leah → weiblich), sonst eine noch nicht vergebene gute Stimme
  voiceFor(name, used, main){
    const g = SPEAKER_F.test(name) ? 'f' : SPEAKER_M.test(name) ? 'm' : '?';
    const good = this.voices().filter(v => quality(v) >= quality(main) - 30);
    const free = good.filter(v => !used.includes(v));
    return free.find(v => g !== '?' && gender(v) === g) || (g === '?' && !used.length ? main : null)
      || free.find(v => g === '?' || gender(v) === g || gender(v) === '?') || free[0]
      || good.find(v => g !== '?' && gender(v) === g) || main;
  },
  speak(text, rate, onend){
    if(!this.ok){ toast('Dein Browser kann leider nicht vorlesen.'); return; }
    this.stop();
    const main = this.pick();
    const cast = castCache;
    // „Name: Text“ am Zeilenanfang = Dialog → Sprecher bekommen abwechselnd verschiedene Stimmen
    const lines = String(text).split(/\n+/).map(l => l.trim()).filter(Boolean);
    lines.forEach(l => {
      const m = l.match(/^([A-Z][\w'’.]*(?: [A-Z][\w'’.]*){0,2}):\s+(.*)$/);
      let voice = main, body = l;
      if(m){
        body = m[2];
        if(!cast[m[1]]) cast[m[1]] = this.voiceFor(m[1], Object.values(cast), main);
        voice = cast[m[1]];
      }
      // in Sätze teilen: klingt natürlicher und umgeht das Abbrechen langer Texte in Chrome
      (body.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [body]).forEach((sent, i, arr) =>
        queue.push({ text: sent.trim(), voice, pause: i === arr.length - 1 ? (m ? 450 : 280) : 90 }));
    });
    this._rate = rate || store.settings().rate || 1;
    cbEnd = onend || null;
    next();
  },
  resetVoices(){ for(const k in castCache) delete castCache[k]; },
  stop(){ queue = []; speaking = false; cbEnd = null; if(this.ok) speechSynthesis.cancel(); }
};
function next(){
  const item = queue.shift();
  if(!item){ speaking = false; const cb = cbEnd; cbEnd = null; if(cb) cb(); return; }
  speaking = true;
  const u = new SpeechSynthesisUtterance(item.text);
  if(item.voice){ u.voice = item.voice; u.lang = item.voice.lang; } else u.lang = 'en-GB';
  // natürliche Stimmen klingen bei normalem Tempo am besten, einfache etwas langsamer
  u.rate = tts._rate * (item.voice && tts.isNatural(item.voice) ? 1 : 0.95);
  u.pitch = 1;
  u.onend = () => { if(speaking) setTimeout(next, item.pause); };
  u.onerror = () => { if(speaking) setTimeout(next, 50); };
  speechSynthesis.speak(u);
}
if(tts.ok){ speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; }
