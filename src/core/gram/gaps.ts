// 语法补全 7 (Lucas 2026-12-10, 游戏设计「语法补全」): the twelve new grammar entries' questions, from the hand-written
// banks in src/data/grammar/gaps.ts. An item is asked on the monsters of the words it names; the option order is
// shuffled each time so the right answer is never in a fixed place.

import { shuffle, type Rng } from '../rng';
import type { Word } from '../types';
import type { GramTask } from './task';
import { GAP_BANKS, type GapItem, type GapSys } from '../../data/grammar/gaps';

export const GAP_SYSTEMS = Object.keys(GAP_BANKS) as GapSys[];

/** Opening levels, merged into GRAM_LV. */
export const GAP_LV = Object.fromEntries(GAP_SYSTEMS.map((sys) => [sys, GAP_BANKS[sys].lv])) as Record<GapSys, number>;

/** Per system: word (w.de) → the items hung on it. */
const BY_WORD = new Map<GapSys, Map<string, GapItem[]>>(
  GAP_SYSTEMS.map((sys) => {
    const m = new Map<string, GapItem[]>();
    for (const it of GAP_BANKS[sys].items) for (const k of it.keys) m.set(k, [...(m.get(k) ?? []), it]);
    return [sys, m];
  }),
);

/** The task of one item, options in the bank's order (answer first). */
export function gapTask(sys: GapSys, it: GapItem, wordId?: string): GramTask {
  const b = GAP_BANKS[sys];
  const whole = !it.focus;
  return {
    sys,
    prompt: whole ? b.prompt : `${b.prompt}${it.hint ? `（${it.hint}）` : ''} · ${it.zh}`,
    focus: whole ? it.zh : it.focus!,
    answer: it.ans,
    options: it.wrong ? [it.ans, ...it.wrong] : undefined,
    tier: it.wrong ? 0 : 1,
    rule: b.rule,
    full: whole ? it.ans : it.focus!.replace('___', it.ans),
    zh: it.zh,
    wordId,
  };
}

/** Every task this system can ask on this word (tests, the dev panel). */
export function allGapTasks(w: Word, sys: GapSys): GramTask[] {
  return (BY_WORD.get(sys)?.get(w.de) ?? []).map((it) => gapTask(sys, it, w.id));
}

/** One task on this word, options shuffled; null when no item hangs on it. */
export function gapTaskOn(sys: GapSys, w: Word, rng: Rng): GramTask | null {
  const xs = BY_WORD.get(sys)?.get(w.de) ?? [];
  if (!xs.length) return null;
  const t = gapTask(sys, xs[Math.floor(rng() * xs.length)], w.id);
  return t.options ? { ...t, options: shuffle(rng, [...t.options]) } : t;
}
