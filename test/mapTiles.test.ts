// 地图画面 (1.0.108): which tile of the sheet goes where — on small maps, then on every region's real map.
import { describe, expect, it } from 'vitest';
import { generateMap, idx, MAP_H, MAP_W, T, type RegionId } from '../src/game/map';
import { BEYOND, buildingTile, onSand, openEdges, pictureTile, sandQuarter, sandTile, treeTiles, withPaths, type TileAt } from '../src/game/mapTiles';
import { neighbours, SCENES, scenesOf } from '../src/data/world';

const KEY: Record<string, number> = { '.': T.Ground, r: T.Road, a: T.Ash, W: T.Wall, R: T.Roof, t: T.Tent, '#': T.Tree };
/** A small map from text; outside it is grass. */
const map = (...rows: string[]): TileAt => (x, y) => KEY[rows[y]?.[x] ?? '.'];
const SAND = new Set<number>([T.Road, T.Ash]);

describe('sand', () => {
  it('has an edge on the grass side, a plain middle, and corners both ways', () => {
    const at = map('.....', '.rrr.', '.rrr.', '.rrr.', '.....');
    expect(sandTile(at, 2, 2, SAND)).toEqual([25, 25, 25, 25]);
    expect(sandTile(at, 1, 1, SAND)).toEqual([12, 13, 24, 25]);
    expect(sandTile(at, 3, 3, SAND)).toEqual([25, 26, 37, 38]);
    // a road that turns: the grass reaches in at the inner corner
    const bend = map('.r.', '.rr', '...');
    expect(sandTile(bend, 1, 1, SAND)[1]).toBe(40);
  });

  it('every quarter comes from the same quarter of a tile with the same neighbours', () => {
    for (const right of [false, true]) for (const low of [false, true]) for (const v of [false, true]) for (const h of [false, true]) for (const d of [false, true]) expect([12, 13, 14, 24, 25, 26, 36, 37, 38, 39, 40, 41, 42]).toContain(sandQuarter(right, low, v, h, d));
  });

  it('a tent in a sandy yard stands on sand, a tree beside a road does not', () => {
    expect(onSand(map('aaa', 'ata', 'aaa'), 1, 1, SAND)).toBe(true);
    expect(onSand(map('...', 'r#.', '...'), 1, 1, SAND)).toBe(false);
  });
});

describe('houses', () => {
  it('only the lowest row is wall, with a door in the middle; all above it is roof', () => {
    // the maps draw a ring of wall round a roof
    const at = map('.......', '.WWWWW.', '.WRRRW.', '.WWWWW.', '.......');
    const row = (y: number) => [1, 2, 3, 4, 5].map((x) => buildingTile(at, x, y));
    expect(row(1).map((t) => t!.k)).toEqual(Array(5).fill('roof'));
    expect(row(2).map((t) => t!.k)).toEqual(Array(5).fill('roof'));
    expect(row(3)).toEqual([{ k: 'wall', part: 'left' }, { k: 'wall', part: 'window' }, { k: 'wall', part: 'door' }, { k: 'wall', part: 'window' }, { k: 'wall', part: 'right' }]);
    expect(row(1)[0]).toEqual({ k: 'roof', col: 0, top: true });
    expect(row(2)[4]).toEqual({ k: 'roof', col: 2, top: false });
    expect(buildingTile(at, 0, 1)).toBeNull();
  });

  it('a doorway left open in the wall is filled as part of the house', () => {
    expect(buildingTile(map('WWW', 'WWW', 'W.W'), 1, 2)).toEqual({ k: 'wall', part: 'door' });
  });

  it('a wall one tile thick is a fence, one tile alone is rubble', () => {
    expect(buildingTile(map('.....', '.WWW.', '.....'), 2, 1)).toEqual({ k: 'fence', tile: 81 });
    expect(buildingTile(map('...', '.W.', '...'), 1, 1)).toEqual({ k: 'stones' });
  });
});

describe('trees', () => {
  it('a tall tree always has its crown; without room above it is the small one', () => {
    expect(treeTiles(15, T.Ground)).toEqual({ tile: 15, crown: 3 });
    expect(treeTiles(16, T.Tree)).toEqual({ tile: 16, crown: 4 });
    expect(treeTiles(15, T.Road)).toEqual({ tile: 27 });
    expect(treeTiles(5, T.Road)).toEqual({ tile: 5 });
  });
});

describe('the picture past the edge of the map', () => {
  const RIM = 3;
  const field = (put: (set: (x: number, y: number, t: number) => void) => void): Uint8Array => {
    const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Ground);
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2) tiles[idx(x, y)] = T.Fog;
    put((x, y, t) => (tiles[idx(x, y)] = t));
    return tiles;
  };

  it('mist along the top, the bottom and the right becomes open ground; the left and the map itself stay', () => {
    const tiles = field(() => {});
    const before = tiles.slice();
    const out = openEdges(tiles, RIM);
    expect(tiles).toEqual(before);
    expect([out[idx(30, 0)], out[idx(30, MAP_H - 1)], out[idx(MAP_W - 1, 20)]]).toEqual([T.Ground, T.Ground, T.Ground]);
    expect(out[idx(0, 20)]).toBe(T.Fog);
    expect(pictureTile(out, MAP_W + BEYOND - 1, 20)).toBe(T.Ground);
    expect(pictureTile(out, -1, 20)).toBe(-1);
  });

  it('a street that leaves the map goes on, a street along the edge does not spread', () => {
    const out = openEdges(field((set) => {
      for (let y = 30; y < MAP_H - 2; y++) set(20, y, T.Road); // out at the bottom
      for (let x = 10; x < 40; x++) set(x, 2, T.Road), set(x, 3, T.Road), set(x, 4, T.Road); // along the top
      for (let x = 50; x < MAP_W - 2; x++) set(x, 25, T.Road); // out on the right
    }), RIM);
    expect(out[idx(20, MAP_H - 1)]).toBe(T.Road);
    expect(out[idx(21, MAP_H - 1)]).toBe(T.Ground);
    expect(out[idx(25, 0)]).toBe(T.Ground);
    expect(pictureTile(out, MAP_W + 4, 25)).toBe(T.Road);
  });

  it('water runs on without a ragged shore, mist deep inside the map stays mist', () => {
    const out = openEdges(field((set) => {
      for (let x = 30; x < 40; x++) for (let y = 30; y < MAP_H - 3; y++) set(x, y, T.Water); // the ragged row below it is bare
      for (let y = 0; y < 8; y++) set(50, y, T.Fog);
    }), RIM);
    for (let x = 30; x < 40; x++) for (let k = 1; k <= 3; k++) expect(out[idx(x, MAP_H - k)]).toBe(T.Water);
    expect(out[idx(50, 0)]).toBe(T.Fog);
  });
});

describe('the real maps of every region', () => {
  const maps = [...new Set(SCENES.map((s) => s.region))].map((r) => generateMap(r as RegionId));
  const at = (tiles: Uint8Array): TileAt => (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? -1 : tiles[idx(x, y)]);

  it('no wall stands on top of a roof, and every wall and roof tile is drawn as something', () => {
    for (const m of maps) {
      const f = at(m.tiles);
      for (let y = 0; y < MAP_H; y++)
        for (let x = 0; x < MAP_W; x++) {
          const t = buildingTile(f, x, y);
          if (f(x, y) === T.Wall || f(x, y) === T.Roof) expect(t, `region ${m.region} ${x},${y}`).not.toBeNull();
          if (t?.k === 'roof') expect(['roof', 'wall'], `region ${m.region} ${x},${y}`).toContain(buildingTile(f, x, y + 1)?.k);
          if (t?.k === 'wall') expect(buildingTile(f, x, y + 1)?.k ?? 'none', `region ${m.region} ${x},${y}`).not.toBe('roof');
        }
    }
  });

  it('no pale mist is left where the camera can see it', () => {
    for (const m of maps) {
      const out = openEdges(m.tiles, 3);
      const mist = [];
      for (let y = 0; y < MAP_H; y++) for (let x = 3; x < MAP_W + BEYOND; x++) if (pictureTile(out, x, y) === T.Fog) mist.push(`${x},${y}`);
      expect(mist, `region ${m.region}`).toEqual([]);
    }
  });

  it('every way you can walk is drawn as a path, and the map you walk on stays as it is', () => {
    for (const m of maps) {
      const before = m.tiles.slice();
      const scenes = scenesOf(m.region).filter((s) => s.type !== 'hidden');
      const links = scenes.flatMap((a) => neighbours(a.id).map((id) => scenes.find((b) => b.id === id)).flatMap((b) => (b && a.id < b.id ? [[a.at, b.at] as const] : [])));
      expect(links.length).toBeGreaterThan(20);
      const drawn = withPaths(m.tiles, links);
      expect(m.tiles).toEqual(before);
      const f = at(drawn);
      for (const [a, b] of links) {
        // from circle to circle without stepping on open grass
        const seen = new Set([idx(a.x, a.y)]);
        const queue = [a as { x: number; y: number }];
        while (queue.length) {
          const p = queue.pop()!;
          for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
            const x = p.x + dx, y = p.y + dy;
            if (f(x, y) === -1 || f(x, y) === T.Ground || f(x, y) === T.Fog || seen.has(idx(x, y))) continue;
            seen.add(idx(x, y));
            queue.push({ x, y });
          }
        }
        expect(seen.has(idx(b.x, b.y)), `region ${m.region}: ${a.x},${a.y} → ${b.x},${b.y}`).toBe(true);
      }
    }
  });
});
