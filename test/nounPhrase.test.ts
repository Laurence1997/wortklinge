// 冠词颜色 (1.0.108): which words of an answered text carry the noun's colour (src/core/nounPhrase.ts).
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../src/core/cloze';
import { colourLine, genderOfText, nounParts, type Piece } from '../src/core/nounPhrase';
import type { Word } from '../src/core/types';
import { WORDS } from '../src/data/words';

const noun = (de: string): Word => WORDS.find((w) => w.art && w.de === de)!;
const zimmer = noun('Zimmer'), miete = noun('Miete'), tisch = noun('Tisch'), milch = noun('Milch'), wein = noun('Wein'), kunde = noun('Kunde');
const show = (ps: Piece[]) => ps.map((p) => (p.g ? `<${p.g}:${p.s}>` : p.s)).join('');
const cut = (x: string, w = tisch, inS = '', pl = false) => show(nounParts(x, w, inS, pl));

describe('a word or a short phrase', () => {
  it('follows the noun: der, die, das, and the plural on its own', () => {
    expect(genderOfText('der Tisch', tisch)).toBe('m');
    expect(genderOfText('den Tisch', tisch)).toBe('m');
    expect(genderOfText('des Tisches', tisch)).toBe('m');
    expect(genderOfText('einer Miete', miete)).toBe('f');
    expect(genderOfText('das Zimmer', zimmer)).toBe('n');
    expect(genderOfText('die Tische', tisch)).toBe('pl');
    expect(genderOfText('den Tischen', tisch)).toBe('pl');
  });

  it('a plural that looks like the singular is still the plural', () => {
    expect(zimmer.pl).toBe('Zimmer');
    for (const x of ['die Zimmer', 'zwei Zimmer', 'meine Zimmer', 'den Zimmern', 'die drei Zimmer']) expect(genderOfText(x, zimmer), x).toBe('pl');
    expect(genderOfText('mein Zimmer', zimmer)).toBe('n');
    expect(genderOfText('Zimmer', zimmer, '', true)).toBe('pl');
  });

  it('der Kunde: den Kunden is one of them, mit den Kunden all of them', () => {
    expect(kunde.pl).toBe('Kunden');
    expect(genderOfText('den Kunden', kunde)).toBe('m');
    expect(genderOfText('dem Kunden', kunde)).toBe('m');
    expect(genderOfText('mit den Kunden', kunde)).toBe('pl');
    expect(genderOfText('die Kunden', kunde)).toBe('pl');
  });

  it('an article alone takes the colour of the noun behind it; other words have none', () => {
    expect(genderOfText('der', tisch, 'Der Tisch ist neu.')).toBe('m');
    expect(genderOfText('ist', tisch, 'Der Tisch ist neu.')).toBeNull();
    expect(genderOfText('trinke', WORDS.find((w) => w.pos === 'v')!)).toBeNull();
  });
});

describe('a whole sentence', () => {
  it('colours the noun and its article, nothing else', () => {
    expect(cut('Die Zeit reicht für einen neuen Tisch.')).toBe('Die Zeit reicht für <m:einen neuen Tisch>.');
    expect(cut('Am Tisch sitzt die Frau.')).toBe('<m:Am Tisch> sitzt die Frau.');
    expect(cut('Das sind zwei Zimmer!', zimmer)).toBe('Das sind <pl:zwei Zimmer>!');
    expect(cut('Ja, Tisch!')).toBe('Ja, <m:Tisch>!');
    expect(cut('den Tisch')).toBe('<m:den Tisch>');
    expect(cut('Zimmer', zimmer, '', true)).toBe('<pl:Zimmer>');
    expect(cut('Das ist neu.')).toBe('Das ist neu.');
  });

  it('never takes the article of another noun', () => {
    expect(cut('Ich nehme ein Glas Wein.', wein)).toBe('Ich nehme ein Glas <m:Wein>.');
    expect(cut('Ich trinke den Kaffee mit Milch.', milch)).toBe('Ich trinke den Kaffee mit <f:Milch>.');
    expect(cut('Ist das Milch?', milch)).toBe('Ist das <f:Milch>?');
    expect(cut('Ich trinke am liebsten Wein.', wein)).toBe('Ich trinke am liebsten <m:Wein>.');
    expect(cut('Die trinken Milch.', milch)).toBe('Die trinken <f:Milch>.');
  });

  it('adjectives stand between, also two of them and with sehr', () => {
    expect(cut('Das ist ein sehr guter Wein.', wein)).toBe('Das ist <m:ein sehr guter Wein>.');
    expect(cut('Er kauft einen großen, runden Tisch.')).toBe('Er kauft <m:einen großen, runden Tisch>.');
    expect(cut('Wir suchen ein ruhigeres Zimmer.', zimmer)).toBe('Wir suchen <n:ein ruhigeres Zimmer>.');
    expect(cut('Unsere beiden Zimmer sind klein.', zimmer)).toBe('<pl:Unsere beiden Zimmer> sind klein.');
  });

  it('on every example sentence: only adjectives between article and noun, so no capital letter', () => {
    let runs = 0;
    const bad: string[] = [];
    for (const w of WORDS) {
      if (!w.art) continue;
      for (const x of EXAMPLES[w.id] ?? []) {
        for (const p of nounParts(x.split('|')[0].replace(/[{}]/g, ''), w)) {
          if (!p.g) continue;
          runs++;
          if (p.s.split(/\s+/).slice(1, -1).some((t) => !/^[a-zäöüß]/.test(t))) bad.push(p.s);
        }
      }
    }
    expect(runs).toBeGreaterThan(10000);
    expect(bad).toEqual([]);
  });
});

describe('a line with a blank', () => {
  const line = (x: string, w: Word, plural = false, whole = false) =>
    colourLine(x.split(/(\[[^\]]*\])/).filter(Boolean).map((s) => ({ s: s.replace(/^\[|\]$/g, ''), done: s.startsWith('[') })), w, plural, whole)
      .map(show)
      .join('|');

  it('the article outside the blank has the same colour as the noun in it', () => {
    expect(line('Die [Milch] ist alle.', milch)).toBe('<f:Die >|<f:Milch>| ist alle.');
    expect(line('Er kauft einen neuen [Tisch].', tisch)).toBe('Er kauft <m:einen neuen >|<m:Tisch>|.');
    expect(line('Er trinkt ein Glas [Wein].', wein)).toBe('Er trinkt ein Glas |<m:Wein>|.');
  });

  it('and the noun outside the blank that of the article in it', () => {
    expect(line('[Der] Tisch ist neu.', tisch)).toBe('<m:Der>|<m: Tisch> ist neu.');
    expect(line('Ich sehe [den] alten Tisch.', tisch)).toBe('Ich sehe |<m:den>|<m: alten Tisch>.');
  });

  it('a blank with something else colours nothing, unless the line itself was the answer', () => {
    expect(line('Die Milch [ist] alle.', milch)).toBe('Die Milch |ist| alle.');
    expect(line('Die Milch [ist] alle.', milch, false, true)).toBe('<f:Die Milch> |ist| alle.');
  });

  it('das Zimmer → die [Zimmer] is the plural, on both sides', () => {
    expect(line('das Zimmer → die [Zimmer]', zimmer, true)).toBe('das Zimmer → <pl:die >|<pl:Zimmer>');
  });
});
