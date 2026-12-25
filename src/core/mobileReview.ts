// 手机复习页 (/m, Lucas 2026-11-28 选方案 1, 游戏设计 三「手机复习页」): the phone never writes the save. Every answer
// there becomes one row in public.review_log; the game on the computer folds the rows it has not seen into the save
// (in id order, at the time they were answered) and remembers the last id in flags.mobileSeq, so a row never counts
// twice. The phone lays its own not-yet-folded rows over the save it read with the same function, so both sides
// show the same thing.

import { answerReview, type Question } from './combat';
import { CAMP } from './campCheck';
import { xpToNext } from './config';
import { noteKeep } from './keep';
import { isPlaced, placedPick } from './placement';
import { contextDue, contextFail, failVerify, retire, reviewMon, setGuiming, verifyOf } from './srs';
import { addXp, dayKey, type GameState } from './state';
import type { Rng } from './rng';
import { WORD_BY_ID } from '../data/words';
import { PREVIEW_KEEP, previewedIds } from './preview';
import { notePhoneAnswer, notePhoneSet } from './post';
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
  /** 「今天这一组」 finished on the phone (1.0.67): each one may bring an ember. */
  sets: number;
  /** Word ids that changed, with what happened (for the log line). */
  lines: Array<{ word: string; ok: boolean; placed: boolean; next: number | null; kind: PhoneKind }>;
}

/** 「今天这一组」 done (1.0.67): a review_log row with this word and result 'preview'. It is no answer: older games skip it
 *  (no such word), the boards only count clean / shaky. The game turns it into an ember. */
export const SET_MARK = '#set';

/** What a word is waiting for on the phone (1.0.67, Lucas 2026-12-09 按推荐 2). The phone asks it and the computer
 *  folds the answer with this same function, at the answer's time, so the row itself needs no kind.
 *  placed = 推定会 spot check · pend = 「明天再写一次确认」 from an earlier day · recheck = the 30-day 回响 check ·
 *  due = 语境复习 · relearn = 复发 (a relapsed 半名 word, or a 归名 word 2 gaps overdue), from the day after it was last seen. */
export type PhoneKind = 'placed' | 'pend' | 'recheck' | 'due' | 'relearn';

export function phoneKind(s: GameState, id: string, t: number): PhoneKind | null {
  const p = s.words[id];
  if (!p || !WORD_BY_ID[id]) return null;
  if (isPlaced(p)) return 'placed';
  const v = verifyOf(p, t);
  if (v) return v;
  if (contextDue(p, t)) return 'due';
  if (!p.artHalf && reviewMon(p, t) && dayKey(p.lastSeen ?? 0) !== dayKey(t)) return 'relearn';
  return null;
}

/** Words the phone can ask now (not 推定会): 语境复习 most overdue first, then 复发, then the checks. */
export function phoneOpenWords(s: GameState, t: number): string[] {
  const order: Record<string, number> = { due: 0, relearn: 1, pend: 2, recheck: 3 };
  return Object.keys(s.words)
    .map((id) => ({ id, k: phoneKind(s, id, t) }))
    .filter((x): x is { id: string; k: PhoneKind } => !!x.k && x.k !== 'placed')
    .sort((a, b) => order[a.k] - order[b.k] || (s.words[a.id].due ?? 0) - (s.words[b.id].due ?? 0))
    .map((x) => x.id);
}

/** A round of review questions: the open words, then 推定会 spot checks to fill it. */
export function pickPhoneRound(s: GameState, rng: Rng, t: number, n = CAMP.round): string[] {
  const ids = phoneOpenWords(s, t).slice(0, n);
  const taken = new Set(ids);
  while (ids.length < n) {
    const id = placedPick(s, rng, taken);
    if (!id) break;
    ids.push(id);
    taken.add(id);
  }
  return ids;
}

export function mobileSeq(s: GameState): number {
  const v = Number(s.flags.mobileSeq ?? 0);
  return Number.isFinite(v) ? v : 0;
}

/** Phone answers from before this time are not this character's (1.0.107): they were given on an earlier character of the
 *  account, or before another account's save was imported (flags.phoneFrom). A new character starts with mobileSeq 0, so
 *  without this every old row was folded into it. */
export function phoneFrom(s: GameState): number {
  return Math.max(Number(s.createdAt) || 0, Number(s.flags.phoneFrom) || 0);
}

/** Was this word still waiting for the phone at `t`? Rows for words done meanwhile on the computer are skipped. */
export function stillOpen(s: GameState, id: string, t: number): boolean {
  return phoneKind(s, id, t) !== null;
}

/** Fold one answer into the save at the time it was given. Returns null when the word was no longer open (or the answer
 *  is not this character's). */
export function applyReviewEvent(s: GameState, ev: ReviewEvent): FoldReport['lines'][number] & { xp: number; levels: number[] } | null {
  if (ev.at < phoneFrom(s)) return null;
  if (ev.word === SET_MARK) {
    notePhoneSet(s, ev.at);
    return null;
  }
  if (ev.result === 'preview') {
    markPreviewed(s, ev.word);
    return null;
  }
  const kind = phoneKind(s, ev.word, ev.at);
  if (!kind) return null;
  const keep = s.timeOffset;
  s.timeOffset = ev.at - Date.now(); // so now(s) inside the rules reads the answer's time, not the merge's
  try {
    const ok = ev.result !== 'wrong';
    const r = kind === 'placed' || kind === 'due' ? answerReview(s, { type: 'cloze', review: ev.word } as Question, ok, ev.result === 'shaky' ? 'shaky' : 'clean') : phoneCheck(s, ev.word, kind, ok, ev.at);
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
    notePhoneAnswer(s);
    return { word: ev.word, ok, placed: !!r?.placed, next: r?.next ?? null, xp, levels, kind };
  } finally {
    s.timeOffset = keep;
  }
}

/** 待确认 / 回响 / 复发 answered on the phone (1.0.67): the same outcome as in the field. 待确认 and 回响 are the
 *  verification (written right = 斩杀, wrong = back to the reviews; a failed 回响 relapses); 复发 written right in a
 *  sentence is the 归名一击 of a review monster (归名 again, restarting the adaptive gaps), wrong stays 复发. */
function phoneCheck(s: GameState, id: string, kind: 'pend' | 'recheck' | 'relearn', ok: boolean, t: number): { placed: boolean; next: number | null } {
  const w = WORD_BY_ID[id];
  const p = s.words[id];
  if (kind !== 'pend') noteKeep(s, p, ok, t);
  if (ok) p.correct += 1;
  else p.wrong += 1;
  p.lastSeen = t;
  if (kind === 'relearn') {
    if (!ok) {
      contextFail(s, w, t);
      return { placed: false, next: null };
    }
    if (!p.gap) p.relapse += 1;
    delete p.gap;
    setGuiming(p, t, false, true);
    return { placed: false, next: p.ivl ?? null };
  }
  if (ok) retire(s, w, t);
  else failVerify(s, w, t);
  return { placed: false, next: null };
}

/** Fold every row after flags.mobileSeq (rows may come in any order; ids decide). */
export function foldReviews(s: GameState, events: ReviewEvent[]): FoldReport {
  const seq = mobileSeq(s);
  const rep: FoldReport = { applied: 0, skipped: 0, previewed: 0, right: 0, wrong: 0, xp: 0, levels: [], embers: 0, sets: 0, lines: [] };
  const todo = events.filter((e) => e.id > seq).sort((a, b) => a.id - b.id);
  for (const ev of todo) {
    if (ev.at < phoneFrom(s)) {
      rep.skipped++;
      continue;
    }
    if (ev.word === SET_MARK) {
      rep.sets++;
      if (notePhoneSet(s, ev.at)) rep.embers++;
      continue;
    }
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
      rep.levels.push(...r.levels);
      rep.lines.push({ word: r.word, ok: r.ok, placed: r.placed, next: r.next, kind: r.kind });
    }
  }
  if (todo.length) s.flags.mobileSeq = todo[todo.length - 1].id;
  return rep;
}
