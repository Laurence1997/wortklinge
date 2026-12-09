import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { ENTRY_DEFS, entryById } from '../src/ui/rulesBook';
import { GRAM_LV, gramTaskOf } from '../src/core/gram/hook';
import { BOARDS } from '../src/core/gram/boards';
import { NOMINAL, allLineTasks, klammerWrong, subOrderWrong, v2Wrong } from '../src/core/gram/lines';
import { gradeGram, type GramSys } from '../src/core/gram/task';
import { entryOfCorrection, essayTargets, noteWriting, targetsUsed, USE_RE } from '../src/core/gram/writeTag';
import { STAGES, saveStage, stageEntries, stagePass, stageTasks, stageWeak, writingPasses } from '../src/core/gram/stageTest';

const seq = (n: number) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
const NEW: GramSys[] = ['v2', 'klammer', 'subOrder', 'adjPrep', 'sodass', 'ohneZu', 'relWas', 'irgend', 'modalPerf', 'nominal'];

describe('语法到 B2 (1.0.73)', () => {
  it('every new grammar has a level, a board, an entry, and questions whose right answer grades right', () => {
    for (const sys of NEW) {
      expect(GRAM_LV[sys], sys).toBeTypeOf('number');
      expect(BOARDS[sys], sys).toBeTruthy();
      expect(ENTRY_DEFS.filter((e) => e.boards?.includes(sys)).length, sys).toBe(1);
      const ts = WORDS.flatMap((w) => allLineTasks(w, sys));
      expect(ts.length, sys).toBeGreaterThan(5);
      for (const t of ts.slice(0, 40)) {
        expect(t.options, sys).toContain(t.answer);
        expect(new Set(t.options).size, sys).toBe(t.options!.length);
        expect(gradeGram(t, t.answer).ok, `${sys}: ${t.focus}`).toBe(true);
      }
    }
  });

  it('word-order distractors break exactly the rule', () => {
    expect(v2Wrong('Heute gehe ich ins Kino.')).toBe('Heute ich gehe ins Kino.');
    expect(v2Wrong('Am Montag habe ich frei.')).toBe('Am Montag ich habe frei.');
    expect(v2Wrong('Ich gehe heute ins Kino.')).toBeNull();
    expect(klammerWrong('Ich muss heute Brot kaufen.')).toBe('Ich muss kaufen heute Brot.');
    expect(klammerWrong('Ich möchte einen.')).toBeNull();
    expect(subOrderWrong('Ich bleibe zu Hause, weil ich müde bin.')).toBe('Ich bleibe zu Hause, weil ich bin müde.');
    expect(subOrderWrong('Ich weiß, dass er morgen kommen kann.')).toBe('Ich weiß, dass er kann morgen kommen.');
  });

  it('blanks land on the rule word (the relative was, not the was in etwas), and ohne + noun is not ohne … zu', () => {
    const rel = WORDS.flatMap((w) => allLineTasks(w, 'relWas'));
    for (const t of rel) expect(t.focus, t.full).toMatch(/, ___/);
    const ohne = WORDS.flatMap((w) => allLineTasks(w, 'ohneZu'));
    for (const t of ohne) expect(t.focus, t.full).not.toMatch(/___ [A-ZÄÖÜ]/);
  });

  it('adjective + preposition never offers another right preposition as wrong', () => {
    const ts = WORDS.flatMap((w) => allLineTasks(w, 'adjPrep'));
    for (const t of ts) if (/Interesse ___/.test(t.focus)) expect(t.options).not.toContain('für');
  });

  it('名词化 pairs hang on real nouns', () => {
    const hits = Object.keys(NOMINAL).filter((de) => WORDS.some((w) => w.pos === 'n' && w.de === de));
    expect(hits.length).toBeGreaterThanOrEqual(10);
    const w = WORDS.find((x) => x.pos === 'n' && x.de === 'Regen')!;
    const t = gramTaskOf(newGame('T', 'x'), 'nominal', w, seq(3))!;
    expect(t.answer).toBe('Wegen des starken Regens fiel das Spiel aus.');
  });

  it('new entries read easy → hard and the B2 text is there', () => {
    for (const id of ['adjPrep', 'sodass', 'ohneZu', 'relWas', 'irgend', 'modalPerf', 'nominal', 'einander', 'werdenAll', 'passK2']) {
      const e = entryById(id)!;
      expect(e, id).toBeTruthy();
      expect(e.one, id).toBeTruthy();
      expect(e.pit?.length, id).toBe(3);
    }
    expect(entryById('particles')!.items.some((it) => it.head.startsWith('wohl'))).toBe(true);
  });
});

describe('写作接语法 (1.0.73)', () => {
  it('a correction maps to its entry from the change and the reason', () => {
    expect(entryOfCorrection({ bad: 'weil ich bin müde', fix: 'weil ich müde bin', why: '' })).toBe('subClause');
    expect(entryOfCorrection({ bad: 'Heute ich gehe', fix: 'Heute gehe ich', why: '' })).toBe('v2');
    expect(entryOfCorrection({ bad: 'ein gute Idee', fix: 'eine gute Idee', why: '形容词词尾不对' })).toBe('adj');
    expect(entryOfCorrection({ bad: 'mit den Bus', fix: 'mit dem Bus', why: 'mit 是第三格介词' })).toBe('p1');
    expect(entryOfCorrection({ bad: 'stolz von dir', fix: 'stolz auf dich', why: '介词搭配' })).toBe('adjPrep');
    expect(entryOfCorrection({ bad: 'Ich habe gegangen', fix: 'Ich bin gegangen', why: 'gehen 的完成时用 sein' })).toBe('perfekt');
    expect(entryOfCorrection({ bad: 'Haus', fix: 'Hause', why: '拼写' })).toBeNull();
  });

  it('counts only wrongs, at most three entries a text, and feeds the battle weights', () => {
    const s = newGame('T', 'x');
    s.level = 90;
    const ids = noteWriting(s, [
      { bad: 'weil ich bin müde', fix: 'weil ich müde bin', why: '' },
      { bad: 'weil er ist da', fix: 'weil er da ist', why: '' },
      { bad: 'mit den Bus', fix: 'mit dem Bus', why: 'mit 接第三格' },
      { bad: 'ein gute Idee', fix: 'eine gute Idee', why: '形容词词尾' },
      { bad: 'Heute ich gehe', fix: 'Heute gehe ich', why: '' },
    ]);
    expect(ids).toEqual(['subClause', 'p1', 'adj']);
    expect(s.gram!.book!.subClause).toEqual([0, 1]);
    expect(s.gram!.wrongs![0]).toBe('adj');
    expect(s.gram!.stat?.subOrder).toBeTruthy();
    expect(noteWriting(s, undefined)).toEqual([]);
  });

  it('小作文 targets from 81: two learned, checkable entries, weakest first; usage found by pattern', () => {
    const s = newGame('T', 'x');
    s.level = 60;
    expect(essayTargets(s)).toEqual([]);
    s.level = 100;
    s.gram = { book: { relative: [1, 8] } };
    const t = essayTargets(s, () => 0);
    expect(t.length).toBe(2);
    expect(t[0].id).toBe('relative');
    for (const e of t) expect(USE_RE[e.id]).toBeTruthy();
    const { used } = targetsUsed('Das ist der Mann, den ich gestern gesehen habe.', [entryById('relative')!, entryById('sodass')!]);
    expect(used.map((e) => e.id)).toEqual(['relative']);
  });
});

describe('阶段检测 (1.0.73)', () => {
  it('each band covers its askable entries and reaches the minimum', () => {
    const s = newGame('T', 'x');
    s.level = 200;
    for (const w of WORDS.slice(0, 3000)) (s.words as Record<string, unknown>)[w.id] = { seen: 3, lastSeen: 1 };
    for (const st of STAGES) {
      const items = stageTasks(s, st.cefr, seq(7));
      expect(items.length, st.cefr).toBeGreaterThanOrEqual(Math.min(20, stageEntries(st.cefr).length));
      const covered = new Set(items.map((x) => x.entry));
      expect(covered.size / stageEntries(st.cefr).length, st.cefr).toBeGreaterThan(0.7);
    }
  });

  it('verdict, weak list and save', () => {
    const st = STAGES[1];
    expect(writingPasses(st, 'zu kurz', { ok: true })).toBe(false);
    const long = Array.from({ length: 50 }, () => 'Wort').join(' ');
    expect(writingPasses(st, long, { ok: false, errors: [1] })).toBe(true);
    expect(writingPasses(st, long, { ok: false, errors: [1, 2, 3, 4] })).toBe(false);
    expect(stagePass([16, 20], 1)).toBe(true);
    expect(stagePass([16, 20], undefined)).toBe(true);
    expect(stagePass([16, 20], 0)).toBe(false);
    expect(stagePass([15, 20], 1)).toBe(false);
    const items = [{ entry: 'a' }, { entry: 'a' }, { entry: 'b' }] as never;
    expect(stageWeak(items, [true, false, true])).toEqual([{ entry: 'a', right: 1, asked: 2 }]);
    const s = newGame('T', 'x');
    saveStage(s, 'A2', { at: 1, g: [18, 20], w: 1, pass: true });
    saveStage(s, 'A2', { at: 2, g: [10, 20], w: 1, pass: false });
    expect(s.gram!.stage!.A2!.last.at).toBe(2);
    expect(s.gram!.stage!.A2!.best!.at).toBe(1);
  });
});
