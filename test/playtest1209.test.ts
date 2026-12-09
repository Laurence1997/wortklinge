// 试玩 12-09（1.0.52 从头试玩，Lucas 按推荐）: 回响不吞休息时带着的金币。
import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { startBattle } from '../src/core/combat';
import { applyLoss, bankGold, bankedGold } from '../src/core/outcomes';
import { WORD_BY_ID } from '../src/data/words';

function game(level: number) {
  const s = newGame('T', 'student', Date.now());
  s.level = level;
  return s;
}

describe('试玩 12-09 #1: 回响只放上次休息后赚的金币', () => {
  it('gold carried from the bonfire stays; only what was earned since goes on the echo', () => {
    const s = game(96);
    s.gold = 70000;
    bankGold(s);
    s.gold += 1200;
    applyLoss(s, startBattle(s, WORD_BY_ID['hund'], makeRng(1)), { x: 0, y: 0 });
    expect(s.gold).toBe(70000);
    expect(s.echo?.gold).toBe(1200);
  });

  it('spending below the carried amount leaves nothing for the echo', () => {
    const s = game(20);
    s.gold = 500;
    bankGold(s);
    s.gold = 300;
    applyLoss(s, startBattle(s, WORD_BY_ID['hund'], makeRng(1)), { x: 0, y: 0 });
    expect(s.gold).toBe(300);
    expect(s.echo?.gold).toBe(0);
  });

  it('a save from before the rule counts all its gold as carried', () => {
    const s = game(20);
    s.gold = 900;
    expect(bankedGold(s)).toBe(900);
  });
});
