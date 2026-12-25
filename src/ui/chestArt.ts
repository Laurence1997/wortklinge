// 宝箱外形 (开箱动画 2.0, 1.0.117): every chest drawn in code on a 32×30 grid, so wood, iron, gold and the forgotten chest
// can be told apart at a glance. Three states: shut, with light in the seam (`leak`), and open.
// 精英宝箱 (1.0.118): dark iron, silver and crystal carry a plate with one, two or three ◈ instead of a lock. They keep to
// blues, clear of the quality colours, so the outside never looks like a promise of what is inside.

import type { ChestKind } from '../core/chest';

export const CHEST_W = 32;
export const CHEST_H = 30;

interface Skin {
  line: string;
  /** Dark, base, light of the planks or plates. */
  body: [string, string, string];
  /** Dark, base, light of the bands. */
  band: [string, string, string];
  lock: string;
  /** 精英宝箱: how many ◈ are on its plate, which is also its grade. */
  runes?: 1 | 2 | 3;
}

const SKIN: Record<ChestKind, Skin> = {
  wood: { line: '#24140c', body: ['#5e3a1e', '#8a5a2e', '#a97540'], band: ['#4a2e18', '#6b4524', '#7d5530'], lock: '#c9a45a' },
  iron: { line: '#14161c', body: ['#4a515e', '#737d8c', '#a3adba'], band: ['#2c313b', '#454c59', '#69727f'], lock: '#d8dee6' },
  gold: { line: '#2a1206', body: ['#6b1420', '#9c2230', '#c43c42'], band: ['#a8701a', '#efb52e', '#ffe88a'], lock: '#fff3b8' },
  forgotten: { line: '#120c1c', body: ['#362a48', '#54436c', '#74608f'], band: ['#2c3a38', '#4b6660', '#6f918a'], lock: '#9adfd0' },
  dark: { line: '#0b0f1c', body: ['#232c48', '#35436a', '#5468a0'], band: ['#161c30', '#26304e', '#8a9cd0'], lock: '#3a4870', runes: 1 },
  silver: { line: '#0d1730', body: ['#274684', '#3a66b6', '#6c9ae2'], band: ['#74829c', '#b9c5d8', '#f4f8fe'], lock: '#b9c5d8', runes: 2 },
  crystal: { line: '#0a2338', body: ['#2586b0', '#52c6e4', '#b4f4fd'], band: ['#86a0be', '#dfe9f5', '#ffffff'], lock: '#dfe9f5', runes: 3 },
};

/** The ◈ of a 精英宝箱: core, body, glint; and the same stone before it lights up. */
const RUNE = { on: ['#0a5f86', '#37d3f7', '#eaffff'], off: ['#0f1628', '#26324f', '#34436a'] };

/** How many ◈ a chest carries (0 = not a 精英宝箱). */
export const runesOf = (kind: ChestKind): number => SKIN[kind].runes ?? 0;

/** `runes`: how many of its ◈ are lit (all of them, if left out). */
export type ChestState = ({ open: false; leak?: string } | { open: true; glow: string }) & { runes?: number };

/** Draws one chest into a fresh canvas of 32×30, shown `scale` times as large. */
export function chestCanvas(kind: ChestKind, state: ChestState, scale: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = CHEST_W;
  cv.height = CHEST_H;
  cv.style.width = `${CHEST_W * scale}px`;
  cv.style.height = `${CHEST_H * scale}px`;
  cv.className = 'cfx-chest';
  const c = cv.getContext('2d')!;
  const s = SKIN[kind];
  const r = (col: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const [bd, bm, bl] = s.body;
  const [nd, nm, nl] = s.band;
  const bands = kind === 'gold' ? [5, 24] : s.runes ? [4, 25] : [6, 23];

  /** The front of the box: y 17–27. */
  const front = () => {
    r(s.line, 2, 16, 28, 12);
    r(bm, 3, 17, 26, 10);
    r(bl, 3, 17, 26, 1);
    r(bd, 3, 25, 26, 2);
    if (kind === 'wood' || kind === 'forgotten') r(bd, 3, 21, 26, 1);
    for (const x of bands) {
      r(nd, x, 17, 3, 10);
      r(nm, x, 17, 2, 10);
      r(nl, x, 17, 1, 9);
    }
    if (kind === 'iron') {
      r(nm, 3, 25, 26, 2);
      for (const x of [4, 11, 20, 27]) r(nl, x, 25, 1, 1);
      for (const x of bands) for (const y of [18, 22]) r('#dfe6ee', x + 1, y, 1, 1);
    }
    if (kind === 'gold') {
      r(nm, 3, 25, 26, 2);
      r(nl, 3, 25, 26, 1);
      r(nm, 3, 17, 1, 10);
      r(nd, 28, 17, 1, 10);
      // Feet.
      for (const x of [2, 26]) {
        r(s.line, x - 1, 26, 6, 4);
        r(nm, x, 27, 4, 2);
        r(nl, x, 27, 2, 1);
      }
    }
    if (kind === 'forgotten') {
      // A crack and some moss.
      for (const [x, y] of [[12, 18], [13, 19], [12, 20], [13, 21], [14, 22], [13, 23]]) r(s.line, x, y, 1, 1);
      r(nl, 3, 24, 4, 1);
      r(nm, 3, 25, 6, 2);
      r(nm, 25, 26, 4, 1);
    }
    if (kind === 'dark') {
      r(nm, 3, 25, 26, 2);
      for (const x of bands) for (const y of [18, 24]) r(nl, x + 1, y, 1, 1);
    }
    if (kind === 'silver' || kind === 'crystal') {
      r(nl, 3, 25, 26, 1);
      r(nm, 3, 26, 26, 1);
      // Corner plates.
      for (const x of [3, 26]) {
        r(nm, x, 22, 3, 5);
        r(nl, x, 22, 3, 1);
      }
    }
  };

  const lock = () => {
    if (s.runes) {
      // The hasp goes up with the lid; the plate stays on the front, clear of the seam where the light comes out.
      if (!state.open) {
        r(s.line, 13, 11, 6, 7);
        r(nm, 14, 12, 4, 6);
        r(nl, 14, 12, 4, 1);
        r(s.line, 15, 14, 2, 1);
      }
      const at = [[13], [9, 17], [6, 13, 20]][s.runes - 1];
      const x0 = at[0] - 1;
      const w = 32 - x0 * 2;
      r(s.line, x0 - 1, 17, w + 2, 9);
      r(nm, x0, 18, w, 7);
      r(nl, x0, 18, w, 1);
      r(nd, x0, 24, w, 1);
      r('#0a0f1e', x0 + 1, 19, w - 2, 5);
      at.forEach((x, i) => {
        const [core, stone, glint] = i < (state.runes ?? at.length) ? RUNE.on : RUNE.off;
        for (let y = 0; y < 5; y++) r(stone, x + Math.abs(2 - y), 19 + y, 6 - Math.abs(2 - y) * 2, 1);
        r(core, x + 2, 21, 2, 1);
        r(glint, x + 1, 20, 2, 1);
        r(glint, x, 21, 1, 1);
      });
      return;
    }
    if (kind === 'gold') {
      r(s.line, 12, 13, 8, 9);
      r(nm, 13, 14, 6, 7);
      r(nl, 13, 14, 6, 1);
      r('#7d0f1c', 14, 16, 4, 4);
      r('#e8323e', 14, 16, 3, 3);
      r('#ffc0b8', 14, 16, 1, 1);
      return;
    }
    r(s.line, 13, 14, 6, 7);
    r(s.lock, 14, 15, 4, 5);
    r(s.line, 15, 17, 2, 2);
  };

  if (!state.open) {
    // The rounded lid: y 5–15.
    r(s.line, 4, 4, 24, 1);
    r(s.line, 3, 5, 26, 1);
    r(s.line, 2, 6, 28, 10);
    r(bl, 4, 5, 24, 2);
    r(bm, 3, 7, 26, 8);
    r(bd, 3, 13, 26, 2);
    if (kind === 'wood' || kind === 'forgotten') r(bd, 3, 10, 26, 1);
    for (const x of bands) {
      r(nd, x, 5, 3, 10);
      r(nm, x, 5, 2, 10);
      r(nl, x, 5, 1, 9);
    }
    if (kind === 'iron') for (const x of bands) for (const y of [7, 12]) r('#dfe6ee', x + 1, y, 1, 1);
    if (kind === 'gold') {
      r(nm, 3, 13, 26, 2);
      r(nl, 3, 13, 26, 1);
      r(nl, 4, 5, 24, 1);
      // A crest on top.
      r(s.line, 10, 2, 12, 3);
      r(nm, 11, 3, 10, 2);
      r(nl, 11, 3, 10, 1);
      r(s.line, 14, 1, 4, 1);
      r(nl, 15, 2, 2, 1);
    }
    if (kind === 'forgotten') for (const [x, y] of [[18, 6], [17, 7], [18, 8], [19, 9]]) r(s.line, x, y, 1, 1);
    if (kind === 'dark') {
      r(nm, 3, 13, 26, 2);
      r(s.line, 8, 10, 16, 1);
      for (const x of bands) for (const y of [6, 13]) r(nl, x + 1, y, 1, 1);
    }
    if (kind === 'silver' || kind === 'crystal') {
      r(nl, 4, 5, 24, 1);
      r(nl, 3, 13, 26, 1);
      r(nm, 3, 14, 26, 1);
      for (const x of [3, 26]) r(nm, x, 7, 3, 3);
    }
    if (kind === 'crystal') {
      // It is see-through: the light inside colours its facets and the three crystals on top.
      const [stone, glint] = state.leak ? [state.leak, '#fff7e8'] : [RUNE.on[1], RUNE.on[2]];
      for (const [x, y, w] of [[8, 7, 5], [8, 8, 3], [8, 9, 1], [20, 10, 4], [21, 9, 3], [22, 11, 2]]) r(state.leak ?? bl, x, y, w, 1);
      for (const [x, y] of [[9, 2], [14, 0], [19, 2]]) {
        r(s.line, x, y, 3, 1);
        r(s.line, x - 1, y + 1, 5, 5 - y);
        r(stone, x, y + 1, 3, 4 - y);
        r(glint, x, y + 1, 1, 4 - y);
      }
    }
    front();
    if (state.leak) {
      r(state.leak, 3, 15, 26, 2);
      r('#fff7e8', 6, 15, 20, 1);
    }
    lock();
    return cv;
  }

  // Open: the lid stands behind, its lining showing; light fills the box.
  r(s.line, 3, 1, 26, 12);
  const rim = kind === 'gold' || kind === 'silver' || kind === 'crystal';
  r(rim ? nm : bd, 4, 2, 24, 10);
  r(kind === 'gold' ? '#4a0c16' : kind === 'crystal' ? '#0f4a68' : s.line, 6, 4, 20, 8);
  if (rim) r(nl, 4, 2, 24, 1);
  else for (const x of bands) r(nm, x, 2, 2, 2);
  r(s.line, 2, 11, 28, 6);
  r(state.glow, 4, 12, 24, 4);
  r('#fff7e8', 8, 13, 16, 2);
  front();
  lock();
  return cv;
}
