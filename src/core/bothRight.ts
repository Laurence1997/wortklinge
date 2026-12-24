// 两种都对 (1.0.111): some nouns have two articles (der / das Laptop, der / die Bekannte) or two plurals (Risiken /
// Risikos), and some adjectives exist only with an ending (letzte, nächste, andere). The word list shows one form first;
// whatever else a dictionary calls right counts in every answer.
import type { Article, Word } from './types';

/** Every article that is right for a noun, the one we show first: [der, das] for Laptop. */
export const articlesOf = (w: Pick<Word, 'art' | 'art2'>): Article[] => (w.art ? [w.art, ...(w.art2 ?? [])] : []);

/** Every plural that is right, the one we show first: [Risiken, Risikos]; none for a noun without one. */
export const pluralsOf = (w: Pick<Word, 'pl' | 'pl2'>): string[] => (w.pl && w.pl !== '-' ? [w.pl, ...(w.pl2 ?? [])] : []);

const GENDER: Record<Article, 'm' | 'f' | 'n'> = { der: 'm', die: 'f', das: 'n' };
/** Every gender a noun can have in the singular, the one we show first. */
export const gendersOf = (w: Pick<Word, 'art' | 'art2'>): Array<'m' | 'f' | 'n'> => articlesOf(w).map((a) => GENDER[a]);

/** der / die Bekannte, Verletzte: an adjective used as a noun, with an adjective's endings (ein Bekannter, zwei Bekannte).
 *  der Beamte too, though the woman is die Beamtin. */
export const likeAdjective = (w: Pick<Word, 'art' | 'art2' | 'cat' | 'de'>): boolean =>
  w.cat === 'person' && w.de.endsWith('e') && articlesOf(w).includes('der') && (articlesOf(w).includes('die') || w.de.toLowerCase().endsWith('beamte'));

/** What to say when one of two right articles was used (or missed): 「der / das Laptop 两种都对」. */
export function bothArticles(w: Pick<Word, 'art' | 'art2' | 'de' | 'cat'>): string {
  if (!w.art2?.length) return '';
  // der / die Bekannte: not a choice of taste, it says who is meant.
  if (likeAdjective(w)) return `说男的用 der ${w.de}，说女的用 die ${w.de}`;
  return `${articlesOf(w).join(' / ')} ${w.de} 都对`;
}

/** What to say when one of two right plurals was used: 「复数 die Risiken / Risikos 都对」. */
export const bothPlurals = (w: Pick<Word, 'pl' | 'pl2'>): string => (w.pl2?.length ? `复数 die ${pluralsOf(w).join(' / ')} 都对` : '');

/** The noun with each of its other right forms alone (das Laptop; die Risikos), for judges that know one article and one
 *  plural. */
export const variantsOf = (w: Word): Word[] => [...(w.art2 ?? []).map((art) => ({ ...w, art, art2: undefined })), ...(w.pl2 ?? []).map((pl) => ({ ...w, pl, pl2: undefined }))];

/** Adjectives that never stand without an ending: the list writes them with -e, like a dictionary, and an answer may
 *  carry any ending (der letzte, ein letzter, am letzten). */
export const ENDING_ONLY = new Set(['andere', 'letzte', 'nächste', 'meiste', 'obere', 'innere', 'mittlere', 'vordere', 'mindeste', 'vorletzte', 'linke']);

/** Is `typed` (normalized) such an adjective, or an ordinal number (zweite), with another ending or bare? */
export function anyEnding(typed: string, w: Pick<Word, 'de' | 'pos'>, norm: (x: string) => string): boolean {
  if (!(w.pos === 'adj' && ENDING_ONLY.has(w.de)) && !(w.pos === 'num' && /te$/.test(w.de))) return false;
  const stem = norm(w.de).replace(/e$/, '');
  return typed.startsWith(stem) && /^(|e|er|es|en|em)$/.test(typed.slice(stem.length)) && (w.pos === 'adj' || typed !== stem);
}
