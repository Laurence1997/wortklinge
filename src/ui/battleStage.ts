/** 美术和动画 2.0 (Lucas 2026-12-09, 方案 2): every region gets its own code-drawn battle backdrop — the place its
 *  name promises (营地帐篷, 集市摊位, 雾港的船, 工坊的锯齿屋顶, 档案馆书架 …). 320×80 logical pixels, scaled up by CSS
 *  with object-fit: cover anchored at the bottom, so the floor line always sits FLOOR_PCT of the stage width above the
 *  bottom edge. Bright regions take their accent colour; 蚀变 maps and 秘境 get the same place in dark red. */
import { accentOf } from './theme';

export const SW = 320;
export const SH = 80;
/** The floor line: the hero and the monsters stand on it. */
export const FLOOR = 62;

type Ctx = CanvasRenderingContext2D;
interface Pal {
  sky0: string; sky1: string; far: string; mid: string; near: string; deep: string; line: string; light: string;
  ground: string; ground2: string; dark: boolean;
}

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number): string {
  const x = hex(a), y = hex(b);
  const m = (i: number) => Math.round(x[i]! + (y[i]! - x[i]!) * t).toString(16).padStart(2, '0');
  return `#${m(0)}${m(1)}${m(2)}`;
}

/** What each region's floor is made of (bright). */
const FLOORS: Record<number, [string, string]> = {
  1: ['#86b956', '#6fa344'], 2: ['#d9b56a', '#c79f52'], 3: ['#9a8f86', '#7d736b'], 4: ['#b7b2aa', '#9d978e'],
  5: ['#9ccf7a', '#86bb64'], 6: ['#b58a58', '#9a7144'], 7: ['#c9c0ae', '#b0a692'], 8: ['#7d9a5a', '#69854a'],
  9: ['#a39283', '#8a7a6c'], 10: ['#a8a6b8', '#8f8da1'], 11: ['#6fa850', '#5b9040'], 12: ['#9fcf80', '#8abb6b'],
  13: ['#c2c6cc', '#a8adb5'], 14: ['#cdb27a', '#b89c62'], 15: ['#6d6a50', '#5a5740'], 16: ['#8a4a3a', '#733b2e'],
  17: ['#a07850', '#8a6641'], 18: ['#dfe3e8', '#c8ced6'], 19: ['#9a9a9a', '#888888'], 20: ['#c9d2d4', '#b5bfc2'],
};

function palette(region: number, bright: boolean): Pal {
  if (!bright)
    return { sky0: '#0c0306', sky1: '#24080e', far: '#1c060b', mid: '#2c0b12', near: '#3a0f17', deep: '#4a1418', line: '#5a1a20',
      light: '#c8323c', ground: '#160509', ground2: '#0e0306', dark: true };
  const a = accentOf(region);
  const [g1, g2] = FLOORS[region] ?? FLOORS[1]!;
  return {
    sky0: mix(a, '#ffffff', 0.8), sky1: mix(a, '#fffaf0', 0.93), far: mix(a, '#ffffff', 0.62), mid: mix(a, '#ffffff', 0.4),
    near: mix(a, '#3a2a20', 0.15), deep: mix(a, '#2a1a14', 0.45), line: mix(g2, '#000000', 0.25), light: '#fff6d8',
    ground: g1, ground2: g2, dark: false,
  };
}

const R = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const disc = (g: Ctx, cx: number, cy: number, r: number, c: string) => {
  for (let y = -r; y <= r; y++) {
    const w = Math.round(Math.sqrt(r * r - y * y));
    R(g, cx - w, cy + y, w * 2 + 1, 1, c);
  }
};
const tri = (g: Ctx, cx: number, top: number, h: number, c: string) => {
  for (let y = 0; y < h; y++) R(g, cx - Math.round((y * 0.9) / 1), top + y, Math.round(y * 1.8) + 1, 1, c);
};
const hills = (g: Ctx, y: number, amp: number, c: string, rnd: () => number) => {
  let h = rnd() * amp;
  for (let x = 0; x < SW; x += 2) {
    h = Math.max(0, Math.min(amp, h + (rnd() - 0.5) * 3));
    R(g, x, y - h, 2, FLOOR - y + h, c);
  }
};
const pine = (g: Ctx, x: number, h: number, c: string, trunk: string) => {
  R(g, x - 1, FLOOR - 4, 3, 4, trunk);
  for (let i = 0; i < 3; i++) tri(g, x, FLOOR - 4 - h + i * (h / 4), h / 2.2, c);
};
const tree = (g: Ctx, x: number, r: number, c: string, trunk: string) => {
  R(g, x - 1, FLOOR - r - 2, 3, r + 2, trunk);
  disc(g, x, FLOOR - r * 2, r, c);
};
const house = (g: Ctx, x: number, w: number, h: number, wall: string, roof: string, win: string, rnd: () => number) => {
  R(g, x, FLOOR - h, w, h, wall);
  for (let i = 0; i < 6; i++) R(g, x - 2 + i, FLOOR - h - i, w + 4 - i * 2, 1, roof);
  for (let wy = FLOOR - h + 4; wy < FLOOR - 6; wy += 8)
    for (let wx = x + 3; wx < x + w - 4; wx += 7) R(g, wx, wy, 3, 4, rnd() < 0.6 ? win : roof);
};
const windowsGrid = (g: Ctx, x: number, y: number, w: number, h: number, c: string, lit: string, rnd: () => number) => {
  for (let wy = y + 3; wy < y + h - 4; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 6) R(g, wx, wy, 3, 3, rnd() < 0.3 ? lit : c);
};
const columns = (g: Ctx, x0: number, n: number, gap: number, top: number, c: string, shade: string) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    R(g, x, top, 6, FLOOR - top, c);
    R(g, x + 4, top, 2, FLOOR - top, shade);
    R(g, x - 1, top, 8, 2, shade);
  }
};
const people = (g: Ctx, xs: number[], c: string) => {
  for (const x of xs) {
    disc(g, x, FLOOR - 10, 2, c);
    R(g, x - 3, FLOOR - 8, 7, 8, c);
  }
};
const puffs = (g: Ctx, x: number, y: number, c: string, rnd: () => number) => {
  for (let i = 0; i < 4; i++) disc(g, x + (rnd() - 0.5) * 6, y - i * 5, 2 + i, c);
};

type Scene = (g: Ctx, p: Pal, rnd: () => number) => void;
const SCENES: Record<number, Scene> = {
  // 1 余烬营地: hills, pines, red tents round a fire.
  1: (g, p, rnd) => {
    hills(g, 40, 10, p.far, rnd);
    for (let x = 6; x < SW; x += 14 + rnd() * 10) pine(g, x, 16 + rnd() * 10, p.dark ? p.mid : '#7fb069', p.deep);
    for (const x of [70, 230]) { tri(g, x, FLOOR - 16, 16, p.near); R(g, x - 2, FLOOR - 7, 5, 7, p.deep); }
    disc(g, 160, FLOOR - 3, 3, p.dark ? p.light : '#ffb347');
  },
  // 2 面包集市: striped awnings, crates and loaves.
  2: (g, p, rnd) => {
    hills(g, 44, 6, p.far, rnd);
    for (let i = 0; i < 6; i++) {
      const x = 8 + i * 54;
      R(g, x, FLOOR - 26, 40, 26, p.far);
      for (let s = 0; s < 8; s++) R(g, x - 2 + s * 5.5, FLOOR - 32, 5, 7, s % 2 ? p.mid : p.light);
      R(g, x + 4, FLOOR - 10, 32, 3, p.deep);
      for (let k = 0; k < 4; k++) disc(g, x + 9 + k * 7, FLOOR - 12, 2, p.near);
    }
  },
  // 3 铁轨镇: station canopy on pillars, a clock, rails in the floor.
  3: (g, p) => {
    R(g, 0, 18, SW, 4, p.mid);
    for (let x = 0; x < SW; x += 6) R(g, x, 22, 3, 2, p.mid);
    for (let x = 20; x < SW; x += 50) R(g, x, 22, 3, FLOOR - 22, p.near);
    disc(g, 160, 32, 6, p.light); disc(g, 160, 32, 4, p.far); R(g, 160, 28, 1, 4, p.deep); R(g, 160, 32, 3, 1, p.deep);
  },
  // 4 租屋城: tall terraced blocks, lots of windows.
  4: (g, p, rnd) => {
    for (let x = -4; x < SW; x += 46) {
      const h = 34 + rnd() * 18;
      R(g, x, FLOOR - h, 42, h, rnd() < 0.5 ? p.far : p.mid);
      for (let i = 0; i < 5; i++) R(g, x - 1 + i, FLOOR - h - 4 + i, 44 - i * 2, 1, p.near);
      windowsGrid(g, x, FLOOR - h, 42, h, p.deep, p.light, rnd);
    }
  },
  // 5 泉疗镇: domed bath house, steam, flowers.
  5: (g, p, rnd) => {
    hills(g, 42, 6, p.far, rnd);
    R(g, 110, FLOOR - 26, 100, 26, p.mid);
    disc(g, 160, FLOOR - 28, 18, p.mid);
    R(g, 140, FLOOR - 18, 40, 18, p.far);
    columns(g, 116, 4, 26, FLOOR - 24, p.far, p.near);
    for (const x of [40, 80, 250, 290]) puffs(g, x, FLOOR - 8, p.light, rnd);
    for (let i = 0; i < 30; i++) R(g, rnd() * SW, FLOOR + 2 + rnd() * 14, 2, 2, rnd() < 0.5 ? '#ff8fb8' : '#fff1a8');
  },
  // 6 雾港: sea, a ship with a mast, pier posts; floor planks.
  6: (g, p, rnd) => {
    R(g, 0, 38, SW, FLOOR - 38, p.dark ? p.far : '#7cc4e6');
    for (let i = 0; i < 26; i++) R(g, rnd() * SW, 40 + rnd() * 20, 6 + rnd() * 8, 1, p.dark ? p.mid : '#c8ecff');
    R(g, 196, 30, 70, 10, p.near); R(g, 202, 40, 58, 4, p.deep);
    R(g, 230, 4, 2, 26, p.deep); tri(g, 238, 6, 20, p.light);
    R(g, 40, 14, 6, 26, p.mid); R(g, 38, 12, 10, 3, p.light);
    for (let x = 0; x < SW; x += 22) R(g, x, FLOOR - 10, 3, 10, p.deep);
  },
  // 7 印章城: bank with a pediment and columns, gold light.
  7: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 70) { R(g, x, FLOOR - 30, 60, 30, p.far); windowsGrid(g, x, FLOOR - 30, 60, 30, p.mid, p.light, rnd); }
    R(g, 100, FLOOR - 40, 120, 40, p.far);
    for (let i = 0; i < 12; i++) R(g, 96 + i * 5, FLOOR - 40 - i, 128 - i * 10, 1, p.near);
    columns(g, 108, 6, 20, FLOOR - 36, p.light, p.mid);
    disc(g, 160, FLOOR - 46, 3, p.dark ? p.light : '#ffd24a');
  },
  // 8 停摆的钟: a clock tower over roofs.
  8: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 40) house(g, x, 34, 18 + rnd() * 10, p.far, p.mid, p.light, rnd);
    R(g, 146, 6, 28, FLOOR - 6, p.near);
    disc(g, 160, 20, 9, p.light); disc(g, 160, 20, 7, p.far); R(g, 160, 14, 1, 6, p.deep); R(g, 156, 20, 4, 1, p.deep);
  },
  // 9 工坊城: saw-tooth halls, a chimney with smoke, a big gear.
  9: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 64) {
      R(g, x, FLOOR - 26, 60, 26, p.far);
      for (let t = 0; t < 4; t++) for (let i = 0; i < 10; i++) R(g, x + t * 15, FLOOR - 26 - i, 15 - Math.round(i * 1.5), 1, p.mid);
      windowsGrid(g, x, FLOOR - 22, 60, 20, p.near, p.light, rnd);
    }
    R(g, 250, 6, 10, FLOOR - 6, p.near);
    puffs(g, 255, 4, p.dark ? p.mid : '#e8e0d8', rnd);
    disc(g, 70, 26, 11, p.near); disc(g, 70, 26, 4, p.far);
    for (let a = 0; a < 8; a++) R(g, 70 + Math.cos((a / 8) * Math.PI * 2) * 12 - 2, 26 + Math.sin((a / 8) * Math.PI * 2) * 12 - 2, 4, 4, p.near);
  },
  // 10 电波塔: a lattice tower with blinking light, wires, low blocks.
  10: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 36) { const h = 16 + rnd() * 14; R(g, x, FLOOR - h, 32, h, p.far); windowsGrid(g, x, FLOOR - h, 32, h, p.mid, p.light, rnd); }
    for (let y = 2; y < FLOOR; y++) { const w = Math.round(2 + (y / FLOOR) * 22); R(g, 210 - w / 2, y, 1, 1, p.near); R(g, 210 + w / 2, y, 1, 1, p.near); if (y % 8 === 0) R(g, 210 - w / 2, y, w, 1, p.near); }
    disc(g, 210, 2, 2, p.dark ? p.light : '#ff5a6a');
    for (let x = 0; x < 200; x++) R(g, x, 18 + Math.round(Math.sin(x / 30) * 3), 1, 1, p.mid);
  },
  // 11 林底: a deep wood, layered round trees.
  11: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 9) tree(g, x + rnd() * 6, 9 + rnd() * 5, p.dark ? p.far : '#a9d38c', p.mid);
    for (let x = 4; x < SW; x += 16) tree(g, x + rnd() * 8, 6 + rnd() * 4, p.dark ? p.mid : '#6aa850', p.near);
  },
  // 12 心巷: cottages, garden fences, a string of lanterns.
  12: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 54) house(g, x + 6, 40, 22 + rnd() * 6, p.far, p.near, p.light, rnd);
    for (let x = 0; x < SW; x += 4) R(g, x, FLOOR - 6, 2, 6, p.mid);
    R(g, 0, FLOOR - 5, SW, 1, p.mid);
    for (let x = 0; x < SW; x++) { const y = 12 + Math.round(Math.abs(Math.sin(x / 26)) * 6); R(g, x, y, 1, 1, p.deep); if (x % 13 === 6) disc(g, x, y + 3, 2, p.dark ? p.light : '#ffd26a'); }
  },
  // 13 议会堡: castle wall with crenellations, banners.
  13: (g, p) => {
    R(g, 0, FLOOR - 28, SW, 28, p.far);
    for (let x = 0; x < SW; x += 10) R(g, x, FLOOR - 32, 6, 4, p.far);
    for (let x = 0; x < SW; x += 10) for (let y = FLOOR - 26; y < FLOOR; y += 6) R(g, x + ((y / 6) % 2 ? 5 : 0), y, 1, 6, p.mid);
    for (const x of [60, 160, 260]) { R(g, x - 10, 6, 20, FLOOR - 6, p.mid); for (let k = 0; k < 4; k++) R(g, x - 10 + k * 6, 2, 4, 4, p.mid); R(g, x - 4, 14, 8, 16, p.near); R(g, x, 0, 1, 6, p.deep); R(g, x + 1, 0, 6, 4, p.light); }
  },
  // 14 铸币场: a canal with gabled merchant houses, coins glinting.
  14: (g, p, rnd) => {
    for (let x = 0; x < SW; x += 26) {
      const h = 26 + rnd() * 10;
      R(g, x, FLOOR - h - 10, 24, h, rnd() < 0.5 ? p.far : p.mid);
      for (let i = 0; i < 8; i++) R(g, x + i * 1.5, FLOOR - h - 10 - i, 24 - i * 3, 1, p.near);
      windowsGrid(g, x, FLOOR - h - 10, 24, h, p.near, p.light, rnd);
    }
    R(g, 0, FLOOR - 10, SW, 10, p.dark ? p.mid : '#6fbcd8');
    for (let i = 0; i < 18; i++) R(g, rnd() * SW, FLOOR - 9 + rnd() * 8, 5, 1, p.dark ? p.near : '#d6f2ff');
    for (let i = 0; i < 10; i++) disc(g, rnd() * SW, FLOOR + 4 + rnd() * 10, 1, p.dark ? p.light : '#ffd24a');
  },
  // 15 枯林: bare dead trees.
  15: (g, p, rnd) => {
    for (let x = 6; x < SW; x += 18 + rnd() * 14) {
      const h = 30 + rnd() * 22;
      R(g, x, FLOOR - h, 3, h, p.near);
      for (let b = 0; b < 4; b++) { const y = FLOOR - h + 4 + b * 7, d = b % 2 ? 1 : -1; for (let i = 0; i < 8; i++) R(g, x + 1 + d * i, y - i / 2, 1, 1, p.near); }
    }
  },
  // 16 面具剧场: a proscenium arch and red curtains.
  16: (g, p) => {
    R(g, 0, 0, SW, 8, p.deep);
    for (let x = 0; x < SW; x += 12) disc(g, x + 6, 8, 5, p.deep);
    const cur = p.dark ? p.near : '#b0303a';
    for (let x = 0; x < 70; x += 5) R(g, x, 0, 4, FLOOR, x % 10 ? cur : mix(cur, '#000000', 0.25));
    for (let x = SW - 70; x < SW; x += 5) R(g, x, 0, 4, FLOOR, x % 10 ? cur : mix(cur, '#000000', 0.25));
    for (let x = 90; x < 230; x += 28) disc(g, x, 22, 6, p.light);
  },
  // 17 档案深处: an indoor wall of bookshelves.
  17: (g, p, rnd) => {
    R(g, 0, 0, SW, FLOOR, p.far);
    for (let y = 6; y < FLOOR - 4; y += 12) {
      R(g, 0, y + 10, SW, 2, p.near);
      for (let x = 0; x < SW; ) { const w = 2 + Math.floor(rnd() * 3); R(g, x, y + 10 - (6 + rnd() * 4), w, 10, [p.mid, p.mid, mix(p.mid, p.near, 0.5), p.far][Math.floor(rnd() * 4)]!); x += w + (rnd() < 0.1 ? 4 : 0); }
    }
    for (let x = 0; x < SW; x += 80) R(g, x, 0, 4, FLOOR, p.near);
  },
  // 18 天平庭: white marble colonnade, a pair of scales above.
  18: (g, p) => {
    R(g, 0, FLOOR - 44, SW, 4, p.mid);
    columns(g, 8, 12, 27, FLOOR - 40, p.light, p.far);
    R(g, 150, 10, 20, 1, p.deep); R(g, 159, 6, 2, 10, p.deep);
    R(g, 146, 14, 8, 2, p.deep); R(g, 166, 14, 8, 2, p.deep);
  },
  // 19 虚无: almost nothing — one booth, a horizon.
  19: (g, p) => {
    R(g, 0, 40, SW, 1, p.mid);
    R(g, 150, FLOOR - 22, 20, 22, p.near); R(g, 154, FLOOR - 18, 12, 8, p.far);
  },
  // 20 沉默之心: a pale lake, the silent ones far off.
  20: (g, p, rnd) => {
    hills(g, 34, 6, p.far, rnd);
    R(g, 0, 42, SW, FLOOR - 42, p.dark ? p.far : '#c9dfe6');
    for (let i = 0; i < 20; i++) R(g, rnd() * SW, 44 + rnd() * 16, 8, 1, p.dark ? p.mid : '#eef6f8');
    people(g, [30, 46, 274, 290], p.mid);
  },
};

const cache = new Map<string, string>();
/** A data URL of the backdrop (cached), so re-renders reuse the image instead of redrawing. */
export function battleBackdropURL(region: number, bright: boolean): string {
  const key = `${region}|${bright}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = drawBackdrop(region, bright);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

export function drawBackdrop(region: number, bright: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SW;
  c.height = SH;
  const g = c.getContext('2d')!;
  const p = palette(region, bright);
  const sky = g.createLinearGradient(0, 0, 0, FLOOR);
  sky.addColorStop(0, p.sky0);
  sky.addColorStop(1, p.sky1);
  g.fillStyle = sky;
  g.fillRect(0, 0, SW, FLOOR);
  if (!p.dark) disc(g, 214, 9, 5, '#fffbe6');
  (SCENES[region] ?? SCENES[1]!)(g, p, rng(region * 7919 + (bright ? 1 : 2)));
  R(g, 0, FLOOR, SW, SH - FLOOR, p.ground);
  const rnd = rng(region * 31);
  for (let i = 0; i < 70; i++) R(g, rnd() * SW, FLOOR + 2 + rnd() * (SH - FLOOR - 2), 2 + rnd() * 3, 1, p.ground2);
  R(g, 0, FLOOR, SW, 1, p.line);
  // floors with their own pattern: rails (3), quay planks (6), stage boards (16), marble slabs (13/18)
  if (region === 3) { R(g, 0, FLOOR + 6, SW, 1, p.line); R(g, 0, FLOOR + 12, SW, 1, p.line); for (let x = 2; x < SW; x += 10) R(g, x, FLOOR + 5, 5, 9, p.ground2); }
  if (region === 6 || region === 16) for (let x = 0; x < SW; x += 8) R(g, x, FLOOR, 1, SH - FLOOR, p.line);
  if (region === 13 || region === 18 || region === 7 || region === 17) for (let x = 0; x < SW; x += 16) { R(g, x, FLOOR, 1, SH - FLOOR, p.line); R(g, 0, FLOOR + 8, SW, 1, p.line); }
  return c;
}
