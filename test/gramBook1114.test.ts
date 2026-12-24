import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { BOARDS } from '../src/core/gram/boards';
import { GRAM_LV, gramTaskOf } from '../src/core/gram/hook';
import { entryForSys } from '../src/core/gram/bookStat';
import { practiceTasks } from '../src/core/gram/bookPractice';
import { gapTask, lineMoreTask } from '../src/core/gram/gaps';
import { LINE_TEXT } from '../src/core/gram/lines';
import { gradeGram, type GramSys, type GramTask } from '../src/core/gram/task';
import type { GapItem } from '../src/data/grammar/gaps';
import { GAP3_BANKS } from '../src/data/grammar/gaps3';
import { GAP4_BANKS, type Gap4Sys } from '../src/data/grammar/gaps4';
import { LINE_MORE, type LineMoreSys } from '../src/data/grammar/more';
import { COMBO_HAND_ROWS } from '../src/data/comboList';
import { CHAPTERS, ENTRY_DEFS, entryById, lvLabel } from '../src/ui/rulesBook';

// 语法书补全 (1.0.114, Lucas 2026-12-24「12345全做」): nine new entries, their questions, 固定搭配总表.
const BY_DE = new Map(WORDS.map((w) => [w.de, w]));
const seq = (n: number) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);

/** Words exist, one blank, unique options, the answer grades right and the wrong ones do not, no Chinese in the German. */
function check(sys: string, items: GapItem[], task: (it: GapItem) => GramTask): void {
  const seen = new Set<string>();
  for (const it of items) {
    const tag = `${sys}: ${it.zh}`;
    const sig = `${it.focus ?? ''}|${it.ans}`;
    expect(seen.has(sig), `duplicate ${tag}`).toBe(false);
    seen.add(sig);
    expect(it.keys.length, tag).toBeGreaterThan(0);
    for (const k of it.keys) expect(BY_DE.has(k), `${tag} → ${k}`).toBe(true);
    if (it.focus) expect(it.focus.split('___').length, tag).toBe(2);
    const t = task(it);
    for (const a of [it.ans, ...(it.alts ?? [])]) expect(gradeGram(t, a).ok, `${tag} ✓ ${a}`).toBe(true);
    if (it.wrong) {
      expect(new Set(t.options).size, tag).toBe(it.wrong.length + 1);
      for (const x of it.wrong) expect(gradeGram(t, x).ok, `${tag} ✗ ${x}`).toBe(false);
    } else expect(it.hint, tag).toBeTruthy();
    expect(t.full, tag).not.toMatch(/[一-鿿]|___| {2}/);
    expect(t.zh, tag).toBeTruthy();
  }
}

const NEW: Record<string, { lv: number; ch: string; sys?: GramSys }> = {
  timeAdv: { lv: 39, ch: '副词和小词', sys: 'timeAdv' },
  degree: { lv: 43, ch: '副词和小词', sys: 'degree' },
  negWord: { lv: 47, ch: '副词和小词', sys: 'negWord' },
  alsOb: { lv: 126, ch: '动词', sys: 'alsOb' },
  contrast: { lv: 127, ch: '语序和从句', sys: 'contrast' },
  condAlt: { lv: 129, ch: '语序和从句', sys: 'condAlt' },
  textLink: { lv: 139, ch: '语序和从句', sys: 'textLink' },
  comboTable: { lv: 41, ch: '介词' },
  connTable: { lv: 121, ch: '语序和从句' },
};

describe('语法书补全：题', () => {
  it('the six hand-written banks', () => {
    for (const sys of Object.keys(GAP4_BANKS) as Gap4Sys[]) {
      const b = GAP4_BANKS[sys];
      expect(b.items.length, sys).toBeGreaterThanOrEqual(25);
      check(sys, b.items, (it) => gapTask(sys, it));
      expect(GRAM_LV[sys], sys).toBe(b.lv);
    }
  });

  it('the hand-written questions beside those found in example sentences', () => {
    for (const sys of Object.keys(LINE_MORE) as LineMoreSys[]) check(sys, LINE_MORE[sys], (it) => lineMoreTask(sys, it, LINE_TEXT[sys]));
    expect(LINE_MORE.hinHer.length + LINE_MORE.alsOb.length).toBeGreaterThan(30);
  });

  it('are asked on the words they hang on, and practice finds five for every new entry', () => {
    const s = newGame('T', 'x');
    s.level = 200;
    for (const [id, { sys }] of Object.entries(NEW)) {
      if (!sys) continue;
      const items = sys in GAP4_BANKS ? GAP4_BANKS[sys as Gap4Sys].items : LINE_MORE[sys as LineMoreSys];
      const t = gramTaskOf(s, sys, BY_DE.get(items[0].keys[0])!, seq(3));
      expect(t?.sys, sys).toBe(sys);
      expect(practiceTasks(s, entryById(id)!, 5, seq(5)).length, id).toBe(5);
    }
  });
});

describe('语法书补全：条目', () => {
  it('sit where 游戏设计 put them, with their question, their board and links that exist', () => {
    for (const [id, { lv, ch, sys }] of Object.entries(NEW)) {
      const e = entryById(id)!;
      expect(e.lv, id).toBe(lv);
      expect(CHAPTERS.find((c) => c.n === e.ch)!.title, id).toBe(ch);
      expect(e.one && e.why && e.items.length, id).toBeTruthy();
      for (const x of e.see ?? []) expect(entryById(x), `${id} → ${x}`).toBeTruthy();
      if (sys) {
        expect(e.pit?.length, id).toBeTruthy();
        expect(BOARDS[sys], id).toBeTruthy();
        expect(entryForSys(sys), id).toBe(id);
      } else expect(lvLabel(e), id).toContain('只在书里讲');
    }
    const at = (id: string) => ENTRY_DEFS.findIndex((e) => e.id === id);
    expect(at('hinHer')).toBeGreaterThan(at('particles'));
    expect(entryById('hinHer')!.lv).toBe(53);
  });

  it('固定搭配总表: folded groups, every pair once with its meaning and a sentence', () => {
    const groups = entryById('comboTable')!.items.filter((it) => it.fold);
    const rows = groups.flatMap((g) => g.table!.slice(1));
    expect(rows.length).toBeGreaterThan(400);
    for (const g of groups) expect(g.head, g.head).toContain(`（${g.table!.length - 1} 个）`);
    const seen = new Set<string>();
    for (const [combo, zh, ex] of rows) {
      expect(seen.has(combo), combo).toBe(false);
      seen.add(combo);
      expect(zh, combo).toMatch(/[\u3400-\u9fff]/);
      expect(ex, combo).toMatch(/^[A-ZÄÖÜ„][^\u3400-\u9fff]*[.!?]$/);
    }
    // The sentence shows the preposition of the pair (or its short form, or da-).
    const FORMS: Record<string, string> = { an: 'an|am|ans|dar?an|woran', auf: 'auf|aufs|darauf|worauf', in: 'in|im|ins|darin', von: 'von|vom|davon|wovon', zu: 'zu|zum|zur|dazu', bei: 'bei|beim|dabei', für: 'für|fürs|dafür|wofür', um: 'um|ums|darum|worum', über: 'über|übers|darüber|worüber', vor: 'vor|vorm|davor' };
    for (const [combo, , ex] of COMBO_HAND_ROWS) {
      const prep = combo.match(/(\S+) \+ [ADGN]$/)?.[1];
      if (prep) expect(ex, combo).toMatch(new RegExp(`(^|[ ])(${FORMS[prep] ?? prep})(?=[ ,.!?])`, 'i'));
    }
  });

  it('what 语法书检查 found wrong is right now', () => {
    const text = (id: string) => JSON.stringify([entryById(id)!.items, entryById(id)!.pit, entryById(id)!.why]);
    expect(text('quantDet')).toContain('manche alten Häuser、manche alte Häuser');
    expect(text('werdenAll')).toContain('✗ Ich habe müde geworden.（想说「我变累了」）→ ✓ Ich bin müde geworden.');
    expect(text('g3')).toContain('die Fotografie，可是 das Foto');
    expect(GAP3_BANKS.quantDet.items.flatMap((it) => (it.focus?.startsWith('Manche ___') ? it.wrong : []))).not.toContain('alte');
  });
});
