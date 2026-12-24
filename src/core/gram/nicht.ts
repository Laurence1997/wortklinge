// nicht 放哪里 (1.0.115): until now the only questions were «einen → keinen» and nicht at the very end. Two more kinds:
//   · found in the word's own examples: a short statement with one nicht, its place chosen among the right one and the two
//     Chinese learners write — in front of the verb (Ich nicht komme.) and at the very end (Das ist teuer nicht.);
//   · by hand (data/grammar/nicht.ts), also as writing: make this sentence negative.

import { NICHT_ITEMS, type NegItem } from '../../data/grammar/nicht';
import type { Many } from './auto';
import { chunks, readClause } from '../order';
import { exampleLines } from './lines';
import type { GramTask } from './task';

const RULE = 'nicht 不能放在变位动词前面。否定整句时往后放，碰到句尾的动词、形容词、地点、介词短语和 gern、oft、immer 就停在它们前面，没有这些才放最后。ein 和不带冠词的名词用 kein。';
/** From here on the negation is also written, not only chosen (先认后写). */
export const NICHT_WRITE_LV = 10;

/** Words that move the meaning of nicht (noch nicht, nicht nur, gar nicht, nicht so …): negAdv and negWord ask those. */
const WITH_NICHT = /(^|\s)(noch|schon|auch|nur|mehr|gar|überhaupt|einmal|sondern|so|immer|sowieso|wieder|sogar|unbedingt|ganz|einfach|bitte)(?=[\s.!])/i;

/** The places nicht could stand in the statement `de`: the sentence without it, and the wrong ones to choose from. */
export function nichtPlaces(de: string): { without: string; wrong: string[] } | null {
  const m = /^([^,;:?!.„“"()–…]+)([.!])$/.exec(de);
  if (!m || / - /.test(de) || WITH_NICHT.test(de)) return null;
  const toks = m[1].split(' ');
  const at = toks.indexOf('nicht');
  if (at < 1 || toks.length < 3 || toks.length > 8 || toks.lastIndexOf('nicht') !== at) return null;
  const rest = toks.filter((_, i) => i !== at);
  // Das ist | teuer: two blocks are read as they are, so the verb gets a block of its own.
  const cs = chunks(rest.join(' '));
  const c = readClause(cs.length === 2 ? [...cs[0].split(' '), cs[1]] : cs);
  if (!c || rest.length < 2) return null;
  // The first part and the verb: Heute kann | ich …; an order starts with the verb.
  const verb = c.units.length || c.tail.length ? c.head.join(' ').split(' ').length - 1 : rest.length - 1;
  if (verb > at - 1 || !/^[a-zäöüß]/.test(rest[verb]) !== (verb === 0)) return null;
  const say = (xs: string[]) => {
    const s = `${xs.join(' ')}${m[2]}`;
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const early = verb === 0 ? ['nicht', rest[0].charAt(0).toLowerCase() + rest[0].slice(1), ...rest.slice(1)] : [...rest.slice(0, verb), 'nicht', ...rest.slice(verb)];
  const wrong = [say(early)];
  const last = c.units[c.units.length - 1];
  if (at < rest.length && (c.tail.length || last?.kind === 'pred')) wrong.push(say([...rest, 'nicht']));
  return { without: say(rest), wrong };
}

/** The nicht of the word's own examples: which place is right? */
export const nichtAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    if (!/ nicht\b/.test(de)) continue;
    const p = nichtPlaces(de);
    if (p) out.push(choice(p.without, de, zh, p.wrong, w.id));
  }
  return out;
};

const choice = (yes: string, no: string, zh: string, wrong: string[], wordId: string): GramTask => ({
  sys: 'nicht',
  prompt: `否定：nicht 放在哪里？ · ${zh}`,
  focus: yes,
  answer: no,
  options: [no, ...wrong],
  tier: 0,
  rule: RULE,
  full: no,
  zh,
  wordId,
});

const BY_WORD = new Map<string, NegItem[]>();
for (const it of NICHT_ITEMS) for (const k of it.keys) BY_WORD.set(k, [...(BY_WORD.get(k) ?? []), it]);

/** «nicht heute» only takes heute back: right as well, but not the plain answer. */
const NARROW = 'nicht 紧跟在动词后面时，常常只否定后面那个词。要否定整句，一般说：';

export const nichtHandAll: Many = (w, level) =>
  (BY_WORD.get(w.de) ?? []).flatMap((it) => {
    const pick = choice(it.yes, it.no, it.zh, it.wrong, w.id);
    if (/\bkein/.test(it.no)) pick.prompt = `否定：用 kein 还是 nicht？ · ${it.zh}`;
    if (level < NICHT_WRITE_LV) return [pick];
    const alts = [...(it.also ?? []), ...narrower(it)];
    return [pick, { ...pick, prompt: `把这句话改成否定，写出整句 · ${it.zh}`, options: undefined, tier: 2 as const, ...(alts.length ? { alts, altNote: it.also ? `你写的也对。这里写的是：${it.no}` : `${NARROW}${it.no}` } : {}) }];
  });

/** Ich komme nicht heute. / Ich habe nicht dich verstanden.: nicht in front of a word in the middle, before its own place. */
function narrower(it: NegItem): string[] {
  const no = it.no.slice(0, -1).split(' ');
  const at = no.indexOf('nicht');
  if (at < 0) return [];
  const rest = no.filter((_, i) => i !== at);
  const c = readClause(chunks(rest.join(' ')));
  if (!c) return [];
  const out: string[] = [];
  let i = c.head.join(' ').split(' ').length;
  for (const u of c.units) {
    if (i >= at) break;
    // (Ich interessiere mich …: mich goes with ich and cannot be taken back alone.)
    const other = u.kind === 'pron' && /^(mich|dich|ihn|uns|euch)$/.test(u.text[0]) && !new RegExp(`\\b${{ mich: 'ich', dich: 'du', uns: 'wir', euch: 'ihr' }[u.text[0]] ?? '-'}\\b`, 'i').test(it.no);
    if (u.kind === 'time' || (u.kind === 'noun' && u.def && !u.subj) || other) out.push(`${[...rest.slice(0, i), 'nicht', ...rest.slice(i)].join(' ')}${it.no.slice(-1)}`);
    i += u.text[0].split(' ').length;
  }
  return out;
}
