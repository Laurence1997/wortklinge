// 「差一点」: near goals on the 「今天」 card and in the bonfire 「明天」 line (游戏设计 十一「留存改版」, Lucas 2026-12-09,
// 1.0.63). Display only: it puts progress the save already has in front of the player; no new rewards, no numbers changed.

import { CONFIG, xpToNext } from './config';
import { gearRegion, regionTier, type GameState } from './state';
import { levelCapFor } from './stages';
import { UNLOCK, UNLOCK_TEXT, unlockHead } from './unlocks';
import { GEM, gemTitle } from './gems';
import { FORGE, setDef, setRegion, setText } from './forge';
import { requiredLevel } from './loot';
import { setCounts } from './sets';
import { SCENES } from '../data/world';
import { BOSS } from '../data/boss';
import { BOSS2 } from '../data/boss2';
import { BOSS3 } from '../data/boss3';
import { LATER_BOSS } from '../data/bossesLater';

export type GoalKind = 'boss' | 'tier' | 'level' | 'unlock' | 'gem' | 'set';

export interface Goal {
  kind: GoalKind;
  /** Full line for the 「今天」 card. */
  text: string;
  /** Short form for the 「明天」 line. */
  short: string;
  /** Share still missing, 0..1 (boss: 0, always first). */
  left: number;
  /** Scene to walk to, when there is one. */
  scene?: string;
  /** Card title on the 「今天」 card. */
  title: string;
}

export const GOALS = { near: 0.3, setLeft: 0.25, gemNear: 5, unlockWithin: 3, show: 2 };

const bossFlag = (r: number) => (r === 1 ? 'bossKills' : `boss${r}Kills`);
const bossLevel = (r: number): number | undefined => (r <= 3 ? (UNLOCK as Record<string, number>)[r === 1 ? 'boss' : `boss${r}`] : LATER_BOSS[r]?.level);
function bossName(r: number): string {
  if (r === 1) return BOSS.name;
  if (r === 2) return BOSS2.name;
  if (r === 3) return BOSS3.name;
  return LATER_BOSS[r]?.name ?? '首领';
}

/** Next level (above `from`) that opens something, and its first feature name. */
function nextUnlock(from: number): { level: number; name: string } | null {
  const lv = Object.keys(UNLOCK_TEXT).map(Number).filter((l) => l > from).sort((a, b) => a - b)[0];
  return lv ? { level: lv, name: unlockHead(UNLOCK_TEXT[lv][0]) } : null;
}

/** Every candidate, unsorted. */
export function goalCandidates(s: GameState): Goal[] {
  const out: Goal[] = [];
  const r = s.region ?? 1;

  // 首领首杀: this region's boss is open by level and not beaten yet.
  const bl = bossLevel(r);
  const door = SCENES.find((sc) => sc.region === r && sc.type === 'door');
  if (bl !== undefined && door && s.level >= bl && !s.flags[bossFlag(r)] && !s.rift) {
    const name = bossName(r);
    out.push({ kind: 'boss', left: 0, scene: door.id, title: `首领「${name}」`, text: `第 ${r} 区的首领，还没打赢过。第一次打赢必给金箱，它在「${door.zh}」等你。`, short: `首领「${name}」首杀金箱` });
  }

  // 装备升档: shards gathered in the region whose gear you wear here.
  const gr = gearRegion(s);
  const t = regionTier(s, gr);
  if (s.level >= UNLOCK.gear && t < CONFIG.gear.tiers && !s.rift) {
    const have = s.gearKills?.[String(gr)] ?? 0;
    const lo = CONFIG.gear.shardsPerTierSq * t * t;
    const hi = CONFIG.gear.shardsPerTierSq * (t + 1) * (t + 1);
    const need = Math.max(1, hi - have);
    out.push({ kind: 'tier', title: `装备第 ${t + 1} 档`, left: Math.min(1, need / (hi - lo)), text: `再攒 ${need} 片碎片，就能回篝火换一件第 ${t + 1} 档的装备，第一件免费。`, short: `再攒 ${need} 片碎片升第 ${t + 1} 档` });
  }

  // 升级 / 下一个新功能.
  if (s.level < levelCapFor(s.flags) && s.level < CONFIG.levelCap) {
    const need = Math.max(1, xpToNext(s.level) - s.xp);
    const frac = need / xpToNext(s.level);
    const opens = UNLOCK_TEXT[s.level + 1];
    const feat = opens ? `，到时开「${unlockHead(opens[0])}」` : '';
    out.push({ kind: 'level', title: `${s.level + 1} 级`, left: Math.min(1, frac), text: `离 ${s.level + 1} 级还差 ${need} 经验${feat}。`, short: `离 ${s.level + 1} 级差 ${need} 经验` });
    const nu = nextUnlock(s.level + 1);
    if (nu && nu.level - s.level <= GOALS.unlockWithin) {
      const k = nu.level - s.level;
      out.push({ kind: 'unlock', title: `${nu.level} 级新功能`, left: Math.min(1, (k - 1 + frac) / GOALS.unlockWithin), text: `再升 ${k} 级（到 ${nu.level} 级）开「${nu.name}」。`, short: `${nu.level} 级开「${nu.name}」` });
    }
  }

  // 言石刻满.
  if (s.level >= GEM.from) {
    let best: { left: number; title: string } | null = null;
    for (const it of Object.values(s.equipped)) {
      const g = it?.gem;
      if (!g || g.recarve) continue;
      const left = GEM.fillN - (g.fill ?? 0);
      if (!best || left < best.left) best = { left, title: gemTitle(g.sys) };
    }
    if (best && best.left <= GOALS.gemNear) {
      out.push({ kind: 'gem', title: `言石「${best.title}」`, left: best.left / GEM.fillN, text: `言石「${best.title}」再答对 ${best.left} 道这个语法的题就刻满（效果升一档，还给碎片）。`, short: `言石再 ${best.left} 题刻满` });
    }
  }

  // 套装: one piece short of the 2- or 4-piece bonus, while that piece is to be had (in the bag, or in the chests here).
  if (s.level >= FORGE.setFrom) {
    for (const [reg, n] of Object.entries(setCounts(s))) {
      const set = Number(reg), d = setDef(set);
      if (!d || (n !== 1 && n !== 3)) continue;
      const held = s.bag.find((it) => it.set === set && s.equipped[it.slot]?.set !== set && requiredLevel(it) <= s.level);
      if (!held && setRegion(s) !== set) continue;
      const bonus = `${n + 1} 件奖励：${setText(set, n + 1)}`;
      out.push({ kind: 'set', title: d.zh, left: GOALS.setLeft, text: held ? `穿上背包里的「${held.name}」，就开 ${bonus}。` : `「${d.zh}」再穿 1 件，就开 ${bonus}。这里的精英宝箱会出。`, short: `${d.zh}再 1 件开 ${bonus}` });
    }
  }
  return out;
}

/** The goals to show: the boss first, then the nearest; only near ones (≤ 30% left), at least the single nearest. */
export function nearGoals(s: GameState, max = GOALS.show): Goal[] {
  const all = goalCandidates(s).sort((a, b) => a.left - b.left);
  const near = all.filter((g) => g.left <= GOALS.near);
  return (near.length ? near : all.slice(0, 1)).slice(0, max);
}
