// 地图操作 (1.0.108): the places round a circle, the number on each plate, and long plates growing outward.
import { describe, expect, it } from 'vitest';
import { MAP_H, TILE } from '../src/game/map';
import { clearOfBars, HERO_DY, nearestFirst, plateBelow, plateShift, SPOTS } from '../src/game/stand';
import { SCENES } from '../src/data/world';

const circle = { x: 100, y: 100 };
const at = ([dx, dy]: readonly [number, number]) => ({ x: circle.x + dx, y: circle.y + dy });

describe('where monsters stand', () => {
  it('no two places overlap each other or the hero', () => {
    for (const [i, a] of SPOTS.entries()) {
      expect(Math.hypot(a[0], a[1] - HERO_DY)).toBeGreaterThan(24);
      for (const b of SPOTS.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(24);
    }
  });

  it('there is a place for the four of a field and two extra (echo, letter)', () => expect(SPOTS.length).toBeGreaterThanOrEqual(6));
});

describe('nobody stands under the bars', () => {
  it('every field on every map keeps room for its four and one more', () => {
    for (const sc of SCENES.filter((x) => x.type === 'field')) {
      const y = sc.at.y * TILE + 8;
      const ok = SPOTS.filter(([dx, dy]) => clearOfBars(y + dy, plateBelow(dx, dy), MAP_H * TILE));
      expect(ok.slice(0, 4), sc.id).toEqual(SPOTS.slice(0, 4));
      expect(ok.length, sc.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('number 1 is the nearest', () => {
  it('counts outward from the hero, left before right', () => {
    const ms = [SPOTS[1], SPOTS[3], SPOTS[0], SPOTS[2]].map(at);
    expect(nearestFirst(ms, circle).map((m) => [m.x - 100, m.y - 100])).toEqual([SPOTS[2], SPOTS[3], SPOTS[0], SPOTS[1]].map((x) => [...x]));
  });
  it('leaves the list it was given alone', () => {
    const ms = [at(SPOTS[1]), at(SPOTS[0])];
    const copy = [...ms];
    nearestFirst(ms, circle);
    expect(ms).toEqual(copy);
  });
});

describe('name plates', () => {
  it('a short name sits over its monster', () => expect(plateShift(-30, 30)).toBe(0));
  it('a long one moves outward, to its own side, and stays off the circle', () => {
    for (const dx of [-30, 30]) {
      const s = plateShift(dx, 90);
      expect(Math.sign(s)).toBe(Math.sign(dx));
      expect(Math.abs(dx + s) - 45).toBeGreaterThanOrEqual(12);
    }
  });
  it('the ones in the middle column stay centred', () => expect(plateShift(0, 120)).toBe(0));
  it('only the one under you wears its plate below its feet', () => {
    expect(SPOTS.filter(([dx, dy]) => plateBelow(dx, dy))).toEqual([[0, 48]]);
  });
});
