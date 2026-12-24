// 语法题挂在单词怪上 (语法教学统一框架, Lucas 2026-11-25): after a system unlocks, the word monster in front of you
// sometimes asks that system on its own word instead of the usual question. The first question of a new system
// always comes (with its 规则怪谈看板); after that about one attack question in four, at most two per fight.

import { chunks, goodOrders } from '../order';
import { shuffle, type Rng } from '../rng';
import { normalize } from '../grading';
import type { GameState } from '../state';
import type { Word } from '../types';
import type { GramSys, GramTask } from './task';
import { LINE_GENS, LINE_LV, LINE_TEXT } from './lines';
import { impTask, modalTask, sepTask } from './a1';
import { datPronTask, nichtTask, timePrepTask } from './a1b';
import { nichtAll, nichtHandAll } from './nicht';
import { impAll } from './impIn';
import { praetSeinTask, praetTask } from './praet';
import { praetAll } from './praetIn';
import { adjAll } from './adj';
import { keinAll, meinAll } from './realDet';
import { ablautFieldTask } from './dungeons';
import { mirrorTask } from './mirror';
import { boardDue, type ShownBoard } from './boards';
import { datPronAll, mirrorAll, praetModalAll, praetSeinAll, sepAll, timePrepAll, type Many } from './auto';
import { daWoAll, dieserAll, dochAll, manAll, wfrageAll, wissenAll } from './basics';
import { gramBlocked } from './block';
import { gramWeight } from './pickGram';
import { pastOf } from '../../data/past';
import { WORD_BY_ID } from '../../data/words';
import { GAP_LV, GAP_SYSTEMS, LINE_MORE_SYSTEMS, gapTaskOn, impFormTask, lineMoreTaskOn } from './gaps';

/** Unlock levels (游戏设计 十六「语法线」). */
export const GRAM_LV: Partial<Record<GramSys, number>> = {
  kein: 5,
  nicht: 5,
  mein: 6,
  modal: 8,
  timePrep: 10,
  sep: 12,
  imp: 14,
  datPron: 15,
  praetSein: 21,
  praetModal: 33,
  adj: 41,
  praet: 81,
  mirror: 35,
  // 1.0.50 语法体检 选 4
  man: 16,
  wissen: 18,
  doch: 19,
  wfrage: 22,
  dieser: 31,
  daWo: 41,
  /** 变音秘境: only verbs whose family floor is cleared. */
  ablaut: 24,
  ...LINE_LV,
  // 语法补全 7 (Lucas 2026-12-10)
  ...GAP_LV,
};

export const GRAM_CFG = { chance: 0.25, perFight: 2 };

type Gen = (s: GameState, w: Word, rng: Rng) => GramTask | null;

/** 考纲对照 3 (Lucas 2026-12-10): a sentence that also needs a grammar the player hasn't reached yet is not asked —
 *  Konjunktiv I (er sei, ob ich könne) and the modal perfect (hätte anrufen sollen) before 121, «als wäre» and the
 *  past subjunctive (hätte gemacht) before 101 — unless that grammar is what the question is about. */
const LATE: Array<{ lv: number; re: RegExp; own: GramSys[] }> = [
  { lv: 121, re: /\b(könne|müsse|solle|wolle|dürfe)\b|\b(er|sie|es|man) (habe|werde|sei)\b|, [^.!?]*\bsei\b/i, own: ['k1', 'report', 'indirect'] },
  { lv: 121, re: /\b(hätte|hätten|hättest|habe|hat|haben|hatte)\b[^.!?]* [a-zäöüß]+en (müssen|können|sollen|dürfen|wollen)\b/, own: ['modalPerf'] },
  { lv: 101, re: /\bals (wäre|wären|hätte|hätten|würde|könnte|sei)\b/, own: ['alsWenn'] },
  { lv: 101, re: /\b(hätte|hätten|hättest|wäre|wären|wärst)\b[^.!?,]* (ge[a-zäöüß]+(t|en)|[a-zäöüß]+iert)\b/, own: ['k2Past', 'k2Strong'] },
];
export function tooLate(t: GramTask, level: number): boolean {
  const text = t.full ?? t.focus.replace('___', t.answer);
  return LATE.some((x) => level < x.lv && !x.own.includes(t.sys) && x.re.test(text));
}

/** A hand-written generator (one random task) plus the 1.0.50 ones found in the word's examples (every task), minus the
 *  questions Claude 复查 blocked. */
const mix =
  (hand: Gen | null, ...autos: Many[]): Gen =>
  (s, w, rng) => {
    const xs: GramTask[] = [];
    // A hand-written generator draws one at random: a few more draws when the one drawn is blocked.
    for (let i = 0; hand && i < 6; i++) {
      const h = hand(s, w, rng);
      if (!h) break;
      if (!gramBlocked(h)) {
        xs.push(h);
        break;
      }
    }
    for (const a of autos) xs.push(...a(w, s.level));
    const ok = xs.filter((t) => !gramBlocked(t) && !tooLate(t, s.level));
    if (!ok.length) return null;
    const t = ok[Math.floor(rng() * ok.length)];
    // Ja / Nein / Doch and wer / wen / wem / was keep their order; everywhere else the right answer has no fixed place.
    return t.options && t.sys !== 'doch' && t.sys !== 'wfrage' ? { ...t, options: shuffle(rng, [...t.options]) } : t;
  };

const IMP_FORM = mix((_s, w, rng) => impFormTask(w, rng), impAll);
const IMP_ASK = mix((_s, w) => impTask(w));
const PRAET_IN = mix(null, praetAll);
const PRAET_FORM = mix((_s, w, rng) => praetTask(w, rng));

const GENS: Partial<Record<GramSys, Gen>> = {
  kein: mix(null, keinAll),
  nicht: mix((_s, w, rng) => nichtTask(w, rng), nichtAll, nichtHandAll),
  mein: mix(null, meinAll),
  modal: mix((_s, w, rng) => modalTask(w, rng)),
  timePrep: mix((_s, w, rng) => timePrepTask(w, rng), timePrepAll),
  sep: mix((_s, w, rng) => sepTask(w, rng), sepAll),
  // The form of the verb (Komm! / Kommt! / Kommen Sie!), by hand and in the word's own sentences (1.0.115). «Geben Sie mir
  // bitte einen Tee.» asks for the noun's accusative: only where there is nothing else, and one time in four.
  imp: (s, w, rng) => IMP_FORM(s, w, rng) ?? (rng() < 0.25 ? IMP_ASK(s, w, rng) : null),
  datPron: mix((_s, w, rng) => datPronTask(w, rng), datPronAll),
  praetSein: mix((_s, w, rng) => praetSeinTask(w, rng), praetSeinAll),
  praetModal: mix(null, praetModalAll),
  adj: mix(null, adjAll),
  // In a sentence; the form alone now and then, and only of an irregular verb (1.0.115).
  praet: (s, w, rng) => PRAET_IN(s, w, rng) ?? (rng() < 0.3 && pastOf(w.de)?.pp ? PRAET_FORM(s, w, rng) : null),
  ablaut: mix((s, w, rng) => ablautFieldTask(s, w, rng)),
  mirror: mix((s, w, rng) => mirrorTask(w, rng, s.level), mirrorAll),
  man: mix(null, manAll),
  wissen: mix(null, wissenAll),
  doch: mix(null, dochAll),
  wfrage: mix(null, wfrageAll),
  dieser: mix(null, dieserAll),
  daWo: mix(null, daWoAll),
  ...Object.fromEntries(Object.entries(LINE_GENS).map(([k, g]) => [k, mix((_s: GameState, w: Word, rng: Rng) => g!(w, rng))])),
  ...Object.fromEntries(GAP_SYSTEMS.map((sys) => [sys, mix((_s: GameState, w: Word, rng: Rng) => gapTaskOn(sys, w, rng))])),
};

// 考纲对照 2: grammars found only in example sentences also ask their hand-written items (half the time when both can).
for (const sys of LINE_MORE_SYSTEMS) {
  const found = GENS[sys]!;
  GENS[sys] = (s, w, rng) => {
    const a = found(s, w, rng);
    const b = lineMoreTaskOn(sys, LINE_TEXT[sys], w, rng);
    const b2 = b && !gramBlocked(b) ? b : null;
    return a && b2 ? (rng() < 0.5 ? a : b2) : (a ?? b2);
  };
}

// 考纲对照 5 (Lucas 2026-12-10): from 30, half of the word-order choices become typing — the start the right and the
// wrong sentence share is given, the rest is shown as 3–5 shuffled chunks to type in order. Only a single clause (no
// comma in the part to type), so the order asked is the one the rule fixes.
/** 1.0.110: every other order of the rest that is good German counts as well (core/order.ts); a sentence where that can't be
 *  told stays a choice. */
const PRON = /^(mich|dich|ihn|uns|euch|mir|dir|ihm|ihr|ihnen|sich)$/i;
export const TYPED_ORDER: GramSys[] = ['v2', 'klammer', 'subOrder', 'connAdv', 'dblObj'];
export const TYPED_ORDER_LV = 30;
export function typedOrder(t: GramTask, rng: Rng): GramTask | null {
  if (!t.options || t.options.length !== 2) return null;
  const right = t.answer;
  const wrong = t.options.find((o) => o !== right)!;
  const a = right.split(' ');
  const b = wrong.split(' ');
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  const prefix = a.slice(0, n).join(' ');
  const rest = a.slice(n).join(' ');
  if (/[,;:]/.test(rest.replace(/[.!?]$/, ''))) return null;
  // An article or adjective chunk sticks to the noun after it (eine zweite + Bettdecke).
  const cs: string[] = [];
  for (const c of chunks(rest)) {
    const prev = cs[cs.length - 1];
    if (prev && cs.length > 1 && /^[A-ZÄÖÜ]/.test(c) && !/^[A-ZÄÖÜ]/.test(prev)) cs[cs.length - 1] = `${prev} ${c}`;
    else cs.push(c);
  }
  if (cs.length < 3 || cs.length > 5 || new Set(cs).size !== cs.length) return null;
  if (t.sys === 'dblObj' && cs.length > 3) return null;
  const all = goodOrders(right);
  if (!all) return null;
  const lead = prefix ? `${normalize(prefix)} ` : '';
  // 双宾语 asks for the pronoun in front: orders that move it (Fällt ein Beispiel dir ein?) don't count there.
  const at = (x: string) => x.split(' ').findIndex((w) => PRON.test(w));
  const own = right.replace(/[.!?]$/, '').split(' ').slice(n).join(' ');
  const rests = all.filter((x) => normalize(x).startsWith(lead)).map((x) => x.split(' ').slice(n).join(' ')).filter((x) => t.sys !== 'dblObj' || at(x) === at(own));
  const good = new Set(rests.map(normalize));
  let shown = shuffle(rng, [...cs]);
  for (let i = 0; i < 8 && good.has(normalize(shown.join(' '))); i++) shown = shuffle(rng, [...cs]);
  if (good.has(normalize(shown.join(' ')))) shown = [...cs.slice(1), cs[0]];
  const end = /[.!?]$/.test(rest) ? rest.slice(-1) : '';
  const answer = cs.join(' ');
  return {
    ...t,
    prompt: `排句 · ${t.prompt.replace(/：选语序正确的一句$/, '')}：把词块排好，接着打完这句 · ${t.zh ?? ''}`.replace(/ · $/, ''),
    focus: `${prefix ? `${prefix} ` : ''}___${end}　　${shown.join('  /  ')}`,
    answer,
    alts: [right, ...rests.slice(1).flatMap((x) => [x, `${prefix} ${x}`.trim()])],
    altNote: `你的语序也对。原句：${right}`,
    options: undefined,
    tier: 1,
    order: t.rule,
  };
}
for (const sys of TYPED_ORDER) {
  const base = GENS[sys]!;
  GENS[sys] = (s, w, rng) => {
    const t = base(s, w, rng);
    if (!t || s.level < TYPED_ORDER_LV || rng() >= 0.5) return t;
    return typedOrder(t, rng) ?? t;
  };
}

/** Every grammar with a generator (for the 复查 export and tests). */
export const GRAM_SYSTEMS = Object.keys(GENS) as GramSys[];

/** 学习主线 直接验收: one task of this grammar on this word, or null. */
export function gramTaskOf(s: GameState, sys: GramSys, w: Word, rng: Rng): GramTask | null {
  return GENS[sys]?.(s, w, rng) ?? null;
}

export function gramOpen(s: GameState, sys: GramSys): boolean {
  const lv = GRAM_LV[sys];
  return lv !== undefined && s.level >= lv;
}

/** How many met words a grammar the monster's sentences can't show is looked for on (借句). */
const BORROW_TRIES = 300;

/** A grammar task on this word right now, or null (then the usual question). `asked` = grammar questions this fight.
 *  1.0.50 (语法体检 选 1): which grammar is asked follows the player — weak, long-unseen and newly opened grammar
 *  comes first, mein / kein / 词尾 already mastered rarely (pickGram.ts). When the chosen grammar can't be asked on this
 *  monster's own sentences, a sentence of another word the player has met is borrowed; only monsters that can ask
 *  some grammar ask any, so the share of grammar questions stays what it was. */
export function gramFor(s: GameState, w: Word, rng: Rng, asked = 0): { task: GramTask; board: ShownBoard | null } | null {
  if (asked >= GRAM_CFG.perFight) return null;
  const open = GRAM_SYSTEMS.filter((sys) => gramOpen(s, sys));
  const tasks: GramTask[] = [];
  for (const sys of open) {
    const t = GENS[sys]!(s, w, rng);
    if (t) tasks.push(t);
  }
  if (!tasks.length) return null;
  // A system whose board hasn't been shown comes first and always.
  const fresh = tasks.find((t) => boardDue(s, t.sys));
  if (fresh) return { task: fresh, board: boardDue(s, fresh.sys) };
  if (rng() >= GRAM_CFG.chance) return null;
  const sys = weighted(rng, open, (k) => gramWeight(s, k));
  const own = tasks.find((t) => t.sys === sys);
  if (own) return { task: own, board: null };
  const met = Object.keys(s.words).filter((id) => id !== w.id && WORD_BY_ID[id]);
  const start = Math.floor(rng() * Math.max(1, met.length));
  for (let i = 0; i < Math.min(BORROW_TRIES, met.length); i++) {
    const t = GENS[sys]!(s, WORD_BY_ID[met[(start + i) % met.length]], rng);
    if (t) return { task: t, board: boardDue(s, t.sys) };
  }
  return { task: weighted(rng, tasks, (t) => gramWeight(s, t.sys)), board: null };
}

function weighted<T>(rng: Rng, xs: T[], wt: (x: T) => number): T {
  const ws = xs.map(wt);
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) if ((r -= ws[i]) <= 0) return xs[i];
  return xs[xs.length - 1];
}
