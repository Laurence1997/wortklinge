/** 地图选砖 (1.0.108, 游戏设计「界面减法版 · 地图画面」): which tile of the Kenney Tiny Town sheet belongs where, read off
 *  the map around it. Sand has edges and corners, a building is roof above and one row of wall below, a wall one tile
 *  thick is a fence, a tall tree is a crown on a trunk. Nothing here draws or changes the map itself (walking, scenes and
 *  saves only know the map), so the rules are tested on small maps (test/mapTiles.test.ts). */
import { MAP_H, MAP_W, T, idx } from './map';

/** A map seen as a function; outside it is fog. */
export type TileAt = (x: number, y: number) => number;

const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

// ---- sand --------------------------------------------------------------------------------------------

/** Things that stand on whatever floor they are on. */
const ON_FLOOR = new Set<number>([T.Tent, T.Crate, T.Lamp, T.Prop, T.Rubble, T.Tree]);
/** Sand runs right up to these: no strip of grass in front of a house, a gate or the mist. */
const JOINS = new Set<number>([T.Wall, T.Roof, T.Door, T.Keep, T.Rail, T.Fog, T.Road, T.Ash]);

/** Is there sand under this tile? `sand` = the tile kinds this region covers with it (its roads, its yards). A tent or a
 *  crate in the middle of a sandy yard stands on sand, not on a green square; a single bare tile in it is sand too. */
export function onSand(at: TileAt, x: number, y: number, sand: ReadonlySet<number>): boolean {
  const t = at(x, y);
  if (sand.has(t)) return true;
  if (!ON_FLOOR.has(t) && t !== T.Ground) return false;
  const [n, e, s, w] = SIDES.map(([a, b]) => sand.has(at(x + a, y + b)));
  return t === T.Ground ? n && e && s && w : (n && s) || (e && w);
}

/** One quarter (8 × 8 px) of a sand tile: the sheet tile whose same quarter fits. `v` / `h` = is there sand above or
 *  below it, and beside it, on this quarter's side; `d` = and across the corner? 25 is plain sand, 12–14 / 24–26 / 36–38
 *  its edges and outer corners, 39–42 the inner corners. */
export function sandQuarter(right: boolean, low: boolean, v: boolean, h: boolean, d: boolean): number {
  if (v && h) return d ? 25 : low ? (right ? 41 : 42) : right ? 40 : 39;
  if (v) return right ? 26 : 24;
  if (h) return low ? 37 : 13;
  return low ? (right ? 38 : 36) : right ? 14 : 12;
}

/** The four quarters of a sand tile: top left, top right, bottom left, bottom right. */
export function sandTile(at: TileAt, x: number, y: number, sand: ReadonlySet<number>): [number, number, number, number] {
  const on = (a: number, b: number) => JOINS.has(at(x + a, y + b)) || onSand(at, x + a, y + b, sand);
  const q = (a: -1 | 1, b: -1 | 1) => sandQuarter(a > 0, b > 0, on(0, b), on(a, 0), on(a, b));
  return [q(-1, -1), q(1, -1), q(-1, 1), q(1, 1)];
}

// ---- buildings ---------------------------------------------------------------------------------------

export type BuildingTile =
  /** col: 0 left end, 1 middle, 2 right end; top = the ridge row. */
  | { k: 'roof'; col: 0 | 1 | 2; top: boolean }
  | { k: 'wall'; part: 'left' | 'mid' | 'right' | 'door' | 'window' }
  /** Tile number of the wooden fence piece. */
  | { k: 'fence'; tile: number }
  /** One wall tile on its own: what is left of a wall. */
  | { k: 'stones' };

/** Fence pieces by the sides they reach to: 1 up, 2 right, 4 down, 8 left. */
const FENCE: Record<number, number> = { 1: 71, 2: 80, 3: 68, 4: 47, 5: 59, 6: 44, 7: 56, 8: 82, 9: 70, 10: 81, 11: 81, 12: 46, 13: 58, 14: 45, 15: 45 };

const solid = (t: number): boolean => t === T.Wall || t === T.Roof;
/** A gap one tile wide in a building: its doorway, or a wall that has crumbled. */
const GAP = new Set<number>([T.Ground, T.Road, T.Ash, T.Rubble]);
const built = (at: TileAt, x: number, y: number): boolean => solid(at(x, y)) || (GAP.has(at(x, y)) && SIDES.filter(([a, b]) => solid(at(x + a, y + b))).length >= 3);

/** Part of a house: in some 2 × 2 block of wall and roof. What is not is a strip one tile thick. */
function house(at: TileAt, x: number, y: number): boolean {
  if (!built(at, x, y)) return false;
  for (const a of [-1, 0]) for (const b of [-1, 0]) if (built(at, x + a, y + b) && built(at, x + a + 1, y + b) && built(at, x + a, y + b + 1) && built(at, x + a + 1, y + b + 1)) return true;
  return false;
}

/** What to draw on a tile that belongs to a building; null = it does not. We look at a house from the front: its lowest
 *  row is the wall with door and windows, everything above that is roof (the map's own ring of walls round a roof put a
 *  wall on top of the roof). */
export function buildingTile(at: TileAt, x: number, y: number): BuildingTile | null {
  if (!house(at, x, y)) {
    if (!solid(at(x, y))) return null;
    const mask = SIDES.reduce((n, [a, b], i) => n + (built(at, x + a, y + b) ? 1 << i : 0), 0);
    return mask ? { k: 'fence', tile: FENCE[mask] } : { k: 'stones' };
  }
  const roof = (a: number, b: number) => house(at, a, b) && house(at, a, b + 1);
  if (roof(x, y)) return { k: 'roof', col: !roof(x - 1, y) ? 0 : !roof(x + 1, y) ? 2 : 1, top: !house(at, x, y - 1) };
  const wall = (a: number) => house(at, a, y) && !house(at, a, y + 1);
  let left = 0, right = 0;
  while (wall(x - left - 1)) left++;
  while (wall(x + right + 1)) right++;
  if (!left) return { k: 'wall', part: 'left' };
  if (!right) return { k: 'wall', part: 'right' };
  if (left === (left + right) >> 1) return { k: 'wall', part: 'door' };
  return { k: 'wall', part: left % 2 ? 'window' : 'mid' };
}

// ---- trees -------------------------------------------------------------------------------------------

/** Tall trees are two tiles: the crown stands on the tile above its trunk. */
const CROWN: Record<number, number> = { 15: 3, 16: 4 };
/** The one-tile tree of the same colour, where there is no room above. */
const SMALL: Record<number, number> = { 15: 27, 16: 28 };

export function treeTiles(tile: number, above: number): { tile: number; crown?: number } {
  if (!CROWN[tile]) return { tile };
  return above === T.Ground || above === T.Tree ? { tile, crown: CROWN[tile] } : { tile: SMALL[tile] };
}

// ---- footpaths ---------------------------------------------------------------------------------------

/** Columns painted right of the map: the view goes that far beside the scene panel. */
export const BEYOND = 9;
/** What reaches the edge of the map runs on out of the picture; anything else ends in open ground. */
const onward = (t: number): number => (t === T.Fog || t === T.Road || t === T.Water || t === T.Rail ? t : T.Ground);
/** A street this wide or wider at the edge runs along it, not out of it. */
const ALONG = 6;

/** The picture goes on past the map's outer streets: the mist along its top, bottom and right edge (`rim` rows, the last
 *  of them ragged) is open ground in this copy, so the camera can go far enough out that the status strip, the action bar
 *  and the scene panel cover nobody. The mist on the left stays off screen. */
export function openEdges(tiles: Uint8Array, rim: number): Uint8Array {
  const out = tiles.slice();
  /** One line inward from the edge tile (x, y); (sx, sy) = along the edge. */
  const clear = (x: number, y: number, dx: number, dy: number, sx: number, sy: number) => {
    const get = (n: number, side = 0) => {
      const a = x + dx * n + sx * side, b = y + dy * n + sy * side;
      return a < 0 || b < 0 || a >= MAP_W || b >= MAP_H ? T.Fog : out[idx(a, b)];
    };
    let n = 0;
    while (n <= rim && get(n) === T.Fog) n++;
    if (n > rim) return; // mist inside the map stays mist
    const inner = get(rim);
    let t: number = T.Ground;
    if (inner === T.Water || inner === T.Rail) (t = inner), (n = rim);
    else if (get(n) === T.Road && get(n + 1) === T.Road && get(n + 2) === T.Road) {
      let w = 1;
      for (let k = 1; get(n, k) === T.Road; k++) w++;
      for (let k = 1; get(n, -k) === T.Road; k++) w++;
      if (w < ALONG) t = T.Road;
    }
    for (let k = 0; k < n; k++) out[idx(x + dx * k, y + dy * k)] = t;
  };
  for (let y = rim; y < MAP_H - rim; y++) clear(MAP_W - 1, y, -1, 0, 0, 1);
  for (let x = 0; x < MAP_W; x++) clear(x, 0, 0, 1, 1, 0);
  for (let x = 0; x < MAP_W; x++) clear(x, MAP_H - 1, 0, -1, 1, 0);
  return out;
}

/** The tile of a picture that is BEYOND columns wider than its map; what lies above or below it goes on as its last row. */
export function pictureTile(tiles: Uint8Array, x: number, y: number): number {
  if (x < 0) return -1;
  const row = Math.min(Math.max(y, 0), MAP_H - 1);
  return x < MAP_W ? tiles[idx(x, row)] : onward(tiles[idx(MAP_W - 1, row)]);
}

/** The map as it is drawn: a footpath one tile wide joins scenes that have no road between them (the stalls and shops
 *  round a camp), so the picture shows every way you can walk and no line has to. Only open ground turns into path, and
 *  only in this copy. */
export function withPaths(tiles: Uint8Array, links: ReadonlyArray<readonly [{ x: number; y: number }, { x: number; y: number }]>): Uint8Array {
  const out = tiles.slice();
  for (const [a, b] of links) {
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    let { x, y } = a;
    // One step sideways or up at a time, so the path never touches itself only at a corner.
    for (let i = 0, j = 0; i + j <= dx + dy; ) {
      if (out[idx(x, y)] === T.Ground) out[idx(x, y)] = T.Road;
      if (i + j === dx + dy) break;
      if (j === dy || (i < dx && (i + 0.5) * dy < (j + 0.5) * dx)) (x += Math.sign(b.x - a.x)), i++;
      else (y += Math.sign(b.y - a.y)), j++;
    }
  }
  return out;
}
