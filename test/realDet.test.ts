// kein / mein / konnte / 形容词词尾 (1.0.110): asked only in sentences that were written that way. Until 1.0.109 the word was
// put into any sentence of the noun («Alle Vögel haben keinen Schnabel.», «Mach bitte das offizielle Fenster zu.»).
import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { KEIN_EX, PRAET_MODAL_EX } from '../src/data/grammar/a1';
import { exampleLines } from '../src/core/gram/lines';
import { accDetAll, detSlots, keinAll, meinAll } from '../src/core/gram/realDet';
import { adjAll } from '../src/core/gram/adj';
import { praetModalAll, type Many } from '../src/core/gram/auto';
import { dieserAll } from '../src/core/gram/basics';
import { DER_END, EIN_END, nounSlot } from '../src/core/gram/nouns';
import { gramBlocked, gramTaskKey } from '../src/core/gram/block';
import { GRAM_BLOCK2 } from '../src/data/grammar/gramBlock2';

const word = (de: string) => WORDS.find((w) => w.de === de)!;
const hand = new Set([...Object.values(KEIN_EX).flat().map((x) => x.split('|')[0]), ...Object.entries(PRAET_MODAL_EX).flatMap(([, xs]) => xs.map((x) => x.split('|')[0].replace(/[{}]/g, '')))]);
const slot = (de: string, stem = 'mein') => detSlots(de, [stem])[0];

describe('kein, mein, konnte and adjective endings come from real sentences', () => {
  const lists: Record<string, Many> = { kein: keinAll, mein: meinAll, praetModal: praetModalAll, adj: adjAll };
  for (const [sys, all] of Object.entries(lists)) {
    it(`${sys}: the sentence is one of the word's own, and the blank and the answer make it whole again`, () => {
      let n = 0;
      for (const w of WORDS) {
        const own = new Set(exampleLines(w).map((x) => x.de));
        for (const t of all(w, 200)) {
          n++;
          expect(own.has(t.full!) || hand.has(t.full!), `${w.de}: ${t.full}`).toBe(true);
          expect(t.focus.replace(/（[^（）]*）$/, '').replace('___', t.answer), w.de).toBe(t.full);
          expect(t.prompt.endsWith(t.zh!), `${w.de}: ${t.prompt}`).toBe(true);
        }
      }
      expect(n).toBeGreaterThan(250);
    });
  }

  it('every hand-written sentence belongs to a word of the list and is asked', () => {
    for (const [de, rows] of Object.entries(KEIN_EX)) {
      const w = word(de);
      expect(w, de).toBeTruthy();
      const asked = keinAll(w, 200).map((t) => t.full);
      for (const x of rows) expect(asked, x).toContain(x.split('|')[0]);
    }
    for (const [de, rows] of Object.entries(PRAET_MODAL_EX)) {
      const w = word(de);
      expect(w, de).toBeTruthy();
      const asked = praetModalAll(w, 200).map((t) => t.full);
      for (const x of rows) expect(asked, x).toContain(x.split('|')[0].replace(/[{}]/g, ''));
    }
  });

  it('the ending fits the gender, number and case of the noun', () => {
    for (const w of WORDS)
      for (const { de } of exampleLines(w))
        for (const x of detSlots(de, ['kein', 'mein', 'dein'])) {
          const cases = x.c ? [x.c] : (['nom', 'acc'] as const);
          for (const c of cases) expect(x.stem + EIN_END[x.g][c], `${de} [${x.form} ${x.noun}: ${x.g} ${x.c}]`).toBe(x.form.toLowerCase());
        }
  });
});

describe('what a noun is in its sentence', () => {
  it('one or many, and which case', () => {
    expect(slot('Ich verbringe das Wochenende mit meinen Freunden.')).toMatchObject({ g: 'pl', c: 'dat' });
    expect(slot('Ich habe meinen Mantel vergessen.')).toMatchObject({ g: 'm', c: 'acc', also: null });
    expect(slot('Hier liegt kein Messer.', 'kein')).toMatchObject({ g: 'n', c: 'nom', also: null });
    expect(slot('Das Bad hat kein Fenster.', 'kein')).toMatchObject({ g: 'n', c: 'acc', also: 'keine' });
    expect(slot('Das sind meine Koffer.')).toMatchObject({ g: 'pl', c: 'nom', also: null });
    expect(slot('Ich packe meinen Koffer.')).toMatchObject({ g: 'm', c: 'acc', also: 'meine' });
    expect(slot('Ich esse keinen Käse.', 'kein')).toMatchObject({ g: 'm', c: 'acc', also: null });
    expect(slot('Der Vater meines Freundes ist Arzt.')).toMatchObject({ g: 'm', c: 'gen' });
    expect(detSlots('Ich meine Tom.', ['mein'])).toEqual([]);
  });

  it('words that look like the plural of another one', () => {
    // die Leiter (no word of the list) is not the plural of der Leiter, die Herde not that of der Herd.
    expect(nounSlot(DER_END, 'e', 'Leiter', 'Ist ', ' stark genug?')).toBeNull();
    expect(nounSlot(DER_END, 'er', 'Herde', 'Wie viele Schafe sind in ', '?')).toBeNull();
    expect(nounSlot(DER_END, 'er', 'Leiter', '', ' ist neu.')).toMatchObject({ g: 'm', c: 'nom' });
  });

  it('dieser says 这些 for several and never for one', () => {
    const all = WORDS.flatMap((w) => dieserAll(w, 200));
    const of = (de: string) => all.find((t) => t.full === de)!.focus;
    expect(of('Was kosten diese Bananen?')).toContain('这些');
    expect(of('Ist diese Leiter stark genug, um mein Gewicht auszuhalten?')).toContain('这个');
    expect(of('Wie viele Schafe sind in dieser Herde?')).not.toContain('这些');
    for (const t of all) if (/这些|哪些/.test(t.focus)) expect(t.answer, t.full).not.toMatch(/(es|em)$/);
  });

  it('the accusative trial asks accusatives only', () => {
    const all = WORDS.flatMap((w) => accDetAll(w, 200));
    expect(all.length).toBeGreaterThan(200);
    for (const t of all) expect(t.answer, t.full).not.toMatch(/(em|er|es)$/);
  });
});

describe('adjective endings', () => {
  const of = (de: string, full: string) => adjAll(word(de), 200).find((t) => t.full === full);
  it('keeps the sentence and gives the base form, the comparative and the superlative', () => {
    const all = WORDS.flatMap((w) => adjAll(w, 200));
    expect(all.length).toBeGreaterThan(2500);
    expect(all.filter((t) => t.prompt.includes('的比较级')).length).toBeGreaterThan(30);
    expect(all.filter((t) => t.prompt.includes('的最高级')).length).toBeGreaterThan(30);
    // The base form is never a form that already has its ending (jugendliche, vorletzte).
    for (const t of all) expect(t.prompt, t.full).not.toMatch(/把 (jugendliche|vorletzte|mittlere|vordere|angestellte|mindeste)（/);
  });
  it('says what happens to the stem', () => {
    const t = WORDS.flatMap((w) => adjAll(w, 200)).find((x) => /把 hoch（/.test(x.prompt))!;
    expect(t.answer).toMatch(/^hoh/);
    expect(t.rule).toContain('hoh-');
  });
  it('a sentence with no adjective is no question', () => {
    expect(of('Fenster', 'Mach bitte das Fenster zu, es ist kalt.')).toBeUndefined();
  });
});

describe('gramBlock2', () => {
  it('every row still names a question the game would ask, and says why it is out', () => {
    for (const [k, why] of GRAM_BLOCK2) {
      expect(k).toMatch(/^[0-9a-f]{8}$/);
      expect(why.length).toBeGreaterThan(8);
    }
    const t = { sys: 'nicht' as const, full: 'Alle Vögel haben keinen Schnabel.', focus: '', answer: 'Alle Vögel haben keinen Schnabel.' };
    if (GRAM_BLOCK2.has(gramTaskKey(t))) expect(gramBlocked(t as never)).toBe(true);
  });
});
