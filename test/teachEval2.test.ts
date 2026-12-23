// 手机复习页教学评估第二版 (4 + 6 + 7 + 8): 复习句轮换、最后一次看中文写词、回响抽查不给句子、造句情境、
// 预习先猜、手机不写复习伙伴。
import { partnerOf } from '../src/core/gram/partner';
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { gradeQuestion, makeQuestion, reviewQuestion, startBattle, type Battle } from '../src/core/combat';
import { answerCamp, startCamp } from '../src/core/campCheck';
import { typedSlip } from '../src/core/formSlip';
import { EXAMPLES, makeCloze, parse } from '../src/core/cloze';
import { finalReview } from '../src/core/srs';
import { composeReqBooksOk, composeTask, COMPOSE_REQS } from '../src/core/composeTask';
import { previewGuess } from '../src/core/wordDrill';
import { CONFIG, DAY } from '../src/core/config';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import type { WordProgress } from '../src/core/types';

const T0 = new Date('2026-12-10T12:00:00').getTime();
const W = (de: string) => {
  const w = WORDS.find((x) => x.de === de);
  if (!w) throw new Error(`no word ${de}`);
  return w;
};
function game(level = 30): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = level;
  return s;
}
/** A 归名 word in its context reviews. */
function reviewing(s: GameState, id: string, extra: Partial<WordProgress> = {}): WordProgress {
  s.words[id] = { stage: 3, due: T0 - 1000, ivl: 2 * DAY, fix: 0, ctx: 0, firstSeen: T0 - 9 * DAY, lastSeen: T0 - 2 * DAY, relapse: 0, correct: 4, wrong: 0, read: 1, write: 2, ...extra } as WordProgress;
  return s.words[id];
}
const many = WORDS.filter((w) => (EXAMPLES[w.id] ?? []).map(parse).filter(Boolean).length >= 3 && w.art && !/ /.test(w.de));

describe('复习句轮换 (教学评估 4)', () => {
  it('each answer moves the review to the next sentence; the same count gives the same sentence on any device', () => {
    const s = game();
    const w = many[0];
    const p = reviewing(s, w.id);
    const fulls: string[] = [];
    for (let i = 0; i < 4; i++) {
      p.correct = 4 + i;
      const a = reviewQuestion(s, w.id, makeRng(1))!.full!;
      const b = reviewQuestion(s, w.id, makeRng(99))!.full!;
      expect(a).toBe(b);
      fulls.push(a);
    }
    for (let i = 1; i < fulls.length; i++) expect(fulls[i]).not.toBe(fulls[i - 1]);
  });

  it('「再练一遍」 avoids the sentence just asked when there is another', () => {
    const s = game();
    const w = many[1];
    reviewing(s, w.id);
    const first = reviewQuestion(s, w.id, makeRng(1))!.full!;
    expect(reviewQuestion(s, w.id, makeRng(1), { avoid: first })!.full).not.toBe(first);
    // A word with a single sentence keeps it.
    const one = WORDS.find((x) => (EXAMPLES[x.id] ?? []).length === 1 && makeCloze(x, 'form', makeRng(1)));
    if (one) {
      const c = makeCloze(one, 'form', makeRng(1))!;
      expect(makeCloze(one, 'form', makeRng(2), undefined, { at: 5, avoid: c.full })!.full).toBe(c.full);
    }
  });

  it('the phone leaves the 复习伙伴 line out', () => {
    const s = game(50);
    for (const w of many.slice(0, 5)) reviewing(s, w.id);
    // Any of them but the companion itself, which never stands in its own question (1.0.108).
    const id = many.slice(0, 5).find((w) => w.id !== partnerOf(s)!.id)!.id;
    expect(reviewQuestion(s, id, makeRng(1))!.prompt).toContain('陪你');
    expect(reviewQuestion(s, id, makeRng(1), { noPartner: true })!.prompt).not.toContain('陪你');
  });
});

describe('最后一次复习看中文写词 (教学评估 4)', () => {
  it('the 30-day step and an adaptive review over 90 days are typed from the Chinese; earlier ones keep a sentence', () => {
    const s = game();
    const w = W('Galerie');
    const p = reviewing(s, w.id, { fix: CONFIG.srs.cleanLadder.length - 1, ivl: 30 * DAY });
    expect(finalReview(p)).toBe(true);
    const q = reviewQuestion(s, w.id, makeRng(1))!;
    expect(q.type).toBe('typed');
    expect(q.finalReview).toBe(true);
    expect(q.withArticle).toBe(true);
    expect(q.answer).toBe('die Galerie');
    expect(q.formHint).toBe('首字母 G');
    expect(q.prompt).toContain('不给句子');
    // 学习主线「语块」 asks for the word in a sentence whatever its next review is.
    const chunk = reviewQuestion(s, w.id, makeRng(1), { sentence: true })!;
    expect(chunk.type).toBe('cloze');
    expect(chunk.finalReview).toBeUndefined();
    p.fix = 1;
    expect(reviewQuestion(s, w.id, makeRng(1))!.type).toBe('cloze');
    delete p.fix;
    p.ivl = 120 * DAY;
    expect(finalReview(p)).toBe(true);
    p.ivl = 45 * DAY;
    expect(finalReview(p)).toBe(false);
    expect(finalReview({ ...p, placed: T0, ivl: 120 * DAY })).toBe(false);
    expect(finalReview({ ...p, stage: 2, ivl: 120 * DAY })).toBe(false);
  });

  it('a letter off, the article missing, ein / eine or another case of its own gender, or the plural is 差一点; a wrong gender is a miss', () => {
    const g = W('Galerie');
    expect(typedSlip('Galerie', g, true)?.what).toBe('冠词漏了');
    expect(typedSlip('die Galerei', g, true)?.what).toBe('拼写差一点');
    expect(typedSlip('eine Galerie', g, true)?.what).toBe('要写定冠词');
    expect(typedSlip('die Galerien', g, true)?.what).toBe('要写单数');
    expect(typedSlip('der Galerie', g, true)).toBeNull();
    expect(typedSlip('das Galerie', g, true)).toBeNull();
    expect(typedSlip('ein Galerie', g, true)).toBeNull();
    const t = W('Tisch');
    expect(typedSlip('den Tisch', t, true)?.what).toBe('要写第一格');
    expect(typedSlip('dem Tisch', t, true)?.what).toBe('要写第一格');
    expect(typedSlip('die Tisch', t, true)).toBeNull();
    expect(typedSlip('Lampe', W('Tisch'), true)).toBeNull();
    const v = W('verlieren');
    expect(typedSlip('verliern', v, false)?.what).toBe('拼写差一点');
    expect(typedSlip('vergessen', v, false)).toBeNull();
  });

  it('gradeQuestion gives the slip on the last review only; the camp counts it as 差一点 (shaky)', () => {
    const s = game();
    const w = W('Galerie');
    reviewing(s, w.id, { fix: 2, ivl: 30 * DAY });
    const q = reviewQuestion(s, w.id, makeRng(1))!;
    const v = gradeQuestion(s, null as unknown as Battle, q, 'Galerie');
    expect(v.ok).toBe(false);
    expect(v.slip?.what).toBe('冠词漏了');
    expect(v.notes[0]).toBe('正确答案：die Galerie');
    expect(gradeQuestion(s, null as unknown as Battle, { ...q, finalReview: undefined }, 'Galerie').slip).toBeUndefined();
    expect(gradeQuestion(s, null as unknown as Battle, q, 'der Galerie').slip).toBeUndefined();

    const run = startCamp(s, makeRng(1))!;
    expect(run.ids).toEqual([w.id]);
    expect(run.q!.type).toBe('typed');
    answerCamp(s, run, 'Galerie', makeRng(2));
    expect(run.shaky).toBe(1);
    expect(s.words[w.id].stage).toBe(3);
    expect(s.words[w.id].fix).toBeUndefined();
  });

  it('the 回响 check on the computer is typed from the Chinese too, no sentence', () => {
    const s = game(6);
    const id = 'lampe';
    s.words[id] = { stage: 3, due: T0 + 5 * DAY, firstSeen: T0 - 40 * DAY, lastSeen: T0 - 31 * DAY, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2, retired: T0 - 31 * DAY };
    const b = startBattle(s, WORD_BY_ID[id], makeRng(3));
    expect(b.verify).toBe('recheck');
    const q = makeQuestion(s, b, 'attack', makeRng(1));
    expect(q.type).toBe('typed');
    expect(q.clozeZh).toBeUndefined();
    expect(q.prompt).toContain('回响抽查');
    expect(q.prompt).toContain('不给句子');
  });
});

describe('造句情境和小要求 (教学评估 7)', () => {
  it('a situation of the word, a requirement from 21 among the entries already lit, the task under 200 characters', () => {
    const w = W('Kühlschrank');
    expect(w.sit).toBe('住房家具');
    const low = composeTask(w, 15, 0);
    expect(low.req).toBeUndefined();
    expect(low.task).toContain('情境：');
    expect(low.task).toContain('der Kühlschrank');
    const mid = composeTask(w, 30, 0);
    expect(mid.req && mid.req.lv <= 30).toBe(true);
    for (let lv = 21; lv <= 200; lv += 7) for (let t = 0; t < 8; t++) {
      const c = composeTask(w, lv, t);
      expect(c.task.length).toBeLessThanOrEqual(200);
      expect(c.req!.lv).toBeLessThanOrEqual(lv);
    }
    // The situation turns with the word's answers (and 「换个情境」).
    expect(new Set([0, 1, 2, 3].map((t) => composeTask(w, 30, t).scene)).size).toBeGreaterThan(1);
    expect(composeReqBooksOk()).toBe(true);
    expect(COMPOSE_REQS.every((r, i) => i === 0 || r.lv >= COMPOSE_REQS[i - 1].lv)).toBe(true);
  });

  it('every situation of the word list has its own scenes', () => {
    const sits = new Set(WORDS.map((w) => w.sit).filter(Boolean));
    for (const sit of sits) {
      if (sit === '基础词') continue;
      const w = WORDS.find((x) => x.sit === sit)!;
      expect(composeTask(w, 10, 0).scene, sit).toBeTruthy();
    }
    const scenes = new Set([...sits].map((sit) => composeTask(WORDS.find((x) => x.sit === sit)!, 10, 0).scene));
    expect(scenes.size).toBeGreaterThan(15);
  });
});

describe('新词预习先猜后看 (教学评估 8)', () => {
  it('the sentence with the word marked, its meaning and two others that share no sense with it', () => {
    let n = 0;
    for (const w of WORDS.filter((x) => (EXAMPLES[x.id] ?? []).length).slice(0, 300)) {
      const g = previewGuess(w.id, makeRng(n++));
      if (!g) continue;
      expect(g.options).toHaveLength(3);
      expect(g.options).toContain(w.zh);
      expect(new Set(g.options).size).toBe(3);
      expect(g.segs.some((x) => x.mark)).toBe(true);
      expect(g.segs.map((x) => x.t).join('').replace(/\s+/g, ' ').trim()).toBe(g.de.replace(/\s+/g, ' ').trim());
    }
    expect(n).toBeGreaterThan(200);
  });

  it('a separable verb marks both parts', () => {
    const w = W('umziehen');
    let both = false;
    for (let i = 0; i < 30 && !both; i++) both = (previewGuess(w.id, makeRng(i))?.segs.filter((x) => x.mark).length ?? 0) === 2;
    expect(both).toBe(true);
  });
});
