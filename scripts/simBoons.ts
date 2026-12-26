// 精英三选一 (1.0.119): what the boons of a trip do to pace, XP and danger. Real fight code (startBattle, makeQuestion,
// resolveTurn, applyWin, boons.ts) at a fixed level: the same player with no boons, with random picks and with greedy
// ones, the elites' own rhythm (src/core/elite.ts), the bonfire at 35 % HP (it clears them), the 回响 after a death.
// Run: npx vite-node scripts/simBoons.ts      Knobs: LV=12,30,60,100,150 TYPE=grind|balance|learn N=600 (fights, ×3 seeds)
// ONLY=<ids|all> (each held all the time; ONLYLV=2 for its level II) INSCRIBE=0 (never uses 铭刻) TIER=4 (gear tier)
// DMG=2 adds a row with no boons and double damage: why no boon gives damage.
// GEAR= the 词条 of the weapons (1.0.125) instead: GEAR=all or more,stack,… (each big one alone, no small lines), GEAR=lines (four
// weapons with small lines only), GEAR=random (four weapons as they fall), GEAR=best (the four that pay most, lines too).
// Q=purple|orange|red, COAT=green, CASH=7 (叠写: layers to cash at), BOONS=1 (with random boons, in the row it is measured against too).
// One level and type takes about half a minute at N=1600 (4,800 fights a row, good to about ±2 points of XP): run several
// side by side.
import { makeRng } from '../src/core/rng';
import { CONFIG, DAY } from '../src/core/config';
import { newGame, maxHp, type GameState } from '../src/core/state';
import { bonfireRefill, count as itemCount, grantStarter } from '../src/core/items';
import { autoPhase, canHint, hintOf, ITEM_TURN, makeQuestion, mayFix, meet, meetDue, moveReady, needsPhase, phaseRight, phaseShown, qTier, resetClassFx, resolveTurn, stanceFirst, stancesFor, startBattle, toFix, type Battle, type Question, type Stance } from '../src/core/combat';
import { applyLoss, applyWin } from '../src/core/outcomes';
import { runEnd, runWin } from '../src/core/run';
import { BOON_IDS, clearBoons, heldBoons, isKind, MAX_LV, rollOffer, takeBoon, type Boon, type BoonId } from '../src/core/boons';
import { openChest } from '../src/core/chest';
import { eliteBeaten, rhythmDue } from '../src/core/elite';
import { extrasOf, extraTurn } from '../src/core/gearask';
import { cashStack, fxEarn, fxOn, stackOf } from '../src/core/gearfx';
import { FX_IDS, fxLevel, MORE_NEAR, NOTE_CHANCE, rollFx, rollLines, TAUNT } from '../src/core/gearlines';
import { makeItem } from '../src/core/loot';
import { fullForm, WORD_BY_ID, WORDS } from '../src/data/words';
import { regionLevels } from '../src/data/zones';
import type { FxId, GearLine, Item, Move, Quality, Word } from '../src/core/types';

type T = 'grind' | 'balance' | 'learn';
const TYPES: Record<T, { acc: [number, number, number]; tm: [number, number, number]; inscribe: boolean; whisper: boolean; pa: number }> = {
  grind: { acc: [0.9, 0.65, 0.4], tm: [1, 1.3, 1.3], inscribe: false, whisper: true, pa: 0.6 },
  balance: { acc: [0.95, 0.8, 0.65], tm: [1, 1, 1], inscribe: true, whisper: false, pa: 0.85 },
  learn: { acc: [0.98, 0.93, 0.88], tm: [1, 0.85, 0.85], inscribe: true, whisper: false, pa: 0.97 },
};
const QT = [3, 6, 10];
const WALK = 8;
const DEATH = 60;
const REST = 30;
const PICK = 4; // seconds to choose
const READ = 6; // seconds for the page of a new word (1.0.122)
// 武器的词条: how long each takes, and how often it works out for a player who is right in P.acc of the questions.
const SENTENCE = 13; // 追写: a whole sentence from the Chinese
const SHADOW = 9; // 影读: listen, say it back
const NOTE = 6; // 字条: read the sentence, look round
const CALL = 3; // 隔空点名: open the box and pick one
const CALL_OK = 0.96; // you call one you are sure of
const FIX_OK = 0.6; // 改一次: the place of the mistake is shown
/** A word brings one of its root (measured on simulated saves, by level). */
const kinChance = (L: number): number => (L < 20 ? 0.2 : L < 80 ? 0.34 : 0.47);
/** There are two known monsters round you when a 字条 falls. */
const NOTE_SCENES = 0.8;
const CASH = +(process.env.CASH ?? 7);
const Q = (process.env.Q ?? 'purple') as Quality;
const COAT = (process.env.COAT ?? 'green') as Quality;
const N = +(process.env.N ?? 600);
if (process.env.INSCRIBE === '0') for (const k of Object.keys(TYPES) as T[]) TYPES[k].inscribe = false;
const TIER = +(process.env.TIER ?? 4);
const KB = 0.05; // a known word is easier than a new one
const T0 = new Date('2026-12-01T08:00:00').getTime();

type Cat = 'new' | 'learning' | 'due' | 'shadow' | 'review';
/** What stands in a field, roughly (simProg slots, balance player, regions 1–3). */
const MIX: Array<[Cat, number]> = [['new', 0.36], ['learning', 0.14], ['due', 0.36], ['review', 0.07], ['shadow', 0.07]];

function regionAt(L: number): number {
  if (L >= 161) return 17;
  for (let r = 1; r <= 16; r++) {
    const m = /(\d+)\D+(\d+)/.exec(String(regionLevels(r as never)));
    if (m && L >= +m[1] && L <= +m[2]) return r;
  }
  return Math.min(16, Math.floor((L - 1) / 10) + 1);
}

function setup(L: number, region: number): GameState {
  const s = newGame('S', 'student', T0);
  s.flags.brotDone = true;
  for (const k of ['A1', 'A2', 'B1', 'B2']) s.flags[`stage_${k}`] = true;
  s.level = L;
  s.region = region as never;
  grantStarter(s);
  const mk = (slot: 'pen' | 'coat' | 'amulet'): Item => ({ ...makeItem(makeRng(L), Math.max(1, L - 3), slot === 'coat' ? COAT : 'green', slot), affixes: [], tier: TIER, region } as Item);
  for (const slot of ['pen', 'coat', 'amulet'] as const) s.equipped[slot] = mk(slot);
  s.hp = maxHp(s);
  return s;
}

function prep(s: GameState, w: Word, cat: Cat, t: number) {
  delete s.words[w.id];
  const base = { firstSeen: t - 30 * DAY, lastSeen: t - DAY, relapse: 0, correct: 4, wrong: 0, read: 2, write: 2 } as const;
  if (cat === 'learning') s.words[w.id] = { ...base, stage: 1, due: t - 60e3, write: 0 } as never;
  if (cat === 'due') s.words[w.id] = { ...base, stage: 2, due: t - 60e3, write: 1 } as never;
  if (cat === 'shadow') s.words[w.id] = { ...base, stage: 2, due: t + 3600e3, write: 1 } as never;
  if (cat === 'review') s.words[w.id] = { ...base, stage: 3, due: t - 8 * DAY, ivl: 7 * DAY, ctx: 1 } as never;
}

/** Greedy order: what gives the most XP for this player in the runs with ONLY=. */
const LIKE: BoonId[] = ['hunt', 'finish', 'carve', 'edge', 'ink', 'lure', 'gear', 'gold', 'find', 'guard', 'hard'];
type Policy = 'none' | 'random' | 'greedy' | 'only';

/** The four big lines that pay most, and what a small line is worth to somebody who wants XP. */
const BEST: FxId[] = (process.env.BEST?.split(',') as FxId[]) ?? ['note', 'more', 'shadow', 'call'];
const WORTH: Record<GearLine['get'], number> = { xp: 4, res: 3, heal: 1, gold: 1, shard: 0 };

/** Weapons of quality Q in every slot open at this level. 'none': the same ones without lines. */
function arm(s: GameState, L: number, region: number, arms: string, rng: () => number): void {
  const slots = (['pen', 'amulet', 'dict', 'phones'] as const).slice(0, L >= 34 ? 4 : 3);
  slots.forEach((slot, i) => {
    const it: Item = { ...makeItem(rng, Math.max(1, L - 3), Q, slot), affixes: [], fx: undefined, lines: undefined, legendary: undefined, unidentified: undefined, tier: TIER, region } as Item;
    const lv = fxLevel(Q) as 1 | 2;
    if (arms === 'random') it.fx = rollFx(rng, Q, L)[0];
    else if (arms === 'best') it.fx = { id: BEST[i], lv };
    else if (i === 0 && FX_IDS.includes(arms as FxId)) it.fx = { id: arms as FxId, lv };
    if (arms === 'random' || arms === 'lines') it.lines = rollLines(rng, Q);
    if (arms === 'best') it.lines = rollLines(rng, Q, 44).sort((a, b) => WORTH[b.get] - WORTH[a.get]).slice(0, rollLines(rng, Q).length);
    s.equipped[slot] = it;
  });
}

interface Out { xp: number; sec: number; gold: number; fights: number; qs: number; deaths: number; rests: number; gear: number; elites: number; held: number; found: number; lures: number; base: number; paid: number; wins: number }

function play(L: number, t: T, policy: Policy, only: BoonId | null, seed: number, dmg = 1, arms: string | null = null): Out {
  const P = TYPES[t];
  const region = regionAt(L);
  const rng = makeRng(seed);
  const s = setup(L, region);
  const clock = { t: T0 };
  const pool = WORDS.filter((w) => w.family !== 'truhe' && !w.tutorial && w.pos !== 'phr' && w.pos !== 'num' && w.lvl <= Math.min(L, 160) && w.lvl >= Math.min(L, 160) - 6);
  const o: Out = { xp: 0, sec: 0, gold: 0, fights: 0, qs: 0, deaths: 0, rests: 0, gear: 0, elites: 0, held: 0, found: 0, lures: 0, base: 0, paid: 0, wins: 0 };
  let killer: Word | null = null;
  let note = false, kin = false, silent = false; // 字条 in hand, a 词族 monster beside you, 隔空点名 waits for a won fight
  const cand = (): { w: Word; cat: Cat } => {
    let x = rng();
    let cat: Cat = 'new';
    for (const [c, p] of MIX) if ((x -= p) <= 0) { cat = c; break; }
    return { w: pool[Math.floor(rng() * pool.length)], cat };
  };
  const wants = (c: { w: Word; cat: Cat }) => heldBoons(s).some((b) => b.id === 'hunt' && (b.k === 'due' ? c.cat === 'due' || c.cat === 'learning' || c.cat === 'review' : isKind(c.w, b.k ?? 'der') && c.cat !== 'new' && rng() < 0.8));
  while (o.fights < N) {
    s.timeOffset = clock.t - Date.now();
    // (Other weapons now and then: one run is not one lucky roll.)
    if (arms && o.fights % 60 === 0) arm(s, L, region, arms, rng);
    o.held += heldBoons(s).length;
    // 回响: the killer first.
    let list: Array<{ w: Word; cat: Cat; elite?: number }>;
    const isElite = !killer && rhythmDue(s);
    if (killer) {
      list = [{ w: killer, cat: 'due' }];
      killer = null;
    } else if (isElite) {
      const ws = [cand(), cand(), cand()];
      list = ws.map((x, i) => ({ w: x.w, cat: i === 0 ? 'learning' : 'due', elite: i }));
    } else {
      const four = [cand(), cand(), cand(), cand()];
      list = [four.find(wants) ?? four[0]];
    }
    // What the 词条 on the map do: the monster of the 字条, the one the last word brought, one that is called over.
    const known = (): { w: Word; cat: Cat } => { for (;;) { const c = cand(); if (c.cat !== 'new') return c; } };
    const plain = list.length === 1 && !s.echo, read = note, brought = kin;
    note = kin = false;
    let noted = false, called = false;
    if (plain && read) {
      o.sec += NOTE * P.tm[2];
      if (rng() < P.acc[2] + 0.15) (noted = true), (list = [known()]);
    } else if (plain && brought) list = [rng() < 0.5 ? known() : { ...list[0], cat: 'new' }];
    else if (plain && fxOn(s, 'call') && !silent && list[0].cat !== 'new') {
      o.sec += CALL;
      if (!(called = rng() < CALL_OK)) silent = true;
    }
    let won = true;
    let prev: Battle | null = null;
    for (const x of list) {
      prep(s, x.w, x.cat, clock.t);
      const isEcho = s.echo?.wordId === x.w.id;
      const b = startBattle(s, x.w, rng, { elite: x.elite !== undefined, isEcho, called: called ? fullForm(x.w) : undefined });
      if (noted) b.noted = true;
      if (plain && brought && !read) b.kin = x.w.id;
      if (x.elite !== undefined) {
        b.elite = { scene: 'x', words: list.map((y) => y.w.id), seg: x.elite, review: false, rule: null };
        b.monster.dmg = Math.max(1, Math.round(b.monster.dmg * CONFIG.elite.dmgMult * (fxOn(s, 'taunt') ? TAUNT.hurt : 1)));
        if (prev) (b.fx = prev.fx), (b.elite.slips = (prev.elite?.slips ?? 0) + (prev.wrongs ?? 0));
      }
      b.monster.hp = b.monster.maxHp = Math.ceil(b.monster.maxHp / dmg);
      b.trip = policy !== 'none' || !!arms;
      prev = b;
      const r = fight(s, b, x.cat !== 'new', P, rng);
      o.sec += r.sec;
      o.qs += r.qs;
      if (b.outcome === 'win') {
        o.sec += extras(s, b, P, rng);
        const lvl = s.level, xp0 = s.xp, lure = heldBoons(s).some((y) => y.id === 'lure');
        const res = applyWin(s, b, rng);
        if (lure && !heldBoons(s).some((y) => y.id === 'lure')) o.lures++;
        if (b.elite && res.chest) {
          o.gear += openChest(s, res.chest, rng, rng() < P.acc[1]).items.length;
          s.bag.length = 0;
        }
        if (res.boons?.item) o.found++;
        o.xp += res.xp - (res.echoRecovered?.xp ?? 0);
        o.base += (res.xp - (res.echoRecovered?.xp ?? 0)) / (res.boons?.xp ?? 1);
        if (res.boons?.names.length && (res.boons.xp ?? 1) > 1) o.paid++;
        o.wins++;
        o.gold += res.gold - (res.echoRecovered?.gold ?? 0);
        silent = false;
        if (!b.elite) {
          kin = !!fxOn(s, 'kin') && !!b.wroteClean && rng() < kinChance(L);
          note = !!fxOn(s, 'note') && rng() < NOTE_CHANCE[fxOn(s, 'note') - 1] * NOTE_SCENES;
        }
        // 叠写: cash in at CASH layers, or when another miss could be the last.
        const layers = stackOf(s);
        if (layers && (layers >= CASH || s.hp < maxHp(s) * 0.45)) {
          const c = cashStack(s)!;
          o.xp += c.xp;
          o.gold += c.gold;
        }
        s.level = lvl;
        s.xp = xp0;
        runWin(s);
      } else {
        won = false;
        o.deaths++;
        applyLoss(s, b, { x: 0, y: 0 });
        killer = x.w;
        s.xp = 0;
        break;
      }
    }
    o.fights++;
    o.sec += WALK;
    if (isElite && won) {
      eliteBeaten(s, rng);
      o.elites++;
      if (policy !== 'none') pick(s, policy, only, rng), (o.sec += PICK);
    }
    if (s.hp < maxHp(s) * 0.35) {
      o.rests++;
      o.sec += REST;
      clearBoons(s);
      runEnd(s);
      resetClassFx(s);
      s.combo = 0;
      s.hp = maxHp(s);
      bonfireRefill(s);
    }
    clock.t = T0 + o.sec * 1000;
  }
  return o;
}

function pick(s: GameState, policy: Policy, only: BoonId | null, rng: () => number) {
  const offer = rollOffer(s, rng, fxOn(s, 'taunt') ? TAUNT.cards : 3);
  if (policy === 'only') {
    // Hold exactly this one, at the level ONLYLV (default I).
    const lv = Math.min(MAX_LV, +(process.env.ONLYLV ?? 1));
    const k = offer.find((x) => x.id === 'hunt')?.k ?? 'der';
    const mine = heldBoons(s).find((x) => x.id === only);
    s.trip = { held: mine ? [mine] : [{ id: only!, lv, ...(only === 'hunt' ? { k } : {}) } as Boon] };
    return;
  }
  let i = Math.floor(rng() * offer.length);
  if (policy === 'greedy') i = offer.map((x, j) => [LIKE.indexOf(x.id) - (x.lv > 1 ? 2.5 : 0), j]).sort((a, b) => a[0] - b[0])[0][1];
  takeBoon(s, i);
}

/** 追写 and 影读, once the monster is down. Returns the seconds they take. */
function extras(s: GameState, b: Battle, P: (typeof TYPES)[T], rng: () => number): number {
  const { more, shadow } = extrasOf(s, b, rng, '', { sound: true });
  let sec = 0;
  if (more) {
    sec += SENTENCE * P.tm[2];
    const r = rng(), slip = P.acc[2] + (1 - P.acc[2]) / 2;
    if (r < P.acc[2]) extraTurn(s, b, more, more.answer!);
    else if (r < slip) fxEarn(s, b, 'more', MORE_NEAR);
  }
  if (shadow) {
    sec += SHADOW;
    extraTurn(s, b, shadow, '', [rng() < P.acc[1] ? shadow.answer! : '']);
  }
  return sec;
}

/** One fight as the battle screen plays it: the page of a new word, the question, the article only where the answer does not
 *  hold it (1.0.122: the question comes first). */
function fight(s: GameState, b: Battle, known: boolean, P: (typeof TYPES)[T], rng: () => number) {
  let sec = 0, qs = 0;
  const tried: Stance[] = [];
  const pickPhase = () => {
    const right = phaseShown(b)!;
    const left = stancesFor(s.level, b).filter((p) => !tried.includes(p));
    const wrong = left.filter((x) => x !== right);
    const pa = known ? Math.min(0.99, P.pa + 0.1) : P.pa;
    const p = tried.length === 0 ? (rng() < pa ? right : wrong[Math.floor(rng() * wrong.length)] ?? right) : left[Math.floor(rng() * left.length)] ?? right;
    b.phase = p;
    tried.push(p);
    sec += 1.2;
  };
  while (!b.outcome && qs < 60) {
    if (meetDue(s, b)) {
      meet(s, b);
      sec += READ;
    }
    if (needsPhase(b) && b.phase && !phaseRight(b)) b.phase = undefined;
    autoPhase(s, b);
    if (s.hp < maxHp(s) * 0.3 && itemCount(s, 'tablet') > 0) {
      s.flags.invTablet = itemCount(s, 'tablet') - 1;
      s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * CONFIG.items.tabletHeal));
      resolveTurn(s, b, 'item', ITEM_TURN, '', rng);
      sec += 2;
      continue;
    }
    let move: Move = 'attack';
    let q: Question = makeQuestion(s, b, 'attack', rng);
    if (!q.combo && !q.called) {
      if (!q.review && moveReady(s, b, 'sentence')) { move = 'sentence'; q = makeQuestion(s, b, move, rng); }
      else if (!q.review && P.inscribe && moveReady(s, b, 'inscribe') && qTier(q) < 2) { move = 'inscribe'; q = makeQuestion(s, b, move, rng); }
      else if (P.whisper && qTier(q) > 0 && canHint(s, b, 'attack', q)) { move = 'whisper'; q = hintOf(b, q); s.flags.invHint = Math.max(0, itemCount(s, 'hint') - 1); }
    }
    if (!q.called && stanceFirst(q, b)) pickPhase();
    const tier = q.combo ? 2 : q.byEar ? 1 : qTier(q);
    const acc = q.called ? 1 : P.acc[tier] + (known && tier > 0 ? KB : 0) + (q.whispered ? 0.25 : 0);
    let right = rng() < (q.called ? 1 : Math.min(0.99, acc));
    if (q.byEar) sec += 2; // it says the sentence first
    sec += (q.combo || q.write === 'compose' ? 15 : QT[tier]) * P.tm[tier] + (right ? 1 : 2.6);
    const w = b.word;
    const own = w.pos === 'v' ? `Ich möchte heute ${w.de}.` : w.art ? `Das ist ${fullForm(w)} hier.` : `Das ist heute ${w.de}.`;
    if (!right && mayFix(s, b, q, 'zzz')) {
      sec += QT[tier] * P.tm[tier];
      right = rng() < FIX_OK;
      q = toFix(b, q, 'zzz');
    }
    const input = !right ? 'zzz' : q.combo ? `Heute sehe ich ${b.elite!.words.map((id) => fullForm(WORD_BY_ID[id])).join(' und ')}.` : q.write === 'compose' ? own : q.answer ?? '';
    const r = resolveTurn(s, b, move, q, input, rng);
    qs++;
    if (r.phase === 'soft') b.phase = phaseShown(b)!;
    if (r.phase !== 'wrong') tried.length = 0;
  }
  if (!b.outcome) b.outcome = 'win';
  return { sec, qs };
}

const levels = (process.env.LV ?? '12,30,60,100,150').split(',').map(Number);
const types: T[] = process.env.TYPE ? (process.env.TYPE.split(',') as T[]) : ['balance'];
const only = (process.env.ONLY ?? '').split(',').filter(Boolean) as BoonId[];
const SEEDS = [11, 23, 37];
const DMG = +(process.env.DMG ?? 1);
const GEAR = (process.env.GEAR ?? '').split(',').filter(Boolean).flatMap((x) => (x === 'all' ? FX_IDS : [x]));
const sum = (f: (seed: number) => Out): Out => SEEDS.map(f).reduce((a, b) => (Object.fromEntries(Object.keys(a).map((k) => [k, a[k as keyof Out] + b[k as keyof Out]])) as unknown as Out));
console.log(`N=${N}×${SEEDS.length} fights`);
console.log('type\tL\tboons\tXP/h\t±%\tgold ±%\tanswers/fight\tsec/fight\tdeaths/h\trests/h\theld\tgear/elites\tfound\tlures\tXP from boons\twins paid');
for (const t of types)
  for (const L of levels) {
    const row = (name: string, o: Out, base: Out) => {
      const h = o.sec / 3600, bh = base.sec / 3600;
      const x = o.xp / h, bx = base.xp / bh;
      console.log([t, L, name, x.toFixed(0), `${(100 * (x / bx - 1)).toFixed(0)}%`, `${(100 * (o.gold / h / (base.gold / bh) - 1)).toFixed(0)}%`, (o.qs / o.fights).toFixed(2), (o.sec / o.fights).toFixed(1), (o.deaths / h).toFixed(2), (o.rests / h).toFixed(2), (o.held / o.fights).toFixed(2), `${o.gear}/${o.elites}`, o.found, o.lures, `+${(100 * (o.xp / o.base - 1)).toFixed(0)}%`, `${((100 * o.paid) / o.wins).toFixed(0)}%`].join('\t'));
    };
    if (GEAR.length) {
      const boons: Policy = process.env.BOONS ? 'random' : 'none';
      const bare = sum((sd) => play(L, t, boons, null, sd, 1, 'none'));
      row('—', bare, bare);
      for (const arms of GEAR) row(`${arms} ${Q}`, sum((sd) => play(L, t, boons, null, sd, 1, arms)), bare);
      continue;
    }
    const base = sum((sd) => play(L, t, 'none', null, sd));
    row('—', base, base);
    if (DMG > 1) row(`damage ×${DMG}`, sum((sd) => play(L, t, 'none', null, sd, DMG)), base);
    if (only.length) for (const id of only[0] === ('all' as never) ? BOON_IDS : only) row(id, sum((sd) => play(L, t, 'only', id, sd)), base);
    else {
      row('random', sum((sd) => play(L, t, 'random', null, sd)), base);
      row('greedy', sum((sd) => play(L, t, 'greedy', null, sd)), base);
    }
  }
process.exit(0);
