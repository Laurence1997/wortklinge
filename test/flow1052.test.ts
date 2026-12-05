import { describe, expect, it } from 'vitest';
import { chapterOf, currentTask, placedPast, MAIN_TASKS } from '../src/core/mainline';
import { newGame } from '../src/core/state';

describe('1.0.52 定级玩家的 A1 主线 (试玩 12-04)', () => {
  it('a new player starts at chapter 1', () => {
    const s = newGame('T', 'student');
    expect(currentTask(s)?.ch).toBe(1);
  });

  it('placed above 30: no tracker task, nothing marked done', () => {
    const s = newGame('T', 'student');
    s.level = 111;
    s.placement = { at: 1, level: 111, top: 5, checks: {} };
    expect(currentTask(s)).toBeNull();
    expect(Object.keys(s.main?.done ?? {}).length).toBe(0);
  });

  it('placed at 21: the tracker starts in region 3', () => {
    const s = newGame('T', 'student');
    s.level = 21;
    s.placement = { at: 1, level: 21, top: 1, checks: {} };
    const t = currentTask(s)!;
    expect(chapterOf(t).region).toBe(3);
    expect(MAIN_TASKS.filter((x) => chapterOf(x).region < 3).every((x) => placedPast(s, x))).toBe(true);
  });
});
