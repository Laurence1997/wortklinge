// 规律书「练 5 道」 (1.0.49 phone, 1.0.78 computer too; Lucas 2026-12-09 选 2): a few tasks of an entry's grammar, made by
// the game's own generators on words you have met (then any word) and graded by the game's rules. On the computer the
// answers count on the entry and on the grammar's 弱项 statistics (bookStat / pickGram) but pay nothing (no XP, gold or
// 学习主线). The phone writes no save, so there it is practice only.
// 改写题 (Lucas 2026-12-10 选 14): the seven entries with a rewrite kind (动词第二位、情态动词、完成时、从句、被动、
// 关系从句、名词化) end their set with a rewrite (whole sentence typed, graded by rule).

import type { Rng } from '../rng';
import type { GameState } from '../state';
import type { EntryDef } from '../../data/rulesBookDefs';
import { WORDS, WORD_BY_ID } from '../../data/words';
import { starPool } from '../stars';
import { GRAM_LV, gramTaskOf } from './hook';
import { noteGram } from './pickGram';
import { noteBook } from './bookStat';
import { PREP_SYS, prepSlots, prepTaskOf } from './prepBlank';
import type { GramSys, GramTask } from './task';
import { noteRewrite, RW_OF_ENTRY, rwTask } from './rewrite';

export const PRACTICE_N = 5;

/** Entries with no board of their own whose questions come from the 语法星位 generators (stars.ts). */
const STAR_GEN: Record<string, string[]> = {
  plural: ['plural'],
  present: ['present'],
  ablaut: ['irregular'],
  perfekt: ['perfekt'],
  subClause: ['subOrder'],
};

/** Can this entry be practised at all (some generator for it)? */
export function canPractice(e: EntryDef): boolean {
  return !!e.boards?.length || !!STAR_GEN[e.id] || !!RW_OF_ENTRY[e.id];
}

function shuffle<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Up to n different tasks for this entry: its boards' generators on met words (then any word), then the star pools. */
export function practiceTasks(s: GameState, e: EntryDef, n = PRACTICE_N, rng: Rng = Math.random): GramTask[] {
  // 改写题: the last one is a rewrite of this entry's kind.
  const rw = RW_OF_ENTRY[e.id];
  if (rw && n >= 1) return [...practiceTasks0(s, e, n - 1, rng), rwTask(rw, rng, false)];
  return practiceTasks0(s, e, n, rng);
}

function practiceTasks0(s: GameState, e: EntryDef, n: number, rng: Rng): GramTask[] {
  const out: GramTask[] = [];
  if (n <= 0) return out;
  const seen = new Set<string>();
  const add = (t: GramTask | null | undefined) => {
    if (t && !seen.has(t.focus) && out.length < n) {
      seen.add(t.focus);
      out.push(t);
    }
  };
  const systems = (e.boards ?? []).slice();
  if (systems.length) {
    const met = Object.keys(s.words).map((id) => WORD_BY_ID[id]).filter((w) => !!w);
    const pool = [...shuffle(met, rng), ...shuffle(WORDS.slice(), rng)];
    for (const w of pool) {
      for (const sys of shuffle(systems.slice(), rng)) {
        const t = gramTaskOf(s, sys, w, rng) ?? prepPractice(s, sys, w, rng);
        if (t) {
          add(t);
          break;
        }
      }
      if (out.length >= n) break;
    }
  }
  if (out.length < n) for (const id of STAR_GEN[e.id] ?? []) for (const t of shuffle(starPool(s, id, rng), rng)) add(t);
  return out;
}

/** 1.0.78: the preposition boards (三格介词 / 四格介词 / 动词配介词 …) have no battle generator of their own (介词空 asks
 *  them); practice and 阶段检测 take a 介词空 of that kind on the word. */
function prepPractice(s: GameState, sys: GramSys, w: Parameters<typeof prepSlots>[0], rng: Rng): GramTask | null {
  if (!(Object.values(PREP_SYS) as GramSys[]).includes(sys)) return null;
  const slots = prepSlots(w).filter((x) => PREP_SYS[x.info.cat] === sys);
  return slots.length ? prepTaskOf(s, w, slots[Math.floor(rng() * slots.length)], rng) : null;
}

/** Computer only: count one practice answer (entry + the grammar's own statistics). No reward. */
export function notePractice(s: GameState, e: EntryDef, t: GramTask, ok: boolean): void {
  noteBook(s, e.id, ok);
  noteRewrite(s, t);
  if (GRAM_LV[t.sys as GramSys] !== undefined) noteGram(s, t.sys, ok);
}
