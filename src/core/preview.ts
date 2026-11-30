// 新词预习 (手机单词快刷, Lucas 2026-11-30, 游戏设计 三「手机复习页」): words studied on the phone before the game
// met them. The save keeps their ids in flags.previewed (comma list); a previewed word's first fight opens with the
// writing instead of the choice question. Ids drop out once the word is met (it is then in s.words).
import type { GameState } from './state';

/** At most this many previewed words are remembered (the oldest drop out). */
export const PREVIEW_KEEP = 300;

/** Words previewed on the phone and not met in the game yet. */
export function previewedIds(s: GameState): string[] {
  const v = s.flags.previewed;
  return typeof v === 'string' && v ? v.split(',').filter((id) => !s.words[id]) : [];
}

export function isPreviewed(s: GameState, id: string): boolean {
  return !s.words[id] && previewedIds(s).includes(id);
}

