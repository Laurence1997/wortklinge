// Lucas 2026-12-16「按推荐」(1.0.103): 包含关系, 复数怪 label rules, 考官 近义容错 and progress.
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { markBoard } from '../src/core/gram/boards';
import { GRAM_SYSTEMS } from '../src/core/gram/hook';
import { makeRng } from '../src/core/rng';
import { autoPhase, makeQuestion, meet, resolveTurn, startBattle } from '../src/core/combat';
import { answerScreen, nearWord, startScreen, screenPool } from '../src/core/screen';
import { synonymsOf } from '../src/core/dedef';
import { WORD_BY_ID, WORDS, fullForm } from '../src/data/words';

const T0 = new Date('2026-12-16T12:00:00').getTime();
function game(level: number): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = level;
  return s;
}

describe('包含关系 (1.0.103)', () => {
  it('a noun written right with its article: the stance is filled in next turn and no choice or re-spelling follows', () => {
    const w = WORDS.find((x) => x.id === 'tisch' || x.de === 'Tisch')!;
    for (let seed = 1; seed <= 8; seed++) {
      const s = game(14);
      const b = startBattle(s, w, makeRng(seed));
      const rng = makeRng(seed + 100);
      let wrote = false;
      const kinds: string[] = [];
      meet(s, b);
      for (let t = 0; t < 8 && !b.outcome; t++) {
        b.monster.hp = b.monster.maxHp = 9999; // as long as it has something new to ask
        autoPhase(s, b);
        if (wrote && b.intent.kind !== 'charge') expect(!!b.phase || b.pluralMon).toBe(true);
        const q = makeQuestion(s, b, 'attack', rng);
        if (wrote && !q.gram && !q.echo && !q.review) {
          expect(q.options).toBeFalsy();
          kinds.push(q.type);
        }
        const ans = q.options ? q.answer! : q.answer!;
        if (b.phase === undefined && !b.pluralMon) b.phase = (b.intent.caseArt ?? w.art) as never;
        resolveTurn(s, b, 'attack', q, ans, rng);
        if (b.wrote) wrote = true;
        b.turn += 1;
      }
      expect(wrote).toBe(true);
      expect(kinds).not.toContain('typed'); // no second dictation of the bare word
      expect(kinds.some((k) => k === 'plural' || k === 'cloze' || k === 'saying'), kinds.join()).toBe(true);
    }
  });
  it('a verb written right gets forms (conjugation, form cloze, grammar), never a choice', () => {
    const w = WORDS.find((x) => x.de === 'nehmen')!;
    const s = game(14);
    for (const sys of GRAM_SYSTEMS) markBoard(s, sys); // a grammar whose board was never shown would come first every time
    const b = startBattle(s, w, makeRng(3));
    b.wrote = true;
    b.stage = 1;
    b.kind = 'shadow';
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      b.step = i;
      const q = makeQuestion(s, b, 'attack', makeRng(i));
      if (q.gram || q.echo) continue;
      expect(q.options).toBeFalsy();
      seen.add(`${q.type}:${q.clozeMode ?? ''}`);
    }
    expect([...seen].some((k) => k === 'conj:' || k === 'cloze:form')).toBe(true);
  });
});

describe('考官 近义容错 (1.0.103)', () => {
  it('finden for 「寻找」 (suchen) is a near miss: same word again with a hint, the next answer counts', () => {
    const suchen = WORD_BY_ID['suchen'];
    expect(suchen.zh).toContain('寻找');
    expect(nearWord('finden', suchen)?.id).toBe('finden');
    expect(nearWord('Tisch', suchen)).toBeNull();
    const s = game(5);
    const run = startScreen(s, 'all');
    run.current = suchen;
    answerScreen(s, run, 'finden');
    expect(run.current?.id).toBe('suchen');
    expect(run.near?.wrote.id).toBe('finden');
    expect(run.near?.hints.length).toBeGreaterThan(1);
    expect(run.near?.hints.every((x) => x.line.includes('___'))).toBe(true);
    answerScreen(s, run, 'suchen');
    expect(run.last?.ok).toBe(true);
    expect(run.near).toBeUndefined();
    expect(s.words['suchen']?.retired).toBeTruthy();
  });
  it('a second near miss is wrong; a plain wrong answer is wrong at once', () => {
    const s = game(5);
    const run = startScreen(s, 'all');
    run.current = WORD_BY_ID['suchen'];
    answerScreen(s, run, 'finden');
    answerScreen(s, run, 'finden');
    expect(run.last?.ok).toBe(false);
    run.current = WORD_BY_ID['suchen'];
    answerScreen(s, run, 'gehen');
    expect(run.near).toBeUndefined();
    expect(run.last?.ok).toBe(false);
  });
  it('shared whole senses count as near (认为), unrelated words do not', () => {
    const d = WORDS.find((x) => x.de === 'denken')!;
    expect(synonymsOf(d).map((x) => x.de)).toEqual(expect.arrayContaining(['glauben', 'meinen']));
    expect(synonymsOf(d, true).every((x) => x.de !== 'Tisch')).toBe(true);
  });
  it('a round knows how many words it started with', () => {
    const s = game(5);
    const run = startScreen(s, '1');
    expect(run.total).toBe(screenPool(s, '1').length);
    expect(fullForm(WORD_BY_ID['suchen'])).toBe('suchen');
  });
});
