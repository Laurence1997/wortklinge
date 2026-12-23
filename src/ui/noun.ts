// 冠词分色 (1.0.108, 游戏设计「冠词分色」): a word as the word cards show it. A noun gets its gender's mark and colour
// (der ■ blue, die ● red, das ◆ green, plural ▲ amber); other words stay plain. Never on a question that asks for the
// article: only where the answer is already out.
import type { Word } from '../core/types';
import { fullForm, genderOf } from '../data/words';
import { h } from './dom';

/** The mark alone, e.g. on the der / die / das filter. */
export function artMark(g: 'm' | 'f' | 'n' | 'pl'): HTMLElement {
  return h(`i.art-mark.g-${g}`);
}

export function nounEl(w: Word, text = fullForm(w)): HTMLElement {
  const g = genderOf(w);
  return g ? h(`span.noun.g-${g}`, artMark(g), text) : h('span.noun', text);
}
