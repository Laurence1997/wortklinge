// How much is still remembered? (1.0.124, 游戏设计 七「单词记得牢不牢、复习加密」) A player on the real rules — pickSpawns,
// startBattle, makeQuestion, resolveTurn, applyWin and the 守火人's reviews — who does every due review each day, meets
// NEW new words a day and moves on to the next region every 15 days. Whether an own word is written right is decided by a
// memory model: FSRS-6 with its published default parameters (open-spaced-repetition, the scheduler built into Anki), so
// the numbers compare schedules for an average learner; they are not a forecast for one player.
// Prints for 平常 and 复习加密: the three rows of 学习记录, who gives the 30-day answers, the share known 30 / 60 days after
// the word was learned (words of the first 40 days) and the reviews a day over the last 30 days.
// Run: npx vite-node scripts/simKeep.ts (about a minute)
// Knobs: DAYS=100 NEW=12 SEED=21, MEM=1 (first stability ×MEM: 0.5 forgets sooner, 2 later), ONLY=plain|dense
import { answerCamp, startCamp } from '../src/core/campCheck';
import { makeQuestion, needsPhase, phaseOf, resolveTurn, startBattle } from '../src/core/combat';
import { DAY } from '../src/core/config';
import { keepRows } from '../src/core/keep';
import { applyWin } from '../src/core/outcomes';
import { makeRng } from '../src/core/rng';
import { pickSpawns, type SpawnPick } from '../src/core/spawn';
import { contextDueWords } from '../src/core/srs';
import { newGame, type GameState } from '../src/core/state';
import type { Article, Word } from '../src/core/types';
import { zonesOf, type RegionId } from '../src/game/map';

const DAYS = +(process.env.DAYS ?? 100);
const NEW = +(process.env.NEW ?? 12);
const SEED = +(process.env.SEED ?? 21);
const MEM = +(process.env.MEM ?? 1);
const COHORT = 40; // words of the first days, old enough at the end
const MOVE = 15; // days per region
const REGIONS: RegionId[] = [3, 4, 5, 6, 7, 9, 10, 12]; // the ones with fields of their own
const SAME_DAY = 0.85; // written right in its second fight, minutes after the first
const NEARLY = 0.93; // any other question
const ANSWER = 9000; // ms

// ---- the memory model (FSRS-6 defaults) ----
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const FACTOR = Math.exp(Math.log(0.9) / -W[20]) - 1;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
interface Memory {
  stability: number; // days until 90 % is left
  difficulty: number;
  at: number; // last answer
  day0: number;
}
type Grade = 1 | 2 | 3 | 4; // again, hard, good, easy
const firstDifficulty = (g: number) => W[4] - Math.exp((g - 1) * W[5]) + 1;
const known = (m: Memory, t: number) => Math.pow(1 + (FACTOR * (t - m.at)) / DAY / m.stability, -W[20]);

/** The first grades of an average Anki learner: 24 % again, 9 % hard, 50 % good, 17 % easy. */
function learn(u: number, t: number, day0: number): Memory {
  const g: Grade = u < 0.17 ? 4 : u < 0.41 ? 1 : u < 0.5 ? 2 : 3;
  return { stability: W[g - 1] * MEM, difficulty: clamp(firstDifficulty(g), 1, 10), at: t, day0 };
}

function answered(m: Memory, ok: boolean, t: number): void {
  const S = m.stability, D = m.difficulty, left = known(m, t);
  if (t - m.at < 0.4 * DAY) {
    if (!ok) m.stability = Math.max(0.05, S * Math.pow(S, -W[19]) * Math.exp(W[17] * (1 - 3 + W[18])));
  } else if (ok) m.stability = S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp((1 - left) * W[10]) - 1));
  else m.stability = Math.min(S / Math.exp(W[17] * W[18]), W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp((1 - left) * W[14]));
  const g = ok ? 3 : 1;
  m.difficulty = clamp(W[7] * firstDifficulty(4) + (1 - W[7]) * (D - (W[6] * (g - 3) * (10 - D)) / 9), 1, 10);
  m.at = t;
}

// ---- the player ----
function run(dense: boolean): string {
  const rng = makeRng(SEED);
  const T0 = new Date('2026-12-01T10:00:00').getTime();
  const s: GameState = newGame('S', 'student', T0 - DAY);
  s.flags.brotDone = true;
  s.flags.srsDense = dense;
  const memory = new Map<string, Memory>();
  let clock = T0;
  const pass = (ms: number) => {
    clock += ms;
    s.timeOffset = clock - Date.now();
  };
  let level = 1, day = 0, reviews = 0;
  const perDay: number[] = [];
  const share: Record<number, number[]> = { 30: [], 60: [] };
  const last30 = { cut: 0, other: 0 };

  /** One cold answer on an own word: right or wrong by the memory model. */
  const recall = (id: string, m: Memory): boolean => {
    const p = s.words[id];
    const gap = (clock - m.at) / DAY;
    const ok = rng() < (gap < 0.4 ? SAME_DAY : known(m, clock));
    if (gap >= 0.4) reviews++;
    if (gap >= 20 && p) last30[p.retired ? 'cut' : 'other']++;
    answered(m, ok, clock);
    return ok;
  };

  const fight = (w: Word) => {
    s.combo = 0;
    const b = startBattle(s, w, rng);
    b.notice = undefined;
    const m = memory.get(w.id);
    let asked = false;
    for (let i = 0; !b.outcome && i < 40; i++) {
      s.hp = 1e6;
      if (needsPhase(b) && !b.phase) b.phase = phaseOf(b)! as Article;
      const q = makeQuestion(s, b, 'attack', rng);
      const own = q.type === 'typed' || !!q.dict || q.type === 'cloze' || q.type === 'plural' || q.type === 'conj';
      const cold: Memory | undefined = own && !asked ? m : undefined;
      const ok = cold ? recall(w.id, cold) : rng() < NEARLY;
      asked ||= !!cold;
      const r = resolveTurn(s, b, 'attack', q, ok ? q.answer ?? '' : 'zzz', rng);
      if (r.phase) b.phase = phaseOf(b)! as Article;
      pass(ANSWER);
    }
    if (b.outcome === 'win') applyWin(s, b, rng);
    if (!m) memory.set(w.id, learn(rng(), clock, day));
    s.level = level;
    s.xp = 0;
    pass(8000);
  };

  /** Everything due at the 守火人. */
  const camp = () => {
    for (let round = 0; round < 30 && contextDueWords(s).length; round++) {
      const c = startCamp(s, rng);
      if (!c?.ids.length) return;
      c.grams = [];
      while (c.q) {
        const m = memory.get(c.q.review!);
        answerCamp(s, c, !m || recall(c.q.review!, m) ? c.q.answer ?? '' : 'zzz', rng);
        pass(ANSWER);
        s.level = level;
      }
    }
  };

  for (; day < DAYS; day++) {
    const region = REGIONS[Math.min(REGIONS.length - 1, Math.floor(day / MOVE))];
    s.region = region;
    level = s.level = region * 10 - 6;
    clock = T0 + day * DAY;
    pass(0);
    reviews = 0;
    camp();
    const fields = zonesOf(region).filter((z) => z.monsters);
    let fresh = 0, empty = 0, at = day;
    let field: SpawnPick[] = [];
    // From field to field until none holds a new word (up to NEW a day), a review or a check any more.
    for (let n = 0; n < 80 && empty <= fields.length; n++) {
      if (!field.length) {
        const z = fields[at % fields.length];
        field = pickSpawns(s, z.id, z.monsters!, new Set(), rng, { phraseOk: false }).filter((p) => !p.phrase && p.word.pos !== 'phr');
      }
      const i = field.findIndex((p) => (p.kind === 'new' ? fresh < NEW : p.verify || p.kind === 'due' || (s.words[p.word.id]?.stage ?? 0) < 3));
      if (i < 0) {
        field = [];
        at++;
        empty++;
        pass(60_000);
        continue;
      }
      empty = 0;
      const { word } = field.splice(i, 1)[0];
      if (!memory.has(word.id)) fresh++;
      fight(word);
    }
    perDay.push(reviews);
    for (const m of memory.values()) if (m.day0 < COHORT) share[day - m.day0]?.push(known(m, clock));
  }

  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const pct = (x: number) => `${Math.round(100 * x)}%`;
  const rows = keepRows(s, clock).map((r) => `隔 ${r.days} 天 ${pct(r.share ?? 0)}（${r.right}/${r.asked}）`).join(' · ');
  return `${dense ? '复习加密' : '平常    '}  ${rows}  |  30 天的答案里斩杀的词占 ${pct(last30.cut / Math.max(1, last30.cut + last30.other))}  |  学后 30 / 60 天还记得 ${pct(mean(share[30]))} / ${pct(mean(share[60]))}  |  每天复习 ${mean(perDay.slice(-30)).toFixed(1)} 次`;
}

console.log(`${DAYS} days · ${NEW} new words a day · seed ${SEED}${MEM === 1 ? '' : ` · memory ×${MEM}`}`);
for (const dense of [false, true]) if (!process.env.ONLY || (process.env.ONLY === 'dense') === dense) console.log(run(dense));
process.exit(0);
