// The imperative of every verb we know (1.0.115): Lies!, Lest!, Lesen Sie! From the present-tense table, by the rules:
//   du  – the stem (Mach!, Komm!); e → i / ie stays (Gib!, Lies!), a → ä does not (Fahr!, Lauf!); -e where it can't be
//         left out (Warte!, Öffne!, Entschuldige!, Sammle!), elsewhere both are right (Bring! / Bringe!)
//   ihr – the ihr form without ihr (Kommt!, Lest!)
//   Sie – the infinitive with Sie behind it (Kommen Sie!)

import { verbStem } from '../../data/past';
import { CONJ } from '../../data/verbs';

export type Whom = 'du' | 'ihr' | 'Sie';

export interface Imperative {
  /** The right forms without the particle, the one to show first. */
  forms: string[];
  /** What goes to the end: Ruf … an! */
  particle: string;
}

const ODD: Record<string, Record<Whom, string[]>> = {
  sein: { du: ['sei'], ihr: ['seid'], Sie: ['seien'] },
  haben: { du: ['hab', 'habe'], ihr: ['habt'], Sie: ['haben'] },
  werden: { du: ['werde'], ihr: ['werdet'], Sie: ['werden'] },
  wissen: { du: ['wisse'], ihr: ['wisst'], Sie: ['wissen'] },
  tun: { du: ['tu', 'tue'], ihr: ['tut'], Sie: ['tun'] },
  halten: { du: ['halt', 'halte'], ihr: ['haltet'], Sie: ['halten'] },
};
/** Nobody is told to do these. */
const NONE = /^(können|müssen|dürfen|sollen|wollen|mögen)$/;
/** The -e can't go: after t / d, after m / n behind another consonant (rechne, atme, but lern, film, wohn), after -ig (erledige, but zeig). */
const KEEPS_E = /(?:[td]|[^aeiouäöülrhmn][mn]|ch[mn]|[^e]ig)$/;

export function imperative(inf: string, whom: Whom): Imperative | null {
  const c = CONJ[inf];
  if (!c || inf.includes(' ')) return null;
  const [er, ...rest] = c.forms.er.split(' ');
  const particle = rest.join(' ');
  const core = inf.slice(particle.replace(/ /g, '').length);
  if (NONE.test(core)) return null;
  if (ODD[core]) return { forms: ODD[core][whom], particle };
  if (whom === 'Sie') return { forms: [core], particle };
  if (whom === 'ihr') return { forms: [c.forms.ihr.split(' ')[0]], particle };
  const stem = verbStem(core);
  let n = 0;
  while (n < stem.length && stem[n] === er[n]) n++;
  // nehmen – nimmt, lesen – liest, erlöschen – erlischt; treten – tritt and gelten – gilt have no t to lose.
  if (/[eö]/.test(stem[n] ?? '') && er[n] === 'i') return { forms: [/t$/.test(stem) ? er : er.replace(/t$/, '')], particle };
  if (/[^aeiouäöü]el$/.test(stem)) return { forms: [stem.replace(/el$/, 'le'), `${stem}e`, stem], particle };
  if (/er$/.test(stem) && core.endsWith('ern')) return { forms: [`${stem}e`, stem.replace(/er$/, 're'), stem], particle };
  return { forms: KEEPS_E.test(stem) ? [`${stem}e`] : [stem, `${stem}e`], particle };
}
