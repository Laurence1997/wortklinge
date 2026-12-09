// 数值体检 (2026-12-09): player power vs an at-level monster across 1–200 with realistic gear (item level ≈ your
// level, green/purple, region tier rising from half the previous region's to the region's end tier).
import { makeRng } from '../src/core/rng';
import { CONFIG, monsterHpAt, playerBaseHp } from '../src/core/config';
import { attack, critChance, maxHp, newGame, gearPen } from '../src/core/state';
import { makeItem } from '../src/core/loot';
import type { Quality } from '../src/core/types';

const END_TIER = [0, 6, 5, 6, 5, 5, 5, 5, 7, 5, 7, 7, 6, 6, 6, 6, 6, 1, 1, 1, 1]; // by region (C1 17–20: before 1.0.58 ≈ 0–1)
const regionOf = (L: number) => Math.min(20, Math.floor((L - 1) / 10) + 1);
function tierAt(L: number, c1Fix: boolean) {
  const r = regionOf(L);
  const end = r >= 17 && c1Fix ? 6 : END_TIER[r];
  const prevHalf = Math.floor((END_TIER[r - 1] ?? 0) / 2);
  const f = ((L - 1) % 10) / 9;
  return { own: Math.round(end * f), prevHalf };
}
const Q: Quality = (process.env.Q as Quality) ?? 'green';
console.log(`quality ${Q}`);
console.log('L\tregion\ttier(own/prev½)\tpenMain\tatk/monHP\tchoiceHits\ttypedHits\thardHits\tcrit\tHP×\tmonHit%HP\thitsToDie');
for (const L of [1, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 120, 140, 160, 170, 190, 200]) {
  const rng = makeRng(L);
  const s = newGame('S', 'student');
  s.level = L; s.region = regionOf(L);
  const t = tierAt(L, !!process.env.C1FIX);
  const tier = Math.max(t.own, t.prevHalf);
  const fromPrev = t.prevHalf > t.own;
  const reg = fromPrev ? s.region - 1 : s.region;
  const ilvl = Math.max(1, L - 3);
  for (const slot of ['pen', 'coat', 'amulet'] as const) {
    const it = makeItem(rng, ilvl, Q, slot);
    it.affixes = [];
    (it as any).tier = fromPrev ? t.prevHalf * 2 : tier; (it as any).region = reg;
    s.equipped[slot] = it;
  }
  const mh = monsterHpAt(L);
  const atk = attack(s);
  const A = Math.max(0, 1 * (1 - gearPen(s)));
  const per = (a: number) => (atk / (1 + a)) / mh;
  const hits = (a: number) => Math.ceil(1 / per(a) - 1e-9);
  const hp = maxHp(s);
  const monDmg = Math.round(CONFIG.monster.dmgPct(L) * playerBaseHp(L));
  console.log([L, s.region, `${t.own}/${t.prevHalf}`, s.equipped.pen!.main, (atk / mh).toFixed(2), hits(A), hits(A * 0.5), hits(0), critChance(s).toFixed(2), (hp / playerBaseHp(L)).toFixed(2), ((100 * monDmg) / hp).toFixed(1), Math.ceil(hp / monDmg)].join('\t'));
}
process.exit(0);
