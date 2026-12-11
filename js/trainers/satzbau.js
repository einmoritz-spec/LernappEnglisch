// Satzbau-Trainer: Wörter in die richtige Reihenfolge bringen (Sätze kommen aus dem Zeiten-Generator)
import { trainer } from '../ex/trainer.js';
import { tenseTask, TENSES } from '../gen.js';

const GROUPS = { gegenwart: ['simple-present', 'present-progressive', 'present-perfect', 'present-perfect-progressive'],
  vergangenheit: ['simple-past', 'past-progressive', 'past-perfect'], zukunft: ['will-future', 'going-to'] };
const NAMES = /^(I|Tom|Emma|Jonas|Mia|Grandpa|Mrs|Mr|Lisa|Ben|Mum|Dad|London|New|York|Spain|English|Germany|Leipzig|Christmas)$/;

function make(f, recent){
  for(let i = 0; i < 30; i++){
    const tenses = f.zeiten.flatMap(z => GROUPS[z]);
    const t = tenseTask({ tenses, kinds: f.satzart, level: f.laenge === 'lang' ? 3 : 2, recent });
    // Lösung einsetzen, Hinweise und Markierungen entfernen
    let k = 0;
    let s = t.sentence.replace(/___(\s*\([^)]*\))?/g, () => t.blanks[k++][0]).replace(/\[|\]/g, '').replace(/\s+/g, ' ').trim();
    if(/[–—]/.test(s) || /\. /.test(s)) continue;   // Sätze mit Einschub sind zum Bauen ungeeignet
    const end = (s.match(/[.?!]$/) || [''])[0];
    s = s.slice(0, s.length - end.length);
    const tokens = s.split(' ');
    if(f.laenge === 'kurz' && tokens.length > 8) continue;
    if(tokens.length < 4 || tokens.length > 16) continue;
    if(!/^I('|$)/.test(tokens[0]) && !NAMES.test(tokens[0].replace(/[,']/g, ''))) tokens[0] = tokens[0].charAt(0).toLowerCase() + tokens[0].slice(1);
    const answer = s;
    if(recent.includes(answer)) continue;
    return { type: 'order', tokens, answer, end, badge: t.tense, info: `${t.tense} – ${t.why}`, topic: t.topic, key: answer };
  }
  return null;
}

export const satzbautrainer = trainer({
  key: 'tr_satzbau',
  filters: [
    { id: 'satzart', label: 'Satzart', kind: 'multi', options: [['aff', 'Aussage'], ['neg', 'Verneinung'], ['q', 'Frage']], allLabel: 'alle Satzarten' },
    { id: 'zeiten', label: 'Zeiten', kind: 'multi', options: [['gegenwart', 'Gegenwart'], ['vergangenheit', 'Vergangenheit'], ['zukunft', 'Zukunft']], allLabel: 'alle Zeiten' },
    { id: 'laenge', label: 'Länge', kind: 'one', options: [['kurz', 'kurz'], ['mittel', 'mittel'], ['lang', 'lang (zwei Satzteile)']] }
  ],
  defaults: k => ({ satzart: ['aff', 'neg', 'q'], zeiten: k && k < 6 ? ['gegenwart', 'vergangenheit'] : ['gegenwart', 'vergangenheit', 'zukunft'], laenge: k && k < 7 ? 'kurz' : 'mittel' }),
  make,
  rule: t => t.topic ? `#/grammatik/zeiten/${t.topic}` : null
});
export { TENSES };
