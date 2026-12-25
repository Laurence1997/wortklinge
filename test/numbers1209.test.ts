import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { CONFIG, monsterHpAt, xpToNext } from '../src/core/config';
import { attack, critChance, gearRegion, maxHp, newGame, shardRegion, throughCoat } from '../src/core/state';
import { gearMain, makeItem, mainStatText } from '../src/core/loot';
import type { Item } from '../src/core/types';

// 数值体检和设计模板 (Lucas 2026-12-09「按推荐」1 + 2 + 4).
describe('装备和怪物数值重整 (2026-12-09)', () => {
  it('monster HP is 20 + 4 × (level − 1): 816 at 200, same scale as your HP', () => {
    expect(monsterHpAt(1)).toBe(20);
    expect(monsterHpAt(9)).toBe(52);
    expect(monsterHpAt(200)).toBe(816);
  });

  it('pen / coat / amulet main stats come from quality, not item level', () => {
    const rng = makeRng(3);
    const low = makeItem(rng, 5, 'purple', 'pen');
    const high = makeItem(rng, 190, 'purple', 'pen');
    expect(low.main).toBe(0.1);
    expect(high.main).toBe(0.1);
    expect(mainStatText(high)).toBe('伤害 +10%');
    expect(makeItem(rng, 150, 'red', 'amulet').main).toBe(0.08);
    expect(makeItem(rng, 150, 'green', 'coat').main).toBe(0.08);
  });

  it('an old save item (main stored as attack points) is read by its quality', () => {
    const old = { id: 'x', slot: 'pen', quality: 'green', main: 120, ilvl: 160, name: 'pen', affixes: [] } as unknown as Item;
    expect(gearMain(old)).toBe(0.05);
    const s = newGame('T', 'student');
    s.level = 160; s.region = 16;
    const bare = attack(s);
    s.equipped.pen = old;
    expect(attack(s) / bare).toBeCloseTo(1.05, 5);
    s.equipped.amulet = { ...old, slot: 'amulet', main: 0.5 } as Item;
    expect(critChance(s)).toBeCloseTo(CONFIG.player.baseCrit + 0.02, 5);
    // A coat takes damage off since 1.0.125: its HP of old is not read.
    const hp = maxHp(s);
    s.equipped.coat = { ...old, slot: 'coat', main: 400 } as Item;
    expect(maxHp(s)).toBe(hp);
    expect(throughCoat(s)).toBeCloseTo(0.92, 5);
  });

  it('gear damage affixes add up to at most +30%', () => {
    const s = newGame('T', 'student');
    s.level = 50; s.region = 5;
    const bare = attack(s);
    for (const slot of ['pen', 'coat', 'amulet', 'dict'] as const)
      s.equipped[slot] = { id: slot, slot, quality: 'white', main: 0, ilvl: 50, name: slot, affixes: [{ key: 'dmg', value: 0.2 }] } as unknown as Item;
    expect(attack(s) / bare).toBeCloseTo(1.3, 5);
  });

  it('蚀变①–③ old maps: gear and shards count in the segment (or your level’s region), not the old map', () => {
    const s = newGame('T', 'student');
    s.level = 75; s.region = 2;
    expect(gearRegion(s)).toBe(8);
    expect(shardRegion(s, 2)).toBe(8);
    s.level = 85;
    expect(gearRegion(s)).toBe(9);
    s.level = 105; s.region = 6;
    expect(gearRegion(s)).toBe(11);
    s.level = 145; s.region = 5;
    expect(gearRegion(s)).toBe(15);
    // A region-7 piece counts half on a 蚀变① run at 75 (it used to count 0 on the old map).
    s.level = 75; s.region = 2;
    s.equipped.pen = { id: 'p', slot: 'pen', quality: 'white', main: 0, ilvl: 70, name: 'p', affixes: [], tier: 6, region: 7 } as unknown as Item;
    const half = attack(s);
    delete s.equipped.pen;
    expect(half / attack(s)).toBeCloseTo(1 + CONFIG.gear.dmg * 3, 5);
    // Off 蚀变 (or below its level) nothing changes.
    s.level = 40; s.region = 2;
    expect(gearRegion(s)).toBe(2);
    expect(shardRegion(s, 3)).toBe(3);
    s.level = 120; s.region = 12;
    expect(gearRegion(s)).toBe(12);
  });

  it('131–200 need less experience per level to keep the hours (kills there take a little longer)', () => {
    expect(xpToNext(131) / xpToNext(130)).toBeLessThan(0.95);
    expect(CONFIG.b2XpMult(150)).toBe(0.73);
    expect(CONFIG.b2XpMult(125)).toBe(0.8);
  });
});
