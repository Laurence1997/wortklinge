import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { DAY } from '../src/core/config';
import { exampleOf, gradeDictation, gradeVowels, pickDrill, vowelMask } from '../src/core/wordDrill';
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

  it('1.0.67: words due in a sentence stay out; 「没记住」 words come first; practice only', () => {
    const s = newGame('T', 'student', T0);
    const ws = WORDS.filter((w) => !/\s/.test(w.de) && w.de.length > 2).slice(0, 30);
    ws.forEach((w, i) => (s.words[w.id] = { stage: 3, due: i < 2 ? T0 - DAY : T0 + 5 * DAY, ivl: 2 * DAY, fix: 0, ctx: 0, firstSeen: 0, lastSeen: i, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never));
    const ids = pickDrill(s, makeRng(1));
    expect(ids.length).toBe(10);
    expect(ids).not.toContain(ws[0].id);
    expect(ids).not.toContain(ws[1].id);
    expect(new Set(ids).size).toBe(10);
    const first = pickDrill(s, makeRng(1), 10, T0, [ws[20].id, ws[0].id]);
    expect(first[0]).toBe(ws[20].id);
    expect(first).not.toContain(ws[0].id);
  });

  it('gives an example sentence for the round-up', () => {
    const ex = exampleOf(zimmer.id, makeRng(2));
    expect(ex?.de).toMatch(/Zimmer/);
  });
});
