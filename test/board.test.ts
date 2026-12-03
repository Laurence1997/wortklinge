import { describe, expect, it } from 'vitest';
import { newGame, todayLog } from '../src/core/state';
import { BOARD, berlinDay, cefrBand, cefrStat, noteGram, stampBoard } from '../src/core/board';
import { WORDS } from '../src/data/words';

// 排行榜 counters (Lucas 2026-11-25).
describe('排行榜', () => {
  it('stamps daily, mastered, trials and hidden into the save', () => {
    const s = newGame('T', 'student');
    todayLog(s).correct = 7;
    s.words.a = { stage: 3 } as never;
    s.words.b = { stage: 1, retired: true } as never;
    s.words.c = { stage: 2 } as never;
    s.flags.starsPassed = 'x,y';
    s.flags.a1Passed = true;
    s.flags.a1Grammar = true;
    s.settings.hideBoard = true;
    noteGram(s, true);
    noteGram(s, false);
    const b = stampBoard(s);
    expect(b).toMatchObject({ day: berlinDay(), daily: 7, mastered: 2, trials: 3, gramOk: 1, gramN: 2, hidden: true });
    expect(berlinDay(Date.UTC(2026, 10, 25, 23, 30))).toBe('2026-11-26');
  });

  it('stamps minutes and the 德语水平 band (推定会 does not count)', () => {
    const s = newGame('T', 'student');
    todayLog(s).minutes = 12;
    s.log['2026-01-01'] = { minutes: 50, kills: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0 };
    const a1 = WORDS.filter((w) => cefrBand(w.lvl) === 0);
    const a2 = WORDS.filter((w) => cefrBand(w.lvl) === 1);
    const need = Math.ceil(a1.length * BOARD.cefrShare);
    a1.slice(0, need).forEach((w) => (s.words[w.id] = { stage: 3 } as never));
    // All of A2 推定会 only: not counted.
    a2.forEach((w) => (s.words[w.id] = { stage: 3, placed: 1 } as never));
    const b = stampBoard(s);
    expect(b).toMatchObject({ dayMin: 12, totalMin: 62, cefr: 1, cefrPct: 0 });
    // Confirm A2 words (retired or placed-then-confirmed) → A2.
    a2.forEach((w) => (s.words[w.id] = { stage: 3, retired: 1 } as never));
    expect(cefrStat(s).level).toBe(2);
    // Highest band reached counts, even if a lower band dips under the share.
    s.words[a1[0].id] = { stage: 2 } as never;
    expect(cefrStat(s).level).toBe(2);
  });
});
