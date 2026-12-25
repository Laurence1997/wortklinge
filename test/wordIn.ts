// Does a sentence have this word in it, in whatever form? Used by the tests of 单词怪只考自己句子里的语法 (1.0.122).
import { formsOf } from '../src/core/cues';
import { findUse } from '../src/core/journal';
import type { Word } from '../src/core/types';

/** Any listed form, a participle with an ending (die weinenden Kinder), a Konjunktiv II (käme), an ordinal (im dritten
 *  Stock). */
export function hasWordIn(line: string, w: Word): boolean {
  if (findUse(line, w)) return true;
  const is = (t: string, form?: string) => formsOf(t).some((e) => e.w === w && (!form || e.form === form));
  return line.replace(/[^A-Za-zÄÖÜäöüß\- ]/g, ' ').split(/\s+/).filter(Boolean).some((t) => {
    const stem = t.replace(/(em|en|er|es|e)$/, '');
    const flat = t.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
    return (
      is(t) ||
      is(stem, 'pp') || is(`${stem}n`, 'pp') || is(`${stem}en`, 'pp') ||
      (/d$/.test(stem) && is(stem.slice(0, -1), 'inf')) ||
      (w.pos === 'num' && (stem === w.de || `${stem}e` === w.de)) ||
      [flat, flat.replace(/e$/, ''), flat.replace(/est$/, 'st'), flat.replace(/et$/, 't'), flat.replace(/en$/, '')].some((x) => is(x, 'past'))
    );
  });
}
