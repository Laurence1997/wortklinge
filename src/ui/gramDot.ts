// 语法掌握度圆点 (Lucas 2026-12-10 选 11, 游戏设计「语法掌握度到处算，加产出练习」): wherever a grammar shows up outside the
// book (语法秘境, 语法星位, 学习主线, 言石), its 语法书 entry's state is shown the way the book shows it: 空心 = 还没考,
// 半个 = 在练, 实心 = 掌握. Drawn with CSS (.gm-dot): the ◐ glyph breaks on some computers.

import { h } from './dom';
import { ENTRY_DEFS } from '../data/rulesBookDefs';
import { bookState, STATE_ZH, type BookState } from '../core/gram/bookStat';
import type { GameState } from '../core/state';

function stateOf(s: GameState, id: string | null | undefined): { tab: string; st: BookState; stat?: [number, number] } | null {
  const e = id ? ENTRY_DEFS.find((x) => x.id === id) : undefined;
  if (!e) return null;
  return { tab: e.tab, st: bookState(e, s), stat: s.gram?.book?.[e.id] };
}

/** The dot (with the entry, state and count on hover); '' when the id is no entry. */
export function gramDot(s: GameState, id: string | null | undefined): HTMLElement | string {
  const x = stateOf(s, id);
  if (!x) return '';
  return h(`span.gm-dot.${x.st}`, { title: `语法书「${x.tab}」：${STATE_ZH[x.st]}${x.stat ? ` · 对 ${x.stat[0]}/${x.stat[1]}` : ''}` });
}

/** Dot + 「语法书：在练」 as one small inline piece. */
export function gramDotLabel(s: GameState, id: string | null | undefined): HTMLElement | string {
  const x = stateOf(s, id);
  if (!x) return '';
  return h('span.gm-dot-label', gramDot(s, id), `语法书：${STATE_ZH[x.st]}${x.stat ? `（对 ${x.stat[0]}/${x.stat[1]}）` : ''}`);
}

/** The state as a word, for text-only buttons (言石). */
export function gramStateWord(s: GameState, id: string | null | undefined): string {
  const x = stateOf(s, id);
  return x ? STATE_ZH[x.st] : '';
}
