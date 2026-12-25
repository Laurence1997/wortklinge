// Boss fight: a timed conversation. Each answer in a full sentence lands a hit.

import { BOSS_QUESTIONS, modelFor, type BossQuestion } from '../data/boss';
import { boss2Questions } from '../data/boss2';
import { LINA_NAME_Q, linaQuestions } from '../data/lina';
import { usesDu, weberQuestions } from '../data/weber';
import { identifyQuestion } from './identify';
import { boss3Questions, makeBoard, refreshTimeQuestion, type Board } from '../data/boss3';
import { CONFIG, levelGapMult } from './config';
import { slipZh } from './finite';
import { LATER_BOSS } from '../data/bossesLater';
import { normalize } from './grading';
import { pick, shuffle, type Rng } from './rng';
import { maxHp, throughCoat, throughGlasses, type GameState } from './state';
import { BOSS_ENTRY } from '../data/bossEntries';

export interface BossFight {
  /** 1 = 无名的邻居, 2 = 吞秤者, 3 = 晚点之王, 4 = 幽灵检票员 Lina (elite: a miss is a fine, not damage), 5 = 秩序会登记表 (untimed, no damage), 6 = Mira 的紫装鉴定 (one untimed cloze). */
  /** 7 = a region 4–12 boss (0.7/0.8, `region` says which; data in src/data/bossesLater.ts). */
  which: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  region?: number;
  /** Lina: her HP is out and she asks «Wie heiße ich?». */
  finalAsked?: boolean;
  /** 晚点之王: the departure board (shifts by ten minutes at half HP). */
  board?: Board;
  /** 晚点之王: the delay was just announced (shown with the next question). */
  delayNow?: boolean;
  hp: number;
  maxHp: number;
  queue: BossQuestion[];
  current: BossQuestion;
  asked: string;
  seconds: number;
  healing: boolean;
  healUsed: boolean;
  turn: number;
  outcome: null | 'win' | 'lose';
  misses: Array<{ asked: string; answer: string; model: string }>;
  /** 驳回书: Frau Weber's help (ready = the next right answer counts twice). */
  assist?: 'ready' | 'used';
  /** 首领战标出考哪几条 (Lucas 2026-12-10 选 12): this fight's answers per 语法书 entry, [right, asked]. */
  book?: Record<string, [number, number]>;
  /** 1.0.122「一场里的出题顺序」: everything asked so far: the question, what was on screen, the answer it wants. */
  had?: Array<{ id: string; shown: string; topic: string }>;
  /** Missed questions, to be asked again when the round is through. */
  again?: BossQuestion[];
}

/** The boss of a fight as a key of BOSS_ENTRY ('1'–'3', region 4–20); null for the story fights (Lina, Weber, 鉴定). */
export function bossKey(f: Pick<BossFight, 'which' | 'region'>): string | null {
  if (f.which === 7) return f.region ? String(f.region) : null;
  return f.which <= 3 ? String(f.which) : null;
}

/** The 语法书 entry a boss question asks, if any (src/data/bossEntries.ts). */
export function bossEntryOf(key: string | null, qid: string): string | null {
  const m = key ? BOSS_ENTRY[key] : undefined;
  if (!m) return null;
  return m[qid] ?? m[qid.split('-')[0]] ?? m[qid.replace(/\d+$/, '')] ?? null;
}

/** Every entry a boss asks, in table order (登场卡「这一战考」). */
export function bossEntries(key: string | null): string[] {
  return [...new Set(Object.values((key && BOSS_ENTRY[key]) || {}))];
}

/** Count one answered boss question on this fight's tally (the caller counts it on the 语法书). A timeout or a
 *  「Abgelehnt」 stamp (du towards an office) is not a grammar answer: null. */
export function bossTally(f: BossFight, qid: string, v: Pick<BossVerdict, 'ok' | 'healed' | 'damageTaken'>, timedOut: boolean): string | null {
  const entry = bossEntryOf(bossKey(f), qid);
  if (!entry || timedOut || (!v.ok && v.healed && !v.damageTaken)) return null;
  const t = ((f.book ??= {})[entry] ??= [0, 0]);
  t[0] += v.ok ? 1 : 0;
  t[1] += 1;
  return entry;
}

/** 驳回书: du towards an office, or slang. */
const RUDE = /\b(?:du|dich|dir|dein|deine|deinen|deinem|deiner|hey|hi|ey|krass|bock|alter|digga|nee|noe|quatsch)\b/;

/** First-time and later time limits of the region 4–12 bosses (as 吞秤者 and 晚点之王). */
export const LATER_BOSS_SECONDS = { first: 45, later: 30 };

export function startBoss(s: GameState, rng: Rng, which: 1 | 2 | 3 | 4 | 5 | 6 | 7 = 1, single?: BossQuestion, region?: number): BossFight {
  if (which === 7) {
    const b = LATER_BOSS[region ?? 0];
    if (!b) throw new Error(`no boss for region ${region}`);
    const queue = b.questions(rng);
    const current = queue.shift()!;
    return {
      which, region: b.region, hp: b.hp, maxHp: b.hp, queue, current, asked: pick(rng, current.ask),
      seconds: s.flags[`boss${b.region}Kills`] ? LATER_BOSS_SECONDS.later : LATER_BOSS_SECONDS.first,
      healing: false, healUsed: false, turn: 1, outcome: null, misses: [],
    };
  }
  if (which === 6) {
    const current = single ?? identifyQuestion(s, rng);
    return { which, hp: 1, maxHp: 1, queue: [], current, asked: current.ask[0], seconds: 0, healing: false, healUsed: true, turn: 1, outcome: null, misses: [] };
  }
  if (which === 5) {
    const queue = weberQuestions(rng);
    const current = queue.shift()!;
    return { which, hp: 5, maxHp: 5, queue, current, asked: pick(rng, current.ask), seconds: 0, healing: false, healUsed: true, turn: 1, outcome: null, misses: [] };
  }
  if (which === 4) {
    const queue = linaQuestions(rng);
    const current = queue.shift()!;
    const L = CONFIG.lina;
    return { which, hp: L.hp, maxHp: L.hp, queue, current, asked: pick(rng, current.ask), seconds: L.seconds, healing: false, healUsed: true, turn: 1, outcome: null, misses: [] };
  }
  if (which === 3) {
    const board = makeBoard(rng);
    const queue = boss3Questions(rng, board);
    const current = queue.shift()!;
    const B = CONFIG.boss3;
    return {
      which, board, hp: B.hp, maxHp: B.hp, queue, current, asked: pick(rng, current.ask),
      seconds: s.flags.boss3Kills ? B.laterSeconds : B.firstTimeSeconds,
      healing: false, healUsed: false, turn: 1, outcome: null, misses: [],
    };
  }
  if (which === 2) {
    const queue = boss2Questions(rng, true);
    const current = queue.shift()!;
    const B = CONFIG.boss2;
    return {
      which, hp: B.hp, maxHp: B.hp, queue, current, asked: pick(rng, current.ask),
      seconds: s.flags.boss2Kills ? B.laterSeconds : B.firstTimeSeconds,
      healing: false, healUsed: false, turn: 1, outcome: null, misses: [],
    };
  }
  const first = ['greet', 'name', 'origin'].map((id) => BOSS_QUESTIONS.find((q) => q.id === id)!);
  const rest = shuffle(
    rng,
    BOSS_QUESTIONS.filter((q) => !['greet', 'name', 'origin'].includes(q.id)),
  );
  const queue = [...first, ...rest];
  const current = queue.shift()!;
  return {
    which,
    hp: CONFIG.boss.hp,
    maxHp: CONFIG.boss.hp,
    queue,
    current,
    asked: pick(rng, current.ask),
    seconds: s.flags.bossKills ? CONFIG.boss.laterSeconds : CONFIG.boss.firstTimeSeconds,
    healing: false,
    healUsed: false,
    turn: 1,
    outcome: null,
    misses: [],
  };
}

/** The answer a question wants, and what it puts on screen: its words, and the price tag, board or map that goes with them. */
const topic = (q: BossQuestion): string => (q.models ?? [q.model]).join('|');
const shown = (q: BossQuestion, asked: string): string => `${asked}|${q.visual ?? ''}`;

/** The wordings of a question that were not on screen yet in this fight. */
const unsaid = (f: BossFight, q: BossQuestion): string[] => q.ask.filter((a) => !f.had?.some((h) => h.shown === shown(q, a)));

/** Puts a question, in words it has not used yet if there are any. */
function put(f: BossFight, q: BossQuestion, rng: Rng): void {
  const left = unsaid(f, q);
  f.current = q;
  f.asked = pick(rng, left.length ? left : q.ask);
}

/** The next question (1.0.122「一场里的出题顺序」): first what this round has not asked yet, in its order; then what you
 *  missed; then a new round (a few draws, since prices, times and sentences in them differ), the least known first. Never
 *  the question just answered, nor the same one with another price. False = it had to take one you already answered word
 *  for word: there is nothing new left to ask. */
function askNext(f: BossFight, rng: Rng, draw: () => BossQuestion[]): boolean {
  const last = f.current;
  const had = f.had ?? [];
  const other = (q: BossQuestion) => q.id !== last.id;
  const asked = (q: BossQuestion) => had.some((h) => h.id === q.id);
  let next = f.queue.find((q) => other(q) && !asked(q)) ?? f.again?.find(other);
  let fresh = true;
  if (!next) {
    const all = [...f.queue, ...draw(), ...draw(), ...draw()];
    const pool = all.some(other) ? all.filter(other) : all;
    // 0 = never asked, 1 = wants another answer (the price, the time, the sentence), 2 = the same answer to other words,
    // 3 = word for word what it asked before
    const known = (q: BossQuestion) => (!asked(q) ? 0 : !unsaid(f, q).length ? 3 : had.some((h) => h.topic === topic(q)) ? 2 : 1);
    const at = (q: BossQuestion) => had.map((h) => h.id).lastIndexOf(q.id);
    next = [...pool].sort((a, b) => known(a) - known(b) || at(a) - at(b))[0];
    fresh = known(next) < 3;
    f.queue = [];
  }
  f.queue = f.queue.filter((q) => q !== next);
  f.again = f.again?.filter((q) => q !== next);
  put(f, next, rng);
  return fresh;
}

/** Questions that open a talk: asked once, never again in a new round. */
const OPENERS = new Set(['greet', 'open', 'intro']);

/** 1.0.12 试玩 20: a boss pays its full XP and gold on the first kill and on the first kill of each day; a replay the
 *  same day pays half (about what the same minutes in the field pay), never nothing. `dayN` counts today's kills.
 *  Lucas 2026-11-28「按推荐」: a replay (any kill after the very first) of a boss more than BOSS_REPLAY_GAP levels below
 *  you also takes the field's level-gap share (levelGapMult: ×0.2 at 11–20 below, nothing past 20), XP and gold alike,
 *  still never under 10 — a Lv180 player re-fighting bosses 1–19 each day got ~26k XP in ~2 h. First kills unchanged. */
export const BOSS_REPLAY_SHARE = 0.5;
export const BOSS_REPLAY_GAP = 10;
/** Levels of the region 1–3 bosses (无名的邻居 at CONFIG.boss.minLevel, 吞秤者 Lv18, 晚点之王 Lv28); 4–20 in LATER_BOSS. */
export const EARLY_BOSS_LEVEL = { 1: 8, 2: 18, 3: 28 } as const;
export function bossPay(base: number, first: boolean, dayN: number, playerLevel?: number, bossLevel?: number): number {
  const share = first || dayN <= 1 ? 1 : BOSS_REPLAY_SHARE;
  const far = !first && playerLevel !== undefined && bossLevel !== undefined && playerLevel - bossLevel > BOSS_REPLAY_GAP;
  const gap = far ? levelGapMult(playerLevel, bossLevel) : 1;
  if (share === 1 && gap === 1) return base;
  return Math.max(10, Math.round((base * share * gap) / 10) * 10);
}

export interface BossVerdict {
  ok: boolean;
  note: string | null;
  model: string;
  damageTaken: number;
  healed: boolean;
  /** 登记表: this line is asked again after another one, not at once. */
  later?: boolean;
}

/** What people say before they answer; no pattern has to know it (Guten Tag, mein Name ist …). */
const LEAD = /^(?:(?:ja|nein|doch|also|naja|na|hm|aeh|gut|okay|ok|klar|natuerlich|guten (?:tag|morgen|abend)|hallo|entschuldigung|bitte|danke|leider|genau|moment|ach) )+/;

/** Does this answer count? Right answers with a verb that surely does not fit its subject, or stands in the wrong place,
 *  still count (it is a talk against the clock), but the slip is named. */
export function judgeBoss(q: BossQuestion, input: string): { ok: boolean; note: string | null } {
  const n = normalize(input);
  const bare = n.replace(LEAD, '');
  const hit = (re: RegExp) => re.test(n) || (bare !== n && re.test(bare));
  const graded = q.grade ? q.grade(input) : null;
  const tip = graded?.ok ? undefined : q.tips?.find(([re]) => hit(re));
  const ok = (graded ? graded.ok : q.accept.some(hit)) || !!tip;
  let note: string | null = (tip ? tip[1] : graded?.note) ?? null;
  if (!ok) for (const [re, msg] of q.traps ?? []) if (hit(re)) note = msg;
  if (ok && !note) {
    const slip = slipZh(input);
    if (slip) note = `听懂了，算对。小错：${slip}。`;
  }
  return { ok, note };
}

export function answerBoss(s: GameState, f: BossFight, input: string, rng: Rng, timedOut = false): BossVerdict {
  const q = f.current;
  const n = normalize(input);
  const judged = timedOut ? { ok: false, note: null } : judgeBoss(q, input);
  const ok = judged.ok;
  let note = judged.note;
  // 1.0.12 试玩 55: a timeout is said once, in the header (the UI writes 「时间到了」), not again as a note.
  if (timedOut) note = null;
  const model = modelFor(q, f.asked).replace('{name}', s.name || 'Lucas');
  f.had = [...(f.had ?? []), { id: q.id, shown: shown(q, f.asked), topic: topic(q) }];
  if (!ok) f.again = [...(f.again ?? []), q];
  let damageTaken = 0;
  let healed = false;
  if (f.which === 6) {
    // 鉴定: one try; wrong still reveals the item, just without the better roll.
    if (!ok) f.misses.push({ asked: f.asked, answer: input, model });
    f.hp = 0;
    f.outcome = 'win';
    return { ok, note, model, damageTaken: 0, healed: false };
  }
  if (f.which === 5) {
    // 登记表: untimed and harmless. du towards Frau Weber is not wrong, but has to be said again with Sie;
    // any answer that does not fit is asked again (the form is only handed in complete).
    const du = usesDu(input);
    const fine = ok && !du;
    if (du) note = 'Frau Weber 皱眉：「Wie bitte?」请用 Sie / Ihr 再说一次。';
    if (!fine) {
      // 1.0.122: du is said again with Sie at once; an answer that does not fit (its model was just shown) comes again
      // after another line of the form.
      const later = !du && f.queue.length > 0;
      if (!du) {
        f.misses.push({ asked: f.asked, answer: input, model });
        if (later) {
          f.queue.push(q);
          put(f, f.queue.shift()!, rng);
        }
      }
      f.turn += 1;
      return { ok: false, note, model, damageTaken: 0, healed: false, later };
    }
    f.hp -= 1;
    if (f.hp <= 0) f.outcome = 'win';
    else put(f, f.queue.shift()!, rng);
    f.turn += 1;
    return { ok: true, note, model, damageTaken: 0, healed: false };
  }
  if (f.which === 4) {
    // Lina never hurts you: a miss is a fine and she is gone; her last question is her name.
    if (!ok) {
      s.combo = 0;
      f.misses.push({ asked: f.asked, answer: input, model });
      f.outcome = 'lose';
      return { ok, note, model, damageTaken: 0, healed: false };
    }
    s.combo += 1;
    if (f.finalAsked) {
      f.outcome = 'win';
      return { ok, note, model, damageTaken: 0, healed: false };
    }
    f.hp -= 1;
    if (f.hp <= 0) {
      f.finalAsked = true;
      f.current = LINA_NAME_Q;
      f.asked = pick(rng, f.current.ask);
    } else askNext(f, rng, () => linaQuestions(rng).slice(1));
    f.turn += 1;
    return { ok, note, model, damageTaken: 0, healed: false };
  }
  // 驳回书 (游戏设计 四, row 11): du or slang is stamped 「abgelehnt」 and heals it; a right formal answer cracks the
  // stamp. Frau Weber steps in once at half HP: the next right answer cracks two pieces.
  const formal = f.which === 7 && !!LATER_BOSS[f.region ?? 0]?.formal;
  if (formal && !timedOut && RUDE.test(n)) {
    s.combo = 0;
    f.misses.push({ asked: f.asked, answer: input, model });
    f.hp = Math.min(f.maxHp, f.hp + 1);
    f.turn += 1;
    return { ok: false, note: '「Abgelehnt.」它盖了个章，回了血。对机关要用 Sie 和正式说法。', model, damageTaken: 0, healed: true };
  }
  if (ok) {
    f.hp -= formal && f.assist === 'ready' ? 2 : 1;
    if (formal && f.assist === 'ready') {
      f.assist = 'used';
      note = 'Frau Weber 在旁边点头：「Genau so.」印章裂开了两块。';
    }
    s.combo += 1;
  } else {
    s.combo = 0;
    f.misses.push({ asked: f.asked, answer: input, model });
    damageTaken = Math.max(1, Math.round(maxHp(s) * 0.2 * throughCoat(s) * throughGlasses(s)));
    s.hp -= damageTaken;
    if (f.healing) {
      f.hp = Math.min(f.maxHp, f.hp + 2);
      healed = true;
    }
  }
  f.healing = false;
  f.delayNow = false;
  if (f.hp <= 0) f.outcome = 'win';
  else if (s.hp <= 0) {
    s.hp = 0;
    f.outcome = 'lose';
  } else {
    // Once per fight, at low HP, it announces a rest (Lv8 lesson: finish it before it heals).
    if (f.hp <= CONFIG.boss.healAt && !f.healUsed) {
      f.healing = true;
      f.healUsed = true;
    }
    if (formal && !f.assist && f.hp <= f.maxHp / 2) {
      f.assist = 'ready';
      note = (note ? note + ' ' : '') + 'Frau Weber 从门口走进来：「Ich helfe Ihnen. Bleiben Sie höflich.」下一句答对，印章裂开两块。';
    }
    // 晚点之王 at half HP: «Der Zug hat zehn Minuten Verspätung.» Every time on the board moves ten minutes on.
    if (f.board && !f.board.delay && f.hp <= f.maxHp / 2) {
      f.board.delay = 10;
      f.delayNow = true;
      f.queue = f.queue.map((x) => refreshTimeQuestion(rng, x, f.board!));
      f.again = f.again?.map((x) => refreshTimeQuestion(rng, x, f.board!));
    }
    const fresh = askNext(f, rng, () =>
      f.which === 7 ? LATER_BOSS[f.region!]!.questions(rng).filter((x) => !OPENERS.has(x.id))
      : f.which === 3 ? boss3Questions(rng, f.board!)
      : f.which === 2 ? boss2Questions(rng, false)
      : shuffle(rng, BOSS_QUESTIONS.filter((x) => !OPENERS.has(x.id))));
    // Every question it knows is answered: it falls, like a monster with nothing left to ask, instead of asking again.
    if (ok && !fresh && !f.again?.length) {
      f.hp = 0;
      f.outcome = 'win';
      note = (note ? note + ' ' : '') + '它会问的，你全都答上了。它再也问不出新的来。';
    }
    f.turn += 1;
  }
  return { ok, note, model, damageTaken, healed };
}
