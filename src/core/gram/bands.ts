// 一段语法全部掌握 (Lucas 2026-12-10 选 13, 游戏设计「语法掌握度到处算，加产出练习」): when every entry battles ask in a band
// (A1 1–30, A2 31–80, B1 81–120, B2 121–160, as 突破试炼; trialReport.ts bandEntries) is 掌握, the player earns the title
// 「A1 语法通」 (A2 / B1 / B2 the same) and the book at the hero's shoulder changes colour: A1 green, A2 blue, B1 purple,
// B2 gold. Looks only, no stats. Earned once and kept for good, even if an entry later drops back to 在练; the book
// shows the highest band earned. Save: gram.bands (optional).

import type { GameState } from '../state';
import type { Stage } from '../stages';
import { bandEntries } from './trialReport';
import { bookState } from './bookStat';

export const BAND_ORDER: Stage[] = ['A1', 'A2', 'B1', 'B2'];
export const BAND_TITLE: Record<Stage, string> = { A1: 'A1 语法通', A2: 'A2 语法通', B1: 'B1 语法通', B2: 'B2 语法通' };
export const BAND_COLOR_ZH: Record<Stage, string> = { A1: '绿色', A2: '蓝色', B1: '紫色', B2: '金色' };

export interface BandProgress {
  stage: Stage;
  master: number;
  total: number;
  earned: boolean;
  /** Entries of the band not mastered yet. */
  left: string[];
}

export function bandProgress(s: Pick<GameState, 'level' | 'gram'>, stage: Stage): BandProgress {
  const es = bandEntries(stage);
  const left = es.filter((e) => bookState(e, s) !== 'master').map((e) => e.id);
  return { stage, master: es.length - left.length, total: es.length, earned: (s.gram?.bands ?? []).includes(stage), left };
}

/** Bands fully mastered now and not earned yet. */
export function newBands(s: Pick<GameState, 'level' | 'gram'>): Stage[] {
  return BAND_ORDER.filter((st) => {
    if ((s.gram?.bands ?? []).includes(st)) return false;
    const p = bandProgress(s, st);
    return p.total > 0 && p.left.length === 0;
  });
}

/** Earn every band that is complete now. Returns the bands just earned (the caller shows the title and recolours). */
export function awardBands(s: GameState): Stage[] {
  const nb = newBands(s);
  if (nb.length) {
    s.gram ??= {};
    s.gram.bands = [...(s.gram.bands ?? []), ...nb];
  }
  return nb;
}

/** The book's colour: the highest band earned, or null (the original purple book with the gold glow). */
export function bookTier(s: Pick<GameState, 'gram'>): Stage | null {
  const got = s.gram?.bands ?? [];
  for (let i = BAND_ORDER.length - 1; i >= 0; i--) if (got.includes(BAND_ORDER[i])) return BAND_ORDER[i];
  return null;
}
