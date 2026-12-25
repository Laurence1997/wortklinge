import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { makeQuestion, resolveTurn, startBattle } from '../src/core/combat';
import { makeRng } from '../src/core/rng';
import { blindLine, LISTEN, passageTask, rollListen } from '../src/core/listening';
import { loadPassages, PASSAGES } from '../src/data/passages';
import { slotsAt } from '../src/core/loot';

// 听段题 (34) / 盲听 (91) and 耳机.
describe('听力', () => {
  const w = WORDS.find((x) => x.pos === 'n' && x.art && blindLine(x, makeRng(1)))!;
  it('耳机 drops from 34', () => {
    expect(slotsAt(33)).not.toContain('phones');
    expect(slotsAt(34)).toContain('phones');
  });
  it('blind listening only from 91 (word without a passage)', () => {
    const always = () => 0;
    expect(rollListen(90, w, always)).toBeNull();
    expect(rollListen(91, w, always)).toBe('blind');
  });
  it('a passage question: once its word is written, 3 choices, no ladder step; the monster stands until it was heard', () => {
    const p = { id: 't', wordId: w.id, lines: ['Achtung.', `Der Zug fährt heute um neun.`], zh: '注意。', q: 'Wann fährt der Zug?', qZh: '火车几点开？', answer: 'Um neun.', wrong: ['Um acht.', 'Um zehn.'] as [string, string] };
    PASSAGES.push(p);
    const t = passageTask(p, makeRng(1));
    expect(t.options).toHaveLength(3);
    const s = newGame('T', 'student');
    s.level = 34;
    s.words[w.id] = { stage: 2, due: Date.now() + 9e9, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 2, wrong: 0, read: 1 } as never;
    const b = startBattle(s, w, makeRng(1));
    b.listenMon = 'passage';
    delete b.letterMon; // 1.0.35: a 信件怪 rolled on this shadow would ask only its letter
    delete b.notice;
    b.monster.hp = 1;
    // Its talk has the word in it: the word comes first.
    const own = makeQuestion(s, b, 'attack', makeRng(2));
    expect(own.gram).toBeUndefined();
    resolveTurn(s, b, 'attack', own, own.answer!, makeRng(3));
    expect(b.outcome).toBeUndefined();
    expect(b.monster.hp).toBe(1);
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    expect(q.gram?.sys).toBe('listen');
    expect(q.listen).toContain('Zug');
    expect(b.replays).toBe(LISTEN.replays);
    const step = b.step;
    resolveTurn(s, b, 'attack', q, 'Um neun.', makeRng(3));
    expect(b.step).toBe(step);
    expect(b.listenDone).toBe(true);
    expect(b.outcome).toBe('win');
    PASSAGES.pop();
  });
});

describe('听段 data (hoeren-6000.tsv)', () => {
  it('every passage points at a real word and has three distinct answers', async () => {
    await loadPassages();
    const ids = new Set(WORDS.map((x) => x.id));
    expect(PASSAGES.length).toBeGreaterThan(4000);
    const bad = PASSAGES.filter((p) => !ids.has(p.wordId) || new Set([p.answer, ...p.wrong]).size < 3 || !p.lines.length);
    expect(bad.map((p) => p.id)).toEqual([]);
  });
});
