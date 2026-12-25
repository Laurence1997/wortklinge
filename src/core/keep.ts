// 单词记得牢不牢 (1.0.124, Lucas 2026-12-25「推荐」; 游戏设计 七): how many 归名 words are still there after about 2, 7 and
// 30 days. Every review that asks a word cold adds one 对 / 错 to the day's log, on the computer and (folded in, on the
// day it was answered) from the phone. Words written right in passing are left out: only the right ones would be seen.
// When the 30-day share is clearly under 80 % the player may turn on 复习加密 (setDense in src/core/srs.ts), which checks
// 斩杀 words after 7 days too. They give most of the 30-day answers, and nothing else looks at them in between; a word
// missed after 2 or 7 days starts again at 1 day by itself.

import { CONFIG, DAY } from './config';
import { dayKey, now, type GameState } from './state';
import type { WordProgress } from './types';

export const KEEP = {
  /** The three gaps, each with the real distance in days it takes in (from ≤ days < to). */
  gaps: [
    { days: 2, from: 1.5, to: 5 },
    { days: 7, from: 5, to: 15 },
    { days: 30, from: 20, to: 61 },
  ],
  /** Only the last days count, and a gap says nothing before this many answers (with 30, one player in four who really
   *  remembers 80 % would read as under 75 %; with 60, one in eight). */
  windowDays: 90,
  enough: 60,
  good: 0.8,
  low: 0.75,
} as const;

/** One day's counts: 对, 错 for each gap in KEEP.gaps order. */
export type KeepCounts = [number, number, number, number, number, number];

/** When the word was last written right (the start of the gap that set `due`; for a 斩杀 word, its 斩杀 or the extra check
 *  it passed since). */
function lastRight(p: WordProgress): number {
  return p.retired ? p.midCheck || p.retired : p.due - (p.ivl ?? CONFIG.srs.context[0]);
}

/** Count one cold answer on a word. Call it before the answer changes the word's schedule. Only 归名 and retired words
 *  count, and only the first answer of each due date (a miss can be asked again before the schedule moves). */
export function noteKeep(s: GameState, p: WordProgress | undefined, ok: boolean, t = now(s)): void {
  if (!p || p.stage !== 3 || p.placed || p.sure || (p.ctxDone && !p.retired)) return;
  if (p.kept === p.due) return;
  const d = (t - lastRight(p)) / DAY;
  const i = KEEP.gaps.findIndex((g) => d >= g.from && d < g.to);
  p.kept = p.due;
  if (i < 0) return;
  const day = (s.log[dayKey(t)] ??= { minutes: 0, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0 });
  const k = (day.keep ??= [0, 0, 0, 0, 0, 0]);
  k[i * 2 + (ok ? 0 : 1)] += 1;
}

export interface KeepRow {
  days: number;
  right: number;
  asked: number;
  /** Share remembered; null before any answer. */
  share: number | null;
  verdict: 'none' | 'few' | 'good' | 'near' | 'low';
  /** The 30-day row after a switch of 复习加密: the share before it, when it had enough answers. */
  before: number | null;
  /** …and no word has come to its last check under the new rule yet. */
  waiting: boolean;
}

/** The three rows. A switch of 复习加密 only shows in the 30-day row, and only once the words that come up for their last
 *  check have lived under the new rule: 23 days later (30 − 7) that row starts again. */
export function keepRows(s: GameState, t = now(s)): KeepRow[] {
  const from = dayKey(t - KEEP.windowDays * DAY);
  const start = (at: unknown) => (Number(at) ? dayKey(Number(at) + CONFIG.srs.recheck - CONFIG.srs.recheckMid) : '');
  const cut = start(s.flags.srsSwitch);
  const cutBefore = start(s.flags.srsSwitchPrev);
  const cur = [0, 0, 0, 0, 0, 0];
  const old = [0, 0];
  for (const [day, l] of Object.entries(s.log ?? {})) {
    l.keep?.forEach((n, i) => {
      if (i < 4 || day > cut) cur[i] += day >= from ? n : 0;
      else if (day > cutBefore) old[i - 4] += n;
    });
  }
  return KEEP.gaps.map((g, i) => {
    const right = cur[i * 2];
    const asked = right + cur[i * 2 + 1];
    const share = asked ? right / asked : null;
    const last = i === KEEP.gaps.length - 1;
    const was = last ? old[0] + old[1] : 0;
    const verdict = share === null ? 'none' : asked < KEEP.enough ? 'few' : share >= KEEP.good ? 'good' : share < KEEP.low ? 'low' : 'near';
    return { days: g.days, right, asked, share, verdict, before: was >= KEEP.enough ? old[0] / was : null, waiting: last && !!cut && dayKey(t) <= cut };
  });
}
