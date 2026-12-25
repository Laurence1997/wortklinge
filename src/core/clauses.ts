// Two clauses, more than one right way to write them (1.0.115). A sentence task that knows only its own answer calls
// «Weil ich krank bin, bleibe ich zu Hause.» and «Ich kaufe Äpfel und Bananen.» wrong. From the two sentences or from
// the one answer this lists the others a teacher would accept:
//   · the side clause in front, the verb right behind it (Wenn du Zeit hast, komme ich mit.), and back again;
//   · und / oder / aber without what both halves share (Ich habe Hunger, aber kein Geld.).
// Whatever can't be read for sure adds nothing: the task's own answer always counts.

import { finiteSet, nounOf } from './finite';
import { normalize } from './grading';
import { chunks, goodOrders, readClause } from './order';

const SUBS = 'weil|wenn|obwohl|da|als|bevor|nachdem|damit|während|sobald|falls|solange|bis|seit|seitdem|dass|ob|sodass';
const PRON = /^(ich|du|er|sie|es|wir|ihr|man|das|sie)$/i;
const NAMES = /^(Tom|Maria|Lina|Anna|Lena|Peter|Paul|Max|Emma|Lisa|Julia|Berlin|Köln|Hamburg|Wien|Deutschland|Sie|Ihnen)$/;

const SAYS = /^(weiß|weißt|wissen|wisst|wusste\w*|glaub\w*|denk\w*|dachte\w*|hoff\w*|sag\w*|find\w*|fand\w*|vermut\w*|mein(e|t|st|en|te)|hör\w*|seh\w*|sieht|sah\w*|versteh\w*|bezweifl\w*|versprech\w*|versprich\w*|behaupt\w*|erzähl\w*|möchte\w*|merk\w*|spür\w*|fühl\w*)$/;

const key = (v: string) => normalize(v).replace(/\s+/g, ' ').trim();
const strip = (s: string) => s.trim().replace(/[.!?]$/, '');
/** The first word small again, unless it is a noun, a name or Sie (Sie kommt: small, that is she). */
export const small = (s: string, verb = '') => {
  const w = s.split(' ')[0];
  if (w === 'Morgen') return `m${s.slice(1)}`; // Morgen früh …: the noun would have its article
  const v = verb || (s.split(' ')[1] ?? '');
  if ((w === 'Sie' && /[a-zäöüß]$/.test(v) && (!/(n|sind)$/.test(v) || /^(kann|begann|gewann)$/.test(v))) || /^Ihr(e|en|em|er|es)?$/.test(w)) return s[0].toLowerCase() + s.slice(1);
  return NAMES.test(w) || (nounOf(w) && !/^(der|die|das|mein|dein|sein|ihr|ein)/i.test(w)) ? s : s[0].toLowerCase() + s.slice(1);
};
export const big = (s: string) => s[0].toUpperCase() + s.slice(1);

interface Parts {
  /** What stands before the verb, the verb, the rest. */
  front: string;
  verb: string;
  rest: string;
  /** The front is the subject (Wir nehmen ein Taxi), not a time or a place. */
  subject: boolean;
  /** Verb first: a question or an imperative. */
  asks: boolean;
}

/** What stands behind the verb can only be the subject: Das hier habe ich gebaut, Morgen besuchen wir …, Das habt ihr …. */
const SUBJ_BEHIND = /^\S+ (ich|du|er|wir|man)$|^(seid|habt|könnt|müsst|wollt|sollt|dürft|werdet|möchtet|wart|hattet) ihr$/;

/** A main clause cut at its verb; null when the verb can't be found. */
export function cutMain(sentence: string): Parts | null {
  const s = strip(sentence);
  const cs = chunks(s);
  if (cs.length < 2) return null;
  const c = readClause(cs, true, /\?\s*$/.test(sentence));
  const words = s.split(' ');
  if (!c || !c.head.length) return null;
  const head = cs.length <= 2 ? cs.slice(0, 2).join(' ').split(' ') : c.head.join(' ').split(' ');
  if (cs.length <= 2 && !PRON.test(words[0]) && !(cs[0].split(' ').length > 1)) return null;
  // Ruf mich an, Möchtest du …: the verb opens the clause.
  if (head.length === 1) return { front: '', verb: words[0], rest: words.slice(1).join(' '), subject: false, asks: true };
  const first = cs[0].split(' ');
  const at = cs.length > 2 ? head.length - 1 : first.length > 1 && finiteSet().has(first[first.length - 1]) ? first.length - 1 : first.length;
  const front = words.slice(0, at).join(' ');
  const subject = !SUBJ_BEHIND.test(words.slice(at, at + 2).join(' ')) && (PRON.test(front) || /^(der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|dieser|diese|dieses|alle|viele|mehr|einige|wenige|zwei|drei) /i.test(front) || NAMES.test(front) || (!front.includes(' ') && !!nounOf(front)));
  return { front, verb: words[at], rest: words.slice(at + 1).join(' '), subject, asks: false };
}

const join = (...xs: string[]) => xs.filter(Boolean).join(' ');

/** The main clause as it stands behind a side clause: nehmen wir ein Taxi. */
export function turned(main: string): string | null {
  const p = cutMain(main);
  if (!p) return null;
  if (p.asks) return main[0].toLowerCase() + strip(main).slice(1);
  if (p.subject) return join(p.verb, small(p.front, p.verb), p.rest);
  // Heute bleibe ich zu Hause → bleibe ich heute zu Hause
  const [subj, ...rest] = p.rest.split(' ');
  return /^(ich|du|er|sie|es|wir|ihr|man|Sie)$/.test(subj) ? join(p.verb, subj, small(p.front), ...rest) : null;
}

/** …, weil ich krank bin. ⇄ Weil ich krank bin, … : the other order of the two clauses, or null. */
export function swapClauses(sentence: string): string | null {
  const end = /[!?]$/.exec(sentence.trim())?.[0] ?? '.';
  const s = strip(sentence);
  const back = new RegExp(`^([^,]+), (${SUBS}) ([^,]+)$`).exec(s);
  if (back) {
    const [, main, conj, sub] = back;
    if (/^(wer|was|wen|wem|wo|wohin|woher|wie|warum|wann|welche[rsnm]?|wieso|an welche[rmn]|mit wem|worauf|worüber)\b/i.test(main) || /\bso\b/.test(main) || (conj === 'als' && (finiteSet().has(sub.split(' ')[0]) || /^ob\b/.test(sub) || /(er|mehr|weniger|anders|aus)$/.test(main)))) return null;
    // Es ist schade, dass du gehst. → Dass du gehst, ist schade. Otherwise only what one says, knows, thinks: a dass-clause
    // behind an adjective stays where it is (Ich bin froh, dass …).
    const es = conj === 'dass' && /^Es ([a-zäöüß]+ .+)$/.exec(main);
    const p = conj === 'dass' && !es ? cutMain(main) : null;
    if (conj === 'dass' && (end === '?' || (!es && (!p || !SAYS.test(p.verb))) || / es /.test(` ${main.slice(3)} `))) return null;
    const t = es ? es[1] : conj === 'ob' ? null : turned(main);
    return t ? `${big(conj)} ${sub}, ${t}${end}` : null;
  }
  const front = new RegExp(`^(${SUBS}) ([^,]+), ([^,]+)$`, 'i').exec(s);
  if (front && front[1] !== 'dass') {
    const [verb, ...rest] = front[3].split(' ');
    if (/^(so|dann)$/.test(verb) || end === '?') return null;
    // The subject: a pronoun, or article + noun (nehmen die Kinder den Bus).
    const n = /^(ich|du|er|sie|es|wir|ihr|man|Sie)$/.test(rest[0] ?? '') || nounOf(rest[0] ?? '') || (rest[0] === 'das' && !rest.slice(1, 4).some((x) => /^[A-ZÄÖÜ]/.test(x))) ? 1 : /^(der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|viele|alle)$/.test(rest[0] ?? '') ? rest.findIndex((x) => /^[A-ZÄÖÜ]/.test(x)) + 1 : 0;
    return n > 0 ? `${big(join(...rest.slice(0, n), verb, ...rest.slice(n)))}, ${front[1].toLowerCase()} ${front[2]}${end}` : null;
  }
  return null;
}

/** und / oder / aber: every way to leave out what the second half shares with the first. */
export function joinedWays(a: string, b: string, conj: 'und' | 'oder' | 'aber'): string[] {
  const end = /\?$/.test(b.trim()) ? '?' : '.';
  const A = strip(a), B = strip(b);
  const comma = conj === 'aber' ? ',' : '';
  const out = [`${A}${comma} ${conj} ${small(B)}${end}`];
  const p = cutMain(a), q = cutMain(b);
  if (!p || !q) return out;
  const add = (tail: string) => tail && out.push(`${A}${comma} ${conj} ${tail}${end}`);
  if (p.asks && q.asks) {
    // Möchtest du einen Kaffee oder möchtest du ein Wasser? → … oder ein Wasser?
    const [s1, ...r1] = p.rest.split(' '), [s2, ...r2] = q.rest.split(' ');
    if (p.verb.toLowerCase() === q.verb.toLowerCase() && s1 === s2 && r1.length && r2.length) add(r2.join(' '));
    else if (s1 === s2 && r2.length) add(join(small(q.verb), ...r2));
    return out;
  }
  if (p.asks || q.asks || !p.subject || !q.subject) return out;
  const same = p.front.toLowerCase() === q.front.toLowerCase() || (/^(er|sie|es)$/i.test(q.front) && !PRON.test(p.front) && fits(p.front, q.front));
  const verb = p.verb === q.verb;
  if (same) {
    add(join(q.verb, q.rest)); // und esse ein Brot
    if (verb) add(q.rest); // und Bananen, aber kein Geld
  } else if (verb && !/^es$/i.test(p.front)) add(join(small(q.front), q.rest)); // und meine Schwester in Wien
  // …, er ist aber zu teuer.
  if (conj === 'aber') out.push(`${A}, ${join(small(q.front), q.verb, 'aber', q.rest)}${end}`);
  return out;
}

/** Der Kuchen … Er: the pronoun of that noun. */
function fits(noun: string, pron: string): boolean {
  const n = nounOf(noun.split(' ').pop()!);
  return !!n && n.g.has(({ er: 'm', sie: 'f', es: 'n' } as const)[pron.toLowerCase() as 'er' | 'sie' | 'es']);
}

/** The same words with another part in front: Ich gehe heute ins Kino. ⇄ Heute gehe ich ins Kino. One clause only. */
export function otherFronts(sentence: string): string[] {
  const s = strip(sentence);
  if (/[,;:.!?]/.test(s) || /[?!]\s*$/.test(sentence)) return [];
  const p = cutMain(sentence);
  const c = readClause(chunks(s), true, false);
  const tail = c?.tail.join(' ') ?? '';
  // Er hat vergessen dem Hund Futter zu geben.: two clauses without their comma.
  if (!p || p.asks || !c || !c.units.length || (/\bzu\b/.test(tail) && !/^zu (tun|sehen|hören)$/.test(tail))) return [];
  const us = c.units.map((u) => ({ t: u.text[0], u }));
  const pronoun = (x: { u: { kind: string } }) => x.u.kind === 'pron';
  const out: string[] = [];
  if (p.subject) {
    us.forEach((x, i) => {
      if (!/^(time|adv|prep|goal|noun|none)$/.test(x.u.kind) || x.u.nom || x.u.comp || /^(bitte|etwas|nichts|niemand)|\bsich$/.test(x.t)) return;
      const rest = us.filter((_, j) => j !== i);
      const prons = rest.filter(pronoun), others = rest.filter((y) => !pronoun(y));
      const subj = small(p.front, p.verb);
      const put = (...xs: string[]) => out.push(`${big(x.t)} ${join(p.verb, ...xs, ...others.map((y) => y.t), tail)}.`);
      put(subj, ...prons.map((y) => y.t));
      // Heute hat mich der Chef angerufen. beside hat der Chef mich
      if (prons.length && !PRON.test(p.front)) put(...prons.map((y) => y.t), subj);
    });
    return out;
  }
  // Heute gehe ich ins Kino. → Ich gehe heute ins Kino.
  const at = us.findIndex((x) => x.u.subj || (pronoun(x) && /^(ich|du|er|sie|es|wir|ihr|man|Sie)$/.test(x.t)));
  if (at < 0) return out;
  const rest = us.filter((_, j) => j !== at);
  const prons = rest.filter(pronoun), others = rest.filter((y) => !pronoun(y));
  out.push(`${big(us[at].t)} ${join(p.verb, ...prons.map((y) => y.t), small(p.front), ...others.map((y) => y.t), tail)}.`);
  return out;
}

/** The sentence in every order a teacher would accept: another part in front, the side clause first, the blocks of the
 *  middle swapped (order.ts). `front`: what opens it has to stay (改写「把 heute 放到句首」). */
export function ways(answer: string, front = true): string[] {
  const forms = [answer, ...(front ? otherFronts(answer) : [])];
  const swap = front ? swapClauses(answer) : null;
  if (swap) forms.push(swap);
  const out = new Map<string, string>();
  for (const f of forms.flatMap((x) => [x, ...(goodOrders(x) ?? []).slice(1).map((o) => o + (/[.!?]$/.exec(x.trim())?.[0] ?? ''))])) if (!out.has(key(f))) out.set(key(f), f);
  return [...out.values()];
}

const kept = new Map<string, Set<string>>();
/** Is this the same sentence in another order a teacher would accept? */
export function sameWords(input: string, answer: string): boolean {
  let all = kept.get(answer);
  if (!all) {
    all = new Set(ways(answer).map(key));
    if (kept.size > 500) kept.clear();
    kept.set(answer, all);
  }
  return all.has(key(input));
}

/** A phrase put into a main clause wherever it may stand: in front (then the verb follows), behind the verb and the
 *  pronouns, between two blocks, at the end. `main`: the clause without it, subject first (Er rief sofort an). */
export function withPhrase(phrase: string, main: string): string[] {
  const t = turned(main);
  const cs = chunks(strip(main));
  const verb = cs.findIndex((c) => finiteSet().has(c.split(' ').pop()!.toLowerCase()));
  const out = t ? [`${big(phrase)} ${t}.`] : [];
  for (let i = Math.max(1, verb + 1); i <= cs.length; i++) if (!/^(ich|du|er|sie|es|wir|ihr|man|Sie|mich|dich|uns)$/.test(cs[i] ?? '')) out.push(`${[...cs.slice(0, i), small(phrase), ...cs.slice(i)].join(' ')}.`);
  return out;
}
