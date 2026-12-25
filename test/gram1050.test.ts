import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { gramOwn, gramTaskOf, pickGramAsk, GRAM_SYSTEMS } from '../src/core/gram/hook';
import { gramWeight, noteGram, weakGrams } from '../src/core/gram/pickGram';
import { gramTaskKey } from '../src/core/gram/block';
import { datPronAll, mirrorAll, praetModalAll, sepAll, timePrepAll } from '../src/core/gram/auto';
import { daWoAll, dochAll, manAll, wfrageAll, wissenAll } from '../src/core/gram/basics';
import { BOARDS } from '../src/core/gram/boards';
import { entryForSys } from '../src/ui/rulesBook';
import { WORDS } from '../src/data/words';

const seq = (n = 1) => {
  let seed = n;
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
};

describe('1.0.50 语法体检', () => {
  it('情态动词过去式 no longer slips gestern into the sentence', () => {
    // 1.0.110: the sentences are the examples themselves (test/realDet.test.ts), so a gestern in one was written there.
    const n = WORDS.filter((x) => x.pos === 'v').reduce((k, w) => k + praetModalAll(w, 200).length, 0);
    expect(n).toBeGreaterThan(100);
  });

  it('the rare core grammars now find questions in the example sentences', () => {
    const count = (f: (w: (typeof WORDS)[number], lv: number) => unknown[]) => WORDS.reduce((a, w) => a + (f(w, 200).length ? 1 : 0), 0);
    expect(count(sepAll)).toBeGreaterThan(100);
    expect(count(mirrorAll)).toBeGreaterThan(80);
    expect(count(timePrepAll)).toBeGreaterThan(150);
    expect(count(datPronAll)).toBeGreaterThan(15);
  });

  it('the six new grammars have questions, a board and a 语法书 entry', () => {
    const lists = { man: manAll, wissen: wissenAll, doch: dochAll, wfrage: wfrageAll, daWo: daWoAll } as const;
    for (const [sys, f] of Object.entries(lists)) {
      const n = WORDS.reduce((a, w) => a + f(w, 200).length, 0);
      expect(n, sys).toBeGreaterThan(10);
    }
    for (const sys of ['man', 'wissen', 'doch', 'wfrage', 'dieser', 'daWo'] as const) {
      expect(BOARDS[sys], sys).toBeTruthy();
      expect(entryForSys(sys), sys).toBeTruthy();
      expect(GRAM_SYSTEMS).toContain(sys);
    }
    // Every answer of a choice question is one of its options.
    for (const w of WORDS) for (const t of [...dochAll(w, 200), ...wfrageAll(w, 200), ...wissenAll(w, 200)]) expect(t.options).toContain(t.answer);
  });

  it('weak and unseen grammar weighs more, mastered mein steps back', () => {
    const s = newGame('T', 'x');
    s.level = 40;
    for (let i = 0; i < 12; i++) noteGram(s, 'mein', true);
    for (let i = 0; i < 6; i++) noteGram(s, 'sep', i < 2);
    expect(gramWeight(s, 'sep')).toBeGreaterThan(gramWeight(s, 'mein') * 5);
    expect(gramWeight(s, 'datPron')).toBeGreaterThan(gramWeight(s, 'mein'));
    expect(weakGrams(s).map((g) => g.sys)).toEqual(['sep']);
  });

  // 单词怪只考自己句子里的语法 (Lucas 2026-12-25): 1.0.50 borrowed a met word's sentence for the rare ones; that is gone.
  it('a word monster asks only the grammar its own word brings, the needed one first; none on a monster that has none', () => {
    const s = newGame('T', 'x');
    s.level = 40;
    s.gram = { boards: [...GRAM_SYSTEMS] };
    const met = WORDS.filter((w) => w.lvl <= 40);
    for (const w of met) s.words[w.id] = s.words[w.id] ?? ({} as never);
    const seen = new Set<string>();
    const rng = seq(9);
    for (let i = 0; i < 3000; i++) {
      const w = met[Math.floor(rng() * met.length)];
      const r = pickGramAsk(s, gramOwn(s, w, rng), rng);
      if (!r) continue;
      let own = false;
      for (let k = 0; k < 40 && !own; k++) own = !!gramTaskOf(s, r.task.sys, w, rng);
      expect(own, `${w.de}: ${r.task.sys}`).toBe(true);
      seen.add(r.task.sys);
      noteGram(s, r.task.sys, true);
    }
    // They still come up on the words that have them.
    for (const sys of ['sep', 'datPron', 'mirror', 'timePrep', 'wissen', 'man', 'doch', 'wfrage'] as const) expect(seen, sys).toContain(sys);
    const none = WORDS.find((w) => GRAM_SYSTEMS.every((k) => !gramTaskOf(s, k, w, seq(1))));
    if (none) for (let i = 0; i < 50; i++) expect(gramOwn(s, none, seq(i + 1))).toEqual([]);
  });

  it('task keys are stable', () => {
    expect(gramTaskKey({ sys: 'kein', full: 'Ich habe keinen Hund.', focus: '', answer: 'keinen' })).toBe(gramTaskKey({ sys: 'kein', full: 'Ich habe keinen Hund.', focus: 'x', answer: 'keinen' }));
    expect(gramTaskKey({ sys: 'kein', full: 'a', focus: '', answer: 'b' })).toMatch(/^[0-9a-f]{8}$/);
  });
});
