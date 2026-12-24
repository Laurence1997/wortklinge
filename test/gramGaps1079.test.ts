import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { CHAPTERS, ENTRY_DEFS, allEntries, entryById, lvLabel } from '../src/ui/rulesBook';
import { GRAM_LV, gramTaskOf } from '../src/core/gram/hook';
import { BOARDS } from '../src/core/gram/boards';
import { gradeGram } from '../src/core/gram/task';
import { practiceTasks } from '../src/core/gram/bookPractice';
import { askLevel } from '../src/core/gram/trialReport';
import { GAP_SYSTEMS as ALL_GAP, allGapTasks, gapTask, gapTaskOn } from '../src/core/gram/gaps';
import { GAP2_BANKS } from '../src/data/grammar/gaps2';
import { GAP3_BANKS } from '../src/data/grammar/gaps3';
import { GAP4_BANKS } from '../src/data/grammar/gaps4';

// The twelve of 1.0.84; the A1 banks of 1.0.91 have their own test (gramSyllabus1091).
const GAP_SYSTEMS = ALL_GAP.filter((s) => !(s in GAP2_BANKS) && !(s in GAP3_BANKS) && !(s in GAP4_BANKS));
import { GAP_BANKS } from '../src/data/grammar/gaps';
import { EXTRA_ITEMS_GAP, EXTRA_PIT } from '../src/data/rulesBookTextGap';

const seq = (n: number) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
const BY_DE = new Map(WORDS.map((w) => [w.de, w]));

describe('语法补全 7：12 个新条目', () => {
  it('every bank item: its words exist, one blank or whole sentences, unique options, the answer grades right and nothing else does', () => {
    expect(GAP_SYSTEMS.length).toBe(12);
    for (const sys of GAP_SYSTEMS) {
      const b = GAP_BANKS[sys];
      expect(b.items.length, sys).toBeGreaterThanOrEqual(10);
      for (const it of b.items) {
        const tag = `${sys}: ${it.zh}`;
        expect(it.keys.length, tag).toBeGreaterThan(0);
        for (const k of it.keys) expect(BY_DE.has(k), `${tag} → ${k}`).toBe(true);
        if (it.focus) expect(it.focus.split('___').length, tag).toBe(2);
        const t = gapTask(sys, it);
        expect(gradeGram(t, it.ans).ok, tag).toBe(true);
        if (it.wrong) {
          expect(new Set(t.options).size, tag).toBe(t.options!.length);
          for (const x of it.wrong) expect(gradeGram(t, x).ok, `${tag} ✗ ${x}`).toBe(false);
        } else expect(it.hint, tag).toBeTruthy();
        // No Chinese in the German, no German-only prompt without its meaning.
        expect(/[一-鿿]/.test(t.full!), tag).toBe(false);
        expect(t.zh, tag).toBeTruthy();
      }
    }
  });

  it('each system has its level, its board and exactly one entry; the entry sits where 游戏设计 put it', () => {
    const want: Record<string, [number, number, string]> = {
      // sys: [entry lv, GRAM_LV, chapter title]
      gerade: [6, 22, '动词'],
      measure: [12, 12, '名词、冠词和形容词'],
      subConj: [87, 87, '语序和从句'],
      condV1: [105, 105, '语序和从句'],
      brauchenZu: [88, 88, '动词'],
      postPrep: [93, 93, '介词'],
      perceive: [77, 77, '动词'],
      quantAdj: [83, 83, '名词、冠词和形容词'],
      passImp: [69, 69, '动词'],
      k2Strong: [123, 123, '动词'],
      zuPerf: [133, 133, '动词'],
      partPhrase: [137, 137, '语序和从句'],
    };
    for (const sys of GAP_SYSTEMS) {
      const [lv, gl, ch] = want[sys];
      expect(GRAM_LV[sys], sys).toBe(gl);
      expect(BOARDS[sys], sys).toBeTruthy();
      const es = ENTRY_DEFS.filter((e) => e.boards?.includes(sys));
      expect(es.length, sys).toBe(1);
      expect(es[0].lv, sys).toBe(lv);
      expect(askLevel(es[0]), sys).toBe(gl);
      expect(CHAPTERS.find((c) => c.n === es[0].ch)!.title, sys).toBe(ch);
      const e = entryById(es[0].id)!;
      expect(e.one && e.why && e.pit?.length && e.items.length, sys).toBeTruthy();
    }
    expect(lvLabel(entryById('gerade')!)).toBe('6 级起点亮 · 22 级起战斗里会考');
  });

  it('asked on the words they hang on, options shuffled; practice finds tasks for every new entry', () => {
    const s = newGame('T', 'x');
    s.level = 200;
    for (const sys of GAP_SYSTEMS) {
      const host = BY_DE.get(GAP_BANKS[sys].items[0].keys[0])!;
      expect(allGapTasks(host, sys).length, sys).toBeGreaterThan(0);
      const t = gramTaskOf(s, sys, host, seq(3))!;
      expect(t.sys, sys).toBe(sys);
      if (t.options) expect(t.options, sys).toContain(t.answer);
      expect(gapTaskOn(sys, BY_DE.get('Haus')!, seq(1)), sys).toBeNull();
      expect(practiceTasks(s, entryById(sys)!, 5, seq(5)).length, sys).toBe(5);
    }
    // Over many draws the answer is not always first.
    const firsts = new Set(Array.from({ length: 20 }, (_, i) => gapTaskOn('passImp', BY_DE.get('rauchen')!, seq(i + 1))!.options![0]));
    expect(firsts.size).toBeGreaterThan(1);
  });
});

describe('语法补全 8：小缺口并进现有条目', () => {
  it('each target entry gets its item and its 常见坑', () => {
    const want: Record<string, string> = { connAdv: 'nämlich', dieser: 'derselbe', adj: 'hoher', compare: 'immer besser', particles: 'eigentlich', ordinal: 'erstens', p3: 'nach oben', p1: 'vor Freude', c0: 'meinem Nachbarn', esPlace: 'es geht um', c2: 'duzen' };
    for (const [id, word] of Object.entries(want)) {
      const e = entryById(id)!;
      expect(EXTRA_ITEMS_GAP[id]?.length, id).toBeTruthy();
      const text = e.items.map((it) => [it.head, it.body, ...(it.ex ?? []), ...(it.table?.flat() ?? [])].join(' ')).join(' ').toLowerCase();
      expect(text, id).toContain(word.toLowerCase());
      for (const p of EXTRA_PIT[id] ?? []) expect(e.pit, id).toContain(p);
    }
  });
});

describe('语法补全 9：结构', () => {
  it('eight chapters; 副词和小词 is the fifth with its overview first; overview pages open their chapters', () => {
    expect(CHAPTERS.map((c) => c.title)).toEqual(['名词、冠词和形容词', '代词', '动词', '构词', '副词和小词', '格由谁决定', '介词', '语序和从句']);
    expect(CHAPTERS.map((c) => c.part)).toEqual(['词法', '词法', '词法', '词法', '词法', '句法', '句法', '句法']);
    const ids = (n: number) => ENTRY_DEFS.filter((e) => e.ch === n).map((e) => e.id);
    expect(ids(5)).toEqual(['adverbs', 'timeAdv', 'degree', 'negAdv', 'negWord', 'particles', 'hinHer']);
    expect(ids(3)[0]).toBe('tenses');
    expect(ids(6)[0]).toBe('parts');
    expect(ids(4)).not.toContain('hinHer');
    expect(ids(8)).toContain('connAdv');
    expect(ids(2)).toContain('daWo');
    for (const id of ['adverbs', 'tenses', 'parts']) {
      const e = entryById(id)!;
      expect(e.lv, id).toBe(1);
      expect(e.boards, id).toBeUndefined();
      expect(lvLabel(e), id).toContain('只在书里讲');
    }
  });

  it('时态总览: every linked row lands on an entry', () => {
    const it = entryById('tenses')!.items.find((x) => x.go)!;
    expect(it.go!.length).toBe(it.table!.length - 1);
    for (const id of it.go!) expect(entryById(id), id).toBeTruthy();
    expect(allEntries().length).toBe(126);
  });
});
