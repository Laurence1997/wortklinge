// What 重铸石 add to a player's strength (1.0.121, 游戏设计 九「重铸石」). Real rules: the elites' chests, what is in them and
// how often a stone lies on top, the shard trades, the new lines with their caps, attack() and maxHp(). Assumed: an elite
// every 16 monsters, 3 of 10 beaten without a slip (scripts/simLoot.ts; a player who hardly errs: CLEAN=0.8), 6 hours of 162
// monsters a region, 8 of 10 locks and 7 of 10 sentences fully right, and a player who wears whatever is better for them
// and uses every stone at once, on the line that gains most.
// Run: N=60 npx vite-node scripts/simReforge.ts   (20 seconds)
import { openChest, rollEliteChest } from '../src/core/chest';
import { CONFIG } from '../src/core/config';
import { tradeInfo, tradeShards } from '../src/core/forge';
import { canReforge, REFORGE, rollLines, stones, strike, takeLine, waiting } from '../src/core/reforge';
import { makeRng, type Rng } from '../src/core/rng';
import { addGearKill, affixTotal, attack, gearRegion, maxHp, newGame, stampTiers, type GameState } from '../src/core/state';
import type { Affix, Item } from '../src/core/types';

const SLOTS = ['pen', 'coat', 'amulet'] as const;
const FROM = 21, TO = +(process.env.TO ?? 80), PER_LEVEL = (6 * 162) / 10, N = +(process.env.N ?? 60), CLEAN = +(process.env.CLEAN ?? 0.3);

/** Damage of an average blow: six of ten monsters are nouns (der 38%, die 42%, das 20% of them), a third is lost to armour. */
function damage(s: GameState): number {
  const stance = 0.38 * affixTotal(s, 'vsMasc') + 0.42 * affixTotal(s, 'vsFem') + 0.2 * affixTotal(s, 'vsNeut');
  return attack(s) * (1 + 0.6 * stance) * (1 - 0.33 * Math.max(0, 1 - affixTotal(s, 'pen')));
}
const xp = (s: GameState) => 1 + Math.min(0.3, affixTotal(s, 'xp'));
type Wants = { d: number; h: number; x: number; r: number };
const PLAYERS: Record<string, Wants> = { '只要伤害': { d: 1, h: 0, x: 0, r: 0 }, '什么都要': { d: 1, h: 0.6, x: 1, r: 0.5 } };
/** How good this gear is for a player who wants `w`. */
const worth = (s: GameState, w: Wants): number =>
  w.d * Math.log(damage(s)) + w.h * Math.log(maxHp(s)) + w.x * Math.log(xp(s)) + w.r * (0.3 * Math.min(0.8, affixTotal(s, 'wrongDmgReduce')) + 0.1 * Math.min(1, affixTotal(s, 'dropRate'))) + 1e-3 * maxHp(s) / 1e4;

/** What the lines of the gear are worth: with them, over without them. */
function lines(s: GameState): { d: number; h: number; x: number } {
  const bare: GameState = { ...s, equipped: Object.fromEntries(Object.entries(s.equipped).map(([k, it]) => [k, { ...it!, affixes: [] }])) as GameState['equipped'] };
  return { d: damage(s) / damage(bare), h: maxHp(s) / maxHp(bare), x: xp(s) };
}

function wearBest(s: GameState, w: Wants, used: { swaps: number }): void {
  stampTiers(s);
  for (const it of s.bag.splice(0)) {
    delete it.unidentified; // Mira does that for a few coins
    const old = s.equipped[it.slot], before = worth(s, w);
    s.equipped[it.slot] = it;
    if (old && worth(s, w) <= before) s.equipped[it.slot] = old;
    else used.swaps += 1;
  }
}

/** The line whose new lines would gain most, by trying a few. */
function bestLine(s: GameState, w: Wants, rng: Rng): { it: Item; line: number } | null {
  const before = worth(s, w);
  let best: { it: Item; line: number } | null = null, top = 0.002;
  for (const it of Object.values(s.equipped)) {
    if (!it || !canReforge(it)) continue;
    it.affixes.forEach((old, line) => {
      let gain = 0;
      for (let i = 0; i < 6; i++) gain += Math.max(0, ...rollLines(s, it, line, 2, rng).map((a) => tryLine(s, w, it, line, a) - before)) / 6;
      it.affixes[line] = old;
      if (gain > top) (top = gain), (best = { it, line });
    });
  }
  return best;
}
function tryLine(s: GameState, w: Wants, it: Item, line: number, a: Affix): number {
  const old = it.affixes[line];
  it.affixes[line] = a;
  const v = worth(s, w);
  it.affixes[line] = old;
  return v;
}

function useStones(s: GameState, w: Wants, rng: Rng, used: { stones: number }): void {
  while (stones(s)) {
    const at = bestLine(s, w, rng);
    if (!at || !strike(s, at.it.id, at.line, rng() < 0.7 ? 'right' : 'near', rng)) return;
    used.stones += 1;
    const { options, it, line } = waiting(s)!, now = worth(s, w);
    const vs = options.map((a) => tryLine(s, w, it, line, a)), n = vs.indexOf(Math.max(...vs));
    takeLine(s, n >= 0 && vs[n] > now ? n : null);
  }
}

function run(seed: number, w: Wants, on: boolean) {
  const rng = makeRng(seed), s = newGame('S', 'student', 0);
  const used = { stones: 0, swaps: 0 };
  let elites = 0;
  for (let lv = FROM; lv <= TO; lv++) {
    s.level = lv;
    s.region = Math.min(20, Math.ceil(lv / 10)) as GameState['region'];
    for (let k = 0; k < PER_LEVEL; k++) {
      addGearKill(s, gearRegion(s));
      if (rng() < 1 / 16) {
        elites += 1;
        openChest(s, { ...rollEliteChest(s, lv, rng, { clean: rng() < CLEAN }).chest, elite: 'field' }, rng, rng() < 0.8);
        if (!on) delete s.forge?.stones;
      }
      if (k % 25) continue;
      for (let i = 0; i < 3 && tradeInfo(s, gearRegion(s)).free; i++) tradeShards(s, gearRegion(s), [...SLOTS].sort((a, b) => (s.equipped[a]?.tier ?? 0) - (s.equipped[b]?.tier ?? 0))[0], rng);
      wearBest(s, w, used);
      useStones(s, w, rng, used);
    }
  }
  return { ...lines(s), all: damage(s), ...used, elites };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const top5 = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * 0.95)];
console.log(`${FROM}–${TO} 级，每组 ${N} 人；掉率 ${JSON.stringify(REFORGE.chance)}；伤害词缀上限 ${CONFIG.gear.dmgAffixCap}`);
for (const [name, w] of Object.entries(PLAYERS)) {
  const two = [false, true].map((on) => Array.from({ length: N }, (_, i) => run(1000 + i, w, on)));
  two.forEach((rs, i) => console.log(`${name}\t${i ? '有石头' : '没石头'}\t伤害 ×${mean(rs.map((r) => r.d)).toFixed(2)}（运气最好的 5% ×${top5(rs.map((r) => r.d)).toFixed(2)}）\t生命 ×${mean(rs.map((r) => r.h)).toFixed(2)}\t经验 ×${mean(rs.map((r) => r.x)).toFixed(2)}\t每 100 只精英用 ${((100 * mean(rs.map((r) => r.stones))) / mean(rs.map((r) => r.elites))).toFixed(0)} 颗\t换装 ${mean(rs.map((r) => r.swaps)).toFixed(0)} 次`));
  console.log(`${name}\t总伤害（含档位和主属性）有 / 没有 = ×${(mean(two[1].map((r) => r.all)) / mean(two[0].map((r) => r.all))).toFixed(3)}`);
}
