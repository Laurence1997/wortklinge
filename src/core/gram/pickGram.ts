// 按需出语法 (1.0.50, Lucas 2026-12-04 语法体检 选 1). Before, the grammar asked on a monster was drawn evenly from
// whatever its sentences could show, so mein / kein (on ~2500 nouns) were four in ten grammar questions and 可分动词、
// mir / dir under one in a hundred, and a grammar answered wrong came no more often than one answered right.
// Now every grammar keeps right / asked / when last asked on the save (s.gram.stat), and its weight is
//   weak (low accuracy, up to ×4) × stale (long unseen, up to ×3) × new (first few questions ×2) × mastered-common (×0.3).
// All values 暂定.

import type { GameState } from '../state';
import type { GramSys } from './task';

export const PICK = {
  /** Accuracy at or above this is not weak. */
  goodAcc: 0.85,
  /** Weight added at 0 % accuracy (linear down to goodAcc). */
  weakMax: 4,
  /** Grammar questions since the last one of this grammar for the full stale bonus. */
  staleAfter: 30,
  staleMax: 3,
  /** The first questions of a grammar. */
  freshN: 5,
  freshMult: 2,
  /** mein / kein / 冠词后缀 / 形容词词尾 hang on almost every noun: once mastered they step back. */
  common: ['mein', 'kein', 'artSuffix', 'adj'] as GramSys[],
  commonAfter: 10,
  commonAcc: 0.8,
  commonMult: 0.3,
  /** Shown in 学习记录 as weak: at least this many answers and accuracy below goodAcc. */
  weakMinN: 5,
};

/** [right, asked, seq of the last one]. */
export type GramStat = [number, number, number];

export function noteGram(s: GameState, sys: GramSys, ok: boolean): void {
  s.gram ??= {};
  s.gram.seq = (s.gram.seq ?? 0) + 1;
  s.gram.stat ??= {};
  const [r, n] = s.gram.stat[sys] ?? [0, 0, 0];
  s.gram.stat[sys] = [r + (ok ? 1 : 0), n + 1, s.gram.seq];
}

/** Smoothed accuracy (one right and one wrong assumed), so a single answer doesn't swing it. */
export function gramAcc(st: GramStat | undefined): number {
  const [r, n] = st ?? [0, 0, 0];
  return (r + 1) / (n + 2);
}

export function gramWeight(s: GameState, sys: GramSys): number {
  const st = s.gram?.stat?.[sys];
  const [, n, last] = st ?? [0, 0, 0];
  const acc = gramAcc(st);
  const seq = s.gram?.seq ?? 0;
  const weak = 1 + (PICK.weakMax * Math.max(0, PICK.goodAcc - acc)) / PICK.goodAcc;
  const stale = n ? Math.min(PICK.staleMax, 1 + (seq - last) / PICK.staleAfter) : PICK.staleMax;
  const fresh = n < PICK.freshN ? PICK.freshMult : 1;
  const common = PICK.common.includes(sys) && n >= PICK.commonAfter && acc >= PICK.commonAcc ? PICK.commonMult : 1;
  return weak * stale * fresh * common;
}

/** The weakest grammars (学习记录): answered at least weakMinN times, accuracy below goodAcc, worst first. */
export function weakGrams(s: GameState, max = 3): Array<{ sys: GramSys; right: number; asked: number }> {
  return Object.entries(s.gram?.stat ?? {})
    .filter(([, st]) => st[1] >= PICK.weakMinN && st[0] / st[1] < PICK.goodAcc)
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])
    .slice(0, max)
    .map(([sys, st]) => ({ sys: sys as GramSys, right: st[0], asked: st[1] }));
}
