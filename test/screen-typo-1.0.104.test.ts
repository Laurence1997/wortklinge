// 1.0.104 (Lucas 2026-12-18 选 A): one letter off at the examiner → 待验证, not 不会.
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { answerScreen, startScreen, screenPool, typoMark } from '../src/core/screen';
import { isRetired } from '../src/core/srs';
import { WORDS } from '../src/data/words';

const T0 = new Date('2026-12-18T07:00:00').getTime();
function game(): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = 5;
  return s;
}
const tochter = WORDS.find((w) => w.de === 'Tochter')!;

describe('考官 · 差一个字母 (1.0.104)', () => {
  it('die dochter for die Tochter: 待验证, not wrong, not retired, not asked again', () => {
    const s = game();
    const run = startScreen(s, 'all');
    run.current = tochter;
    answerScreen(s, run, 'die dochter');
    expect(run.last?.typo).toBe(true);
    expect(run.last?.pend).toBe(true);
    expect(run.wrong).toBe(0);
    expect(run.cut.length).toBe(0);
    expect(s.words[tochter.id]?.pend).toBeTruthy();
    expect(isRetired(s.words[tochter.id])).toBe(false);
    expect(screenPool(s, 'all').some((w) => w.id === tochter.id)).toBe(false);
  });

  it('wrong article or wrong ending stays wrong', () => {
    for (const input of ['der dochter', 'die Tochtes', 'die Toxhtex']) {
      const s = game();
      const run = startScreen(s, 'all');
      run.current = tochter;
      answerScreen(s, run, input);
      expect(run.last?.typo, input).toBeFalsy();
      expect(run.wrong, input).toBe(1);
    }
  });

  it('marks the letter', () => {
    expect(typoMark('die dochter', 'die Tochter')).toEqual({ pre: 'die ', bad: 'T', post: 'ochter' });
    expect(typoMark('die Tocher', 'die Tochter')).toEqual({ pre: 'die Toch', bad: 't', post: 'er' });
    expect(typoMark('die Tochxter', 'die Tochter').extra).toBe('x');
  });
});
