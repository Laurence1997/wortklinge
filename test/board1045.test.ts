import { describe, expect, it } from 'vitest';
import { localBoard } from '../src/core/board';
import { newGame, todayLog } from '../src/core/state';

describe('排行榜 1.0.45 localBoard', () => {
  it('counts your own numbers without writing the save', () => {
    const s = newGame('Neo', 'student');
    s.level = 12;
    todayLog(s).correct = 7;
    todayLog(s).minutes = 25;
    const before = JSON.stringify(s);
    const b = localBoard(s);
    expect(b.daily.score).toBe(7);
    expect(b.dmin.score).toBe(25);
    expect(b.tmin.score).toBe(25);
    expect(b.total.extra).toBe(12);
    expect(b.cefr.score).toBe(0);
    expect(JSON.stringify(s)).toBe(before);
  });
});
