import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { BOARDS } from '../src/core/gram/boards';
import { GRAM_LV } from '../src/core/gram/hook';
import { gradeGram } from '../src/core/gram/task';
import { gapTask, impFormTask, allImpFormTasks } from '../src/core/gram/gaps';
import { GAP2_BANKS, IMP_FORMS, NO_ART, type Gap2Sys } from '../src/data/grammar/gaps2';
import { ENTRY_DEFS } from '../src/ui/rulesBook';
import { entryForSys } from '../src/core/gram/bookStat';

const BY_DE = new Map(WORDS.map((w) => [w.de, w]));
const SYS = Object.keys(GAP2_BANKS) as Gap2Sys[];

describe('A1–B1 考纲对照 1：A1 核心题', () => {
  it('every new bank item: words exist, one blank, unique options, the answer grades right and the wrong ones do not', () => {
    for (const sys of SYS) {
      const b = GAP2_BANKS[sys];
      expect(b.items.length, sys).toBeGreaterThanOrEqual(30);
      const seen = new Set<string>();
      for (const it of b.items) {
        const tag = `${sys}: ${it.zh}`;
        const sig = `${it.focus ?? ''}|${it.ans}`;
        expect(seen.has(sig), `duplicate ${tag}`).toBe(false);
        seen.add(sig);
        for (const k of it.keys) expect(BY_DE.has(k), `${tag} → ${k}`).toBe(true);
        if (it.focus) expect(it.focus.split('___').length, tag).toBe(2);
        const t = gapTask(sys, it);
        expect(gradeGram(t, it.ans).ok, tag).toBe(true);
        for (const a of it.alts ?? []) expect(gradeGram(t, a).ok, `${tag} alt ${a}`).toBe(true);
        if (it.wrong) {
          expect(new Set(t.options).size, tag).toBe(t.options!.length);
          for (const x of it.wrong) expect(gradeGram(t, x).ok, `${tag} ✗ ${x}`).toBe(false);
        } else expect(it.hint, tag).toBeTruthy();
        expect(/[一-鿿]/.test(t.full!), `${tag} full ${t.full}`).toBe(false);
        expect(t.full!.includes('___'), tag).toBe(false);
        expect(t.full!.includes('  '), `${tag} full ${t.full}`).toBe(false);
      }
      expect(GRAM_LV[sys], sys).toBe(b.lv);
      expect(BOARDS[sys], sys).toBeTruthy();
      expect(entryForSys(sys), sys).toBeTruthy();
    }
  });

  it('「（不加）」 drops the blank and keeps the sentence capitalized', () => {
    const it = GAP2_BANKS.artUse.items.find((x) => x.ans === NO_ART && x.focus!.startsWith('___'));
    if (it) {
      const t = gapTask('artUse', it);
      expect(/^[A-ZÄÖÜ]/.test(t.full!)).toBe(true);
    }
    for (const x of GAP2_BANKS.artUse.items.filter((y) => y.ans === NO_ART)) {
      const t = gapTask('artUse', x);
      expect(t.full!.includes(NO_ART)).toBe(false);
    }
  });

  it('imperative forms: typed, the words exist, two-part answers fill both blanks', () => {
    expect(IMP_FORMS.items.length).toBeGreaterThanOrEqual(36);
    for (const it of IMP_FORMS.items) {
      for (const k of it.keys) expect(BY_DE.has(k), `${it.zh} → ${k}`).toBe(true);
      const w = BY_DE.get(it.keys[0])!;
      const ts = allImpFormTasks(w);
      const t = ts.find((x) => x.answer === it.ans && x.zh === it.zh)!;
      expect(t, it.zh).toBeTruthy();
      expect(t.sys).toBe('imp');
      expect(gradeGram(t, it.ans).ok, it.zh).toBe(true);
      expect(t.full!.includes('___'), t.full).toBe(false);
      expect(t.full!.includes('…'), t.full).toBe(false);
    }
    const mach = IMP_FORMS.items.find((x) => x.ans === 'Mach … auf')!;
    const t = impFormTask(BY_DE.get(mach.keys[0])!, () => 0)!;
    expect(gradeGram(t, 'Mach auf').ok).toBe(true);
  });

  it('demPron is a real A1 entry with its board', () => {
    const d = ENTRY_DEFS.find((x) => x.id === 'demPron')!;
    expect(d.cefr).toBe('A1');
    expect(d.boards).toContain('demPron');
  });
});

import { typedOrder } from '../src/core/gram/hook';
describe('考纲对照 5：语序题打字排句', () => {
  const base = { sys: 'v2' as const, prompt: '时间、地点放句首：选语序正确的一句', focus: '今天外面非常冷。', tier: 0 as const, rule: '动词第二位', zh: '今天外面非常冷。' };
  it('gives the shared start, asks the rest, accepts the free middle orders but not a moved verb or pronoun', () => {
    const right = 'Heute ist es draußen sehr kalt.';
    const t = typedOrder({ ...base, answer: right, options: [right, 'Heute es ist draußen sehr kalt.'], full: right }, () => 0.3)!;
    expect(t.focus.startsWith('Heute ___.')).toBe(true);
    expect(t.options).toBeUndefined();
    expect(gradeGram(t, 'ist es draußen sehr kalt').ok).toBe(true);
    expect(gradeGram(t, right).ok).toBe(true);
    expect(gradeGram(t, 'es ist draußen sehr kalt').ok).toBe(false);
    // «Es ist sehr kalt draußen» is said as well (1.0.110: core/order.ts); the pronoun stays behind the verb.
    expect(gradeGram(t, 'ist es sehr kalt draußen').ok).toBe(true);
    expect(gradeGram(t, 'ist draußen es sehr kalt').ok).toBe(false);
  });
  it('leaves two-clause rests as a choice', () => {
    const right = 'Heute bleibe ich zu Hause, weil ich krank bin.';
    expect(typedOrder({ ...base, answer: right, options: [right, 'Heute ich bleibe zu Hause, weil ich krank bin.'], full: right }, () => 0.3)).toBeNull();
  });
});

import { searchEntries } from '../src/ui/bookSearch';
describe('语法树和搜索', () => {
  it('finds pages by Chinese, German or the Latin name, title hits first', () => {
    expect(searchEntries('Dativ').slice(0, 8).map((e) => e.id)).toEqual(expect.arrayContaining(['c3']));
    expect(searchEntries('与格').length).toBeGreaterThan(3);
    expect(searchEntries('passiv').map((e) => e.id)).toContain('passive');
    expect(searchEntries('Imperativ').map((e) => e.id)).toContain('imp');
    expect(searchEntries('Den nehme ich').map((e) => e.id)[0]).toBe('demPron');
    expect(searchEntries('')).toEqual([]);
  });
});
