// 言灵怪 (美术打磨 2026-12-03 草案): words without a picture of their own (verbs, adjectives, abstract nouns, phrases …)
// used to share 5 Kenney ghost tiles — 71 % of all words. This draws each such word its own 16×16 creature in code,
// seeded by the word id so it never changes: body shape from the part of speech (verbs move: legs, wings, flames;
// adjectives sit: slimes, blocks; the rest float: orbs, ghosts), colours, eyes, mouth and extras from the hash.
// Same palette characters and outline as src/data/drawnArt.ts, so it reads as the same hand.

type Grid = string[][];
const W = 16;

/** Body colours: light, mid, dark (DRAWN_PAL characters). */
const PALS: Array<[string, string, string]> = [
  ['l', 'G', 'g'], // green
  ['U', 'u', 's'], // blue
  ['V', 'v', 'b'], // violet
  ['p', 'r', 'R'], // red
  ['w', 'y', 'Y'], // yellow
  ['N', 'n', 'B'], // orange-brown
  ['m', 'p', 'r'], // pink
  ['W', 'c', 'S'], // grey-white
  ['U', 'S', 's'], // steel
  ['l', 'U', 'u'], // mint
];

function rng(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

type Shape = 'blob' | 'cube' | 'critter' | 'flame' | 'orb' | 'ghost';
const BY_POS: Record<string, Shape[]> = {
  v: ['critter', 'critter', 'flame'],
  adj: ['blob', 'blob', 'cube'],
  other: ['orb', 'ghost', 'ghost'],
};

/** A 16-row "/"-joined sprite in the drawnArt format for this word. */
export function spiritSprite(id: string, pos: string): string {
  const r = rng(id);
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const shape = pick(BY_POS[pos] ?? BY_POS.other);
  const [L, M, D] = pick(PALS);
  // mask: 0 empty, 1 body, 2 accent (wings/horns), 3 dark part (legs)
  const m: number[][] = Array.from({ length: W }, () => Array(W).fill(0));
  const setSym = (x: number, y: number, v: number) => {
    if (y < 0 || y >= W || x < 0 || x > 7) return;
    if (m[y][x] === 0 || v === 1) m[y][x] = v;
    m[y][15 - x] = m[y][x];
  };
  const ellipse = (cy: number, rx: number, ry: number, v = 1, flatBottom = -1) => {
    for (let y = 0; y < W; y++)
      for (let x = 0; x < 8; x++) {
        const dx = (x + 0.5 - 8) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (flatBottom < 0 || y <= flatBottom)) setSym(x, y, v);
      }
  };
  let eyeY = 7;
  let top = 3;
  switch (shape) {
    case 'blob': {
      const rx = 5 + r() * 2.2;
      const ry = 5.5 + r() * 2;
      ellipse(14 - ry + 1.5, rx, ry, 1, 14);
      // drips / feet bumps
      for (let x = 2; x < 8; x += 2 + Math.floor(r() * 2)) if (r() < 0.5) setSym(x, 15, 1);
      top = Math.round(14 - 2 * ry + 1.5);
      eyeY = Math.min(10, top + 3 + Math.floor(r() * 2));
      break;
    }
    case 'cube': {
      const hw = 4 + Math.floor(r() * 3);
      top = 4 + Math.floor(r() * 3);
      for (let y = top; y <= 14; y++) for (let x = 8 - hw; x < 8; x++) setSym(x, y, 1);
      setSym(8 - hw, top, 0); // rounded corners
      setSym(8 - hw, 14, 0);
      if (r() < 0.6) for (let x = 8 - hw + 1; x < 8; x += 2) setSym(x, top - 1, 1); // crenellation
      eyeY = top + 3;
      break;
    }
    case 'critter': {
      const rx = 4 + r() * 2;
      const ry = 3.5 + r() * 1.5;
      ellipse(8, rx, ry);
      const legs = 2 + Math.floor(r() * 2);
      const lx0 = Math.round(8 - rx) + 1;
      for (let i = 0; i < legs; i++) {
        const x = lx0 + i * 2;
        if (x > 7) break;
        const yb = Math.round(8 + ry) - 1;
        for (let y = yb; y <= 14; y++) setSym(x, y, 3);
        if (r() < 0.5) setSym(x - 1, 14, 3);
      }
      if (r() < 0.45) {
        // wings
        for (let y = 3; y <= 7; y++) for (let x = 0; x < 3 + (y - 3) / 2; x++) if (y > 3 || x > 0) setSym(x, y, 2);
      }
      top = Math.round(8 - ry);
      eyeY = 7;
      break;
    }
    case 'flame': {
      // teardrop pointing up, wobbling tips
      for (let y = 2; y <= 14; y++) {
        const t = (y - 2) / 12;
        const hw = Math.round(1 + 6 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62));
        for (let x = 8 - hw; x < 8; x++) setSym(x, y, 1);
      }
      setSym(7, 1, 1);
      if (r() < 0.7) {
        setSym(3, 3, 1);
        setSym(3, 4, 1);
        setSym(2, 4, 1);
      }
      top = 2;
      eyeY = 8;
      break;
    }
    case 'orb': {
      const rad = 4 + r() * 1.6;
      ellipse(7, rad, rad);
      // tendrils
      const n = 2 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        let x = 7 - i * 2 - (r() < 0.5 ? 1 : 0);
        for (let y = Math.round(7 + rad) - 1; y <= 14; y++) {
          setSym(x, y, 2);
          if (r() < 0.35) x += r() < 0.5 ? -1 : 1;
          x = Math.max(1, Math.min(7, x));
        }
      }
      top = Math.round(7 - rad);
      eyeY = 6 + Math.floor(r() * 2);
      break;
    }
    case 'ghost': {
      const hw = 5 + Math.floor(r() * 2);
      top = 2 + Math.floor(r() * 2);
      for (let y = top; y <= 13; y++) {
        const round = y - top < 3 ? [2, 1, 0][y - top] : 0;
        for (let x = 8 - hw + round; x < 8; x++) setSym(x, y, 1);
      }
      for (let x = 8 - hw; x < 8; x++) if ((x + (r() < 0.5 ? 0 : 1)) % 2 === 0) setSym(x, 14, 1); // wavy hem
      eyeY = top + 4;
      break;
    }
  }
  // extras on top: horns, antennae, ears
  const extra = r();
  if (shape !== 'flame' && top >= 3) {
    if (extra < 0.25) {
      setSym(5, top - 1, 2);
      setSym(4, top - 2, 2);
    } else if (extra < 0.45) {
      for (let y = top - 3; y < top; y++) setSym(6, y, 3);
      setSym(5, top - 3, 2);
    } else if (extra < 0.6) {
      setSym(4, top - 1, 1);
      setSym(4, top - 2, 1);
      setSym(5, top - 1, 1);
    }
  }
  if ((shape === 'blob' || shape === 'ghost' || shape === 'cube') && r() < 0.35) {
    // little arms
    const ay = eyeY + 3;
    setSym(8 - 7, ay, 1);
    setSym(8 - 8, ay - 1, 1);
  }

  // paint
  const g: Grid = Array.from({ length: W }, () => Array(W).fill('.'));
  const acc = pick(['y', 'V', 'U', 'p', 'W']);
  let minY = W;
  let maxY = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (m[y][x] === 1) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const span = Math.max(1, maxY - minY);
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const v = m[y][x];
      if (!v) continue;
      if (v === 2) g[y][x] = acc;
      else if (v === 3) g[y][x] = D;
      else {
        const t = (y - minY) / span;
        // light from the upper left
        g[y][x] = t < 0.28 && x < 9 ? L : t > 0.78 || x > 12 ? D : M;
      }
    }
  // highlight speck
  for (let y = minY + 1; y < minY + 4; y++)
    for (let x = 3; x < 8; x++) if (m[y][x] === 1 && m[y - 1][x] === 1 && m[y][x - 1] === 1) { g[y][x] = 'h'; y = W; break; }
  // pattern for blobs/cubes: spots
  if ((shape === 'blob' || shape === 'cube') && r() < 0.5)
    for (let i = 0; i < 3; i++) {
      const x = 3 + Math.floor(r() * 10);
      const y = eyeY + 2 + Math.floor(r() * 3);
      if (m[y]?.[x] === 1 && g[y][x] !== 'h') g[y][x] = D;
    }
  // eyes
  const eyes = r();
  const put = (x: number, y: number, c: string) => {
    if (y >= 0 && y < W && x >= 0 && x < W && m[y][x]) g[y][x] = c;
  };
  if (eyes < 0.2) {
    // one big eye
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0], [1, 0], [-2, 0], [-1, 1], [0, 1]]) put(8 + dx, eyeY + dy, 'h');
    put(8, eyeY, 'k');
    put(7, eyeY, 'k');
  } else if (eyes < 0.85) {
    const gap = 2 + Math.floor(r() * 2);
    const tall = r() < 0.5;
    for (const ex of [8 - gap - 1, 8 + gap]) {
      put(ex, eyeY, 'h');
      put(ex, eyeY + 1, 'k');
      if (tall) put(ex, eyeY - 1, 'h');
    }
  } else {
    for (const ex of [4, 7, 10]) {
      put(ex + (ex === 7 ? 1 : 0), ex === 7 ? eyeY - 1 : eyeY, 'h');
      put(ex + (ex === 7 ? 1 : 0), ex === 7 ? eyeY : eyeY + 1, 'k');
    }
  }
  // mouth
  const my = eyeY + 3;
  const mouth = r();
  if (mouth < 0.35) [7, 8].forEach((x) => put(x, my, 'k'));
  else if (mouth < 0.6) {
    [6, 7, 8, 9].forEach((x) => put(x, my, 'k'));
    put(6, my + 1, 'h');
    put(9, my + 1, 'h');
  } else if (mouth < 0.8) {
    put(6, my - 1, 'k');
    [7, 8].forEach((x) => put(x, my, 'k'));
    put(9, my - 1, 'k');
  }
  // outline
  const out = g.map((row) => row.slice());
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      if (g[y][x] !== '.') continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '.');
      if (n) out[y][x] = 'o';
    }
  return out.map((row) => row.join('')).join('/');
}
