// Claude 复查屏蔽表 (1.0.50, 语法体检 选 2): every grammar question the generators can make was read once by Claude
// (scripts/claude-review/gram_review.py); the ones that read badly (unnatural German, a meaning the Chinese doesn't
// match, more than one right answer) are listed in data/grammar/gramBlock.ts by key and never asked. Since 1.0.110 the
// ones found later go into data/grammar/gramBlock2.ts, each with its reason.

import { GRAM_BLOCK } from '../../data/grammar/gramBlock';
import { GRAM_BLOCK2 } from '../../data/grammar/gramBlock2';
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

export function gramBlocked(t: GramTask): boolean {
  const key = gramTaskKey(t);
  return GRAM_BLOCK.has(key) || GRAM_BLOCK2.has(key);
}
