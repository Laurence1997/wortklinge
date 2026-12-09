// 信使和火种 (游戏设计 十一「留存改版」, Lucas 2026-12-09 按推荐, 1.0.59).
//
// 信使: the 失语者的遗书 no longer lie in scenes. Each game day (04:00) the courier brings one letter: the next one in
// region / number order that this player may see (letterVisible). Days without a visit are kept: unread letters in
// the bag plus the ones still owed are at most POST.cap, so nothing is "missed". Finishing all three 今日三件事 brings
// one more (once a day); an ember can bring one early. Reading gives no XP (it never gates progress).
//
// 火种: clean answers on the phone review page (/m) earn embers: one per POST.emberEvery, at most POST.emberPerDay a
// day (the cap only limits the reward, never the reviewing). They are counted when the computer folds the phone rows
// (applyReviewEvent), so the phone, which lays its own queue over the save, shows the same number. At a bonfire an
// ember buys an iron chest or an early letter. At most POST.emberMax are kept.

import { LETTERS } from '../data/letters';
import { isRead, letterVisible, type Letter } from './letters';
import { dayKey, now, type GameState } from './state';

export const POST = {
  /** Unread letters in the bag + letters still owed. */
  cap: 3,
  /** Clean phone answers per ember. */
  emberEvery: 8,
  emberPerDay: 3,
  emberMax: 9,
};

export interface PostSave {
  /** Game day of the last delivery check. */
  day: string;
  /** Letters owed (days the courier came while nothing could be delivered, or the bag was full). */
  owed: number;
  /** Delivered, not read yet (oldest first). */
  inbox: string[];
  /** Embers kept. */
  embers: number;
  /** Phone ember counting: the day, clean answers that day, embers earned that day. */
  eDay: string;
  eClean: number;
  eGot: number;
  /** Day the 三件事 bonus letter was given. */
  bonusDay?: string;
  /** Phone answers / embers since the last 「今天」 card (what the card reports). */
  phoneN: number;
  phoneEmbers: number;
}

export function postSave(s: GameState): PostSave {
  return (s.post ??= { day: '', owed: 0, inbox: [], embers: 0, eDay: '', eClean: 0, eGot: 0, phoneN: 0, phoneEmbers: 0 });
}

const dayNo = (k: string): number => {
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(k);
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86_400_000) : 0;
};

/** The next letter the courier would bring (in order, visible, not read, not in the bag). */
export function nextLetter(s: GameState): Letter | null {
  const bag = new Set(s.post?.inbox ?? []);
  const list = LETTERS.filter((l) => !isRead(s, l.id) && !bag.has(l.id) && letterVisible(s, l)).sort((a, b) => a.region - b.region || a.n - b.n);
  return list[0] ?? null;
}

/** Any letter this player can see at all (read or not): before that the post says nothing about letters. */
export function postOpen(s: GameState): boolean {
  return LETTERS.some((l) => letterVisible(s, l));
}

function deliverOne(s: GameState): Letter | null {
  const l = nextLetter(s);
  if (!l) return null;
  postSave(s).inbox.push(l.id);
  return l;
}

/** Move owed letters into the bag while there is room and something to send. */
function flush(s: GameState): Letter[] {
  const p = postSave(s);
  const got: Letter[] = [];
  while (p.owed > 0 && p.inbox.length < POST.cap) {
    const l = deliverOne(s);
    if (!l) break;
    p.owed -= 1;
    got.push(l);
  }
  return got;
}

/**
 * The courier's daily visit: on a new game day, one letter per day since the last visit is owed (bag + owed ≤ cap),
 * then as many as fit are delivered. Returns the letters that arrived now.
 */
export function checkPost(s: GameState, t = now(s)): Letter[] {
  const p = postSave(s);
  const day = dayKey(t);
  if (p.day !== day) {
    const days = p.day ? Math.max(1, dayNo(day) - dayNo(p.day)) : 1;
    p.day = day;
    // Before any letter can be seen nothing piles up (a player reaching region 4 gets one, not a stack of owed ones).
    if (postOpen(s)) p.owed = Math.max(0, Math.min(POST.cap - p.inbox.length, p.owed + days));
  }
  return flush(s);
}

/** One extra letter now (三件事 bonus, ember). Ignores the cap; null when there is nothing to send. */
export function extraLetter(s: GameState): Letter | null {
  return deliverOne(s);
}

/** The 三件事 bonus: a letter once a day, an ember when no letter can be sent. */
export function dailyBonus(s: GameState, t = now(s)): { letter: Letter | null; ember: boolean } {
  const p = postSave(s);
  const day = dayKey(t);
  if (p.bonusDay === day) return { letter: null, ember: false };
  p.bonusDay = day;
  const letter = extraLetter(s);
  if (letter) return { letter, ember: false };
  p.embers = Math.min(POST.emberMax, p.embers + 1);
  return { letter: null, ember: true };
}

/** A letter was read: it leaves the bag (and an owed one may follow). */
export function letterOpened(s: GameState, id: string): void {
  const p = s.post;
  if (!p) return;
  p.inbox = p.inbox.filter((x) => x !== id);
  flush(s);
}

/** Unread letters in the bag (dropping any read meanwhile, e.g. an old save that read it in a scene). */
export function inbox(s: GameState): string[] {
  const p = s.post;
  if (!p) return [];
  p.inbox = p.inbox.filter((id) => !isRead(s, id));
  return p.inbox;
}

/** A clean phone answer given at `at`: counts toward that day's embers. Returns true when an ember was earned. */
export function notePhoneAnswer(s: GameState, at: number, clean: boolean): boolean {
  const p = postSave(s);
  p.phoneN += 1;
  if (!clean) return false;
  const day = dayKey(at);
  if (p.eDay !== day) {
    p.eDay = day;
    p.eClean = 0;
    p.eGot = 0;
  }
  p.eClean += 1;
  if (p.eGot >= POST.emberPerDay || p.eClean % POST.emberEvery !== 0) return false;
  p.eGot += 1;
  p.embers = Math.min(POST.emberMax, p.embers + 1);
  p.phoneEmbers += 1;
  return true;
}

/** For the phone home: clean answers still needed for the next ember today (null = today's embers are all earned). */
export function emberProgress(s: GameState, t = now(s)): { need: number | null; gotToday: number } {
  const p = s.post;
  const same = p && p.eDay === dayKey(t);
  const clean = same ? p!.eClean : 0;
  const got = same ? p!.eGot : 0;
  if (got >= POST.emberPerDay) return { need: null, gotToday: got };
  return { need: POST.emberEvery - (clean % POST.emberEvery), gotToday: got };
}

export function spendEmber(s: GameState): boolean {
  const p = s.post;
  if (!p || p.embers <= 0) return false;
  p.embers -= 1;
  return true;
}

/** What the 「今天」 card reports about the phone since it was last shown; resets the counters. */
export function takePhoneNews(s: GameState): { answers: number; embers: number } {
  const p = postSave(s);
  const r = { answers: p.phoneN, embers: p.phoneEmbers };
  p.phoneN = 0;
  p.phoneEmbers = 0;
  return r;
}

/** Letters the courier will bring tomorrow (for the 「明天」 line): 1 when one can be sent and the bag has room. */
export function lettersTomorrow(s: GameState): number {
  if (!postOpen(s)) return 0;
  const p = s.post;
  const bag = p?.inbox.length ?? 0;
  const owed = p?.owed ?? 0;
  if (bag + owed >= POST.cap) return 0;
  // Count what could still be sent after the owed ones.
  const left = LETTERS.filter((l) => !isRead(s, l.id) && !(p?.inbox ?? []).includes(l.id) && letterVisible(s, l)).length - owed;
  return left > 0 ? 1 : 0;
}
