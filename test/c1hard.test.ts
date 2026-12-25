import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { DAY } from '../src/core/config';
import { attack, gearRegion, maxHp, newGame, shardRegion } from '../src/core/state';
import { makeQuestion, qTier, startBattle } from '../src/core/combat';
import { WORDS } from '../src/data/words';
import type { Item } from '../src/core/types';

const T0 = Date.now();
const known = (s: ReturnType<typeof newGame>, id: string) =>
  (s.words[id] = { stage: 3, due: T0 + 5 * DAY, firstSeen: T0 - 30 * DAY, lastSeen: T0 - DAY, relapse: 0, correct: 4, wrong: 0, read: 2, write: 2, ivl: 7 * DAY, ctx: 1 } as never);

describe('C1 野怪出难题 + C1 装备 (2026-12-09)', () => {
  it('a known word in a C1 field asks hard questions unless it carries a notice or a grammar task', () => {
    const rng = makeRng(5);
    const s = newGame('T', 'student', T0);
    s.level = 170; s.region = 17; s.hp = maxHp(s);
    let plain = 0, hard = 0;
    for (const w of WORDS.filter((x) => x.lvl > 60 && x.lvl < 150 && x.pos !== 'phr').slice(0, 120)) {
      known(s, w.id);
      const b = startBattle(s, w, rng, { c1: true });
      const q = makeQuestion(s, b, 'attack', rng);
      expect(b.pluralMon, w.de).toBeFalsy(); // no crowds here: they open with the plain plural
      if (b.notice || q.gram || q.echo) continue;
      if (qTier(q) === 2) hard++; else plain++;
    }
    // (A word whose only sentence is on its lips is written plainly.)
    expect(hard).toBeGreaterThan(80);
    expect(plain).toBeLessThanOrEqual(2);
  });

  it('the same known word outside a C1 field keeps its usual question mix', () => {
    const rng = makeRng(5);
    const s = newGame('T', 'student', T0);
    s.level = 150; s.region = 15; s.hp = maxHp(s);
    let plain = 0;
    for (const w of WORDS.filter((x) => x.lvl > 60 && x.lvl < 150 && x.pos !== 'phr').slice(0, 60)) {
      known(s, w.id);
      const b = startBattle(s, w, rng);
      if (qTier(makeQuestion(s, b, 'attack', rng)) < 2) plain++;
    }
    expect(plain).toBeGreaterThan(0);
  });

  it('蚀变④ on the old maps 9–12 counts C1 gear as in the front C1 region; shards from 161 go there', () => {
    const s = newGame('T', 'student', T0);
    s.level = 185; s.region = 10;
    expect(gearRegion(s)).toBe(17);
    s.gearKills = { '17': 1000, '18': 300 };
    expect(gearRegion(s)).toBe(18);
    s.equipped.pen = { id: 'p', slot: 'pen', name: 'p', quality: 'green', main: 0, tier: 4, region: 18 } as unknown as Item;
    const inErosion = attack(s);
    s.region = 18;
    expect(attack(s)).toBeCloseTo(inErosion);
    expect(shardRegion(s, 5)).toBe(18);
    s.level = 150; s.region = 14;
    expect(gearRegion(s)).toBe(14);
    expect(shardRegion(s, 13)).toBe(13);
  });
});
