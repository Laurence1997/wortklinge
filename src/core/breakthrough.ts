// A1 突破试炼 (0.6 第 6 块, 30 级, 考官): four parts of 8 questions on words you have met in regions 1–3
// (语法 added in 0.6.x, see grammarQs).
// 听: hear a sentence (or the word), pick what it means. 读: a sentence with a blank, pick the word.
// 写: four words from the Chinese, nouns with the article, and (1.0.115) four whole sentences, their words given in
// dictionary form. Each part needs 5 of 8. No damage, no penalty, retry any time.
// Passing all four sets flags.a1Passed + flags.a1Grammar and the title 「A1 突破者」. In 0.6 the cap stays at 30 (A2 opens in 0.7);
// the XP over the cap is kept up to one level, as before.

import { gendersOf } from './bothRight';
import { EXAMPLES, caseClozes, clozeOptions, makeCloze, pronounClozes, sentencesWithZh, slotReason } from './cloze';
import { gradeTyped, normalize } from './grading';
import { readSentence, usesConj } from './readSentence';
import { CONJ, PERSON_LABEL, askable, subjectOf, type Person } from '../data/verbs';
import { PERFEKT, perfektParts } from '../data/perfekt';
import { shuffle, type Rng } from './rng';
import type { GameState } from './state';
import type { Word } from './types';
import { hasArticleQuestion, WORDS, zhWithPos } from '../data/words';
import { sameMeaning } from './screen';
import { pickWhole, type Whole, type WholeKind } from './whole';
import { STAGE_DEF, type Stage } from './stages';
import { LINE_GENS } from './gram/lines';
import { adjAll } from './gram/adj';
import { one, praetModalAll } from './gram/auto';
import { mirrorTask } from './gram/mirror';
import { praetAll } from './gram/praetIn';
import type { GramSys, GramTask } from './gram/task';
import { entryForSys } from './gram/bookStat';
import { gapTaskOn } from './gram/gaps';
import type { TrialAnswer } from './gram/trialReport';
import { flat } from './askOrder';

/** sentences: how many of the eight in 写 are whole sentences. */
export const BREAK = { from: 30, perPart: 8, pass: 5, sentences: 4 };

export type ExamPart = 'listen' | 'read' | 'write' | 'grammar';
export const PART_ZH: Record<ExamPart, string> = { listen: '听', read: '读', write: '写', grammar: '语法' };
export const PARTS: ExamPart[] = ['listen', 'read', 'write', 'grammar'];

export interface ExamQ {
  part: ExamPart;
  word: Word;
  /** Read aloud (listen part). */
  say?: string;
  /** What is shown: nothing for listen, the gapped sentence for read, the Chinese for write. */
  prompt: string;
  options?: string[];
  answer: string;
  /** 语法: the accepted answers for one or two blanks (two: Perfekt aux + participle, typed as "a|b"). */
  blanks?: string[];
  /** 语法 case questions: every article of the right case for this gender counts (den or einen, dem or einem). */
  alts?: string[];
  /** 语法: the whole sentence and a one-line Chinese rule, shown after a wrong answer. */
  full?: string;
  hint?: string;
  zh?: string;
  /** 语法: the 语法书 entry it asks (语法补全 A: counted there and listed in the result's 语法逐条). */
  entry?: string;
  /** 语法 from a battle generator: its system (also counted in gram.stat). */
  sys?: GramSys;
  /** 写: a whole sentence. */
  whole?: Whole;
}

export interface Exam {
  qs: ExamQ[];
  at: number;
  right: Record<ExamPart, number>;
  /** 补考语法: only the grammar part (saves that passed the three parts before 0.6.x). */
  grammarOnly?: boolean;
  /** 0.7/0.8: which trial (A1 at 30, A2 at 80, B1 at 120). Missing = A1 (older code paths). */
  stage?: Stage;
  /** `open`: the rules can't tell whether a sentence is right; it counts neither way and another one took its place.
   *  `notes` and `fix`: what there is to say about a sentence, and the player's own without its slip. */
  last?: { ok: boolean; q: ExamQ; input: string; open?: boolean; notes?: string[]; fix?: string };
  over: boolean;
  /** Another sentence of this kind. */
  again?: (kind: WholeKind) => ExamQ | null;
  /** 语法补全 A: the grammar answers on their entries, for the result page and the save. */
  gram?: TrialAnswer[];
  /** The optional AI writing after the trial: 1 passed, 0 not (absent = not written). Never decides the pass. */
  write?: 0 | 1;
  /** That text, put down without handing it in. */
  draft?: string;
}

/** Only words you met; taken early (提前考, Lucas 2026-11-25) or with under 40 met, the whole stage's list. */
function pool(s: GameState, stage: Stage = 'A1'): Word[] {
  const [lo, hi] = STAGE_DEF[stage].regions;
  const ok = (w: Word) => (w.region ?? 1) >= lo && (w.region ?? 1) <= hi && w.pos !== 'phr' && !w.digit && !w.tutorial;
  const met = WORDS.filter((w) => ok(w) && s.words[w.id]);
  return met.length >= 40 && s.level >= STAGE_DEF[stage].cap ? met : WORDS.filter(ok);
}

/** 突破试炼可以提前考 (Lucas 2026-11-25): open at the examiner from the level 全量筛选 opens; passing early opens the
 *  cap at 30 with no second test. */
export const BREAK_EARLY = true;

function sentenceOf(w: Word): { de: string; zh: string } | null {
  for (const line of EXAMPLES[w.id] ?? []) {
    const [de, zh] = line.split('|');
    if (zh) return { de: de.replace(/[{}]/g, ''), zh };
  }
  return null;
}

/** What the parts before asked: their words, and every German sentence that was heard, read or written in them. */
export interface Had {
  words: Set<string>;
  said: Set<string>;
}

/** 0.7/0.8: A2 and B1 use the same four parts on their own regions' words (游戏设计 七), the grammar part asks the
 *  stage's own items (stageGrammarQs). A sentence stands in a trial once (1.0.122): the grammar part never asks one whose
 *  words were just read out or written. */
export function startExam(s: GameState, rng: Rng, stage: Stage = 'A1'): Exam {
  // 审查修订 C9: a retake asks other words first (the last try's answers were shown after each miss).
  const last = new Set(String(s.flags[`examLast_${stage}`] ?? '').split(',').filter(Boolean));
  const mixed = shuffle(rng, pool(s, stage));
  const words = [...mixed.filter((w) => !last.has(w.id)), ...mixed.filter((w) => last.has(w.id))];
  const used = new Set<string>();
  const said = new Set<string>();
  const take = (fits: (w: Word) => boolean) => {
    const w = words.find((x) => !used.has(x.id) && fits(x));
    if (w) used.add(w.id);
    return w;
  };
  const qs: ExamQ[] = [];
  // 听: a whole sentence when the word has one, else the word; pick the Chinese from four.
  for (let i = 0; i < BREAK.perPart; i++) {
    const w = take((x) => { const y = sentenceOf(x); return !!y && !said.has(flat(y.de)); }) ?? take(() => true);
    if (!w) break;
    const sen = sentenceOf(w);
    said.add(flat(sen?.de ?? w.de));
    const answer = sen ? sen.zh : w.zh;
    const others = shuffle(rng, words.filter((x) => x.id !== w.id))
      .map((x) => (sen ? sentenceOf(x)?.zh : x.zh))
      .filter((z): z is string => !!z && z !== answer)
      .slice(0, 3);
    qs.push({ part: 'listen', word: w, say: sen ? sen.de : w.de, prompt: '', options: shuffle(rng, [answer, ...others]), answer });
  }
  // 读: a sentence with the word blanked out, pick the word.
  for (let i = 0; i < BREAK.perPart; i++) {
    let made: ExamQ | null = null;
    while (!made) {
      const w = take(() => true);
      if (!w) break;
      const c = makeCloze(w, 'base', rng);
      if (!c || said.has(flat(c.full))) continue;
      said.add(flat(c.full));
      made = { part: 'read', word: w, prompt: c.shown, options: clozeOptions(w, c.answer, rng), answer: c.answer };
    }
    if (made) qs.push(made);
  }
  // 写: Chinese to German. The prompt carries the word class (攻击〔动词〕), and another word with the same
  // Chinese and class (angreifen / attackieren) is accepted too.
  const wordQ = (): ExamQ | null => {
    const w = take(() => true);
    return w ? { part: 'write', word: w, prompt: zhWithPos(w), answer: w.de } : null;
  };
  // Then sentences of the stage's length: short ones for A1, after that two of the four with a given connector.
  const again = (kind: WholeKind): ExamQ | null => {
    let x: Whole | null = null;
    const w = take((y) => {
      x = pickWhole(y, kind, { level: STAGE_DEF[stage].cap, met: (id) => !!s.words[id], seen: () => false, rng, exam: true });
      return !!x && !said.has(flat(x.answer));
    });
    if (w && x) said.add(flat((x as Whole).answer));
    return w && x ? { part: 'write', word: w, prompt: (x as Whole).zh, answer: (x as Whole).answer, whole: x } : null;
  };
  for (let i = 0; i < BREAK.perPart; i++) {
    const n = i - (BREAK.perPart - BREAK.sentences);
    const q = (n < 0 ? null : again(stage === 'A1' ? 'short' : n % 2 ? 'conj' : 'zh')) ?? wordQ();
    if (q) qs.push(q);
  }
  const had: Had = { words: used, said };
  qs.push(...(stage === 'A1' ? grammarQs(s, rng, STAGE_DEF[stage].regions[1], last, had) : stageGrammarQs(s, rng, stage, words, had)));
  s.flags[`examLast_${stage}`] = qs.map((q) => q.word.id).join(',');
  return { qs, at: 0, right: { listen: 0, read: 0, write: 0, grammar: 0 }, over: false, stage, again };
}

/** 补考语法: the grammar part alone. */
export function startGrammarExam(s: GameState, rng: Rng): Exam {
  const last = new Set(String(s.flags.examLast_gram ?? '').split(',').filter(Boolean));
  const qs = grammarQs(s, rng, 3, last);
  s.flags.examLast_gram = qs.map((q) => q.word.id).join(',');
  return { qs, at: 0, right: { listen: 0, read: 0, write: 0, grammar: 0 }, over: false, grammarOnly: true };
}

/** Articles of this case for the noun's gender: the blank tests the case, not definite vs indefinite. */
export function caseArticles(w: Word, c: 'acc' | 'dat'): string[] {
  const gs = w.plOnly ? ['pl'] : gendersOf(w); // der / das Laptop: den, einen and das, ein
  const T: Record<'acc' | 'dat', Record<string, string[]>> = {
    acc: { m: ['den', 'einen', 'keinen'], f: ['die', 'eine', 'keine'], n: ['das', 'ein', 'kein'], pl: ['die', 'keine'] },
    dat: { m: ['dem', 'einem', 'keinem'], f: ['der', 'einer', 'keiner'], n: ['dem', 'einem', 'keinem'], pl: ['den', 'keinen'] },
  };
  return [...new Set(gs.flatMap((g) => T[c][g]))];
}

/** 语法 (0.6.x): 宾格 2, 与格 2, 变位 2 (one regular, one strong), 完成时 2 (one haben, one sein), all typed into a
 *  sentence, only with words you have met, reusing the battle's case and Perfekt frames. */
export function grammarQs(s: GameState, rng: Rng, maxRegion = 3, avoid: Set<string> = new Set(), had?: Had): ExamQ[] {
  const met = (w: Word) => !!s.words[w.id];
  const fresh = (w: Word) => Number(!avoid.has(w.id)) * 2 + Number(met(w));
  const nouns = shuffle(rng, WORDS.filter((w) => w.pos === 'n' && (w.region ?? 1) <= maxRegion)).sort((a, b) => fresh(b) - fresh(a));
  const verbs = shuffle(rng, WORDS.filter((w) => w.pos === 'v' && (w.region ?? 1) <= maxRegion)).sort((a, b) => fresh(b) - fresh(a));
  const out: ExamQ[] = [];
  const used = new Set<string>(had?.words);
  const fits = (full: string) => !had?.said.has(flat(full));
  // 宾格: article clozes on accusative slots (den / einen), else ihn / sie / es.
  const acc: ExamQ[] = [];
  for (const w of nouns) {
    if (acc.length >= 2) break;
    if (used.has(w.id)) continue;
    const c = shuffle(rng, caseClozes(w, 'acc')).find((x) => fits(x.full));
    if (c) {
      acc.push({ part: 'grammar', word: w, prompt: c.shown, answer: c.answer, blanks: [c.answer], alts: caseArticles(w, 'acc'), full: c.full, hint: slotReason(w, c.answer, c.shown), zh: c.zh, entry: 'c1' });
      used.add(w.id);
    }
  }
  for (const w of nouns) {
    if (acc.length >= 2) break;
    if (used.has(w.id)) continue;
    const c = shuffle(rng, pronounClozes(w)).find((x) => fits(x.full));
    if (c) {
      acc.push({ part: 'grammar', word: w, prompt: c.shown, answer: c.answer, blanks: [c.answer], full: c.full, hint: '宾语换成代词：阳性 ihn，阴性和复数 sie，中性 es。', zh: c.zh, entry: 'c2' });
      used.add(w.id);
    }
  }
  out.push(...acc);
  // 与格
  let dat = 0;
  for (const w of nouns) {
    if (dat >= 2) break;
    if (used.has(w.id)) continue;
    const c = shuffle(rng, caseClozes(w, 'dat')).find((x) => fits(x.full));
    if (!c) continue;
    out.push({ part: 'grammar', word: w, prompt: c.shown, answer: c.answer, blanks: [c.answer], alts: caseArticles(w, 'dat'), full: c.full, hint: slotReason(w, c.answer, c.shown), zh: c.zh, entry: 'c1' });
    used.add(w.id);
    dat++;
  }
  // 变位: one regular verb (any person but ich), one strong verb (du or er, where the stem changes).
  const conjQ = (strong: boolean) => {
    const w = verbs.find((x) => !used.has(x.id) && CONJ[x.de] && !!CONJ[x.de].strong === strong && x.de !== 'sein' && x.de !== 'haben');
    if (!w) return;
    used.add(w.id);
    const c = CONJ[w.de];
    const pool: Person[] = strong ? ['du', 'er'] : ['du', 'er', 'wir', 'ihr'];
    const can = askable(w.de, pool);
    const person = can[Math.floor(rng() * can.length)];
    const hint = strong
      ? `${w.de} 是变化动词，du 和 er 要变词干：du ${c.forms.du}，er ${c.forms.er}。`
      : `规则动词：去掉 -en，du 加 -st，er 加 -t，wir 用原形，ihr 加 -t（${c.forms.du} / ${c.forms.er}）。`;
    out.push({ part: 'grammar', word: w, prompt: `${PERSON_LABEL[person]} ___（${w.de}）`, answer: c.forms[person], blanks: [c.forms[person]], alts: c.alt?.[person] ? [c.forms[person], ...c.alt[person]!] : undefined, full: `${subjectOf(w.de, person)} ${c.forms[person]}`, hint, zh: w.zh, entry: strong ? 'ablaut' : 'present' });
  };
  conjQ(false);
  conjQ(true);
  // 完成时: the verb's Perfekt sentence with the auxiliary and the participle blanked.
  for (const aux of ['haben', 'sein'] as const) {
    const w = verbs.find((v) => {
      if (used.has(v.id) || PERFEKT[v.de]?.aux !== aux) return false;
      const y = perfektParts(PERFEKT[v.de]);
      return fits(`${y.before}${y.aux}${y.mid}${y.pp}${y.after}`);
    });
    if (!w) continue;
    used.add(w.id);
    const x = perfektParts(PERFEKT[w.de]);
    const hint = aux === 'haben' ? `${w.de} 不是位移也不是状态变化，完成时用 haben。` : w.de === 'sein' || w.de === 'bleiben' ? `sein 和 bleiben 的完成时都用 sein。` : `${w.de} 表示位移或状态变化，完成时用 sein。`;
    out.push({ part: 'grammar', word: w, prompt: `${x.before}___${x.mid}___（${w.de}）${x.after}`.replace(/\s+/g, ' ').trim(), answer: `${x.aux} … ${x.pp}`, blanks: [x.aux, x.pp], full: `${x.before}${x.aux}${x.mid}${x.pp}${x.after}`, hint, zh: x.zh, entry: 'perfekt' });
  }
  return out;
}

/** 写 a whole sentence: read like a finisher's. With one small slip it still counts, and the slip is shown; when the rules
 *  can't tell, ours is shown and another one comes. */
function readWhole(e: Exam, q: ExamQ, input: string): NonNullable<Exam['last']> {
  const { zh, conj, kind } = q.whole!;
  if (conj && !usesConj(input, conj)) return { ok: false, q, input, notes: [`这句要用 ${conj}`] };
  const r = readSentence(input, { answer: q.answer, zh, conj, alts: sentencesWithZh(zh) });
  const next = r.read === 'ask' ? e.again?.(kind) : null;
  if (next) e.qs[e.at] = next;
  return { ok: !next && (r.read === 'right' || r.read === 'ask' || (r.read === 'near' && r.notes.length < 2)), q, input, open: !!next, notes: r.notes, fix: r.fix };
}

export function answerExam(e: Exam, input: string): void {
  const q = e.qs[e.at];
  if (!q || e.over) return;
  if (q.whole) {
    e.last = readWhole(e, q, input);
    return e.last.open ? undefined : count(e, e.last.ok);
  }
  const key = (v: string) => normalize(v).replace(/\s+/g, ' ').trim();
  const parts = input.split('|');
  const ok = q.alts
    ? q.alts.some((a) => key(input) === key(a))
    : q.blanks
    ? q.blanks.every((b, i) => key(parts[i] ?? '') === key(b))
    : q.part === 'write'
      ? [q.word, ...WORDS.filter((x) => x.id !== q.word.id && !x.tutorial && x.family !== 'truhe' && sameMeaning(x, q.word))].some((c) => gradeTyped(input, c, hasArticleQuestion(c)).ok)
      : input === q.answer;
  e.last = { ok, q, input };
  count(e, ok);
}

/** The answer counts for its part, and the next question comes. */
function count(e: Exam, ok: boolean): void {
  const q = e.qs[e.at];
  if (ok) e.right[q.part] += 1;
  if (q.part === 'grammar' && q.entry) (e.gram ??= []).push({ entry: q.entry, ok });
  e.at += 1;
  if (e.at >= e.qs.length) e.over = true;
}

/** A2 / B1 语法段 (游戏设计 七): this stage's own grammar, one question per item until eight, from the words of the
 *  trial's pool. A2: 形容词词尾、双向介词、反身代词、情态过去式、第二虚拟式、关系从句、被动、过去完成时.
 *  B1: 其余过去式、被动过去式、属格、属格介词、与格反身、n 变化名词 (two items get a second question). */
type ItemGen = (w: Word, rng: Rng) => GramTask | null;
const L = (k: keyof typeof LINE_GENS): ItemGen => (w, rng) => LINE_GENS[k]!(w, rng);
export const STAGE_GRAMMAR: Record<'A2' | 'B1' | 'B2', ItemGen[]> = {
  A2: [(w, rng) => one(adjAll)(w, rng, 80), L('twoway'), (w, rng) => mirrorTask(w, rng, 80), one(praetModalAll), L('k2'), L('relative'), L('passive'), L('plq')],
  B1: [one(praetAll), L('passPast'), L('genitive'), L('genPrep'), (w, rng) => (w.pos === 'v' ? mirrorTask(w, rng, 120) : null), L('nDecl'), one(praetAll), L('genitive')],
  // B2 (160): the 121–141 rules opened by then, plus two from 101–111 while the B2 sentences are few (暂定). 1.0.114: hin / her
  // became an A2 rule (53), 对比 (127) took its place.
  B2: [L('k1'), L('passAlt'), (w, rng) => gapTaskOn('contrast', w, rng), L('fvg'), L('nomPrep'), L('passAlt'), L('k1'), L('dblConj')],
};

export function stageGrammarQs(s: GameState, rng: Rng, stage: 'A2' | 'B1' | 'B2', words: Word[], had?: Had): ExamQ[] {
  const out: ExamQ[] = [];
  const used = new Set<string>(had?.words);
  const said = new Set<string>(had?.said);
  // Items with no fitting sentence among this pool fall back to any word in the list.
  const all = shuffle(rng, WORDS.filter((w) => w.pos !== 'phr' && !w.digit));
  for (const gen of STAGE_GRAMMAR[stage]) {
    let t: GramTask | null = null;
    let w: Word | undefined;
    for (const src of [words, all]) {
      for (const x of src) {
        if (used.has(x.id)) continue;
        t = gen(x, rng);
        if (t && said.has(flat(t.full))) t = null;
        if (t) {
          w = x;
          break;
        }
      }
      if (t) break;
    }
    if (!t || !w) continue;
    used.add(w.id);
    said.add(flat(t.full));
    out.push({ part: 'grammar', word: w, prompt: t.focus, answer: t.answer, options: t.options, blanks: t.options ? undefined : [t.answer], alts: t.options ? undefined : [t.answer, ...(t.alts ?? [])], full: t.full, hint: t.rule, zh: t.zh ?? t.prompt, entry: entryForSys(t.sys) ?? undefined, sys: t.sys });
  }
  void s;
  return out;
}

/** Parts this exam asks (all four, or grammar alone for 补考). */
export function examParts(e: Exam): ExamPart[] {
  return e.grammarOnly ? ['grammar'] : PARTS;
}

export function examPassed(e: Exam): boolean {
  return examParts(e).every((p) => e.right[p] >= BREAK.pass);
}

/** A1 done: the three old parts and the grammar part (0.7 needs this to open Lv31). Saves that passed before
 *  0.6.x keep a1Passed and the title but still owe the grammar part (flags.a1Grammar). */
export function a1Complete(flags: Record<string, unknown>): boolean {
  return !!flags.a1Passed && !!flags.a1Grammar;
}
