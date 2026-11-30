import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { DAY } from '../src/core/config';
import { dictationCounts, exampleOf, gradeDictation, gradeVowels, pickDrill, vowelMask } from '../src/core/wordDrill';
import { WORDS } from '../src/data/words';

const T0 = Date.now();

describe('手机单词快刷 (2026-11-30)', () => {
  const zimmer = WORDS.find((w) => w.de === 'Zimmer' && w.art)!;
  const gehen = WORDS.find((w) => w.de === 'gehen')!;

  it('masks every vowel of the word and keeps the article', () => {
    expect(vowelMask(zimmer)).toBe('das Z_mm_r');
    expect(vowelMask(gehen)).toBe('g_h_n');
  });

  it('vowel pass needs the exact word (no article needed); dictation wants the article, ae = ä', () => {
    expect(gradeVowels('Zimmer', zimmer).ok).toBe(true);
    expect(gradeVowels('das zimmer', zimmer).ok).toBe(true);
    expect(gradeVowels('Zummer', zimmer).ok).toBe(false);
    expect(gradeDictation('das Zimmer', zimmer).ok).toBe(true);
    expect(gradeDictation('der Zimmer', zimmer).ok).toBe(false);
    const w = WORDS.find((x) => x.art && /ä/.test(x.de))!;
    expect(gradeDictation(`${w.art} ${w.de.replace(/ä/g, 'ae')}`, w).ok).toBe(true);
  });

  it('due words come first; learned words fill the group; only due words count', () => {
    const s = newGame('T', 'student', T0);
    const ws = WORDS.filter((w) => !/\s/.test(w.de) && w.de.length > 2).slice(0, 30);
    ws.forEach((w, i) => (s.words[w.id] = { stage: 3, due: i < 2 ? T0 - DAY : T0 + 5 * DAY, ivl: 2 * DAY, fix: 0, ctx: 0, firstSeen: 0, lastSeen: i, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never));
    const ids = pickDrill(s, makeRng(1));
    expect(ids.length).toBe(10);
    expect(ids.slice(0, 2).sort()).toEqual([ws[0].id, ws[1].id].sort());
    expect(new Set(ids).size).toBe(10);
    expect(dictationCounts(s, ws[0].id)).toBe(true);
    expect(dictationCounts(s, ws[5].id)).toBe(false);
  });

  it('gives an example sentence for the round-up', () => {
    const ex = exampleOf(zimmer.id, makeRng(2));
    expect(ex?.de).toMatch(/Zimmer/);
  });
});
