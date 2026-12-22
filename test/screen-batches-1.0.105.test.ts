// 1.0.105 (Lucas 2026-12-22): the examiner asks never-asked words first, then wrong / skipped, then 待验证 from an
// earlier day (right → retired like a field check, wrong → back to the reviews).
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { answerScreen, screenBatches, startScreen } from '../src/core/screen';
import { isRetired } from '../src/core/srs';
import type { Word } from '../src/core/types';

const T0 = new Date('2026-12-22T09:00:00').getTime();
const DAY = 86_400_000;
function game(): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = 5;
  return s;
}
const right = (w: Word) => (w.art ? `${w.art} ${w.de}` : w.de);

describe('考官分三批 (1.0.105)', () => {
  it('a new session finishes the never-asked words before any wrong one comes back', () => {
    const s = game();
    let run = startScreen(s, '1');
    const wrongOnes: string[] = [];
    for (let i = 0; i < 30; i++) {
      const w = run.current!;
      if (i % 3 === 0) {
        answerScreen(s, run, 'xxxxx');
        wrongOnes.push(w.id);
      } else answerScreen(s, run, '', true);
    }
    const b0 = screenBatches(s, '1');
    expect(b0.redo.length).toBe(30);
    run = startScreen(s, '1');
    expect(run.batch).toBe('fresh');
    expect(run.total).toBe(b0.fresh.length);
    const seen = new Set<string>();
    while (run.batch === 'fresh' && run.current) {
      seen.add(run.current.id);
      answerScreen(s, run, '', true); // all skipped → they join the wrong / skipped batch
    }
    for (const id of wrongOnes) expect(seen.has(id)).toBe(false);
    expect(run.batch).toBe('redo');
    expect(screenBatches(s, '1').fresh.length).toBe(0);
  });

  it('待验证 from an earlier day: right at the examiner retires it; today it is not asked', () => {
    const s = game();
    const run = startScreen(s, '1');
    const w = run.current!;
    s.words[w.id] = { stage: 2, due: T0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, pend: T0 };
    let b = screenBatches(s, '1');
    expect(b.today).toBe(1);
    expect(b.verify.length).toBe(0);
    s.timeOffset += DAY;
    b = screenBatches(s, '1');
    expect(b.verify.map((x) => x.id)).toEqual([w.id]);
    // only the verify batch left
    for (const x of [...b.fresh, ...b.redo]) s.words[x.id] = { stage: 3, due: T0 + 99 * DAY, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, retired: T0 };
    const r2 = startScreen(s, '1');
    expect(r2.batch).toBe('verify');
    expect(r2.current?.id).toBe(w.id);
    answerScreen(s, r2, right(w));
    expect(r2.last?.verified).toBe(true);
    expect(isRetired(s.words[w.id])).toBe(true);
  });

  it('待验证 written wrong at the examiner goes back to the reviews', () => {
    const s = game();
    const run = startScreen(s, '1');
    const w = run.current!;
    s.words[w.id] = { stage: 2, due: T0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, pend: T0 - DAY };
    for (const x of [...screenBatches(s, '1').fresh, ...screenBatches(s, '1').redo]) s.words[x.id] = { stage: 3, due: T0 + 99 * DAY, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, retired: T0 };
    const r2 = startScreen(s, '1');
    answerScreen(s, r2, 'qqqqqq');
    expect(r2.last?.failed).toBe(true);
    expect(s.words[w.id].pend).toBeUndefined();
    expect(isRetired(s.words[w.id])).toBe(false);
  });
});
