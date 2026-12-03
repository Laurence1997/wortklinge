import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { availableMoves, makeQuestion, needsPhase, resolveTurn, startBattle, stancesFor } from '../src/core/combat';
import { NOTICE_CFG, noticeById } from '../src/core/gram/notice';
import { NOTICES } from '../src/data/grammar/notices';
import { CONFIG } from '../src/core/config';
import { applyWin } from '../src/core/outcomes';

// 1.0.34 (Lucas 2026-12-03): 告示怪 / 信件怪 are their own monsters, never inside a word monster's fight.
const always = () => 0.01; // every roll lands (notice chance 0.12, not the article branch at Lv28)

describe('1.0.34 信件怪独立', () => {
  const n0 = NOTICES.find((n) => !n.region)!;
  const w = WORDS.find((x) => x.zone === n0.zone && x.pos === 'n' && x.art)!;
  const known = (due: number) => ({ stage: 2, due, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 2, wrong: 0, read: 1, write: 1 }) as never;

  it('a due word (遗忘之物) never becomes a letter monster', () => {
    const s = newGame('T', 'student');
    s.level = 28;
    s.words[w.id] = known(1);
    const b = startBattle(s, w, always);
    expect(b.kind).toBe('due');
    expect(b.notice).toBeUndefined();
    expect(b.letterMon).toBeFalsy();
  });

  it('a shadow may: then no stance, only attack, every question is the text, all right once and it falls', () => {
    const s = newGame('T', 'student');
    s.level = 28;
    expect(s.level).toBeGreaterThanOrEqual(NOTICE_CFG.from);
    s.words[w.id] = known(Date.now() + 9e9);
    const b = startBattle(s, w, always);
    expect(b.kind).toBe('shadow');
    expect(b.letterMon).toBe(true);
    expect(needsPhase(b)).toBe(false);
    expect(availableMoves(s, b)).toEqual(['attack']);
    const n = noticeById(b.notice!.id)!;
    const before = { ...(s.words[w.id] as object) };
    b.monster.hp = b.monster.maxHp = 9999;
    for (let i = 0; i < n.qs.length; i++) {
      b.intent = { ...b.intent, kind: 'wait', hits: 0 };
      const q = makeQuestion(s, b, 'attack', always);
      expect(q.gram?.sys).toBe('notice');
      resolveTurn(s, b, 'attack', q, q.answer!, always);
    }
    expect(b.outcome).toBe('win');
    applyWin(s, b, always);
    expect(s.lettersDone?.[n.id]).toBeGreaterThan(0);
    // read once, all right: it doesn't come back (that zone has only this one)
    const again = startBattle(s, w, always);
    expect(again.notice?.id).not.toBe(n.id);
    expect(s.words[w.id]).toMatchObject({ stage: (before as { stage: number }).stage, due: (before as { due: number }).due });
  });

  it('相栏只留定冠词', () => {
    const s = newGame('T', 'student');
    s.level = 40;
    s.words[w.id] = known(1);
    const b = startBattle(s, w, () => 0.99);
    b.intent = { ...b.intent, caseArt: 'ein' };
    expect(stancesFor(s.level, b)).toEqual(['der', 'die', 'das', 'den', 'dem']);
    b.intent = { ...b.intent, caseArt: undefined };
    expect(stancesFor(s.level, b)).toEqual(['der', 'die', 'das']);
    expect(CONFIG.phase.datFrom).toBeLessThanOrEqual(40);
  });
});
