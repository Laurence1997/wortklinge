import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS, WORD_BY_ID } from '../src/data/words';
import { makeQuestion, meet, meetDue, meetPage, resolveTurn, startBattle, type Question } from '../src/core/combat';
import { flat } from '../src/core/askOrder';
import { EXAMPLES, parse } from '../src/core/cloze';
import { makeRng } from '../src/core/rng';

// 先认后写 (Lucas 2026-11-27; 2026-12-25「1」): a page teaches a new word, then it is written from memory at once, and it
// cannot die in its first fight before it was written once.
const WRITE = new Set(['typed', 'cloze']);

describe('先认后写', () => {
  const words = WORDS.filter((w) => (w.region ?? 99) <= 3 && !w.tutorial && w.pos !== 'phr').slice(0, 60);

  it('its page (word, meaning, one sentence) comes first, then it is written from memory (Lv2+)', () => {
    let n = 0, other = 0;
    for (const w of words) {
      const s = newGame('T', 'student');
      s.level = 4;
      const b = startBattle(s, w, makeRng(3));
      if (b.kind !== 'new' || b.elite || b.phrase) continue;
      expect(b.pluralMon, w.de).toBeFalsy(); // a never-met word is no crowd
      expect(meetDue(s, b), w.de).toBe(true);
      const page = meetPage(s, b);
      expect(page.zh).toBeTruthy();
      expect(page.ex?.zh, w.de).toBeTruthy();
      meet(s, b);
      expect(meetDue(s, b)).toBe(false);
      const q = makeQuestion(s, b, 'attack', makeRng(4));
      expect(WRITE.has(q.type), `${w.de}: ${q.type}`).toBe(true);
      expect(q.options, w.de).toBeUndefined();
      expect(q.firstWrite).toBe(true);
      // The page showed this sentence: the question takes another one, or the Chinese alone.
      if (q.full) expect(flat(q.full), w.de).not.toBe(flat(page.ex!.de));
      if ((EXAMPLES[w.id] ?? []).map(parse).filter(Boolean).length > 1 && q.full) other++;
      n++;
    }
    expect(n).toBeGreaterThan(20);
    expect(other).toBeGreaterThan(5);
  });

  it('Lv1 (typing closed) keeps choices and no gate', () => {
    const s = newGame('T', 'student');
    s.level = 1;
    const b = startBattle(s, WORD_BY_ID['tee'], makeRng(1));
    b.step = 1;
    expect(makeQuestion(s, b, 'attack', makeRng(2)).firstWrite).toBeUndefined();
  });

  it('1.0.28: whatever else hits it, a never-written new word holds at 1 HP; the writing finishes it', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    const w = WORDS.find((x) => x.region === 1 && x.pos === 'v' && !x.tutorial)!;
    const b = startBattle(s, w, makeRng(7));
    meet(s, b);
    b.monster.hp = 1;
    const q0: Question = { type: 'pickZh', prompt: '', focus: w.de, options: [w.zh, '别的'], answer: w.zh };
    resolveTurn(s, b, 'attack', q0, q0.answer!, makeRng(9));
    expect(b.outcome).toBeFalsy();
    expect(b.monster.hp).toBe(1);
    const qw = makeQuestion(s, b, 'attack', makeRng(20));
    expect(qw.firstWrite).toBe(true);
    expect(qw.whispered).toBeUndefined();
    // A miss is not a lock: first its first letter, then the word itself to copy; the later right answer kills it.
    resolveTurn(s, b, 'attack', qw, 'zzz', makeRng(21));
    s.hp = 999;
    const qw2 = makeQuestion(s, b, 'attack', makeRng(22));
    expect(qw2.firstWrite).toBe(true);
    expect(qw2.whisper).toMatch(/…$/);
    resolveTurn(s, b, 'attack', qw2, 'zzz', makeRng(23));
    s.hp = 999;
    const qw3 = makeQuestion(s, b, 'attack', makeRng(24));
    expect(qw3.whisper).toBe(qw3.answer);
    resolveTurn(s, b, 'attack', qw3, qw3.answer!, makeRng(25));
    expect(b.outcome).toBe('win');
    expect(b.lastKillTyped).toBe(false); // copied: not 会写
  });

  it('1.0.28: a burn tick at the end of the round does not finish a never-written new word', () => {
    const s = newGame('T', 'student');
    s.level = 7;
    const w = WORDS.find((x) => x.region === 1 && x.pos === 'v' && !x.tutorial)!;
    const b = startBattle(s, w, makeRng(7));
    b.directOffer = false;
    s.hp = 999;
    const q0 = makeQuestion(s, b, 'attack', makeRng(8));
    b.monster.burn = 3;
    b.monster.hp = 1;
    // a wrong answer: no hit, only the burn tick
    resolveTurn(s, b, 'attack', q0, 'zzz-wrong', makeRng(9));
    expect(b.outcome).toBeFalsy();
    expect(b.monster.hp).toBe(1);
  });

  it('a new word that died unwritten (e.g. hit by a mate) opens its next fight with the writing once', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    const w = WORDS.find((x) => x.region === 1 && x.pos === 'v' && !x.tutorial)!;
    // Recorded as met, never written: the next fight's first question is the writing.
    s.words[w.id] = { stage: 1, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 1, wrong: 0, read: 1 } as never;
    s.hp = 999;
    const b2 = startBattle(s, w, makeRng(10));
    b2.directOffer = false;
    delete b2.saying;
    expect(meetDue(s, b2)).toBe(false); // met before: no page
    const q1 = makeQuestion(s, b2, 'attack', makeRng(11));
    expect(q1.firstWrite).toBe(true);
    expect(q1.prompt).toContain('这场先写一次');
    // A miss brings its first letter, not a lock: written right, the fight goes on.
    resolveTurn(s, b2, 'attack', q1, 'zzz', makeRng(12));
    const q2 = makeQuestion(s, b2, 'attack', makeRng(13));
    expect(q2.whisper).toMatch(/…$/);
    b2.monster.hp = b2.monster.maxHp = 999;
    resolveTurn(s, b2, 'attack', q2, q2.answer!, makeRng(12));
    if (!b2.outcome) expect(makeQuestion(s, b2, 'attack', makeRng(13)).firstWrite).toBeUndefined();
    // Written once (write > 0): later fights are not forced.
    s.words[w.id].write = 1;
    const b3 = startBattle(s, w, makeRng(14));
    b3.directOffer = false;
    expect(makeQuestion(s, b3, 'attack', makeRng(15)).firstWrite).toBeUndefined();
  });

  it('a word met and written before is not gated', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    const w = WORD_BY_ID['tee'];
    s.words[w.id] = { stage: 1, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 1, wrong: 0, read: 1, write: 1 } as never;
    const b = startBattle(s, w, makeRng(1));
    expect(b.kind).not.toBe('new');
    b.monster.hp = 1;
    b.phase = w.art as never;
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    expect(q.firstWrite).toBeUndefined();
  });
});

describe('会的词不再 30 天回响抽查 (Lucas 2026-11-27)', () => {
  it('直接叫名 / 入学测试 / 筛选 retire as 永久; a normal 斩杀 still gets its check', async () => {
    const { retire, recheckDue } = await import('../src/core/srs');
    const s = newGame('T', 'student');
    const a = WORD_BY_ID['tee'];
    const b = WORDS.find((w) => w.region === 1 && w.id !== 'tee' && !w.tutorial)!;
    s.words[a.id] = { stage: 1, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 1, wrong: 0, read: 1 } as never;
    s.words[b.id] = { stage: 1, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 1, wrong: 0, read: 1 } as never;
    retire(s, a, 1000, true);
    retire(s, b, 1000);
    const later = 1000 + 31 * 864e5;
    expect(s.words[a.id].retired).toBe(1000);
    expect(recheckDue(s.words[a.id], later)).toBe(false);
    expect(recheckDue(s.words[b.id], later)).toBe(true);
  });

  it('old saves: a word retired the moment it was met becomes 永久, nothing is cleared', async () => {
    const { migrate } = await import('../src/core/state');
    const s = newGame('T', 'student');
    s.words['tee'] = { stage: 3, due: 0, firstSeen: 5000, lastSeen: 5000, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, retired: 5000 } as never;
    s.words['brot'] = { stage: 3, due: 0, firstSeen: 1000, lastSeen: 1000, relapse: 0, correct: 3, wrong: 0, read: 0, write: 2, retired: 1000 + 2 * 864e5 } as never;
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.words['tee'].sure).toBe(true);
    expect(m.words['brot'].sure).toBeFalsy();
    expect(Object.keys(m.words).length).toBe(Object.keys(s.words).length);
  });
});

describe('写对的词 2 / 7 / 30 天 (Lucas 2026-11-27 选 1)', () => {
  it('old saves: a clean 归名 waiting for its old one-time check joins the ladder; due date kept', async () => {
    const { migrate } = await import('../src/core/state');
    const { CONFIG } = await import('../src/core/config');
    const s = newGame('T', 'student');
    s.words['tee'] = { stage: 3, due: 7777, ivl: 2.5 * 864e5, ctx: CONFIG.srs.context.length - 1, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never;
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.words['tee'].fix).toBe(0);
    expect(m.words['tee'].due).toBe(7777);
  });
});

describe('1.0.28 重复操作', () => {
  it('after its own word is written right, the next blow is not a choice question', () => {
    const s = newGame('T', 'student');
    s.level = 6;
    const w = WORDS.find((x) => x.region === 1 && x.pos === 'v' && !x.tutorial)!;
    const b = startBattle(s, w, makeRng(31));
    b.directOffer = false;
    b.wrote = true;
    b.step = 3;
    for (let i = 0; i < 6; i++) {
      const q = makeQuestion(s, b, 'attack', makeRng(40 + i));
      expect(q.options).toBeFalsy();
      b.step += 1;
    }
  });

  it('a 句中默写 never repeats a sentence this fight already asked', () => {
    const s = newGame('T', 'student');
    s.level = 6;
    const w = WORDS.find((x) => x.region === 1 && x.pos === 'v' && !x.tutorial)!;
    const b = startBattle(s, w, makeRng(51));
    b.directOffer = false;
    b.monster.hp = b.monster.maxHp = 999;
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const q = makeQuestion(s, b, 'attack', makeRng(60 + i));
      if (q.dict && q.full) {
        expect(seen.has(q.full)).toBe(false);
        seen.add(q.full);
      }
      s.hp = 999;
      b.monster.hp = 999;
      resolveTurn(s, b, 'attack', q, q.answer ?? '', makeRng(70 + i));
    }
  });
});
