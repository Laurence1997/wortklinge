// 主题套装的加成 (101 级, 游戏设计 九「主题套装的加成」): what 2 and 4 worn pieces of one region's set give. They were written
// on 2026-11-25 and nothing read them until 1.0.123 (Lucas 2026-12-25「按推荐」). In a file of its own because state.ts
// reads it, and forge.ts, which names the sets and makes their pieces, reads state.ts.

import type { GameState } from './state';
import type { Affix, AffixKey } from './types';

export type SetFour = 'killHeal' | 'firstMissFree' | 'startRes' | 'comboHalf' | 'goldUp' | 'typedCrit';

/** The numbers in the 4-piece bonuses. */
export const SET = { heal: 0.08, res: 1, gold: 0.15, crit: 0.1 };
const pct = (v: number) => `${Math.round(v * 100)}%`;

export const SET_FOUR: Record<SetFour, string> = {
  killHeal: `每打倒一只怪回 ${pct(SET.heal)} 生命`,
  firstMissFree: '每场第一次答错不扣血',
  startRes: `每场开打时言灵 +${SET.res}`,
  comboHalf: '答错时连击减半，不清零',
  goldUp: `打怪的金币 +${pct(SET.gold)}`,
  typedCrit: `打字答对暴击率 +${pct(SET.crit)}`,
};
const FOUR_CYCLE: SetFour[] = ['comboHalf', 'killHeal', 'typedCrit', 'firstMissFree', 'startRes', 'goldUp'];
const TWO_CYCLE: Array<[AffixKey, number]> = [['dmg', 0.08], ['hp', 0.1], ['pen', 0.04], ['wrongDmgReduce', 0.08]];

/** What the set of a region gives: for 2 pieces an affix, for 4 something that answers to how you answer. */
export function setBonus(region: number): { two: Affix; four: SetFour } {
  const [key, value] = TWO_CYCLE[(region - 1) % TWO_CYCLE.length];
  return { two: { key, value }, four: FOUR_CYCLE[(region - 1) % FOUR_CYCLE.length] };
}

type Wearer = Pick<GameState, 'equipped' | 'rift'>;

/** Pieces of each set you wear, by its region. In the rift your gear does not count, so neither do they. */
export function setCounts(s: Wearer): Record<number, number> {
  const out: Record<number, number> = {};
  if (s.rift) return out;
  for (const it of Object.values(s.equipped)) if (it?.set) out[it.set] = (out[it.set] ?? 0) + 1;
  return out;
}

/** The 2-piece bonuses of this kind, on top of the affixes on your gear (state.ts). */
export function setAffix(s: Wearer, key: string): number {
  let t = 0;
  for (const [r, n] of Object.entries(setCounts(s))) {
    const { two } = setBonus(Number(r));
    if (n >= 2 && two.key === key) t += two.value;
  }
  return t;
}

/** The region of the worn set whose 4-piece bonus is this one, 0 when none is on. */
export function setFour(s: Wearer, eff: SetFour): number {
  return Number(Object.entries(setCounts(s)).find(([r, n]) => n >= 4 && setBonus(Number(r)).four === eff)?.[0] ?? 0);
}
