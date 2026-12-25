// 单词怪只考自己句子里的语法 (Lucas 2026-12-25, 1.0.120): a grammar question hangs on a word only when that word stands in
// its sentence, in whatever form (hatte, frühesten, weinende, käme). A new item in src/data/grammar whose `keys` name a
// word that is merely about the same thing («Der Wievielte ist heute?» on Datum) fails here: name a word of the sentence.

import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { GAP_BANKS, type GapItem, type GapSys } from '../src/data/grammar/gaps';
import { IMP_FORMS } from '../src/data/grammar/gaps2';
import { LINE_MORE, type LineMoreSys } from '../src/data/grammar/more';
import { formsOf } from '../src/core/cues';
import { findUse } from '../src/core/journal';
import { fillGap, gapTask, lineMoreTask } from '../src/core/gram/gaps';
import { datPronAll, mirrorAll, praetModalAll, praetSeinAll, sepAll, timePrepAll } from '../src/core/gram/auto';
import { daWoAll, dieserAll, dochAll, manAll, wfrageAll, wissenAll } from '../src/core/gram/basics';
import { nichtAll, nichtHandAll } from '../src/core/gram/nicht';
import { impAll } from '../src/core/gram/impIn';
import { praetAll } from '../src/core/gram/praetIn';
import { adjAll } from '../src/core/gram/adj';
import { keinAll, meinAll } from '../src/core/gram/realDet';
import type { Word } from '../src/core/types';

const byDe = new Map<string, Word[]>();
for (const w of WORDS) byDe.set(w.de, [...(byDe.get(w.de) ?? []), w]);

/** Does one of the sentence's words belong to it: any listed form, a participle with an ending (die weinenden Kinder),
 *  a Konjunktiv II (käme), an ordinal (im dritten Stock)? */
function holds(line: string, w: Word): boolean {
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

const missing = (xs: GapItem[], full: (it: GapItem) => string): string[] =>
  xs.flatMap((it) => it.keys.filter((k) => !(byDe.get(k) ?? []).some((w) => holds(full(it), w))).map((k) => `${k}: ${full(it)}`));

describe('a grammar question stands in a sentence with its word', () => {
  it('the hand-written banks', () => {
    const out = (Object.keys(GAP_BANKS) as GapSys[]).flatMap((sys) => missing(GAP_BANKS[sys].items, (it) => gapTask(sys, it).full!).map((x) => `${sys} · ${x}`));
    expect(out).toEqual([]);
  });

  it('the hand-written items next to the ones found in examples, and the imperatives', () => {
    const text = { prompt: '', rule: '' };
    const out = (Object.keys(LINE_MORE) as LineMoreSys[]).flatMap((sys) => missing(LINE_MORE[sys], (it) => lineMoreTask(sys, it, text).full!).map((x) => `${sys} · ${x}`));
    out.push(...missing(IMP_FORMS.items, (it) => (it.focus ? fillGap(it.focus, it.ans) : it.ans)).map((x) => `imp · ${x}`));
    expect(out).toEqual([]);
  });

  it('what the generators find on every word of the list', () => {
    const gens = { datPronAll, mirrorAll, praetModalAll, praetSeinAll, sepAll, timePrepAll, daWoAll, dieserAll, dochAll, manAll, wfrageAll, wissenAll, nichtAll, nichtHandAll, impAll, praetAll, adjAll, keinAll, meinAll };
    const out: string[] = [];
    for (const [name, gen] of Object.entries(gens)) for (const w of WORDS) for (const t of gen(w, 200)) if (!holds(t.full ?? t.focus, w)) out.push(`${name} · ${w.de}: ${t.full ?? t.focus}`);
    expect([...new Set(out)]).toEqual([]);
  }, 60000);
});
