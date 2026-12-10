import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { BOARDS } from '../src/core/gram/boards';
import { GRAM_LV } from '../src/core/gram/hook';
import { gradeGram } from '../src/core/gram/task';
import { gapTask } from '../src/core/gram/gaps';
import { GAP3_BANKS, type Gap3Sys } from '../src/data/grammar/gaps3';
import { entryForSys } from '../src/core/gram/bookStat';
import { entryById } from '../src/ui/rulesBook';

// A1–B1 考纲对照 第二版 7、8 (1.0.94) and 第三版 (the last four book-only entries: timeSpan, werden3, einander, artSense).
const BY_DE = new Map(WORDS.map((w) => [w.de, w]));
const SYS = Object.keys(GAP3_BANKS) as Gap3Sys[];

describe('A1–B1 考纲对照 第二版', () => {
  it('every bank item: words exist, one blank, unique options, the answer grades right and the wrong ones do not', () => {
    expect(SYS.length).toBe(16);
    for (const sys of SYS) {
      const b = GAP3_BANKS[sys];
      expect(b.items.length, sys).toBeGreaterThanOrEqual(24);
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
      const e = entryForSys(sys);
      expect(e, sys).toBeTruthy();
    }
  });

  it('8: the new entry and the passive perfect paragraph are in the book', () => {
    const q = entryById('quantDet')!;
    expect(q && q.one && q.why && q.items.length).toBeTruthy();
    const p = entryById('passive')!;
    expect(p.items.some((x) => /worden/.test(JSON.stringify(x)))).toBe(true);
  });
});
