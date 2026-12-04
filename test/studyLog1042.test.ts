import { describe, expect, it } from 'vitest';
import { newGame, dayKey } from '../src/core/state';
import { studySeries, studyTotals, minutesZh } from '../src/core/studyLog';

const DAY = 86_400_000;
const T = new Date(2026, 11, 4, 15).getTime();

function withLog(days: Array<[number, number]>) {
  const s = newGame('t', 'x', T);
  s.timeOffset = T - Date.now();
  s.log = {};
  for (const [back, minutes] of days) s.log[dayKey(T - back * DAY)] = { minutes, kills: 1, correct: 3, wrong: 1, newWords: 2, guiming: 1 };
  return s;
}

describe('学习记录 1.0.42', () => {
  it('streak counts back from today', () => {
    expect(studyTotals(withLog([[0, 5], [1, 5], [2, 5], [4, 5]]), T).streak).toBe(3);
  });
  it('today without play does not break the streak', () => {
    expect(studyTotals(withLog([[1, 5], [2, 5]]), T).streak).toBe(2);
  });
  it('a gap of two days ends it', () => {
    expect(studyTotals(withLog([[2, 5], [3, 5]]), T).streak).toBe(0);
  });
  it('totals and accuracy', () => {
    const t = studyTotals(withLog([[0, 10], [3, 20]]), T);
    expect(t.minutes).toBe(30);
    expect(t.newWords).toBe(4);
    expect(t.accuracy).toBe(75);
    expect(t.daysPlayed).toBe(2);
  });
  it('series has one entry per day, today last, gaps as zeros', () => {
    const d = studySeries(withLog([[0, 10], [3, 20]]), 7, T);
    expect(d).toHaveLength(7);
    expect(d[6].day).toBe(dayKey(T));
    expect(d[6].minutes).toBe(10);
    expect(d[3].minutes).toBe(20);
    expect(d[5].minutes).toBe(0);
    expect(new Set(studySeries(withLog([]), 30, T).map((x) => x.day)).size).toBe(30);
  });
  it('minutes in Chinese', () => {
    expect(minutesZh(45)).toBe('45 分钟');
    expect(minutesZh(200)).toBe('3 小时 20 分');
    expect(minutesZh(120)).toBe('2 小时');
  });
});
