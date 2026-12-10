import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { gradeQuestion, formHint, reviewQuestion, type Battle, type Question } from '../src/core/combat';
import { answerCamp, startCamp } from '../src/core/campCheck';
import { formSlip, sepParticle } from '../src/core/formSlip';
import { nounHint, sepTwoBlank } from '../src/core/reviewCloze';
import { gradeCloze, EXAMPLES, parse } from '../src/core/cloze';
import { gradeTyped, spellingNotes } from '../src/core/grading';
import { applyReviewEvent } from '../src/core/mobileReview';
import { CONFIG, DAY } from '../src/core/config';
import { WORDS } from '../src/data/words';

const T0 = Date.now();
const W = (de: string) => {
  const w = WORDS.find((x) => x.de === de);
  if (!w) throw new Error(`no word ${de}`);
  return w;
};
const slip = (de: string, answer: string, input: string, focus = '') => formSlip({ type: 'cloze', answer, focus }, input, W(de));

describe('语境复习三档判分 (手机复习页教学评估 1)', () => {
  it('the right noun with its case, article or number off is a slip; a gender that cannot be its own is a miss', () => {
    expect(slip('Galerie', 'der Galerie', 'die Galerie')?.what).toBe('格不对');
    expect(slip('Galerie', 'der Galerie', 'dem Galerie')).toBeNull();
    expect(slip('Tisch', 'dem Tisch', 'die Tisch')).toBeNull();
    expect(slip('Galerie', 'der Galerie', 'der Galerei')?.what).toBe('拼写差一点');
    const a = slip('Anhang', 'Anhang', 'dem Anhang', 'Die Fotos finden Sie im ___.')!;
    expect(a.what).toBe('这里不用冠词');
    expect(a.lines.join('')).toContain('im = in dem');
    expect(slip('Schlüssel', 'meinen Schlüssel', 'deinen Schlüssel')?.what).toBe('物主冠词不对');
    expect(slip('Schlüssel', 'meinen Schlüssel', 'Schlüssel')?.what).toBe('冠词漏了');
    expect(slip('Schlüssel', 'meinen Schlüssel', 'meine Schlüssel')?.what).toBe('要用单数');
    expect(slip('Stuhl', 'zwei Stühle', 'zwei Stuhl')?.what).toBe('要用复数');
    expect(slip('Bett', 'ein neues Bett', 'ein neue Bett')?.book).toBe('adj');
    expect(slip('Bett', 'ein neues Bett', 'eine neues Bett')).toBeNull();
    // Another word is a miss, even a real one a letter away.
    expect(slip('Tisch', 'dem Tisch', 'dem Fisch')).toBeNull();
  });

  it('verbs: another person, tense or a regular form of an irregular verb is a slip; the separable prefix must be there', () => {
    expect(slip('einziehen', 'ziehst … ein', 'zieht ein')?.what).toBe('人称词尾不对');
    expect(slip('einziehen', 'ziehst … ein', 'ziehst')).toBeNull();
    expect(slip('einziehen', 'ziehst … ein', 'ziehst aus')).toBeNull();
    expect(slip('einziehen', 'ziehst … ein', 'einziehst')?.what).toBe('可分动词要拆开');
    expect(slip('einziehen', 'eingezogen', 'gezogen')).toBeNull();
    const g = slip('schmelzen', 'geschmolzen', 'geschmelzt')!;
    expect(g.what).toBe('不规则变化写错了');
    expect(g.book).toBe('perfekt');
    expect(slip('gehen', 'ging', 'geht')?.what).toBe('时态不对');
    expect(slip('gehen', 'ging', 'gehen')?.what).toBe('动词没变位');
    expect(slip('gehen', 'ging', 'kam')).toBeNull();
    expect(slip('ruhig', 'ruhige', 'ruhig')?.book).toBe('adj');
    expect(slip('schön', 'schönste', 'schöne')?.what).toBe('要用最高级');
  });

  it('a slip at the 守火人 is 勉强通过: counted right with XP, reviewed sooner, no relapse', () => {
    const s = newGame('T', 'student', T0);
    s.level = 30;
    const w = W('Tisch');
    s.words[w.id] = { stage: 3, due: T0 - 1000, ivl: CONFIG.srs.cleanLadder[0], ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    const run = startCamp(s, makeRng(1))!;
    run.q = { type: 'cloze', review: w.id, prompt: '语境复习', answer: 'dem Tisch', focus: 'Das Essen steht auf ___.', full: 'Das Essen steht auf dem Tisch.', clozeZh: '饭在桌子上。', clozeMode: 'form' } as Question;
    const xp0 = s.xp;
    answerCamp(s, run, 'den Tisch', makeRng(2));
    expect(run.last!.ok).toBe(true);
    expect(run.last!.slip?.what).toBe('格不对');
    expect(run.shaky).toBe(1);
    expect(run.right).toBe(0);
    expect(s.xp).toBeGreaterThan(xp0);
    expect(s.words[w.id].relapse).toBe(0);
    expect(s.words[w.id].due).toBeGreaterThan(T0);
  });

  it('the phone records a slip as shaky: due words pass, spot checks are confirmed', () => {
    const s = newGame('T', 'student', T0);
    const [a, b] = WORDS.filter((x) => x.art && EXAMPLES[x.id]?.length).slice(0, 2);
    s.words[a.id] = { stage: 3, due: T0 - 3 * DAY, ivl: CONFIG.srs.cleanLadder[0], ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    s.words[b.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
    const ra = applyReviewEvent(s, { id: 1, word: a.id, result: 'shaky', at: T0 });
    expect(ra?.ok).toBe(true);
    expect(s.words[a.id].relapse).toBe(0);
    applyReviewEvent(s, { id: 2, word: b.id, result: 'shaky', at: T0 });
    expect(s.words[b.id].retired).toBeTruthy();
  });
});

describe('可分动词挖两个空、提示照实写 (手机复习页教学评估 2 和 3)', () => {
  it('the prefix standing apart is blanked too, and both ways of typing it count', () => {
    const w = W('einziehen');
    expect(sepParticle(w)).toBe('ein');
    const c = sepTwoBlank(w, { shown: 'Wann ___ du in deine neue Wohnung ein?', full: 'Wann ziehst du in deine neue Wohnung ein?', zh: '你什么时候搬进新家？', answer: 'ziehst' });
    expect(c.shown).toBe('Wann ___ du in deine neue Wohnung ___?');
    expect(c.answer).toBe('ziehst … ein');
    expect(gradeCloze('ziehst ein', c.answer)).toBe(true);
    expect(gradeCloze('ziehst … ein', c.answer)).toBe(true);
    expect(gradeCloze('ziehst', c.answer)).toBe(false);
    expect(formHint(w, c.answer, c.shown)).toContain('两个空');
    // The last prefix-like word of the clause is the prefix; joined forms stay one blank.
    const aus = W('aussteigen');
    expect(sepTwoBlank(aus, { shown: 'Ich ___ an der Haltestelle aus, dann gehe ich.', full: '', zh: '', answer: 'steige' }).shown).toBe('Ich ___ an der Haltestelle ___, dann gehe ich.');
    expect(sepTwoBlank(w, { shown: 'Meine Schwester ist gestern ___.', full: '', zh: '', answer: 'eingezogen' }).answer).toBe('eingezogen');
    // A verb that only looks prefixed (beißen) is never split.
    expect(sepParticle(W('beißen'))).toBeNull();
  });

  it('review questions of separable verbs ask both blanks when the sentence has the prefix apart', () => {
    const s = newGame('T', 'student', T0);
    s.level = 30;
    const w = W('einziehen');
    s.words[w.id] = { stage: 3, due: T0 - 1000, ivl: DAY, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    const seen = new Set<string>();
    // 复习句轮换 (手机复习页教学评估第二版): each answer moves the review to the next sentence, so successive reviews cover them all.
    for (let i = 0; i < 12; i++) {
      (s.words[w.id] as { correct: number }).correct = i;
      seen.add(reviewQuestion(s, w.id, makeRng(i))!.answer!);
    }
    expect([...seen].some((a) => a.includes('… ein'))).toBe(true);
    for (const line of EXAMPLES[w.id]) {
      const p = parse(line)!;
      if (/ ein[?.!]?$/.test(p.after.trim()) && !p.blank.startsWith('ein')) expect(seen.has(`${p.blank} … ein`)).toBe(true);
    }
  });

  it('noun hints say what the blank holds: no article after im, plural, the first letter as written', () => {
    const h1 = nounHint(W('Anhang'), 'Anhang', 'Die Fotos finden Sie im ___.');
    expect(h1).toContain('不带冠词');
    expect(h1).toContain('im = in dem');
    const h2 = nounHint(W('Apfel'), 'drei Äpfel', 'Ich nehme ___.');
    expect(h2).toContain('带数词');
    expect(h2).toContain('复数');
    expect(h2).toContain('名词首字母 Ä');
    expect(nounHint(W('Schlüssel'), 'meinen Schlüssel')).toContain('物主冠词');
    expect(nounHint(W('Bett'), 'ein neues Bett')).toContain('带冠词和形容词');
    expect(nounHint(W('Strom'), 'keinen Strom')).toContain('带 kein');
  });
});

describe('大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5)', () => {
  it('names what to fix', () => {
    expect(spellingNotes('maedchen', 'Mädchen')).toEqual(['名词要大写：Mädchen', 'ä 不要写成 ae：Mädchen']);
    expect(spellingNotes('mein Zimmer', 'Mein Zimmer', { sentenceStart: true })).toEqual(['句首要大写：Mein']);
    expect(spellingNotes('Den Tisch', 'den Tisch')).toEqual(['要小写：den']);
    expect(spellingNotes('Den Tisch', 'den Tisch', { firstFree: true })).toEqual([]);
    expect(spellingNotes('Strasse', 'Straße')).toEqual(['ß 不要写成 ss：Straße']);
    expect(spellingNotes('ziehst ein', 'ziehst … ein')).toEqual([]);
  });

  it('a right review fill-in carries the reminder; a typed word too', () => {
    const s = newGame('T', 'student', T0);
    const w = W('Galerie');
    const q = { type: 'cloze', review: w.id, prompt: '语境复习', answer: 'der Galerie', focus: 'Wir treffen uns vor ___.', full: 'Wir treffen uns vor der Galerie.', clozeZh: '我们在画廊前见。', clozeMode: 'form' } as Question;
    const v = gradeQuestion(s, null as unknown as Battle, q, 'der galerie');
    expect(v.ok).toBe(true);
    expect(v.notes).toContain('名词要大写：Galerie');
    const wrong = gradeQuestion(s, null as unknown as Battle, q, 'die Galerie');
    expect(wrong.ok).toBe(false);
    expect(wrong.slip?.what).toBe('格不对');
    expect(gradeTyped('das maedchen', W('Mädchen'), true).notes).toEqual(['名词要大写：Mädchen', 'ä 不要写成 ae：das Mädchen']);
  });
});
