import { HAIR_COLORS, type Look } from '../core/look';
// Since 0.6.x the map ground and buildings use Kenney Tiny Town tiles (see renderMapCanvas); since 画风统一 the hero,
// NPCs and monsters are Kenney Tiny Dungeon tiles. Fire, signs, glow and markers are still drawn in code.

import { makeRng } from '../core/rng';
import { MAP_H, MAP_W, TILE, T, type MapData } from './map';
import { REGION_DEF } from '../data/zones';
import { BEYOND, buildingTile, onSand, pictureTile, sandTile, treeTiles } from './mapTiles';
import { drawProp } from './townProps';

export const PAL = {
  void: '#07040a',
  ground: '#0f090b',
  groundDot: '#2a1115',
  ash: '#151012',
  ashDot: '#3b2c2e',
  road: '#140d10',
  roadLine: '#25171b',
  brick: '#4b1519',
  brickHi: '#7a2429',
  mortar: '#1b0a0c',
  roof: '#22090c',
  roofHi: '#3a1015',
  rubble: '#3a1316',
  rubbleHi: '#5e1d22',
  tree: '#4a1a1d',
  fog: '#231b1e',
  fogHi: '#3a2d31',
  lampPost: '#3d3940',
  lampLight: '#ff4a4a',
  tent: '#3a1517',
  tentHi: '#7a2b2e',
  crate: '#2e1a14',
  crateHi: '#57301f',
  door: '#000000',
  sigil: '#ff2f45',
  bone: '#e8dccf',
  ember: '#ff7a2a',
  gold: '#ffcf4a',
};

type Ctx = CanvasRenderingContext2D;

function px(c: Ctx, x: number, y: number, color: string, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function drawTile(c: Ctx, t: number, ox: number, oy: number, seed: number) {
  const r = makeRng(seed);
  const fill = (color: string) => px(c, ox, oy, color, TILE, TILE);
  // new layout tiles fall back to their nearest classic look on the dark maps
  if (t === T.Rail) t = T.Road;
  else if (t === T.Keep) t = T.Wall;
  else if (t === T.Prop) t = T.Ground;
  switch (t) {
    case T.Ground:
      fill(PAL.ground);
      for (let i = 0; i < 3; i++) if (r() < 0.6) px(c, ox + Math.floor(r() * 16), oy + Math.floor(r() * 16), PAL.groundDot);
      break;
    case T.Ash:
      fill(PAL.ash);
      for (let i = 0; i < 5; i++) if (r() < 0.7) px(c, ox + Math.floor(r() * 16), oy + Math.floor(r() * 16), PAL.ashDot);
      break;
    case T.Road:
      fill(PAL.road);
      for (let y = 0; y < 16; y += 4) {
        const off = (y / 4) % 2 ? 4 : 0;
        for (let x = off; x < 16; x += 8) px(c, ox + x, oy + y, PAL.roadLine, 7, 1);
      }
      if (r() < 0.3) px(c, ox + Math.floor(r() * 14), oy + Math.floor(r() * 14), PAL.groundDot, 2, 1);
      break;
    case T.Wall:
      fill(PAL.mortar);
      for (let y = 0; y < 16; y += 4) {
        const off = (y / 4) % 2 ? 4 : 0;
        for (let x = -4 + off; x < 16; x += 8) {
          const bx = Math.max(0, x);
          const bw = Math.min(7, 16 - bx, x + 7 - bx);
          if (bw > 0) {
            px(c, ox + bx, oy + y, PAL.brick, bw, 3);
            px(c, ox + bx, oy + y, PAL.brickHi, bw, 1);
          }
        }
      }
      if (r() < 0.25) px(c, ox + 3 + Math.floor(r() * 8), oy + 6, PAL.void, 3, 4); // a broken window
      break;
    case T.Roof:
      fill(PAL.roof);
      for (let y = 1; y < 16; y += 3) px(c, ox, oy + y, PAL.roofHi, 16, 1);
      break;
    case T.Rubble:
      fill(PAL.ground);
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(r() * 12);
        const y = Math.floor(r() * 12);
        const w = 2 + Math.floor(r() * 4);
        px(c, ox + x, oy + y, PAL.rubble, w, 2 + Math.floor(r() * 3));
        px(c, ox + x, oy + y, PAL.rubbleHi, w, 1);
      }
      break;
    case T.Tree: {
      fill(PAL.ground);
      const col = PAL.tree;
      px(c, ox + 7, oy + 5, col, 2, 11);
      px(c, ox + 4, oy + 3, col, 1, 4);
      px(c, ox + 5, oy + 6, col, 2, 1);
      px(c, ox + 9, oy + 4, col, 3, 1);
      px(c, ox + 11, oy + 1, col, 1, 4);
      px(c, ox + 6, oy + 1, col, 1, 3);
      px(c, ox + 3, oy + 15, col, 10, 1);
      break;
    }
    case T.Fog:
      fill(PAL.fog);
      for (let i = 0; i < 10; i++) px(c, ox + Math.floor(r() * 16), oy + Math.floor(r() * 16), PAL.fogHi, 2, 1);
      break;
    case T.Water:
      fill(PAL.void);
      for (let i = 0; i < 4; i++) px(c, ox + Math.floor(r() * 13), oy + Math.floor(r() * 16), PAL.fogHi, 3, 1);
      break;
    case T.Crop:
      fill(PAL.ground);
      for (let i = 0; i < 3; i++) px(c, ox + 3 + i * 4, oy + 5, PAL.groundDot, 2, 7);
      break;
    case T.Lamp:
      fill(PAL.road);
      px(c, ox + 7, oy + 4, PAL.lampPost, 2, 12);
      px(c, ox + 5, oy + 1, PAL.lampPost, 6, 2);
      px(c, ox + 6, oy + 3, PAL.lampLight, 4, 2);
      break;
    case T.Tent:
      fill(PAL.ash);
      for (let y = 0; y < 13; y++) {
        const w = Math.round((y + 1) * 1.15);
        px(c, ox + 8 - Math.floor(w / 2), oy + 2 + y, PAL.tent, w, 1);
        px(c, ox + 8 - Math.floor(w / 2), oy + 2 + y, PAL.tentHi, 1, 1);
        px(c, ox + 8 + Math.ceil(w / 2) - 1, oy + 2 + y, PAL.tentHi, 1, 1);
      }
      px(c, ox + 7, oy + 9, PAL.void, 2, 6);
      break;
    case T.Crate:
      fill(PAL.ground);
      px(c, ox + 3, oy + 4, PAL.crate, 10, 10);
      px(c, ox + 3, oy + 4, PAL.crateHi, 10, 1);
      px(c, ox + 3, oy + 8, PAL.crateHi, 10, 1);
      px(c, ox + 7, oy + 4, PAL.crateHi, 1, 10);
      break;
    case T.Door:
      fill(PAL.mortar);
      px(c, ox + 2, oy, PAL.door, 12, 16);
      px(c, ox + 7, oy + 6, PAL.sigil, 2, 4);
      px(c, ox + 5, oy + 7, PAL.sigil, 6, 1);
      break;
  }
}

// 地块 (0.6.x 小修): Kenney Tiny Town tiles (CC0, public/art/kenney-tiny-town.png) recoloured by brightness.
// Docs: only dark reds, walkable ground one step brighter than walls and houses, hidden side paths only the two
// darkest steps; fog, lamps, tents and the boss door stay code-drawn (they are markers). ?oldmap is untouched.
const MAP_SHADES = ['#0b0506', '#1d0a0c', '#341214', '#4e191c'];
const RAMP_WALL = [0, 1, 2];
const RAMP_FLOOR = [1, 2, 3];
const RAMP_HIDDEN = [0, 1, 1];
const TOWN_COLS = 12;
/** Town tile indices per map tile type and region (several = picked by position). */
const TOWN: Record<1 | 2 | 3, Partial<Record<number, number[]>>> = {
  1: { [T.Ground]: [0, 0, 0, 0, 0, 0, 0, 1], [T.Ash]: [25, 25, 37], [T.Road]: [25, 24, 26], [T.Wall]: [72, 73, 75, 72, 84], [T.Roof]: [64, 65, 66], [T.Rubble]: [43], [T.Tree]: [4, 16, 28, 5], [T.Crate]: [130, 106] },
  2: { [T.Ground]: [0, 0, 0, 0, 0, 0, 0, 1], [T.Ash]: [25, 37], [T.Road]: [126], [T.Wall]: [76, 77, 79, 76, 88], [T.Roof]: [52, 53, 54], [T.Rubble]: [43], [T.Tree]: [3, 15, 27, 5], [T.Crate]: [130, 106, 57] },
  3: { [T.Ground]: [0, 0, 0, 0, 0, 0, 0, 1], [T.Ash]: [109, 108], [T.Road]: [126], [T.Wall]: [76, 77, 79, 88, 77], [T.Roof]: [48, 49, 50], [T.Rubble]: [43], [T.Tree]: [16, 28, 4], [T.Crate]: [130, 131] },
};
const OVERLAY = new Set<number>([T.Tree, T.Crate]);
const FLOORISH = new Set<number>([T.Ground, T.Ash, T.Road, T.Rubble]);

const tinted = new Map<string, HTMLCanvasElement>();
function townTile(sheet: CanvasImageSource, tile: number, ramp: number[], palette: readonly string[] = MAP_SHADES): HTMLCanvasElement {
  const key = `${tile}:${ramp.join('')}:${palette.join('')}`;
  const hit = tinted.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sheet, (tile % TOWN_COLS) * 16, Math.floor(tile / TOWN_COLS) * 16, 16, 16, 0, 0, 16, 16);
  const img = ctx.getImageData(0, 0, 16, 16);
  const d = img.data;
  const shades = ramp.map((i) => palette[i]).map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)));
  // Stretch each tile's own brightness range over the ramp, so pale tiles (stone, walls) keep their detail.
  const lums: number[] = [];
  for (let i = 0; i < d.length; i += 4) lums.push(d[i + 3] < 8 ? -1 : (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255);
  const seen = lums.filter((v) => v >= 0);
  const lo = Math.min(...seen);
  const span = Math.max(0.25, Math.max(...seen) - lo);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const lum = (lums[i / 4] - lo) / span;
    const c = shades[Math.min(shades.length - 1, Math.floor(lum * shades.length))];
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tinted.set(key, cv);
  return cv;
}

// 明亮地图 (Lucas 2026-11-25): everyday regions show the Kenney Tiny Town / Tiny Farm tiles in their own colours, each
// region with its own tile choice and a light colour grade; red-black stays for 蚀变 maps, bosses and 零号站台.
// Tile numbers from 1000 up are Tiny Farm tiles (1000 + index in its sheet).
export interface BrightStyle {
  ground: number[];
  road: number[];
  ash: number[];
  roof: 'red' | 'blue';
  wall: 'wood' | 'stone';
  rubble: number[];
  tree: number[];
  crate: number[];
  crop?: number[];
  /** Castle walls / theatre seats (T.Keep), picked by column. */
  keep?: number[];
  water?: string;
  /** Light colour grade over the whole map (soft-light), e.g. a cool mist for the harbour. */
  tint?: string;
  tintAlpha?: number;
  fog: string;
}
/** Code-drawn floors (procTile below). */
export const PLANKS = -1, SLABS = -2, COBBLE = -3, PARQUET = -4, MARBLE = -6;
// 1.0.108: mostly plain grass, now and then a tuft or a flower, so the route and the figures stand out.
const GRASS = [...Array<number>(17).fill(0), 1, 1, 1, 1, 2];
const MEADOW = [...Array<number>(13).fill(0), 1, 1, 1, 2, 2];
/** Sandy ground: drawn with its edges and corners (mapTiles.ts sandTile), whatever floor it lies on. */
const SAND = [25];
const STONE = [109];
const F = (n: number) => 1000 + n;
const CROPS = [F(5), F(6), F(18), F(30), F(42), F(54), F(17), F(41)];
/** Trees: 15 / 16 = the trunks of the tall yellow / green ones (mapTiles.ts puts the crown on), 27 / 28 small ones, 5 a bush. */
const base = { rubble: [43, 5], tree: [16, 16, 28, 5], crate: [130, 131, 106], crop: CROPS, water: '#5ab4dc' };
export const BRIGHT: Record<number, BrightStyle> = {
  // 余烬营地: a wild meadow camp, red tents, sandy tracks
  1: { ...base, ground: GRASS, road: SAND, ash: SAND, roof: 'red', wall: 'wood', rubble: [43, 5, 29], fog: '#e8efe4' },
  // 面包集市: golden wheat light, wooden stalls and red roofs, hay bales
  2: { ...base, ground: MEADOW, road: SAND, ash: SAND, roof: 'red', wall: 'wood', tree: [15, 15, 27, 16], crate: [130, 106, 57, F(96), F(97)], crop: [F(66), F(66), F(67), F(54), F(42)], tint: '#ffcf70', tintAlpha: 0.16, water: '#62c4e0', fog: '#f6eed6' },
  // 铁轨镇: rust and brick, autumn trees, gravel tracks
  3: { ...base, ground: GRASS, road: SAND, ash: STONE, roof: 'red', wall: 'stone', tree: [15, 15, 27], crate: [130, 131, 107], tint: '#e0905a', tintAlpha: 0.15, fog: '#eee4dc' },
  // 租屋城: stone terraces, blue roofs, cobbled streets
  4: { ...base, ground: [COBBLE], road: STONE, ash: STONE, roof: 'blue', wall: 'stone', tree: [5, 28, 16], fog: '#eef0f2' },
  // 泉疗镇: flower meadows round the spring, warm pink light
  5: { ...base, ground: MEADOW, road: SAND, ash: SAND, roof: 'red', wall: 'stone', rubble: [43, 29, F(83)], tree: [5, 16, 28, F(39)], tint: '#ffb3c8', tintAlpha: 0.14, water: '#62c4e0', fog: '#fbeff2' },
  // 雾港: sandy quays, autumn trees, cool sea air
  6: { ...base, ground: [PLANKS], road: STONE, ash: SAND, roof: 'blue', wall: 'wood', tree: [15, 15, 27], crate: [130, 106, 107, F(85)], tint: '#8fc6ff', tintAlpha: 0.2, water: '#3f9fd0', fog: '#dfeaf2' },
  // 印章城: formal stone, red roofs, golden light on the squares
  7: { ...base, ground: [SLABS], road: [COBBLE], ash: STONE, roof: 'red', wall: 'stone', tree: [5, 16], tint: '#ffe08a', tintAlpha: 0.12, fog: '#f2efe4' },
  // 工坊城: sandy yards, wooden halls, orange evening
  9: { ...base, ground: [SLABS], road: SAND, ash: SAND, roof: 'red', wall: 'wood', rubble: [43, 105, F(96)], tree: [15, 27], crate: [130, 106, 57, F(96), F(97)], tint: '#ff9e5c', tintAlpha: 0.12, water: '#4aa6cf', fog: '#efe6dc' },
  // 电波塔: cool stone, blue roofs, violet glow
  10: { ...base, ground: [COBBLE], road: STONE, ash: STONE, roof: 'blue', wall: 'stone', tree: [16, 28], tint: '#b0a8ff', tintAlpha: 0.12, fog: '#ecebf6' },
  // 心巷: cottages and gardens, soft rose light
  12: { ...base, ground: MEADOW, road: SAND, ash: SAND, roof: 'red', wall: 'wood', rubble: [29, F(83)], tree: [16, 5, 15, F(39)], tint: '#ff8fbf', tintAlpha: 0.12, fog: '#f8ecf1' },
  // 议会堡: limestone blue, castle brick, deep moat
  13: { ...base, ground: [SLABS], road: [COBBLE], ash: STONE, roof: 'blue', wall: 'stone', keep: [126], tree: [16, 28, 16], tint: '#9fc3e6', tintAlpha: 0.2, water: '#3d8fc4', fog: '#e9eff5' },
  // 铸币场: gold light on canals and merchant houses
  14: { ...base, ground: [COBBLE], road: SAND, ash: SAND, roof: 'red', wall: 'wood', tree: [16, 5], crate: [130, 106, 57, F(97)], tint: '#ffd36b', tintAlpha: 0.2, water: '#3fa7c9', fog: '#f4ecd8' },
  // 面具剧场: magenta evening, wooden benches round the stage, flower gardens
  16: { ...base, ground: MEADOW, road: SAND, ash: SAND, roof: 'red', wall: 'stone', keep: [F(98), F(99)], rubble: [F(83), 29, 2], tree: [5, 16], tint: '#d58ad8', tintAlpha: 0.2, fog: '#f3eaf4' },
  // 档案深处: parchment brown, hedge rows, ruins
  17: { ...base, ground: [PARQUET], road: STONE, ash: SAND, roof: 'red', wall: 'wood', tree: [5, 5, 5, 16], rubble: [43, 105], tint: '#e8c48f', tintAlpha: 0.25, fog: '#f1eadf' },
  // 天平庭: cold white marble, pools and columns
  18: { ...base, ground: [MARBLE], road: [COBBLE], ash: STONE, roof: 'blue', wall: 'stone', tree: [16, 28], tint: '#dfe8f0', tintAlpha: 0.3, water: '#7cc2df', fog: '#f2f5f8' },
  // 沉默之心: a pale, almost colourless lake
  20: { ...base, ground: GRASS, road: SAND, ash: STONE, roof: 'blue', wall: 'stone', tree: [16, 28, 5], tint: '#c8c8c8', tintAlpha: 0.35, water: '#9fbfcc', fog: '#efefef' },
};

// 美术和动画 2.0 (Lucas 2026-12-09, 方案 3): code-drawn floors, so a harbour stands on planks and an archive on
// parquet instead of tinted grass (tinting the 39–42 dirt-edge tiles made orange ground with green stripes).
// Negative tile numbers in BrightStyle.ground / road pick these.
function procTile(tile: number, c: CanvasRenderingContext2D, x: number, y: number) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 7, 668265263);
  const r = () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296;
  const R = (px: number, py: number, w: number, hh: number, col: string) => { c.fillStyle = col; c.fillRect(x + px, y + py, w, hh); };
  if (tile === PLANKS) {
    R(0, 0, 16, 16, '#bf8f5a');
    for (let b = 0; b < 4; b++) {
      const yy = b * 4, cut = Math.floor(r() * 16), tone = r() < 0.5 ? '#c99a63' : '#b4844f';
      R(0, yy, 16, 3, tone);
      R(0, yy + 3, 16, 1, '#a0723f');
      R(cut, yy, 1, 3, '#a0723f');
      if (r() < 0.3) R((cut + 3) % 16, yy + 1, 1, 1, '#8c6036');
    }
  } else if (tile === SLABS || tile === MARBLE) {
    const [base, seam, fleck] = tile === SLABS ? ['#cfcac0', '#aaa499', '#bdb7ab'] : ['#eef1f4', '#cfd5dc', '#dde3e9'];
    R(0, 0, 16, 16, base);
    const off = (Math.floor(y / 16) % 2) * 8;
    R(0, 7, 16, 1, seam); R(0, 15, 16, 1, seam);
    R((off + 7) % 16, 0, 1, 7, seam); R((off + 15) % 16, 8, 1, 7, seam);
    for (let i = 0; i < 4; i++) R(Math.floor(r() * 15), Math.floor(r() * 15), tile === MARBLE ? 3 : 1, 1, fleck);
  } else if (tile === COBBLE) {
    R(0, 0, 16, 16, '#8f8a82');
    for (let row = 0; row < 4; row++) {
      const oy2 = row * 4, ox2 = row % 2 ? 2 : 0;
      for (let col = -1; col < 4; col++) {
        const sx = ox2 + col * 5;
        const tone = ['#b9b3a9', '#aaa49a', '#c4beb4'][Math.floor(r() * 3)]!;
        R(Math.max(0, sx), oy2, Math.min(4, 16 - Math.max(0, sx)) - (sx < 0 ? -sx : 0), 3, tone);
        if (sx >= 0 && sx < 15) R(sx, oy2, 1, 1, '#d6d1c8');
      }
    }
  } else if (tile === PARQUET) {
    R(0, 0, 16, 16, '#a6743f');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const horiz = (i + j) % 2 === 0;
        const tone = r() < 0.5 ? '#ac7944' : '#a2703c';
        if (horiz) { R(i * 4, j * 4, 4, 2, tone); R(i * 4, j * 4 + 2, 4, 1, tone); R(i * 4, j * 4 + 3, 4, 1, '#94653a'); }
        else { R(i * 4, j * 4, 2, 4, tone); R(i * 4 + 2, j * 4, 1, 4, tone); R(i * 4 + 3, j * 4, 1, 4, '#94653a'); }
      }
  }
}

function rawTile(town: CanvasImageSource, farm: CanvasImageSource | null, tile: number, c: CanvasRenderingContext2D, x: number, y: number) {
  if (tile < 0) return procTile(tile, c, x, y);
  const sheet = tile >= 1000 ? farm : town;
  if (!sheet) return;
  const n = tile >= 1000 ? tile - 1000 : tile;
  c.drawImage(sheet, (n % TOWN_COLS) * 16, Math.floor(n / TOWN_COLS) * 16, 16, 16, x, y, 16, 16);
}

/** Rows of the 16 px door tile that make a door 32 px high: arch, planks, knob, planks, sill. */
const TALL_DOOR = [0, 1, 2, 3, 4, 5, 6, ...Array<number>(11).fill(7), 10, 11, 12, ...Array<number>(8).fill(7), 13, 14, 15];

/** The sand and stones tiles without the grass they are drawn on (sheet rows 1–3), so they can lie on any floor. */
const STONES = 43;
function withoutGrass(town: CanvasImageSource): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = TOWN_COLS * 16;
  cv.height = 4 * 16;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(town, 0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height);
  const img = c.getImageData(0, 0, cv.width, cv.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] && d[i + 1] > d[i + 2]) d[i + 3] = 0;
  c.putImageData(img, 0, 0);
  return cv;
}

/** The bright map: tiles in their own colours, roofs and walls joined into houses; hidden side paths dimmed; fog
 *  drawn as pale mist, water as a shaded pond. BEYOND columns wider than the map. */
export function renderBrightMap(m: MapData, town: CanvasImageSource, farm: CanvasImageSource | null, hidden: Array<{ x: number; y: number }>, style: BrightStyle): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const wide = MAP_W + BEYOND;
  cv.width = wide * TILE;
  cv.height = MAP_H * TILE;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  const at = (x: number, y: number) => pictureTile(m.tiles, x, y);
  const roofBase = style.roof === 'red' ? 52 : 48;
  const wallBase = style.wall === 'wood' ? 72 : 76;
  const WALL = { left: wallBase, mid: wallBase + 1, right: wallBase + 3, window: wallBase + 12, door: wallBase + 13 };
  // Sand (roads and yards) with its edges and corners.
  const sand = new Set<number>([...(style.road === SAND ? [T.Road] : []), ...(style.ash === SAND ? [T.Ash] : [])]);
  const grassy = style.ground.every((n) => n >= 0 && n <= 2);
  const bare = grassy ? town : withoutGrass(town);
  const stones = (ox: number, oy: number) => rawTile(bare, farm, STONES, c, ox, oy);
  /** The same pick for the same tile every time. */
  const dice = (x: number, y: number): number => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  // The floor first, everywhere: a cobble reaches a pixel into the tile beside it, which must not land on the sand.
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < wide; x++) if (at(x, y) !== T.Fog) rawTile(town, farm, style.ground[dice(x, y) % style.ground.length], c, x * TILE, y * TILE);
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < wide; x++) {
      const t = at(x, y);
      const seed = x * 7349 + y * 1931;
      const hsh = dice(x, y);
      const pick = (xs: number[]) => xs[hsh % xs.length];
      const ox = x * TILE;
      const oy = y * TILE;
      /** Sand under whatever stands here, if this is a sandy place. */
      const ground = () => {
        if (!onSand(at, x, y, sand)) return;
        sandTile(at, x, y, sand).forEach((n, i) => {
          const qx = (i % 2) * 8, qy = (i >> 1) * 8;
          c.drawImage(bare, (n % TOWN_COLS) * 16 + qx, Math.floor(n / TOWN_COLS) * 16 + qy, 8, 8, ox + qx, oy + qy, 8, 8);
        });
        // a pebble here and there, so a wide yard is not one flat colour
        if (hsh % 7 === 0) {
          const px0 = ox + 3 + ((hsh >>> 4) % 9), py0 = oy + 3 + ((hsh >>> 9) % 9);
          c.fillStyle = hsh & 8 ? '#cf8254' : '#fec99c';
          c.fillRect(px0, py0, hsh & 16 ? 2 : 1, 1);
        }
      };
      const house = buildingTile(at, x, y);
      if (house) {
        if (house.k === 'fence' || house.k === 'stones') ground();
        if (house.k === 'stones') stones(ox, oy);
        else rawTile(town, farm, house.k === 'fence' ? house.tile : house.k === 'wall' ? WALL[house.part] : roofBase + (house.top ? 0 : 12) + house.col, c, ox, oy);
        continue;
      }
      switch (t) {
        case T.Fog:
          c.fillStyle = style.fog;
          c.fillRect(ox, oy, TILE, TILE);
          break;
        case T.Water: {
          c.fillStyle = style.water ?? '#5ab4dc';
          c.fillRect(ox, oy, TILE, TILE);
          c.fillStyle = 'rgba(255,255,255,0.35)';
          const r = makeRng(seed);
          for (let i = 0; i < 2; i++) c.fillRect(ox + Math.floor(r() * 12), oy + Math.floor(r() * 14), 3 + Math.floor(r() * 3), 1);
          // a pale shore line where the water meets land above / left
          c.fillStyle = 'rgba(225,245,255,0.8)';
          if (at(x, y - 1) !== T.Water && at(x, y - 1) !== T.Fog) c.fillRect(ox, oy, TILE, 2);
          if (at(x - 1, y) !== T.Water && at(x - 1, y) !== T.Fog) c.fillRect(ox, oy, 2, TILE);
          break;
        }
        case T.Road:
        case T.Ash:
          if (sand.has(t)) ground();
          else rawTile(town, farm, pick(t === T.Road ? style.road : style.ash), c, ox, oy);
          break;
        case T.Tree: {
          ground();
          const tree = treeTiles(pick(style.tree), at(x, y - 1));
          rawTile(town, farm, tree.tile, c, ox, oy);
          if (tree.crown) rawTile(town, farm, tree.crown, c, ox, oy - TILE);
          break;
        }
        case T.Rubble: {
          ground();
          const n = pick(style.rubble);
          if (n === STONES) stones(ox, oy);
          else rawTile(town, farm, n, c, ox, oy);
          break;
        }
        case T.Crate:
          ground();
          rawTile(town, farm, pick(style.crate), c, ox, oy);
          break;
        case T.Crop:
          ground();
          rawTile(town, farm, F(1), c, ox, oy);
          rawTile(town, farm, pick(style.crop ?? CROPS), c, ox, oy);
          break;
        case T.Rail:
          rawTile(town, farm, 40, c, ox, oy);
          c.fillStyle = '#6b4226';
          for (let k = 1; k < 16; k += 4) c.fillRect(ox + k, oy + 3, 2, 10);
          c.fillStyle = '#a7adb5';
          c.fillRect(ox, oy + 5, TILE, 1);
          c.fillRect(ox, oy + 10, TILE, 1);
          break;
        case T.Keep: {
          const ks = style.keep ?? [126];
          if (ks[0] >= 1000) ground();
          rawTile(town, farm, ks[x % ks.length], c, ox, oy);
          break;
        }
        case T.Lamp:
          ground();
          c.fillStyle = '#3b3a44';
          c.fillRect(ox + 7, oy + 4, 2, 12);
          c.fillRect(ox + 5, oy + 1, 6, 2);
          c.fillStyle = '#ffd36b';
          c.fillRect(ox + 6, oy + 3, 4, 2);
          break;
        case T.Tent:
          ground();
          for (let yy = 0; yy < 13; yy++) {
            const w = Math.round((yy + 1) * 1.15);
            c.fillStyle = '#e07a3c';
            c.fillRect(ox + 8 - Math.floor(w / 2), oy + 2 + yy, w, 1);
            c.fillStyle = '#ffb36b';
            c.fillRect(ox + 8 - Math.floor(w / 2), oy + 2 + yy, 1, 1);
          }
          c.fillStyle = '#5a2a14';
          c.fillRect(ox + 7, oy + 9, 2, 6);
          break;
        case T.Ground:
        case T.Prop:
          ground();
          break;
        case T.Door:
          // The region's gate is two tiles high: the sheet's door with its middle rows drawn out.
          if (at(x, y - 1) === T.Door) break;
          TALL_DOOR.forEach((row, i) => c.drawImage(town, (WALL.door % TOWN_COLS) * 16, Math.floor(WALL.door / TOWN_COLS) * 16 + row, 16, 1, ox, oy + i, 16, 1));
          break;
        default:
          drawTile(c, t, ox, oy, seed);
      }
      if (t === T.Road || t === T.Ash) {
        // the pale plaza stone would glare next to grass: give it a warm cobble shade
        if (pick(t === T.Road ? style.road : style.ash) === 109) {
          c.fillStyle = 'rgba(150,120,90,0.28)';
          c.fillRect(ox, oy, TILE, TILE);
        }
      }
    }
  // Hidden side paths lie in the shade, deepest in the middle (after the loop: a tree's crown reaches into the tile above).
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      const d = Math.min(...hidden.map((h) => Math.hypot(h.x - x, h.y - y)));
      if (at(x, y) === T.Fog || d > 5.5) continue;
      c.fillStyle = `rgba(20,30,40,${d < 2.5 ? 0.45 : d < 3.6 ? 0.34 : d < 4.6 ? 0.22 : 0.1})`;
      c.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  // 主城小物件 (UI 2.0 方案 6): props over their ground tiles, under the region's light tint.
  for (const p of m.props ?? []) drawProp(c, p, p.x * TILE, p.y * TILE);
  if (style.tint) {
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = style.tintAlpha ?? 0.15;
    c.fillStyle = style.tint;
    c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  return cv;
}

/** A Tiny Dungeon figure in its own colours (bright maps). */
export function rawFigure(sheet: CanvasImageSource, tile: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx = cv.getContext('2d')!;
  ctx.drawImage(sheet, (tile % 12) * 16, Math.floor(tile / 12) * 16, 16, 16, 0, 0, 16, 16);
  return cv;
}

/** The whole static map as one canvas (cheap to render, crisp when scaled). With the Town sheet loaded the ground,
 *  walls, roofs, rubble, trees and crates use Kenney tiles; `hidden` are tile spots of hidden side paths. */
export function renderMapCanvas(m: MapData, sheet?: CanvasImageSource | null, hidden: Array<{ x: number; y: number }> = [], shades: readonly string[] = MAP_SHADES): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const wide = MAP_W + BEYOND;
  cv.width = wide * TILE;
  cv.height = MAP_H * TILE;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  const set = TOWN[(REGION_DEF[m.region]?.look ?? m.region ?? 1) as 1 | 2 | 3] ?? TOWN[1];
  // 0.7/0.8 各区色调: the caller passes the region's map shades (src/game/palette.ts); default is the red-black map.
  const pal = shades;
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < wide; x++) {
      const t0 = pictureTile(m.tiles, x, y);
      const t = t0 === T.Prop ? T.Ground : t0;
      const seed = x * 7349 + y * 1931;
      const list = sheet ? set[t] : undefined;
      if (!list) {
        drawTile(c, t, x * TILE, y * TILE, seed);
        continue;
      }
      const dark = hidden.some((h) => Math.abs(h.x - x) <= 4 && Math.abs(h.y - y) <= 4);
      const ramp = dark ? RAMP_HIDDEN : FLOORISH.has(t) ? RAMP_FLOOR : RAMP_WALL;
      const pickOf = (xs: number[]) => xs[(seed >>> 3) % xs.length];
      if (OVERLAY.has(t)) c.drawImage(townTile(sheet!, pickOf(set[T.Ground]!), dark ? RAMP_HIDDEN : RAMP_FLOOR, pal), x * TILE, y * TILE);
      c.drawImage(townTile(sheet!, pickOf(list), OVERLAY.has(t) && !dark ? RAMP_WALL : ramp, pal), x * TILE, y * TILE);
    }
  // 主城小物件 on dark (蚀变) maps: the same props, sunk into the map's shades.
  if (m.props?.length) {
    const pc = document.createElement('canvas');
    pc.width = cv.width;
    pc.height = cv.height;
    const p2 = pc.getContext('2d')!;
    for (const p of m.props) drawProp(p2, p, p.x * TILE, p.y * TILE);
    p2.globalCompositeOperation = 'color';
    p2.fillStyle = pal[3] ?? '#4e191c';
    p2.fillRect(0, 0, pc.width, pc.height);
    p2.globalCompositeOperation = 'destination-in';
    for (const p of m.props) drawProp(p2, p, p.x * TILE, p.y * TILE);
    c.drawImage(pc, 0, 0);
  }
  return cv;
}

// 画风统一 (原型): people and monsters are Kenney Tiny Dungeon tiles recoloured by brightness, like the map tiles.
// Figures use the same 5-step ramp as the dialog portraits (brighter than the ground, so they read); map monsters
// use only the three darkest steps, so the glowing garbled name stays the thing you look at.
export const CHAR_RAMP = ['#1e0606', '#4e1616', '#8f1f24', '#d8333a', '#ffb4a8'];
export const SHADE_RAMP = ['#14050a', '#5a1419', '#a0242b'];
const dcache = new Map<string, HTMLCanvasElement>();
export function dungeonTile(sheet: CanvasImageSource, tile: number, ramp: string[] = CHAR_RAMP, outline?: string): HTMLCanvasElement {
  const key = `${tile}:${ramp.join('')}:${outline ?? ''}`;
  const hit = dcache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sheet, (tile % 12) * 16, Math.floor(tile / 12) * 16, 16, 16, 0, 0, 16, 16);
  const img = ctx.getImageData(0, 0, 16, 16);
  const d = img.data;
  const shades = ramp.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)));
  const solid = (i: number) => d[i + 3] >= 8;
  const was = new Uint8Array(256);
  // Stretch the tile's own brightness range over the ramp (as the map tiles do), so faces and eyes keep their detail.
  const lums: number[] = [];
  for (let i = 0; i < d.length; i += 4) lums.push(solid(i) ? (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255 : -1);
  const seen = lums.filter((v) => v >= 0);
  const lo = Math.min(...seen);
  const span = Math.max(0.25, Math.max(...seen) - lo);
  for (let i = 0; i < d.length; i += 4) {
    if (!solid(i)) continue;
    was[i / 4] = 1;
    const lum = Math.min(0.999, (lums[i / 4] - lo) / span);
    const c = shades[Math.min(shades.length - 1, Math.floor(lum * shades.length))];
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
  if (outline) {
    // Kenney figures already carry a dark outline; recolour that ring's outermost pixels to the accent colour.
    const o = [1, 3, 5].map((k) => parseInt(outline.slice(k, k + 2), 16));
    for (let p = 0; p < 256; p++) {
      if (!was[p]) continue;
      const x = p % 16, y = Math.floor(p / 16);
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx > 15 || ny > 15 || !was[ny * 16 + nx]; });
      if (edge) (d[p * 4] = o[0], d[p * 4 + 1] = o[1], d[p * 4 + 2] = o[2]);
    }
  }
  ctx.putImageData(img, 0, 0);
  dcache.set(key, cv);
  return cv;
}

const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
function shade(c: number[], f: number): number[] {
  return c.map((v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))));
}

export const heroTile = (look: Look): number => (look.gender ? 99 : 98);

/** 主角 (画风统一): a Tiny Dungeon person with the hair pixels (Kenney's hair browns, top 10 rows)
 *  recoloured to your hair colour, everything else on the red ramp. */
export function heroTinyCanvas(tile: number, color: number, sheet: CanvasImageSource, raw = false): HTMLCanvasElement {
  const red = raw ? rawFigure(sheet, tile) : dungeonTile(sheet, tile, CHAR_RAMP);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sheet, (tile % 12) * 16, Math.floor(tile / 12) * 16, 16, 16, 0, 0, 16, 16);
  const src = ctx.getImageData(0, 0, 16, 16).data;
  ctx.clearRect(0, 0, 16, 16);
  ctx.drawImage(red, 0, 0);
  const img = ctx.getImageData(0, 0, 16, 16);
  const d = img.data;
  const col = color === 0 ? [74, 60, 62] : hex(HAIR_COLORS[color]);
  for (let p = 0; p < 160; p++) {
    const i = p * 4;
    const h = '#' + [src[i], src[i + 1], src[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    if (h === '#bd6c4a') [d[i], d[i + 1], d[i + 2]] = shade(col, 1.15);
    else if (h === '#763b36') [d[i], d[i + 1], d[i + 2]] = shade(col, 0.7);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** 主角专属特征 (Lucas 2026-11-27, 「做明显一点」): a glowing open book floats at the hero's right shoulder — the 言灵
 *  the hero collects. Drawn beside the 16×16 figure (the figure keeps its size), always in its own colours, also on dark
 *  maps: 10×8 book, a two-step gold halo and twinkling sparks. `frame` 0/1 bobs it against the walk bob.
 *  Pixels: O outline, C page, G gold glyph lines, B cover. */
const CHARM_ROWS = ['.OOO..OOO.', 'OCCCOOCCCO', 'OCGGCCGGCO', 'OCCCCCCCCO', 'OCGGCCGGCO', 'OCCCCCCCCO', 'OBBBBBBBBO', '.OOOOOOOO.'];
/** Spark centres (book coords); each is a small + with a white core. */
const CHARM_SPARK = [[[-1, 0], [11, 6], [4, 10]], [[11, -1], [-1, 7], [7, 10]]];
/** Width the book (with its halo) adds on the right of the figure. */
export const CHARM_W = 11;
/** Where the charm canvas sits relative to the figure's left edge. */
export const CHARM_X = 13;

/** 一段语法全部掌握 (Lucas 2026-12-10 选 13): the book's colours by the highest band earned (core/gram/bands.ts bookTier).
 *  base = the original purple cover with the gold glow; A1 green, A2 blue, B1 purple (purple glow), B2 gold (gold
 *  cover, brighter glow). Looks only. */
export type CharmTier = 'A1' | 'A2' | 'B1' | 'B2' | null;
const CHARM_LOOK: Record<'base' | 'A1' | 'A2' | 'B1' | 'B2', { B: string; G: string; halo: string; spark: string; a: [number, number] }> = {
  base: { B: '#9b5cf0', G: '#ffb800', halo: '255, 214, 90', spark: '#ffd640', a: [0.55, 0.22] },
  A1: { B: '#3fae5a', G: '#2f9a4c', halo: '120, 230, 140', spark: '#8ff0a0', a: [0.6, 0.25] },
  A2: { B: '#3f7fe0', G: '#2f66c8', halo: '110, 170, 255', spark: '#a8ccff', a: [0.6, 0.25] },
  B1: { B: '#9b5cf0', G: '#7a3fd0', halo: '196, 140, 255', spark: '#dcb8ff', a: [0.62, 0.27] },
  B2: { B: '#e0a800', G: '#ffb800', halo: '255, 214, 90', spark: '#fff3a8', a: [0.78, 0.36] },
};
let charmTier: CharmTier = null;
/** Set the book's colours (the hero's frames and icons drawn after this use them). */
export function setCharmTier(t: CharmTier): void {
  charmTier = t;
}
const charmCache = new Map<string, HTMLCanvasElement>();
/** 16×16 canvas: halo + book + sparks; the book's top-left is at (2, 2 + frame). */
export function heroCharm(frame: number, tier: CharmTier = charmTier): HTMLCanvasElement {
  const key = `${tier ?? 'base'}${frame}`;
  const hit = charmCache.get(key);
  if (hit) return hit;
  const L = CHARM_LOOK[tier ?? 'base'];
  const col: Record<string, string> = { O: '#3f2631', C: '#fffbe8', G: L.G, B: L.B };
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const c = cv.getContext('2d')!;
  const bx = 2, by = 2 + frame;
  const solid = (x: number, y: number) => y >= 0 && y < CHARM_ROWS.length && x >= 0 && x < 10 && CHARM_ROWS[y][x] !== '.';
  for (let y = -2; y < CHARM_ROWS.length + 2; y++)
    for (let x = -2; x < 12; x++) {
      if (solid(x, y)) continue;
      let d = 9;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (solid(x + dx, y + dy)) d = Math.min(d, Math.max(Math.abs(dx), Math.abs(dy)));
      if (d > 2) continue;
      c.fillStyle = `rgba(${L.halo}, ${d === 1 ? L.a[0] : L.a[1]})`;
      c.fillRect(bx + x, by + y, 1, 1);
    }
  CHARM_ROWS.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      c.fillStyle = col[ch];
      c.fillRect(bx + i, by + j, 1, 1);
    }),
  );
  for (const [sx, sy] of CHARM_SPARK[frame]) {
    c.fillStyle = L.spark;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.fillRect(bx + sx + dx, by + sy + dy, 1, 1);
    c.fillStyle = '#ffffff';
    c.fillRect(bx + sx, by + sy, 1, 1);
  }
  charmCache.set(key, cv);
  return cv;
}

/** Hero figure: Tiny Dungeon 98 (男) / 99 (女) with your hair colour (体型 and 发型 no longer change the look); `mark` adds a
 *  thin light outline so you find yourself among NPCs (only your own hero). */
export function heroFramesKenney(look: Look, dungeon: CanvasImageSource, mark = false, raw = false): HTMLCanvasElement[] {
  const fig = heroTinyCanvas(heroTile(look), look.color, dungeon, raw);
  if (mark) {
    const c = fig.getContext('2d', { willReadFrequently: true })!;
    const img = c.getImageData(0, 0, 16, 16);
    const d = img.data;
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < 16 && y < 16 && d[(y * 16 + x) * 4 + 3] >= 8;
    const ring: number[] = [];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) if (solid(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solid(x + dx, y + dy))) ring.push(y * 16 + x);
    for (const p of ring) [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]] = [232, 220, 207];
    c.putImageData(img, 0, 0);
  }
  // The map frame is padded on both sides so the figure stays centred on its origin; the book sits on the right.
  return [0, 1].map((bob) => {
    const cv = document.createElement('canvas');
    cv.width = 16 + 2 * CHARM_W;
    cv.height = 16;
    const c = cv.getContext('2d')!;
    c.drawImage(heroCharm(bob), CHARM_W + CHARM_X, 0);
    c.drawImage(fig, CHARM_W, -bob);
    return cv;
  });
}

/** Bitmaps: '.' transparent, other chars map to colours. */
function bitmap(rows: string[], colors: Record<string, string>, scale = 1): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0].length;
  const cv = document.createElement('canvas');
  cv.width = w * scale;
  cv.height = h * scale;
  const c = cv.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.' && colors[ch]) px(c, x * scale, y * scale, colors[ch], scale, scale);
    }),
  );
  return cv;
}

const EMBER_FRAMES = [
  [
    '......o.......',
    '.....ooo......',
    '....ooyoo.....',
    '...ooyyyoo....',
    '...oyyyyyo..o.',
    '..ooyyyyyoo...',
    '..oyyywyyyo...',
    '...oyywwyo....',
    '.wwwwwwwwwwww.',
    'ww.ww.ww.ww.ww',
  ],
  [
    '.......o......',
    '......ooo.....',
    '.....ooyoo....',
    '....ooyyyo....',
    '.o..oyyyyyo...',
    '...ooyyyyyoo..',
    '...oyyywyyyo..',
    '....oyywwyo...',
    '.wwwwwwwwwwww.',
    'ww.ww.ww.ww.ww',
  ],
];
const EMBER_COLORS = { o: '#c42a1e', y: '#ff8a2a', w: '#3a2a26' };

const SIGN = [
  '.wwwwwwwwwwwwww.',
  'wbbbbbbbbbbbbbbw',
  'wbbbbbbbbbbbbbbw',
  'wbbbbbbbbbbbbbbw',
  '.wwwwwwwwwwwwww.',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
];
const SIGN_COLORS = { w: '#5a3a2a', b: '#1d1210', p: '#3a2a20' };

export interface Textures {
  fire: HTMLCanvasElement[];
  sign: HTMLCanvasElement;
  glow: HTMLCanvasElement;
  dot: HTMLCanvasElement;
}

function radialGlow(size: number, color: string): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  return cv;
}

export function makeTextures(): Textures {
  const dot = document.createElement('canvas');
  dot.width = dot.height = 2;
  px(dot.getContext('2d')!, 0, 0, '#ffffff', 2, 2);
  return {
    fire: EMBER_FRAMES.map((f) => bitmap(f, EMBER_COLORS)),
    sign: bitmap(SIGN, SIGN_COLORS),
    glow: radialGlow(128, 'rgba(255,90,50,0.55)'),
    dot,
  };
}

/** Tiny pixel icons for intents and UI, as data URLs (used by the DOM layer). */
const ICONS: Record<string, string[]> = {
  attack: ['.......xx', '......xx.', '.....xx..', 'x...xx...', '.x.xx....', '..xx.....', '.x.x.....', 'x...x....', '.........'],
  defend: ['.xxxxxxx.', 'xx.....xx', 'x..xxx..x', 'x..xxx..x', 'x...x...x', '.x.....x.', '..x...x..', '...x.x...', '....x....'],
  charge: ['..xxxxx..', '.x.....x.', 'x..xxx..x', 'x.x...x.x', 'x.x.x.x.x', 'x.x..x..x', 'x..x....x', '.x..xxxx.', '..x......'],
  heal: ['.........', '.xx...xx.', 'xxxx.xxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....'],
  wait: ['.........', '..xxxxx..', '.x.....x.', 'x..x....x', 'x..xxx..x', 'x.......x', '.x.....x.', '..xxxxx..', '.........'],
};

export function iconUrl(name: string, color: string, scale = 3): string {
  const rows = ICONS[name] ?? ICONS.wait;
  return bitmap(rows, { x: color }, scale).toDataURL();
}

/** 1.0.108: signs only — the solid blocks were big dark tiles that hid the figure under them. */
export const GLITCH = '#¤%&§';

/** A name you do not know yet: three signs, always the same three for the same word. */
export function garbled(id: string): string {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const n = GLITCH.length;
  const a = h % n, b = (a + 1 + ((h >>> 3) % (n - 1))) % n, c = (b + 1 + ((h >>> 6) % (n - 1))) % n;
  return GLITCH[a] + GLITCH[b] + GLITCH[c];
}
