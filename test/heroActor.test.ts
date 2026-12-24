// 战斗里人物会动 (1.0.111, Lucas 2026-12-24): the hero's pictures, and the monster that goes on moving after a hit.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kick, ONE_SHOT } from '../src/ui/battleFx';
import { idleFrame, moveFrame, moveMs, type HeroMove } from '../src/ui/heroActor';

const MOVES: HeroMove[] = ['strike', 'cast', 'hurt', 'dodge', 'cheer', 'down'];

describe('the hero, waiting', () => {
  it('is never one still picture for long', () => {
    let last = JSON.stringify(idleFrame(0));
    let still = 0;
    let longest = 0;
    for (let t = 33; t < 30000; t += 33) {
      const f = JSON.stringify(idleFrame(t));
      still = f === last ? still + 33 : 0;
      longest = Math.max(longest, still);
      last = f;
    }
    expect(longest).toBeLessThan(700);
  });

  it('breathes, blinks and turns a page, but stays where it stands', () => {
    const all = Array.from({ length: 1000 }, (_, i) => idleFrame(i * 33));
    for (const f of all) expect([f.x, f.y, f.bx, f.arm, f.lying]).toEqual([0, 0, 0, 'rest', false]);
    expect(new Set(all.map((f) => f.low)).size).toBe(2);
    expect(new Set(all.map((f) => f.page)).size).toBe(3);
    const shut = all.filter((f) => f.shut).length / all.length;
    expect(shut).toBeGreaterThan(0);
    expect(shut).toBeLessThan(0.1);
  });
});

describe('the moves of the hero', () => {
  it('all show something at once, step in whole pixels and end', () => {
    for (const m of MOVES) {
      expect(moveFrame(m, 0), m).not.toEqual(idleFrame(0));
      const end = m === 'down' ? 2000 : moveMs(m);
      for (let t = 0; t < end; t += 10) {
        const f = moveFrame(m, t)!;
        expect(f, `${m} ${t}`).toBeTruthy();
        for (const n of [f.x, f.y, f.bx, f.by]) expect(Number.isInteger(n), `${m} ${t}`).toBe(true);
      }
      if (m !== 'down') expect(moveFrame(m, end), m).toBeNull();
    }
  });

  it('a strike and a win take no longer than the answer is shown; the fallen stay down', () => {
    expect(moveMs('strike')).toBeLessThanOrEqual(500);
    expect(moveMs('cheer')).toBeLessThanOrEqual(1200);
    expect(moveFrame('down', 60000)?.lying).toBe(true);
  });
});

describe('a figure that was hit', () => {
  // The figure's own idle movement is off as long as one of these classes is on it.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const figure = () => {
    const on = new Set<string>();
    const classList = { add: (...c: string[]) => c.forEach((x) => on.add(x)), remove: (...c: string[]) => c.forEach((x) => on.delete(x)) };
    return { el: { classList, offsetWidth: 1 } as unknown as HTMLElement, on };
  };

  it('goes back to its own movement', () => {
    const { el, on } = figure();
    kick(el, 'hit');
    expect([...on]).toEqual(['hit']);
    vi.advanceTimersByTime(800);
    expect([...on]).toEqual([]);
  });

  it('shows the newest of two hits to its end', () => {
    const { el, on } = figure();
    kick(el, 'hit');
    vi.advanceTimersByTime(600);
    kick(el, 'dodge');
    expect([...on]).toEqual(['dodge']);
    vi.advanceTimersByTime(300);
    expect([...on]).toEqual(['dodge']); // the first timer does not take it away
    vi.advanceTimersByTime(500);
    expect([...on]).toEqual([]);
    expect(ONE_SHOT).toContain('hit-crit');
  });
});
