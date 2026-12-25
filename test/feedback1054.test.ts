// 1.0.54 (Lucas 2026-12-09): 初见教学念完词接着念例句、写的题用框里这句、整句中文单独一行.
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { makeQuestion, meet, meetDue, meetPage, splitSentenceZh, startBattle, type Question } from '../src/core/combat';
import { DAY } from '../src/core/config';
import { WORDS } from '../src/data/words';
import { EXAMPLES } from '../src/core/cloze';

const T0 = new Date('2026-12-09T12:00:00').getTime();
const key = (x: string) => x.replace(/\s+/g, ' ').replace(/[.!?…]+$/, '').trim().toLowerCase();

function game(level: number): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = level;
  return s;
}

function met(s: GameState, id: string) {
  const t = T0 - 2 * DAY;
  s.words[id] = { stage: 2, due: T0 + 5 * DAY, firstSeen: t - DAY, lastSeen: t, relapse: 0, correct: 3, wrong: 0, read: 2, write: 1 };
}

const nouns = WORDS.filter((w) => w.art && (EXAMPLES[w.id] ?? []).length >= 2).slice(0, 120);

describe('先认识它 (2026-12-25): the page reads one sentence, the question takes the one in the box', () => {
  it('the page never gives away the line it is saying, and the first writing is on that line', () => {
    let seen = 0, same = 0;
    for (const w of nouns) {
      const s = game(12);
      const b = startBattle(s, w, makeRng(5));
      if (!meetDue(s, b) || !b.intent.full) continue;
      seen++;
      const ex = meetPage(s, b).ex!;
      expect(ex.zh).toBeTruthy();
      expect(key(ex.de), w.de).not.toBe(key(b.intent.full));
      meet(s, b);
      const q = makeQuestion(s, b, 'attack', makeRng(9));
      if (q.full && key(q.full) === key(b.intent.full)) same++;
    }
    expect(seen).toBeGreaterThan(20);
    expect(same).toBeGreaterThan(10);
  });
});

describe('1.0.54 写的题用框里这句', () => {
  it('a writing question on a met word takes the sentence the monster is saying', () => {
    let asked = 0;
    let same = 0;
    for (const w of nouns) for (const seed of [1, 2, 3]) {
      const s = game(12);
      met(s, w.id);
      const b = startBattle(s, w, makeRng(seed));
      const q = makeQuestion(s, b, 'attack', makeRng(seed + 10));
      // 句中默写 / 完形填空 only: 排句 and 槽位造句 keep their own sentence (the box would give the order away).
      if (q.type !== 'cloze' || !q.clozeMode || q.write || !q.full || q.gram || !b.intent.full) continue;
      asked++;
      if (key(q.full) === key(b.intent.full)) same++;
    }
    expect(asked).toBeGreaterThan(20);
    expect(same / asked).toBeGreaterThan(0.8);
  });

  it('a sentence already shown whole this fight is not asked again (防抄)', () => {
    for (const w of nouns.slice(0, 40)) {
      const s = game(12);
      met(s, w.id);
      const b = startBattle(s, w, makeRng(7));
      if (!b.intent.full) continue;
      b.shownLines = [key(b.intent.full)];
      const q = makeQuestion(s, b, 'attack', makeRng(11));
      if (q.type === 'cloze' && q.full && !q.gram) expect(key(q.full)).not.toBe(key(b.intent.full));
    }
  });
});

describe('1.0.54 整句中文单独一行', () => {
  it('takes the sentence Chinese off the prompt line', () => {
    const q: Question = { type: 'cloze', prompt: '完形填空：打出填进去的词 · 我喝茶。', focus: 'Ich trinke ___.', answer: 'Tee', clozeZh: '我喝茶。' };
    expect(splitSentenceZh(q)).toEqual({ prompt: '完形填空：打出填进去的词', zh: '我喝茶。' });
  });
  it('gives 物主冠词 its sentence Chinese; listening questions get none', () => {
    const mein: Question = { type: 'grammar', prompt: '物主冠词：用「我的」（mein）填空，词尾跟 ein 一样变', focus: 'Ich suche ___ Schlüssel（我的）', answer: 'meinen', gram: { sys: 'mein', prompt: '', focus: '', answer: 'meinen', tier: 1, rule: '', zh: '我在找我的钥匙。' } };
    expect(splitSentenceZh(mein).zh).toBe('我在找我的钥匙。');
    const listen: Question = { type: 'pickDe', prompt: '听整句，选出你听到的那个词', focus: '🔊 …', listen: 'Ich trinke Tee.', full: 'Ich trinke Tee.', answer: 'Tee' };
    expect(splitSentenceZh(listen).zh).toBeNull();
  });
});
