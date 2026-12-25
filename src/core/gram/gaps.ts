// 语法补全 7 (Lucas 2026-12-10, 游戏设计「语法补全」): the twelve new grammar entries' questions, from the hand-written
// banks in src/data/grammar/gaps.ts. An item is asked on the monsters of the words it names; the option order is
// shuffled each time so the right answer is never in a fixed place.

import { shuffle, type Rng } from '../rng';
import type { Word } from '../types';
import type { GramTask } from './task';
import { GAP_BANKS, type GapItem, type GapSys } from '../../data/grammar/gaps';
import { IMP_FORMS, NO_ART } from '../../data/grammar/gaps2';
import { LINE_MORE, type LineMoreSys } from '../../data/grammar/more';

/** The sentence with the answer filled in; 「（不加）」 (artUse) drops the blank. */
export function fillGap(focus: string, ans: string): string {
  if (ans !== NO_ART) {
    // Two blanks (Mach … auf): the parts around 「…」 go in order.
    const parts = focus.split('___').length > 2 ? ans.split(/\s*…\s*/) : [ans];
    let i = 0;
    return focus.replace(/___/g, () => parts[Math.min(i++, parts.length - 1)]);
  }
  const out = focus.replace(/\s*___\s*/, ' ').trim();
  return focus.trimStart().startsWith('___') ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

export const GAP_SYSTEMS = Object.keys(GAP_BANKS) as GapSys[];

/** Opening levels, merged into GRAM_LV. */
export const GAP_LV = Object.fromEntries(GAP_SYSTEMS.map((sys) => [sys, GAP_BANKS[sys].lv])) as Record<GapSys, number>;

/** Per system: word (w.de) → the items hung on it. */
const BY_WORD = new Map<GapSys, Map<string, GapItem[]>>(
  GAP_SYSTEMS.map((sys) => {
    const m = new Map<string, GapItem[]>();
    for (const it of GAP_BANKS[sys].items) for (const k of it.keys) m.set(k, [...(m.get(k) ?? []), it]);
    return [sys, m];
  }),
);

/** The task of one item, options in the bank's order (answer first). */
export function gapTask(sys: GapSys, it: GapItem, wordId?: string): GramTask {
  const b = GAP_BANKS[sys];
  const whole = !it.focus;
  return {
    sys,
    prompt: whole ? b.prompt : `${b.prompt}${it.hint ? `（${it.hint}）` : ''} · ${it.zh}`,
    focus: whole ? it.zh : it.focus!,
    answer: it.ans,
    alts: it.alts,
    options: it.wrong ? [it.ans, ...it.wrong] : undefined,
    tier: it.wrong ? 0 : 1,
    rule: it.why ?? b.rule,
    full: whole ? it.ans : fillGap(it.focus!, it.ans),
    zh: it.zh,
    wordId,
  };
}

/** Every task this system can ask on this word (tests, the dev panel). */
export function allGapTasks(w: Word, sys: GapSys): GramTask[] {
  return (BY_WORD.get(sys)?.get(w.de) ?? []).map((it) => gapTask(sys, it, w.id));
}

/** One task on this word, options shuffled; null when no item hangs on it. */
export function gapTaskOn(sys: GapSys, w: Word, rng: Rng): GramTask | null {
  const xs = BY_WORD.get(sys)?.get(w.de) ?? [];
  if (!xs.length) return null;
  const t = gapTask(sys, xs[Math.floor(rng() * xs.length)], w.id);
  return t.options ? { ...t, options: shuffle(rng, [...t.options]) } : t;
}

/** A1–B1 考纲对照 1: the imperative's own forms (du / ihr / Sie), typed; null when no item hangs on this word. */
const IMP_BY_WORD = new Map<string, GapItem[]>();
for (const it of IMP_FORMS.items) for (const k of it.keys) IMP_BY_WORD.set(k, [...(IMP_BY_WORD.get(k) ?? []), it]);

export function impFormTask(w: Word, rng: Rng): GramTask | null {
  const xs = IMP_BY_WORD.get(w.de) ?? [];
  if (!xs.length) return null;
  const it = xs[Math.floor(rng() * xs.length)];
  return {
    sys: 'imp',
    prompt: `${IMP_FORMS.prompt}${it.hint ? `（${it.hint}）` : ''} · ${it.zh}`,
    focus: it.focus ?? it.zh,
    answer: it.ans,
    alts: it.alts,
    options: it.wrong ? shuffle(rng, [it.ans, ...it.wrong]) : undefined,
    tier: it.wrong ? 0 : 1,
    rule: IMP_FORMS.rule,
    full: it.focus ? fillGap(it.focus, it.ans) : it.ans,
    zh: it.zh,
    wordId: w.id,
  };
}

/** Every imperative-form task on this word (tests). */
export function allImpFormTasks(w: Word): GramTask[] {
  return (IMP_BY_WORD.get(w.de) ?? []).map((_, i) => impFormTask(w, () => (i + 0.5) / (IMP_BY_WORD.get(w.de)!.length))!);
}

/** 考纲对照 2: hand-written items for grammars otherwise found only in example sentences; same prompt and rule. */
const MORE_BY_WORD = new Map<LineMoreSys, Map<string, GapItem[]>>(
  (Object.keys(LINE_MORE) as LineMoreSys[]).map((sys) => {
    const m = new Map<string, GapItem[]>();
    for (const it of LINE_MORE[sys]) for (const k of it.keys) m.set(k, [...(m.get(k) ?? []), it]);
    return [sys, m];
  }),
);
export const LINE_MORE_SYSTEMS = Object.keys(LINE_MORE) as LineMoreSys[];

export function lineMoreTask(sys: LineMoreSys, it: GapItem, text: { prompt: string; rule: string }, wordId?: string): GramTask {
  const prompt = it.prompt ?? text.prompt;
  return {
    sys,
    prompt: it.focus ? `${prompt}${it.hint ? `（${it.hint}）` : ''} · ${it.zh}` : prompt,
    focus: it.focus ?? it.zh,
    answer: it.ans,
    alts: it.alts,
    options: it.wrong ? [it.ans, ...it.wrong] : undefined,
    tier: it.wrong ? 0 : 1,
    rule: text.rule,
    full: it.focus ? fillGap(it.focus, it.ans) : it.ans,
    zh: it.zh,
    wordId,
  };
}

export function lineMoreTaskOn(sys: LineMoreSys, text: { prompt: string; rule: string }, w: Word, rng: Rng): GramTask | null {
  const xs = MORE_BY_WORD.get(sys)?.get(w.de) ?? [];
  if (!xs.length) return null;
  const t = lineMoreTask(sys, xs[Math.floor(rng() * xs.length)], text, w.id);
  return t.options ? { ...t, options: shuffle(rng, [...t.options]) } : t;
}
