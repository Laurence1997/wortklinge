// The big German line as DOM (1.0.108, 游戏设计「界面减法版 · 战斗画面」): fights (battle.ts) and the answer pages outside
// them (sheet.ts) draw it alike. What the line says is worked out in battleLine.ts.
import { colourLine, type Piece } from '../core/nounPhrase';
import type { Word } from '../core/types';
import { MISSING, type DonePart, type LinePart } from './battleLine';
import { h } from './dom';

/** Text cut by nounParts, the coloured pieces in their own element; `at` underlines the one letter that was off. */
export const coloured = (cut: Piece[], at?: [number, number]): Array<HTMLElement | string> => {
  let n = 0;
  return cut.map((x) => {
    const a = n;
    n += x.s.length;
    const from = at ? Math.max(0, at[0] - a) : 0, to = at ? at[1] - a : 0;
    const inner = at && at[0] < n && to > from ? [x.s.slice(0, from), h('u', x.s.slice(from, to)), x.s.slice(to)] : [x.s];
    return x.g ? h(`span.g-${x.g}`, ...inner) : inner.length > 1 ? h('span', ...inner) : x.s;
  });
};

export interface LineOpts {
  /** The answer is out: the noun and its own article carry its gender's colour (冠词颜色 — never on a question). */
  done?: boolean;
  /** Builds the blank number i; without it a blank is an empty slot. */
  gap?: (i: number) => HTMLElement;
  sound?: () => HTMLElement;
  word?: Word;
  plural?: boolean;
  whole?: boolean;
  tail?: HTMLElement | string;
}

export function lineEl(parts: Array<LinePart | DonePart>, fs: number, o: LineOpts = {}): HTMLElement {
  let i = 0;
  const el = h('div.bt-line');
  el.style.fontSize = `${fs}px`;
  const cuts = colourLine(
    parts.map((p) => ({ s: p.s, done: p.k === 'ok' || p.k === 'fix' || (p.k === 'mark' && !!o.done), stop: p.k === 'hint' || p.k === 'sound' || p.k === 'chip' })),
    o.word,
    o.plural,
    o.whole,
  );
  parts.forEach((p, n) => {
    if (p.k === 'text') el.append(...coloured(cuts[n]));
    else if (p.k === 'gap') el.append(o.gap ? o.gap(i++) : h('span.bt-slot'));
    else if (p.k === 'sound') el.append(...stuck(o.sound?.()));
    else el.append(h(`span.p-${p.k}`, ...coloured(cuts[n], 'at' in p ? p.at : undefined)));
  });
  el.append(...stuck(o.tail));
  return el;
}

/** A loudspeaker never starts a row alone: the word joiner in its box keeps it with the last word. */
const stuck = (x?: HTMLElement | string): HTMLElement[] => (x ? [h('span.keep', '\u2060', x)] : []);

/** 「你写的：」 small under the right line, the wrong words struck through. */
export function mineEl(mine: DonePart[]): HTMLElement {
  return h('div.bt-mine', '你写的：', ...mine.map((p) => (p.k === 'bad' ? h('s', ...(p.at ? [p.s.slice(0, p.at[0]), h('u', p.s.slice(p.at[0], p.at[1])), p.s.slice(p.at[1])] : [p.s])) : p.s)));
}

/** 改一次: your own line, what is wrong in a red box, an empty one where something is missing. */
export function offEl(mine: DonePart[]): HTMLElement {
  return h('div.bt-off', h('small', '你写的：'), ...mine.map((p) => (p.k !== 'off' ? p.s : p.s === MISSING ? h('span.p-off.none') : h('span.p-off', p.s))));
}
