// 语法题 (0.6.x–0.8 语法线, 游戏设计 十六「语法线」+ 语法教学统一框架 Lucas 2026-11-25): one shape for every grammar
// question, so the battle UI and the grader need only one new case. About eight in ten grammar questions hang on the
// word monsters (verbs get the sentence end, nouns the case / kein / mein / adjective ending); structures that
// belong to no word get their own monsters or dungeons (变音秘境, 介词秘境, 镜像怪, 词族秘境, 告示怪, 文章群怪).
//
// Answers are listed, never guessed: the grader compares against `answer` + `alts` after normalizing (case,
// punctuation, ae/oe/ue/ss), so a rule check never calls a right answer wrong.

import { normalize } from '../grading';
import { otherWording } from '../slotAlt';
import { gradePrep, type PrepInfo } from './prepGrade';

/** Which grammar system asked. Also the key of the 规则怪谈看板 that teaches it (boards.ts). */
export type GramSys =
  | 'kein'
  | 'nicht'
  | 'timePrep'
  | 'prepDat'
  | 'prepAcc'
  | 'datPron'
  | 'mein'
  | 'modal'
  | 'sep'
  | 'imp'
  | 'praetSein'
  | 'praetModal'
  | 'praet'
  | 'ablaut'
  | 'prep'
  | 'mirror'
  | 'wordfam'
  | 'wordform'
  | 'adj'
  | 'notice'
  | 'article'
  | 'struct'
  | 'twoway'
  | 'woher'
  | 'posVerb'
  | 'dblObj'
  | 'artSuffix'
  | 'compare'
  | 'connAdv'
  | 'negAdv'
  | 'k2'
  | 'future'
  | 'relative'
  | 'passive'
  | 'zuInf'
  | 'alsWenn'
  | 'plq'
  | 'nachdem'
  | 'indirect'
  | 'lassen'
  | 'passPast'
  | 'genitive'
  | 'genPrep'
  | 'nDecl'
  | 'nomAdj'
  | 'dblConj'
  | 'tempClause'
  | 'k1'
  | 'fvg'
  | 'passAlt'
  | 'nomPrep'
  | 'hinHer'
  | 'k2Past'
  | 'b2Conj'
  | 'concess'
  // 1.0.78 语法到 B2 (Lucas 2026-12-09 选 1 和 3)
  | 'v2'
  | 'klammer'
  | 'subOrder'
  | 'adjPrep'
  | 'sodass'
  | 'ohneZu'
  | 'relWas'
  | 'irgend'
  | 'modalPerf'
  | 'nominal'
  | 'report'
  | 'numbers'
  | 'rewrite'
  | 'timeline'
  | 'register'
  | 'listen'
  | 'blind'
  // 1.0.50 语法体检 选 4: A1–A2 grammar the 语法书 taught but no question asked.
  | 'wissen'
  | 'man'
  | 'doch'
  | 'wfrage'
  | 'dieser'
  | 'daWo'
  // 语法补全 7 (Lucas 2026-12-10): hand-written banks, src/data/grammar/gaps.ts
  | 'gerade'
  | 'measure'
  | 'subConj'
  | 'condV1'
  | 'brauchenZu'
  | 'postPrep'
  | 'perceive'
  | 'quantAdj'
  | 'passImp'
  | 'k2Strong'
  | 'zuPerf'
  | 'partPhrase'
  // A1–B1 考纲对照 1 (Lucas 2026-12-10): src/data/grammar/gaps2.ts
  | 'uhr'
  | 'datum'
  | 'artUse'
  | 'persAcc'
  | 'conjA'
  | 'demPron'
  // 考纲对照 第二版 (Lucas 2026-12-10): src/data/grammar/gaps3.ts
  | 'modalCombo'
  | 'passPerf'
  | 'partAdj'
  | 'einer'
  | 'esPlace'
  | 'mittelfeld'
  | 'particles'
  | 'quantDet'
  | 'timeSpan'
  | 'werden3'
  | 'einander'
  | 'artSense'
  | 'modalGuess'
  | 'fut2'
  | 'passK2'
  | 'longAttr'
  // 语法书补全 (1.0.114, Lucas 2026-12-24「12345全做」): src/data/grammar/gaps4.ts; alsOb from example sentences + more.ts
  | 'timeAdv'
  | 'degree'
  | 'negWord'
  | 'alsOb'
  | 'contrast'
  | 'condAlt'
  | 'textLink';

export interface GramTask {
  sys: GramSys;
  /** Task line in Chinese (what to do). */
  prompt: string;
  /** Big text: the sentence with ___, or the word. */
  focus: string;
  /** The answer shown when wrong. */
  answer: string;
  /** Other accepted answers. */
  alts?: string[];
  /** Shown when one of `alts` was typed: right, but the sentence itself has another word (den for einen). */
  altNote?: string;
  /** Choice question when set (the answer is one of them). */
  options?: string[];
  /** 0 choice, 1 typed, 2 hard (破甲), as in the 题型奖励表. */
  tier: 0 | 1 | 2;
  /** One-line rule shown after a wrong answer (in Chinese). */
  rule: string;
  /** The whole sentence, read aloud after answering. */
  full?: string;
  /** The sentence's Chinese. */
  zh?: string;
  /** A passage shown above the question (告示怪, 信件怪, 文章群怪). */
  passage?: string;
  /** Multi-step monsters (介词秘境 锁链怪): which lock this is, 0-based, and how many. */
  lock?: { i: number; of: number };
  /** The word this task is about, when it is a real word in the word list. */
  wordId?: string;
  /** Typed answers graded by key words instead of the whole answer (改写怪: 「规则查关键词」): every group needs one
   *  of its spellings (normalized) in the input. */
  keys?: string[][];
  /** Asked by a special monster (B2 怪种): its own hits land in full, other moves graze it. */
  special?: boolean;
  /** 词族秘境 contrast: the other word of the pair; a wrong answer marks this word 易混 with it. */
  mix?: string;
  /** 介词空 (blank: true) and the 介词秘境: the preposition and its kind, for the error weights and the grading. */
  pb?: PrepInfo;
  /** 语法书 entry the answer counts on, when the system alone doesn't say (改写题: every kind is sys 'rewrite'). */
  entry?: string;
  /** 改写题 (whole sentence typed): on a miss, say which words are missing or extra; when only the order is wrong,
   *  this hint. */
  order?: string;
}

const strip = (s: string) =>
  normalize(s)
    .replace(/\s*(…|\.\.\.|___)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Two-part answers (stehe … auf) also accept the parts joined by anything (stehe auf, stehe ... auf). */
export function gramKey(s: string): string {
  return strip(s);
}

export interface GramVerdict {
  ok: boolean;
  notes: string[];
  correct: string;
}

/** The task's sentence with `v` in its blank, or null when the blank can't be placed. */
function filled(t: GramTask, v: string): string | null {
  const parts = t.focus.split('___');
  if (!t.full || parts.length !== 2 || !t.full.startsWith(parts[0]) || !t.full.slice(parts[0].length).startsWith(t.answer)) return null;
  return parts[0] + v.trim() + t.full.slice(parts[0].length + t.answer.length);
}

/** 两种都对 (1.0.111): the blank stands by a noun with two articles or two plurals, and the answer fits the other one
 *  (in das Safe for in den Safe). The note that says so, or null. */
function alsoRight(t: GramTask, input: string, accepted: string[]): string | null {
  // A whole sentence to write (改写题) is its own full text.
  const whole = !t.focus.includes('___') && !t.options && t.answer.trim().split(/\s+/).length > 2;
  const at = (v: string) => (whole ? v : filled(t, v));
  const mine = input.trim() ? at(input) : null;
  if (!mine) return null;
  for (const a of accepted) {
    const note = otherWording(at(a)!, mine);
    if (note) return `你写的也对。原句是 ${t.answer}（${note}）`;
  }
  return null;
}

/** Grade a grammar task. Choice: exact option. Typed: the answer or an alt, normalized; a trailing bitte or
 *  punctuation never matters. */
export function gradeGram(t: GramTask, input: string): GramVerdict {
  if (t.pb?.blank) {
    const v = t.options ? (input === t.answer ? { ok: true } : gradePrep(input, t.answer, t.pb)) : gradePrep(input, t.answer, t.pb);
    const also = v.ok ? null : alsoRight(t, input, [t.answer, ...(t.pb.dets ?? []).map((d) => `${t.pb!.prep} ${d}`)]);
    if (also) return { ok: true, notes: [...(t.full ? [t.full] : []), also], correct: t.answer };
    return { ok: v.ok, notes: v.ok ? (t.full ? [t.full] : []) : [`正确答案：${t.answer}`, ...(t.full ? [t.full] : []), v.why ?? t.rule], correct: t.answer };
  }
  const accepted = [t.answer, ...(t.alts ?? [])];
  const same = (a: string, b: string) => gramKey(a).replace(/\bbitte\b/g, '').replace(/\s+/g, ' ').trim() === gramKey(b).replace(/\bbitte\b/g, '').replace(/\s+/g, ' ').trim();
  let ok: boolean;
  if (t.options) ok = input === t.answer || (t.alts ?? []).includes(input);
  else if (t.keys) {
    const k = ` ${normalize(input)} `;
    const words = k.trim().split(' ').filter(Boolean).length;
    ok = words >= Math.ceil(normalize(t.answer).split(' ').length / 2) && t.keys.every((g) => g.some((x) => k.includes(` ${x} `)));
  } else {
    ok = accepted.some((a) => same(a, input));
  }
  const also = ok || t.keys ? null : alsoRight(t, input, accepted);
  if (also) return { ok: true, notes: [...(t.full ? [t.full] : []), also], correct: t.answer };
  // 改写题 (whole-sentence answers): the full sentence is the answer itself, so it isn't repeated under 「正确答案」.
  const fullNote = t.full && t.full.trim() !== t.answer.trim() ? [t.full] : [];
  const notes = ok ? [...(t.full ? [t.full] : []), ...(t.altNote && !same(t.answer, input) && !(t.full && same(t.full, input)) ? [t.altNote] : [])] : [`正确答案：${t.answer}`, ...fullNote, ...(t.order && input.trim() ? [wordDiffNote([t.answer, ...(t.alts ?? [])], input, t.order)] : []), t.rule];
  return { ok, notes, correct: t.answer };
}

/** 改写题: what differs between the input and the closest accepted answer — missing words, extra words, or (same words)
 *  only the order. Compared like grading (case, punctuation, ae/oe/ue/ss don't matter); words shown as written. */
export function wordDiffNote(accepted: readonly string[], input: string, orderHint: string): string {
  const toks = (x: string) => x.replace(/[.,!?;:„“”"»«]/g, ' ').split(/\s+/).filter(Boolean).map((w) => ({ w, k: normalize(w) }));
  const mine = toks(input);
  let best: { missing: string[]; extra: string[] } | null = null;
  for (const a of accepted) {
    const left = [...mine];
    const missing: string[] = [];
    for (const t of toks(a)) {
      const i = left.findIndex((x) => x.k === t.k);
      if (i >= 0) left.splice(i, 1);
      else missing.push(t.w);
    }
    const cand = { missing, extra: left.map((x) => x.w) };
    if (!best || cand.missing.length + cand.extra.length < best.missing.length + best.extra.length) best = cand;
  }
  if (!best || (!best.missing.length && !best.extra.length)) return `词都对，顺序不对。${orderHint}`;
  return [best.missing.length ? `少了：${best.missing.join(' ')}` : '', best.extra.length ? `多了：${best.extra.join(' ')}` : ''].filter(Boolean).join('；') + '。';
}
