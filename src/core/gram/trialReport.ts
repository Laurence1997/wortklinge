// 突破试炼的「语法逐条」和写作段 (Lucas 2026-12-10 选 A: 阶段检测并进突破试炼, 游戏设计「语法补全」A).
// The trial itself does not change (four parts of 8, 5 right per part). After any try — passed or not — the result page
// lists the band's grammar entries with their state, the entries this try's grammar part got wrong, and up to fixMax
// entries to go back to (this try's wrong ones first, then the band's weak ones). The grammar answers are counted on
// their entries like practice (no reward). Under it, an optional piece of writing goes to the existing AI 小作文 grader:
// it only reports, it never decides the pass, and it is not offered without the AI.
// Bands follow 突破试炼: A1 1–30, A2 31–80, B1 81–120, B2 121–160; entries asked after 160 belong to no band (C1 is the
// last boss). The save keeps the last try per band (optional field gram.trial).

import type { GameState } from '../state';
import type { EssayAsk } from '../../data/essayTasks';
import { ENTRY_DEFS, type EntryDef } from '../../data/rulesBookDefs';
import { STAGES, type Stage } from '../stages';
import { GRAM_LV } from './hook';
import { ASKED_ENTRIES, BOOK_CFG, bookState, weakEntries, type BookState } from './bookStat';

export const TRIAL_CFG = {
  /** 「要补的条目」: at most this many. */
  fixMax: 5,
  /** Writing: under this share of the target length it does not pass… */
  minWordsShare: 0.6,
  /** …nor with more than one AI correction per this many words (at least one is always allowed)… */
  errPerWords: 40,
  /** …nor with less than this share of the points covered (1.0.115). */
  pointShare: 2 / 3,
};

/** What is written after a trial, in the style of that Goethe exam: whom to, du or Sie, the points to cover (1.0.115). */
export const TRIAL_WRITE: Record<Stage, EssayAsk> = {
  A1: { kind: 'nachricht', words: 30, who: 'Kim（朋友）', formal: false, zh: '周末快到了，你想和朋友 Kim 一起出去。', points: ['周末你打算做什么', '约 Kim 一起去', '问有没有时间'] },
  A2: { kind: 'mail', words: 50, who: 'Jana（朋友）', formal: false, zh: '你刚搬了家，写邮件告诉朋友 Jana。', points: ['新住处和周围怎么样', '请 Jana 来玩，说好哪天', '怎么去你那里'] },
  B1: { kind: 'forum', words: 80, zh: '论坛在讨论：网上购物好不好？', points: ['说出你的看法', '给两个理由', '讲一次自己的经历'] },
  B2: { kind: 'leserbrief', words: 150, who: '报社', formal: true, zh: '报上有篇文章说，市中心应该禁止私家车。', points: ['提到那篇文章，说出你的立场', '赞成和反对的理由各写一个', '举一个例子', '提一个建议'] },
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

/** Why the writing does not pass yet, [] when it does: too short, points left out, more than one AI correction per
 *  errPerWords words. */
export function writingLacks(stage: Stage, text: string, r: { ok: boolean; errors?: unknown[]; points?: boolean[] }): string[] {
  const n = wordCount(text);
  const errs = Array.isArray(r.errors) ? r.errors.length : 0;
  const { points, words } = TRIAL_WRITE[stage];
  return [
    n < words * TRIAL_CFG.minWordsShare && '太短',
    r.points && r.points.filter(Boolean).length < Math.ceil(points.length * TRIAL_CFG.pointShare) && '要点没写全',
    !r.ok && errs > Math.max(1, Math.round(n / TRIAL_CFG.errPerWords)) && '错得多',
  ].filter((x): x is string => !!x);
}
export const writingPasses = (...a: Parameters<typeof writingLacks>): boolean => !writingLacks(...a).length;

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
