// 语法掌握度到处算，加产出练习 (Lucas 2026-12-10 选 11、12、13、14、15): rewrite banks, mastery counted in star trials,
// PK and boss fights, boss entries, bands (title + book colour), gem ranking, 小作文 targets and the AI talk's 小目标.
import { describe, expect, it } from 'vitest';
import { ENTRY_DEFS } from '../src/data/rulesBookDefs';
import { RW_BANKS, type RwKind } from '../src/data/grammar/rewrites';
import { freshRwKinds, nominalTask, pickRwKind, RW_KINDS, RW_OF_ENTRY, rwItemTask, rwTask } from '../src/core/gram/rewrite';
import { gradeGram, wordDiffNote } from '../src/core/gram/task';
import { ownRewrites } from '../src/core/gram/ownRewrite';
import { practiceTasks } from '../src/core/gram/bookPractice';
import { rollB2Mon } from '../src/core/b2mons';
import { STAR_ENTRY, STAR_IDS } from '../src/core/stars';
import { BOSS_ENTRY } from '../src/data/bossEntries';
import { bossEntries, bossEntryOf, bossKey, bossTally, type BossFight } from '../src/core/boss';
import { BOSS_QUESTIONS } from '../src/data/boss';
import { boss2Questions } from '../src/data/boss2';
import { boss3Questions, makeBoard } from '../src/data/boss3';
import { LATER_BOSS } from '../src/data/bossesLater';
import { awardBands, BAND_ORDER, bandProgress, bookTier } from '../src/core/gram/bands';
import { bandEntries } from '../src/core/gram/trialReport';
import { BOOK_CFG } from '../src/core/gram/bookStat';
import { rankGemGrammars } from '../src/core/gems';
import { duelGoal, essayTargets, goalHits, GOAL_CFG } from '../src/core/gram/writeTag';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORDS } from '../src/data/words';

const entryIds = new Set(ENTRY_DEFS.map((e) => e.id));
const CJK = /[　-鿿＀-￯]/;

describe('14 改写题', () => {
  it('every hand-written item: the answer and its alternatives are right, the source sentence is not', () => {
    for (const k of Object.keys(RW_BANKS) as Array<Exclude<RwKind, 'nominal'>>) {
      const b = RW_BANKS[k];
      expect(entryIds.has(b.entry), k).toBe(true);
      expect(b.items.length, k).toBeGreaterThanOrEqual(10);
      for (const it of b.items) {
        const t = rwItemTask(k, it);
        expect(t.entry).toBe(b.entry);
        for (const a of [it.ans, ...(it.alts ?? [])]) {
          expect(gradeGram(t, a).ok, `${k}: ${a}`).toBe(true);
          expect(CJK.test(a), a).toBe(false);
        }
        expect(gradeGram(t, it.src).ok, `${k}: ${it.src}`).toBe(false);
        expect(t.prompt).not.toContain('{add}');
      }
    }
    const n = nominalTask(makeRng(3));
    expect(n.entry).toBe('nominal');
    expect(gradeGram(n, n.answer).ok).toBe(true);
  });

  it('a miss says which words are missing or extra, or explains the order', () => {
    const it = RW_BANKS.perfekt.items[0];
    const t = rwItemTask('perfekt', it);
    const v = gradeGram(t, it.src);
    expect(v.ok).toBe(false);
    expect(wordDiffNote([t.answer], it.src, t.order ?? '')).toMatch(/少了|多了/);
    // The answer sentence is said once (as 「正确答案」), not repeated as the full sentence under it.
    expect(v.notes.filter((n) => n.includes(t.answer)).length).toBe(1);
    const words = t.answer.replace(/[.!?]$/, '').split(' ');
    const swapped = [words[1], words[0], ...words.slice(2)].join(' ');
    expect(wordDiffNote([t.answer], swapped, 'HINT')).toBe('词都对，顺序不对。HINT');
  });

  it('kinds open by level; a kind opened in the last 10 levels and not met is asked first', () => {
    const all = new Set(RW_KINDS);
    const s = newGame('T', 'x');
    s.level = 12;
    expect(pickRwKind(s, makeRng(1), all)).toBe(null);
    s.level = 13;
    expect(freshRwKinds(s, all)).toEqual(['front']);
    expect(pickRwKind(s, makeRng(1), all)).toBe('front');
    expect(freshRwKinds(s, all)).toEqual([]);
    s.level = 17;
    // A word without a sentence for the new kind asks one it has; the new kind waits for the next.
    expect(pickRwKind(s, makeRng(1), new Set<RwKind>(['front']))).toBe('front');
    expect(pickRwKind(s, makeRng(1), new Set<RwKind>(['weil']))).toBe(null);
    expect(pickRwKind(s, makeRng(1), all)).toBe('modal');
    // A player placed high gets no burst of old kinds.
    const p = newGame('T', 'x');
    p.level = 100;
    expect(freshRwKinds(p, all)).toEqual([]);
    for (let i = 0; i < 30; i++) expect(RW_KINDS).toContain(pickRwKind(p, makeRng(i), all));
    for (let i = 0; i < 30; i++) expect(pickRwKind(p, makeRng(i), all)).not.toBe('nominal');
  });

  it('改写怪 below 121: the only kind, only for a word with a sentence for it; a fresh rewrite kind makes the next met monster one', () => {
    const s = newGame('T', 'x');
    const w = WORDS.find((x) => x.pos === 'n' && ownRewrites(x).has('front') && ownRewrites(x).has('modal'))!;
    const none = WORDS.find((x) => x.pos === 'n' && !ownRewrites(x).size)!;
    s.level = 17;
    s.flags.b2Met = 'rewrite';
    s.flags.rwMet = 'front';
    expect(rollB2Mon(s, none, () => 0)).toBe(null);
    expect(rollB2Mon(s, w, () => 0.99)).toBe('rewrite'); // 情态动词 just opened
    s.flags.rwMet = 'front,modal';
    expect(rollB2Mon(s, w, () => 0.99)).toBe(null);
    expect(rollB2Mon(s, w, () => 0.01)).toBe('rewrite');
    expect(rollB2Mon(s, none, () => 0)).toBe(null);
    const t = rwTask('modal', makeRng(2));
    expect(t.sys).toBe('rewrite');
    expect(t.special).toBe(true);
  });

  it('练 5 道 on the seven rewrite entries ends with a rewrite counted on the same entry', () => {
    const s = newGame('T', 'x');
    s.level = 200;
    for (const [id, k] of Object.entries(RW_OF_ENTRY)) {
      const e = ENTRY_DEFS.find((d) => d.id === id)!;
      expect(e, id).toBeTruthy();
      const ts = practiceTasks(s, e, 5, makeRng(4));
      expect(ts.length, id).toBeGreaterThanOrEqual(1);
      const last = ts[ts.length - 1];
      expect(last.sys, id).toBe('rewrite');
      expect(last.entry ?? (k === 'nominal' ? 'nominal' : ''), id).toBe(id);
      expect(last.prompt.startsWith('改写'), id).toBe(true);
    }
  });
});

describe('11 掌握度到处算', () => {
  it('every star counts on a real entry (冠词 on none)', () => {
    for (const id of STAR_IDS) {
      expect(id in STAR_ENTRY, id).toBe(true);
      const e = STAR_ENTRY[id];
      if (id === 'article') expect(e).toBe(null);
      else expect(entryIds.has(e!), `${id} → ${e}`).toBe(true);
    }
  });

  it('gem choices: 在练 first (weakest first), then 还没考, then 掌握', () => {
    const s = newGame('T', 'x');
    s.level = 60;
    s.gram = { book: { adj: [2, 6], kein: [10, 10], sep: [1, 4] } }; // sep 2/6, adj 3/8, mirror unanswered 1/2
    const ranked = rankGemGrammars(s, ['adj', 'kein', 'sep', 'mirror'] as never);
    expect(ranked).toEqual(['sep', 'adj', 'mirror', 'kein']);
  });
});

describe('12 首领战标出考哪几条', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
  const ids = (f: () => Array<{ id: string }>) => {
    const m = new Set<string>();
    for (let i = 0; i < 80; i++) for (const q of f()) m.add(q.id);
    return [...m];
  };
  const QIDS: Record<string, string[]> = {
    1: ids(() => BOSS_QUESTIONS),
    2: ids(() => boss2Questions(rng, true)),
    3: ids(() => boss3Questions(rng, makeBoard(rng))),
  };
  for (const [r, b] of Object.entries(LATER_BOSS)) if (b) QIDS[r] = ids(() => b.questions(rng));

  it('every entry in the table exists, and every key matches a question the boss really asks', () => {
    for (const [key, m] of Object.entries(BOSS_ENTRY)) {
      expect(QIDS[key], key).toBeTruthy();
      for (const [qid, entry] of Object.entries(m)) {
        expect(entryIds.has(entry), `${key}/${qid} → ${entry}`).toBe(true);
        expect(QIDS[key].some((q) => bossEntryOf(key, q) === entry && (q === qid || q.split('-')[0] === qid || q.replace(/\d+$/, '') === qid)), `${key}/${qid}`).toBe(true);
      }
      expect(bossEntries(key).length).toBeGreaterThan(0);
    }
  });

  it('the tally counts answers, not timeouts or the du stamp', () => {
    const f = { which: 7, region: 6 } as BossFight;
    expect(bossKey(f)).toBe('6');
    expect(bossKey({ which: 4 } as BossFight)).toBe(null);
    expect(bossTally(f, 'if', { ok: true, healed: false, damageTaken: 0 }, false)).toBe('k2');
    expect(bossTally(f, 'wish', { ok: false, healed: false, damageTaken: 5 }, false)).toBe('k2');
    expect(bossTally(f, 'if', { ok: false, healed: false, damageTaken: 5 }, true)).toBe(null); // timeout
    expect(bossTally(f, 'if', { ok: false, healed: true, damageTaken: 0 }, false)).toBe(null); // 盖章
    expect(bossTally(f, 'nothing-here', { ok: true, healed: false, damageTaken: 0 }, false)).toBe(null);
    expect(f.book).toEqual({ k2: [1, 2] });
  });
});

describe('13 一段全部掌握', () => {
  const master = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, [BOOK_CFG.masterN * 2, BOOK_CFG.masterN * 2] as [number, number]]));

  it('a band is earned once every battle entry of it is mastered, and kept after accuracy drops', () => {
    const s = newGame('T', 'x');
    s.level = 40;
    expect(bookTier(s)).toBe(null);
    expect(awardBands(s)).toEqual([]);
    const a1 = bandEntries('A1').map((e) => e.id);
    expect(a1.length).toBeGreaterThan(10);
    s.gram = { book: master(a1.slice(1)) };
    expect(bandProgress(s, 'A1').left).toEqual([a1[0]]);
    expect(awardBands(s)).toEqual([]);
    s.gram.book![a1[0]] = [BOOK_CFG.masterN * 2, BOOK_CFG.masterN * 2];
    expect(awardBands(s)).toEqual(['A1']);
    expect(awardBands(s)).toEqual([]);
    expect(bookTier(s)).toBe('A1');
    s.gram.book![a1[0]] = [1, 20];
    expect(bandProgress(s, 'A1').earned).toBe(true);
    expect(bookTier(s)).toBe('A1');
  });

  it('the book shows the highest band earned; every band has entries', () => {
    const s = newGame('T', 'x');
    s.gram = { bands: ['B1', 'A1'] };
    expect(bookTier(s)).toBe('B1');
    for (const st of BAND_ORDER) expect(bandProgress(s, st).total, st).toBeGreaterThan(5);
  });
});

describe('15 写作和 AI 对话的语法目标', () => {
  it('the AI talk goal: preferred entries first, used twice (once from level-81 structures), counted by rule', () => {
    const s = newGame('T', 'x');
    s.level = 9;
    expect(duelGoal(s, [], () => 0)?.id ?? null).toBe('kein'); // only kein (5) and modal (8) are lit
    s.level = 30;
    const g = duelGoal(s, ['perfekt'], () => 0)!;
    expect(g).toEqual({ id: 'perfekt', tab: ENTRY_DEFS.find((e) => e.id === 'perfekt')!.tab, need: GOAL_CFG.need });
    s.level = 100;
    expect(duelGoal(s, ['genitive'], () => 0)!.need).toBe(GOAL_CFG.needHigh);
    expect(duelGoal(s, ['kein'], () => 0)!.id).not.toBe('kein'); // too early from 40: the preference is dropped
    expect(goalHits('Ich habe Brot gekauft und bin nach Hause gegangen. Dann habe ich gegessen.', 'perfekt')).toBe(3);
    // Only a participle closing the clause (or before the auxiliary in a subordinate clause); look-alike adjectives don't count.
    expect(goalHits('Ich bin zum ersten Mal in Berlin.', 'perfekt')).toBe(0);
    expect(goalHits('Das ist kompliziert. Ich bin bereit.', 'perfekt')).toBe(0);
    expect(goalHits('Ich weiß nicht, ob er gekommen ist.', 'perfekt')).toBe(1);
    expect(goalHits('Ich möchte zwei Brötchen.', 'modal')).toBe(0);
    expect(goalHits('Ich kann heute nicht kommen.', 'modal')).toBe(1);
    expect(goalHits('Das geht.', 'nope')).toBe(0);
  });

  it('小作文 targets come from level 20', () => {
    const s = newGame('T', 'x');
    s.level = 20;
    expect(essayTargets(s, () => 0).length).toBe(2);
  });
});
