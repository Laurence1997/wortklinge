import { describe, expect, it } from 'vitest';
import { MAIN_A1, MAIN_CHAPTERS } from '../src/data/mainline';
import { SCENE_BY_ID } from '../src/data/world';
import { WORD_BY_ID } from '../src/data/words';
import { normalize } from '../src/core/grading';
import { answerMain, canCheck, currentTask, mainTick, mustWords, noteMainGram, startCheck, startFinale, starWords, taskProgress, wordMet } from '../src/core/mainline';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';

const T0 = new Date('2026-12-03T10:00:00').getTime();

describe('1.0.29 学习主线 data', () => {
  it('every scene exists, ids are unique, every chapter has tasks', () => {
    const ids = new Set<string>();
    for (const t of MAIN_A1) {
      expect(ids.has(t.id), t.id).toBe(false);
      ids.add(t.id);
      for (const sc of t.scenes ?? []) expect(SCENE_BY_ID[sc], `${t.id} ${sc}`).toBeTruthy();
      if (t.kind === 'scene') expect(mustWords(t).length, t.id).toBeGreaterThan(0);
    }
    for (const c of MAIN_CHAPTERS) expect(MAIN_A1.some((t) => t.ch === c.ch)).toBe(true);
  });

  it('covers every field scene of regions 1–3 exactly once', () => {
    const used = MAIN_A1.flatMap((t) => t.scenes ?? []);
    expect(new Set(used).size).toBe(used.length);
    const fields = Object.values(SCENE_BY_ID).filter((s) => s.type === 'field' && s.region <= 3 && /^r[123]-[a-e]\d$/.test(s.id));
    for (const f of fields) expect(used, f.id).toContain(f.id);
  });

  it('has a talk at the end of every chapter, and every model answer passes its own check', () => {
    for (const c of MAIN_CHAPTERS) {
      const scenes = MAIN_A1.filter((t) => t.ch === c.ch && t.kind === 'scene');
      expect(scenes[scenes.length - 1].talk, `chapter ${c.ch}`).toBeTruthy();
    }
    for (const t of MAIN_A1)
      for (const l of t.talk?.lines ?? []) expect(l.ok.some((re) => re.test(normalize(l.model))), `${t.id}: ${l.model}`).toBe(true);
  });

  it('talk checks look for the chunk, not for anything at all', () => {
    for (const t of MAIN_A1) for (const l of t.talk?.lines ?? []) expect(l.ok.some((re) => re.test(normalize('Ich weiß nicht.'))), `${t.id}: ${l.de}`).toBe(false);
  });
});

describe('1.0.29 学习主线 progress', () => {
  it('a new game starts on the first task; ★ marks its 必会词', () => {
    const s = newGame('A', 'student', T0);
    mainTick(s);
    expect(currentTask(s)?.id).toBe('a1-01');
    const star = starWords(s);
    expect(star.size).toBe(mustWords(MAIN_A1[0]).length);
  });

  it('a word counts once written; a particle once recognised', () => {
    const s = newGame('A', 'student', T0);
    const base = { stage: 1 as const, due: 0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 1, wrong: 0 };
    s.words['zimmer'] = { ...base, read: 1 };
    expect(wordMet(s, 'zimmer')).toBe(false);
    s.words['zimmer'].write = 1;
    expect(wordMet(s, 'zimmer')).toBe(true);
    const doch = Object.values(WORD_BY_ID).find((w) => w.de === 'doch')!;
    s.words[doch.id] = { ...base, read: 1 };
    expect(wordMet(s, doch.id)).toBe(true);
  });

  it('first look ticks what is already met (no 收尾); later a met task waits for its 收尾', () => {
    const s = newGame('A', 'student', T0);
    const base = { stage: 3 as const, due: 0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 3, wrong: 0, write: 1 };
    for (const id of mustWords(MAIN_A1[0])) s.words[id] = { ...base };
    const first = mainTick(s);
    expect(first.backfill).toBe(1);
    expect(s.main!.done['a1-01']).toBeTruthy();
    for (const id of mustWords(MAIN_A1[1])) s.words[id] = { ...base };
    const next = mainTick(s);
    expect(next.ready.map((t) => t.id)).toEqual(['a1-02']);
    expect(s.main!.done['a1-02']).toBeFalsy();
    expect(mainTick(s).ready).toEqual([]); // told once
  });

  it('grammar tasks count right answers and finish by themselves', () => {
    const s = newGame('A', 'student', T0);
    mainTick(s);
    s.level = 6;
    const g = MAIN_A1.find((t) => t.id === 'a1-g01')!;
    for (let i = 0; i < 4; i++) noteMainGram(s, 'kein', true);
    noteMainGram(s, 'nicht', false);
    expect(taskProgress(s, g).have).toBe(4);
    noteMainGram(s, 'nicht', true);
    const r = mainTick(s);
    expect(r.done.map((d) => d.task.id)).toContain('a1-g01');
    expect(r.done[0].xp).toBeGreaterThan(0);
  });

  it('grammar not asked at this level yet is skipped by the tracker', () => {
    const s = newGame('A', 'student', T0);
    s.main = { done: { 'a1-01': 1, 'a1-02': 1 }, g: {}, init: 1 };
    s.level = 3;
    expect(currentTask(s)?.id).toBe('a1-03');
  });
});

describe('1.0.29 收尾 and 直接验收', () => {
  const met = (s: ReturnType<typeof newGame>, ids: string[]) => {
    for (const id of ids) s.words[id] = { stage: 3, due: 0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 3, wrong: 0, write: 1 };
  };

  it('a 收尾 has a listening question, passes at 2 right, and a miss brings another', () => {
    const s = newGame('A', 'student', T0);
    s.level = 9;
    const t = MAIN_A1.find((x) => x.id === 'a1-05')!;
    met(s, mustWords(MAIN_A1[0]));
    met(s, mustWords(t));
    const rng = makeRng(7);
    const run = startFinale(s, t, rng)!;
    expect(run.mode).toBe('finale');
    expect(run.items.length).toBe(3);
    expect(run.items.some((i) => i.q?.listen)).toBe(true);
    const n = run.items.length;
    answerMain(s, run, 'falsch', rng);
    expect(run.over).toBeUndefined();
    expect(run.items.length).toBeGreaterThanOrEqual(n);
    answerMain(s, run, run.items[run.at].q!.answer!, rng);
    answerMain(s, run, run.items[run.at].q!.answer!, rng);
    expect(run.over).toBe('pass');
  });

  it('a chapter-end task gets its talk; the model answers pass', () => {
    const s = newGame('A', 'student', T0);
    const t = MAIN_A1.find((x) => x.id === 'a1-07')!;
    const rng = makeRng(3);
    const run = startFinale(s, t, rng)!;
    expect(run.mode).toBe('talk');
    answerMain(s, run, 'Ich heiße Lin.', rng);
    answerMain(s, run, 'L-I-N', rng);
    expect(run.over).toBe('pass');
  });

  it('直接验收 is 6 questions; one miss still passes, two fail', () => {
    const s = newGame('A', 'student', T0);
    s.level = 9;
    const t = MAIN_A1.find((x) => x.id === 'a1-06')!;
    const rng = makeRng(11);
    const run = startCheck(s, t, rng)!;
    expect(run.items.length).toBe(6);
    answerMain(s, run, 'xx', rng);
    for (let i = 0; i < 5; i++) answerMain(s, run, run.items[run.at].q!.answer!, rng);
    expect(run.over).toBe('pass');
    const run2 = startCheck(s, t, rng)!;
    answerMain(s, run2, 'xx', rng);
    answerMain(s, run2, 'xx', rng);
    expect(run2.over).toBe('fail');
  });

  it('grammar checks only where questions can be made', () => {
    expect(canCheck(MAIN_A1.find((x) => x.id === 'a1-g01')!)).toBe(true);
    expect(canCheck(MAIN_A1.find((x) => x.id === 'a1-g05')!)).toBe(false); // stance:acc
  });
});
