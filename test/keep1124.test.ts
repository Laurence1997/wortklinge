import { describe, expect, it } from 'vitest';
import { answerReview, makeQuestion, resolveTurn, startBattle, type Question } from '../src/core/combat';
import { DAY } from '../src/core/config';
import { KEEP, keepRows, type KeepCounts } from '../src/core/keep';
import { foldReviews, phoneKind, type ReviewEvent } from '../src/core/mobileReview';
import { answerScreen, startScreen } from '../src/core/screen';
import { contextPass, failVerify, isDense, recheckAt, retire, reviewedByWriting, setDense, setGuiming, verifyOf } from '../src/core/srs';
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
    expect(v([0, 0, 0, 59, 48, 12])).toEqual(['none', 'few', 'good']);
    expect(v([44, 16, 46, 14, 0, 60])).toEqual(['low', 'near', 'low']);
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
  const cut = (s: GameState, i: number, t: number) => {
    const p = named(s, i, t);
    retire(s, ws[i], t);
    return p;
  };
  const D = (d: number) => T + d * DAY;
  /** Right answers whenever a check is due: the days after 斩杀 they came on. */
  const checks = (s: GameState, i: number) => {
    const p = s.words[ws[i].id];
    const out: number[] = [];
    while (!p.sure && out.length < 5) {
      const t = recheckAt(p);
      expect([verifyOf(p, t - 1), verifyOf(p, t)]).toEqual([null, 'recheck']);
      retire(s, ws[i], t);
      out.push(Math.round((t - p.retired!) / DAY));
    }
    return out;
  };
  it('a 斩杀 word is checked after 7 and 30 days instead of only after 30', () => {
    const s = game();
    cut(s, 0, T);
    expect(checks(s, 0)).toEqual([30]);
    setDense(s, true, T);
    cut(s, 1, T);
    expect(checks(s, 1)).toEqual([7, 30]);
    expect(s.words[ws[1].id]).toMatchObject({ retired: T, sure: true });
    expect(s.words[ws[1].id].midCheck).toBeUndefined();
  });
  it('the last check keeps its distance when the 7-day one was answered late', () => {
    const s = game();
    setDense(s, true, T);
    const p = cut(s, 0, T);
    retire(s, ws[0], D(20));
    expect(recheckAt(p)).toBe(D(43));
  });
  it('words you just know are never checked, with or without it', () => {
    const s = game();
    setDense(s, true, T);
    const p = named(s, 0, T);
    retire(s, ws[0], T, true);
    expect(verifyOf(p, D(400))).toBeNull();
    const q = cut(s, 1, T); // 斩杀 in the field, then written right at the examiner's after the 7-day check was due
    retire(s, ws[1], D(8), true);
    expect(q.sure).toBe(true);
  });
  it('a missed 7-day check goes back to the reviews and leaves nothing behind', () => {
    const s = game();
    setDense(s, true, T);
    const p = cut(s, 0, T);
    failVerify(s, ws[0], D(7));
    expect(p).toMatchObject({ stage: 2, lapsed: true });
    expect([p.retired, p.midCheck]).toEqual([undefined, undefined]);
  });
  it('the reviews of the other words stay as they are', () => {
    const steps = (s: GameState, i: number, clean: boolean) => {
      const p = named(s, i, T, clean);
      const out: number[] = [];
      while (!p.ctxDone && out.length < 12) {
        out.push(Math.round(p.ivl! / DAY));
        contextPass(s, ws[i], p.due);
      }
      return out;
    };
    const s = game();
    setDense(s, true, T);
    expect(steps(s, 0, true)).toEqual([2, 7, 30]);
    expect(steps(s, 1, false)).toEqual([3, 9, 27, 81, 243]);
  });
  it('switched on: words 斩杀 less than 7 days ago get the extra check, older ones keep their date; off takes it away', () => {
    const s = game();
    const young = cut(s, 0, D(-3)), old = cut(s, 1, D(-8)), done = cut(s, 2, D(-3));
    done.sure = true;
    expect(setDense(s, true, T)).toBe(1);
    expect([recheckAt(young), recheckAt(old)]).toEqual([D(4), D(22)]);
    expect(done.midCheck).toBeUndefined();
    setDense(s, false, D(1));
    expect([recheckAt(young), young.due]).toEqual([D(27), D(27)]);
    // One that has passed its 7-day check keeps the last one where it was.
    setDense(s, true, D(2));
    retire(s, ws[0], D(4));
    setDense(s, false, D(5));
    expect(recheckAt(young)).toBe(D(27));
  });
  it('on the phone: both checks come up, and each counts in its own gap', () => {
    const s = game();
    setDense(s, true, T);
    const p = cut(s, 0, T);
    const id = ws[0].id;
    expect([phoneKind(s, id, D(6.9)), phoneKind(s, id, D(7.1))]).toEqual([null, 'recheck']);
    foldReviews(s, [{ id: 1, word: id, result: 'clean', at: D(7.1) }]);
    expect(p.sure).toBeUndefined();
    expect(keepOn(s, D(7.1))).toEqual([0, 0, 1, 0, 0, 0]);
    expect([phoneKind(s, id, D(29)), phoneKind(s, id, D(30.2))]).toEqual([null, 'recheck']);
    foldReviews(s, [{ id: 2, word: id, result: 'clean', at: D(30.2) }]);
    expect(p.sure).toBe(true);
    expect(keepOn(s, D(30.2))).toEqual([0, 0, 0, 0, 1, 0]);
  });
  it('in the field: the 7-day check says the last one is still to come', () => {
    const s = game();
    s.level = 8; s.hp = 999;
    const w = WORD_BY_ID['brot'];
    s.words[w.id] = { stage: 2, due: T, firstSeen: T - DAY, lastSeen: T, relapse: 0, correct: 3, wrong: 0, write: 1 };
    setDense(s, true, T);
    retire(s, w, T);
    const say = (t: number) => {
      at(s, t);
      const b = startBattle(s, w, makeRng(1));
      b.notice = undefined;
      expect(b.verify).toBe('recheck');
      const q = makeQuestion(s, b, 'attack', makeRng(1));
      return resolveTurn(s, b, 'attack', q, q.answer!, makeRng(1)).verdict.notes.join(' ');
    };
    expect(say(D(7.5))).toContain('三周后再查最后一次');
    expect(s.words[w.id].sure).toBeUndefined();
    expect(say(D(31))).toContain('永久斩杀');
    expect(s.words[w.id].sure).toBe(true);
  });
  describe('the numbers after a switch', () => {
    const day = (keep: KeepCounts) => ({ minutes: 1, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0, keep });
    it('the 30-day row starts again after 23 days, the old share beside it; the others go on', () => {
      const s = game();
      s.log = { [dayKey(T)]: day([0, 0, 50, 10, 30, 15]), [dayKey(D(23))]: day([0, 0, 0, 0, 12, 3]) };
      setDense(s, true, T);
      expect(keepRows(s, D(23))[2]).toMatchObject({ asked: 0, before: 0.7, waiting: true });
      s.log[dayKey(D(24))] = day([0, 0, 1, 0, 9, 1]);
      const r = keepRows(s, D(24));
      expect(r[2]).toMatchObject({ right: 9, asked: 10, before: 0.7, waiting: false });
      expect(r[1]).toMatchObject({ right: 51, asked: 61, before: null, waiting: false });
    });
    it('switched back before the new rule could show in them, they go on as before', () => {
      const s = game();
      s.log = { [dayKey(T)]: day([0, 0, 0, 0, 42, 18]) };
      setDense(s, true, T);
      expect(keepRows(s, T)[2].asked).toBe(0);
      setDense(s, false, D(20));
      expect(keepRows(s, D(20))[2]).toMatchObject({ asked: 60, before: null, waiting: false });
      // The same after an earlier switch that did count.
      setDense(s, true, D(30));
      s.log[dayKey(D(60))] = day([0, 0, 0, 0, 57, 3]);
      setDense(s, false, D(80));
      setDense(s, true, D(85));
      expect(keepRows(s, D(85))[2]).toMatchObject({ asked: 60, share: 0.95, before: 0.7, waiting: false });
    });
    it('a second switch compares with the time since the first one', () => {
      const s = game();
      s.log = { [dayKey(T)]: day([0, 0, 0, 0, 30, 30]), [dayKey(D(40))]: day([0, 0, 0, 0, 57, 3]), [dayKey(D(90))]: day([0, 0, 0, 0, 1, 0]) };
      setDense(s, true, T);
      setDense(s, false, D(60));
      expect(keepRows(s, D(90))[2]).toMatchObject({ asked: 1, before: 0.95 });
    });
  });
});
