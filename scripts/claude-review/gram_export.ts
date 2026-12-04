// 语法题复查 (1.0.50, 语法体检 选 2): every grammar question the battle generators can make, one JSON line each, for
// scripts/claude-review/gram_review.py. Line grammars come from allLineTasks; the rest are sampled with many seeds and
// de-duplicated by gramTaskKey (questions with no sentence — 过去式 forms, 冠词后缀, 变音秘境 — are left out).
// Run: npx vite-node scripts/claude-review/gram_export.ts  → claude-review/gram/tasks.jsonl
import { writeFileSync, mkdirSync } from 'node:fs';
import { GRAM_LV, GRAM_SYSTEMS, gramTaskOf } from '../../src/core/gram/hook';
import { allLineTasks, LINE_LV } from '../../src/core/gram/lines';
import { gramTaskKey } from '../../src/core/gram/block';
import type { GramSys, GramTask } from '../../src/core/gram/task';
import { WORDS } from '../../src/data/words';

const SKIP = new Set<GramSys>(['praet', 'artSuffix', 'ablaut']);
const SEEDS = 24;
const out = new Map<string, Record<string, unknown>>();
const add = (t: GramTask, word: string) => {
  const key = gramTaskKey(t);
  if (out.has(key)) return;
  out.set(key, { key, sys: t.sys, lv: GRAM_LV[t.sys] ?? null, word, prompt: t.prompt, focus: t.focus, answer: t.answer, options: t.options ?? null, full: t.full ?? null, zh: t.zh ?? null });
};
const s = { level: 200, gram: { ablaut: [] }, words: {} } as never;
for (const sys of GRAM_SYSTEMS) {
  if (SKIP.has(sys)) continue;
  const line = sys in LINE_LV;
  for (const w of WORDS) {
    if (line) {
      for (const t of allLineTasks(w, sys)) add(t, w.de);
      continue;
    }
    for (let i = 0; i < SEEDS; i++) {
      let seed = 1 + i * 7919;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const t = gramTaskOf(s, sys, w, rng);
      if (!t) break;
      add(t, w.de);
    }
  }
}
mkdirSync('claude-review/gram', { recursive: true });
const rows = [...out.values()];
writeFileSync('claude-review/gram/tasks.jsonl', rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const by: Record<string, number> = {};
for (const r of rows) by[r.sys as string] = (by[r.sys as string] ?? 0) + 1;
console.log(rows.length, 'questions');
console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
