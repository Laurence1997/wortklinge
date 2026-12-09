// 主城小物件 (UI 2.0 方案 6, Lucas 2026-12-10 选): stalls, benches, flower beds, lamps' little neighbours… drawn in
// code on the town square's open ground, one set per region, so the squares stop being one big empty floor and
// region 4 (bins, bikes, a yellow post box) no longer looks like region 9 (anvil, cable drums, carts).
// map.ts places them (placeTownProps: fixed per region, never on the street, scene circles, NPCs or the paths
// between them); sprites.ts draws them into the static map canvas. They block walking like crates do.

export type PropKind =
  | 'stall' | 'bench' | 'bed' | 'pot' | 'barrel' | 'fountain' | 'statue' | 'pillar' | 'board' | 'cart' | 'hay'
  | 'anvil' | 'anchor' | 'books' | 'column' | 'mast' | 'drum' | 'banner' | 'bins' | 'bike' | 'stones' | 'mailbox';

/** One prop of a region's set: kind plus up to two colours (awning / flowers / flag, goods / second flower). */
export interface PropSpec {
  kind: PropKind;
  a?: string;
  b?: string;
}

export interface PlacedProp extends PropSpec {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Footprint in tiles. */
export const PROP_SIZE: Record<PropKind, [number, number]> = {
  stall: [2, 1], bench: [2, 1], bed: [2, 1], cart: [2, 1], fountain: [2, 2],
  pot: [1, 1], barrel: [1, 1], statue: [1, 1], pillar: [1, 1], board: [1, 1], hay: [1, 1], anvil: [1, 1], anchor: [1, 1],
  books: [1, 1], column: [1, 1], mast: [1, 1], drum: [1, 1], banner: [1, 1], bins: [1, 1], bike: [1, 1], stones: [1, 1], mailbox: [1, 1],
};

const P = (kind: PropKind, a?: string, b?: string): PropSpec => ({ kind, a, b });

/** Each town square's set, placed in this order (the first ones are the most characteristic). Region 1 is the camp. */
export const TOWN_PROPS: Record<number, PropSpec[]> = {
  1: [P('barrel'), P('cart', '#8a5a33', '#c9a46a'), P('stones'), P('barrel'), P('hay')],
  2: [P('stall', '#f2c230', '#c98a3c'), P('stall', '#d8333a', '#e0503a'), P('hay'), P('cart', '#a86b3c', '#e8b860'), P('barrel'), P('pot', '#ff6b8a'), P('bench'), P('hay')],
  3: [P('board', '#2f5d8a'), P('cart', '#6b4a33', '#8a8f99'), P('bench'), P('mailbox'), P('barrel'), P('bins'), P('pot', '#ffb347')],
  4: [P('bins'), P('mailbox'), P('bike', '#2f7fd8'), P('bench'), P('bed', '#ff6b8a', '#ffd34a'), P('bike', '#d8333a'), P('pot', '#b07cff'), P('board', '#c9b48a')],
  5: [P('fountain'), P('bed', '#ff8fbf', '#ffffff'), P('bed', '#ffd34a', '#ff8fbf'), P('bench'), P('pot', '#ff6b8a'), P('bench'), P('pot', '#b07cff')],
  6: [P('anchor'), P('stall', '#2f7fd8', '#a9c8e0'), P('barrel'), P('drum', '#c9a46a'), P('barrel'), P('cart', '#7a5636', '#8fb8d0'), P('anchor')],
  7: [P('statue'), P('board', '#c9b48a'), P('mailbox'), P('bed', '#d8333a', '#ffd34a'), P('banner', '#d8333a'), P('bench'), P('banner', '#d8333a')],
  9: [P('anvil'), P('cart', '#6b4a33', '#9aa0a8'), P('drum', '#8a5a33'), P('barrel'), P('board', '#c9b48a'), P('bins'), P('anvil')],
  10: [P('mast'), P('drum', '#3b3a44'), P('pillar', '#2f7fd8'), P('bench'), P('drum', '#d8333a'), P('bins'), P('mast')],
  12: [P('bed', '#ff6b8a', '#ffffff'), P('bed', '#d8333a', '#ff8fbf'), P('bench'), P('pot', '#ff8fbf'), P('bench'), P('pot', '#ffd34a'), P('bike', '#ff8fbf')],
  13: [P('statue'), P('banner', '#2f5d8a'), P('banner', '#d8333a'), P('pillar', '#c9b48a'), P('bed', '#ffd34a', '#ffffff'), P('bench'), P('banner', '#2f5d8a')],
  14: [P('stall', '#f2c230', '#ffd34a'), P('stall', '#2f9a5a', '#d8333a'), P('cart', '#8a5a33', '#ffd34a'), P('barrel'), P('mailbox'), P('bins'), P('pot', '#ffd34a')],
  16: [P('pillar', '#d58ad8'), P('stall', '#b04ab8', '#ffd34a'), P('bench'), P('banner', '#7b4bd6'), P('bed', '#d58ad8', '#ffd34a'), P('pillar', '#ff8fbf'), P('bench')],
  17: [P('books'), P('board', '#c9b48a'), P('books'), P('statue'), P('bench'), P('pot', '#7fbf5a'), P('books')],
  18: [P('column'), P('fountain'), P('column'), P('statue'), P('bed', '#ffffff', '#9fc3e6'), P('column')],
  20: [P('stones'), P('column'), P('bench', '#9a9a9a'), P('stones'), P('pot', '#9a9a9a'), P('stones')],
};

type Ctx = CanvasRenderingContext2D;

/** Draw a placed prop at pixel origin (ox, oy) = its top-left tile. 16 px tiles. */
export function drawProp(c: Ctx, p: PropSpec, ox: number, oy: number): void {
  const R = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(ox + x, oy + y, w, h); };
  const shadow = (x: number, y: number, w: number) => R(x, y, w, 2, 'rgba(0,0,0,0.22)');
  const a = p.a;
  const b = p.b;
  switch (p.kind) {
    case 'stall': {
      // posts, a striped awning, a counter with goods
      shadow(2, 14, 28);
      R(3, 5, 2, 10, '#5a3a22'); R(27, 5, 2, 10, '#5a3a22');
      for (let i = 0; i < 8; i++) R(1 + i * 4, 1, 4, 5, i % 2 ? '#fff6e6' : a ?? '#d8333a');
      for (let i = 0; i < 8; i++) R(1 + i * 4 + 1, 6, 2, 1, i % 2 ? '#fff6e6' : a ?? '#d8333a');
      R(1, 0, 30, 1, '#3f2631');
      R(4, 10, 24, 5, '#9a6a3c'); R(4, 10, 24, 1, '#c08850'); R(4, 14, 24, 1, '#6b4426');
      for (let i = 0; i < 6; i++) R(6 + i * 4, 8, 3, 2, i % 2 ? b ?? '#e0503a' : '#f0d070');
      break;
    }
    case 'bench': {
      const wood = a ?? '#a8703c';
      shadow(2, 14, 28);
      R(3, 4, 26, 3, wood); R(3, 4, 26, 1, '#d09a5c');
      R(2, 9, 28, 3, wood); R(2, 9, 28, 1, '#d09a5c');
      R(4, 7, 2, 2, '#3b3a44'); R(26, 7, 2, 2, '#3b3a44');
      R(4, 12, 2, 3, '#3b3a44'); R(26, 12, 2, 3, '#3b3a44');
      break;
    }
    case 'bed': {
      R(1, 5, 30, 10, '#8a5a33'); R(2, 6, 28, 8, '#5a3a22');
      for (let i = 0; i < 9; i++) {
        const x = 3 + i * 3;
        R(x, 9 + (i % 2), 1, 3, '#3f9a4a');
        R(x - 1, 7 + (i % 2), 3, 2, i % 3 === 2 ? '#3f9a4a' : i % 2 ? b ?? '#ffd34a' : a ?? '#ff6b8a');
      }
      break;
    }
    case 'pot': {
      shadow(3, 14, 10);
      R(4, 9, 8, 6, '#c0603a'); R(3, 8, 10, 2, '#d8784a'); R(5, 14, 6, 1, '#8a3f22');
      R(7, 4, 2, 5, '#3f9a4a'); R(5, 5, 2, 2, '#3f9a4a'); R(9, 3, 2, 3, '#3f9a4a');
      R(4, 3, 3, 3, a ?? '#ff6b8a'); R(9, 1, 3, 3, a ?? '#ff6b8a'); R(6, 1, 2, 2, '#fff2a8');
      break;
    }
    case 'barrel': {
      shadow(3, 14, 10);
      R(4, 3, 8, 12, '#9a6a3c'); R(3, 5, 10, 8, '#9a6a3c'); R(5, 3, 2, 12, '#b88050');
      R(3, 5, 10, 1, '#4a4a52'); R(3, 11, 10, 1, '#4a4a52'); R(4, 3, 8, 1, '#6b4426');
      break;
    }
    case 'hay': {
      shadow(1, 14, 14);
      R(1, 5, 14, 10, '#e8c050'); R(1, 5, 14, 2, '#f6dc7a'); R(1, 13, 14, 2, '#c09a30');
      for (let i = 0; i < 4; i++) R(2 + i * 4, 7, 1, 6, '#c9a03a');
      R(4, 5, 1, 10, '#8a5a33'); R(11, 5, 1, 10, '#8a5a33');
      break;
    }
    case 'cart': {
      shadow(2, 14, 28);
      R(3, 6, 22, 5, a ?? '#8a5a33'); R(3, 6, 22, 1, '#c08850');
      for (let i = 0; i < 5; i++) R(5 + i * 4, 3 + (i % 2), 3, 3, b ?? '#c9a46a');
      R(25, 8, 6, 1, '#5a3a22');
      R(6, 10, 5, 5, '#3b2a22'); R(7, 11, 3, 3, '#a8703c'); R(18, 10, 5, 5, '#3b2a22'); R(19, 11, 3, 3, '#a8703c');
      break;
    }
    case 'fountain': {
      // 2×2: a round stone basin, water, a jet
      R(4, 28, 24, 2, 'rgba(0,0,0,0.2)');
      R(4, 12, 24, 16, '#b9b3a9'); R(2, 14, 28, 12, '#b9b3a9'); R(4, 12, 24, 2, '#d6d1c8');
      R(5, 15, 22, 10, '#5ab4dc'); R(4, 17, 24, 6, '#5ab4dc');
      R(8, 17, 4, 1, '#e1f5ff'); R(18, 21, 5, 1, '#e1f5ff');
      R(14, 8, 4, 12, '#9a948a'); R(13, 18, 6, 2, '#8a847a');
      R(15, 2, 2, 7, '#bfe8ff'); R(12, 3, 2, 3, '#bfe8ff'); R(18, 3, 2, 3, '#bfe8ff'); R(15, 1, 2, 1, '#ffffff');
      break;
    }
    case 'statue': {
      shadow(2, 14, 12);
      R(3, 11, 10, 4, '#9a948a'); R(3, 11, 10, 1, '#c4beb4');
      R(6, 4, 4, 7, '#b9b3a9'); R(6, 1, 4, 3, '#c4beb4'); R(4, 5, 2, 4, '#a9a399'); R(10, 3, 2, 3, '#a9a399'); R(11, 1, 1, 3, '#a9a399');
      R(6, 4, 1, 7, '#d6d1c8');
      break;
    }
    case 'column': {
      shadow(2, 14, 12);
      R(3, 0, 10, 2, '#e8ecf0'); R(5, 2, 6, 11, '#eef1f4'); R(3, 13, 10, 2, '#d6dce2');
      R(6, 2, 1, 11, '#cfd5dc'); R(9, 2, 1, 11, '#cfd5dc');
      break;
    }
    case 'pillar': {
      // Litfaßsäule: a round advertising column with posters and a cap
      shadow(3, 14, 10);
      R(5, 0, 6, 1, '#2d4a3a'); R(4, 1, 8, 2, '#3f6a52');
      R(4, 3, 8, 11, '#e8e0cc');
      R(4, 4, 4, 4, a ?? '#d58ad8'); R(8, 6, 4, 5, '#2f7fd8'); R(5, 9, 3, 4, '#ffd34a');
      R(4, 3, 1, 11, 'rgba(0,0,0,0.12)'); R(11, 3, 1, 11, 'rgba(0,0,0,0.18)');
      R(4, 14, 8, 1, '#3f6a52');
      break;
    }
    case 'board': {
      shadow(2, 14, 12);
      R(3, 9, 2, 6, '#5a3a22'); R(11, 9, 2, 6, '#5a3a22');
      R(1, 1, 14, 10, '#7a5636'); R(2, 2, 12, 8, a ?? '#c9b48a');
      R(3, 3, 4, 3, '#fffbe8'); R(8, 4, 5, 4, '#fffbe8'); R(4, 7, 3, 2, '#ffe08a');
      R(4, 4, 2, 1, '#8a8a8a'); R(9, 5, 3, 1, '#8a8a8a'); R(9, 6, 2, 1, '#8a8a8a');
      break;
    }
    case 'anvil': {
      shadow(2, 14, 12);
      R(3, 5, 10, 3, '#4a4a52'); R(1, 5, 3, 2, '#4a4a52'); R(3, 5, 10, 1, '#7a7a84');
      R(6, 8, 4, 3, '#3b3a44'); R(4, 11, 8, 4, '#6b4426'); R(4, 11, 8, 1, '#8a5a33');
      break;
    }
    case 'anchor': {
      shadow(2, 14, 12);
      R(7, 2, 2, 11, '#3b3a44'); R(5, 3, 6, 2, '#3b3a44'); R(6, 0, 4, 2, '#3b3a44'); R(7, 1, 2, 1, '#8fb8d0');
      R(2, 10, 2, 3, '#3b3a44'); R(12, 10, 2, 3, '#3b3a44'); R(3, 12, 10, 2, '#3b3a44');
      R(1, 9, 2, 2, '#3b3a44'); R(13, 9, 2, 2, '#3b3a44');
      break;
    }
    case 'books': {
      // a book trolley
      shadow(2, 14, 12);
      R(2, 4, 12, 9, '#6b4426'); R(2, 8, 12, 1, '#8a5a33');
      const cols = ['#d8333a', '#2f5d8a', '#3f9a4a', '#e8c050', '#7b4bd6', '#c0603a'];
      for (let i = 0; i < 5; i++) R(3 + i * 2, 1 + (i % 2), 2, 3 + ((i + 1) % 2), cols[i]!);
      for (let i = 0; i < 5; i++) R(3 + i * 2, 5 + ((i + 1) % 2), 2, 3 - ((i + 1) % 2), cols[(i + 2) % 6]!);
      R(3, 13, 2, 2, '#3b3a44'); R(11, 13, 2, 2, '#3b3a44');
      break;
    }
    case 'mast': {
      shadow(3, 14, 10);
      R(7, 1, 2, 14, '#8a8f99');
      for (let y = 3; y < 14; y += 3) { R(5, y, 6, 1, '#6b707a'); R(6, y + 1, 1, 1, '#6b707a'); R(9, y + 1, 1, 1, '#6b707a'); }
      R(4, 14, 8, 1, '#4a4a52'); R(7, 0, 2, 1, '#ff3a3a');
      break;
    }
    case 'drum': {
      // a cable drum / rope coil
      shadow(2, 14, 12);
      R(3, 2, 10, 12, a ?? '#8a5a33'); R(2, 4, 12, 8, a ?? '#8a5a33');
      R(4, 4, 8, 8, '#3b3a44'); R(5, 5, 6, 6, '#5a5a62'); R(7, 7, 2, 2, a ?? '#8a5a33');
      R(3, 2, 10, 1, 'rgba(255,255,255,0.25)');
      break;
    }
    case 'banner': {
      shadow(5, 14, 6);
      R(7, 0, 2, 15, '#5a3a22'); R(6, 0, 4, 1, '#ffd34a');
      R(9, 1, 6, 8, a ?? '#d8333a'); R(9, 9, 2, 2, a ?? '#d8333a'); R(13, 9, 2, 2, a ?? '#d8333a');
      R(11, 4, 2, 2, '#ffd34a');
      break;
    }
    case 'bins': {
      // German recycling bins: blue paper, yellow packaging, brown compost
      shadow(1, 14, 14);
      const cols = ['#2f7fd8', '#f2c230', '#8a5a33'];
      for (let i = 0; i < 3; i++) {
        R(1 + i * 5, 5, 4, 9, cols[i]!); R(1 + i * 5, 4, 4, 2, '#3b3a44'); R(2 + i * 5, 6, 1, 7, 'rgba(255,255,255,0.25)');
      }
      break;
    }
    case 'bike': {
      shadow(1, 14, 14);
      R(1, 9, 5, 5, '#3b3a44'); R(10, 9, 5, 5, '#3b3a44');
      R(2, 10, 3, 3, '#9aa0a8'); R(11, 10, 3, 3, '#9aa0a8');
      R(4, 8, 8, 1, a ?? '#2f7fd8'); R(6, 6, 1, 3, a ?? '#2f7fd8'); R(10, 5, 1, 4, a ?? '#2f7fd8'); R(5, 5, 3, 1, '#3b3a44'); R(9, 4, 3, 1, '#3b3a44');
      break;
    }
    case 'stones': {
      shadow(1, 14, 14);
      R(2, 8, 6, 6, '#9a9a9a'); R(3, 7, 4, 1, '#b9b9b9'); R(9, 10, 5, 4, '#8a8a8a'); R(10, 9, 3, 1, '#a9a9a9'); R(6, 4, 4, 4, '#a9a9a9');
      break;
    }
    case 'mailbox': {
      // the yellow German post box on its post
      shadow(4, 14, 8);
      R(7, 9, 2, 6, '#3b3a44');
      R(3, 2, 10, 8, '#f2c230'); R(3, 2, 10, 2, '#ffd34a'); R(5, 5, 6, 1, '#3b3a44');
      R(6, 7, 4, 2, '#1a1a1a'); R(7, 7, 2, 1, '#f2c230');
      break;
    }
  }
}
