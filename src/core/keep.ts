// 单词记得牢不牢 (1.0.124, Lucas 2026-12-25「推荐」; 游戏设计 七): how many 归名 words are still there after about 2, 7 and
// 30 days. Every review that asks a word cold adds one 对 / 错 to the day's log, on the computer and (folded in, on the
// day it was answered) from the phone. Words written right in passing are left out: only the right ones would be seen.
// When a share is clearly under 80 % the player may turn on 复习加密 (flags.srsDense), which src/core/srs.ts follows.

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
  /** Only the last days count, and a gap says nothing before this many answers. */
  windowDays: 90,
  enough: 30,
  good: 0.8,
  low: 0.75,
  /** 复习加密: words already past their new date come back at most this many a day. */
  pullPerDay: 10,
} as const;

/** One day's counts: 对, 错 for each gap in KEEP.gaps order. */
export type KeepCounts = [number, number, number, number, number, number];

/** When the word was last written right (the start of the gap that set `due`; for a 斩杀 word, when it retired). */
function lastRight(p: WordProgress): number {
  return p.retired ?? p.due - (p.ivl ?? CONFIG.srs.context[0]);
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
  /** The share before the last switch of 复习加密, when it had enough answers. */
  before: number | null;
}

/** The three rows. After a switch of 复习加密 they start again, from the day after it. */
export function keepRows(s: GameState, t = now(s)): KeepRow[] {
  const from = dayKey(t - KEEP.windowDays * DAY);
  const cut = String(s.flags.srsSwitch ?? '');
  const cur = [0, 0, 0, 0, 0, 0];
  const old = [0, 0, 0, 0, 0, 0];
  for (const [day, l] of Object.entries(s.log ?? {})) {
    if (!l.keep) continue;
    if (cut && day <= cut) l.keep.forEach((n, i) => (old[i] += n));
    else if (day >= from) l.keep.forEach((n, i) => (cur[i] += n));
  }
  return KEEP.gaps.map((g, i) => {
    const right = cur[i * 2];
    const asked = right + cur[i * 2 + 1];
    const share = asked ? right / asked : null;
    const was = old[i * 2] + old[i * 2 + 1];
    const verdict = share === null ? 'none' : asked < KEEP.enough ? 'few' : share >= KEEP.good ? 'good' : share < KEEP.low ? 'low' : 'near';
    return { days: g.days, right, asked, share, verdict, before: was >= KEEP.enough ? old[i * 2] / was : null };
  });
}

/** 复习加密 is on. */
export function isDense(s: GameState): boolean {
  return !!s.flags.srsDense;
}

/** Turn 复习加密 on or off. On: words waiting for the 7- or 30-day review (or a long adaptive gap) come forward to the
 *  denser step, never later than planned; those already past it are spread over the next days. Off: every word keeps its
 *  date and goes on with the normal steps. Returns how many words were brought forward. */
export function setDense(s: GameState, on: boolean, t = now(s)): number {
  if (on === isDense(s)) return 0;
  s.flags.srsDense = on;
  // Switched back on the same day: nothing was measured in between, so the numbers go on as before.
  const today = dayKey(t);
  if (s.flags.srsSwitch === today) s.flags.srsSwitch = s.flags.srsSwitchPrev ?? '';
  else {
    s.flags.srsSwitchPrev = s.flags.srsSwitch ?? '';
    s.flags.srsSwitch = today;
  }
  if (!on) return 0;
  const { cleanLadder: L, denseLadder: D, adaptive: a } = CONFIG.srs;
  const late: Array<{ p: WordProgress; last: number }> = [];
  let moved = 0;
  const put = (p: WordProgress, last: number, due: number) => {
    if (due >= p.due) return;
    p.due = due;
    p.ivl = due - last;
    if (p.fix !== undefined) p.fix = baseStep(p.ivl);
    moved++;
  };
  for (const p of Object.values(s.words)) {
    if (p.stage !== 3 || p.retired || p.ctxDone || p.placed || p.due <= t || !p.ivl) continue;
    const last = p.due - p.ivl;
    let gap: number;
    if (p.fix !== undefined) {
      if (!p.fix || p.ivl !== L[p.fix]) continue; // the first step stays; a step between is dense already
      gap = D.find((x) => x > L[p.fix! - 1])!;
    } else {
      if (p.ivl <= a.oneSlip) continue;
      gap = Math.max(a.oneSlip, (p.ivl * a.dense) / a.clean);
    }
    if (last + gap > t) put(p, last, last + gap);
    else late.push({ p, last });
  }
  late.sort((x, y) => x.p.due - y.p.due).forEach((x, i) => put(x.p, x.last, t + Math.floor(i / KEEP.pullPerDay) * DAY));
  return moved;
}

/** The step of the 2 / 7 / 30-day ladder a gap stands on (the last one not longer than it). */
export function baseStep(ivl: number): number {
  let n = 0;
  CONFIG.srs.cleanLadder.forEach((x, i) => { if (ivl >= x) n = i; });
  return n;
}
