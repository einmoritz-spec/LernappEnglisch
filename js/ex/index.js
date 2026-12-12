// Welches Format wird von welcher Funktion dargestellt?
import { sentences, gaptext } from './blanks.js';
import { mc, truefalse, mcreason } from './choice.js';
import { match } from './match.js';
import { order, anagram } from './tokens.js';
import { free, deen } from './free.js';
import { sort } from './sort.js';
import { speed } from './speed.js';
import { dictation, minpairs } from './audio.js';
import { verbtable } from './verbtable.js';
import { spot } from './spot.js';
import { dialog } from './dialog.js';
import { sequence } from './sequence.js';
import { generator } from './generator.js';
import { fftrainer } from './fftrainer.js';
import { adjtrainer } from './adjtrainer.js';
import { irrtrainer } from './irrtrainer.js';
import { satzbautrainer } from '../trainers/satzbau.js';
import { passivtrainer } from '../trainers/passiv.js';
import { reportedtrainer } from '../trainers/reported.js';
import { modaltrainer } from '../trainers/modal.js';
import { tagstrainer } from '../trainers/tags.js';
import { praeptrainer } from '../trainers/praep.js';
import { vokabeltrainer } from '../trainers/vokabel.js';

export const FORMATS = { sentences, gaptext, mc, truefalse, mcreason, match, order, anagram, free, deen, sort, speed, dictation, minpairs, verbtable, spot, dialog, sequence, generator, fftrainer, adjtrainer, irrtrainer, satzbautrainer, passivtrainer, reportedtrainer, modaltrainer, tagstrainer, praeptrainer, vokabeltrainer };

export function renderSet(format, set, ctx){
  const fn = FORMATS[format];
  if(!fn) throw new Error('Unbekanntes Übungsformat: ' + format);
  return fn(set, ctx);
}
