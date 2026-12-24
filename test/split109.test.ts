// 1.0.109 (Lucas 2026-12-23「修」): 拆词 cuts nouns by the hand-checked table (data/compounds.ts) and verbs by their conjugation.
// Before: Staatsbürgersc + Haft, Ich erstehe auf auf, and «Haus + Tür» judged wrong.
import { describe, expect, it } from 'vitest';
import { COMPOUNDS } from '../src/data/compounds';
import { CONJ } from '../src/data/verbs';
import { WORDS } from '../src/data/words';
import { gradeSplit, splitOf } from '../src/core/skillPool';
import type { Word } from '../src/core/types';

const word = (de: string, pos?: Word['pos']) => {
  const w = WORDS.find((x) => x.de === de && (!pos || x.pos === pos));
  if (!w) throw new Error(`not a word of the game: ${de}`);
  return w;
};
const cut = (de: string, pos?: Word['pos']) => splitOf(word(de, pos))?.answer ?? null;
const says = (de: string, input: string) => gradeSplit(splitOf(word(de))!, input);

describe('拆词 · 名词', () => {
  it('every line of the table is a noun of the game, and front + back are the word itself', () => {
    const nouns = new Set(WORDS.filter((w) => w.art).map((w) => w.de));
    expect(Object.keys(COMPOUNDS).length).toBeGreaterThan(800);
    for (const [de, c] of Object.entries(COMPOUNDS)) {
      expect(nouns.has(de), de).toBe(true);
      const own = c.fronts.find((f) => (f + c.back).toLowerCase() === de.toLowerCase()); // the way it stands in the word
      expect(own?.length, de).toBeGreaterThan(1);
      expect(c.back, de).toMatch(/^[A-ZÄÖÜ][a-zäöüß]+$/);
    }
  });

  it('shows the parts as the dictionary has them', () => {
    expect(cut('Haustür')).toBe('Haus + Tür');
    expect(cut('Straßenbahn')).toBe('Straße + Bahn');
    expect(cut('Wörterbuch')).toBe('Wort + Buch');
    expect(cut('Fahrkarte')).toBe('fahren + Karte');
    expect(cut('Ausgang')).toBe('aus + Gang');
    expect(cut('Haustier')).toBe('Haus + Tier');
  });

  it('a word that only looks like one can not be cut', () => {
    for (const de of ['Staatsbürgerschaft', 'Freundschaft', 'Kapital', 'Kaffee', 'Verlust', 'Entscheidung', 'Kollegin', 'Reisende', 'Beispiel', 'Freitag', 'Nachbar'])
      expect(splitOf(word(de)), de).toBeNull();
  });

  it('takes the dictionary form and the form in the word, any spelling of ß / umlauts, with articles, and cuts made finer', () => {
    for (const x of ['Haus + Tür', 'haus tuer', 'das Haus + die Tür', 'Haus+Tür', 'Haus - Tür', 'Haus, Tür']) expect(says('Haustür', x), x).toBe(true);
    for (const x of ['Hau + Tür', 'Tür + Haus', 'Haustür', 'Haus', 'Tür', 'Haus + Türen', '', '+']) expect(says('Haustür', x), x).toBe(false);
    expect(says('Straßenbahn', 'Straßen + Bahn')).toBe(true);
    expect(says('Straßenbahn', 'Strasse + Bahn')).toBe(true);
    expect(says('Straßenbahn', 'Straß + Bahn')).toBe(false);
    expect(says('Hauptbahnhof', 'Haupt + Bahnhof')).toBe(true);
    expect(says('Hauptbahnhof', 'Haupt + Bahn + Hof')).toBe(true);
    expect(says('Hauptbahnhof', 'Haupt + Hof')).toBe(false);
  });

  it('every answer the game shows counts, and so does every other form in the table', () => {
    for (const w of WORDS) {
      const t = splitOf(w);
      if (!t) continue;
      expect(gradeSplit(t, t.answer), w.de).toBe(true);
      expect(gradeSplit(t, w.de), w.de).toBe(false);
      for (const f of t.fronts ?? []) expect(gradeSplit(t, `${f} + ${t.back}`), `${w.de}: ${f}`).toBe(true);
    }
  });
});

describe('拆词 · 动词', () => {
  const verbs = WORDS.filter((w) => w.pos === 'v');

  it('a verb can be cut exactly when its conjugation is two words, and the prefix stands there once', () => {
    let n = 0;
    for (const w of verbs) {
      const t = splitOf(w), form = CONJ[w.de]?.forms.ich ?? '';
      expect(!!t, w.de).toBe(form.includes(' '));
      if (!t) continue;
      n += 1;
      expect(t.answer, w.de).toMatch(/^(Ich|Es) [a-zäöüß]+( mich| mir| sich)? (wieder )?[a-zäöüß]+$/);
      const pre = t.answer.replace(/^(Ich|Es) \S+ (mich |mir |sich )?/, '').replace(' ', ''); // wieder her + stellen
      expect(w.de.startsWith(pre), w.de).toBe(true);
      expect(t.answer.split(' ')[1].startsWith(pre) && !w.de.slice(pre.length).startsWith(pre), w.de).toBe(false);
    }
    expect(n).toBeGreaterThan(500);
  });

  it('the long prefixes, and the verbs that only look separable', () => {
    expect(cut('anrufen')).toBe('Ich rufe an');
    expect(cut('auferstehen')).toBe('Ich erstehe auf');
    expect(cut('hinzufügen')).toBe('Ich füge hinzu');
    expect(cut('voraussetzen')).toBe('Ich setze voraus');
    for (const de of ['antworten', 'umarmen']) expect(splitOf(word(de)), de).toBeNull();
  });

  it('what only a thing can do is said with es', () => {
    expect(cut('stattfinden')).toBe('Es findet statt');
    expect(says('stattfinden', 'Es findet morgen statt.')).toBe(true);
    expect(says('stattfinden', 'Ich finde statt')).toBe(false);
  });

  it('a verb with sich shows it; without it the cut still counts', () => {
    expect(cut('aufregen')).toBe('Ich rege mich auf');
    expect(says('aufregen', 'Ich rege mich auf')).toBe(true);
    expect(says('aufregen', 'ich rege auf')).toBe(true);
    expect(cut('ausdenken')).toBe('Ich denke mir aus');
  });

  it('a whole sentence counts, the verb left together does not', () => {
    expect(says('anrufen', 'Ich rufe dich morgen an!')).toBe(true);
    for (const x of ['Ich anrufe', 'Ich rufe', 'rufe an', 'Ich an rufe', 'Du rufst an']) expect(says('anrufen', x), x).toBe(false);
  });
});
