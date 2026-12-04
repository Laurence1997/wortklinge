// 形容词词尾挑词 (1.0.50): every noun slot adjTask can use, one JSON line each, for scripts/claude-review/adj_pick.py.
// Run: npx vite-node scripts/claude-review/adj_export.ts → claude-review/adj/slots.jsonl
import { writeFileSync, mkdirSync } from 'node:fs';
import { nounSlots } from '../../src/core/gram/a1';
import { adjEnding, adjSlotKey } from '../../src/core/gram/adj';
import { WORDS } from '../../src/data/words';

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
const rows = new Map<string, Record<string, unknown>>();
for (const w of WORDS) {
  for (const x of nounSlots(w, true)) {
    if (x.indef && x.g === 'pl') continue;
    const key = adjSlotKey(w.de, x);
    if (rows.has(key)) continue;
    const end = adjEnding(x.indef, x.c, x.g);
    rows.set(key, { key, word: w.de, ending: end, tpl: tidy(`${x.before}${x.art} [ADJ]${end} ${w.de}${x.after}`), zh: x.zh });
  }
}
mkdirSync('claude-review/adj', { recursive: true });
writeFileSync('claude-review/adj/slots.jsonl', [...rows.values()].map((r) => JSON.stringify(r)).join('\n') + '\n');
console.log(rows.size, 'slots');
