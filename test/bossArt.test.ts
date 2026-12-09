import { describe, expect, it } from 'vitest';
import { BOSS_ART, BOSS_PAL } from '../src/data/bossArt';
import { LATER_BOSS } from '../src/data/bossesLater';

describe('boss figures (方案 B)', () => {
  it('every boss has a 32×32 figure in the boss palette', () => {
    const keys = ['1', '2', '3', 'lina', ...Object.keys(LATER_BOSS)];
    for (const k of keys) {
      const rows = BOSS_ART[k];
      expect(rows, k).toBeTruthy();
      expect(rows!.length, k).toBe(32);
      for (const r of rows!) {
        expect(r.length, k).toBe(32);
        for (const ch of r) expect(ch === '.' || ch in BOSS_PAL, `${k} ${ch}`).toBe(true);
      }
    }
  });
});

describe('首领舞台 2.0 (2026-12-09)', () => {
  it('the figure lights up from the feet upwards, more with every share, fully at the end', async () => {
    const { litFrom } = await import('../src/ui/bossFigure');
    for (const k of Object.keys(BOSS_ART)) {
      const rows = BOSS_ART[k]!;
      expect(litFrom(rows, 0), k).toBe(rows.length);
      expect(litFrom(rows, 1), k).toBe(-1);
      let prev = rows.length;
      for (let s = 0.05; s < 1; s += 0.05) {
        const y = litFrom(rows, s);
        expect(y, `${k} ${s}`).toBeLessThanOrEqual(prev);
        prev = y;
      }
      // a first hit already lights at least one row of the figure itself
      const first = litFrom(rows, 1 / 15);
      expect(rows.slice(first).some((r) => /[^.x]/.test(r)), k).toBe(true);
    }
  });

  it('every redrawn boss matches its intro: no red eyes where the intro says it has no face', () => {
    for (const k of ['5', '9', '13', '17']) expect(BOSS_ART[k]!.join('').includes('e'), k).toBe(false);
  });
});
