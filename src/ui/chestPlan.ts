// 开箱动画 2.0 (1.0.117): when what happens, worked out before anything is drawn, so it can be tested without a page.

import type { ChestKind } from '../core/chest';
import type { Quality } from '../core/types';

export const TIERS: Quality[] = ['white', 'green', 'purple', 'orange', 'red'];
export const tier = (q: Quality): number => TIERS.indexOf(q);

export interface ChestPlan {
  /** The light climbs one quality at each of these (iron and gold only). */
  rises: Array<{ at: number; q: Quality }>;
  /** 橙装: the light draws back and the picture goes dark here, until the lid opens. */
  hush: number | null;
  open: number;
  /** 精英宝箱: the gold and shards that are always in it come out first. */
  loot: number | null;
  /** One per item, in the order of `order`. */
  items: number[];
  end: number;
  /** How long the result stays before the chest puts itself away. */
  hold: number;
  /** Which item comes when: iron and gold keep the best for last. */
  order: number[];
}

/** The better chests: light column, seam light, best item last. */
export const isGrand = (k: ChestKind): boolean => k !== 'wood' && k !== 'forgotten';
/** 精英宝箱 (1.0.118): gold and shards for certain, one item at most. */
export const isElite = (k: ChestKind): boolean => k === 'dark' || k === 'silver' || k === 'crystal';

const WOOD = { start: 320, rise: 0, hold: 0, item: 200 };
const PACE: Record<ChestKind, typeof WOOD> = {
  wood: WOOD,
  forgotten: WOOD,
  iron: { start: 240, rise: 280, hold: 220, item: 420 },
  gold: { start: 280, rise: 360, hold: 260, item: 520 },
  // The better the 精英宝箱, the longer it builds up; all of them stay under a gold chest.
  dark: { start: 220, rise: 260, hold: 220, item: 300 },
  silver: { start: 260, rise: 340, hold: 280, item: 340 },
  crystal: { start: 320, rise: 440, hold: 340, item: 420 },
};
const HUSH = 420;

export function chestPlan(kind: ChestKind, qs: Quality[], calm: boolean): ChestPlan {
  const grand = isGrand(kind);
  const elite = isElite(kind);
  const order = qs.map((_, i) => i);
  if (grand) order.sort((a, b) => tier(qs[a]) - tier(qs[b]) || a - b);
  const best = Math.max(0, ...qs.map(tier));
  // Wood and forgotten chests come mid-grind and never keep you longer, not even for an orange.
  // A 精英宝箱 without an item is over quickly too, with just enough time to read what it gave.
  const hold = !grand ? 900 : elite && !qs.length ? 1200 : best >= tier('orange') ? 2600 : 1600;
  if (calm) return { rises: [], hush: null, open: 0, loot: elite ? 0 : null, items: qs.map(() => 0), end: 0, hold, order };
  const p = PACE[kind];
  const rises: ChestPlan['rises'] = [];
  let t = p.start;
  let hush: number | null = null;
  if (grand) {
    // Orange is not shown on the way up: the light stops at purple, goes out, and bursts.
    const top = Math.min(best, tier('purple'));
    for (let i = 0; i <= top; i++, t += p.rise) rises.push({ at: t, q: TIERS[i] });
    t += p.hold - p.rise;
    if (best > top) {
      hush = t;
      t += HUSH;
    }
  }
  const open = t;
  const first = open + 100;
  // Rows: the sure gold and shards of a 精英宝箱, then the items (an empty chest still gets one beat).
  const lead = elite ? 1 : 0;
  return { rises, hush, open, loot: elite ? first : null, items: qs.map((_, i) => first + (lead + i) * p.item), end: first + Math.max(1, lead + qs.length) * p.item, hold, order };
}
