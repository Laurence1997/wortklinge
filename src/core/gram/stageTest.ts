// 阶段检测 (Lucas 2026-12-09 选 4, 1.0.73): at 30 / 80 / 120 / 200 a check of that CEFR band, outside combat:
// grammar questions from every askable entry of the band (the game's own generators, as in 「练 5 道」) plus one piece
// of writing in the style of that Goethe exam, corrected by the existing AI 小作文. The report says 达到 / 没达到 and
// lists the entries to go back to. No reward, nothing taken; any number of tries. The save keeps the last and the best
// try per band (optional field gram.stage).

import type { Rng } from '../rng';
import type { GameState } from '../state';
import { ENTRY_DEFS, type Cefr, type EntryDef } from '../../data/rulesBookDefs';
import { canPractice, practiceTasks } from './bookPractice';
import type { GramTask } from './task';

export interface Stage {
  cefr: Cefr;
  /** Level from which this band's check opens. */
  lv: number;
  /** The writing task (Goethe style for that level), in Chinese. */
  write: string;
  /** Target length in words; under 60% of it the writing doesn't pass. */
  words: number;
}

export const STAGES: Stage[] = [
  { cefr: 'A1', lv: 30, words: 30, write: '给朋友写一条短消息（约 30 词）：说说你这个周末打算做什么，约他一起，问他有没有时间。' },
  { cefr: 'A2', lv: 80, words: 50, write: '给朋友写一封邮件（约 50 词）：你刚搬了家，介绍一下新住处和周围，邀请他来玩，说清楚什么时候、怎么走。' },
  { cefr: 'B1', lv: 120, words: 80, write: '在网上论坛发表看法（约 80 词）：网上购物好不好？说出你的观点、两个理由和一次自己的经历。' },
  { cefr: 'B2', lv: 200, words: 150, write: '给报社写读者来信（约 150 词）：城市该不该禁止私家车进市中心？写出正反两面的理由，给出你的立场和建议。' },
];

export const STAGE_CFG = { minQ: 20, maxQ: 30, passAcc: 0.8, minWordsShare: 0.6, errPerWords: 40 };

export interface StageItem {
  entry: string;
  task: GramTask;
}

export interface StageTry {
  at: number;
  /** Grammar right / asked. */
  g: [number, number];
  /** Writing: 1 passed, 0 not, absent = not tested. */
  w?: 0 | 1;
  pass: boolean;
}

export interface StageSave {
  last: StageTry;
  best?: StageTry;
}

export function stageOpen(s: Pick<GameState, 'level'>, st: Stage): boolean {
  return s.level >= st.lv;
}

/** The band's entries that can be asked. */
export function stageEntries(cefr: Cefr): EntryDef[] {
  return ENTRY_DEFS.filter((e) => e.cefr === cefr && canPractice(e));
}

/** One task from every entry of the band (when one can be made), then more round the list up to minQ; at most maxQ. */
export function stageTasks(s: GameState, cefr: Cefr, rng: Rng = Math.random): StageItem[] {
  const entries = stageEntries(cefr);
  const pools = entries.map((e) => ({ e, ts: practiceTasks(s, e, 3, rng) })).filter((p) => p.ts.length);
  const out: StageItem[] = [];
  for (let round = 0; round < 3 && out.length < STAGE_CFG.minQ; round++) {
    for (const p of pools) {
      const t = p.ts[round];
      if (t && (round === 0 || out.length < STAGE_CFG.minQ)) out.push({ entry: p.e.id, task: t });
    }
  }
  // Shuffle so one entry's questions don't come in a row.
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, STAGE_CFG.maxQ);
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((x) => /[A-Za-zÄÖÜäöüß]/.test(x)).length;
}

/** Writing passes: long enough, and the AI found it right or at most one error per errPerWords words. */
export function writingPasses(st: Stage, text: string, r: { ok: boolean; errors?: unknown[] }): boolean {
  const n = wordCount(text);
  if (n < st.words * STAGE_CFG.minWordsShare) return false;
  const errs = Array.isArray(r.errors) ? r.errors.length : 0;
  return r.ok || errs <= Math.max(1, Math.round(n / STAGE_CFG.errPerWords));
}

/** 达到 = grammar at least passAcc, and writing passed (or not tested: then the verdict is on grammar alone). */
export function stagePass(g: [number, number], w: 0 | 1 | undefined): boolean {
  return g[1] > 0 && g[0] / g[1] >= STAGE_CFG.passAcc && w !== 0;
}

/** Entries of this try to go back to: any wrong answer, worst first. */
export function stageWeak(items: StageItem[], ok: boolean[]): Array<{ entry: string; right: number; asked: number }> {
  const m = new Map<string, [number, number]>();
  items.forEach((it, i) => {
    const [r, n] = m.get(it.entry) ?? [0, 0];
    m.set(it.entry, [r + (ok[i] ? 1 : 0), n + 1]);
  });
  return [...m.entries()]
    .filter(([, [r, n]]) => r < n)
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])
    .map(([entry, [right, asked]]) => ({ entry, right, asked }));
}

/** Keep the try on the save: last always, best when its grammar share is at least as good (a pass beats a fail). */
export function saveStage(s: GameState, cefr: Cefr, t: StageTry): void {
  s.gram ??= {};
  const all = (s.gram.stage ??= {});
  const old = all[cefr];
  const score = (x: StageTry) => (x.pass ? 1 : 0) * 10 + x.g[0] / Math.max(1, x.g[1]);
  const best = !old?.best || score(t) >= score(old.best) ? t : old.best;
  all[cefr] = { last: t, best };
}
