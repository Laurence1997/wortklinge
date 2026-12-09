import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { xpToNext } from '../src/core/config';
import { goalCandidates, nearGoals } from '../src/core/goals';
import { makeItem } from '../src/core/loot';
import { makeGem, GEM } from '../src/core/gems';
import { setPiece } from '../src/core/forge';

const rng = () => 0.3;

describe('差一点 (1.0.62)', () => {
  it('puts an open, unbeaten region boss first, with its door', () => {
    const s = newGame('T', 'x');
    s.level = 9;
    s.region = 1;
    const g = nearGoals(s);
    expect(g[0].kind).toBe('boss');
    expect(g[0].scene).toBe('r1-door');
    expect(g[0].title).toContain('无名的邻居');
    s.flags.bossKills = 1;
    expect(nearGoals(s).some((x) => x.kind === 'boss')).toBe(false);
  });

  it('no boss goal below its level', () => {
    const s = newGame('T', 'x');
    s.level = 7;
    expect(goalCandidates(s).some((x) => x.kind === 'boss')).toBe(false);
  });

  it('shows how many shards to the next gear tier, and the level when it is close', () => {
    const s = newGame('T', 'x');
    s.level = 5;
    s.region = 1;
    s.gearKills = { '1': 35 }; // tier 0 → 1 needs 40
    s.xp = 0;
    const g = nearGoals(s);
    expect(g.map((x) => x.kind)).toContain('tier');
    expect(g.find((x) => x.kind === 'tier')!.text).toContain('再攒 5 片碎片');
    expect(g.some((x) => x.kind === 'level')).toBe(false); // a whole level away is not 「差一点」
    s.xp = xpToNext(5) - 10;
    const lv = nearGoals(s).find((x) => x.kind === 'level')!;
    expect(lv.text).toContain('离 6 级还差 10 经验');
  });

  it('always shows at least the single nearest goal, at most two', () => {
    const s = newGame('T', 'x');
    s.level = 4;
    s.gearKills = { '1': 0 };
    s.xp = 0;
    expect(nearGoals(s).length).toBe(1);
    s.gearKills = { '1': 39 };
    s.xp = xpToNext(4) - 1;
    expect(nearGoals(s).length).toBe(2);
  });

  it('names the next feature within 3 levels', () => {
    const s = newGame('T', 'x');
    s.level = 14; // 16 opens 篝火日记
    const u = goalCandidates(s).find((x) => x.kind === 'unlock')!;
    expect(u.text).toContain('16 级');
    expect(u.text).toContain('篝火日记');
  });

  it('言石 close to 刻满 and a set one piece short', () => {
    const s = newGame('T', 'x');
    s.level = 110;
    s.region = 9;
    const pen = makeItem(rng, 110, 'purple', 'pen');
    pen.gem = { ...makeGem('kein', rng), fill: GEM.fillN - 3 };
    s.equipped.pen = pen;
    const coat = setPiece(s, 9, rng, 'purple', 'coat')!;
    s.equipped.coat = coat;
    const kinds = goalCandidates(s).map((x) => x.kind);
    expect(kinds).toContain('gem');
    expect(kinds).toContain('set');
    expect(goalCandidates(s).find((x) => x.kind === 'gem')!.text).toContain('再答对 3 道');
  });
});
