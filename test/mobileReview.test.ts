import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { foldReviews, mobileSeq, type ReviewEvent } from '../src/core/mobileReview';
import { placeWords } from '../src/core/placement';
import { CONFIG, DAY } from '../src/core/config';
import { WORDS } from '../src/data/words';

const T0 = Date.now();
const L = CONFIG.srs.cleanLadder;

function setup() {
  const s = newGame('T', 'student', T0);
  s.level = 30;
  const [a, b, c] = WORDS.filter((x) => x.art).slice(0, 3);
  // three 归名 words on the clean 2/7/30 ladder, first review due a day ago
  for (const w of [a, b, c]) s.words[w.id] = { stage: 3, due: T0 - DAY, ivl: L[0], fix: 0, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
  const placed = placeWords().find((x) => !s.words[x.id])!;
  s.words[placed.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
  return { s, a, b, c, placed };
}

describe('手机复习页: phone answers folded into the save (游戏设计 三)', () => {
  it('clean moves up the ladder from the answer time, shaky leaves the ladder, wrong relapses, 推定会 retires', () => {
    const { s, a, b, c, placed } = setup();
    const at = T0 - 3600_000;
    const xp0 = s.xp;
    const ev: ReviewEvent[] = [
      { id: 11, word: a.id, result: 'clean', at },
      { id: 12, word: b.id, result: 'shaky', at },
      { id: 13, word: c.id, result: 'wrong', at },
      { id: 14, word: placed.id, result: 'clean', at },
    ];
    const r = foldReviews(s, ev);
    expect(r.applied).toBe(4);
    expect(s.words[a.id].fix).toBe(1);
    expect(Math.abs(s.words[a.id].due - (at + L[1]))).toBeLessThan(1000);
    expect(s.words[b.id].fix).toBeUndefined();
    expect(s.words[b.id].due).toBeGreaterThan(T0);
    expect(s.words[c.id].stage).toBe(2);
    expect(s.words[placed.id].retired).toBeTruthy();
    expect(s.xp).toBeGreaterThan(xp0);
    expect(mobileSeq(s)).toBe(14);
  });

  it('a row never counts twice, and words already done on the computer are skipped', () => {
    const { s, a, b } = setup();
    const ev: ReviewEvent[] = [{ id: 5, word: a.id, result: 'clean', at: T0 }];
    foldReviews(s, ev);
    const due = s.words[a.id].due;
    const again = foldReviews(s, ev);
    expect(again.applied).toBe(0);
    expect(s.words[a.id].due).toBe(due);
    // the computer reviewed b already (no longer due), the phone answered from an older save
    s.words[b.id].due = T0 + 5 * DAY;
    const r = foldReviews(s, [{ id: 6, word: b.id, result: 'wrong', at: T0 }]);
    expect(r.skipped).toBe(1);
    expect(s.words[b.id].stage).toBe(3);
    expect(mobileSeq(s)).toBe(6);
  });

  it('out-of-order rows are applied by id; unknown words are skipped; the game clock is restored', () => {
    const { s, a } = setup();
    s.timeOffset = 123;
    const r = foldReviews(s, [
      { id: 9, word: 'nope', result: 'clean', at: T0 },
      { id: 8, word: a.id, result: 'clean', at: T0 },
    ]);
    expect(r.applied).toBe(1);
    expect(r.skipped).toBe(1);
    expect(mobileSeq(s)).toBe(9);
    expect(s.timeOffset).toBe(123);
  });
});
