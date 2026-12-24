// 形容词词尾 (41 级, 游戏设计 十六「语法线」), asked in sentences that were written with the adjective (1.0.110). Until 1.0.109 an
// adjective was put into a noun's sentence that had none («Mach bitte das offizielle Fenster zu.»), and the Chinese of
// the sentence knew nothing of it. der-type → weak endings (-e / -en); ein-type → mixed (ein guter Tee, ein gutes Brot).

import type { Word } from '../types';
import type { GramTask } from './task';
import type { Many } from './auto';
import { ENDING_ONLY } from '../bothRight';
import { WORDS } from '../../data/words';
import { ADJ_ZH } from './adjList';
import { baseAdj, exampleLines } from './lines';
import { DER_END, EIN_END, nounNote, nounSlot, type G, type NCase } from './nouns';
import { caseOpen } from './realDet';

const WEAK: Record<NCase, Record<G, string>> = {
  nom: { m: 'e', f: 'e', n: 'e', pl: 'en' },
  acc: { m: 'en', f: 'e', n: 'e', pl: 'en' },
  dat: { m: 'en', f: 'en', n: 'en', pl: 'en' },
  gen: { m: 'en', f: 'en', n: 'en', pl: 'en' },
};
const MIXED: Record<NCase, Record<G, string>> = {
  nom: { m: 'er', f: 'e', n: 'es', pl: 'en' },
  acc: { m: 'en', f: 'e', n: 'es', pl: 'en' },
  dat: { m: 'en', f: 'en', n: 'en', pl: 'en' },
  gen: { m: 'en', f: 'en', n: 'en', pl: 'en' },
};
export function adjEnding(indef: boolean, c: NCase, g: G): string {
  return (indef ? MIXED : WEAK)[c][g];
}

/** der and what has it inside (im = in dem) → the der-type ending. */
const DEF: Record<string, string> = { der: 'er', die: 'e', das: 'es', den: 'en', dem: 'em', des: 'es', im: 'em', am: 'em', zum: 'em', beim: 'em', vom: 'em', zur: 'er', ins: 'es', ans: 'es' };
const DER_TYPE = /^(dies|jed|jen|welch)(er|e|es|en|em)$/;
const EIN_TYPE = /^(ein|kein|mein|dein|sein|ihr|unser|eu(?:er|r))(e|en|em|er|es)?$/;
function detOf(x: string): { indef: boolean; end: string } | null {
  const low = x.toLowerCase();
  if (DEF[low]) return { indef: false, end: DEF[low] };
  const d = DER_TYPE.exec(low);
  if (d) return { indef: false, end: d[2] };
  const e = EIN_TYPE.exec(low);
  return e ? { indef: true, end: e[2] ?? '' } : null;
}

/** These never stand without an ending, so no form without one is shown: letzt-, erst-, ander-. */
const BOUND = new Set([...[...ENDING_ONLY].map((x) => x.replace(/e$/, '')), 'unter', 'hinter', 'äußer', 'beid', 'erst', 'zweit', 'dritt', 'viert', 'fünft', 'sechst', 'siebt', 'acht', 'neunt', 'zehnt']);

interface Adj {
  /** What is shown to put the ending on: klein, größer, best-, letzt-. */
  show: string;
  zh: string;
}
let stems: Map<string, Adj> | null = null;
/** The adjective without its ending as it stands in a sentence → the adjective (dunkl → dunkel, hoh → hoch, größer, best). */
function adjOf(stem: string): Adj | null {
  if (!stems) {
    stems = new Map();
    const add = (de: string, zh: string) => {
      const st = de === 'hoch' ? 'hoh' : /el$/.test(de) ? `${de.slice(0, -2)}l` : /[ae]uer$/.test(de) ? `${de.slice(0, -2)}r` : de.replace(/e$/, '');
      if (!stems!.has(st)) stems!.set(st, { show: BOUND.has(st) ? `${st}-` : de, zh });
    };
    for (const [de, zh] of Object.entries(ADJ_ZH)) add(de, zh);
    for (const w of WORDS) if (w.pos === 'adj' && /^[a-zäöüß]{3,}$/.test(w.de)) add(w.de, w.zh.split(/[；;]/)[0]);
  }
  const own = stems.get(stem);
  if (own) return own;
  const comp = /er$/.test(stem) ? baseAdj(stem, /er$/) : null;
  if (comp) return { show: stem, zh: `${comp} 的比较级` };
  const sup = /st$/.test(stem) ? baseAdj(`${stem}en`, /e?sten$/) : null;
  return sup ? { show: `${stem}-`, zh: `${sup} 的最高级` } : null;
}

const SLOT = /(^|[\s„"(])([A-Za-zÄÖÜäöü]+) ([a-zäöüß]{2,})(e|en|em|er|es) ([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+)/g;

export const adjAll: Many = (w: Word, level) => {
  const own: GramTask[] = [];
  const other: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    // Every pair of words in front of a noun; the matches overlap (die neue Frau, der alte Mann), so step on word by word.
    const re = new RegExp(SLOT.source, 'g');
    for (let m = re.exec(de); m; re.lastIndex = m.index + m[1].length + m[2].length, m = re.exec(de)) {
      const det = detOf(m[2]);
      if (!det) continue;
      const form = m[3] + m[4];
      // müde → müd + e, sicher → sicher + e; größeren → größer + en, not größ + eren
      const adj = adjOf(m[3]);
      if (!adj) continue;
      const at = m.index + m[1].length;
      const x = nounSlot(det.indef ? EIN_END : DER_END, det.end, m[5], de.slice(0, at), de.slice(m.index + m[0].length));
      if (!x) continue;
      // «…, die frische Luft brauchen»: the ending has to be the one the determiner asks for.
      const cases: NCase[] = x.c ? [x.c] : ['nom', 'acc'];
      if (!cases.every((c) => adjEnding(det.indef, c, x.g) === m![4]) || !caseOpen(x.c, level)) continue;
      const start = at + m[2].length + 1;
      const change = adj.show === 'hoch' ? '；hoch 加词尾时变成 hoh-' : /^[a-zäöüß]+$/.test(adj.show) && !adj.show.startsWith(m[3]) ? `；${adj.show} 加词尾时丢掉 e（${m[3]}-）` : '';
      (x.w.id === w.id || (w.pos === 'adj' && [adj.show, m[3], `${m[3]}e`].includes(w.de)) ? own : other).push({
        sys: 'adj',
        prompt: `形容词词尾：把 ${adj.show}（${adj.zh}）加上正确的词尾填进去 · ${zh}`,
        focus: `${de.slice(0, start)}___${de.slice(start + form.length)}（${adj.show}${nounNote(x, m[5], w)}）`,
        answer: form,
        tier: 1,
        rule:
          (det.indef
            ? 'ein 类冠词后：冠词没露出性别时形容词替它露（ein guter, ein gutes），其余 -e / -en，第三格、第二格和复数一律 -en'
            : 'der 类冠词（der、dieser，也算 im = in dem）后：第一格单数和第四格的 die / das 加 -e，其余（den、dem、des、复数）加 -en') + change,
        full: de,
        zh,
        wordId: w.id,
      });
    }
  }
  return own.length ? own : other;
};
