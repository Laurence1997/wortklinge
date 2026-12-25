import { describe, expect, it } from 'vitest';
import { chestPlan } from '../src/ui/chestPlan';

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
  it('iron takes about 2 s, gold about 3 s, orange under a second more', () => {
    const iron = chestPlan('iron', ['purple', 'white'], false).end;
    const gold = chestPlan('gold', ['purple', 'white', 'green'], false).end;
    expect(iron).toBeGreaterThan(1500);
    expect(iron).toBeLessThan(2400);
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
