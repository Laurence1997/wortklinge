// 首领战动画 3.0 (Lucas 2026-12-09): every boss that has a figure also has an attack, an ambient and a phase-2 line.
import { describe, expect, it } from 'vitest';
import { BOSS_ART } from '../src/data/bossArt';
import { BOSS_LOOK } from '../src/ui/bossFx';

describe('boss looks', () => {
  it('covers every boss figure', () => {
    for (const key of Object.keys(BOSS_ART)) {
      const look = BOSS_LOOK[key];
      expect(look, key).toBeTruthy();
      expect(look!.phase[0].length, key).toBeGreaterThan(0);
      expect(look!.phase[1].length, key).toBeGreaterThan(0);
      if (look!.attack === 'throw' || look!.attack === 'rain') expect(look!.words?.length, key).toBeGreaterThan(0);
    }
  });
  it('spreads the bosses over all six attacks', () => {
    expect(new Set(Object.values(BOSS_LOOK).map((l) => l.attack)).size).toBe(6);
  });
});
