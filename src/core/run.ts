// 一趟出门 = 一局 (游戏性评估 2026-12-09, Lucas 按推荐): fights won in a row since the last bonfire rest
// (or since the last death) build a 连斩 streak. It raises XP and gold, and makes a wrong answer hurt a little more:
// the longer you stay out, the more you stand to bank — and to lose (the unbanked gold goes on the echo, 1.0.66).
// Answering right costs no HP in turn-based fights (combat.ts), so how long a trip lasts is decided by your mistakes.

import type { GameState } from './state';

export const RUN = {
  /** Per fight won in a row: XP and gold +1%, and a wrong answer's hit +1%. */
  perWin: 0.01,
  /** At most +20% (20 fights in a row). */
  cap: 0.2,
  /** Shown on the HUD from this many wins in a row. */
  showFrom: 2,
};

/** Fights won in a row on this trip. */
export function runWins(s: Pick<GameState, 'flags'>): number {
  const v = s.flags.runWins;
  return typeof v === 'number' ? v : 0;
}

/** The streak bonus: 0 … 0.3. */
export function runBonus(s: Pick<GameState, 'flags'>): number {
  return Math.min(RUN.cap, RUN.perWin * runWins(s));
}

/** XP and gold multiplier of the current streak. */
export function runMult(s: Pick<GameState, 'flags'>): number {
  return 1 + runBonus(s);
}

/** A field fight won: the streak grows. */
export function runWin(s: Pick<GameState, 'flags'>): void {
  s.flags.runWins = runWins(s) + 1;
}

/** A death, or a bonfire rest (it banks the trip): the trip ends. Returns the streak it had. */
export function runEnd(s: Pick<GameState, 'flags'>): number {
  const n = runWins(s);
  s.flags.runWins = 0;
  return n;
}
