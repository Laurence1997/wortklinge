/** 首领舞台 2.0 (Lucas 2026-12-09, 方案 1): each boss gets its own dark-red backdrop, a code-drawn silhouette of the
 *  place its intro describes (登记大厅, 雾港, 播音间, 法庭, 枯林, the opening bonfire …). 220×80 logical pixels,
 *  scaled up by CSS. Always red-black, even when the boss is opened from a bright map. */
export const BW = 220;
export const BH = 80;
/** The floor line: the hero and the boss stand on it. */
export const FLOOR = 62;

const C = {
  sky0: '#0c0306', sky1: '#24080e', far: '#1c060b', mid: '#2c0b12', near: '#3a0f17', line: '#4a1418',
  dim: '#5a1a20', red: '#8f2a2a', hot: '#c8323c', ember: '#f08a3c', floor: '#0e0306', fog: 'rgba(120,60,64,.14)',
};

type Ctx = CanvasRenderingContext2D;
const R = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const disc = (g: Ctx, cx: number, cy: number, r: number, c: string) => {
  for (let y = -r; y <= r; y++) {
    const w = Math.round(Math.sqrt(r * r - y * y));
    R(g, cx - w, cy + y, w * 2 + 1, 1, c);
  }
};
const ring = (g: Ctx, cx: number, cy: number, r: number, c: string) => {
  for (let a = 0; a < 64; a++) R(g, cx + Math.cos((a / 64) * Math.PI * 2) * r, cy + Math.sin((a / 64) * Math.PI * 2) * r, 1, 1, c);
};
const fog = (g: Ctx, y: number, h: number, rnd: () => number) => {
  for (let i = 0; i < 7; i++) R(g, rnd() * BW - 20, y + rnd() * h, 40 + rnd() * 60, 1, C.fog);
};
const windows = (g: Ctx, x0: number, y0: number, n: number, w: number, h: number, gap: number, rnd: () => number) => {
  for (let i = 0; i < n; i++) {
    R(g, x0 + i * (w + gap), y0, w, h, C.far);
    if (rnd() < 0.35) R(g, x0 + i * (w + gap) + 1, y0 + 1, w - 2, h - 2, C.dim);
  }
};
const rails = (g: Ctx) => {
  R(g, 0, FLOOR + 6, BW, 1, C.dim);
  R(g, 0, FLOOR + 12, BW, 1, C.dim);
  for (let x = 2; x < BW; x += 9) R(g, x, FLOOR + 5, 4, 9, C.mid);
};
const people = (g: Ctx, xs: number[], y: number, c: string) => {
  for (const x of xs) {
    disc(g, x, y - 9, 2, c);
    R(g, x - 3, y - 7, 7, 7, c);
  }
};

const SCENES: Record<string, (g: Ctx, rnd: () => number) => void> = {
  // 1 无名的邻居: a stairwell corridor, closed flat doors, one door ajar.
  '1': (g, rnd) => {
    for (let i = 0; i < 6; i++) {
      const x = 8 + i * 36;
      R(g, x, 26, 18, 36, C.mid);
      R(g, x + 2, 28, 14, 34, C.far);
      R(g, x + 13, 44, 2, 2, C.dim);
      R(g, x + 4, 22, 10, 3, rnd() < 0.5 ? C.dim : C.mid);
    }
    R(g, 154, 28, 6, 34, C.red);
    for (let y = 8; y < 20; y += 4) R(g, 0, y, BW, 1, C.far);
  },
  // 2 吞秤者: the granary, sacks and beams.
  '2': (g, rnd) => {
    for (let x = 0; x < BW; x += 40) R(g, x + 18, 0, 4, FLOOR, C.far);
    R(g, 0, 14, BW, 3, C.far);
    for (let i = 0; i < 18; i++) {
      const x = rnd() * BW, w = 10 + rnd() * 8;
      R(g, x, FLOOR - 8 - rnd() * 6, w, 14, rnd() < 0.5 ? C.mid : C.near);
    }
  },
  // 3 晚点之王 / 幽灵检票员: the last platform, a station clock at 23:59, timetable board.
  '3': (g) => {
    R(g, 0, FLOOR - 4, BW, 4, C.near);
    rails(g);
    R(g, 40, 10, 2, 48, C.mid);
    disc(g, 41, 12, 8, C.mid);
    disc(g, 41, 12, 6, C.far);
    R(g, 41, 7, 1, 5, C.hot);
    R(g, 41, 12, 4, 1, C.hot);
    R(g, 150, 18, 46, 22, C.mid);
    for (let y = 21; y < 38; y += 4) R(g, 153, y, 40, 2, C.far);
    R(g, 160, 40, 2, 18, C.mid);
    R(g, 184, 40, 2, 18, C.mid);
  },
  // 4 登记魔像 / 11 驳回书: the registration hall, numbered counters and a ticket display.
  '4': (g, rnd) => {
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 36;
      R(g, x, 30, 30, 24, C.mid);
      R(g, x + 3, 33, 24, 14, C.far);
      R(g, x + 12, 24, 6, 5, rnd() < 0.4 ? C.red : C.dim);
    }
    R(g, 0, 54, BW, 8, C.near);
    windows(g, 10, 4, 9, 18, 12, 6, rnd);
  },
  // 5 无痛医生: a clinic room, curtain rails, an empty bed, a light box.
  '5': (g) => {
    R(g, 0, 10, BW, 1, C.dim);
    for (let x = 10; x < 80; x += 4) R(g, x, 11, 2, 44, C.mid);
    R(g, 140, 46, 60, 6, C.near);
    R(g, 142, 52, 2, 10, C.mid);
    R(g, 196, 52, 2, 10, C.mid);
    R(g, 186, 40, 14, 6, C.mid);
    R(g, 110, 16, 20, 14, C.dim);
    R(g, 118, 18, 4, 10, C.far);
    R(g, 114, 22, 12, 2, C.far);
  },
  // 6 雾中之船: a harbour in fog, masts and mooring posts.
  '6': (g, rnd) => {
    for (const [x, h] of [[18, 50], [52, 40], [168, 54], [200, 44]] as const) {
      R(g, x, FLOOR - h, 2, h, C.far);
      R(g, x - 10, FLOOR - h + 8, 22, 1, C.far);
      R(g, x - 8, FLOOR - h + 18, 18, 1, C.far);
    }
    R(g, 0, FLOOR - 2, BW, 2, C.near);
    for (let x = 6; x < BW; x += 22) R(g, x, FLOOR - 7, 4, 7, C.mid);
    fog(g, 20, 40, rnd);
    fog(g, 44, 18, rnd);
  },
  // 7 小字条款: a vault whose walls are written full, ever smaller.
  '7': (g, rnd) => {
    for (let y = 4, s = 3; y < FLOOR; y += s + 2, s = Math.max(1, s - (rnd() < 0.3 ? 1 : 0)))
      for (let x = 4; x < BW - 4; x += 3 + rnd() * 8) R(g, x, y, 2 + rnd() * 6, Math.max(1, s - 1), y > 48 ? C.dim : C.mid);
  },
  // 8 停摆的钟: the last platform at night, lamps out.
  '8': (g, rnd) => {
    R(g, 0, FLOOR - 4, BW, 4, C.near);
    rails(g);
    for (let x = 20; x < BW; x += 50) {
      R(g, x, 12, 2, 46, C.mid);
      R(g, x - 4, 10, 10, 3, C.mid);
    }
    for (let i = 0; i < 30; i++) R(g, rnd() * BW, rnd() * 20, 1, 1, C.dim);
  },
  // 9 面试官: a long interview room, blinds and one chair.
  '9': (g) => {
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 52;
      R(g, x, 8, 34, 34, C.mid);
      for (let y = 10; y < 40; y += 3) R(g, x + 2, y, 30, 1, C.far);
    }
    R(g, 0, 44, BW, 1, C.line);
  },
  // 10 播报者 / 19 虚无: the broadcast booth, ON AIR sign and acoustic panels.
  '10': (g) => {
    for (let x = 4; x < BW; x += 14) for (let y = 6; y < 54; y += 12) R(g, x, y, 12, 10, (x + y) % 28 ? C.far : C.mid);
    R(g, 92, 1, 36, 6, C.red);
    R(g, 96, 3, 28, 2, C.hot);
  },
  // 12 冷漠: nothing. No colour, no sound, one door frame in the dark.
  '12': (g) => {
    R(g, 100, 18, 20, 44, C.far);
    R(g, 102, 20, 16, 42, C.sky0);
  },
  // 13 空话议员: the chamber, tiered benches full of clapping shapes.
  '13': (g) => {
    for (let t = 0; t < 4; t++) {
      R(g, 0, 18 + t * 10, BW, 3, C.mid);
      const xs: number[] = [];
      for (let x = 6 + (t % 2) * 7; x < BW; x += 14) xs.push(x);
      people(g, xs, 18 + t * 10, C.far);
    }
  },
  // 14 贪婪: the vault, a round vault door and coin heaps.
  '14': (g, rnd) => {
    ring(g, 40, 30, 24, C.mid);
    ring(g, 40, 30, 20, C.mid);
    disc(g, 40, 30, 4, C.mid);
    for (let i = 0; i < 6; i++) R(g, 40 + Math.cos(i) * 12, 30 + Math.sin(i) * 12, 2, 2, C.dim);
    for (let i = 0; i < 9; i++) {
      const x = 90 + rnd() * 120, w = 14 + rnd() * 18;
      for (let k = 0; k < 6; k++) R(g, x + k, FLOOR - 6 + k, w - 2 * k, 1, rnd() < 0.15 ? C.ember : C.near);
    }
  },
  // 15 枯林之母: the bottom of the dead wood, bare trunks.
  '15': (g, rnd) => {
    for (let i = 0; i < 14; i++) {
      const x = rnd() * BW, w = 2 + rnd() * 4;
      R(g, x, 0, w, FLOOR, i % 3 ? C.far : C.mid);
      R(g, x - 6, 10 + rnd() * 30, 8, 1, C.far);
      R(g, x + w, 6 + rnd() * 30, 8, 1, C.far);
    }
    fog(g, 40, 20, rnd);
  },
  // 16 伪装: the main stage, curtains and two spotlights.
  '16': (g) => {
    for (let x = 0; x < 40; x += 4) R(g, x, 0, 3, FLOOR, x % 8 ? C.near : C.dim);
    for (let x = BW - 40; x < BW; x += 4) R(g, x, 0, 3, FLOOR, x % 8 ? C.near : C.dim);
    R(g, 0, 0, BW, 6, C.dim);
    for (let y = 6; y < FLOOR; y++) {
      const w = 6 + (y - 6) * 0.5;
      R(g, 70 - w / 2, y, w, 1, 'rgba(200,50,60,.08)');
      R(g, 150 - w / 2, y, w, 1, 'rgba(200,50,60,.08)');
    }
  },
  // 17 被抹去的历史: the sealed archive, shelves of files.
  '17': (g, rnd) => {
    for (let s = 0; s < 4; s++) {
      R(g, 0, 12 + s * 13, BW, 2, C.mid);
      for (let x = 2; x < BW; x += 3 + Math.floor(rnd() * 3)) R(g, x, 3 + s * 13, 2, 9, rnd() < 0.15 ? C.dim : C.far);
    }
  },
  // 18 审判者: the courtroom, pillars, a high bench and the scales above it.
  '18': (g) => {
    for (const x of [16, 44, 168, 196]) {
      R(g, x, 6, 8, FLOOR - 6, C.mid);
      R(g, x - 2, 4, 12, 3, C.mid);
    }
    R(g, 108, 4, 4, 16, C.mid);
    R(g, 92, 8, 36, 2, C.mid);
    R(g, 92, 10, 1, 8, C.mid);
    R(g, 127, 10, 1, 8, C.mid);
    R(g, 86, 18, 14, 2, C.dim);
    R(g, 120, 18, 14, 2, C.dim);
  },
  // 20 沉默: the opening bonfire's night, embers rising, the silent ones far off.
  '20': (g, rnd) => {
    for (let i = 0; i < 40; i++) R(g, 70 + rnd() * 80, rnd() * FLOOR, 1, 1, rnd() < 0.5 ? C.ember : C.red);
    people(g, [14, 30, 46, 174, 190, 206], FLOOR, C.far);
    for (let y = 0; y < FLOOR; y++) R(g, 60, y, 100, 1, `rgba(240,138,60,${(0.1 * y) / FLOOR})`);
  },
};
SCENES.lina = SCENES['3']!;
SCENES['11'] = SCENES['4']!;
SCENES['19'] = SCENES['10']!;

export function bossBackdrop(key: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = BW;
  c.height = BH;
  c.className = 'bs-back';
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, FLOOR);
  sky.addColorStop(0, C.sky0);
  sky.addColorStop(1, C.sky1);
  g.fillStyle = sky;
  g.fillRect(0, 0, BW, FLOOR);
  R(g, 0, FLOOR, BW, BH - FLOOR, C.floor);
  // 首领战动画 3.0 ⑧: a perspective floor (rows closer together far off, seams running to the centre) and a soft red
  // pool of light where the two stand, instead of a flat black strip.
  for (let i = 1, y = FLOOR + 2; y < BH; i++, y += i) R(g, 0, y, BW, 1, 'rgba(90,26,32,.35)');
  for (let k = -12; k <= 12; k++) {
    const x0 = BW / 2 + k * 9;
    const x1 = BW / 2 + k * 26;
    for (let y = FLOOR + 1; y < BH; y++) R(g, x0 + ((x1 - x0) * (y - FLOOR)) / (BH - FLOOR), y, 1, 1, 'rgba(90,26,32,.22)');
  }
  for (let y = FLOOR + 1; y < BH; y++) {
    const w = 150 - (y - FLOOR) * 2;
    R(g, BW / 2 - w / 2, y, w, 1, `rgba(200,50,60,${(0.07 * (BH - y)) / (BH - FLOOR)})`);
  }
  R(g, 0, FLOOR, BW, 1, C.line);
  (SCENES[key] ?? SCENES['12']!)(g, rng(key));
  // 19 虚无: the same booth, but grey — even the red light is out.
  if (key === '19') {
    const d = g.getImageData(0, 0, BW, BH);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (d.data[i]! + d.data[i + 1]! + d.data[i + 2]!) / 3;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    }
    g.putImageData(d, 0, 0);
  }
  return c;
}
