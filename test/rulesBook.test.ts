import { describe, expect, it } from 'vitest';
import { BOARDS } from '../src/core/gram/boards';
import type { GramSys } from '../src/core/gram/task';
import { CHAPTERS, ENTRY_DEFS, allEntries, entryById, entryForSys, isLit } from '../src/ui/rulesBook';
import { gramPageFor } from '../src/ui/rulesGrammar';
import { BOOK_TEXT } from '../src/data/rulesBookText';

describe('规律书 (1.0.47)', () => {
  it('ids are unique, every chapter has entries, every link lands', () => {
    const ids = ENTRY_DEFS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CHAPTERS) expect(ENTRY_DEFS.some((e) => e.ch === c.n), c.title).toBe(true);
    for (const e of ENTRY_DEFS) for (const s of e.see ?? []) expect(entryById(s), `${e.id} → ${s}`).toBeTruthy();
    for (const id of Object.keys(BOOK_TEXT)) expect(entryById(id), id).toBeTruthy();
  });

  it('every 规则怪谈 board belongs to exactly one entry, so every wrong grammar answer can jump', () => {
    for (const sys of Object.keys(BOARDS) as GramSys[]) {
      expect(ENTRY_DEFS.filter((e) => e.boards?.includes(sys)).length, sys).toBe(1);
      expect(gramPageFor(sys)).toBe(entryForSys(sys));
    }
    expect(gramPageFor(undefined)).toBeNull();
  });

  it('chapters read easy → hard: levels never fall by more than one CEFR band inside a chapter', () => {
    const band = { A1: 1, A2: 2, B1: 3, B2: 4 };
    for (const c of CHAPTERS) {
      const list = ENTRY_DEFS.filter((e) => e.ch === c.n);
      for (let i = 1; i < list.length; i++) expect(band[list[i].cefr] >= band[list[i - 1].cefr] - 1, `${list[i - 1].id} → ${list[i].id}`).toBe(true);
    }
  });

  it('lit by level or by a board already shown; grey entries still have content', () => {
    const k2 = entryById('k2')!;
    expect(isLit(k2, 10, [])).toBe(false);
    expect(isLit(k2, 55, [])).toBe(true);
    expect(isLit(k2, 10, ['k2'])).toBe(true);
    for (const e of allEntries()) expect(e.items.length + (e.boards?.length ?? 0) + (e.one ? 1 : 0), e.id).toBeGreaterThan(0);
  });

  it('text is well formed: tables rectangular, examples are «German|中文» with no Chinese in the German part', () => {
    for (const e of allEntries()) {
      for (const it of e.items) {
        if (it.table) for (const r of it.table) expect(r.length, `${e.id} ${it.head}`).toBe(it.table[0].length);
        for (const x of it.ex ?? []) expect(/[一-鿿]/.test(x.split('|')[0]), `${e.id}: ${x}`).toBe(false);
      }
    }
  });
});
