import { describe, expect, it } from 'vitest';
import { answerReview, makeQuestion, resolveTurn, startBattle, type Question } from '../src/core/combat';
import { CONFIG, DAY } from '../src/core/config';
import { isDense, KEEP, keepRows, setDense, type KeepCounts } from '../src/core/keep';
import { foldReviews, type ReviewEvent } from '../src/core/mobileReview';
import { answerScreen, startScreen } from '../src/core/screen';
import { contextPass, finalReview, retire, reviewedByWriting, setGuiming } from '../src/core/srs';
import { dayKey, exportJson, importJson, newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORD_BY_ID, WORDS } from '../src/data/words';

const T = new Date(2026, 11, 28, 15).getTime();
const ws = WORDS.filter((w) => w.pos === 'n' && !w.tutorial && w.family !== 'truhe').slice(0, 60);
const game = () => newGame('t', 'student', T - 100 * DAY);
const at = (s: GameState, t: number) => (s.timeOffset = t - Date.now());
/** Word `i` reached 归名 cleanly at `t`. */
function named(s: GameState, i: number, t: number, clean = true) {
  s.words[ws[i].id] = { stage: 2, due: t, firstSeen: t, lastSeen: t, relapse: 0, correct: 3, wrong: 0, write: 1 };
  setGuiming(s.words[ws[i].id], t, clean);
  return s.words[ws[i].id];
}
const ask = (s: GameState, i: number, ok: boolean, t: number, q: 'clean' | 'shaky' = 'clean') => {
  at(s, t);
  answerReview(s, { type: 'cloze', review: ws[i].id } as Question, ok, q);
};
const keepOn = (s: GameState, t: number) => s.log[dayKey(t)]?.keep;

describe('单词记得牢不牢 (1.0.124)', () => {
  it('counts each review of the ladder in its own gap', () => {
    const s = game();
    const p = named(s, 0, T);
    let t = T;
    for (const [d, i] of [[2, 0], [7, 2], [30, 4]]) {
      t += d * DAY + 60_000;
      ask(s, 0, true, t);
      expect(keepOn(s, t)![i]).toBe(1);
    }
    expect(p.ctxDone).toBe(true);
    expect(keepRows(s, t).map((r) => [r.right, r.asked])).toEqual([[1, 1], [1, 1], [1, 1]]);
  });
  it('goes by the real distance, counts a form slip as remembered and a miss as forgotten', () => {
    const s = game();
    named(s, 0, T), named(s, 1, T), named(s, 2, T);
    ask(s, 0, true, T + 6 * DAY, 'shaky'); // due after 2 days, answered after 6
    ask(s, 1, false, T + 2.1 * DAY);
    ask(s, 2, true, T + 17 * DAY); // between two gaps
    expect(keepRows(s, T + 17 * DAY).map((r) => [r.right, r.asked])).toEqual([[0, 1], [1, 1], [0, 0]]);
  });
  it('starts the gap at the last writing, and writing in passing is no review', () => {
    const s = game();
    const p = named(s, 0, T);
    p.fix = 2; p.ivl = 30 * DAY; p.due = T + 30 * DAY;
    reviewedByWriting(s, ws[0], T + 25 * DAY);
    expect(s.log).toEqual({});
    ask(s, 0, true, T + 55 * DAY + 1);
    expect(keepRows(s, T + 55 * DAY + 1)[2].right).toBe(1);
  });
  it('phone answers count on the day they were given, the 30-day 回响 too, 待验证 and 推定会 not', () => {
    const s = game();
    named(s, 0, T);
    named(s, 1, T); retire(s, ws[1], T);
    named(s, 2, T).pend = T;
    named(s, 3, T).placed = T;
    const ev = (id: number, i: number, result: ReviewEvent['result'], t: number): ReviewEvent => ({ id, word: ws[i].id, result, at: t });
    const r = foldReviews(s, [ev(1, 0, 'clean', T + 2.1 * DAY), ev(2, 2, 'clean', T + 2.1 * DAY), ev(3, 3, 'clean', T + 2.1 * DAY), ev(4, 1, 'wrong', T + 30.1 * DAY)]);
    expect(r.applied).toBe(4);
    expect(keepOn(s, T + 2.1 * DAY)).toEqual([1, 0, 0, 0, 0, 0]);
    expect(keepOn(s, T + 30.1 * DAY)).toEqual([0, 0, 0, 0, 0, 1]);
  });
  it('the examiner counts an overdue word once: a second answer before the date moves is no new one', () => {
    const s = game();
    named(s, 0, T);
    at(s, T + 7 * DAY);
    const run = startScreen(s, 'all');
    run.current = ws[0];
    answerScreen(s, run, '', true);
    run.current = ws[0];
    answerScreen(s, run, '', true);
    expect(keepOn(s, T + 7 * DAY)).toEqual([0, 0, 0, 1, 0, 0]);
  });
  it('a 归名 word left too long: the opening question of its fight counts, once, right or wrong', () => {
    for (const ok of [true, false]) {
      const s = game();
      s.level = 8; s.hp = 999;
      const w = WORD_BY_ID['brot'];
      s.words[w.id] = { stage: 2, due: T, firstSeen: T, lastSeen: T, relapse: 0, correct: 3, wrong: 0, write: 1 };
      setGuiming(s.words[w.id], T, true);
      at(s, T + 7 * DAY); // due after 2 days, a monster after 6
      const b = startBattle(s, w, makeRng(1));
      b.pluralMon = false; b.notice = undefined;
      expect(b.reviewMon).toBe(true);
      for (let i = 0; i < 2; i++) {
        const q = makeQuestion(s, b, 'attack', makeRng(1));
        resolveTurn(s, b, 'attack', q, ok ? q.answer! : 'zzz', makeRng(1));
      }
      expect(keepOn(s, T + 7 * DAY)).toEqual(ok ? [0, 0, 1, 0, 0, 0] : [0, 0, 0, 1, 0, 0]);
    }
  });
  it('says nothing before enough answers, then good / near / low', () => {
    const s = game();
    const v = (k: KeepCounts) => ((s.log = { [dayKey(T)]: { minutes: 1, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0, keep: k } }), keepRows(s, T).map((r) => r.verdict));
    expect(v([0, 0, 0, 29, 24, 6])).toEqual(['none', 'few', 'good']);
    expect(v([22, 8, 23, 7, 0, 30])).toEqual(['low', 'near', 'low']);
    expect(keepRows(s, T + (KEEP.windowDays + 1) * DAY).every((r) => r.verdict === 'none')).toBe(true);
  });
  it('survives export and import', () => {
    const s = game();
    named(s, 0, T);
    ask(s, 0, true, T + 2.1 * DAY);
    setDense(s, true, T + 2.1 * DAY);
    const b = importJson(exportJson(s))!;
    expect(b.log).toEqual(s.log);
    expect(isDense(b)).toBe(true);
  });
});

describe('复习加密 (1.0.124)', () => {
  const steps = (s: GameState, i: number, t: number, each?: (n: number) => void) => {
    const p = s.words[ws[i].id];
    const out: number[] = [];
    for (let n = 0; n < 12 && !p.ctxDone; n++) {
      out.push(Math.round(p.ivl! / DAY));
      each?.(n);
      t = p.due;
      contextPass(s, ws[i], t);
    }
    return out;
  };
  it('five reviews instead of three; only the last one is asked without a sentence', () => {
    const s = game();
    named(s, 0, T);
    expect(steps(s, 0, T)).toEqual([2, 7, 30]);
    setDense(s, true, T);
    const p = named(s, 1, T);
    const last: boolean[] = [];
    expect(steps(s, 1, T, () => last.push(finalReview(p)))).toEqual([2, 4, 8, 16, 30]);
    expect(last).toEqual([false, false, false, false, true]);
  });
  it('adaptive gaps grow ×2 and still end', () => {
    const s = game();
    setDense(s, true, T);
    named(s, 0, T, false);
    expect(steps(s, 0, T)).toEqual([3, 6, 12, 24, 48, 96]);
  });
  it('brings waiting words forward, never later, at most 10 a day when their new date is past', () => {
    const s = game();
    for (let i = 0; i < 40; i++) {
      const p = named(s, i, T - 20 * DAY);
      p.fix = 2; p.ivl = 30 * DAY; p.due = T + 10 * DAY;
    }
    const young = named(s, 40, T - DAY);
    young.fix = 1; young.ivl = 7 * DAY; young.due = T + 6 * DAY;
    const first = named(s, 41, T - DAY);
    expect(setDense(s, true, T)).toBe(41);
    expect(young.due).toBe(T + 3 * DAY);
    expect(first.due).toBe(T + DAY);
    const per: Record<number, number> = {};
    for (let i = 0; i < 40; i++) {
      const p = s.words[ws[i].id];
      expect(p.due).toBeLessThanOrEqual(T + 10 * DAY);
      expect(p.due - p.ivl!).toBe(T - 20 * DAY); // the last writing is still known
      expect(finalReview(p)).toBe(false);
      per[(p.due - T) / DAY] = (per[(p.due - T) / DAY] ?? 0) + 1;
    }
    expect(per).toEqual({ 0: 10, 1: 10, 2: 10, 3: 10 });
    contextPass(s, ws[0], T);
    expect(s.words[ws[0].id].ivl).toBe(30 * DAY);
  });
  it('switched off, a word goes on with the normal steps from where it is', () => {
    const s = game();
    setDense(s, true, T);
    const p = named(s, 0, T);
    contextPass(s, ws[0], T + 2 * DAY); // waits 4 days
    setDense(s, false, T + 2 * DAY);
    expect(p.ivl).toBe(4 * DAY);
    expect(steps(s, 0, T)).toEqual([4, 7, 30]);
  });
  it('the numbers start again the day after a switch, the old ones stay beside them', () => {
    const s = game();
    const day = (k: KeepCounts) => ({ minutes: 1, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0, keep: k });
    s.log = { [dayKey(T)]: day([0, 0, 18, 12, 0, 0]), [dayKey(T + DAY)]: day([0, 0, 3, 1, 0, 0]) };
    setDense(s, true, T);
    const r = keepRows(s, T + DAY)[1];
    expect([r.right, r.asked, r.before]).toEqual([3, 4, 0.6]);
  });
  it('switched back the same day, the numbers go on', () => {
    const s = game();
    s.log = { [dayKey(T)]: { minutes: 1, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0, keep: [0, 0, 18, 12, 0, 0] } };
    setDense(s, true, T);
    expect(keepRows(s, T)[1].asked).toBe(0);
    setDense(s, false, T);
    expect(keepRows(s, T)[1]).toMatchObject({ asked: 30, before: null });
  });
  it('ends at the same 30 days', () => {
    expect(CONFIG.srs.denseLadder[4]).toBe(CONFIG.srs.cleanLadder[2]);
  });
});
