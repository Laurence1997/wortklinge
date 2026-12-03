// Claude 批量复查 · step 1: pack everything the game shows into review units (one unit = one API request).
// Run after scripts/proof/extract.ts:  npx vite-node scripts/claude-review/build_units.ts
// Writes claude-review/work/units-<part>.jsonl, one JSON object per line: { id, part, text }.
// `text` is what Claude reads; every item inside carries a ref like [card:tee] or [ex:tee:2] that the answer quotes.
// Only reads data; never changes it.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { WORDS } from '../../src/data/words';
import { EXAMPLES } from '../../src/core/cloze';
import { LEX_CONJ, LEX_DEF_DE, LEX_PERFEKT } from '../../src/data/lexicon';
import { PASSAGE_ROWS } from '../../src/data/passages-gen';
import { ARTICLE_ROWS as B1 } from '../../src/data/articlesB1-gen';
import { ARTICLE_ROWS as B2 } from '../../src/data/articlesB2-gen';
import { ARTICLE_ROWS as C1 } from '../../src/data/articlesC1-gen';
import { LETTERS } from '../../src/data/letters';

const OUT = 'claude-review/work';
mkdirSync(OUT, { recursive: true });

interface Unit { id: string; part: string; text: string }
const units: Record<string, Unit[]> = { cards: [], misc: [], passages: [], articles: [], letters: [] };

function pack(part: string, blocks: string[], maxChars: number) {
  let cur: string[] = [];
  let len = 0;
  const flush = () => {
    if (!cur.length) return;
    units[part].push({ id: `${part}-${String(units[part].length + 1).padStart(4, '0')}`, part, text: cur.join('\n\n') });
    cur = [];
    len = 0;
  };
  for (const b of blocks) {
    if (len + b.length > maxChars && cur.length) flush();
    cur.push(b);
    len += b.length;
  }
  flush();
}

// 1. Word cards with every example sentence the game uses for the word.
const cardBlocks: string[] = [];
for (const w of WORDS) {
  const head = [`[card:${w.id}] ${w.art ? w.art + ' ' : ''}${w.de}`];
  head.push(`  词性 ${w.pos}${w.pl && w.pl !== '-' ? ` · 复数 die ${w.pl}` : w.pl === '-' ? ' · 无复数' : ''}${w.plOnly ? ' · 只有复数' : ''}`);
  if (w.refl) head.push(`  反身 ${w.refl}${w.prep ? ' + ' + w.prep : ''}`);
  head.push(`  中文 ${w.zh}`);
  if (LEX_DEF_DE[w.id]) head.push(`  德语释义 ${LEX_DEF_DE[w.id]}`);
  const conj = LEX_CONJ[w.id] ?? LEX_CONJ[w.de];
  if (conj) head.push(`  现在时 ich/du/er/wir/ihr/sie: ${conj.split('|')[0]}`);
  const perf = LEX_PERFEKT[w.id] ?? LEX_PERFEKT[w.de];
  if (perf) {
    const [aux, part, , ex, zh] = perf.split('|');
    head.push(`  完成时 ${aux} + ${part}`);
    if (ex) head.push(`  [perf:${w.id}] ${ex} | ${zh ?? ''}`);
  }
  (EXAMPLES[w.id] ?? []).forEach((l, i) => {
    const k = l.indexOf('|');
    head.push(`  [ex:${w.id}:${i}] ${k < 0 ? l : l.slice(0, k)} | ${k < 0 ? '' : l.slice(k + 1)}`);
  });
  cardBlocks.push(head.join('\n'));
}
pack('cards', cardBlocks, 3500);

// 2. Everything else from the proofreading extract that is not covered above or by parts 3–5.
const SKIP_KINDS = new Set(['ex', 'word', 'plural', 'conj', 'perfekt']);
// The word list's own sentence files feed the cards above; whatever of them the game does not use is not checked.
const SKIP_TSV = /(beispiele[^/]*|wortschatz|briefe-1\.0|hoeren[^/]*|artikel[^/]*)\.tsv$/;
const norm = (t: string) => t.replace(/[{}[\]]/g, '').replace(/\s+/g, ' ').trim();
const covered = new Set<string>();
for (const b of cardBlocks) for (const m of b.matchAll(/\] (.*?) \|/g)) covered.add(norm(m[1]));
for (const w of WORDS) covered.add(norm(`${w.art ? w.art + ' ' : ''}${w.de}`));
const SKIP_MISC = /^misc:(passages-gen|articles[BC]\d-gen|letters|lexicon\.LEX_DEF_DE|lexicon\.LEX_EX)/;
const ex = JSON.parse(readFileSync('proof/out/sentences.json', 'utf8'));
const items: Array<{ id: string; kind: string; text: string; zh?: string; src: string; hash: string }> = Array.isArray(ex) ? ex : ex.items;
const seen = new Set<string>();
const miscBlocks: string[] = [];
for (const it of items) {
  if (SKIP_KINDS.has(it.kind) || SKIP_MISC.test(it.id) || seen.has(it.hash)) continue;
  if ((it.kind === 'tsv' && SKIP_TSV.test(it.src)) || covered.has(norm(it.text))) continue;
  seen.add(it.hash);
  covered.add(norm(it.text));
  miscBlocks.push(`[${it.id}] (${it.src}) ${it.text}${it.zh ? ' | ' + it.zh : ''}`);
}
pack('misc', miscBlocks, 3500);

// 3. 听段 (dialogue + Chinese + question + answer + two wrong options).
const pBlocks = PASSAGE_ROWS.map((p) =>
  [`[passage:${p.id}] 词 ${p.wordId}`, ...p.lines.map((l) => '  ' + l), `  中文 ${p.zh}`, `  问 ${p.q} | ${p.qZh}`, `  答 ${p.answer}`, `  错项 ${p.wrong.join(' / ')}`].join('\n'),
);
pack('passages', pBlocks, 4000);

// 4. Articles: one or two per request (paragraph-aligned Chinese, glosses, questions).
const aBlocks = [...B1, ...B2, ...C1].map((a) => {
  const out = [`[article:${a.id}] ${a.title}（${a.original ? 'AI 原创' : a.src}）`];
  a.de.forEach((d, i) => out.push(`  [p${i + 1}] ${d}`, `  [p${i + 1}中] ${a.zh[i] ?? ''}`));
  a.gloss.forEach((g, i) => out.push(`  [g${i + 1}] ${g.w} = ${g.de} | ${g.zh}`));
  a.qs.forEach((q, i) => out.push(`  [q${i + 1}] ${q.q} | ${q.qZh} → 答 ${q.answer} / 错 ${q.wrong.join(' / ')}`));
  return out.join('\n');
});
pack('articles', aBlocks, 9000);

// 5. Letters.
const lBlocks = LETTERS.map((l) => {
  const out = [`[letter:${l.id}] ${l.title}（${l.from}）`];
  l.de.forEach((d, i) => out.push(`  [p${i + 1}] ${d}`, `  [p${i + 1}中] ${l.zh[i] ?? ''}`));
  if (l.grammar) out.push(`  语法说明 ${l.grammar}`);
  return out.join('\n');
});
pack('letters', lBlocks, 8000);

for (const [part, list] of Object.entries(units)) {
  writeFileSync(`${OUT}/units-${part}.jsonl`, list.map((u) => JSON.stringify(u)).join('\n') + '\n');
  const chars = list.reduce((s, u) => s + u.text.length, 0);
  console.log(`${part}: ${list.length} units, ${chars} chars`);
}
if (!existsSync('proof/out/sentences.json')) console.warn('run scripts/proof/extract.ts first');
