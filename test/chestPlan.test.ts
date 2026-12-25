import { describe, expect, it } from 'vitest';
import { ELITE_CHESTS, isEliteChest } from '../src/core/chest';
import { runesOf } from '../src/ui/chestArt';
import { noItemLine } from '../src/ui/chestFx';
import { chestPlan, isGrand } from '../src/ui/chestPlan';

describe('开箱动画 2.0 (1.0.117)', () => {
  it('wood stays at about a second, whatever is inside', () => {
    for (const q of ['white', 'orange'] as const) {
      const p = chestPlan('wood', [q], false);
      expect(p.end).toBeLessThanOrEqual(1000);
      expect(p.rises).toEqual([]);
      expect(p.hush).toBeNull();
      expect(p.hold).toBe(900);
    }
  });
  it('the light climbs one quality at a time to the best one', () => {
    expect(chestPlan('iron', ['green', 'white'], false).rises.map((r) => r.q)).toEqual(['white', 'green']);
    expect(chestPlan('gold', ['purple', 'white', 'green'], false).rises.map((r) => r.q)).toEqual(['white', 'green', 'purple']);
  });
  it('orange stops at purple, goes dark and then opens', () => {
    const p = chestPlan('gold', ['orange', 'white', 'green'], false);
    expect(p.rises.slice(-1)[0].q).toBe('purple');
    expect(p.hush).toBeGreaterThan(p.rises.slice(-1)[0].at);
    expect(p.open).toBeGreaterThan(p.hush!);
  });
  it('iron (one piece since 1.0.118.1) takes about 1.5 s, gold about 3 s, orange under a second more', () => {
    const iron = chestPlan('iron', ['purple'], false).end;
    const gold = chestPlan('gold', ['purple', 'white', 'green'], false).end;
    expect(iron).toBeGreaterThan(1200);
    expect(iron).toBeLessThan(1800);
    expect(gold).toBeGreaterThan(2500);
    expect(gold).toBeLessThan(3400);
    expect(chestPlan('gold', ['orange', 'white', 'green'], false).end - gold).toBeLessThan(1000);
  });
  it('the best item comes last, and nothing is lost with a full bag', () => {
    expect(chestPlan('gold', ['purple', 'white', 'green'], false).order).toEqual([1, 2, 0]);
    expect(chestPlan('gold', [], false).rises.map((r) => r.q)).toEqual(['white']);
  });
  it('减少动效: no build-up at all', () => {
    expect(chestPlan('gold', ['orange', 'white', 'green'], true)).toMatchObject({ rises: [], hush: null, open: 0, end: 0 });
  });
});

describe('三种精英宝箱的动画 (1.0.118)', () => {
  const KINDS = ELITE_CHESTS.map((r) => r.kind);
  it('one, two and three ◈, and the light column of the better chests', () => {
    expect(KINDS.map(runesOf)).toEqual([1, 2, 3]);
    expect(KINDS.every((k) => isEliteChest(k) && isGrand(k))).toBe(true);
    expect((['wood', 'iron', 'gold', 'forgotten'] as const).some((k) => isEliteChest(k) || runesOf(k) > 0)).toBe(false);
  });
  it('without an item the light stays white and it is over in about a second', () => {
    for (const k of ['dark', 'silver'] as const) {
      const p = chestPlan(k, [], false);
      expect(p.rises.map((r) => r.q)).toEqual(['white']);
      expect(p.end).toBeLessThanOrEqual(1000);
      expect(p.hold).toBeLessThan(chestPlan(k, ['green'], false).hold);
    }
  });
  it('the start is the same with and without an item, so nothing is given away before the light turns green', () => {
    for (const k of KINDS) expect(chestPlan(k, ['orange'], false).rises[0]).toEqual(chestPlan(k, [], false).rises[0]);
  });
  it('the better the chest, the longer it builds up, and a gold chest still takes longest', () => {
    for (const q of ['green', 'purple', 'orange'] as const) {
      const [dark, silver, crystal] = KINDS.map((k) => chestPlan(k, [q], false).end);
      expect(dark).toBeLessThan(silver);
      expect(silver).toBeLessThan(crystal);
      expect(crystal).toBeLessThan(chestPlan('gold', [q, 'white', 'white'], false).end);
    }
  });
  it('gold and shards come out first, then the item', () => {
    const p = chestPlan('silver', ['purple'], false);
    expect(p.loot).toBeGreaterThan(p.open);
    expect(p.items[0]).toBeGreaterThan(p.loot!);
    expect(chestPlan('iron', ['purple', 'green'], false).loot).toBeNull();
  });
  it('without an item it says so, or what the 言石 got instead', () => {
    const r = { items: [], rolls: [], gold: 60, shards: 5 };
    expect(noItemLine('dark', r)).toBe('这次没有装备');
    expect(noItemLine('dark', { ...r, nextSure: true })).toBe('这次没有装备，下一个必有');
    expect(noItemLine('dark', { ...r, carved: { n: 2, full: 0 } })).toBe('2 颗言石各 +1 题');
    expect(noItemLine('dark', { ...r, carved: { n: 2, full: 1 }, nextSure: true })).toBe('2 颗言石各 +1 题，1 颗刻满了，可以免费重刻，下一个必有装备');
    expect(noItemLine('wood', r)).toBe('');
  });
});
