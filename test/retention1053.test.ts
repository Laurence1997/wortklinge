import { describe, expect, it } from 'vitest';
import { newGame, now } from '../src/core/state';
import { checkPost, dailyBonus, emberProgress, inbox, letterOpened, nextLetter, notePhoneAnswer, notePhoneSet, POST, spendEmber } from '../src/core/post';
import { readLetter } from '../src/core/letters';
import { foldReviews, SET_MARK, type ReviewEvent } from '../src/core/mobileReview';
import { WORDS } from '../src/data/words';
import { CONFIG } from '../src/core/config';
import { dailyBoard, dailySpecial, specialsOpen } from '../src/core/dailies';
import { has } from '../src/core/unlocks';

const DAY = 24 * 3600_000;
const rng = () => 0.3;

describe('信使 (1.0.53)', () => {
  it('brings nothing before Lv5, then one letter a day in order (1–3 区 first)', () => {
    const s = newGame('T', 'x');
    s.level = 4;
    expect(checkPost(s)).toEqual([]);
    expect(s.post!.owed).toBe(0); // nothing piles up before letters can be seen
    s.level = 5;
    s.timeOffset += DAY;
    const got = checkPost(s);
    expect(got.map((l) => l.id)).toEqual(['brief-01-1']);
    expect(checkPost(s)).toEqual([]); // same day: no second visit
    expect(nextLetter(s)!.id).toBe('brief-01-2');
    // region 2's letters wait for Lv6, region 4's for Lv26
    s.level = 6;
    for (let i = 2; i <= 5; i++) readLetter(s, `brief-01-${i}`);
    expect(nextLetter(s)!.id).toBe('brief-02-1');
  });

  it('keeps missed days, but bag + owed never pass the cap', () => {
    const s = newGame('T', 'x');
    s.level = 31;
    checkPost(s);
    s.timeOffset += 10 * DAY;
    checkPost(s);
    expect(inbox(s).length).toBe(POST.cap);
    expect(s.post!.owed).toBe(0);
    const first = inbox(s)[0];
    readLetter(s, first);
    letterOpened(s, first);
    expect(inbox(s).length).toBe(POST.cap - 1);
  });

  it('the all-three bonus gives one extra letter a day, an ember when there is none', () => {
    const s = newGame('T', 'x');
    s.level = 31;
    checkPost(s);
    const b = dailyBonus(s);
    expect(b.letter).not.toBeNull();
    expect(dailyBonus(s).letter).toBeNull(); // once a day
    const low = newGame('L', 'x');
    low.level = 4; // no letter can be sent yet
    expect(dailyBonus(low)).toEqual({ letter: null, ember: true });
    expect(low.post!.embers).toBe(1);
    expect(spendEmber(low)).toBe(true);
    expect(spendEmber(low)).toBe(false);
  });
});

describe('火种 (1.0.53)', () => {
  it('1.0.67: one ember per finished phone set, at most 3 a day; answers only count for the card', () => {
    const s = newGame('T', 'x');
    const t = now(s);
    let got = 0;
    for (let i = 0; i < 5; i++) if (notePhoneSet(s, t)) got++;
    expect(got).toBe(POST.emberPerDay);
    expect(emberProgress(s, t).left).toBe(0);
    for (let i = 0; i < 20; i++) notePhoneAnswer(s);
    expect(s.post!.phoneN).toBe(20);
    expect(s.post!.embers).toBe(POST.emberPerDay);
    // a new day starts over
    expect(emberProgress(s, t + DAY)).toEqual({ left: POST.emberPerDay, gotToday: 0 });
    expect(notePhoneSet(s, t + DAY)).toBe(true);
  });

  it('folding phone rows: answers earn no ember, a set mark does', () => {
    const T0 = Date.now();
    const s = newGame('T', 'x', T0);
    s.createdAt = T0 - 60 * DAY; // older than the answers below (1.0.107: earlier ones are another character's)
    s.level = 30;
    const ws = WORDS.filter((x) => x.art).slice(0, 10);
    for (const w of ws) s.words[w.id] = { stage: 3, due: T0 - DAY, ivl: CONFIG.srs.cleanLadder[0], fix: 0, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    const ev: ReviewEvent[] = ws.map((w, i) => ({ id: i + 1, word: w.id, result: 'clean', at: T0 - 3600_000 }));
    ev.push({ id: 11, word: SET_MARK, result: 'preview', at: T0 - 3500_000 });
    const r = foldReviews(s, ev);
    expect(r.applied).toBe(10);
    expect(r.sets).toBe(1);
    expect(r.embers).toBe(1);
    expect(s.post!.embers).toBe(1);
    expect(s.post!.phoneN).toBe(10);
    expect(s.flags.mobileSeq).toBe(11);
  });
});

describe('今日三件事 (1.0.53)', () => {
  it('opens at level 5', () => {
    expect(has(4, 'dailies')).toBe(false);
    expect(has(5, 'dailies')).toBe(true);
  });

  it('has one 推进, one special (or a field) and one review-or-field thing', () => {
    const s = newGame('T', 'x');
    s.level = 12;
    s.flags.bossKills = 1;
    const b = dailyBoard(s, rng);
    expect(b.list.length).toBe(3);
    expect(['half', 'kill']).toContain(b.list[0].kind);
    expect(b.list[1].kind).toBe('special');
    expect(specialsOpen(s)).toEqual(expect.arrayContaining(['boss', 'pk']));
  });

  it('never repeats yesterday’s special kind when there is another', () => {
    const s = newGame('T', 'x');
    s.level = 12;
    s.flags.bossKills = 1;
    const kinds: string[] = [];
    for (let d = 0; d < 6; d++) {
      const b = dailyBoard(s, Math.random);
      kinds.push(b.list[1].sp!);
      s.timeOffset += DAY;
    }
    for (let i = 1; i < kinds.length; i++) expect(kinds[i]).not.toBe(kinds[i - 1]);
  });

  it('a special done pays once', () => {
    const s = newGame('T', 'x');
    s.level = 12;
    s.flags.bossKills = 1;
    const b = dailyBoard(s, rng);
    const sp = b.list[1].sp!;
    expect(dailySpecial(s, rng, sp).paid.length).toBe(1);
    expect(dailySpecial(s, rng, sp).paid.length).toBe(0);
  });
});
