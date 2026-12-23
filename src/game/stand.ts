/** 站位和编号 (1.0.108, 游戏设计「界面减法版 · 地图操作」): where monsters stand round a scene's circle, which one is
 *  number 1, and how far a name plate moves aside. Plain numbers, so test/stand.test.ts can check them. */

/** The middle strip belongs to the circle and to you; the book at your right shoulder needs a little more. */
const STRIP = 13;
const BOOK = 4;

/** Offsets from the circle, in the order they fill up. Two columns with 42 px between the rows: a plate over the lower
 *  monster ends below the feet of the upper one. The fifth (an elite, an echo, a 残句) stands above the circle, the sixth
 *  under you. */
export const SPOTS: ReadonlyArray<readonly [number, number]> = [[-30, -16], [30, -16], [-30, 26], [30, 26], [0, -46], [0, 48]];

/** The place under you: a plate over that head would lie on your feet and on the two beside you, so it hangs below. */
export const plateBelow = (dx: number, dy: number): boolean => Math.abs(dx) < STRIP && dy > 30;

/** Would a monster at the height `y` of a map `h` px high, plate and all, show between the status strip at the top of
 *  the screen and the action bar at the bottom? */
export const clearOfBars = (y: number, below: boolean, h: number): boolean => y >= 72 && y <= h - (below ? 60 : 40);

/** You stand on the lower edge of the circle. */
export const HERO_DY = 14;

/** Nearest to you first, left before right: number 1 is the one 空格 fights. */
export function nearestFirst<M extends { x: number; y: number }>(ms: readonly M[], circle: { x: number; y: number }): M[] {
  const d = (m: M) => Math.hypot(m.x - circle.x, m.y - circle.y - HERO_DY);
  return [...ms].sort((a, b) => (Math.abs(d(a) - d(b)) > 0.5 ? d(a) - d(b) : a.x - b.x));
}

/** How far a plate `w` wide moves sideways from its monster (`dx` = the monster's place beside the circle): a long name
 *  grows outward, never across you to the other column. */
export function plateShift(dx: number, w: number): number {
  if (Math.abs(dx) < STRIP) return 0;
  const over = Math.max(0, w / 2 - (Math.abs(dx) - STRIP - (dx > 0 ? BOOK : 0)));
  return Math.round(dx < 0 ? -over : over) || 0;
}
