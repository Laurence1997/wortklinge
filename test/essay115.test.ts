// 小作文分文体、自己改一遍 (1.0.115, 母语老师检查 2026-12-24 第 5 项): the tasks, what is said about a text without the AI, and
// the second version against the AI's marks.
import { describe, expect, it } from 'vitest';
import { ESSAY, draftOf, essayFrame, essayLine, essayWords, essayXp, formNotes, keepEssay, marksOf, pickEssay, repairsOf, reworked, tooShort, wordsUsed } from '../src/core/essay';
import { newGame, type GameState } from '../src/core/state';
import { TRIAL_WRITE, writingLacks } from '../src/core/gram/trialReport';
import { ESSAY_BY_ID, ESSAY_TASKS, phrasesFor, type EssayAsk } from '../src/data/essayTasks';
import { WORDS } from '../src/data/words';
import { makeRng } from '../src/core/rng';

const word = (de: string) => WORDS.find((w) => w.de === de)!;
const at = (level: number): GameState => Object.assign(newGame('T', 'student'), { level });
const task = (id: string) => ESSAY_BY_ID[id];

describe('the tasks', () => {
  it('every level from 20 on has at least eight, and they grow from 25 words to 150', () => {
    for (let lv = 20; lv <= 200; lv++) expect(ESSAY_TASKS.filter((t) => lv >= t.from && lv <= t.to).length, `Lv ${lv}`).toBeGreaterThanOrEqual(8);
    const length = [20, 40, 60, 90, 110, 130, 150].map((lv) => ESSAY_TASKS.find((t) => lv >= t.from && lv <= t.to)!.words);
    expect(length).toEqual([25, 40, 60, 80, 100, 120, 150]);
  });

  it('each has points, common phrases, words of its situations, and fits the line an older cloud function reads', () => {
    expect(new Set(ESSAY_TASKS.map((t) => t.id)).size).toBe(ESSAY_TASKS.length);
    for (const t of [...ESSAY_TASKS, ...Object.values(TRIAL_WRITE)] as EssayAsk[]) {
      expect(t.points.length, t.zh).toBeGreaterThanOrEqual(3);
      expect(essayLine(t).length, t.zh).toBeLessThanOrEqual(200);
    }
    for (const t of ESSAY_TASKS) {
      expect(phrasesFor(t).length, t.id).toBeGreaterThanOrEqual(3);
      for (const x of t.topic) expect(word(x)?.scene, `${t.id}: ${x}`).toBeTruthy();
    }
  });

  it('whom it is written to, du or Sie, how long', () => {
    expect(essayFrame(task('zettel-abend'))).toBe('写给 Lena（室友），用 du，约 25 词');
    expect(essayFrame(TRIAL_WRITE.B2)).toBe('写给报社，用 Sie，约 150 词');
    expect(essayFrame(TRIAL_WRITE.B1)).toBe('约 80 词');
  });

  it('none comes back before most of the others, and never one put back just now', () => {
    const s = at(25), rng = makeRng(3), seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      const t = pickEssay(s, rng);
      expect(seen.slice(-6), `the ${i + 1}th`).not.toContain(t.id);
      seen.push(t.id);
      keepEssay(s, t, 'Hallo', '2026-12-24');
    }
    for (let i = 0; i < 30; i++) expect(pickEssay(at(25), rng, ['markt']).id).not.toBe('markt');
  });

  it('at most three words to practise go with it, none when nothing is due', () => {
    const s = at(60);
    expect(essayWords(s, task('hotel'), makeRng(1))).toEqual([]);
    for (const w of WORDS.filter((x) => x.scene === word('Hotel').scene).slice(0, 9)) s.words[w.id] = { stage: 2, due: 1, firstSeen: 1, lastSeen: 1, relapse: 1, correct: 1, wrong: 1 } as any;
    const ws = essayWords(s, task('hotel'), makeRng(1));
    expect(ws.length).toBeLessThanOrEqual(ESSAY.words);
  });

  it('the day’s first text is worth more the longer it is asked to be', () => {
    expect([task('zettel-abend'), TRIAL_WRITE.B1, TRIAL_WRITE.B2].map((t) => essayXp(t as any))).toEqual([0.04, 0.06, 0.08]);
  });
});

describe('what a rule can say about a text', () => {
  it('too short is not handed in', () => {
    expect(tooShort(task('zettel-abend'), 'Hallo Lena, ich bin im Kino.')).toMatch(/现在 6 个词，这题要写 25 个词左右/);
    expect(tooShort(task('zettel-abend'), 'eins '.repeat(15))).toBeNull();
  });

  it('greeting, last line, du and Sie', () => {
    const lena = task('zettel-abend'), frau = task('wohnung');
    expect(formNotes(lena, 'Hallo Lena,\nich komme um acht.\nLiebe Grüße\nTom')).toEqual([]);
    expect(formNotes(lena, 'Ich komme um acht.')).toEqual(['开头没有称呼。', '结尾没有问候。']);
    expect(formNotes(lena, 'Hallo Lena,\nich habe Suppe für Sie gekocht.\nBis später')).toEqual(['写给 Lena（室友）用 du，句子中间大写的「Sie」是在称呼「您」。']);
    expect(formNotes(frau, 'Sehr geehrte Frau Hoffmann,\nhast du die Wohnung noch?\nMit freundlichen Grüßen\nTom Li')).toEqual(['写给 Frau Hoffmann（房东）要用 Sie，你写了「du」。']);
    // ae for ä, and the short forms of a chat
    expect(formNotes(lena, 'Hey Lena, ich komme gleich. LG Tom')).toEqual([]);
    expect(formNotes(frau, 'Guten Tag Frau Hoffmann,\nist die Wohnung noch frei?\nViele Gruesse\nTom Li')).toEqual([]);
    // nobody is addressed in a forum
    expect(formNotes(TRIAL_WRITE.B1, 'Ich finde das gut.')).toEqual([]);
  });
});

describe('the second version', () => {
  const T = 'Hallo Lena,\nich gehe heute Abend in die Kino. In Kühlschrank ist noch Suppe. Du kannst die Suppe essen.';
  const marks = marksOf(T, [
    { bad: 'In Kühlschrank', fix: 'Im Kühlschrank', why: 'in 后面要有冠词。' },
    { bad: 'in die Kino', fix: 'ins Kino', why: 'Kino 是中性。' },
    { bad: 'hallo lena', fix: 'Hallo Lena', why: '大写' },
    { bad: '', fix: '', why: '少了结尾。' },
  ]);

  it('marks stand in the order of the text; case alone is no mistake; what has no place comes last', () => {
    expect(marks.map((m) => m.bad)).toEqual(['in die Kino', 'In Kühlschrank', '']);
    expect(marks.map((m) => m.at && T.slice(...m.at))).toEqual(['in die Kino', 'In Kühlschrank', undefined]);
  });

  it('a mistake made twice is marked twice', () => {
    const t = 'Ich habe ein Hund. Das ist ein Hund.';
    expect(marksOf(t, [{ bad: 'ein Hund', fix: 'einen Hund', why: '' }, { bad: 'ein Hund', fix: 'der Hund', why: '' }]).map((m) => m.at![0])).toEqual([9, 27]);
    expect(marksOf(t, undefined)).toEqual([]);
    expect(marksOf(t, 'nonsense' as any)).toEqual([]);
  });

  it('put right, put another way, or left as it was', () => {
    const now = (t: string) => repairsOf(T, t, marks);
    expect(now(T)).toEqual(['same', 'same', 'same']);
    expect(now(T.replace('in die Kino', 'ins Kino'))).toEqual(['ok', 'same', 'changed']);
    expect(now(T.replace('in die Kino', 'mit Tom aus').replace('In Kühlschrank', 'im kuehlschrank'))).toEqual(['changed', 'ok', 'changed']);
  });

  it('a mistake marked twice has to be put right twice; a word too many only has to go', () => {
    const t = 'Ich habe ein Hund. Du hast ein Hund.', hund = { bad: 'ein Hund', fix: 'einen Hund', why: '' };
    const two = marksOf(t, [hund, hund]);
    expect(two.map((m) => m.at![0])).toEqual([9, 27]);
    expect(repairsOf(t, 'Ich habe einen Hund. Du hast ein Hund.', two)).toEqual(['ok', 'same']);
    expect(repairsOf(t, 'Ich habe einen Hund. Du hast einen Hund.', two)).toEqual(['ok', 'ok']);
    expect(repairsOf(t, 'Ich habe einen Hund. Du nicht.', two)).toEqual(['ok', 'changed']);
    expect(repairsOf(t, 'Ich habe eine Katze. Du nicht.', two)).toEqual(['changed', 'changed']);
    const de = 'Ich spreche das Deutsch.';
    expect(repairsOf(de, 'Ich spreche Deutsch.', marksOf(de, [{ bad: 'das Deutsch', fix: 'Deutsch', why: '' }]))).toEqual(['ok']);
  });

  it('half of the marked places is enough to count as reworked', () => {
    expect(reworked([])).toBe(true);
    expect(reworked(['ok', 'same'])).toBe(true);
    expect(reworked(['ok', 'same', 'same'])).toBe(false);
  });

  it('a given word counts unless it still stands in a wrong place', () => {
    const ws = [word('Kühlschrank'), word('Suppe'), word('Markt')];
    expect(wordsUsed(T, ws, marks, ['same', 'same', 'same']).map((w) => w.de)).toEqual(['Suppe']);
    expect(wordsUsed(T, ws, marks, ['same', 'ok', 'same']).map((w) => w.de)).toEqual(['Kühlschrank', 'Suppe']);
  });
});

describe('in the save', () => {
  it('ten finished texts are kept, the newest last; worked on again it takes the old one’s place', () => {
    const s = at(25);
    for (let i = 0; i < 13; i++) keepEssay(s, ESSAY_TASKS[i % 10], `Text ${i}`, '2026-12-24');
    expect(s.essay!.kept!.map((k) => k.text)).toEqual(Array.from({ length: 10 }, (_, i) => `Text ${i + 3}`));
    keepEssay(s, ESSAY_TASKS[2], 'Text 12, besser', '2026-12-24', true);
    expect(s.essay!.kept!.slice(-2).map((k) => k.text)).toEqual(['Text 11', 'Text 12, besser']);
    expect(s.essay!.done!.filter((x) => x === ESSAY_TASKS[2].id)).toHaveLength(1);
  });

  it('the draft comes back with its words; one of another level only when something was written', () => {
    const s = at(40);
    expect(draftOf(s)).toBeNull();
    s.essay = { now: { id: 'zettel-abend', words: [word('Suppe').id, 'gone'], text: '' } };
    expect(draftOf(s)).toBeNull();
    s.essay.now!.text = 'Hallo Lena,';
    expect(draftOf(s)).toMatchObject({ task: { id: 'zettel-abend' }, words: [{ de: 'Suppe' }], text: 'Hallo Lena,' });
    s.essay.now!.id = 'no such task';
    expect(draftOf(s)).toBeNull();
  });
});

describe('突破试炼 · 写一段', () => {
  const words = (n: number) => 'wort '.repeat(n);
  it('long enough, the points covered, not too many mistakes', () => {
    expect(writingLacks('A1', words(30), { ok: true, points: [true, true, false] })).toEqual([]);
    expect(writingLacks('A1', words(30), { ok: true, points: [true, false, false] })).toEqual(['要点没写全']);
    expect(writingLacks('B2', words(80), { ok: false, errors: [1, 2, 3, 4, 5], points: [true, true, false, false] })).toEqual(['太短', '要点没写全', '错得多']);
    // the cloud function from before 1.0.115 says nothing about the points
    expect(writingLacks('A1', words(30), { ok: true })).toEqual([]);
  });
});
