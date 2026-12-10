// Antworten vergleichen: Groß-/Kleinschreibung, Satzzeichen und Kurzformen spielen keine Rolle.
// "doesn't" = "does not", "I'll" = "I will", britische und amerikanische Schreibweise werden beide akzeptiert.
const SPELLING = {
  favorite:'favourite', color:'colour', colors:'colours', center:'centre', theater:'theatre',
  traveled:'travelled', traveling:'travelling', canceled:'cancelled', canceling:'cancelling',
  analyzing:'analysing', analyze:'analyse', realize:'realise', realized:'realised', apologize:'apologise',
  apologized:'apologised', organize:'organise', organized:'organised', recognize:'recognise', recognized:'recognised',
  practicing:'practising', neighbor:'neighbour', neighbors:'neighbours', gray:'grey', learned:'learnt', burned:'burnt',
  dreamed:'dreamt', spelled:'spelt', smelled:'smelt', spilled:'spilt', leaned:'leant', leaped:'leapt', gotten:'got'
};

// Gleichwertige Wörter (britisch/amerikanisch, umgangssprachlich) zählen als gleich
const SYNONYM = {
  movie:'film', movies:'films', grandma:'grandmother', granny:'grandmother', grandpa:'grandfather', grandad:'grandfather', granddad:'grandfather',
  mom:'mum', bicycle:'bike', bicycles:'bikes', mobile:'phone', cellphone:'phone', apartment:'flat', apartments:'flats', soccer:'football',
  vacation:'holiday', vacations:'holidays', candy:'sweets', elevator:'lift', trash:'rubbish', garbage:'rubbish', kids:'children', kid:'child'
};
export function norm(s){
  let t = String(s ?? '').toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/[“”„"]/g, '')
    .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not')
    .replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
    .replace(/[.,!?;:()…–—]/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/\b(mobile|cell) phone\b/g, 'phone');
  return t.split(' ').map(w => SYNONYM[w] || SPELLING[w] || w).join(' ');
}

// Zeitangaben dürfen am Satzanfang oder -ende stehen („Yesterday I …“ = „I … yesterday“),
// „that“ nach said/told/thought darf fehlen.
const TIME = /^(yesterday|today|tomorrow|tonight|now|right now|at the moment|every (?:day|morning|evening|week|weekend|summer|winter|year|sunday|monday|saturday)|on (?:mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?)|(?:last|next|this) (?:week|weekend|month|year|summer|winter|night|morning|monday|sunday|friday|saturday)|in the (?:morning|afternoon|evening)|at the weekend|(?:a|one|two|three|four|five|\d+) (?:days?|weeks?|months?|years?) ago|in \d{4}|usually|sometimes|normally)$/;
function variants(n){
  const out = new Set([n.replace(/\b(said|told \w+|thought|explained|promised) that\b/g, '$1')]);
  // it's / he's / there's … kann „is“ oder „has“ bedeuten
  const S = /\b(it|he|she|that|there|what|who|where|here|how)'s\b/g;
  if(S.test(n)) [...out].forEach(v => { out.add(v.replace(S, '$1 is')); out.add(v.replace(S, '$1 has')); });
  const w = n.split(' ');
  if(w.length >= 4) for(let k = 1; k <= 4 && k < w.length - 1; k++){
    const head = w.slice(0, k).join(' '), tail = w.slice(-k).join(' ');
    if(TIME.test(head)) out.add(w.slice(k).join(' ') + ' ' + head);
    if(TIME.test(tail)) out.add(tail + ' ' + w.slice(0, -k).join(' '));
  }
  return [...out];
}

export function same(given, alternatives){
  const g = norm(given);
  if(!g) return false;
  const gv = variants(g);
  return alternatives.some(a => { const n = norm(a); return n === g || variants(n).some(v => gv.includes(v)); });
}

// Satz in Text und Lücken zerlegen
export const splitBlanks = s => String(s).split('___');
// Lücken eines Items (eine oder mehrere)
export const blanksOf = it => it.blanks || [it.answers];
