// 主城小物件 (UI 2.0 方案 6) and the hero panel's paper doll.
import { describe, expect, it } from 'vitest';
import { generateMap, idx, isBlocked, MAP_W, T } from '../src/game/map';
import { TOWN_PROPS, PROP_SIZE } from '../src/game/townProps';
import { SCENES } from '../src/data/world';

describe('town props', () => {
  for (const region of Object.keys(TOWN_PROPS).map(Number)) {
    it(`region ${region}: places its set without cutting anything off`, () => {
      const m = generateMap(region as never);
      // most of the set fits (each prop needs a free tile round it)
      expect(m.props.length, `region ${region}`).toBeGreaterThanOrEqual(Math.min(5, TOWN_PROPS[region]!.length));
      // different regions read differently: the first, most characteristic prop is always placed
      expect(m.props.some((p) => p.kind === TOWN_PROPS[region]![0]!.kind)).toBe(true);
      for (const p of m.props) {
        const [w, h] = PROP_SIZE[p.kind];
        expect([p.w, p.h]).toEqual([w, h]);
        for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
          expect(m.tiles[idx(p.x + dx, p.y + dy)]).toBe(T.Prop);
          expect(p.y + dy < 23 || p.y + dy > 26, 'off the street').toBe(true);
        }
        for (const n of m.npcs) expect(Math.max(Math.abs(n.x - p.x), Math.abs(n.y - p.y)) >= 2 || Math.max(Math.abs(n.x - (p.x + w - 1)), Math.abs(n.y - (p.y + h - 1))) >= 2).toBe(true);
      }
      // scenes, NPC neighbours and the bonfire stay reachable from the start
      const seen = new Set<number>([idx(m.start.x, m.start.y)]);
      const q = [[m.start.x, m.start.y]];
      while (q.length) {
        const [x, y] = q.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x! + dx!, ny = y! + dy!;
          if (isBlocked(m, nx, ny) || seen.has(idx(nx, ny))) continue;
          seen.add(idx(nx, ny));
          q.push([nx, ny]);
        }
      }
      const near = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(idx(x + dx!, y + dy!)));
      // hidden side paths open later (some sit behind blocked tiles on purpose)
      for (const sc of SCENES.filter((s) => s.region === region && s.type !== 'hidden')) expect(near(sc.at.x, sc.at.y), sc.id).toBe(true);
      for (const n of m.npcs) expect(near(n.x, n.y), n.id).toBe(true);
      expect(near(m.bonfire.x, m.bonfire.y)).toBe(true);
      expect(MAP_W).toBe(74);
    });
  }

  it('the same region always gets the same props', () => {
    expect(generateMap(5 as never).props).toEqual(generateMap(5 as never).props);
  });
});
