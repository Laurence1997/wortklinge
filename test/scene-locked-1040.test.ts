import { describe, expect, it } from 'vitest';
import { lockedReason, sceneProgress } from '../src/core/sceneProgress';
import { scenesOf } from '../src/data/world';
import { newGame } from '../src/core/state';
import { WORD_BY_ID } from '../src/data/words';

describe('1.0.40 scene with no new word you can meet now', () => {
  it('Lv1 scene 3 of region 1 after its nouns: not open, says why', () => {
    const s = newGame('t', 'none');
    s.level = 1;
    const sc = scenesOf(1).find((x) => x.type === 'field' && x.no === 3)!;
    for (const id of sc.words ?? []) {
      const w = WORD_BY_ID[id];
      if (w.art && w.batch !== 2) s.words[id] = { stage: 1, due: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0 } as never;
    }
    expect(sceneProgress(s, sc).open).toBe(false);
    const why = lockedReason(s, sc);
    expect(why).toMatch(/到 2 级再来/);
    expect(why).not.toMatch(/第二批|能刷/); // 界面减法版 7: no inside words
  });
});
