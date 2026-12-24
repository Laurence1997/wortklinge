// 突破试炼的「写」要写句子 (1.0.115, 母语老师检查 2026-12-24 第 5 项): four words and four sentences, how they are asked and
// how they are read.
import { describe, expect, it } from 'vitest';
import { answerExam, BREAK, startExam, type Exam } from '../src/core/breakthrough';
import { cuesOf } from '../src/core/cues';
import { makeRng } from '../src/core/rng';
import { STAGE_DEF, type Stage } from '../src/core/stages';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';

const trial = (stage: Stage, seed: number): Exam => {
  const s = newGame('T', 'student');
  s.level = STAGE_DEF[stage].cap;
  for (const w of WORDS) if ((w.region ?? 1) <= STAGE_DEF[stage].regions[1]) s.words[w.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 1, wrong: 0 } as any;
  return startExam(s, makeRng(seed), stage);
};
const written = (e: Exam) => e.qs.filter((q) => q.part === 'write');
/** The trial moved on to its first sentence that fits. */
const upTo = (e: Exam, fits: (q: Exam['qs'][number]) => boolean = () => true) => {
  e.at = e.qs.findIndex((q) => q.whole && fits(q));
  return e.qs[e.at];
};
const STAGES: Stage[] = ['A1', 'A2', 'B1', 'B2'];

describe('what is asked', () => {
  for (const stage of STAGES)
    it(`${stage}: four words, then four sentences of the stage's length, made of words from the list`, () => {
      for (let seed = 1; seed <= 6; seed++) {
        const qs = written(trial(stage, seed));
        expect(qs.map((q) => q.whole?.kind)).toEqual([...Array(BREAK.perPart - BREAK.sentences).fill(undefined), ...(stage === 'A1' ? ['short', 'short', 'short', 'short'] : ['zh', 'conj', 'zh', 'conj'])]);
        for (const q of qs.filter((x) => x.whole)) {
          const n = q.answer.split(' ').length;
          expect(n, q.answer).toBeLessThanOrEqual({ A1: 6, A2: 12, B1: 16, B2: 16 }[stage]);
          // Everything is given, the asked word too, and nothing that the word list doesn't have.
          const { cues } = cuesOf(q.answer);
          expect(cues.filter((c) => !c.small && !c.w).map((c) => c.de), q.answer).toEqual([]);
          const skip = q.whole!.conj?.split(' … ') ?? [];
          expect(cues.map((c) => c.de).filter((x) => !q.whole!.all.includes(x) && !skip.includes(x)), q.answer).toEqual([]);
          expect(!!q.whole!.conj, q.answer).toBe(q.whole!.kind === 'conj');
        }
      }
    });

  it('A1 asks for no past tense, no passive and no side clause that comes later', () => {
    for (let seed = 1; seed <= 12; seed++)
      for (const q of written(trial('A1', seed)).filter((x) => x.whole)) {
        expect(cuesOf(q.answer).tenses.filter((t) => t !== 'perf'), q.answer).toEqual([]);
        expect(q.answer, q.answer).not.toMatch(/, (obwohl|damit|während|nachdem|als) | (des|eines|würde|könnte) /);
      }
  });

  it('B1 grammar: the past tense is written into a sentence', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const qs = trial('B1', seed).qs.filter((q) => q.part === 'grammar' && q.sys === 'praet');
      expect(qs.length).toBeGreaterThanOrEqual(1);
      for (const q of qs) expect(q.prompt, q.prompt).toMatch(/___.*[.!?]/);
    }
  });
});

describe('how a sentence is read', () => {
  it('its own words are right; so is one small slip, which is shown with the mended sentence', () => {
    const e = trial('A2', 3);
    const q = upTo(e, (x) => /\b(einen|den) [a-zäöüß]*\s?[A-ZÄÖÜ]/.test(x.answer));
    answerExam(e, q.answer);
    expect(e.last).toMatchObject({ ok: true, notes: [] });
    expect(e.right.write).toBe(1);
    const again = trial('A2', 3);
    const same = upTo(again, (x) => x.answer === q.answer);
    answerExam(again, same.answer.replace(/\b(ein|d)en (?=[a-zäöüß]*\s?[A-ZÄÖÜ])/, (_, x) => (x === 'd' ? 'der ' : 'ein ')));
    expect(again.last!.ok).toBe(true);
    expect(again.last!.notes).toHaveLength(1);
    expect(again.last!.fix).toBe(q.answer);
  });

  it('without the connector it does not count, whatever else is right', () => {
    const e = trial('B1', 2);
    const q = upTo(e, (x) => x.whole!.kind === 'conj' && !/zu/.test(x.whole!.conj!));
    answerExam(e, q.answer.replace(/, \S+ /, '. '));
    expect(e.last).toMatchObject({ ok: false, notes: [`这句要用 ${q.whole!.conj}`] });
    expect([e.right.write, e.at]).toEqual([0, e.qs.indexOf(q) + 1]);
  });

  it('what the rules can’t judge counts neither way: another sentence of the kind takes its place', () => {
    for (const stage of STAGES) {
      const e = trial(stage, 5);
      const q = upTo(e), at = e.at, n = e.qs.length;
      answerExam(e, `Vielleicht sagt man hier ganz anders ${q.answer}`);
      expect(e.last, stage).toMatchObject({ ok: false, open: true, q: { answer: q.answer } });
      expect([e.at, e.qs.length, e.right.write], stage).toEqual([at, n, 0]);
      expect(e.qs[at].whole!.kind, stage).toBe(q.whole!.kind);
      expect(e.qs[at].answer, stage).not.toBe(q.answer);
    }
  });

  it('and when none is left, the player gets the benefit of the doubt', () => {
    const e = trial('A1', 5);
    const q = upTo(e);
    e.again = () => null;
    answerExam(e, `Vielleicht sagt man hier ganz anders ${q.answer}`);
    expect(e.last).toMatchObject({ ok: true, open: false });
    expect(e.right.write).toBe(1);
  });
});
