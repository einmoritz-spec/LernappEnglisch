// Auf ein anderes Gerät übertragen: Stand komprimiert in einen Link packen (QR-Code), dort zusammenführen
import qrcode from './vendor/qrcode.js';

const P = 'lae.';
const read = (k, d) => { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch {} };

const b64 = bytes => { let s = ''; for(const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const b64url = bytes => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pipe(bytes, stream){ return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

// kompakte Form: Fortschritt als [best, total, done]
function payload(withMistakes){
  const p = read('progress', {}), prog = {};
  for(const k in p) prog[k] = [p[k].best || 0, p[k].total || 0, p[k].done ? 1 : 0];
  const s = read('settings', {});
  return { v: 1, p: prog, w: read('words', []).map(w => [w.en, w.de, w.source || '']), l: read('leitner', {}), d: read('dict', {}),
    s: read('speed', {}), k: s.klasse || null, x: Object.keys(read('manual', {})), ...(withMistakes ? { m: read('mistakes', []) } : {}) };
}
// Link enthält immer alles; der QR-Code nur, solange er noch gut lesbar ist
// (sonst ohne Fehlerliste bzw. gar nicht)
const QR_MAX = 1800;
async function encode(withMistakes){
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(payload(withMistakes))), new CompressionStream('deflate-raw'));
  return location.origin + location.pathname + '#/uebertragen/' + b64url(bytes);
}
export async function makeLink(){
  const link = await encode(true);
  let qrLink = link, qrFull = true;
  if(link.length > QR_MAX){ qrLink = await encode(false); qrFull = false; }
  return { link, qrFull, qr: qrLink.length <= QR_MAX ? qrSvg(qrLink) : null };
}
function qrSvg(text){
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(), cell = 4, m = 4 * cell, size = n * cell + 2 * m;
  let d = '';
  for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) d += `M${m + c * cell} ${m + r * cell}h${cell}v${cell}h-${cell}z`;
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
export async function readLink(code){
  const bytes = await pipe(unb64(code), new DecompressionStream('deflate-raw'));
  const o = JSON.parse(new TextDecoder().decode(bytes));
  if(!o || o.v !== 1) throw new Error('Unbekanntes Format');
  return o;
}
export function summary(o){ return { exercises: Object.values(o.p).filter(x => x[2]).length, words: o.w.length, mistakes: o.m ? o.m.length : null }; }

// zusammenführen: bester Stand gewinnt, nichts geht verloren
export function merge(o){
  const p = read('progress', {});
  for(const k in o.p){
    const [best, total, done] = o.p[k], cur = p[k] || {};
    p[k] = { best: Math.max(cur.best || 0, best), total: Math.max(cur.total || 0, total), done: !!cur.done || !!done, t: cur.t || Date.now() };
  }
  write('progress', p);
  const words = read('words', []), have = new Set(words.map(w => w.en.toLowerCase()));
  o.w.forEach(([en, de, source]) => { if(!have.has(en.toLowerCase())){ words.push({ en, de, source, date: '' }); have.add(en.toLowerCase()); } });
  write('words', words);
  const l = read('leitner', {}); for(const k in o.l) l[k] = Math.max(l[k] || 1, o.l[k]); write('leitner', l);
  write('dict', { ...o.d, ...read('dict', {}) });
  const sp = read('speed', {}); for(const k in o.s) sp[k] = Math.max(sp[k] || 0, o.s[k]); write('speed', sp);
  if(o.m){ const m = read('mistakes', []), ks = new Set(m.map(x => x.k)); o.m.forEach(x => { if(!ks.has(x.k)) m.push(x); }); write('mistakes', m.slice(0, 300)); }
  if(o.x){ const x = read('manual', {}); o.x.forEach(k => x[k] = true); write('manual', x); }
  const s = read('settings', {}); if(!s.klasse && o.k){ s.klasse = o.k; write('settings', s); }
}
