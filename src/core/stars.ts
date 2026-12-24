// 语法星位试炼 (游戏设计 十「外圈：语法星位」, rev 488): from 141, each star is one grammar. The mentor's trial is
// 8 questions on words you have met, 6 right passes; no hits, no penalty, retake any time. Passing lets you spend one
// talent point to light it (classes.ts lightStar).

import { caseClozes, slotReason } from './cloze';
import { one } from './gram/auto';
import { accDetAll } from './gram/realDet';
import { datPronTask } from './gram/a1b';
import { gramBlocked } from './gram/block';
import { gradeGram, type GramTask } from './gram/task';
import type { Rng } from './rng';
import type { GameState } from './state';
import type { Word } from './types';
import { STARS, passStar } from './classes';
import { CONJ, askable, subjectOf, type Person } from '../data/verbs';
import { PERFEKT, perfektFull, perfektParts } from '../data/perfekt';
import { WORD_BY_ID } from '../data/words';
import { entryForSys, noteBook } from './gram/bookStat';
import { bothArticles, bothPlurals, pluralsOf } from './bothRight';
import { caseArticles } from './breakthrough';
import { GRAM_LV, gramTaskOf, tooLate } from './gram/hook';
import { noteGram } from './gram/pickGram';
import type { GramSys } from './gram/task';

export const STAR_TRIAL = { n: 8, pass: 6 };

const PERSON_ZH: Record<Person, string> = { ich: 'ich', du: 'du', er: 'er/sie/es', wir: 'wir', ihr: 'ihr', sie: 'sie/Sie' };
const pick = <T,>(rng: Rng, xs: T[]): T => xs[Math.floor(rng() * xs.length)];

const met = (s: GameState): Word[] => Object.keys(s.words).map((id) => WORD_BY_ID[id]).filter((w): w is Word => !!w);

function fromWords(s: GameState, gen: (w: Word) => GramTask | null): GramTask[] {
  return met(s).map(gen).filter((t): t is GramTask => !!t && !gramBlocked(t) && !tooLate(t, s.level));
}

/** 1.0.110: the stars with a grammar of their own ask the battle's questions on the met words. Those are proofread, the
 *  blocked ones never come, and every answer they count is listed (gramTaskOf). */
const STAR_SYS: Record<string, GramSys[]> = {
  separable: ['sep'], modal: ['modal'], twoway: ['twoway'], adjEnd: ['adj'], compare: ['compare'], reflexive: ['mirror'], subOrder: ['subOrder'],
  relative: ['relative'], k2: ['k2'], passive: ['passive'], praet: ['praetSein', 'praetModal', 'praet'], genitive: ['genitive'], nDecl: ['nDecl'],
};

function fromBattle(s: GameState, id: string, rng: Rng): GramTask[] {
  const systems = STAR_SYS[id];
  const seen = new Set<string>();
  const out: GramTask[] = [];
  for (const w of met(s)) {
    const at = Math.floor(rng() * systems.length);
    for (let i = 0; i < systems.length; i++) {
      const t = gramTaskOf(s, systems[(at + i) % systems.length], w, rng);
      if (!t) continue;
      const key = t.full ?? t.focus;
      if (!seen.has(key)) out.push(t);
      seen.add(key);
      break;
    }
  }
  return out;
}

function conjTask(w: Word, rng: Rng, strong: boolean): GramTask | null {
  const c = CONJ[w.de];
  if (!c || !!c.strong !== strong) return null;
  const person = pick(rng, askable(w.de, strong ? ['du', 'er'] : ['ich', 'du', 'er', 'wir', 'ihr']));
  return { sys: strong ? 'ablaut' : 'wordform', prompt: `写出变位：${PERSON_ZH[person]} ___（${w.de}）`, focus: `${subjectOf(w.de, person)} … (${w.de} · ${w.zh})`, answer: c.forms[person], alts: c.alt?.[person], tier: 1, rule: strong ? '不规则动词在 du 和 er/sie/es 换元音（fahren → fährst, fährt）。' : '现在时：ich -e, du -st, er -t, wir -en, ihr -t。', wordId: w.id };
}

/** The dative article of a met noun in its own sentence (mit ___ Bus): every article that fits there counts. */
function datTask(w: Word, rng: Rng): GramTask | null {
  const cs = caseClozes(w, 'dat');
  if (!cs.length || rng() < 0.3) return datPronTask(w, rng);
  const c = pick(rng, cs);
  return { sys: 'wordform', prompt: '填冠词（第三格）', focus: `${c.shown}\n（${c.zh}）`, answer: c.answer, alts: caseArticles(w, 'dat'), tier: 1, rule: slotReason(w, c.answer, c.shown), full: c.full, zh: c.zh, wordId: w.id };
}

const GEN: Record<string, (s: GameState, rng: Rng) => GramTask[]> = {
  article: (s) =>
    met(s)
      .filter((w) => w.art && w.pos === 'n')
      .map((w) => ({ sys: 'article' as const, prompt: '选冠词', focus: `${w.de}（${w.zh}）`, options: ['der', 'die', 'das'], answer: w.art!, alts: w.art2, altNote: bothArticles(w), tier: 0 as const, rule: w.art2 ? bothArticles(w) : `${w.art} ${w.de}`, wordId: w.id })),
  plural: (s) =>
    met(s)
      .filter((w) => w.art && w.pl && w.pl !== '-' && !w.plOnly)
      .map((w) => ({ sys: 'wordform' as const, prompt: '写出复数（可带 die）', focus: `${w.art} ${w.de} → die …`, answer: w.pl!, alts: pluralsOf(w).flatMap((x) => [x, `die ${x}`]), altNote: bothPlurals(w), tier: 1 as const, rule: `复数：die ${pluralsOf(w).join(' / ')}`, wordId: w.id })),
  present: (s, rng) => fromWords(s, (w) => conjTask(w, rng, false)),
  irregular: (s, rng) => fromWords(s, (w) => conjTask(w, rng, true)),
  perfekt: (s) =>
    met(s)
      .filter((w) => PERFEKT[w.de])
      .map((w) => {
        const e = PERFEKT[w.de];
        const x = perfektParts(e);
        return { sys: 'wordform' as const, prompt: `完成式：填助动词和分词（${w.de}）`, focus: `${x.before}___${x.mid}___${x.after}\n（${x.zh}）`, answer: `${x.aux} ${x.pp}`, tier: 1 as const, rule: `${w.de} → ${e.aux === 'sein' ? 'ist' : 'hat'} ${e.pp}`, full: perfektFull(e), wordId: w.id };
      }),
  acc: (s, rng) => fromWords(s, (w) => one(accDetAll)(w, rng, s.level)),
  dat: (s, rng) => fromWords(s, (w) => datTask(w, rng)),
  ...Object.fromEntries(Object.keys(STAR_SYS).map((id) => [id, (s: GameState, rng: Rng) => fromBattle(s, id, rng)])),
};

/** 规律书「练 5 道」 (1.0.78): every question this star's generator can make now (may be empty). */
export function starPool(s: GameState, id: string, rng: Rng): GramTask[] {
  return GEN[id]?.(s, rng) ?? [];
}

/** Questions available for this star now (more than 8 → a random 8). Null when there are too few met sentences. */
export function starTrial(s: GameState, id: string, rng: Rng): GramTask[] | null {
  const gen = GEN[id];
  if (!gen) return null;
  const all = gen(s, rng);
  if (all.length < STAR_TRIAL.n) return null;
  const pool = [...all];
  const out: GramTask[] = [];
  while (out.length < STAR_TRIAL.n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

export function starTrialReady(s: GameState, id: string, rng: Rng): boolean {
  return !!starTrial(s, id, rng);
}

/** 语法掌握度 (Lucas 2026-12-10 选 11): the 语法书 entry a star's question counts on when its system has none of its
 *  own (the generators write sys 'wordform' for forms). 冠词 is not counted (the gender pages are not graded by answers). */
export const STAR_ENTRY: Record<string, string | null> = {
  article: null, plural: 'plural', present: 'present', irregular: 'ablaut', separable: 'sep', modal: 'modal', perfekt: 'perfekt',
  acc: 'kein', dat: 'p1', twoway: 'p3', adjEnd: 'adj', compare: 'compare', reflexive: 'mirror', subOrder: 'subClause',
  relative: 'relative', k2: 'k2', passive: 'passive', praet: 'praet', genitive: 'genitive', nDecl: 'nDecl',
};

/** The entry one star-trial question counts on. */
export function starTaskEntry(id: string, t: GramTask): string | null {
  if (id === 'article') return null;
  return t.entry ?? (t.sys === 'wordform' ? null : entryForSys(t.sys)) ?? STAR_ENTRY[id] ?? null;
}

/** Grade a finished trial: answers in order. Passing marks the star (it can then be lit with a point). Every answer also
 *  counts on its 语法书 entry and on the grammar's own statistics, like practice (no reward). */
export function finishStarTrial(s: GameState, id: string, tasks: GramTask[], answers: string[]): { right: number; passed: boolean } {
  const oks = tasks.map((t, i) => gradeGram(t, answers[i] ?? '').ok);
  tasks.forEach((t, i) => {
    noteBook(s, starTaskEntry(id, t), oks[i]);
    if (GRAM_LV[t.sys as GramSys] !== undefined) noteGram(s, t.sys, oks[i]);
  });
  const right = oks.filter(Boolean).length;
  const passed = right >= STAR_TRIAL.pass;
  if (passed) passStar(s, id);
  return { right, passed };
}

export const STAR_IDS = STARS.map((x) => x.id);
