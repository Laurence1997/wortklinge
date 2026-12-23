import { describe, expect, it } from 'vitest';
import { dayKey, newGame } from '../src/core/state';
import { foldReviews } from '../src/core/mobileReview';
import { studyTotals } from '../src/core/studyLog';
import { allEntries } from '../src/ui/rulesBook';
import { CONFIG, DAY } from '../src/core/config';
import { WORDS } from '../src/data/words';

const T0 = Date.now();

describe('1.0.48 手机复习页', () => {
  it('folded phone answers count in the day they were given (学习记录, 今日答对)', () => {
    const s = newGame('T', 'student', T0);
    s.createdAt = T0 - 60 * DAY; // older than the answers below (1.0.107: earlier ones are another character's)
    s.level = 30;
    s.log = {};
    const [a, b] = WORDS.filter((x) => x.art).slice(0, 2);
    for (const w of [a, b]) s.words[w.id] = { stage: 3, due: T0 - 3 * DAY, ivl: CONFIG.srs.cleanLadder[0], fix: 0, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    const y = T0 - DAY;
    foldReviews(s, [
      { id: 1, word: a.id, result: 'clean', at: y },
      { id: 2, word: b.id, result: 'wrong', at: y },
    ]);
    const l = s.log[dayKey(y)];
    expect(l.correct).toBe(1);
    expect(l.wrong).toBe(1);
    expect(s.log[dayKey(T0)]).toBeUndefined();
  });

  it('a day with answers but no minutes keeps the streak', () => {
    const s = newGame('T', 'student', T0);
    s.log = {};
    s.log[dayKey(T0)] = { minutes: 0, kills: 0, correct: 2, wrong: 0, newWords: 0, guiming: 0 };
    s.log[dayKey(T0 - DAY)] = { minutes: 5, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0 };
    expect(studyTotals(s, T0).streak).toBe(2);
  });

  it('the grammar book loads outside the game (phone page)', () => {
    expect(allEntries().length).toBeGreaterThanOrEqual(86);
  });
});
