// How long it takes until your weapons do what you want, with and without 重铸石 (1.0.121; the 词条 since 1.0.125, 游戏设计 九
// 「重铸石」「防具减伤，武器出词条」). Real rules: the elites' chests, what is in them and how often a stone lies on top, the
// lines and what a stone offers for one. Assumed: an elite every 16 monsters, 3 of 10 beaten without a slip
// (scripts/simLoot.ts; a player who hardly errs: CLEAN=0.8), 162 monsters an hour, 8 of 10 locks and 7 of 10 sentences fully
// right, and a player who wants WANT different 大词条 (no two the same), puts on whatever has one of them, and uses every
// stone at once: on a weapon without one first, then on small lines that pay no XP.
// Run: N=200 npx vite-node scripts/simReforge.ts   (5 seconds)
import { openChest, rollEliteChest } from '../src/core/chest';
import { FX_IDS, isWeapon } from '../src/core/gearlines';
import { canReforge, REFORGE, stones, strike, takeLine, waiting } from '../src/core/reforge';
import { makeRng } from '../src/core/rng';
import { newGame, type GameState } from '../src/core/state';
import type { FxId, GearLine, Item } from '../src/core/types';

const PER_HOUR = 162, N = +(process.env.N ?? 200), CLEAN = +(process.env.CLEAN ?? 0.3), FROM = +(process.env.FROM ?? 21), HOURS = +(process.env.HOURS ?? 40);
const WANT = Math.min(FX_IDS.length, +(process.env.WANT ?? 4));
const RANK = { white: 0, green: 1, purple: 2, orange: 3, red: 4 } as const;

const weapons = (s: GameState): Item[] => Object.values(s.equipped).filter((it): it is Item => !!it && isWeapon(it.slot));
/** Does this weapon have a line you want that no other one you wear has? */
const good = (s: GameState, it: Item, want: FxId[]): boolean => !!it.fx && want.includes(it.fx.id) && !weapons(s).some((x) => x.slot !== it.slot && x.fx?.id === it.fx!.id);

function wear(s: GameState, want: FxId[]): number {
  let got = 0;
  for (const it of s.bag.splice(0)) {
    delete it.unidentified; // Mira does that for a few coins
    if (!isWeapon(it.slot)) continue;
    if (it.fx) got++;
    const old = s.equipped[it.slot], worth = (x: Item) => (good(s, x, want) ? 10 : 0) + RANK[x.quality];
    if (!old || worth(it) > worth(old)) s.equipped[it.slot] = it;
  }
  return got;
}

function useStones(s: GameState, want: FxId[], rng: () => number): number {
  let used = 0;
  while (stones(s)) {
    const dull = (l: GearLine) => l.get !== 'xp';
    const bad = weapons(s).find((it) => it.fx && !good(s, it, want)), idle = weapons(s).find((it) => canReforge(it) && it.lines?.some(dull));
    const at = bad ? ({ kind: 'fx', i: 0 } as const) : ({ kind: 'line', i: idle?.lines?.findIndex(dull) ?? 0 } as const), it = bad ?? idle;
    if (!it || !strike(s, it.id, at, rng() < 0.7 ? 'right' : 'near', rng)) break;
    used++;
    const n = waiting(s)!.options.findIndex((x) => ('id' in x ? want.includes(x.id) && !weapons(s).some((y) => y.fx?.id === x.id) : 'get' in x && x.get === 'xp'));
    takeLine(s, n >= 0 ? n : null);
  }
  return used;
}

/** Hours until 1, 2, 3 … of the weapons have a line you want. */
function run(seed: number, on: boolean): { at: number[]; found: number; used: number } {
  const rng = makeRng(seed), s = newGame('S', 'student', 0), at: number[] = [];
  const want = FX_IDS.slice().sort(() => rng() - 0.5).slice(0, WANT);
  let found = 0, used = 0;
  for (let k = 0; k < PER_HOUR * HOURS; k++) {
    s.level = FROM + Math.floor((k / PER_HOUR / 6) * 10); // six hours a region
    s.region = Math.min(16, Math.ceil(s.level / 10)) as GameState['region'];
    if (rng() >= 1 / 16) continue;
    openChest(s, { ...rollEliteChest(s, s.level, rng, { clean: rng() < CLEAN }).chest, elite: 'field' }, rng, rng() < 0.8);
    if (!on) delete s.forge?.stones;
    found += wear(s, want);
    used += useStones(s, want, rng);
    const n = weapons(s).filter((it) => good(s, it, want)).length;
    while (at.length < n) at.push(k / PER_HOUR);
  }
  return { at, found, used };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
console.log(`从 ${FROM} 级打 ${HOURS} 小时，每组 ${N} 人，想要 ${WANT} 种大词条；石头掉率 ${JSON.stringify(REFORGE.chance)}`);
for (const on of [false, true]) {
  const rs = Array.from({ length: N }, (_, i) => run(1000 + i, on));
  const times = [0, 1, 2, 3].map((n) => {
    const hit = rs.filter((r) => r.at[n] !== undefined);
    return `${n + 1} 条 ${mean(hit.map((r) => r.at[n])).toFixed(1)} 小时${hit.length < N ? `（${Math.round((100 * hit.length) / N)}% 的人等到了）` : ''}`;
  });
  console.log(`${on ? '有石头' : '没石头'}\t${times.join(' · ')}\t每小时：带大词条的武器 ${(mean(rs.map((r) => r.found)) / HOURS).toFixed(2)} 件，用掉石头 ${(mean(rs.map((r) => r.used)) / HOURS).toFixed(1)} 颗`);
}
