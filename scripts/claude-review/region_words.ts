// One-off helper (补告示/信 2026-12-03): words per region, so new notices only use what the player has met.
import { writeFileSync } from 'node:fs';
import { WORDS } from '../../src/data/words';
const by: Record<number, string[]> = {};
const zones: Record<number, Set<string>> = {};
for (const w of WORDS) {
  const r = w.region ?? 0;
  (by[r] ??= []).push(`${w.art ? w.art + ' ' : ''}${w.de}=${w.zh}`);
  (zones[r] ??= new Set()).add(w.zone);
}
const out: Record<string, { n: number; zones: string[]; words: string[] }> = {};
for (const r of Object.keys(by)) out[r] = { n: by[+r].length, zones: [...zones[+r]], words: by[+r] };
writeFileSync(process.argv[2], JSON.stringify(out, null, 0));
for (const r of Object.keys(out)) console.log(r, out[r].n, out[r].zones.join(','));
