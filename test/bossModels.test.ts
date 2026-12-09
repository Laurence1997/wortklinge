// 12-09: 面试官 judged its own model answer wrong. Every boss question must accept its own model answer, whatever the
// player's name is (Chinese characters, digits, two words).
import { describe, expect, it } from 'vitest';
import { LATER_BOSS } from '../src/data/bossesLater';
import { weberQuestions } from '../src/data/weber';
import { normalize } from '../src/core/grading';
import { BOSS_QUESTIONS, type BossQuestion } from '../src/data/boss';

const NAMES = ['Lucas', '测试', '小明', 'Bot1', 'Anna Maria', 'Jürgen', 'li_wei'];
const rngOf = (seed: number) => { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
const fails = (q: BossQuestion, name: string): boolean => {
  const m = q.model.replace('{name}', name).replace(/（[^）]*）/g, '');
  const n = normalize(m);
  return !(q.grade ? q.grade(m).ok : q.accept.some((re) => re.test(n)) || !!q.tips?.find(([re]) => re.test(n)));
};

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
});
