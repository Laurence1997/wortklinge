import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { ENTRY_DEFS, entryById, entryForGenderRule, lvLabel } from '../src/ui/rulesBook';
import { GRAM_LV } from '../src/core/gram/hook';
import { BOOK_CFG, bookCounts, bookState, homeGroups, litAtLevel, markRead, noteBook, recentWrongs, unreadLit, weakEntries } from '../src/core/gram/bookStat';
import { canPractice, notePractice, practiceTasks } from '../src/core/gram/bookPractice';
import { bookEntryOfQuestion, type Question } from '../src/core/combat';
import { CONJ } from '../src/data/verbs';

const seq = (n: number) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
const q = (x: Partial<Question>) => x as Question;

describe('规律书 2.0 (1.0.78)', () => {
  it('level tags match the level battles ask: an entry with boards lights at its earliest board', () => {
    for (const e of ENTRY_DEFS) {
      const lvs = (e.boards ?? []).map((b) => GRAM_LV[b]).filter((x): x is number => x !== undefined);
      // g1: the gender suffixes help from day 1; its board (猜冠词题) shows its own 37. gerade (语法补全 7): lit at 6, asked from 22.
      // articleUse, c2 (1.0.91): used from the first sentences / the pronoun table; their questions come a little later.
      if (!lvs.length || ['g1', 'gerade', 'articleUse', 'c2'].includes(e.id)) continue;
      expect(e.lv, e.id).toBe(Math.min(...lvs));
    }
    expect(entryById('wissen')!.lv).toBe(18);
    expect(lvLabel(entryById('mittelfeld')!)).toContain('只在书里讲');
    expect(lvLabel(entryById('kein')!)).toBe('5 级起战斗里会考');
  });

  it('answers count per entry: 在练 → 掌握, wrongs newest first and capped, weak = worst first', () => {
    const s = newGame('T', 'x');
    s.level = 30;
    const kein = entryById('kein')!;
    expect(bookState(entryById('k2')!, s)).toBe('todo');
    expect(bookState(kein, s)).toBe('practice');
    for (let i = 0; i < BOOK_CFG.masterN; i++) noteBook(s, 'kein', true);
    expect(bookState(kein, s)).toBe('master');
    // An entry battles never ask stays 在练 however it is counted.
    for (let i = 0; i < 10; i++) noteBook(s, 'mittelfeld', true);
    expect(bookState(entryById('mittelfeld')!, s)).not.toBe('master');
    for (const id of ['sep', 'plural', 'sep', 'modal', 'imp', 'perfekt', 'present', 'c3']) noteBook(s, id, false);
    expect(recentWrongs(s, 10)).toEqual(['c3', 'present', 'perfekt', 'imp', 'modal', 'sep']);
    for (let i = 0; i < 5; i++) noteBook(s, 'plural', i < 3);
    for (let i = 0; i < 5; i++) noteBook(s, 'sep', i < 1);
    expect(weakEntries(s).map((w) => w.id)).toEqual(['sep', 'plural']);
    const c = bookCounts(s);
    expect(c.master + c.practice + c.todo).toBe(ENTRY_DEFS.length);
  });

  it('我的语法: groups only when there is something; read entries leave 新点亮', () => {
    const s = newGame('T', 'x');
    s.level = 1;
    const fresh = homeGroups(s);
    expect(fresh.map((g) => g.head)).toEqual(['新点亮，还没看过']);
    for (const e of unreadLit(s)) markRead(s, e.id);
    expect(homeGroups(s)).toEqual([]);
    s.level = 12;
    expect(unreadLit(s)[0].lv).toBe(12);
    noteBook(s, 'sep', false);
    expect(homeGroups(s)[0]).toMatchObject({ head: '最近答错', rows: [{ id: 'sep' }] });
    expect(litAtLevel(12).map((e) => e.id)).toEqual(expect.arrayContaining(['sep', 'g8']));
    expect(litAtLevel(1)).toEqual([]);
  });

  it('questions map to their entry; a missed stance goes to the gender rule page', () => {
    expect(bookEntryOfQuestion(q({ type: 'grammar', gram: { sys: 'kein' } as never }), undefined)).toBe('kein');
    expect(bookEntryOfQuestion(q({ type: 'grammar', gram: { sys: 'struct' } as never }), undefined)).toBe('subClause');
    expect(bookEntryOfQuestion(q({ type: 'grammar', gram: { sys: 'notice' } as never }), undefined)).toBeNull();
    expect(bookEntryOfQuestion(q({ type: 'plural' }), undefined)).toBe('plural');
    const strong = WORDS.find((w) => CONJ[w.de]?.strong)!;
    const weak = WORDS.find((w) => CONJ[w.de] && !CONJ[w.de].strong)!;
    expect(bookEntryOfQuestion(q({ type: 'conj' }), strong)).toBe('ablaut');
    expect(bookEntryOfQuestion(q({ type: 'conj' }), weak)).toBe('present');
    expect(bookEntryOfQuestion(q({ type: 'typed' }), weak)).toBeNull();
    expect(entryForGenderRule('ung')).toBe('g1');
    expect(entryForGenderRule('compound')).toBe('g6');
    expect(entryForGenderRule(undefined)).toBe('g0');
  });

  it('练 5 道: entries battles ask can be practised on met words; practice counts but pays nothing', () => {
    const s = newGame('T', 'x');
    s.level = 60;
    for (const w of WORDS.filter((x) => x.lvl <= 60)) s.words[w.id] = s.words[w.id] ?? ({} as never);
    expect(canPractice(entryById('mittelfeld')!)).toBe(false);
    for (const id of ['kein', 'plural', 'present', 'perfekt', 'subClause', 'p3']) {
      const e = entryById(id)!;
      expect(canPractice(e), id).toBe(true);
      const ts = practiceTasks(s, e, 5, seq(3));
      expect(ts.length, id).toBe(5);
      expect(new Set(ts.map((t) => t.focus)).size, id).toBe(5);
    }
    const gold = s.gold;
    const xp = s.xp;
    const t = practiceTasks(s, entryById('sep')!, 1, seq(5))[0];
    notePractice(s, entryById('sep')!, t, false);
    expect(s.gram?.book?.sep).toEqual([0, 1]);
    expect(s.gram?.stat?.sep?.[1]).toBe(1);
    expect([s.gold, s.xp]).toEqual([gold, xp]);
  });
});
