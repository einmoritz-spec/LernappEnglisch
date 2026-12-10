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

export function norm(s){
  let t = String(s ?? '').toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/[“”„"]/g, '')
    .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not')
    .replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
    .replace(/[.,!?;:()…–—]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.split(' ').map(w => SPELLING[w] || w).join(' ');
}

export function same(given, alternatives){
  const g = norm(given);
  if(!g) return false;
  return alternatives.some(a => norm(a) === g);
}

// Satz in Text und Lücken zerlegen
export const splitBlanks = s => String(s).split('___');
// Lücken eines Items (eine oder mehrere)
export const blanksOf = it => it.blanks || [it.answers];
