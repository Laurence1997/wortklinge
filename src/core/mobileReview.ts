// 手机复习页 (/m, Lucas 2026-11-28 选方案 1, 游戏设计 三「手机复习页」): the phone never writes the save. Every answer
// there becomes one row in public.review_log; the game on the computer folds the rows it has not seen into the save
// (in id order, at the time they were answered) and remembers the last id in flags.mobileSeq, so a row never counts
// twice. The phone lays its own not-yet-folded rows over the save it read with the same function, so both sides
// show the same thing.

import { answerReview, type Question } from './combat';
import { CAMP } from './campCheck';
import { xpToNext } from './config';
import { isPlaced } from './placement';
import { contextDue } from './srs';
import { addXp, dayKey, type GameState } from './state';
import { WORD_BY_ID } from '../data/words';
import { PREVIEW_KEEP, previewedIds } from './preview';
import { notePhoneAnswer } from './post';
export { isPreviewed, previewedIds } from './preview';

/** clean = right (and the own sentence right or skipped); shaky = right, sentence still wrong after one fix; wrong.
 *  preview = 新词预习 (Lucas 2026-11-30): a word not met yet was studied on the phone. It changes no progress; the game
 *  only remembers it, and the word's first fight then opens with the writing instead of the choice question. */
export type ReviewResult = 'clean' | 'shaky' | 'wrong' | 'preview';

function markPreviewed(s: GameState, id: string): boolean {
  if (!WORD_BY_ID[id] || s.words[id]) return false;
  const ids = previewedIds(s).filter((x) => x !== id);
  ids.push(id);
  s.flags.previewed = ids.slice(-PREVIEW_KEEP).join(',');
  return true;
}

export interface ReviewEvent {
  id: number;
  word: string;
  result: ReviewResult;
  /** When it was answered, in game time (Date.now() + the save's timeOffset). */
  at: number;
}

export interface FoldReport {
  applied: number;
  skipped: number;
  /** 新词预习 rows remembered (not counted in applied). */
  previewed: number;
  right: number;
  wrong: number;
  xp: number;
  levels: number[];
  /** 火种 earned by these answers (1.0.59). */
  embers: number;
  /** Word ids that changed, with what happened (for the log line). */
  lines: Array<{ word: string; ok: boolean; placed: boolean; next: number | null }>;
}

export function mobileSeq(s: GameState): number {
  const v = Number(s.flags.mobileSeq ?? 0);
  return Number.isFinite(v) ? v : 0;
}

/** Was this word still waiting for a 语境复习 / 抽查 at `t`? Rows for words done meanwhile on the computer are skipped. */
export function stillOpen(s: GameState, id: string, t: number): boolean {
  const p = s.words[id];
  return isPlaced(p) || contextDue(p, t);
}

/** Fold one answer into the save at the time it was given. Returns null when the word was no longer open. */
export function applyReviewEvent(s: GameState, ev: ReviewEvent): FoldReport['lines'][number] & { xp: number; levels: number[]; ember: boolean } | null {
  if (ev.result === 'preview') {
    markPreviewed(s, ev.word);
    return null;
  }
  if (!WORD_BY_ID[ev.word] || !stillOpen(s, ev.word, ev.at)) return null;
  const keep = s.timeOffset;
  s.timeOffset = ev.at - Date.now(); // so now(s) inside the rules reads the answer's time, not the merge's
  try {
    const ok = ev.result !== 'wrong';
    const q = { type: 'cloze', review: ev.word } as Question;
    const r = answerReview(s, q, ok, ev.result === 'shaky' ? 'shaky' : 'clean');
    // 1.0.48 (Lucas 2026-12-04): the answer counts in that day's 答对 / 答错 (学习记录, 今日答对), on the day it was given.
    const day = (s.log[dayKey(ev.at)] ??= { minutes: 0, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0 });
    if (ok) day.correct += 1;
    else day.wrong += 1;
    let xp = 0;
    let levels: number[] = [];
    if (ok) {
      xp = Math.max(1, Math.round(xpToNext(s.level) * CAMP.xpShare));
      levels = addXp(s, xp).levels;
    }
    // 火种 (1.0.59): clean phone answers earn embers for the computer's bonfire.
    const ember = notePhoneAnswer(s, ev.at, ok && ev.result === 'clean');
    return { word: ev.word, ok, placed: !!r?.placed, next: r?.next ?? null, xp, levels, ember };
  } finally {
    s.timeOffset = keep;
  }
}

/** Fold every row after flags.mobileSeq (rows may come in any order; ids decide). */
export function foldReviews(s: GameState, events: ReviewEvent[]): FoldReport {
  const seq = mobileSeq(s);
  const rep: FoldReport = { applied: 0, skipped: 0, previewed: 0, right: 0, wrong: 0, xp: 0, levels: [], embers: 0, lines: [] };
  const todo = events.filter((e) => e.id > seq).sort((a, b) => a.id - b.id);
  for (const ev of todo) {
    if (ev.result === 'preview') {
      if (markPreviewed(s, ev.word)) rep.previewed++;
      else rep.skipped++;
      continue;
    }
    const r = applyReviewEvent(s, ev);
    if (!r) rep.skipped++;
    else {
      rep.applied++;
      if (r.ok) rep.right++;
      else rep.wrong++;
      rep.xp += r.xp;
      if (r.ember) rep.embers++;
      rep.levels.push(...r.levels);
      rep.lines.push({ word: r.word, ok: r.ok, placed: r.placed, next: r.next });
    }
  }
  if (todo.length) s.flags.mobileSeq = todo[todo.length - 1].id;
  return rep;
}
