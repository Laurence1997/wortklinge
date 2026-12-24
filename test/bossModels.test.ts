// 12-09: 面试官 judged its own model answer wrong. Every boss question must accept its own model answer, whatever the
// player's name is (Chinese characters, digits, two words). 1.0.115: and the model answer must answer the question that
// was asked, so a question whose variants need different answers has one for each (`models`).
import { describe, expect, it } from 'vitest';
import { LATER_BOSS } from '../src/data/bossesLater';
import { weberQuestions } from '../src/data/weber';
import { normalize } from '../src/core/grading';
import { BOSS_QUESTIONS, modelFor, type BossQuestion } from '../src/data/boss';
import { boss2Questions } from '../src/data/boss2';
import { boss3Questions, makeBoard } from '../src/data/boss3';
import { answerBoss, startBoss } from '../src/core/boss';
import { newGame } from '../src/core/state';
import { linaQuestions } from '../src/data/lina';

const NAMES = ['Lucas', '测试', '小明', 'Bot1', 'Anna Maria', 'Jürgen', 'li_wei'];
const rngOf = (seed: number) => { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
const fails = (q: BossQuestion, name: string): boolean =>
  (q.models ?? [q.model]).some((model) => {
    const m = model.replace('{name}', name).replace(/（[^）]*）/g, '');
    const n = normalize(m);
    return !(q.grade ? q.grade(m).ok : q.accept.some((re) => re.test(n)) || !!q.tips?.find(([re]) => re.test(n)));
  });

describe('首领题：示范答案自己要算对', () => {
  it('9–21 区首领', () => {
    const bad = new Set<string>();
    for (const name of NAMES) for (const b of Object.values(LATER_BOSS)) for (let seed = 1; seed < 25; seed++)
      for (const q of b!.questions(rngOf(seed) as never)) if (fails(q, name)) bad.add(`${b!.name} ${q.id} [${name}]`);
    expect([...bad]).toEqual([]);
  });
  it('1 区首领', () => {
    const bad = new Set<string>();
    for (const name of NAMES) for (const q of BOSS_QUESTIONS) if (fails(q, name)) bad.add(`${q.id} [${name}]`);
    expect([...bad]).toEqual([]);
  });
  it('Frau Weber 登记表', () => {
    const bad = new Set<string>();
    for (const name of NAMES) for (let seed = 1; seed < 25; seed++)
      for (const q of weberQuestions(rngOf(seed) as never)) if (fails(q, name)) bad.add(`${q.id} [${name}]`);
    expect([...bad]).toEqual([]);
  });
  it('3 区首领和 Lina', () => {
    const bad = new Set<string>();
    for (let seed = 1; seed < 25; seed++) {
      const rng = rngOf(seed) as never;
      for (const q of [...boss3Questions(rng, makeBoard(rng)), ...linaQuestions(rng)]) if (fails(q, 'Lucas')) bad.add(q.id);
    }
    expect([...bad]).toEqual([]);
  });
});

describe('首领题：示范答案要答在问的点上', () => {
  const all = new Map<string, BossQuestion>();
  for (let seed = 1; seed < 60; seed++) {
    const rng = rngOf(seed) as never;
    for (const q of [...BOSS_QUESTIONS, ...boss2Questions(rng, false), ...boss3Questions(rng, makeBoard(rng)), ...linaQuestions(rng), ...weberQuestions(rng), ...Object.values(LATER_BOSS).flatMap((b) => b!.questions(rng))])
      q.ask.forEach((a) => all.set(a, q));
  }
  it('写了 models 的，每种问法各有一句', () => {
    const bad = [...all.values()].filter((q) => q.models && (q.models.length !== q.ask.length || q.models[0] !== q.model)).map((q) => q.id);
    expect(bad).toEqual([]);
  });
  // The variants of one question that need another case, preposition or verb in the answer.
  it.each([
    ['Worüber freust du dich?', 'Ich freue mich über '],
    ['Worauf freust du dich?', 'Ich freue mich auf '],
    ['Seit wann wohnen Sie dort?', 'Ich wohne seit '],
    ['Wann sind Sie eingezogen?', 'Ich bin vor '],
    ['Ab wann gilt der Vertrag?', 'Ab dem '],
    ['Wann beginnt der Vertrag?', 'Am '],
    ['Rauchen Sie?', 'Nein, ich rauche nicht.'],
    ['Trinken Sie Alkohol?', 'Nein, ich trinke keinen Alkohol.'],
    ['Haben Sie den Mietvertrag dabei?', 'Ja, hier ist er.'],
    ['Wie wird das Wetter morgen?', 'Morgen '],
    ['Noch Fragen? Nein? Gut.', 'Doch, '],
    ['Wie kann man die Stille aufhalten?', 'Indem man miteinander '],
  ])('%s → %s…', (asked, start) => {
    expect(modelFor(all.get(asked)!, asked).startsWith(start)).toBe(true);
  });
  it('答错以后显示的是对着这一问的那一句', () => {
    const s = newGame('Lucas', 'student', Date.now());
    const joy = LATER_BOSS[12]!.questions(rngOf(3) as never).find((q) => q.id === 'joy')!;
    for (const [i, asked] of joy.ask.entries()) {
      const f = startBoss(s, rngOf(5) as never, 4, undefined, 12);
      f.current = joy;
      f.asked = asked;
      expect(answerBoss(s, f, 'Hm.', rngOf(7) as never).model).toBe(joy.models![i]);
    }
  });
});
