// 区内路网 (方案 3, Lucas 2026-11-28): how far you are with a scene's word group, for the route map's circles and the
// scene panel's 「去下一个没学完的格子」. A word counts as met once you have fought it (a 推定会 guess that was never
// fought still waits); a 蚀变 scene counts its advanced group once that segment is open.
import type { GameState } from './state';
import type { SceneDef } from '../data/world';
import { WORD_BY_ID } from '../data/words';
import { isPlaced } from './placement';
import { erodeOpen, groupOf, halfOrBetter, secondBatchOpen } from './erosion';
import { has, UNLOCK } from './unlocks';
import { eligible } from './spawn';

export interface SceneProgress {
  met: number;
  total: number;
  /** A word here you have not met yet that can come as a monster now. */
  open: boolean;
}

export function sceneProgress(s: GameState, sc: SceneDef): SceneProgress {
  const ids = sc.erodeSeg && sc.eroded?.length && erodeOpen(s, sc.erodeSeg) ? sc.eroded : sc.words ?? [];
  let met = 0;
  let total = 0;
  let open = false;
  for (const id of ids) {
    const w = WORD_BY_ID[id];
    if (!w || w.family === 'truhe' || w.tutorial) continue;
    total++;
    const p = s.words[id];
    if (p && (!isPlaced(p) || p.retired)) met++;
    else if (!open && eligible(s, w)) open = true;
  }
  return { met, total, open };
}

/** The scene's state on the map: not started, under way (met/total), or every word met. */
export function sceneState(pr: SceneProgress): 'new' | 'part' | 'done' {
  return pr.total > 0 && pr.met >= pr.total ? 'done' : pr.met > 0 ? 'part' : 'new';
}

/** 1.0.40 (Lucas 2026-12-04): why a scene's words you have not met can't come yet, for the scene panel. */
export function lockedReason(s: GameState, sc: SceneDef): string {
  const ids = sc.erodeSeg && sc.eroded?.length && erodeOpen(s, sc.erodeSeg) ? sc.eroded : sc.words ?? [];
  let lv = 0;
  let batch = 0;
  let erode = 0;
  let other = 0;
  let halfNeed = 0;
  for (const id of ids) {
    const w = WORD_BY_ID[id];
    if (!w || w.family === 'truhe' || w.tutorial) continue;
    const p = s.words[id];
    if (p && (!isPlaced(p) || p.retired)) continue;
    if (eligible(s, w)) continue;
    if (!has(s.level, 'typing') && !w.art) lv++;
    else if (w.erode && !erodeOpen(s, w.erode)) erode++;
    else if (w.batch === 2 && !secondBatchOpen(s, w)) {
      batch++;
      const g = groupOf(w);
      halfNeed = Math.max(halfNeed, Math.ceil(g.length / 2) - g.filter((x) => halfOrBetter(s.words[x.id])).length);
    } else other++;
  }
  const n = lv + batch + erode + other;
  if (!n) return '';
  const parts: string[] = [];
  if (lv) parts.push(`${lv} 个要 ${UNLOCK.typing} 级（1 级只打名词）`);
  if (batch) parts.push(`${batch} 个第二批要这格再有 ${Math.max(1, halfNeed)} 个词到半名（打到期回来的那一击）`);
  if (erode) parts.push(`${erode} 个要等蚀变开放`);
  if (other) parts.push(`${other} 个要先打过前面的词`);
  return `这格现在没有能刷的新词，还有 ${n} 个没开：${parts.join('；')}`;
}
