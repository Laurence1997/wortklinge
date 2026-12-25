import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORD_BY_ID, WORDS, hasArticleQuestion } from '../src/data/words';
import { SCENES } from '../src/data/world';
import { autoPhase, makeQuestion, needsPhase, phasePair, resolveTurn, setArtKnown, shieldUp, startBattle, type Battle, type Question } from '../src/core/combat';
import type { Stance } from '../src/core/cloze';
import { applyWin } from '../src/core/outcomes';
import { elitePick, eliteToday, noteEliteWin, noteFieldWin, resetRhythm, rhythmDue, rhythmState, ELITE_RHYTHM } from '../src/core/elite';
import { assignRule, ELITE_RULES, RULE_ORDER, type EliteRule } from '../src/core/eliteRules';
import { CONFIG } from '../src/core/config';
import type { Word } from '../src/core/types';

// 游戏设计「精英 2.0：和普通怪拉开差别」(Lucas 2026-12-09 按推荐, 1.0.79).
const DAY = 86400000;
const scene = SCENES.find((sc) => sc.type === 'field' && sc.region === 1 && (sc.words?.length ?? 0) >= 8 && sc.words!.filter((id) => WORD_BY_ID[id]?.art).length >= 6)!;

function learned(s: GameState, ids: string[], stage: 1 | 2 | 3, due = Date.now() + DAY) {
  for (const id of ids) s.words[id] = { stage, due, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 1, wrong: 0, read: 1 };
}

const nouns = WORDS.filter((w) => hasArticleQuestion(w) && /^[A-Za-zÄÖÜäöüß]{4,}$/.test(w.de) && w.region === 1);
const verbs = WORDS.filter((w) => w.pos === 'v' && w.region === 1);

function eliteBattle(s: GameState, w: Word, seg: number, rule: EliteRule | null, words?: string[]): Battle {
  const b = startBattle(s, w, makeRng(3), { elite: true });
  b.elite = { scene: scene.id, words: words ?? [w.id, nouns[1].id, nouns[2].id], seg, review: false, rule };
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  return b;
}

describe('精英 2.0 规则: which rule fits', () => {
  it('a rule only comes from its level, and only when the words fit it', () => {
    const three = nouns.slice(0, 3);
    for (const lv of [9, 11, 21, 40]) {
      for (let i = 0; i < 30; i++) {
        const r = assignRule(lv, three, makeRng(i));
        if (!r.rule) continue;
        expect(lv).toBeGreaterThanOrEqual(ELITE_RULES[r.rule].from);
        expect(ELITE_RULES[r.rule].fits(r.words, lv)).toBe(true);
        expect(new Set(r.words.map((w) => w.id))).toEqual(new Set(three.map((w) => w.id)));
      }
    }
    // 变形者 not before 11, 回声 not before 21.
    const at9 = new Set(Array.from({ length: 60 }, (_, i) => assignRule(9, three, makeRng(i)).rule));
    expect(at9.has('shift')).toBe(false);
    expect(at9.has('echo')).toBe(false);
  });

  it('护盾 needs three nouns', () => {
    const mixed = [nouns[0], nouns[1], verbs[0]];
    for (let i = 0; i < 40; i++) expect(assignRule(30, mixed, makeRng(i)).rule).not.toBe('shield');
    expect(ELITE_RULES.shield.fits(nouns.slice(0, 3), 30)).toBe(true);
  });

  it('a 挑战怪 in part 3 keeps its place when the words are reordered', () => {
    const three = [verbs[0], nouns[0], nouns[1]];
    for (let i = 0; i < 30; i++) {
      const r = assignRule(30, three, makeRng(i), true);
      expect(r.words[2].id).toBe(three[2].id);
    }
  });

  it('every rule has a name, a level and a tip', () => {
    for (const id of RULE_ORDER) {
      expect(ELITE_RULES[id].zh.length).toBeGreaterThan(0);
      expect(ELITE_RULES[id].tip.length).toBeGreaterThan(5);
    }
  });

  it('elitePick with an rng carries a rule that fits its words', () => {
    const s = newGame('T', 'student');
    s.level = 30;
    learned(s, scene.words!, 2);
    let ruled = 0;
    for (let i = 0; i < 20; i++) {
      const p = elitePick(s, scene, new Set(), undefined, makeRng(i))!;
      expect(p).not.toBeNull();
      if (p.rule) {
        ruled++;
        expect(ELITE_RULES[p.rule].fits(p.words.map((id) => WORD_BY_ID[id]), s.level)).toBe(true);
      }
    }
    expect(ruled).toBeGreaterThan(0);
  });
});

describe('精英 2.0 规则: how they ask', () => {
  it('碎名: part 1 shows the shuffled letters; right is 认得, never 会写', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const w = nouns[0];
    learned(s, [w.id], 2);
    const b = eliteBattle(s, w, 0, 'scramble');
    const q = makeQuestion(s, b, 'attack', makeRng(1));
    expect(q.scrambled).toBe(true);
    expect(q.focus).toContain(w.zh);
    const r = resolveTurn(s, b, 'attack', q, `${w.art} ${w.de}`, makeRng(1));
    expect(r.correct).toBe(true);
    expect(b.writeOk ?? 0).toBe(0);
    expect(b.readOk ?? 0).toBeGreaterThan(0);
  });

  it('护盾: the article is the key — a wrong stance gets nothing through and is cleared; a right one, picked or written, breaks it and hits in full', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const w = nouns[0];
    learned(s, [w.id], 2);
    const hit = (stance: 'right' | 'wrong', rule: EliteRule | null, write = false) => {
      const s2 = structuredClone(s);
      const b2 = eliteBattle(s2, w, 1, rule);
      b2.monster.hp = b2.monster.maxHp = 999;
      expect(needsPhase(b2)).toBe(true);
      const right = phasePair(b2);
      b2.phase = stance === 'right' ? right[0] : (['der', 'die', 'das', 'den', 'dem'] as Stance[]).find((x) => !right.includes(x))!;
      // The stance is asked before a question that shows no article to write.
      const q2: Question = write ? { type: 'typed', prompt: '', focus: w.zh, withArticle: true, answer: `${w.art} ${w.de}` } : { type: 'pickZh', prompt: '', focus: w.de, options: [w.zh, '别的'], answer: w.zh };
      return { r: resolveTurn(s2, b2, 'attack', q2, q2.answer ?? '', makeRng(4)), b: b2 };
    };
    const blocked = hit('wrong', 'shield');
    expect(blocked.r.correct).toBe(true);
    expect(blocked.r.playerDamage).toBe(0);
    expect(blocked.b.monster.hp).toBe(999);
    expect(blocked.b.shieldDown).toBeFalsy();
    expect(blocked.b.phase).toBeUndefined();
    const broke = hit('right', 'shield');
    expect(broke.b.shieldDown).toBe(true);
    const plain = hit('right', null);
    expect(plain.r.playerDamage).toBeGreaterThan(1);
    expect(broke.r.playerDamage).toBe(plain.r.playerDamage);
    // 1.0.120: writing the noun with its article right breaks it too.
    expect(hit('wrong', 'shield', true).b.shieldDown).toBe(true);
  });

  it('护盾: no auto-picked stance while it stands, and no stance at all on the 三词合击 sentence', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const w = nouns[0];
    learned(s, [w.id], 2);
    setArtKnown(s, w, true);
    expect(autoPhase(s, eliteBattle(s, w, 1, null))).toBe(true);
    const b = eliteBattle(s, w, 1, 'shield');
    expect(shieldUp(b)).toBe(true);
    expect(autoPhase(s, b)).toBe(false);
    b.shieldDown = true;
    expect(shieldUp(b)).toBe(false);
    const c = eliteBattle(s, w, 2, null);
    expect(needsPhase(c)).toBe(true);
    c.eliteCombo = 'due';
    expect(needsPhase(c)).toBe(false);
  });

  it('近义影: part 2 shows a near-synonym and asks for the word itself', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const all = WORDS.filter((w) => w.region === 1);
    const three = all.slice(0, 40);
    let tried = 0;
    for (let i = 0; i < 200 && tried === 0; i++) {
      const ws = [three[i % 40], three[(i + 7) % 40], three[(i + 13) % 40]];
      const r = assignRule(12, ws, makeRng(i));
      if (r.rule !== 'syn') continue;
      tried++;
      const w = r.words[1];
      learned(s, [w.id], 2);
      const b = eliteBattle(s, w, 1, 'syn', r.words.map((x) => x.id));
      const q = makeQuestion(s, b, 'attack', makeRng(1));
      expect(q.prompt).toContain('近义影');
      expect(q.type).toBe('typed');
    }
    expect(tried).toBe(1);
  });

  it('变形者 and 回声 change parts 2 and 3', () => {
    const s = newGame('T', 'student');
    s.level = 30;
    const w = nouns.find((x) => ELITE_RULES.shift.fits([x, x, x], 30) && ELITE_RULES.echo.fits([x, x, x], 30))!;
    learned(s, [w.id], 2);
    const shift = makeQuestion(s, eliteBattle(s, w, 2, 'shift'), 'attack', makeRng(2));
    expect(shift.prompt).toContain('变形者');
    const echo = makeQuestion(s, eliteBattle(s, w, 1, 'echo'), 'attack', makeRng(2));
    expect(echo.listen).toBeTruthy();
    expect(echo.focus).toBe('🔊 …');
    expect(echo.clozeZh).toBeUndefined();
  });
});

describe('精英 2.0 三词合击', () => {
  const setup = () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const ws = [nouns[0], nouns[1], nouns[2]];
    learned(s, ws.map((w) => w.id), 2);
    const b = eliteBattle(s, ws[2], 2, null, ws.map((w) => w.id));
    return { s, b, ws };
  };

  it('the last part holds at 1 HP; the next question is the combo', () => {
    const { s, b } = setup();
    b.monster.hp = 1;
    b.step = 1; // not the 造句 turn
    const q = makeQuestion(s, b, 'attack', makeRng(1));
    const r = resolveTurn(s, b, 'attack', q, q.answer ?? '', makeRng(1));
    expect(r.correct).toBe(true);
    expect(b.outcome).toBeFalsy();
    expect(b.monster.hp).toBe(1);
    expect(b.eliteCombo).toBe('due');
    const c = makeQuestion(s, b, 'attack', makeRng(1));
    expect(c.combo).toHaveLength(3);
    // Earlier parts never hold for the combo.
    const { s: s2, ws } = setup();
    const b1 = eliteBattle(s2, ws[0], 0, null, ws.map((w) => w.id));
    b1.monster.hp = 1;
    const q1 = makeQuestion(s2, b1, 'attack', makeRng(1));
    resolveTurn(s2, b1, 'attack', q1, q1.answer ?? '', makeRng(1));
    expect(b1.outcome).toBe('win');
    expect(b1.eliteCombo).toBeUndefined();
  });

  it('a sentence with two of the words ends it with the bonus; a miss ends it without', () => {
    const { s, b, ws } = setup();
    b.monster.hp = 1;
    b.eliteCombo = 'due';
    const c = makeQuestion(s, b, 'attack', makeRng(1));
    const acc = (w: Word) => (w.art === 'der' ? 'den' : w.art);
    const r = resolveTurn(s, b, 'attack', c, `Ich sehe ${acc(ws[0])} ${ws[0].de} und ${acc(ws[2])} ${ws[2].de}.`, makeRng(1));
    expect(r.correct).toBe(true);
    expect(b.outcome).toBe('win');
    expect(b.eliteCombo).toBe('ok');
    expect(b.lastKillTyped).toBe(false); // 三角度体检 3: a rule-graded combo no longer counts as writing the word

    const { s: s2, b: b2, ws: w2 } = setup();
    b2.monster.hp = 1;
    b2.eliteCombo = 'due';
    const c2 = makeQuestion(s2, b2, 'attack', makeRng(1));
    const miss = resolveTurn(s2, b2, 'attack', c2, `Ich sehe ${acc(w2[0])} ${w2[0].de}.`, makeRng(1));
    expect(miss.correct).toBe(false);
    expect(b2.outcome).toBe('win');
    expect(b2.eliteCombo).toBe('miss');
    expect(miss.monsterDamage).toBe(0);
  });

  it('the combo pays +50% on the last part', () => {
    const { s, b } = setup();
    const plain = applyWin(structuredClone(s), structuredClone(b), makeRng(5));
    const b2 = structuredClone(b);
    b2.eliteCombo = 'ok';
    const withCombo = applyWin(structuredClone(s), b2, makeRng(5));
    expect(withCombo.xp).toBe(Math.round(plain.xp * (1 + CONFIG.elite.comboBonus)));
    expect(withCombo.combo?.xp).toBeGreaterThan(0);
  });
});

describe('精英 2.0 专属奖励', () => {
  it('the last part always drops an item; earlier parts follow the usual roll', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const w = nouns[0];
    learned(s, [w.id], 2);
    for (let i = 0; i < 10; i++) {
      const s2 = structuredClone(s);
      const r = applyWin(s2, eliteBattle(s2, w, 2, null), makeRng(100 + i));
      expect(r.drop).not.toBeNull();
    }
  });

  it('iron chest: first elite always, then the first 3 a day, then 30%', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const w = nouns[0];
    learned(s, [w.id], 2);
    const chests: Array<string | null> = [];
    for (let i = 0; i < 6; i++) {
      const b = eliteBattle(s, w, 2, null);
      b.elite!.review = true;
      chests.push(applyWin(s, b, () => 0.99).chest);
    }
    expect(chests.slice(0, CONFIG.elite.dailyIron)).toEqual(['iron', 'iron', 'iron']);
    expect(chests.slice(CONFIG.elite.dailyIron).every((c) => c === null)).toBe(true);
    expect(eliteToday(s)).toBe(6);
  });
});

describe('精英 2.0 按节奏', () => {
  it('12–15 field wins make the rhythm due; an elite restarts the count', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    expect(rhythmDue(s)).toBe(false);
    for (let i = 0; i < ELITE_RHYTHM.max; i++) noteFieldWin(s, () => 0.5);
    expect(rhythmDue(s)).toBe(true);
    const need = rhythmState(s).need;
    expect(need).toBeGreaterThanOrEqual(ELITE_RHYTHM.min);
    expect(need).toBeLessThanOrEqual(ELITE_RHYTHM.max);
    resetRhythm(s, () => 0);
    expect(rhythmState(s).wins).toBe(0);
    expect(rhythmDue(s)).toBe(false);
    // Not before the elite level.
    const low = newGame('T', 'student');
    low.level = 5;
    for (let i = 0; i < 20; i++) noteFieldWin(low, () => 0.5);
    expect(rhythmDue(low)).toBe(false);
  });

  it('a rhythm pick needs three met words and nothing else; the plain pick still needs its own condition', () => {
    const s = newGame('T', 'student');
    s.level = 12;
    const ids = scene.words!;
    learned(s, ids.slice(0, 3), 1); // met, far from half
    expect(elitePick(s, scene)).toBeNull();
    const p = elitePick(s, scene, new Set(), undefined, makeRng(1), { rhythm: true })!;
    expect(p).not.toBeNull();
    expect(p.rhythm).toBe(true);
    expect(p.review).toBe(false); // never beaten here: it is this scene's first elite (iron chest)
    expect(p.words.every((id) => !!s.words[id])).toBe(true);
    noteEliteWin(s, scene.id);
    const again = elitePick(s, scene, new Set(), undefined, makeRng(1), { rhythm: true })!;
    expect(again.review).toBe(true);
    learned(s, [ids[3]], 1);
    const fewer = newGame('T', 'student');
    fewer.level = 12;
    learned(fewer, ids.slice(0, 2), 1);
    expect(elitePick(fewer, scene, new Set(), undefined, makeRng(1), { rhythm: true })).toBeNull();
  });
});
