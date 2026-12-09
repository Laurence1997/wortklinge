import { BOSS_ART, BOSS_PAL } from '../data/bossArt';

/** Boss figures (方案 B, Lucas 2026-11-26; 揭开 redone 2026-12-09, 首领舞台 2.0). Each boss has its own 32×32 figure.
 *  It starts as one clean dark silhouette in which only its glowing points (eyes, lamps, fire, gold: e/y/l/o) show,
 *  then lights up row by row from the feet upwards as the name is spelled back (share = lost pips / all pips), with a
 *  one-row ember edge between the lit and the dark part. Everything shows once the boss is down. */
export function bossFigureKey(which: number, region?: number): string | null {
  if (which === 7) return region != null && BOSS_ART[String(region)] ? String(region) : null;
  if (which === 4) return 'lina';
  if (which >= 1 && which <= 3) return String(which);
  return null;
}

const SHADOW = '#2a0d10';
const EDGE = '#6a1c22';
const GLOW = 'eylo';

/** The lowest row that is lit for this share: the figure's own top and bottom rows, so the first hit already shows. */
export function litFrom(rows: string[], share: number): number {
  const used = rows.map((r, y) => (/[^.x]/.test(r) ? y : -1)).filter((y) => y >= 0);
  const top = used[0] ?? 0;
  const bottom = used[used.length - 1] ?? rows.length - 1;
  const s = Math.max(0, Math.min(1, share));
  if (s >= 1) return -1;
  if (s <= 0) return rows.length;
  return Math.round(bottom + 1 - s * (bottom + 1 - top));
}

/** Drawn 1 px per figure pixel: the stage sizes it with CSS (image-rendering: pixelated). */
export function bossFigure(key: string, share: number, scale = 1): HTMLCanvasElement {
  const rows = BOSS_ART[key]!;
  const n = rows.length;
  const c = document.createElement('canvas');
  c.width = c.height = n * scale;
  c.className = 'boss-figure';
  const g = c.getContext('2d')!;
  const from = litFrom(rows, share);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const ch = rows[y]![x]!;
      if (ch === '.') continue;
      const lit = y >= from || ch === 'x' || GLOW.includes(ch);
      g.fillStyle = lit ? BOSS_PAL[ch]! : y === from - 1 ? EDGE : SHADOW;
      g.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}
