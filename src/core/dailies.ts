// 今日三件事 (游戏设计 十一「留存改版」, Lucas 2026-12-09, 1.0.53; was 每日委托, 0.6 第 6 块): three things a game day
// (dayKey, 04:00), one of each kind: ① 推进 (3 words of the main-line scene to 半名, else kill in a field), ② 特别的事
// (one of the side activities this player can do now, never yesterday's kind: rematch a boss, PK an adventurer, a
// 篝火日记, a 麻烦事 / 办事, a 零号站台 run, the 裂隙), ③ 复习 (N 语境复习 answers right when ≥3 are due, phone and
// 守火人 count). Each pays 8% of this level's XP, 5 kills' gold and 2 shards; all three add an iron chest and the
// courier's extra letter (an ember when there is none). No streaks, no make-up, nothing lost for skipping. From Lv5.
// Stored as JSON in flags.daily (save stays v3).

import { CONFIG, xpToNext } from './config';
import { addGearKill, addXp, dayKey, now, type GameState, type LevelUpResult } from './state';
import { contextDue, stageOf } from './srs';
import type { Rng } from './rng';
import type { ZoneId } from './types';
import { fullForm, WORD_BY_ID } from '../data/words';
import { SCENES } from '../data/world';
import { ZONES } from '../game/map';
import { currentTask } from './mainline';
import { ERRAND_BY_ID, TROUBLE_BY_ID, isSolved } from './solve';
import { ADV } from './adventurers';
import { DUNGEON } from '../data/dungeon';
import { riftOpen } from './rift';
import { has } from './unlocks';

export type DailyKind = 'kill' | 'review' | 'half' | 'special';
/** ② 特别的事. */
export type SpecialKind = 'boss' | 'pk' | 'journal' | 'solve' | 'station' | 'rift';
export interface Daily {
  kind: DailyKind;
  sp?: SpecialKind;
  zone?: ZoneId;
  scene?: string;
  words?: string[];
  need: number;
  have: number;
  done: boolean;
}
export interface DailyBoard {
  day: string;
  list: Daily[];
  bonus: boolean;
}

export const SPECIAL_ZH: Record<SpecialKind, string> = {
  boss: '重打一次打过的首领，打赢',
  pk: '和一位冒险者 PK 一场（输赢都算）',
  journal: '打过几只怪后，在篝火写一篇篝火日记',
  solve: '用德语办成一件麻烦事或办事（地图上的「?」）',
  station: '打完一趟零号站台',
  rift: '进一次裂隙',
};

/** The side activities this player can do now (② 特别的事). */
export function specialsOpen(s: GameState): SpecialKind[] {
  const out: SpecialKind[] = [];
  if (s.flags.bossKills) out.push('boss');
  if (s.level >= ADV.from) out.push('pk');
  if (has(s.level, 'diaryWrite') && !(s.journal ?? []).some((e) => e.day === dayKey(now(s)))) out.push('journal');
  const region = s.region ?? 1;
  const solveLeft = [...Object.values(TROUBLE_BY_ID), ...Object.values(ERRAND_BY_ID)].some((x) => x.region <= region && s.level >= x.from && !isSolved(s, x.id));
  if (solveLeft) out.push('solve');
  if (s.level >= DUNGEON.from) out.push('station');
  if (riftOpen(s)) out.push('rift');
  return out;
}

const range = (lv: string) => {
  const m = /(\d+)–(\d+)/.exec(lv);
  return m ? [+m[1], +m[2]] : null;
};

/** 语境复习 questions due right now (what the 复习 task counts against, 2026-11-24). */
export function dueCount(s: GameState): number {
  const t = now(s);
  return Object.values(s.words).filter((p) => contextDue(p, t)).length;
}

function fieldFor(s: GameState): ZoneId {
  const fields = ZONES.filter((z) => z.monsters && range(z.levels) && z.region <= (s.region ?? 1));
  const fit = fields.filter((z) => range(z.levels)![0] <= s.level && s.level <= range(z.levels)![1]);
  const pool = fit.length ? fit : fields.sort((a, b) => range(b.levels)![0] - range(a.levels)![0]).slice(0, 1);
  return pool[pool.length - 1].id;
}

function halfTask(s: GameState, rng: Rng): Daily | null {
  const region = s.region ?? 1;
  const cands = SCENES.filter((sc) => sc.region === region && sc.words)
    .map((sc) => ({ sc, ws: sc.words!.filter((id) => WORD_BY_ID[id] && WORD_BY_ID[id].lvl <= s.level + 1 && stageOf(s, WORD_BY_ID[id]) < 2) }))
    .filter((x) => x.ws.length >= 3);
  if (!cands.length) return null;
  // 学习主线 (1.0.31): the scenes of the current main-line task come first.
  const mt = currentTask(s);
  const main = mt?.scenes ? cands.filter((c) => mt.scenes!.includes(c.sc.id)) : [];
  const pool = main.length ? main : cands;
  const x = pool[Math.floor(rng() * pool.length)];
  const words = [...x.ws].sort(() => rng() - 0.5).slice(0, 3);
  return { kind: 'half', scene: x.sc.id, words, need: 3, have: 0, done: false };
}

function killTask(s: GameState, rng: Rng, not: Daily[]): Daily {
  const z = ZONES.filter((x) => x.monsters && x.region === (s.region ?? 1) && !not.some((d) => d.zone === x.id));
  const zone = z.length ? z[Math.floor(rng() * z.length)].id : fieldFor(s);
  return { kind: 'kill', zone, need: 8 + Math.floor(rng() * 5), have: 0, done: false };
}

function makeBoard(s: GameState, rng: Rng, day: string, prev: SpecialKind | undefined): DailyBoard {
  const list: Daily[] = [];
  // ① 推进
  list.push(halfTask(s, rng) ?? { kind: 'kill', zone: fieldFor(s), need: 8 + Math.floor(rng() * 5), have: 0, done: false });
  // ② 特别的事: never yesterday's kind when there is another.
  const open = specialsOpen(s);
  const pool = open.filter((k) => k !== prev);
  const pick = (pool.length ? pool : open)[Math.floor(rng() * (pool.length || open.length))];
  list.push(pick ? { kind: 'special', sp: pick, need: 1, have: 0, done: false } : killTask(s, rng, list));
  // ③ 复习
  const due = dueCount(s);
  list.push(due >= 3 ? { kind: 'review', need: Math.min(5, due), have: 0, done: false } : killTask(s, rng, list));
  return { day, list, bonus: false };
}

/** Today's board (a new one when the game day changed). */
export function dailyBoard(s: GameState, rng: Rng): DailyBoard {
  const day = dayKey(now(s));
  let b: DailyBoard | null = null;
  try {
    b = s.flags.daily ? (JSON.parse(String(s.flags.daily)) as DailyBoard) : null;
  } catch {
    b = null;
  }
  if (!b || b.day !== day) {
    const prev = b?.list.find((d) => d.kind === 'special')?.sp;
    b = makeBoard(s, rng, day, prev);
    s.flags.daily = JSON.stringify(b);
  }
  return b;
}

export function dailyText(d: Daily): string {
  const z = d.zone ? ZONES.find((x) => x.id === d.zone) : null;
  const sc = d.scene ? SCENES.find((x) => x.id === d.scene) : null;
  if (d.kind === 'kill') return `在${z?.zh ?? '野外'}打倒 ${d.need} 只怪`;
  if (d.kind === 'review') return `答对 ${d.need} 道语境复习题（守火人或手机上答也算）`;
  if (d.kind === 'special') return SPECIAL_ZH[d.sp ?? 'pk'];
  // German names, not the full Chinese glosses glued together (试玩 82: 「…。、…。」 didn't read).
  const ws = (d.words ?? []).map((id) => (WORD_BY_ID[id] ? fullForm(WORD_BY_ID[id]) : id));
  return `把「${sc?.zh ?? '某个场景'}」里的 ${ws.join('、')} 推进到半名`;
}

export interface DailyPay {
  task: Daily;
  xp: number;
  gold: number;
  levelUp: LevelUpResult;
}

function pay(s: GameState, d: Daily): DailyPay {
  const xp = Math.round(xpToNext(s.level) * 0.08);
  const gold = 5 * CONFIG.gold.perKill(s.level);
  const levelUp = addXp(s, xp);
  s.gold += gold;
  addGearKill(s, s.region ?? 1, 1, 2);
  return { task: d, xp, gold, levelUp };
}

function settle(s: GameState, b: DailyBoard, paid: DailyPay[]): { paid: DailyPay[]; chest: boolean } {
  let chest = false;
  if (!b.bonus && b.list.every((d) => d.done)) {
    b.bonus = true;
    chest = true;
  }
  s.flags.daily = JSON.stringify(b);
  return { paid, chest };
}

function finish(s: GameState, d: Daily, paid: DailyPay[]): void {
  if (d.have >= d.need) {
    d.have = d.need;
    d.done = true;
    paid.push(pay(s, d));
  }
}

/**
 * After a kill or a right 语境复习 answer: count it toward today's things. Returns the ones finished by it (already
 * paid) and whether the all-three iron chest is due. Only from Lv5 (unlock 'dailies').
 */
export function dailyKill(s: GameState, rng: Rng, zone: ZoneId | undefined, reviewOk: boolean): { paid: DailyPay[]; chest: boolean } {
  const b = dailyBoard(s, rng);
  const paid: DailyPay[] = [];
  for (const d of b.list) {
    if (d.done) continue;
    if (d.kind === 'kill' && zone && d.zone === zone) d.have++;
    else if (d.kind === 'review' && reviewOk) d.have++;
    else if (d.kind === 'half') d.have = (d.words ?? []).filter((id) => WORD_BY_ID[id] && stageOf(s, WORD_BY_ID[id]) >= 2).length;
    else continue;
    finish(s, d, paid);
  }
  return settle(s, b, paid);
}

/** A side activity was done (② 特别的事). */
export function dailySpecial(s: GameState, rng: Rng, sp: SpecialKind): { paid: DailyPay[]; chest: boolean } {
  const b = dailyBoard(s, rng);
  const paid: DailyPay[] = [];
  for (const d of b.list) {
    if (d.done || d.kind !== 'special' || d.sp !== sp) continue;
    d.have++;
    finish(s, d, paid);
  }
  return settle(s, b, paid);
}

/** The scene a thing points at (① 推进), for the 「今天」 card's 「去」 button. */
export function dailyScene(d: Daily): string | undefined {
  return d.kind === 'half' ? d.scene : undefined;
}
