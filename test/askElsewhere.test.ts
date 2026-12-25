// 战斗以外也不重复 (1.0.120, with 一场里的出题顺序): in a boss fight, a 突破试炼, a 直接验收, a duel, a rift and a bonfire round,
// nothing answered right is asked again while there is something else to ask.
import { describe, expect, it } from 'vitest';
import { pkQuestion, pkWords } from '../src/core/adventurers';
import { flat } from '../src/core/askOrder';
import { answerBoss, startBoss } from '../src/core/boss';
import { startExam, type ExamQ } from '../src/core/breakthrough';
import { answerCamp, startCamp } from '../src/core/campCheck';
import { modelFor } from '../src/data/boss';
import { LATER_BOSS } from '../src/data/bossesLater';
import { canCheck, MAIN_TASKS, startCheck, startFinale } from '../src/core/mainline';
import { riftWord, startRift } from '../src/core/rift';
import type { Stage } from '../src/core/stages';
import { makeRng, type Rng } from '../src/core/rng';
import { newGame, type GameState } from '../src/core/state';
import type { WordProgress } from '../src/core/types';
import { WORDS } from '../src/data/words';

/** A player of this level who has met this share of the words up to it. */
function player(level: number, rng: Rng, share = 0.6): GameState {
  const s = newGame('S', 'student');
  s.level = level;
  s.hp = 1e7;
  for (const w of WORDS)
    if ((w.lvl ?? 1) <= level && rng() < share)
      s.words[w.id] = { stage: 3, due: 9e15, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as WordProgress;
  return s;
}

const twice = <T>(xs: T[]): T[] => xs.filter((x, i) => xs.indexOf(x) !== i);

describe('首领', () => {
  const all: Array<[string, Parameters<typeof startBoss>[2], number?]> = [['1', 1], ['2', 2], ['3', 3], ['Lina', 4], ['Weber', 5]];
  for (const r of Object.keys(LATER_BOSS)) all.push([`第 ${r} 区`, 7, Number(r)]);
  it('全答对：一字不差的题一次也不重复，问完就倒', () => {
    const rng = makeRng(5);
    const out: string[] = [];
    for (const [name, which, region] of all)
      for (let i = 0; i < 12; i++) {
        const s = player(100, rng, 0);
        const f = startBoss(s, rng, which, undefined, region);
        const asked: string[] = [];
        for (let n = 0; n < 60 && !f.outcome; n++) {
          s.hp = 1e7;
          asked.push(`${f.asked}|${f.current.visual ?? ''}`);
          answerBoss(s, f, modelFor(f.current, f.asked).replace('{name}', s.name), rng);
        }
        if (f.outcome !== 'win') out.push(`${name}：没打赢`);
        out.push(...twice(asked).map((x) => `${name}：${x}`));
      }
    expect(out).toEqual([]);
  });
});

describe('突破试炼', () => {
  const line = (q: ExamQ) => flat(q.full ?? q.say ?? (q.whole ? q.answer : q.prompt.replace(/___/, q.answer ?? '').replace(/（.*?）/g, '')));
  for (const [stage, level] of [['A1', 30], ['A2', 80], ['B1', 120], ['B2', 200]] as Array<[Stage, number]>)
    it(`${stage}：同一个词、同一句话只出一次`, () => {
      const rng = makeRng(level);
      const out: string[] = [];
      for (let i = 0; i < 15; i++) {
        const e = startExam(player(level, rng), rng, stage);
        out.push(...twice(e.qs.map((q) => q.word.id)), ...twice(e.qs.map(line).filter((x) => x.split(' ').length > 2)));
      }
      expect(out).toEqual([]);
    });
});

describe('学习主线', () => {
  it('直接验收和收尾：同一句话只出一次', () => {
    const rng = makeRng(9);
    const out: string[] = [];
    for (const t of MAIN_TASKS) {
      const s = player(30, rng, 1);
      for (const run of [canCheck(t) ? startCheck(s, t, rng) : null, t.kind === 'scene' && !t.talk ? startFinale(s, t, rng) : null])
        out.push(...twice((run?.items ?? []).map((x) => flat(x.q?.full ?? x.q?.gram?.full ?? x.q?.answer))).map((x) => `${t.id}：${x}`));
    }
    expect(out).toEqual([]);
  });
});

describe('抢答、裂隙、篝火', () => {
  it('一局抢答里同一个词只出一次', () => {
    const rng = makeRng(3);
    for (const [level, region] of [[12, 1], [45, 5], [100, 10]]) {
      const s = player(level, rng);
      expect(pkWords(s, region).length).toBeGreaterThan(20);
      const had = new Set<string>();
      for (let i = 0; i < 20; i++) {
        const q = pkQuestion(s, region, rng, had)!;
        expect(had.has(q.word.id)).toBe(false);
        had.add(q.word.id);
      }
    }
  });
  it('一局裂隙里同一个词只打一次，都打过才重来', () => {
    const rng = makeRng(4);
    const s = player(60, rng, 0.03);
    const words = Object.keys(s.words).length;
    s.rift = startRift(s);
    const seen: string[] = [];
    for (let i = 0; i < 25; i++) {
      const w = riftWord(s, rng)!;
      seen.push(w.id);
      (s.rift.had ??= []).push(w.id);
    }
    expect(words).toBeGreaterThan(30);
    expect(twice(seen)).toEqual([]);
  });
  it('一组抽查和复习里不出两次同一个词、同一句话', () => {
    const rng = makeRng(6);
    for (const level of [25, 60, 120]) {
      const s = player(level, rng, 0.3);
      Object.values(s.words).forEach((p, i) => { if (i % 4 === 0) Object.assign(p, { due: Date.now() - 1000, ivl: 86400000, ctx: 0, write: 2 }); });
      const run = startCamp(s, rng)!;
      const lines: string[] = [], ids: string[] = [];
      for (let i = 0; i < 40 && run.q; i++) {
        lines.push(flat(run.q.full ?? run.q.gram?.full ?? run.q.answer));
        if (run.q.review) ids.push(run.q.review);
        answerCamp(s, run, run.q.answer ?? '', rng);
      }
      expect(ids.length).toBeGreaterThan(5);
      expect(twice(ids)).toEqual([]);
      expect(twice(lines)).toEqual([]);
    }
  });
});
