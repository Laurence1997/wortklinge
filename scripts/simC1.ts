// C1 怪难度检查 (2026-12-09): per monster kind and level, real fight code (startBattle / makeQuestion / resolveTurn / applyWin).
import { makeRng } from '../src/core/rng';
import { CONFIG, DAY, monsterHpAt, xpToNext } from '../src/core/config';
import { newGame, maxHp, type GameState } from '../src/core/state';
import { count as itemCount, grantStarter } from '../src/core/items';
import { canHint, hintOf, ITEM_TURN, makeQuestion, moveReady, needsPhase, phaseOf, qTier, resolveTurn, startBattle, type Question } from '../src/core/combat';
import { applyWin } from '../src/core/outcomes';
import { makeItem } from '../src/core/loot';
import { WORDS } from '../src/data/words';
import type { Article, Move, Word, Item } from '../src/core/types';

type T = 'grind' | 'balance' | 'learn';
const TYPES: Record<T, { acc: [number, number, number]; tm: [number, number, number]; inscribe: boolean; whisper: boolean; pa: number }> = {
  grind: { acc: [0.9, 0.65, 0.4], tm: [1, 1.3, 1.3], inscribe: false, whisper: true, pa: 0.6 },
  balance: { acc: [0.95, 0.8, 0.65], tm: [1, 1, 1], inscribe: true, whisper: false, pa: 0.85 },
  learn: { acc: [0.98, 0.93, 0.88], tm: [1, 0.85, 0.85], inscribe: true, whisper: false, pa: 0.97 },
};
const QT = [3, 6, 10];
const WALK = 8;
const DEATH = 60;
const GEAR = +(process.env.GEAR ?? 4);
const T0 = new Date('2026-12-01T08:00:00').getTime();
const N = +(process.env.N ?? 300);
// known-word accuracy bonus: a word you already 归名 is easier than a new one (env KNOWN, default +0.05 on typed/hard)
const KB = +(process.env.KNOWN ?? 0.05);

function regionAt(L: number): number {
  if (L >= 161) return 17;
  const c: Record<number, number> = {};
  for (const w of WORDS) if (w.lvl === L) c[w.region ?? 1] = (c[w.region ?? 1] ?? 0) + 1;
  return +(Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 1);
}

function setup(L: number, region: number): GameState {
  const s = newGame('S', 'student', T0);
  s.flags.brotDone = true;
  for (const k of ['A1', 'A2', 'B1', 'B2']) s.flags[`stage_${k}`] = true;
  grantStarter(s);
  s.level = L; s.region = region; s.hp = maxHp(s);
  // QUAL=green|purple: a real dropped piece (item level L−3, no affixes) instead of the fixed main 10 (数值体检 12-09).
  const Q = process.env.QUAL as Item['quality'] | undefined;
  const mk = (slot: 'pen' | 'coat' | 'amulet'): Item => Q
    ? ({ ...makeItem(makeRng(L), Math.max(1, L - 3), Q, slot), affixes: [], tier: GEAR, region } as Item)
    : ({ id: `g-${slot}`, slot, name: slot, quality: 'green', main: 10, tier: GEAR, region } as unknown as Item);
  s.equipped.pen = mk('pen'); s.equipped.coat = mk('coat'); s.equipped.amulet = mk('amulet');
  s.hp = maxHp(s);
  return s;
}

type Cat = 'new' | 'learning' | 'due-respawn' | 'review' | 'c1-known' | 'c1-review';
function prep(s: GameState, w: Word, cat: Cat, t: number) {
  delete s.words[w.id];
  const base = { firstSeen: t - 30 * DAY, lastSeen: t - DAY, relapse: 0, correct: 4, wrong: 0, read: 2, write: 2 } as const;
  if (cat === 'learning') s.words[w.id] = { ...base, stage: 1, due: t + 3600e3, write: 0 } as never;
  if (cat === 'due-respawn') s.words[w.id] = { ...base, stage: 2, due: t - 60e3, write: 1 } as never;
  if (cat === 'c1-known') s.words[w.id] = { ...base, stage: 3, due: t + 5 * DAY, ivl: 7 * DAY, ctx: 1 } as never;
  if (cat === 'review' || cat === 'c1-review') s.words[w.id] = { ...base, stage: 3, due: t - 8 * DAY, ivl: 7 * DAY, ctx: 1 } as never;
}

function fight(s: GameState, w: Word, cat: Cat, P: (typeof TYPES)[T], rng: () => number) {
  s.combo = 0;
  s.hp = maxHp(s);
  const b = startBattle(s, w, rng, { c1: cat.startsWith('c1') });
  const known = cat !== 'new';
  let sec = 0, qs = 0;
  const tried: string[] = [];
  const pickPhase = () => {
    const right = phaseOf(b)! as string;
    const all = b.perfekt ? ['haben', 'sein'] : ['der', 'die', 'das'];
    const left = all.filter((p) => !tried.includes(p));
    const wrong = left.filter((x) => x !== right);
    const pa = known ? Math.min(0.99, P.pa + 0.1) : P.pa;
    const p = tried.length === 0 ? (rng() < pa ? right : wrong[Math.floor(rng() * wrong.length)] ?? right) : left.includes(right) && rng() < 1 / Math.max(1, left.length) ? right : left[Math.floor(rng() * left.length)] ?? right;
    b.phase = p as Article; tried.push(p); sec += 1.2;
  };
  const hp0 = s.hp;
  while (!b.outcome && qs < 60) {
    if (needsPhase(b) && !b.phase) { tried.length = 0; pickPhase(); }
    if (s.hp < maxHp(s) * 0.3 && itemCount(s, 'tablet') > 0) {
      s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * CONFIG.items.tabletHeal));
      resolveTurn(s, b, 'item', ITEM_TURN, '', rng); sec += 2; continue;
    }
    let move: Move = 'attack';
    let q: Question = makeQuestion(s, b, 'attack', rng);
    if (!q.review && moveReady(s, b, 'sentence')) { move = 'sentence'; q = makeQuestion(s, b, move, rng); }
    else if (!q.review && P.inscribe && moveReady(s, b, 'inscribe') && qTier(q) < 2) { move = 'inscribe'; q = makeQuestion(s, b, move, rng); }
    else if (P.whisper && qTier(q) > 0 && canHint(s, b, 'attack', q)) { move = 'whisper'; q = hintOf(b, q); }
    const tier = qTier(q);
    const acc = P.acc[tier] + (known && tier > 0 ? KB : 0) + (q.whispered ? 0.25 : 0);
    const right = rng() < Math.min(0.99, acc);
    sec += QT[tier] * P.tm[tier] + (right ? 1 : 2.6);
    const r = resolveTurn(s, b, move, q, right ? q.answer ?? '' : 'zzz', rng);
    qs++;
    if (r.phase === 'soft') b.phase = phaseOf(b)! as Article;
    else if (r.phase === 'wrong') pickPhase();
  }
  const won = b.outcome === 'win';
  const dmg = (hp0 - s.hp) / maxHp(s);
  let xp = 0;
  if (won) { const lvl = s.level, x = s.xp; xp = applyWin(s, b, rng).xp; s.level = lvl; s.xp = x; }
  return { won, sec: sec + WALK + (won ? 0 : DEATH), qs, xp, dmg, mhp: b.monster.maxHp, lvl: b.monster.lvl, art: !!b.notice };
}

const levels = (process.env.LV ?? '20,50,90,110,130,150,165,180,195').split(',').map(Number);
const types: T[] = process.env.TYPE ? [process.env.TYPE as T] : ['balance', 'learn', 'grind'];
console.log(`gear tier ${GEAR}, N=${N}, known-word acc bonus ${KB}`);
console.log('type\tL\tcat\tanswers/kill\tsec/fight\tdmg%\tdeath%\tXP/kill\tXP/h\th/level\tmonHP/atk\tarticle%');
for (const t of types) {
  for (const L of levels) {
    const region = regionAt(L);
    const cats: Cat[] = L >= 161 ? ['c1-known', 'c1-review'] : ['new', 'learning', 'due-respawn', 'review'];
    for (const cat of cats) {
      const rng = makeRng(L * 7 + cat.length);
      const pool = cat.startsWith('c1') || cat === 'review'
        ? WORDS.filter((w) => w.family !== 'truhe' && !w.tutorial && w.pos !== 'phr' && w.lvl <= Math.min(L, 160) && w.lvl >= Math.min(L, 160) - 60)
        : WORDS.filter((w) => w.family !== 'truhe' && !w.tutorial && w.pos !== 'phr' && w.lvl <= L && w.lvl >= L - 4);
      let a = 0, sec = 0, xp = 0, dmg = 0, death = 0, wins = 0, mhp = 0, art = 0;
      for (let i = 0; i < N; i++) {
        const s = setup(L, region);
        const tt = T0 + i * 3600e3;
        s.timeOffset = tt - Date.now();
        const w = pool[Math.floor(rng() * pool.length)];
        prep(s, w, cat, tt);
        const r = fight(s, w, cat, TYPES[t], rng);
        a += r.qs; sec += r.sec; xp += r.xp; dmg += r.dmg; if (!r.won) death++; else wins++;
        mhp += r.mhp / (CONFIG.playerDmgShare * monsterHpAt(L)); if (r.art) art++;
      }
      const xph = (xp / sec) * 3600;
      console.log([t, L, cat, (a / N).toFixed(2), (sec / N).toFixed(1), (100 * dmg / N).toFixed(0), (100 * death / N).toFixed(1), (xp / Math.max(1, wins)).toFixed(1), xph.toFixed(0), (xpToNext(L) / xph).toFixed(2), (mhp / N).toFixed(2), (100 * art / N).toFixed(0)].join('\t'));
    }
  }
}
process.exit(0);
