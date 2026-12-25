// Chests (Lv11+; the elites' own from Lv9). 装备从哪里来 (1.0.118, Lucas 2026-12-25「刷10-15个普通怪会出精英怪，精英怪宝箱
// 才可能掉装备」): the only gear that can be farmed is in the chest an elite leaves, one of three kinds (Lucas the same day,
// 「按推荐」). Wood chests from small monsters, the big one from 宝箱怪 and rare monsters and the forgotten one from overdue
// reviews hold gold and shards (from 62 the forgotten one a gem too). Iron and gold come a limited number of times (bosses,
// daily and one-off rewards) and hold gear as before.
// Iron, gold and elite chests carry a 言灵锁: write the word you most need to review and each item's quality is rolled
// twice, keeping the better one (an elite's chest also gives twice the shards). A wrong answer still opens the chest.

import { fillWornGems, GEM, gemGrammars, makeGem, wornGems, type Gem } from './gems';
import { CONFIG } from './config';
import { makeItem } from './loot';
import { FORGE, pityOrange, setPiece, setRegion } from './forge';
import { markUnidentified } from './identify';
import { rollStone } from './reforge';
import { weighted, type Rng } from './rng';
import { addGearKill, affixTotal, gearRegion, type GameState } from './state';
import type { Item, Quality } from './types';

/** 精英宝箱: ◈, ◈◈ and ◈◈◈. */
export type EliteChestKind = 'dark' | 'silver' | 'crystal';
export type ChestKind = 'wood' | 'iron' | 'gold' | 'forgotten' | EliteChestKind;

export const CHEST_ZH: Record<ChestKind, string> = { wood: '木箱', iron: '铁箱', gold: '金箱', forgotten: '遗忘宝箱', dark: '暗铁符文箱', silver: '苍银符文箱', crystal: '水晶符文箱' };

export const CHEST_RATE = { wood: 0.03, forgotten: 0.05 };

interface ChestDef {
  /** Items rolled at the lock (an elite's chest has its own rule, ELITE_CHESTS below). */
  items: number;
  weights: Record<Quality, number>;
  /** The first item is at least this good. */
  first: Quality;
  locked: boolean;
  /** Gold, in kills' worth. */
  goldKills?: number;
  /** Shards of the region your gear counts in. */
  shards?: number;
}

const ORDER: Quality[] = ['white', 'green', 'purple', 'orange'];
const better = (a: Quality, b: Quality): Quality => (ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a);

const NONE: Record<Quality, number> = { white: 1, green: 0, purple: 0, orange: 0, red: 0 };
const ELITE_DEF = { items: 0, weights: NONE, first: 'white', locked: true, goldKills: 5, shards: 5 } satisfies ChestDef;

export const CHESTS: Record<ChestKind, ChestDef> = {
  wood: { items: 0, weights: NONE, first: 'white', locked: false, goldKills: 5, shards: 3 },
  forgotten: { items: 0, weights: NONE, first: 'white', locked: false, goldKills: 5, shards: 5 },
  // One piece since 1.0.118.1 (Lucas; it was two): the chests you can count on every day hold about 10 pieces now, not 17.
  iron: { items: 1, weights: { white: 70, green: 24, purple: 10, orange: 1, red: 0 }, first: 'green', locked: true },
  gold: { items: 3, weights: { white: 70, green: 24, purple: 5, orange: 3, red: 0 }, first: 'purple', locked: true },
  dark: ELITE_DEF,
  silver: ELITE_DEF,
  crystal: ELITE_DEF,
};

/** A chest as it falls. The locked ones wait for their word in the save (state.chests), so a reload keeps them. */
export interface HeldChest {
  kind: ChestKind;
  ilvl: number;
  /** 大木箱 (rare monsters, 宝箱怪): a wood chest with this many times the gold and shards. */
  times?: number;
  /** An elite's chest: the gear in it. Settled when it fell, with its first quality roll; null = none this time. */
  gear?: Quality | null;
  /** It fell from the elite of this field scene: what follows a beaten elite starts once it is put away. */
  elite?: string;
}

/** 大木箱: what a rare monster or a 宝箱怪 leaves. */
export const bigWood = (ilvl: number): HeldChest => ({ kind: 'wood', ilvl, times: 2 });

/** What the player reads: 大木箱, and an elite's chest with its ◈ (one to three, so the names need not be learned). */
export function chestName(c: Pick<HeldChest, 'kind' | 'times'>): string {
  if (c.kind === 'wood' && (c.times ?? 1) > 1) return `大${CHEST_ZH.wood}`;
  const i = ELITE_CHESTS.findIndex((r) => r.kind === c.kind);
  return i < 0 ? CHEST_ZH[c.kind] : `${CHEST_ZH[c.kind]} ${'◈'.repeat(i + 1)}`;
}
export const isEliteChest = (k: ChestKind): k is EliteChestKind => ELITE_CHESTS.some((r) => r.kind === k);

// ---- 精英宝箱 ----------------------------------------------------------------------------------------------------

/** One row for every kind of chest an elite can leave, the plainest first. To add a kind, add its ChestKind (with its CHESTS,
 *  CHEST_ZH and look) and a row here. A better chest holds gear more often, and better gear; seeing it only says how likely.
 *  Keep the average over all rows where it is (scripts/simLoot.ts prints it): an item from about 6 of 10 elites, so about 4
 *  per 100 monsters, some 58 green / 33 purple / 9 orange once the lock's second roll is in. More than that and gear is
 *  easy to farm again. */
export interface EliteChest {
  kind: EliteChestKind;
  /** How often it is the one that falls: `clean` when no question of the fight was missed, `weight` otherwise. */
  weight: number;
  clean: number;
  /** Chance that it holds a piece of gear, before the bonuses (1 = always). */
  gear: number;
  /** What that piece is, in percent. */
  green: number;
  purple: number;
  orange: number;
}
export const ELITE_CHESTS: EliteChest[] = [
  { kind: 'dark', weight: 68, clean: 40, gear: 0.3, green: 85, purple: 14, orange: 1 },
  { kind: 'silver', weight: 26, clean: 40, gear: 0.6, green: 70, purple: 25, orange: 5 },
  { kind: 'crystal', weight: 6, clean: 20, gear: 1, green: 40, purple: 42, orange: 18 },
];

export const ELITE_GEAR = {
  /** After this many elite chests in a row without gear the next one has some. */
  dry: 2,
  /** 复习加成: a context review answered right adds this to the chance; one chest uses up to `perChest` of them, and up to
   *  `bank` wait for the next chests (a review round is 10 questions). */
  review: 0.05,
  perChest: 5,
  bank: 10,
};

/** What makes the next elite chest more likely to hold gear. */
export interface EliteLuck {
  /** Added to the base chance (1.0.119: 三选一). */
  extra?: number;
  /** Multiplies the whole chance (a short card or a slang line used in this fight). */
  mult?: number;
  /** This one holds gear whatever the roll says. */
  sure?: boolean;
  /** No question of the fight was missed: the better chests fall more often. */
  clean?: boolean;
  /** This kind, not a rolled one. */
  kind?: EliteChestKind;
}

/** Context reviews waiting for an elite chest. */
export function reviewLuck(s: GameState): number {
  return Math.max(0, Math.min(ELITE_GEAR.bank, Number(s.flags.ctxDropBoost ?? 0)));
}
export function addReviewLuck(s: GameState): void {
  s.flags.ctxDropBoost = Math.min(ELITE_GEAR.bank, reviewLuck(s) + 1);
}

/** 掉宝率 (affixes and 言灵精通, at most +100%), as a multiplier. It works on what an elite chest holds, and on how often plain
 *  monsters drop 纸条, 药片 and wood chests. */
export function dropLuck(s: GameState): number {
  return 1 + Math.min(1, affixTotal(s, 'dropRate'));
}

/** 出装备的机会. The only place it is worked out: (base + reviews + extra) × 掉宝率 × short card or slang, at most 1. */
export function eliteGearChance(s: GameState, base: number, o: EliteLuck = {}): number {
  const reviews = Math.min(ELITE_GEAR.perChest, reviewLuck(s)) * ELITE_GEAR.review;
  return Math.max(0, Math.min(1, (base + reviews + (o.extra ?? 0)) * dropLuck(s) * (o.mult ?? 1)));
}

/** Why the next elite chest holds gear whatever the roll says: it is the first one this player gets under the rule, or the
 *  two before it were empty. Null = it is up to the roll. */
export function gearOwed(s: GameState): 'first' | 'dry' | null {
  if (!s.flags.eliteChests) return 'first';
  return Number(s.flags.eliteDry ?? 0) >= ELITE_GEAR.dry ? 'dry' : null;
}

/** An elite is down: which chest it leaves, and whether gear is in it. Settled here once and kept with the chest, so
 *  neither a reload nor closing it unopened rolls again. `why` says what decided it: reviews are not used up, and a `sure`
 *  need not be paid for, when the chest would have held gear anyway ('first', 'dry', 'kind'). */
export function rollEliteChest(s: GameState, ilvl: number, rng: Rng, o: EliteLuck = {}): { chest: HeldChest; why: 'first' | 'dry' | 'kind' | 'sure' | 'roll' | null } {
  const at = weighted(rng, Object.fromEntries(ELITE_CHESTS.map((r) => [r.kind, o.clean ? r.clean : r.weight])) as Record<EliteChestKind, number>);
  const row = ELITE_CHESTS.find((r) => r.kind === (o.kind ?? at))!;
  const lucky = rng() < eliteGearChance(s, row.gear, o);
  const owed = gearOwed(s) ?? (row.gear >= 1 ? 'kind' : null);
  const why = owed ?? (o.sure ? 'sure' : lucky ? 'roll' : null);
  if (!owed && !o.sure && reviewLuck(s)) s.flags.ctxDropBoost = Math.max(0, reviewLuck(s) - ELITE_GEAR.perChest);
  s.flags.eliteChests = Number(s.flags.eliteChests ?? 0) + 1;
  s.flags.eliteDry = why ? 0 : Number(s.flags.eliteDry ?? 0) + 1;
  return { chest: { kind: row.kind, ilvl, gear: why ? eliteQuality(row, rng) : null }, why };
}

const eliteQuality = (row: EliteChest, rng: Rng): Quality => weighted(rng, { green: row.green, purple: row.purple, orange: row.orange });

// ---- opening -------------------------------------------------------------------------------------------------------

function rollQ(rng: Rng, def: ChestDef, min: Quality): Quality {
  const q = weighted(rng, def.weights) as Quality;
  return ORDER.indexOf(q) < ORDER.indexOf(min) ? min : q;
}

export { lockWord } from './identify';

export interface ChestResult {
  items: Item[];
  gold: number;
  /** Shards of the region your gear counts in. */
  shards: number;
  rerolled: boolean;
  /** 开箱动画: the quality rolls per item (two when the 言灵锁 was written right). */
  rolls: Quality[][];
  /** 言石 from a forgotten chest (62+). */
  gem?: Gem;
  /** 言石 worn (62+), an elite's chest: how many were carved one question further instead of gear, and how many of them are
   *  full now. */
  carved?: { n: number; full: number };
  /** 言石 worn (62+), an elite's chest with gear: this many could be carved instead (swapGear). */
  swap?: number;
  /** An elite's chest without gear: the next one has some for certain. */
  nextSure?: boolean;
  /** An elite's chest with a 重铸石 on top (17+, core/reforge.ts). */
  stone?: boolean;
}

export function openChest(s: GameState, c: HeldChest, rng: Rng, lockOk = false): ChestResult {
  const def = CHESTS[c.kind];
  const row = ELITE_CHESTS.find((r) => r.kind === c.kind);
  const twice = def.locked && lockOk;
  const items: Item[] = [];
  const rolls: Quality[][] = [];
  for (let i = 0; i < def.items; i++) {
    const min = i === 0 ? def.first : 'white';
    let q = rollQ(rng, def, min);
    const seen: Quality[] = [q];
    if (twice) {
      seen.push(rollQ(rng, def, min));
      q = better(q, seen[1]);
    }
    q = pityOrange(s, q, 'orange');
    const it = makeItem(rng, c.ilvl, q);
    markUnidentified(s, it);
    s.bag.push(it); // also when the bag is full: gear is rare, none of it is thrown away
    items.push(it);
    rolls.push(seen);
  }
  const out: ChestResult = { items, gold: 0, shards: 0, rerolled: twice, rolls };
  if (row) openElite(s, c, row, twice, rng, out);
  const times = c.times ?? 1;
  out.gold = (def.goldKills ?? 0) * times * CONFIG.gold.perKill(c.ilvl);
  s.gold += out.gold;
  out.shards = (def.shards ?? 0) * times * (row && twice ? 2 : 1);
  if (out.shards) addGearKill(s, gearRegion(s), 1, out.shards);
  // 言石 (62 级): the forgotten chest always holds one, of a grammar you have been taught.
  const gs = gemGrammars(s);
  if (c.kind === 'forgotten' && s.level >= GEM.from && gs.length) {
    out.gem = makeGem(gs[Math.floor(rng() * gs.length)], rng);
    (s.gems ??= []).push(out.gem);
  }
  return out;
}

/** An elite's chest: its piece of gear, or from 62, with gems worn, one question further on each of them. */
function openElite(s: GameState, c: HeldChest, row: EliteChest, twice: boolean, rng: Rng, out: ChestResult): void {
  if (rollStone(s, row.kind, rng, !c.elite)) out.stone = true; // without a scene it is from the rift
  const gems = s.level >= GEM.from ? wornGems(s).length : 0;
  if (!c.gear) {
    if (gems) out.carved = carve(s);
    if (gearOwed(s) === 'dry') out.nextSure = true;
    return;
  }
  const seen: Quality[] = [c.gear];
  if (twice) seen.push(eliteQuality(row, rng));
  const q = pityOrange(s, seen.reduce(better), 'orange');
  // 主题套装 (101): part of it is a set piece.
  const set = q !== 'orange' && s.level >= FORGE.setFrom && rng() < FORGE.setElite ? setPiece(s, setRegion(s), rng) : null;
  const it = set ?? makeItem(rng, c.ilvl, q);
  if (!set) markUnidentified(s, it);
  s.bag.push(it);
  out.items.push(it);
  out.rolls.push(seen);
  if (gems) out.swap = gems;
}

function carve(s: GameState): { n: number; full: number } {
  const n = wornGems(s).length;
  return { n, full: fillWornGems(s).length };
}

/** 「换成言石各 +1 题」 on an open elite chest: its gear goes back, every worn gem is carved one question further. */
export function swapGear(s: GameState, r: ChestResult): boolean {
  if (!r.swap || !r.items.length) return false;
  const ids = new Set(r.items.map((it) => it.id));
  s.bag = s.bag.filter((it) => !ids.has(it.id));
  r.items = [];
  r.rolls = [];
  delete r.swap;
  r.carved = carve(s);
  return true;
}
