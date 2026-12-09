// 排行榜 (Lucas 2026-11-25): 每日榜、总榜、语法榜 — study volume only, anyone can hide. The client writes the counters
// into the save (`board`); the server function `leaderboard(kind)` ranks them (supabase/migrations/0005).
// 每日榜 = today's right answers (the day log); 总榜 = 归名 words; 语法榜 = 语法星位 trials + 阶段突破 passed, with the
// grammar accuracy shown (needs 50 grammar answers to be listed). 时长榜 (2026-12-03): 今日时长 / 总时长, active
// minutes counted on the server (play_tick in src/net/cloud.ts), a nudge that pays nothing (升级只看学习表现). 水平榜: CEFR band from confirmed words per band. The learning
// counters are counted here on the client; the server measures them against its own minutes (0011) and, since 0015
// (排行榜防作弊补强, 2026-12-09), also caps bulk, checks CEFR/grammar claims, caps minutes at 600 a day and has a
// ban list (board_ban). A determined player who edits code can still post plausible numbers; the ban list covers that.

import { WORDS } from '../data/words';
import { starsPassed } from './classes';
import { STAGES, stagePassed } from './stages';
import { todayLog, type GameState } from './state';
import type { WordProgress } from './types';

export interface BoardSave {
  /** Berlin calendar day of `daily` (YYYY-MM-DD). */
  day: string;
  daily: number;
  mastered: number;
  trials: number;
  gramOk: number;
  gramN: number;
  hidden: boolean;
  /** 德语水平 (Lucas 2026-12-03): highest CEFR band (0 = none yet, 1 A1 … 4 B2) whose confirmed words reach BOARD.cefrShare. */
  cefr?: number;
  /** 德语水平: share (%) of the next band's words confirmed (100 at B2). */
  cefrPct?: number;
  /** 1.0.26 合理性检查: confirmed words that were never answered in a fight (入学测试 bands confirmed as a whole,
   *  主城筛选): they come in bulk, so the server does not hold them to the per-minute limit. */
  bulk?: number;
}

export const BOARD = {
  gramMin: 50,
  /** Lucas 2026-12-03 (按推荐): a band counts once 70% of its words are confirmed (推定会 does not count). */
  cefrShare: 0.7,
};
export type BoardKind = 'daily' | 'total' | 'gram' | 'dmin' | 'tmin' | 'cefr';
export const BOARD_ZH: Record<BoardKind, string> = { daily: '每日榜', total: '总榜', gram: '语法榜', dmin: '今日时长', tmin: '总时长', cefr: '水平榜' };

/** Game bands follow the level ranges: A1 1–30, A2 31–80, B1 81–120, B2 121–200 (a word's band = its monster level). */
export const CEFR = ['A1', 'A2', 'B1', 'B2'] as const;
export function cefrBand(lvl: number): number {
  return lvl <= 30 ? 0 : lvl <= 80 ? 1 : lvl <= 120 ? 2 : 3;
}
/** 0 → 「A1 之前」, 1 → A1 … 4 → B2. */
export function cefrName(n: number | null | undefined): string {
  return n && n > 0 ? CEFR[Math.min(n, 4) - 1] : 'A1 之前';
}

let bandTotals: number[] | null = null;

/** A word you have shown you know: 归名 or retired. 推定会 (entry test, not yet checked) does not count. */
export function confirmed(p: WordProgress): boolean {
  return !!p.retired || (p.stage === 3 && !p.placed);
}

export interface CefrStat {
  level: number;
  /** % of the next band confirmed (100 at B2). */
  nextPct: number;
  /** Per band A1…B2: confirmed words and band size. */
  bands: Array<{ name: string; ok: number; all: number }>;
}

/** 德语水平: which words you have shown you know. 归名 (stage 3) or retired counts; 推定会 from the entry test does
 *  not, until a fight, spot check or 鉴词 confirms it. */
export function cefrStat(s: GameState): CefrStat {
  if (!bandTotals) {
    bandTotals = [0, 0, 0, 0];
    for (const w of WORDS) if (w.lvl <= 200) bandTotals[cefrBand(w.lvl)]++;
  }
  const ok = [0, 0, 0, 0];
  for (const w of WORDS) {
    const p = s.words[w.id];
    if (!p || w.lvl > 200) continue;
    if (confirmed(p)) ok[cefrBand(w.lvl)]++;
  }
  let level = 0;
  for (let i = 0; i < 4; i++) if (bandTotals[i] && ok[i] / bandTotals[i] >= BOARD.cefrShare) level = i + 1;
  const nextPct = level >= 4 ? 100 : Math.floor((100 * ok[level]) / Math.max(1, bandTotals[level]));
  return { level, nextPct, bands: CEFR.map((name, i) => ({ name, ok: ok[i], all: bandTotals![i] })) };
}

export function berlinDay(t = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
}

/** A grammar question was answered (语法榜 accuracy). */
export function noteGram(s: GameState, ok: boolean): void {
  const b = (s.board ??= emptyBoard());
  b.gramN += 1;
  if (ok) b.gramOk += 1;
}

function emptyBoard(): BoardSave {
  return { day: berlinDay(), daily: 0, mastered: 0, trials: 0, gramOk: 0, gramN: 0, hidden: false };
}

/** Refresh the derived counters before a save goes up. */
export function stampBoard(s: GameState): BoardSave {
  const b = (s.board ??= emptyBoard());
  b.day = berlinDay();
  b.daily = todayLog(s).correct;
  // 2026-12-03 (Lucas 按推荐): 推定会 no longer counts; only words you have shown you know.
  b.mastered = Object.values(s.words).filter(confirmed).length;
  b.bulk = Object.values(s.words).filter((p) => confirmed(p) && !(p.write ?? 0) && !p.correct).length;
  b.trials = starsPassed(s).length + STAGES.filter((x) => stagePassed(s.flags, x.stage)).length;
  b.hidden = !!s.settings.hideBoard;
  const c = cefrStat(s);
  b.cefr = c.level;
  b.cefrPct = c.nextPct;
  return b;
}

/** 排行榜改版 (1.0.45): your own numbers for the pinned「你」card when you are not in the fetched rows (hidden, below
 *  the server's limit, or nothing yet today). Same counting as stampBoard; the time numbers come from the day log,
 *  so they can differ a little from the server-timed minutes. Writes nothing. */
export function localBoard(s: GameState): Record<BoardKind, { score: number; extra: number }> {
  const today = todayLog(s);
  let tmin = 0;
  for (const l of Object.values(s.log ?? {})) tmin += l.minutes ?? 0;
  const gramN = s.board?.gramN ?? 0;
  const c = cefrStat(s);
  return {
    daily: { score: today.correct, extra: 0 },
    total: { score: Object.values(s.words).filter(confirmed).length, extra: s.level },
    gram: { score: starsPassed(s).length + STAGES.filter((x) => stagePassed(s.flags, x.stage)).length, extra: gramN ? Math.round((100 * (s.board?.gramOk ?? 0)) / gramN) : 0 },
    dmin: { score: today.minutes ?? 0, extra: 0 },
    tmin: { score: tmin, extra: 0 },
    cefr: { score: c.level, extra: c.nextPct },
  };
}
