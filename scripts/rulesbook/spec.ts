// Dumps the 规律书 skeleton with each entry's current content (old page items, 规则怪谈 boards) as JSON, for gen.py.
import { writeFileSync, mkdirSync } from 'node:fs';
import { CHAPTERS, allEntries, boardsOf } from '../../src/ui/rulesBook';

mkdirSync('rulesbook-gen', { recursive: true });
const out = CHAPTERS.map((c) => ({
  chapter: c,
  entries: allEntries().filter((e) => e.ch === c.n).map((e) => ({
    id: e.id, title: e.title, cefr: e.cefr, level: e.lv, see: e.see ?? [],
    hasPage: e.items.length > 0,
    intro: e.intro, items: e.items, boards: boardsOf(e),
  })),
}));
writeFileSync(process.argv[2] ?? 'rulesbook-gen/spec.json', JSON.stringify(out, null, 1));
console.log(out.map((c) => `${c.chapter.n} ${c.entries.length} entries, ${c.entries.filter((e) => !e.hasPage).length} without page`).join('\n'));
