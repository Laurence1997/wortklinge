// 过去式放进句子 (1.0.115, 游戏设计「母语老师检查后补的题」): the past tense where it is used, in the example sentences. A form
// alone (du erfordertest) is nothing anybody says; in a sentence it has a subject and a story.

import { chunks, readClause } from '../order';
import type { Word } from '../types';
import { WORDS } from '../../data/words';
import { CONJ, PERSONS } from '../../data/verbs';
import { pastOf } from '../../data/past';
import { exampleLines } from './lines';
import { OWN_PAST, pastRule, praetForms } from './praet';
import { formsOf } from './weil';
import type { GramTask } from './task';

let PAST_OF: Map<string, string[]> | null = null;
/** A past form as it stands in the sentence → the verbs it can come from (stand → stehen, aufstehen, verstehen has its own). */
function pastVerbs(form: string): string[] {
  if (!PAST_OF) {
    PAST_OF = new Map();
    for (const inf of Object.keys(CONJ)) {
      if (OWN_PAST.test(inf)) continue;
      for (const f of new Set(PERSONS.flatMap((p) => praetForms(inf, p)))) {
        const key = f.split(' ')[0];
        const l = PAST_OF.get(key) ?? [];
        if (!l.includes(inf)) PAST_OF.set(key, [...l, inf]);
      }
    }
  }
  return PAST_OF.get(form) ?? [];
}

/** The word's sentences told in the past, the verb left out (Er ___ gestern zu spät. (kommen) → kam). On a verb monster its
 *  own past, on the others the past of a verb of the list. */
export function praetAll(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    for (const c of pastIn(de)) {
      if (TWO_SENSES.test(c.inf) || (w.pos === 'v' ? c.inf !== w.de : !(REGION.get(c.inf)! <= Math.max(w.region ?? 1, 8)))) continue;
      const forms = PERSONS.map((p) => praetForms(c.inf, p).map((f) => f.split(' ')[0])).filter((fs) => fs.includes(c.form)).flat();
      const as = (f: string) => (c.at === 0 ? f.charAt(0).toUpperCase() + f.slice(1) : f);
      const alts = [...new Set(forms)].filter((f) => f !== c.form).map(as);
      out.push({
        sys: 'praet',
        prompt: `过去式（Präteritum）：填动词 · ${zh}`,
        focus: `${de.slice(0, c.at)}___${de.slice(c.at + c.form.length)}（${c.inf}）`,
        answer: as(c.form),
        alts: alts.length ? alts : undefined,
        tier: 1,
        rule: pastRule(c.inf),
        full: de,
        zh,
        wordId: w.id,
      });
      break;
    }
  }
  return out;
}

/** Verb of the word list → the region it is met in: a noun's sentence only asks a verb that has come up by then. */
const REGION = new Map(WORDS.filter((w) => w.pos === 'v').map((w) => [w.de, w.region ?? 1]));
/** Two pasts with two meanings (schuf made, schaffte managed; hing, hängte): the sentence would have to say which. */
const TWO_SENSES = /^(hängen|abhängen|anhängen|bewegen|schaffen|erschrecken|schleifen|wiegen|wägen|scheren)$/;

/** The past-tense verbs of a sentence that are certainly its finite verbs: second (or first) in a main clause, last in a
 *  side clause. die gewünschte Farbe, der bekannte Autor are no verbs. */
export function pastIn(de: string): Array<{ form: string; inf: string; at: number }> {
  const out: Array<{ form: string; inf: string; at: number }> = [];
  // Unreal: Wenn ich mehr verdiente, würde …; Ich wünschte, …
  if (/\b(würde|würdest|würden|würdet|wünschte|wünschten|als ob|wäre|wären|hätte|hätten|könnte|könnten)\b/i.test(de)) return out;
  let from = 0;
  for (const part of de.split(/(?<=[,;:.!?])\s/)) {
    const at0 = de.indexOf(part, from);
    from = at0 + part.length;
    const bare = part.replace(/[,;:.!?„“"]+$/g, '');
    const c = readClause(chunks(bare), at0 === 0, /\?$/.test(part));
    if (!c) continue;
    const toks = bare.split(' ');
    // The verb ends the head (Er kam …; Gestern kam …); a clause without one there has it at the end (…, als er kam).
    const heads = c.head.join(' ').split(' ').length - 1;
    const side = /^(dass|weil|wenn|ob|als|obwohl|bevor|nachdem|während|bis|da|damit|sobald|wo|wie|was|warum|wer|der|die|das|den|dem)$/i.test(toks[0]) && at0 > 0 || /^(als|weil|obwohl|bevor|nachdem|während|da|sobald|nachdem)$/i.test(toks[0]);
    for (const i of side ? [toks.length - 1] : [heads]) {
      const t = toks[i];
      if (!t || (i > 0 && !/^[a-zäöüß]/.test(t))) continue;
      // Gebrauchte Bücher sind günstig: the past opens a sentence only in a question.
      if (at0 === 0 && i === 0 && !/\?$/.test(part)) continue;
      const form = i === 0 ? t.toLowerCase() : t;
      // behoben, gelangt, rasten: a participle, another verb's present or an infinitive just as well.
      if ([...formsOf(form)].some((x) => x === 'pp' || x === 'inf' || x.endsWith(':pres'))) continue;
      const last = toks[toks.length - 1];
      // Er rief mich an und sagte: the prefix is not where it can be told from a preposition.
      if (pastVerbs(form).some((inf) => toks.some((x, j) => j > i && x === pastOf(inf)?.particle && /^(und|oder|aber)$/.test(toks[j + 1] ?? '')))) continue;
      const verbs = pastVerbs(form).filter((inf) => {
        const particle = pastOf(inf)?.particle ?? '';
        return side || !particle ? !particle : particle.split(' ').pop() === last;
      });
      // stand … auf: aufstehen; without a particle: stehen. Two verbs with one form (schaffte / schuf …) stay out.
      const whole = verbs.filter((inf) => (pastOf(inf)?.particle ?? '') !== '');
      const pick = whole.length ? whole : verbs;
      if (pick.length !== 1) continue;
      const at = at0 + toks.slice(0, i).join(' ').length + (i ? 1 : 0);
      out.push({ form, inf: pick[0], at });
    }
  }
  return out;
}
