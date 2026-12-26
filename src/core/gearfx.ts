// 武器的词条在战斗里做什么 (1.0.125; 游戏设计 九「防具减伤，武器出词条」). The tables and the words are in gearlines.ts, what goes
// on out on the map (隔空点名, 词族, 字条) is in gearmap.ts.
//
// Like the boons of a trip (boons.ts) the lines work in the field only (Battle.trip: not in the 裂隙, a dungeon, a lesson or a
// boss talk) and are set off by German you wrote right without a hint. 言灵 and HP come at once, the harvest (经验, 金币, 碎片)
// is paid when the monster is settled. All of it and the boons together pay at most HARVEST_CAP times one fight.

import { CONFIG } from './config';
import { resMax } from './classes';
import type { Battle, LogLine } from './combat';
import { FX, fxPay, STACK, stackPay } from './gearlines';
import { splitOf } from './skillPool';
import { addXp, gear, maxHp, type GameState, type LevelUpResult } from './state';
import type { Fx, FxId, GearLine, Item, LineGet, LineOn, Slot } from './types';

export const HARVEST_CAP = 4;
/** 「10 个字母以上」. */
const LONG = 10;

/** What you wear, without the pieces nobody has identified yet. */
const worn = (s: Pick<GameState, 'equipped' | 'rift'>): Item[] => Object.values(gear(s)).filter((it): it is Item => !!it && !it.unidentified);

/** The level of this 大词条 on you: two weapons with the same one count once, the higher. 0: none. */
export const fxOn = (s: Pick<GameState, 'equipped' | 'rift'>, id: FxId): 0 | 1 | 2 => Math.max(0, ...worn(s).map((it) => (it.fx?.id === id ? it.fx.lv : 0))) as 0 | 1 | 2;
/** The weapon in another slot that gives you this 大词条 already, as strong or stronger: in this slot it would add nothing. */
export const fxTwin = (s: Pick<GameState, 'equipped' | 'rift'>, slot: Slot, f: Fx): Item | undefined => worn(s).find((x) => x.slot !== slot && x.fx?.id === f.id && x.fx.lv >= f.lv);
/** … in this fight. */
export const fxIn = (s: GameState, b: Battle, id: FxId): 0 | 1 | 2 => (b.trip ? fxOn(s, id) : 0);

const linesOn = (s: GameState): GearLine[] => worn(s).flatMap((it) => it.lines ?? []);

/** A 大词条 did its thing in this fight: `share` of what it pays comes with the harvest. Returns that (0: not worn). */
export function fxEarn(s: GameState, b: Battle, id: FxId, share = 1): number {
  const lv = fxIn(s, b, id);
  if (!lv) return 0;
  return ((b.fxWon ??= {})[id] = fxPay(id, lv) * share);
}

// ---- 小词条 ----------------------------------------------------------------------------------------------------------

const sum = (s: GameState, get: LineGet, times: (on: LineOn) => number): number => linesOn(s).reduce((t, l) => t + (l.get === get ? l.v * times(l.on) : 0), 0);

/** 碎片 are whole: a line that pays one every second or third time fills one count for all of them (in sixths). */
function shardsOf(s: GameState, n: number): number {
  const at = Number(s.flags.shardPart ?? 0) + Math.round(n * 6);
  s.flags.shardPart = at % 6;
  return Math.floor(at / 6);
}

/** These were done just now. Each counts once a fight, a question with 铭刻 every time. */
function did(s: GameState, b: Battle, what: LineOn[], log: LogLine[]): void {
  const hit = (b.lineHit ??= {});
  const now = what.filter((on) => on === 'carve' || !hit[on]);
  for (const on of now) hit[on] = (hit[on] ?? 0) + 1;
  const times = (on: LineOn) => (now.includes(on) ? 1 : 0);
  const res = Math.min(sum(s, 'res', times), resMax(s) - b.cfx.res);
  if (res > 0) {
    b.cfx.res += res;
    log.push({ text: `词条：言灵 +${res}。`, tone: 'good' });
  }
  const hp = Math.min(Math.round(maxHp(s) * sum(s, 'heal', times)), maxHp(s) - s.hp);
  if (hp > 0) {
    s.hp += hp;
    log.push({ text: `词条：回 ${hp} 点生命。`, tone: 'good' });
  }
}

export interface GearAnswer {
  /** What was written of the monster's own word: the word, or a form of it. */
  own?: string;
  inscribed?: boolean;
  /** A whole sentence. */
  whole?: boolean;
}

/** A right answer in a fight, written without a hint. */
export function gearOnAnswer(s: GameState, b: Battle, a: GearAnswer, log: LogLine[]): void {
  if (!b.trip) return;
  const w = b.word, what: LineOn[] = [];
  if (a.own) {
    if (/[äöüß]/i.test(a.own)) what.push('umlaut');
    if (a.own.split(/[\s-]+/).some((x) => x.length >= LONG)) what.push('long');
    if (splitOf(w)) what.push('split');
    if (w.pos === 'v') what.push('verb');
    if (b.kind === 'new' && !(b.asks ?? []).some((x) => !x.ok)) what.push('fresh');
  }
  if (a.inscribed) {
    what.push('carve');
    if (fxIn(s, b, 'stack')) s.flags.stackN = Math.min(STACK.max, stackN(s) + 1);
  }
  if (a.whole) what.push('whole');
  if (what.length) did(s, b, what, log);
}

/** 跟读 (or 影读) sounded right. */
export function gearOnShadow(s: GameState, b: Battle, log: LogLine[]): void {
  if (b.trip) did(s, b, ['shadow'], log);
}

/** A 篝火抽查 question answered right: what the lines add to its XP (a factor), some gold, some 碎片. */
export function gearOnCamp(s: GameState): { xp: number; gold: number; shards: number } {
  const times = (on: LineOn) => (on === 'camp' ? 1 : 0);
  return { xp: 1 + sum(s, 'xp', times), gold: Math.round(CONFIG.gold.perKill(s.level) * sum(s, 'gold', times)), shards: shardsOf(s, sum(s, 'shard', times)) };
}

export interface GearWin {
  /** Shares of this fight's XP and gold on top (1 = +100 %), and 碎片. */
  xp: number;
  gold: number;
  shards: number;
  /** What paid, in words: 「追写」, 「词条 金币 +60%、碎片 +1」. */
  names: string[];
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The monster is beaten: what all lines add to its harvest. */
export function gearOnWin(s: GameState, b: Battle): GearWin {
  const out: GearWin = { xp: 0, gold: 0, shards: 0, names: [] };
  if (!b.trip) return out;
  if (b.kind === 'due') did(s, b, ['due'], b.log);
  if (b.elite) fxEarn(s, b, 'taunt');
  if (b.kin) fxEarn(s, b, 'kin');
  if (b.noted) fxEarn(s, b, 'note');
  for (const [id, pay] of Object.entries(b.fxWon ?? {}) as Array<[FxId, number]>) {
    if (!pay) continue;
    out.xp += pay;
    out.gold += pay;
    out.names.push(FX[id].zh);
  }
  const times = (on: LineOn) => b.lineHit?.[on] ?? 0;
  const xp = sum(s, 'xp', times), gold = sum(s, 'gold', times);
  out.xp += xp;
  out.gold += gold;
  out.shards = shardsOf(s, sum(s, 'shard', times));
  const small = [xp && `经验 +${pct(xp)}`, gold && `金币 +${pct(gold)}`, out.shards && `碎片 +${out.shards}`].filter(Boolean);
  if (small.length) out.names.push(`词条 ${small.join('、')}`);
  return out;
}

// ---- 叠写 ------------------------------------------------------------------------------------------------------------

const stackN = (s: Pick<GameState, 'flags'>): number => Number(s.flags.stackN ?? 0);
/** The layers you hold. Without the weapon on they rest: they neither pay nor hurt, and are there again when you wear it. */
export const stackOf = (s: GameState): number => (fxOn(s, 'stack') ? stackN(s) : 0);
/** How much heavier they make the next hit after a wrong answer. */
export const stackMult = (s: GameState): number => 1 + STACK.hurt * stackOf(s);
/** … in this fight. */
export const stackHurt = (s: GameState, b: Battle): number => (b.trip ? stackMult(s) : 1);

/** What the layers would pay now: a share of the harvest of one monster of your level, written right. */
export function stackWorth(s: GameState): { share: number; xp: number; gold: number } {
  const lv = fxOn(s, 'stack');
  const share = lv ? stackPay(stackN(s), lv) : 0;
  return { share, xp: Math.round(CONFIG.xp.dueMonster * CONFIG.xp.typedKillMult * share), gold: Math.round(CONFIG.gold.perKill(s.level) * share) };
}

/** Cash the layers in (null: there are none). */
export function cashStack(s: GameState): { n: number; xp: number; gold: number; levelUp: LevelUpResult } | null {
  const n = stackOf(s);
  if (!n) return null;
  const { xp, gold } = stackWorth(s);
  delete s.flags.stackN;
  s.gold += gold;
  return { n, xp, gold, levelUp: addXp(s, xp) };
}

/** You fell: the layers are gone. Returns how many there were. */
export function dropStack(s: GameState): number {
  const n = stackOf(s);
  if (n) delete s.flags.stackN;
  return n;
}
