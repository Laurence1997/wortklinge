/** 战斗里的主角会动 (1.0.111, Lucas 2026-12-24「战斗时候人物是静止不动的」). The hero on the battle and boss stages used to be
 *  one still picture; it is now drawn again for every frame: it breathes, blinks and keeps its eyes on the monster, the
 *  book hovers beside it and turns a page now and then, and an attack, a skill, a blow, a dodge, a win and a loss each
 *  have a short move of their own. Everything steps in whole art pixels, like the rest of the picture.
 *  「减少动效」: one still picture, as before. */
import type { Look } from '../core/look';
import { CHARM_W, CHARM_X, heroCharm, heroTile, heroTinyCanvas } from '../game/sprites';
import { withSheet } from './icons';

export type HeroMove = 'strike' | 'cast' | 'hurt' | 'dodge' | 'cheer' | 'down';

/** One picture of the hero. Offsets are art pixels: x to the monster, y downwards; the book's are counted from its
 *  place at the shoulder, not from the figure. */
export interface HeroFrame {
  x: number;
  y: number;
  /** Breathing out, or ducking: head and shoulders one pixel lower, the feet stay. */
  low: boolean;
  shut: boolean;
  arm: 'rest' | 'out' | 'up' | 'both';
  lying: boolean;
  bx: number;
  by: number;
  /** A leaf in the air: on the right, on the left. */
  page: 0 | 1 | 2;
  spark: 0 | 1;
  glow: boolean;
}
const STAND: HeroFrame = { x: 0, y: 0, low: false, shut: false, arm: 'rest', lying: false, bx: 0, by: 0, page: 0, spark: 0, glow: false };

/** Each move: until when (ms) which picture. Afterwards the hero stands again; only 'down' stays. */
const MOVES: Record<HeroMove, Array<[number, Partial<HeroFrame>]>> = {
  // 普攻: lean back, then push the open book at the monster.
  strike: [
    [90, { x: -2, low: true, bx: -2, by: 1 }],
    [140, { x: 4, arm: 'out', bx: 6, by: 4, page: 1 }],
    [210, { x: 7, arm: 'out', bx: 9, by: 4, page: 2, glow: true }],
    [290, { x: 7, arm: 'out', bx: 9, by: 4, glow: true }],
    [360, { x: 4, low: true, bx: 5, by: 2 }],
    [440, { x: 1, low: true, bx: 1, by: 1 }],
  ],
  // 技能: the hand lifts the book, its pages fly.
  cast: [
    [80, { low: true, by: 1 }],
    [150, { arm: 'up', by: -2, page: 1, glow: true }],
    [220, { arm: 'up', y: -1, by: -3, page: 2, glow: true }],
    [290, { arm: 'up', y: -1, by: -3, page: 1, glow: true, spark: 1 }],
    [360, { arm: 'up', y: -1, by: -3, page: 2, glow: true, spark: 1 }],
    [430, { arm: 'up', by: -2, glow: true }],
    [520, { low: true, by: -1 }],
  ],
  // 挨打: thrown back, eyes shut.
  hurt: [
    [110, { x: -3, shut: true, bx: -1, by: 3 }],
    [250, { x: -3, low: true, shut: true, bx: -1, by: 4 }],
    [360, { x: -2, low: true, shut: true, by: 2 }],
    [470, { x: -1, low: true, by: 1 }],
  ],
  // 即时战「躲开」: a quick step aside.
  dodge: [
    [70, { x: -2, low: true, bx: -1 }],
    [230, { x: -5, y: -1, bx: -3, by: -1 }],
    [320, { x: -2, low: true, bx: -1 }],
  ],
  // 赢了: two hops with both arms up.
  cheer: [
    [90, { low: true, by: 1 }],
    [150, { y: -1, arm: 'both', by: -2, glow: true }],
    [290, { y: -2, arm: 'both', by: -3, glow: true, spark: 1 }],
    [350, { y: -1, arm: 'both', by: -2, glow: true }],
    [450, { low: true, by: 0 }],
    [510, { y: -1, arm: 'both', by: -2, glow: true, spark: 1 }],
    [650, { y: -2, arm: 'both', by: -3, glow: true }],
    [710, { y: -1, arm: 'both', by: -2, glow: true, spark: 1 }],
    [1100, { arm: 'both', by: -2, glow: true }],
  ],
  // 倒下: he falls on his back and stays there, the book beside him.
  down: [
    [130, { x: -3, shut: true, by: 3 }],
    [280, { x: -3, low: true, shut: true, by: 5 }],
    [Infinity, { x: -2, lying: true, shut: true, bx: 2, by: 6 }],
  ],
};

/** How long a move takes (ms). */
export const moveMs = (m: HeroMove): number => MOVES[m][MOVES[m].length - 1]![0];

/** Standing and waiting, at time t (ms). Breath, book and eyes each keep their own time, so it never looks like a loop. */
export function idleFrame(t: number): HeroFrame {
  const turn = Math.floor((t % 6100) / 120);
  const blink = t % 3700 < 130 || (t % 11100 > 300 && t % 11100 < 420);
  return { ...STAND, low: t % 1400 >= 700, shut: blink, by: (t + 350) % 1800 >= 900 ? 1 : 0, spark: (t + 350) % 900 >= 450 ? 1 : 0, page: turn === 0 ? 1 : turn === 1 ? 2 : 0 };
}

/** The picture `ms` after a move began; null once it is over. */
export function moveFrame(move: HeroMove, ms: number): HeroFrame | null {
  const step = MOVES[move].find(([until]) => ms < until);
  return step ? { ...STAND, ...step[1] } : null;
}

// ---- drawing ------------------------------------------------------------------------------------------------------

const T = 16;
/** Room round the figure and its book for the moves: left, top, right. */
const ML = 6, MT = 6, MR = 12;
const W = ML + T + CHARM_W + MR;
const H = MT + T + 1;

type Px = [number, number, number, number];
const get = (d: ImageData, x: number, y: number): Px => {
  const i = (y * d.width + x) * 4;
  return [d.data[i]!, d.data[i + 1]!, d.data[i + 2]!, d.data[i + 3]!];
};
const put = (d: ImageData, x: number, y: number, p: Px): void => {
  if (x >= 0 && y >= 0 && x < d.width && y < d.height) d.data.set(p, (y * d.width + x) * 4);
};
const NONE: Px = [0, 0, 0, 0];
/** Room round the 16×16 figure for a lifted or outstretched arm. */
const M = 3;

/** The figure in one pose, (16 + 2M)² px. Both figures (Tiny Dungeon 98 / 99) have their eyes at x 6 and 10, y 7–8, and
 *  their hands at x 2–3 and 12–13, y 12–13; colours are read from the picture, so hair and the dark ramp stay right. */
function figure(base: ImageData, f: HeroFrame): HTMLCanvasElement {
  const N = T + 2 * M;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d')!;
  const out = c.createImageData(N, N);
  const at = (x: number, y: number, p: Px) => put(out, x + M, y + M, p);
  const src = new ImageData(new Uint8ClampedArray(base.data), T, T);
  // Eyes: on the monster (the near one a pixel to the right, so the head seems turned), or shut.
  const dark = get(base, 6, 7);
  for (const y of [7, 8]) {
    put(src, 6, y, get(base, 5, y));
    put(src, 7, y, dark);
    if (f.shut && y === 7) for (const x of [7, 10]) put(src, x, y, get(base, 8, y));
  }
  if (f.shut) for (const x of [6, 9]) put(src, x, 8, dark);
  const ink = get(base, 2, 7), sleeve = get(base, 12, 11), hand = get(base, 12, 12);
  const right = f.arm !== 'rest', left = f.arm === 'both';
  // The hand that moves leaves its place at the hip.
  const clear = (side: 0 | 1) => {
    const X = (x: number) => (side ? x : T - 1 - x);
    for (const y of [11, 12, 13, 14, 15]) for (const x of [13, 14, 15]) put(src, X(x), y, NONE);
    for (const y of [12, 13]) put(src, X(12), y, ink);
  };
  if (right) clear(1);
  if (left) clear(0);
  const dy = f.low ? 1 : 0;
  for (let y = 0; y < T; y++) {
    if (f.low && y === 11) continue; // the row that is swallowed by the breath
    for (let x = 0; x < T; x++) {
      const p = get(src, x, y);
      if (p[3]) at(x, y < 11 ? y + dy : y, p);
    }
  }
  const box = (x0: number, y0: number, x1: number, y1: number, p: Px) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) at(x, y, p);
  };
  if (f.arm === 'out') {
    box(12, 9, 17, 12, ink);
    box(12, 10, 14, 11, sleeve);
    box(15, 10, 16, 11, hand);
  } else if (right) {
    for (const side of left ? [0, 1] : [1]) {
      const X = (x: number) => (side ? x : T - 1 - x);
      const bar = (x0: number, y0: number, x1: number, y1: number, p: Px) => box(Math.min(X(x0), X(x1)), y0, Math.max(X(x0), X(x1)), y1, p);
      bar(13, 5, 16, 12, ink);
      bar(14, 8, 15, 11, sleeve);
      bar(12, 10, 13, 11, sleeve);
      bar(14, 6, 15, 7, hand);
    }
  }
  c.putImageData(out, 0, 0);
  if (!f.lying) return cv;
  // On his back, head away from the monster: the same picture turned by a quarter, which keeps every pixel whole.
  const flat = document.createElement('canvas');
  flat.width = flat.height = N;
  const g = flat.getContext('2d')!;
  g.translate(0, N);
  g.rotate(-Math.PI / 2);
  g.drawImage(cv, 0, 0);
  return flat;
}

/** A leaf that is being turned: up on the right, then coming down on the left. Pixels as in sprites.ts (O outline, C
 *  page, G writing); drawn over the open book, two rows higher than it. */
const LEAF: Record<1 | 2, string[]> = {
  1: ['......OOO.', '.....OCCO.', '....OCCCO.', '....OCGCO.', '....OCCO..', '....OCGO..', '....OCO...', '....OO....'],
  2: ['.OOO......', '.OCCO.....', '.OCCCO....', '.OCGCO....', '..OCCO....', '..OGCO....', '...OCO....', '....OO....'],
};
const LEAF_COLOR: Record<string, string> = { O: '#3f2631', C: '#fffbe8', G: '#d9b24a' };

/** The hero on a stage. `el` takes the place (and the size) the still picture had. */
export class HeroActor {
  readonly el: HTMLElement;
  private readonly cv = document.createElement('canvas');
  private base: ImageData | null = null;
  private readonly poses = new Map<string, HTMLCanvasElement>();
  private move: { kind: HeroMove; ms: number } | null = null;
  private last = 0;
  private timer = 0;
  private away = 0;
  private shown = '';

  constructor(look: Look, raw: boolean, private readonly calm: boolean) {
    this.cv.width = W;
    this.cv.height = H;
    this.el = document.createElement('div');
    this.el.className = 'st-fig hero';
    this.el.append(this.cv);
    const pct = (a: number, b: number) => `${(a / b) * 100}%`;
    const bw = T + CHARM_W;
    Object.assign(this.cv.style, { left: pct(-ML, bw), top: pct(-MT, T), width: pct(W, bw), height: pct(H, T) });
    ACTORS.set(this.el, this);
    withSheet((sheet) => {
      this.base = heroTinyCanvas(heroTile(look), look.color, sheet, raw).getContext('2d')!.getImageData(0, 0, T, T);
      this.draw();
    });
    if (!calm) this.timer = window.setInterval(() => this.tick(), 33);
  }

  /** Start a move; the newest one always shows. */
  play(kind: HeroMove): void {
    if (this.calm || this.move?.kind === 'down') return;
    this.move = { kind, ms: 0 };
    this.last = performance.now();
    this.draw();
  }

  /** The stage is thrown away with the fight: once it has been off the page for a while, the clock stops with it. */
  private tick(): void {
    if (this.el.isConnected) this.away = 0;
    else if (++this.away > 100) return window.clearInterval(this.timer);
    if (!this.el.isConnected || this.el.closest('[hidden]')) return;
    this.draw();
  }

  private frame(): HeroFrame {
    if (this.calm) return STAND;
    const now = performance.now();
    // A busy moment (the answer is being drawn) holds a move up instead of swallowing its first pictures.
    if (this.move) this.move.ms += Math.min(now - this.last, 50);
    this.last = now;
    const f = this.move && moveFrame(this.move.kind, this.move.ms);
    if (f) return f;
    this.move = null;
    return idleFrame(now);
  }

  private draw(): void {
    if (!this.base) return;
    const f = this.frame();
    const key = Object.values(f).join();
    if (key === this.shown) return;
    this.shown = key;
    const c = this.cv.getContext('2d')!;
    c.clearRect(0, 0, W, H);
    const bx = ML + CHARM_X + f.bx, by = MT + f.by;
    // heroCharm(1) sits one pixel lower than heroCharm(0); how high the book hangs is said here instead.
    const book = heroCharm(f.spark);
    if (f.lying) c.drawImage(book, 2, 2 + f.spark, 10, 8, bx + 2, by + 2, 10, 8); // fallen: the bare book, its light is out
    else for (let i = f.glow ? 3 : 1; i > 0; i--) c.drawImage(book, bx, by - f.spark); // its halo is see-through: laid on thrice it shines
    if (f.page)
      LEAF[f.page].forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          c.fillStyle = LEAF_COLOR[ch]!;
          c.fillRect(bx + 2 + x, by + y, 1, 1);
        }),
      );
    const pose = `${f.low}${f.shut}${f.arm}${f.lying}`;
    let fig = this.poses.get(pose);
    if (!fig) this.poses.set(pose, (fig = figure(this.base, f)));
    c.drawImage(fig, ML - M + f.x, MT - M + f.y + (f.lying ? 2 : 0));
    // The shadow under the feet goes along (stage.css / style.css: .st-me::after).
    const host = this.el.parentElement;
    host?.style.setProperty('--hx', `${(f.x / (T + CHARM_W)) * 100}%`);
    host?.style.setProperty('--hs', String(1 + Math.min(0, f.y) * 0.09));
  }
}

const ACTORS = new WeakMap<Element, HeroActor>();

/** The hero's move on a stage (`me` = its .st-me). */
export function heroPlay(me: Element | null | undefined, kind: HeroMove): void {
  const fig = me?.querySelector('.st-fig');
  if (fig) ACTORS.get(fig)?.play(kind);
}
