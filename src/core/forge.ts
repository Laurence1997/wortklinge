// 装备掉落规则 (游戏设计 九): 主题套装 (101 级, 2 件和 4 件各有奖励) only comes from that region's elites (their chests,
// src/core/chest.ts) and bosses (1.0.118; plain monsters dropped it too before);
// 套装最高档 (原红装, Lucas 2026-11-25 瘦身并入套装; 111 级: 首领 1%、满级后裂隙第 10 层以上首领 3%, 连续 60 个首领没有
// 下一个必出) is a set piece of the region at the top quality (stored as quality 'red'). 橙装保底 40 件 (150 before 1.0.118,
// when there was about ten times as much gear).
// 铁匠打造和拓印 were cut (Lucas 2026-11-25, 「按推荐」): 碎片换装备 at the bonfire instead (九「碎片换装备」): the
// shard 累计 unlocks tier n at 40 × n², the 余额 pays (first trade of a tier free, then 10 × n); quality and affixes
// rolled as a drop; unwanted gear can be broken back into about 3 shards of the region you are in.

import { hourGold } from './classes';
import { CONFIG } from './config';
import { has } from './unlocks';
import { addGearKill, gearRegion, regionTier } from './state';
import { regionLevels } from '../data/zones';
import { AFFIX_ZH, makeItem, rollQuality } from './loot';
import type { Rng } from './rng';
import { SET_FOUR, setBonus, setCounts, setFour, type SetFour } from './sets';
import type { GameState } from './state';
import type { Affix, Item, Quality, Slot } from './types';
import { AREAS } from '../data/world';

export const FORGE = {
  setFrom: 101,
  redFrom: 111,
  /** 暂定: gold per set piece, in hours of gold. */
  setGold: 0.5,
  /** 101+: this share of the gear in the elites' chests is a set piece (an orange one never), and a boss that gives a chest
   *  drops one this often. */
  setElite: 0.4,
  setBoss: 0.2,
  /** 红装 and 橙装 drop rules (九). */
  redBoss: 0.01,
  redRiftBoss: 0.03,
  redRiftFloor: 10,
  redPity: 60,
  orangePity: 40,
};

export interface ForgeSave {
  /** Old: region materials for crafting sets (crafting cut; kept so old saves load). */
  mats?: Record<string, number>;
  /** Drops since the last orange; bosses since the last red. */
  orangePity?: number;
  redPity?: number;
  /** 重铸石 (1.0.121, src/core/reforge.ts): held; elites' chests since the last one (absent: none opened since they came);
   *  words asked lately; new lines not chosen from yet. */
  stones?: number;
  stoneDry?: number;
  stoneAsked?: string[];
  newLines?: import('./reforge').NewLines;
}

const forge = (s: GameState): ForgeSave => (s.forge ??= {});

export function goldFor(s: GameState, hours: number): number {
  return Math.round(hourGold(s) * hours);
}

export interface ForgeResult {
  ok: boolean;
  why?: string;
}

// ---- 碎片换装备 ----------------------------------------------------------------------------------------------

/** 碎片换档 (九, 2026-11-25 暂定 in the doc): the 累计 (gearKills, only grows) unlocks tier n at 40 × n²; the 余额
 *  (shardBal) pays. The first trade after each new tier is free, so 「4 下变 3 下」 happens at once; after that any slot
 *  again, 10 × n shards each. Opens at level 3 (the first tier comes around then). 分解 gives about 3 shards. */
export const SHARD = { salvage: 3, from: 3, costPerTier: 10 };

const freeKey = (region: number) => `shardTrade_${region}`;
/** Highest tier of this region whose free trade was taken. */
export function tradedTier(s: GameState, region: number): number {
  return (s.flags[freeKey(region)] as number) ?? 0;
}
export function shardBalance(s: GameState, region: number): number {
  return s.shardBal?.[String(region)] ?? 0;
}
/** What a trade in this region gives and costs now. */
export function tradeInfo(s: GameState, region: number): { tier: number; cost: number; can: boolean; free: boolean } {
  const tier = regionTier(s, region);
  const free = tier > tradedTier(s, region);
  const cost = free ? 0 : SHARD.costPerTier * tier;
  return { tier, cost, free, can: s.level >= SHARD.from && tier > 0 && shardBalance(s, region) >= cost };
}
/** Free trades waiting in this region (one per tier unlocked and not yet traded). */
export function tradesOpen(s: GameState, region: number): number {
  return s.level >= SHARD.from ? Math.max(0, regionTier(s, region) - tradedTier(s, region)) : 0;
}

/** Item level of a region's tier n: the region's first level + n (九「换装节奏和物品等级」). */
export function tierIlvl(region: number, tier: number): number {
  const start = region <= 3 ? (region - 1) * 10 + 1 : regionLevels(region)[0];
  return start + tier;
}

/** Trade for a piece of the chosen slot at the tier unlocked in this region. */
export function tradeShards(s: GameState, region: number, slot: Slot, rng: Rng, bagSize = CONFIG.loot.bagSize): ForgeResult & { item?: Item; cost?: number } {
  const i = tradeInfo(s, region);
  if (s.level < SHARD.from) return { ok: false, why: `${SHARD.from} 级开放碎片换档。` };
  if (!i.tier) return { ok: false, why: '这一区还没攒够第 1 档的碎片（40 片）。' };
  if (!i.can) return { ok: false, why: `余额不够：这一档每次 ${i.cost} 片，你有 ${shardBalance(s, region)} 片。` };
  if (s.bag.length >= bagSize) return { ok: false, why: '背包满了，先卖掉或分解一些。' };
  const maxQ: Quality = has(s.level, 'purple') ? 'orange' : 'green';
  const q = pityOrange(s, rollQuality(rng, maxQ), maxQ);
  const it: Item = { ...makeItem(rng, tierIlvl(region, i.tier), q, slot), tier: i.tier, region };
  if (i.free) s.flags[freeKey(region)] = tradedTier(s, region) + 1; // one free trade per tier unlocked
  else (s.shardBal ??= {})[String(region)] = shardBalance(s, region) - i.cost;
  s.bag.push(it);
  return { ok: true, item: it, cost: i.cost };
}

/** Break a bag item into shards of the region your gear counts in. */
export function salvage(s: GameState, itemId: string): ForgeResult & { shards?: number } {
  const i = s.bag.findIndex((x) => x.id === itemId);
  if (i < 0) return { ok: false, why: '背包里没有这件。' };
  s.bag.splice(i, 1);
  addGearKill(s, gearRegion(s), 1, SHARD.salvage);
  return { ok: true, shards: SHARD.salvage };
}

// ---- 保底: 橙装 40 件, 红装 60 个首领 --------------------------------------------------------------------------

/** Call for every rolled quality (monsters, chests, trades): the 40th piece in a row without an orange is one. */
export function pityOrange(s: GameState, q: Quality, maxQ: Quality): Quality {
  if (maxQ !== 'orange' && maxQ !== 'red') return q;
  const f = forge(s);
  if (q === 'orange' || q === 'red') {
    f.orangePity = 0;
    return q;
  }
  f.orangePity = (f.orangePity ?? 0) + 1;
  if (f.orangePity >= FORGE.orangePity) {
    f.orangePity = 0;
    return 'orange';
  }
  return q;
}

/** A boss went down: maybe a 套装最高档 piece of this region (1%; 3% for rift bosses on floor 10+ after max level;
 *  the 60th boss without one always). Null before 111. */
export function bossRed(s: GameState, rng: Rng, opts: { riftFloor?: number } = {}): Item | null {
  if (s.level < FORGE.redFrom) return null;
  const f = forge(s);
  const deep = s.level >= 200 && (opts.riftFloor ?? 0) >= FORGE.redRiftFloor;
  const p = deep ? FORGE.redRiftBoss : FORGE.redBoss;
  f.redPity = (f.redPity ?? 0) + 1;
  if (rng() >= p && f.redPity < FORGE.redPity) return null;
  f.redPity = 0;
  return setPiece(s, s.region ?? 1, rng, 'red');
}

// ---- 主题套装 -----------------------------------------------------------------------------------------------

export interface SetDef {
  region: number;
  zh: string;
  two: Affix;
  four: SetFour;
}

export function setDef(region: number): SetDef | null {
  const a = AREAS.find((x) => x.region === region);
  return a ? { region, zh: `${a.zh}套`, ...setBonus(region) } : null;
}

/** What 2 or 4 pieces of this region's set give, in words. */
export function setText(region: number, pieces: number): string {
  const { two, four } = setBonus(region);
  return pieces === 2 ? AFFIX_ZH[two.key](two.value) : SET_FOUR[four];
}

/** The name of the worn set whose 4-piece bonus is this one, '' when none is on. */
export const setOn = (s: Pick<GameState, 'equipped' | 'rift'>, eff: SetFour): string => setDef(setFour(s, eff))?.zh ?? '';

/** What putting this piece on does to your sets: the bonuses it opens and the ones it ends, in words. */
export function setChange(s: Pick<GameState, 'equipped'>, it: Item): { opens: string[]; ends: string[] } {
  const now = setCounts({ equipped: s.equipped }), then = setCounts({ equipped: { ...s.equipped, [it.slot]: it } });
  const gained = (from: Record<number, number>, to: Record<number, number>) =>
    Object.keys(to).map(Number).flatMap((r) => [2, 4].filter((n) => to[r] >= n && (from[r] ?? 0) < n).map((n) => `「${setDef(r)?.zh}」${n} 件：${setText(r, n)}`));
  return { opens: gained(now, then), ends: gained(then, now) };
}

/** The region whose set you find here: the one your gear counts in, or on a 蚀变 map (a segment has no set) the map's own. */
export function setRegion(s: GameState): number {
  const g = gearRegion(s);
  return setDef(g) ? g : s.region ?? 1;
}

/** A set piece of a region (purple, or the top tier 'red'). Null where the region has no set. */
export function setPiece(s: GameState, region: number, rng: Rng, q: Quality = 'purple', slot?: Slot): Item | null {
  const d = setDef(region);
  if (!d) return null;
  const it = makeItem(rng, s.level, q, slot);
  // 刻字孔 (25 级): every purple piece has one, these had none.
  if (s.level >= CONFIG.engrave.from) it.socket = '';
  it.set = region;
  it.name = `${d.zh}${q === 'red' ? '·最高档' : ''}·${it.name}`;
  return it;
}

/** 101+: a boss of a region may drop one of its set pieces. */
export function rollSetDrop(s: GameState, region: number, rng: Rng): Item | null {
  if (s.level < FORGE.setFrom || s.rift || rng() >= FORGE.setBoss) return null;
  return setPiece(s, region, rng);
}
