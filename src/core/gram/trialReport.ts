// 突破试炼的「语法逐条」和写作段 (Lucas 2026-12-10 选 A: 阶段检测并进突破试炼, 游戏设计「语法补全」A).
// The trial itself does not change (four parts of 8, 5 right per part). After any try — passed or not — the result page
// lists the band's grammar entries with their state, the entries this try's grammar part got wrong, and up to fixMax
// entries to go back to (this try's wrong ones first, then the band's weak ones). The grammar answers are counted on
// their entries like practice (no reward). Under it, an optional piece of writing goes to the existing AI 小作文 grader:
// it only reports, it never decides the pass, and it is not offered without the AI.
// Bands follow 突破试炼: A1 1–30, A2 31–80, B1 81–120, B2 121–160; entries asked after 160 belong to no band (C1 is the
// last boss). The save keeps the last try per band (optional field gram.trial).

import type { GameState } from '../state';
import { ENTRY_DEFS, type EntryDef } from '../../data/rulesBookDefs';
import { STAGES, type Stage } from '../stages';
import { GRAM_LV } from './hook';
import { ASKED_ENTRIES, BOOK_CFG, bookState, weakEntries, type BookState } from './bookStat';

export const TRIAL_CFG = {
  /** 「要补的条目」: at most this many. */
  fixMax: 5,
  /** Writing: under this share of the target length it does not pass… */
  minWordsShare: 0.6,
  /** …nor with more than one AI correction per this many words (at least one is always allowed). */
  errPerWords: 40,
};

export interface TrialWrite {
  /** Target length in words. */
  words: number;
  /** The task, in the style of that Goethe exam, in Chinese. */
  task: string;
}

export const TRIAL_WRITE: Record<Stage, TrialWrite> = {
  A1: { words: 30, task: '给朋友写一条短消息（约 30 词）：说说你这个周末打算做什么，约他一起，问他有没有时间。' },
  A2: { words: 50, task: '给朋友写一封邮件（约 50 词）：你刚搬了家，介绍一下新住处和周围，邀请他来玩，说清楚什么时候、怎么走。' },
  B1: { words: 80, task: '在网上论坛发表看法（约 80 词）：网上购物好不好？说出你的观点、两个理由和一次自己的经历。' },
  B2: { words: 150, task: '给报社写读者来信（约 150 词）：城市该不该禁止私家车进市中心？写出正反两面的理由，给出你的立场和建议。' },
};

/** The band's levels: from the level after the previous trial's cap to this trial's cap. */
export function bandRange(stage: Stage): [number, number] {
  const i = STAGES.findIndex((d) => d.stage === stage);
  return [i > 0 ? STAGES[i - 1].cap + 1 : 1, STAGES[i].cap];
}

/** The level battles start asking an entry: its earliest board, else the entry's own level. */
export function askLevel(e: EntryDef): number {
  const lvs = (e.boards ?? []).map((b) => GRAM_LV[b]).filter((x): x is number => x !== undefined);
  return lvs.length ? Math.min(...lvs) : e.lv;
}

/** Entries of the band that battles ask (only those can reach 掌握). */
export function bandEntries(stage: Stage): EntryDef[] {
  const [lo, hi] = bandRange(stage);
  return ENTRY_DEFS.filter((e) => ASKED_ENTRIES.has(e.id) && askLevel(e) >= lo && askLevel(e) <= hi);
}

/** One grammar answer of a try, on its entry. */
export interface TrialAnswer {
  entry: string;
  ok: boolean;
}

export interface TrialReport {
  stage: Stage;
  counts: Record<BookState, number>;
  /** Entries this try got wrong, in the order they came. */
  wrong: string[];
  /** Entries to go back to: this try's wrong ones, then the band's weak ones; at most fixMax. */
  fix: string[];
}

export function trialReport(s: Pick<GameState, 'level' | 'gram'>, stage: Stage, answers: readonly TrialAnswer[]): TrialReport {
  const entries = bandEntries(stage);
  const counts: Record<BookState, number> = { todo: 0, practice: 0, master: 0 };
  for (const e of entries) counts[bookState(e, s)] += 1;
  const wrong = [...new Set(answers.filter((a) => !a.ok).map((a) => a.entry))];
  const inBand = new Set(entries.map((e) => e.id));
  const weak = weakEntries(s, ENTRY_DEFS.length)
    .map((w) => w.id)
    .filter((id) => inBand.has(id));
  const fix = [...new Set([...wrong, ...weak])].slice(0, TRIAL_CFG.fixMax);
  return { stage, counts, wrong, fix };
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((x) => /[A-Za-zÄÖÜäöüß]/.test(x)).length;
}

/** Writing passes: long enough, and the AI found it right or made at most one correction per errPerWords words. */
export function writingPasses(stage: Stage, text: string, r: { ok: boolean; errors?: unknown[] }): boolean {
  const n = wordCount(text);
  if (n < TRIAL_WRITE[stage].words * TRIAL_CFG.minWordsShare) return false;
  const errs = Array.isArray(r.errors) ? r.errors.length : 0;
  return r.ok || errs <= Math.max(1, Math.round(n / TRIAL_CFG.errPerWords));
}

/** The last try of a band, on the save. */
export interface TrialSave {
  at: number;
  /** Grammar part: right / asked. */
  g: [number, number];
  /** Entries to go back to (the report's fix list). */
  fix: string[];
  /** Writing: 1 passed, 0 not, absent = not written. */
  w?: 0 | 1;
  /** The whole trial was passed. */
  pass: boolean;
}

export function saveTrial(s: GameState, stage: Stage, t: TrialSave): void {
  s.gram ??= {};
  (s.gram.trial ??= {})[stage] = t;
}

/** 「我的语法」 group: the entries the latest trial listed that are not mastered yet. */
export function trialFixRows(s: Pick<GameState, 'level' | 'gram'>): { stage: Stage; t: TrialSave; ids: string[] } | null {
  const all = s.gram?.trial ?? {};
  const latest = (Object.entries(all) as Array<[Stage, TrialSave]>).sort((a, b) => b[1].at - a[1].at)[0];
  if (!latest) return null;
  const [stage, t] = latest;
  const ids = t.fix.filter((id) => {
    const e = ENTRY_DEFS.find((x) => x.id === id);
    return e && bookState(e, s) !== 'master';
  });
  return ids.length ? { stage, t, ids: ids.slice(0, Math.max(BOOK_CFG.homeN, TRIAL_CFG.fixMax)) } : null;
}
