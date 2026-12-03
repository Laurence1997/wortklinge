import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { GENDER_PAGES } from '../src/ui/rulesBoard';
import { GRAMMAR_PAGES, gramPageFor, seenBoardsPage } from '../src/ui/rulesGrammar';
import { BOARDS } from '../src/core/gram/boards';
import type { GramSys } from '../src/core/gram/task';

describe('告示牌「格和介词」和词缀 (2026-12-03)', () => {
  it('every wrong-answer jump lands on a page that exists', () => {
    const ids = new Set(GRAMMAR_PAGES.map((p) => p.id));
    for (const sys of ['kein', 'mein', 'datPron', 'dblObj', 'prepDat', 'prepAcc', 'twoway', 'posVerb', 'timePrep', 'woher', 'prep', 'genPrep'] as GramSys[]) {
      expect(ids.has(gramPageFor(sys)!), sys).toBe(true);
    }
    expect(gramPageFor('k2')).toBeNull();
    expect(gramPageFor(undefined)).toBeNull();
  });

  it('page ids are unique and tables are rectangular', () => {
    expect(new Set(GRAMMAR_PAGES.map((p) => p.id)).size).toBe(GRAMMAR_PAGES.length);
    for (const p of GRAMMAR_PAGES) for (const it of p.items) if (it.table) for (const r of it.table) expect(r.length, `${p.id} ${it.head}`).toBe(it.table[0].length);
  });

  it('学过的规则怪谈 lists the boards the save has seen, in order, and skips unknown ids', () => {
    const page = seenBoardsPage(['datPron', 'nope', 'prepDat']);
    expect(page.items.map((i) => i.head)).toEqual([BOARDS.datPron!.title.replace(/^规则怪谈 · /, ''), BOARDS.prepDat!.title.replace(/^规则怪谈 · /, '')]);
    expect(seenBoardsPage([]).items).toEqual([]);
  });

  it('every suffix on the der/die/das pages carries a meaning', () => {
    for (const id of ['g1', 'g3', 'g4']) {
      for (const it of GENDER_PAGES.find((p) => p.id === id)!.items) {
        if (it.head.startsWith('-') || it.head.startsWith('Ge-')) expect(it.mean, it.head).toBeTruthy();
      }
    }
  });

  it('the prefix page only uses words from the game word list as examples', () => {
    const known = new Set(WORDS.map((w) => w.de.replace(/^sich /, '')));
    const page = GENDER_PAGES.find((p) => p.id === 'g8')!;
    for (const it of page.items.slice(1)) {
      if (it.head.startsWith('über-')) continue;
      for (const x of it.ex ?? []) {
        const de = x.split('|')[0].replace(/^(der|die|das) /, '');
        expect(known.has(de), de).toBe(true);
      }
    }
  });
});
