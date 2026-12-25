// How much gear a player gets by fighting, and whether that is enough (1.0.118, 游戏设计 九「装备从哪里来」).
// Real rules all the way: fights (startBattle / makeQuestion / resolveTurn), applyWin, the elites' rhythm, their chests, the
// shard trade at the bonfire. What is assumed: how often a player of each kind answers right, how long an answer takes, and
// the mix of new, due and known words. Daily and one-off chests (iron, gold) are not in it.
// Run: R=21-30 PROF=weak SEEDS=1 npx vite-node scripts/simLoot.ts   (one band and player: about a minute)
// Aim: a piece of gear from about 6 of 10 elites, about 4 per 100 monsters; no more deaths, answers or minutes than
// before (1.0.117: 41–49 pieces per 100 monsters).
import { makeRng } from '../src/core/rng';
import { CONFIG, DAY, monsterHpAt, playerBaseHp } from '../src/core/config';
import { attack, gearRegion, itemTier, maxHp, newGame, stampTiers, type GameState } from '../src/core/state';
import { bonfireRefill, count, grantStarter, tabletHeal, useItem } from '../src/core/items';
import { canHint, hintOf, ITEM_TURN, makeQuestion, moveReady, needsPhase, phaseOf, qTier, resolveTurn, startBattle, type Battle, type Question } from '../src/core/combat';
import { applyWin } from '../src/core/outcomes';
import { itemScore, makeItem } from '../src/core/loot';
import { isEliteChest, openChest } from '../src/core/chest';
import { eliteBeaten, recentRules, noteEliteRule, rhythmDue } from '../src/core/elite';
import { hourGold } from '../src/core/classes';
import { tradeInfo, tradeShards } from '../src/core/forge';
import { sellPrice } from '../src/core/shop';
import { has } from '../src/core/unlocks';
import { assignRule } from '../src/core/eliteRules';
import { EXAMPLES } from '../src/core/cloze';
import { gradeCompose } from '../src/core/aiPractice';
import { WORDS } from '../src/data/words';
import type { Article, Item, Move, Word } from '../src/core/types';

type Prof = 'weak' | 'balance' | 'learn';
/** acc: right answers for a choice, a cloze and a written question; tm: how slow; pa: the article picked right. */
const PROF: Record<Prof, { acc: [number, number, number]; tm: number; inscribe: boolean; whisper: boolean; pa: number }> = {
  weak: { acc: [0.88, 0.6, 0.42], tm: 1.2, inscribe: false, whisper: true, pa: 0.65 },
  balance: { acc: [0.95, 0.8, 0.65], tm: 1, inscribe: true, whisper: false, pa: 0.85 },
  learn: { acc: [0.98, 0.93, 0.88], tm: 0.9, inscribe: true, whisper: false, pa: 0.97 },
};
const SECONDS = [3, 6, 10];
const T0 = new Date('2026-12-01T08:00:00').getTime();
const SLOTS = ['pen', 'coat', 'amulet'] as const;

/** A sentence the 造句 question accepts (its `answer` is only the bare word). */
const composed = new Map<string, string>();
function compose(w: Word): string {
  let r = composed.get(w.id);
  if (r === undefined) {
    const own = (EXAMPLES[w.id] ?? []).map((l) => l.split('|')[0].replace(/[{}*_]/g, '').trim());
    r = [...own, `Ich sehe ${w.art === 'der' ? 'den' : w.art} ${w.de}.`, `Das ist ${w.de}.`, `Ich ${w.de} heute.`, `Wir ${w.de} heute.`].find((l) => gradeCompose(l, w).ok) ?? '';
    composed.set(w.id, r);
  }
  return r;
}
const answerOf = (q: Question, b: Battle) => (q.write === 'compose' && !q.combo ? compose(b.word) : q.answer ?? '');

const blank = () => ({ kills: 0, sec: 0, ans: 0, deaths: 0, tries: 0, elites: 0, clean: 0, gear: 0, dark: 0, silver: 0, crystal: 0, items: 0, white: 0, green: 0, purple: 0, orange: 0, red: 0, gold: 0, sell: 0, trades: 0, atk: 0, hp: 0, n: 0, runs: 0 });
type Row = ReturnType<typeof blank>;

function run(prof: Prof, from: number, to: number, seed: number, rows: Map<string, Row>): void {
  const rng = makeRng(seed);
  const A = PROF[prof];
  const s: GameState = newGame('S', 'student', T0);
  s.flags.brotDone = true;
  for (const k of ['a1Passed', 'a1Grammar', 'a2Passed', 'b1Passed', 'b2Passed']) s.flags[k] = true;
  s.flags.firstGreen = from > 3;
  grantStarter(s);
  s.level = from;
  const regionAt = (l: number) => Math.min(20, Math.ceil(l / 10));
  s.region = regionAt(from) as GameState['region'];
  if (from > 3)
    for (const slot of SLOTS) {
      const it = makeItem(rng, from, 'green', slot);
      it.tier = 6;
      it.region = Math.max(1, from % 10 === 1 ? s.region! - 1 : s.region!);
      s.equipped[slot] = it;
    }
  s.hp = maxHp(s);
  const seen = new Set<Row>();
  const cur = (): Row => {
    const key = `${prof}\t${Math.floor((s.level - 1) / 10) * 10 + 1}`;
    const r = rows.get(key) ?? rows.set(key, blank()).get(key)!;
    if (!seen.has(r)) (seen.add(r), (r.runs += 1));
    return r;
  };
  let clock = 0;
  const spend = (sec: number) => ((clock += sec), (cur().sec += sec));

  const pool = () => {
    const r = s.region!;
    return WORDS.filter((w) => w.family !== 'truhe' && !w.tutorial && w.pos !== 'phr' && (r >= 17 ? w.lvl > 100 && w.lvl <= 160 : (w.region ?? 1) === r && w.lvl <= s.level));
  };
  /** Give a word one of the usual histories. An elite carries words that were met. */
  const prepare = (w: Word, met = false): boolean => {
    const t = T0 + clock * 1000;
    delete s.words[w.id];
    const x = met ? 0.25 + rng() * 0.75 : rng();
    const base = { firstSeen: t - 30 * DAY, lastSeen: t - DAY, relapse: 0, correct: 4, wrong: 0, read: 2, write: 2 };
    if (s.region! >= 17) s.words[w.id] = { ...base, stage: 3, due: t + 5 * DAY, ivl: 7 * DAY, ctx: 1 } as never;
    else if (x < 0.25) return false; // new
    else if (x < 0.6) s.words[w.id] = { ...base, stage: rng() < 0.5 ? 2 : 1, due: t - 60e3, write: 1 } as never;
    else if (x < 0.75) s.words[w.id] = { ...base, stage: 3, due: t - 20 * DAY, ivl: 7 * DAY, ctx: 1 } as never;
    else s.words[w.id] = { ...base, stage: 2, due: t + 3600e3, write: 1 } as never;
    return true;
  };

  const fight = (b: Battle, known: boolean): void => {
    let sec = 0;
    const tried: string[] = [];
    const pickPhase = () => {
      const right = phaseOf(b)! as string;
      const left = (b.perfekt ? ['haben', 'sein'] : ['der', 'die', 'das']).filter((p) => !tried.includes(p));
      const wrong = left.filter((x) => x !== right);
      const sure = tried.length === 0 ? (known ? Math.min(0.99, A.pa + 0.1) : A.pa) : 1 / Math.max(1, left.length);
      const p = left.includes(right) && rng() < sure ? right : wrong[Math.floor(rng() * wrong.length)] ?? right;
      b.phase = p as Article;
      tried.push(p);
      sec += 1.2;
    };
    for (let turns = 0; !b.outcome && turns < 60; turns++) {
      if (needsPhase(b) && !b.phase) {
        tried.length = 0;
        pickPhase();
      }
      if (s.hp < maxHp(s) * 0.3 && count(s, 'tablet') > 0 && useItem(s, 'tablet')) {
        s.hp = Math.min(maxHp(s), s.hp + tabletHeal(s));
        resolveTurn(s, b, 'item', ITEM_TURN, '', rng);
        sec += 2;
        continue;
      }
      let move: Move = 'attack';
      let q = makeQuestion(s, b, 'attack', rng);
      const plain = !q.review && !q.combo;
      if (plain && moveReady(s, b, 'sentence')) q = makeQuestion(s, b, (move = 'sentence'), rng);
      else if (plain && A.inscribe && moveReady(s, b, 'inscribe') && qTier(q) < 2) q = makeQuestion(s, b, (move = 'inscribe'), rng);
      else if (A.whisper && qTier(q) > 0 && canHint(s, b, 'attack', q)) (move = 'whisper'), (q = hintOf(b, q));
      const tier = qTier(q);
      const right = rng() < Math.min(0.99, A.acc[tier] + (known && tier > 0 ? 0.05 : 0) + (q.whispered ? 0.25 : 0));
      sec += SECONDS[tier] * A.tm + (right ? 1 : 2.6);
      const r = resolveTurn(s, b, move, q, right ? answerOf(q, b) : 'zzz', rng);
      cur().ans += 1;
      if (r.phase === 'soft') b.phase = phaseOf(b)! as Article;
      else if (r.phase === 'wrong') pickPhase();
    }
    spend(sec);
  };

  const settle = (b: Battle, pack = false) => {
    const before = new Set(s.bag.map((i) => i.id));
    const gold = s.gold;
    const r = applyWin(s, b, rng, { pack });
    const c = cur();
    c.kills += 1;
    if (r.chest) {
      const elite = isEliteChest(r.chest.kind);
      if (elite) (c[r.chest.kind as 'dark'] += 1), (c.gear += r.chest.gear ? 1 : 0), (c.clean += !b.elite!.slips && !b.wrongs ? 1 : 0);
      openChest(s, r.chest, rng, elite && rng() < A.acc[1]);
      if (elite) spend(8); // writing the lock
    }
    for (const it of s.bag) if (!before.has(it.id)) (c.items += 1), (c[it.quality] += 1);
    c.gold += (s.gold - gold) / hourGold(s);
  };

  const worth = (it: Item | undefined, r: number) => itemTier(it, r) * 40 + (it ? itemScore({ ...it, tier: 0 }) : 0);
  /** At the bonfire: wear the better pieces, sell the rest, trade shards for the slot that is furthest behind. */
  const rest = (dead: boolean) => {
    spend(dead ? 60 : 25);
    stampTiers(s);
    const r = gearRegion(s);
    for (const it of [...s.bag]) {
      const old = s.equipped[it.slot];
      if (worth(it, r) <= worth(old, r)) continue;
      s.equipped[it.slot] = it;
      s.bag.splice(s.bag.indexOf(it), 1);
      if (old) s.bag.push(old);
    }
    for (const it of s.bag.splice(0)) {
      s.gold += sellPrice(s, it);
      cur().sell += sellPrice(s, it) / hourGold(s);
    }
    for (let i = 0; i < 4; i++) {
      const info = tradeInfo(s, r);
      const slot = [...SLOTS].sort((a, b) => itemTier(s.equipped[a], r) - itemTier(s.equipped[b], r))[0];
      if (!info.can || itemTier(s.equipped[slot], r) >= info.tier) break;
      const t = tradeShards(s, r, slot, rng);
      if (!t.ok) break;
      cur().trades += 1;
      s.bag.splice(s.bag.indexOf(t.item!), 1);
      if (worth(t.item, r) > worth(s.equipped[slot], r)) s.equipped[slot] = t.item!;
    }
    bonfireRefill(s);
    s.hp = maxHp(s);
  };

  for (let fights = 1; s.level <= to && s.level < CONFIG.releaseCap && fights < 9000; fights++) {
    s.timeOffset = T0 + clock * 1000 - Date.now();
    s.region = regionAt(s.level) as GameState['region'];
    const words = pool();
    const any = () => words[Math.floor(rng() * words.length)];
    const c1 = s.region! >= 17;
    const c = cur();
    c.atk += attack(s) / (CONFIG.playerDmgShare * monsterHpAt(s.level));
    c.hp += maxHp(s) / playerBaseHp(s.level);
    c.n += 1;
    s.combo = 0;
    let dead = false;
    if (rhythmDue(s)) {
      if (s.hp < maxHp(s) * 0.7) rest(false);
      const three = new Set<Word>();
      while (three.size < CONFIG.elite.segs) three.add(any());
      three.forEach((w) => prepare(w, true));
      const { words: ws, rule } = assignRule(s.level, [...three], rng, false, recentRules(s));
      noteEliteRule(s, rule);
      c.tries += 1;
      let prev: Battle | undefined;
      for (let seg = 0; seg < ws.length && !dead; seg++) {
        const b = startBattle(s, ws[seg], rng, { elite: true, c1 });
        b.elite = { scene: 'x', words: ws.map((w) => w.id), seg, review: false, rule, slips: prev ? (prev.elite?.slips ?? 0) + (prev.wrongs ?? 0) : 0 };
        b.monster.dmg = Math.max(1, Math.round(b.monster.dmg * CONFIG.elite.dmgMult));
        if (prev) Object.assign(b, { fx: prev.fx, hintsLeft: prev.hintsLeft, skillCooldown: prev.skillCooldown, turn: prev.turn + 1 });
        fight(b, true);
        dead = b.outcome !== 'win';
        if (!dead) settle(b);
        prev = b;
      }
      if (!dead) {
        cur().elites += 1;
        eliteBeaten(s, rng);
      }
    } else {
      if (s.hp < maxHp(s) * 0.4) rest(false);
      const rare = has(s.level, 'flee') && s.region! >= 2 && rng() < 0.09;
      const n = !rare && s.level >= 11 && rng() < 0.45 ? (s.level >= 13 && rng() < 0.5 ? 3 : 2) : 1;
      for (let i = 0; i < n && !dead; i++) {
        const w = any();
        const known = prepare(w);
        const b = startBattle(s, w, rng, { rare, c1 });
        if (rare || n > 1) b.monster.hp = b.monster.maxHp = Math.round(b.monster.maxHp * (rare ? 1.5 : CONFIG.pack.hpMult));
        fight(b, known);
        if (b.outcome === 'win') settle(b, n > 1);
        else {
          dead = s.hp <= 0; // else it ran away
          break;
        }
      }
    }
    spend(8); // walking on
    if (dead) (cur().deaths += 1), rest(true);
    else if (fights % 12 === 0) rest(false);
  }
}

const [from, to] = (process.env.R ?? '11-20').split('-').map(Number);
const rows = new Map<string, Row>();
for (const prof of (process.env.PROF ?? 'weak,balance').split(',') as Prof[]) for (let i = 1; i <= +(process.env.SEEDS ?? 1); i++) run(prof, from, to, i * 97, rows);
console.log('player\tLv\tkills\telites/100k\tclean%\tdark%\tsilver%\tcrystal%\tgear/elite\titems/100k\titems/h\tW\tG\tP\tO\tans/kill\tdeaths/100k\telite won%\tmin/level\tatk×\thp×\tgold/h\ttrades/100k');
for (const [key, r] of rows) {
  const h = r.sec / 3600;
  const c = r.kills / 100;
  const e = r.elites || 1;
  const f = (x: number, d = 1) => x.toFixed(d);
  if (r.kills < 50) continue; // the first fights of the band after the last one
  console.log([key, r.kills, f(r.elites / c), f((100 * r.clean) / e, 0), f((100 * r.dark) / e, 0), f((100 * r.silver) / e, 0), f((100 * r.crystal) / e, 0), f(r.gear / e, 2), f(r.items / c), f(r.items / h), r.white, r.green, r.purple, r.orange, f(r.ans / r.kills, 2), f(r.deaths / c, 2), f((100 * r.elites) / (r.tries || 1), 0), f((h * 60) / r.runs / 10, 0), f(r.atk / r.n, 2), f(r.hp / r.n, 2), f((r.gold + r.sell) / h, 2), f(r.trades / c, 2)].join('\t'));
}
