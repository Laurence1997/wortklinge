// 1.0.126 (Lucas 2026-12-28 选 1): kennen for 「认识（结识）」 (kennenlernen) is right for kennen, and kennenlernen is asked
// once more on the spot. Before, nothing was kept for the word asked and it stayed 「没考过」 for ever.
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { answerScreen, screenBatches, startScreen, type ScreenRun } from '../src/core/screen';
import { isRetired } from '../src/core/srs';
import { WORD_BY_ID } from '../src/data/words';

const T0 = new Date('2026-12-28T21:00:00').getTime();
const asked = WORD_BY_ID['kennenlernen'];
const other = WORD_BY_ID['kennen'];
function start(): { s: GameState; run: ScreenRun } {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = 5;
  const run = startScreen(s, '1');
  run.current = asked;
  return { s, run };
}
const batch = (s: GameState) => {
  const b = screenBatches(s, '1');
  return b.fresh.includes(asked) ? 'fresh' : b.redo.includes(asked) ? 'redo' : isRetired(s.words[asked.id]) ? 'cut' : 'else';
};

describe('考官 · 同一个中文的另一个词 (1.0.126)', () => {
  it('the word written retires, the word asked stays with a hint; right → both retired', () => {
    const { s, run } = start();
    answerScreen(s, run, 'kennen');
    expect(isRetired(s.words[other.id])).toBe(true);
    expect(run.current).toBe(asked);
    expect(run.near?.same).toMatchObject({ got: 'cut', shape: { first: 'k', letters: 12 } });
    expect(run.near!.hints.every((x) => x.line.includes('___'))).toBe(true);
    answerScreen(s, run, 'kennenlernen');
    expect(run.near).toBeUndefined();
    expect(batch(s)).toBe('cut');
    expect(run.cut.map((w) => w.id)).toEqual(['kennen', 'kennenlernen']);
  });
  it('the same word again, a wrong word or a skip: the word asked leaves 「没考过」', () => {
    for (const second of ['kennen', 'xxxx', null]) {
      const { s, run } = start();
      answerScreen(s, run, 'kennen');
      answerScreen(s, run, second ?? '', second === null);
      expect(run.last?.ok, String(second)).toBe(false);
      expect(batch(s), String(second)).toBe('redo');
      expect(run.current).not.toBe(asked);
    }
  });
  it('a word already 斩杀 gets nothing twice; one whose answer was shown is only 待验证', () => {
    const { s, run } = start();
    answerScreen(s, run, 'kennen');
    const n = s.words[other.id].correct;
    const again = startScreen(s, '1');
    again.current = asked;
    answerScreen(s, again, 'kennen');
    expect(again.near?.same?.got).toBe('had');
    expect(s.words[other.id].correct).toBe(n);
    expect(again.cut).toEqual([]);

    const b = start();
    b.s.screen!.shown = { kennen: T0 };
    answerScreen(b.s, b.run, 'kennen');
    expect(b.run.near?.same?.got).toBe('pend');
    expect(isRetired(b.s.words[other.id])).toBe(false);
  });
  it('the bar still counts every word of the batch', () => {
    const { s, run } = start();
    answerScreen(s, run, 'kennen');
    expect(run.batchDone).toBe(1);
    answerScreen(s, run, 'kennenlernen');
    expect(run.batchDone).toBe(2);
    expect(run.total - run.batchDone).toBe(screenBatches(s, '1').fresh.length);
  });
  it('leaving in between keeps the credit and the word asked is still 没考过', () => {
    const { s, run } = start();
    answerScreen(s, run, 'kennen');
    expect(batch(s)).toBe('fresh');
    expect(isRetired(s.words[other.id])).toBe(true);
  });
});
