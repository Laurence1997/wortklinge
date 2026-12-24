// The past forms of every verb (1.0.110). Irregular ones come straight from the word list's three forms (LEX_PAST), the
// rest are regular. Never guessed from the ending: vorbereiten is not reiten, verhängen is not hängen, bestellen is not
// stehlen.

import { CONJ } from './verbs';
import { LEX_PAST } from './lexicon';

export type AuxEr = 'hat' | 'ist';

export interface Past {
  /** The ich / er form without the particle: stand, brachte, machte. */
  praet: string;
  /** What stands apart from the verb: auf, wieder her, '' for none. */
  particle: string;
  /** Irregular verbs only: the auxiliaries that are right (the usual one first) and the Partizip II. */
  aux?: AuxEr[];
  pp?: string;
}

/** e before -te: after t / d, and after m / n behind another consonant (rechnete, öffnete, atmete), but not behind
 *  l, r, h, m, n (filmte, lernte, wohnte, stimmte, trennte). */
const NEEDS_E = /(?:[td]|[^aeiouäöülrhmn][mn]|ch[mn])$/;

/** The stem of a regular verb (machen → mach, sammeln → sammel, feiern → feier). */
export const verbStem = (inf: string) => inf.replace(/e?n$/, '');

/** Regular ich / er form of the Präteritum: machte, arbeitete, öffnete, stimmte. */
export function weakPraet(inf: string): string {
  const st = verbStem(inf);
  return `${st}${NEEDS_E.test(st) ? 'ete' : 'te'}`;
}

/** Regular participle ending: gemacht, but gearbeitet, geöffnet. */
export const weakEnd = (inf: string) => (NEEDS_E.test(verbStem(inf)) ? 'et' : 't');

function listed(inf: string): Past | null {
  const row = LEX_PAST[inf];
  if (!row) return null;
  const [praet, aux, pp] = row.split('|');
  const [core, ...particle] = praet.split(' ');
  return { praet: core, particle: particle.join(' '), aux: aux.split('/') as AuxEr[], pp };
}

/** The past of a verb we know (word list or conjugation table), or null. `inf` without sich. */
export function pastOf(inf: string): Past | null {
  const own = listed(inf);
  if (own) return own;
  const c = CONJ[inf];
  if (!c) return null;
  const particle = c.forms.er.split(' ').slice(1).join(' ');
  const core = inf.slice(particle.replace(/ /g, '').length).trim();
  // Two words (spazieren gehen): the verb behind the space has its own row.
  const of = inf.includes(' ') ? listed(core) : null;
  return of ? { ...of, particle, pp: `${particle} ${of.pp}` } : { praet: weakPraet(core), particle };
}

/** Verbs that only look as if they had a prefix (gebeugt, not beugt), and foreign or old ones that take no ge-. */
const REAL_STEM = /^(beugen|beichten|beizen|beuten|entern|geizen|geigen)$/;
const NO_GE = /^(prophezeien|trompeten|interviewen|miauen|posaunen|rumoren|offenbaren|frohlocken|liebkosen|recyceln|relaxen|designen)$/;
/** The stem of bedienen, überraschen, umarmen: a prefix that stays and a verb behind it (bet-, ernt-, bettel- have none). */
const PREFIXED = /^(?:be|ge|ver|er|ent|emp|zer|miss|über|unter|wider|wieder|hinter|voll|durch|um)(?!([bdfgklmnprst])\1)[^aeiouäöüy]*[aeiouäöüy]/;

/** The Partizip II of every verb we can conjugate: irregular ones from the list, the rest by rule (bedient, abgeholt,
 *  probiert, vorbereitet). `inf` without sich. */
export function ppOf(inf: string): string | null {
  const p = pastOf(inf);
  if (!p || p.pp) return p?.pp ?? null;
  const particle = p.particle.replace(/ /g, '');
  const core = inf.slice(particle.length).trim();
  const st = verbStem(core);
  const bare = NO_GE.test(core) || /[aeiouäöüy].*ieren$/.test(core) || (!REAL_STEM.test(core) && PREFIXED.test(st));
  return `${particle}${bare ? '' : 'ge'}${st}${weakEnd(core)}`;
}

/** A second past that is right as well (sandte, gesandt beside sendete, gesendet; buk beside backte): ich / er form and
 *  participle. The list's own forms are the ones shown. */
const SECOND: Record<string, [praet: string, pp: string]> = {
  hängen: ['hängte', 'gehängt'], abhängen: ['hängte', 'abgehängt'], anhängen: ['hing', 'angehangen'],
  senden: ['sandte', 'gesandt'], wenden: ['wandte', 'gewandt'], anwenden: ['wandte', 'angewendet'], abwenden: ['wandte', 'abgewendet'],
  verwenden: ['verwandte', 'verwandt'], entwenden: ['entwandte', 'entwandt'],
  backen: ['buk', 'gebacken'], saugen: ['sog', 'gesogen'], melken: ['melkte', 'gemelkt'], hauen: ['hieb', 'gehauen'],
  wägen: ['wägte', 'gewägt'], wiegen: ['wiegte', 'gewiegt'], schwören: ['schwur', 'geschworen'], scheren: ['schor', 'geschoren'],
  schleifen: ['schleifte', 'geschleift'], schaffen: ['schuf', 'geschaffen'], bewegen: ['bewog', 'bewogen'],
  erschrecken: ['erschrak', 'erschrocken'], winken: ['winkte', 'gewunken'],
};
export const secondPast = (inf: string): { praet: string; pp: string } | null => {
  const x = SECOND[inf];
  return x ? { praet: x[0], pp: x[1] } : null;
};
