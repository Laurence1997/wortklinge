// Claude 复查屏蔽表 (1.0.50, 语法体检 选 2): every grammar question the generators can make was read once by Claude
// (scripts/claude-review/gram_review.py); the ones that read badly (unnatural German, a meaning the Chinese doesn't
// match, more than one right answer) are listed in data/grammar/gramBlock.ts by key and never asked. Since 1.0.110 the
// ones found later go into data/grammar/gramBlock2.ts, each with its reason.

import { GRAM_BLOCK } from '../../data/grammar/gramBlock';
import { GRAM_BLOCK2 } from '../../data/grammar/gramBlock2';
import { finiteSet } from '../finite';
import { normalize } from '../grading';
import type { GramTask } from './task';

/** FNV-1a 32-bit, hex: short and stable across runs (the review script writes the same keys). */
export function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** The key of a task: its grammar, the sentence it asks about and the answer. */
export function gramTaskKey(t: Pick<GramTask, 'sys' | 'full' | 'focus' | 'answer'>): string {
  return fnv(`${t.sys}|${t.full ?? t.focus}|${t.answer}`);
}

/** The verb form or the ending to write stands in the same sentence once more (Eine neue Sprache … eine ___ Kultur; Sie ___ die
 *  Treppe hoch. Sie ging …): it could be copied (1.0.122). */
export function saysItself(t: Pick<GramTask, 'sys' | 'focus' | 'answer'>): boolean {
  const flat = (x: string) => normalize(x).replace(/[^\p{L}]+/gu, ' ').trim();
  const a = flat(t.answer);
  if (!a || !t.focus.includes('___') || !(t.sys === 'adj' || t.sys === 'k2' || t.sys === 'compare' || finiteSet().has(t.answer.toLowerCase()))) return false;
  return ` ${flat(t.focus.replace(/（[^）]*）/g, ' ').replace(/_+/g, ' '))} `.includes(` ${a} `);
}

export function gramBlocked(t: GramTask): boolean {
  const key = gramTaskKey(t);
  return GRAM_BLOCK.has(key) || GRAM_BLOCK2.has(key) || saysItself(t);
}
