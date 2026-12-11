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
import { generator } from './generator.js';
import { fftrainer } from './fftrainer.js';
import { adjtrainer } from './adjtrainer.js';
import { irrtrainer } from './irrtrainer.js';

export const FORMATS = { sentences, gaptext, mc, truefalse, mcreason, match, order, anagram, free, deen, sort, speed, dictation, minpairs, verbtable, spot, dialog, generator, fftrainer, adjtrainer, irrtrainer };

export function renderSet(format, set, ctx){
  const fn = FORMATS[format];
  if(!fn) throw new Error('Unbekanntes Übungsformat: ' + format);
  return fn(set, ctx);
}
