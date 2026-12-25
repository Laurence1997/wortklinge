// 界面减法版 (1.0.108): 写出的冠词就算选相, and which kills bring a name back.
import { describe, expect, it } from 'vitest';
import { GRAM_CFG } from '../src/core/gram/hook';
import { maxHp, newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { phaseRight, resolveTurn, stanceFirst, startBattle, writesStance, type Battle, type Question } from '../src/core/combat';
import { applyWin, bringsNameBack } from '../src/core/outcomes';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import { garbled } from '../src/game/sprites';
GRAM_CFG.perFight = 0;

const DAY = 864e5;
const tisch = WORD_BY_ID['tisch'];
const typed: Question = { type: 'typed', prompt: '', focus: '桌子', withArticle: true, answer: 'der Tisch' };

/** Lv5: the stance is still the plain article (from Lv7 the line's case can change it every turn). */
function fight(level = 5, w = tisch) {
  const s = newGame('T', 'student');
  s.level = level;
  s.hp = maxHp(s);
  const b = startBattle(s, w, makeRng(3));
  b.pluralMon = false;
  b.perfekt = undefined;
  b.phase = undefined;
  b.phaseAuto = false;
  b.intent = { ...b.intent, kind: 'attack', hits: 1, caseArt: undefined };
  b.monster.hp = b.monster.maxHp = 9999;
  return { s, b };
}

describe('写出的冠词就算选相', () => {
  it('a question that has you write the article does not ask for it first', () => {
    const { b } = fight();
    expect(writesStance(typed, b)).toBe(true);
    expect(stanceFirst(typed, b)).toBe(false);
  });

  it('a picked answer, or one without an article, still asks first', () => {
    const { b } = fight();
    const pick: Question = { type: 'pickDe', prompt: '', focus: '桌子', options: ['Tisch', 'Tee'], answer: 'Tisch' };
    expect(stanceFirst(pick, b)).toBe(true);
    expect(stanceFirst({ type: 'cloze', prompt: '', focus: 'Mein ___ ist neu.', answer: 'Tisch' }, b)).toBe(true);
    b.phase = 'der';
    expect(stanceFirst(pick, b)).toBe(false); // picked once, it stays for this monster
  });

  it('written right: the stance is right for this hit and the next', () => {
    const { s, b } = fight();
    const r = resolveTurn(s, b, 'attack', typed, 'der Tisch', makeRng(4));
    expect(r.correct).toBe(true);
    expect(r.phase).toBe('right');
    expect(b.phase).toBe('der');
    expect(phaseRight(b)).toBe(true);
  });

  it('written wrong: a wrong answer, and no stance on top of it', () => {
    const { s, b } = fight(12);
    const r = resolveTurn(s, b, 'attack', typed, 'die Tisch', makeRng(4));
    expect(r.correct).toBe(false);
    expect(r.phase).toBeFalsy();
    expect(b.phase).toBeUndefined();
  });

  it('a stance picked wrong before is put right by writing the article', () => {
    const { s, b } = fight();
    b.phase = 'das' as never;
    expect(resolveTurn(s, b, 'attack', typed, 'der Tisch', makeRng(4)).phase).toBe('right');
    expect(b.phase).toBe('der');
  });

  it('a verb never asks', () => {
    const verb = WORDS.find((w) => w.pos === 'v' && w.lvl <= 6)!;
    expect(stanceFirst({ type: 'typed', prompt: '', focus: '', answer: verb.de }, { ...fight(5, verb).b, perfekt: undefined } as Battle)).toBe(false);
  });

  it('a shielded elite asks like any other: the article written right breaks the shield too (1.0.120)', () => {
    const { s, b } = fight();
    b.elite = { rule: 'shield', words: ['tisch', 'tee', 'tasche'], seg: 0 } as never;
    expect(stanceFirst(typed, b)).toBe(false);
    expect(stanceFirst({ type: 'pickDe', prompt: '', focus: '桌子', options: ['Tisch', 'Tee'], answer: 'Tisch' }, b)).toBe(true);
    resolveTurn(s, b, 'attack', typed, 'der Tisch', makeRng(4));
    expect(b.shieldDown).toBe(true);
  });
});

describe('归名独占画面: which kills bring a name back', () => {
  /** A word at this stage, its monster dead by a typed answer. */
  const killed = (stage: number) => {
    const { s } = fight();
    const now = Date.now();
    if (stage) s.words[tisch.id] = { stage, due: now - 1000, firstSeen: now - 9 * DAY, lastSeen: now - 3 * DAY, relapse: 0, correct: 4, wrong: 0, read: 2, write: 1 } as never;
    else delete s.words[tisch.id];
    const b = startBattle(s, tisch, makeRng(5));
    b.pluralMon = false;
    b.phase = 'der';
    b.monster.hp = 1;
    resolveTurn(s, b, 'attack', typed, 'der Tisch', makeRng(6));
    return { s, b };
  };

  it('says the same as the settled kill, and changes nothing by asking', () => {
    for (const stage of [0, 1, 2]) {
      const { s, b } = killed(stage);
      expect(b.outcome).toBe('win');
      const before = JSON.stringify(s);
      const said = bringsNameBack(s, b);
      expect(JSON.stringify(s)).toBe(before);
      const r = applyWin(s, b, makeRng(7));
      expect(said, `stage ${stage}`).toBe(r.kill.guiming || !!b.cutReady);
    }
  });

  it('归名 is the last of the three, so a new word and a second meeting have no big moment', () => {
    const say = (stage: number) => { const { s, b } = killed(stage); return bringsNameBack(s, b); };
    expect([0, 1, 2].map(say)).toEqual([false, false, true]);
  });

  it('a monster that got away or a 残句 brings nothing back', () => {
    const { s, b } = killed(2);
    expect(bringsNameBack(s, { ...b, outcome: 'fled' } as Battle)).toBe(false);
    expect(bringsNameBack(s, { ...b, phrase: { id: 'x' } } as never)).toBe(false);
  });
});

describe('names you do not know yet', () => {
  it('are three light signs, the same for the same word, never blocks', () => {
    for (const w of WORDS.slice(0, 300)) {
      expect(garbled(w.id)).toMatch(/^[#¤%&§]{3}$/);
      expect(garbled(w.id)).toBe(garbled(w.id));
      expect(garbled(w.id)).not.toMatch(/(.)\1/);
    }
    expect(new Set(WORDS.map((w) => garbled(w.id))).size).toBeGreaterThan(30);
  });
});
