// 一场里的出题顺序 (Lucas 2026-12-25; 游戏设计「总规则 · 一场里的出题顺序」). A fight keeps what it has asked and shown;
// a question comes next only when it keeps all four rules:
//   1 a word monster asks its own word and the grammar of its own sentences (gram/hook.ts gramOwn), nothing of another word;
//   2 what was answered right is not asked again: the same question, or the same form to write;
//   3 an answer that stands on the last result page is not asked next;
//   4 the next question is never easier: write the word → its other forms → sentences and grammar.
// With nothing new left, the right answer kills. test/askOrder.test.ts plays every kind of monster against the four;
// the exceptions kept on purpose are listed in the design doc (and at the top of that test).

import type { Battle, Question } from './combat';
import { normalize } from './grading';
import { EXAMPLES, parse, slotCase, pluralSlot, type Case } from './cloze';
import type { Move, Word } from './types';
import { fullForm, genderOf, hasArticleQuestion } from '../data/words';
import { PERFEKT, type Aux } from '../data/perfekt';

/** 0 choose · 1 write the word · 2 another form of it · 3 a sentence, or the grammar of one of its sentences. */
export type Layer = 0 | 1 | 2 | 3;

export interface Asked {
  /** The same question has the same key. */
  k: string;
  /** The form it wanted written (formOf). */
  f?: string;
  /** What was answered, and the sentence it stands in (both as flat() gives them). */
  a?: string;
  line?: string;
  /** null: a special monster's own question, or a move the player chose. */
  lv: Layer | null;
  ok: boolean;
  /** A whole sentence let through with a slip somewhere in it. */
  slip?: boolean;
}

/** Text as the rules compare it. */
export const flat = (x: string | undefined): string => normalize(x ?? '').replace(/\s+/g, ' ').trim();

/** Which question this is, whatever order its options or blocks stand in. */
export function askKey(q: Question): string {
  if (q.chain) return `chain|${flat(q.answer)}`;
  const g = q.gram;
  if (g) return `gram|${g.sys}|${g.nq ?? flat(g.lock ? `${g.lock.i} ${g.focus}` : g.full ?? g.focus)}|${flat(g.answer)}`;
  if (q.echo) return `echo|${flat(q.echo.target)}`;
  if (q.type === 'saying') return 'saying';
  if (q.write === 'order') return `order|${flat(q.answer)}`;
  if (q.write === 'slot') return `slot|${q.slot?.pattern ?? ''}`;
  if (q.write === 'compose') return 'compose';
  if (q.type === 'sentence') return `whole|${flat(q.answer)}`;
  if (q.type === 'conj') return `conj|${q.person ?? ''}`;
  if (q.pat) return `${q.options ? 'pick' : 'pat'}|${flat(q.full)}`;
  // (___! → Gute Besserung: the gap is all of it, the same as writing it from the Chinese.)
  if (q.type === 'cloze') return !q.options && flat(q.full) === flat(q.answer) ? 'typed' : `${q.options ? 'pick' : 'gap'}|${flat(q.full)}|${flat(q.answer)}`;
  if (q.type === 'pickDe') return q.listen ? 'listenDe' : 'pickDe';
  if (q.full && (q.type === 'pickZh' || q.type === 'steady')) return `hear|${flat(q.listen ?? q.full)}`;
  if (q.scrambled) return 'scrambled';
  if (q.pool) return `skill|${q.pool}`;
  return q.type;
}

/** Without its marks: Gibt es einen Rabatt? */
const letters = (x: string): string => flat(x.replace(/[^\p{L}\p{N}]+/gu, ' '));

// ---- the form a question wants written ---------------------------------------------------------------

const DEF: Record<'m' | 'f' | 'n' | 'pl', Record<Case | 'gen', string>> = {
  m: { nom: 'der', acc: 'den', dat: 'dem', gen: 'des' },
  f: { nom: 'die', acc: 'die', dat: 'der', gen: 'der' },
  n: { nom: 'das', acc: 'das', dat: 'dem', gen: 'des' },
  pl: { nom: 'die', acc: 'die', dat: 'den', gen: 'der' },
};

/** The form a noun's slot shows, with the definite article: einen Raum and den Raum are one form, as are die Tasse as
 *  subject and as object (the same letters to write). A slot that shows no case keeps its own text (zwei Tassen). */
export function nounForm(w: Word, p: { before: string; blank: string; after: string }): string {
  const toks = p.blank.trim().split(/\s+/);
  const plural = !w.plOnly && pluralSlot(w, p);
  // Possessives decline like (k)ein: meinen Raum → keinen.
  const det = toks[0].toLowerCase().replace(/^(mein|dein|sein|ihr|unser|eur|euer|kein|ein)/, plural || w.plOnly ? 'kein' : 'ein');
  const c = toks.length > 1 ? slotCase(w, { ...p, blank: [det, ...toks.slice(1)].join(' ') }) : null;
  const g = plural ? 'pl' : genderOf(w);
  return flat(c && g ? `${DEF[g][c]} ${toks[toks.length - 1]}` : p.blank);
}

/** The other half of a 接句怪's sentence when it is only the word itself (… zwanzig / Kilometer. Gibt es einen Rabatt?). */
function sayForm(w: Word, say: { a: string; b: string }): string | undefined {
  if (letters(say.b) === letters(w.de)) return flat(w.de);
  const toks = say.b.replace(/[.,!?…]+$/, '').trim().split(/\s+/);
  if (!hasArticleQuestion(w)) return toks.length === 1 ? flat(toks[0]) : undefined;
  const noun = flat(toks[toks.length - 1]);
  if (toks.length > 2 || (noun !== flat(w.de) && noun !== flat(w.pl))) return undefined;
  return nounForm(w, { before: `${say.a} `, blank: toks.join(' '), after: '' });
}

/** What is typed: the answer, or only the blank of a frame that stands on the paper (Was hast du? Ich habe ___.). */
export function typedOf(q: Question): string | undefined {
  if (q.write !== 'slot' || !q.slot || !q.answer) return q.answer;
  const [before, after = ''] = q.slot.frame.split('___');
  return q.answer.slice(before.length, q.answer.length - after.length).trim();
}

/** A person form of a separable verb without its prefix, as the gaps of its sentences ask it: siehst aus, siehst … aus →
 *  siehst (Du ___ heute müde aus.). `f` as flat() gives it. */
export function bareForm(w: Word, f: string): string {
  const i = f.indexOf(' '), rest = f.slice(i + 1).replace(/ /g, ''), verb = flat(w.de).replace(/^sich /, '');
  return w.pos === 'v' && i > 0 && rest !== verb && verb.startsWith(rest) ? f.slice(0, i) : f;
}

/** The form this question wants written, or undefined when it asks for something else (a choice, a whole sentence). A
 *  typed grammar answer counts as written too: Bitte wenden Sie … is not asked after wenden. */
export function formOf(w: Word, q: Question): string | undefined {
  if (q.type === 'saying') return q.say && sayForm(w, q.say);
  if (q.write === 'slot' && q.slot) return nounForm(w, { before: q.slot.frame.split('___')[0], blank: typedOf(q)!, after: '.' });
  if (q.gram) return q.options || q.gram.sys === 'notice' ? undefined : gramForm(w, q);
  if (q.options || !q.answer || q.write || q.echo || q.combo || q.split || q.pool === 'colloc' || q.type === 'storm') return undefined;
  if (q.pat) return q.type === 'cloze' ? 'pat' : undefined; // the key words are the same in all its sentences
  if (q.type === 'plural') return flat(`die ${q.answer}`);
  if (q.type === 'conj') return bareForm(w, flat(q.answer));
  if (q.type !== 'typed' && q.type !== 'cloze' && q.type !== 'steady') return undefined;
  if (q.pron) return `pron ${flat(q.answer)}`;
  return hasArticleQuestion(w) ? nounForm(w, slotOf(q, q.answer)) : flat(q.answer);
}

/** The slot of a question with a gap (只听: of the sentence that is heard). */
function slotOf(q: Question, blank: string): { before: string; blank: string; after: string } {
  const [before, after] = q.byEar ? q.listen!.split('… mmh …') : (q.type === 'cloze' || q.gram) && q.focus.includes('___') ? q.focus.split('\n')[0].split('___') : ['', ''];
  return { before, blank, after: after ?? '' };
}

/** The forms written into the boxes of 墨水风暴: der Raum, die Räume, (Ich suche) den Raum; freut sich and freut, hat gekauft
 *  and gekauft. */
export function stormWrote(w: Word, forms: Array<{ label: string; answer: string }>): string[] {
  return forms.flatMap(({ label, answer }) => {
    if (!hasArticleQuestion(w)) return [...new Set([flat(answer), flat(answer.replace(/(^| )(hat|ist|sich|dich|dir)(?= |$)/g, ' '))].flatMap((x) => [x, bareForm(w, x)]))].filter(Boolean);
    const [before, after] = label.includes('___') ? label.replace(/^[^A-Za-zÄÖÜäöü]*：/, '').split('___') : ['', ''];
    return [nounForm(w, { before, blank: answer, after: after.replace(/（.*$/, '') })];
  });
}

/** A grammar answer that is the monster's own noun counts like the noun (Geben Sie mir bitte einen Koffer after den Koffer). */
function gramForm(w: Word, q: Question): string {
  const a = q.gram!.answer, toks = flat(a).split(' ');
  return hasArticleQuestion(w) && toks.length > 1 && [flat(w.de), flat(w.pl)].includes(toks[toks.length - 1]) ? nounForm(w, slotOf(q, a)) : bareForm(w, flat(a));
}

/** The form its word has in a sentence that was written whole (Ich brauche einen Raum. → der Raum in the fourth case). */
export function formInLine(w: Word, line: string | undefined): string | undefined {
  if (!line) return undefined;
  const noun = hasArticleQuestion(w);
  for (const x of EXAMPLES[w.id] ?? []) {
    const p = parse(x);
    if (p && flat(p.before + p.blank + p.after) === flat(line)) return noun ? nounForm(w, p) : flat(p.blank);
  }
  // A frame: the word in front of the noun is its article.
  const at = noun ? line.indexOf(` ${w.de}`) : -1;
  if (at < 0) return undefined;
  const from = line.lastIndexOf(' ', at - 1) + 1, to = at + 1 + w.de.length;
  return nounForm(w, { before: line.slice(0, from), blank: line.slice(from, to), after: line.slice(to) });
}

/** Its own word was answered right in this fight: written, or said aloud (a never-written word has to be written). */
export const ownDone = (b: Battle): boolean => !!b.wrote || !!b.saidOwn;

/** zwei Räume, Räume alone and den Räumen have die Räume in them. */
export function hasPlural(w: Word, form: string | undefined): boolean {
  if (!form || !w.pl || w.pl === '-' || w.plOnly || w.pl === w.de) return false;
  const noun = flat(form).split(' ').pop();
  return noun === flat(w.pl) || (flat(form).startsWith('den ') && noun === flat(`${w.pl}n`));
}

/** Every form of its word that counts as written in this fight: what was written right, without its article too, and
 *  with any form of it the word as the list has it. */
export function written(b: Battle): Set<string> {
  const out = new Set<string>();
  for (const a of b.asks ?? []) {
    if (!a.ok || !a.f) continue;
    out.add(a.f);
    if (hasArticleQuestion(b.word)) out.add(a.f.replace(/^(der|die|das|den|dem|des) /, ''));
    if (hasPlural(b.word, a.f)) out.add(flat(`die ${b.word.pl}`)).add(flat(b.word.pl));
  }
  if (ownDone(b)) for (const x of [fullForm(b.word), b.word.de]) out.add(flat(x));
  return out;
}

const AUX: Record<Aux, Set<string>> = {
  haben: new Set('habe hast hat haben habt hatte hattest hatten hattet'.split(' ')),
  sein: new Set('bin bist ist sind seid war warst waren wart'.split(' ')),
};

/** Das Gespräch ist gut verlaufen: the text has the participle and its haben / sein, the choice a 完成时怪 asks for. */
export function auxShown(w: Word, text: string | undefined): boolean {
  const e = PERFEKT[w.de];
  const t = flat(text);
  return !!e && ` ${t} `.includes(` ${flat(e.pp)} `) && t.split(' ').some((x) => AUX[e.aux].has(x));
}

/** Grammars that only their own monster asks. */
const OWN_KIND = new Set(['notice', 'listen', 'blind', 'struct']);

/** The layer of a question at the time it is asked. null: a special monster's own question, a move the player chose, what
 *  only stands between two tries at the same question. */
export function layerOf(b: Battle, q: Question, move: Move): Layer | null {
  if (move === 'skill' || move === 'sentence' || q.pool || q.chain || q.combo || b.phrase || b.letterMon || b.tutorial === 'loss') return null;
  if (q.echo || q.type === 'pickZh') return null;
  if (q.gram) return OWN_KIND.has(q.gram.sys) || q.gram.special || b.gramDungeon || (b.mirror && q.gram.sys === 'mirror') ? null : 3;
  if (q.write || q.type === 'saying' || q.type === 'sentence') return 3;
  if (q.options) return 0;
  if (q.type === 'plural') return b.pluralMon ? 1 : 2;
  return ownDone(b) || q.type === 'conj' || q.pron ? 2 : 1;
}

// ---- the four rules ----------------------------------------------------------------------------------

/** The last answer of this fight, or undefined before the first one. */
export const lastAsk = (b: Battle): Asked | undefined => b.asks?.[b.asks.length - 1];
export const askedRight = (b: Battle, k: string): boolean => (b.asks ?? []).some((a) => a.ok && a.k === k);

/** The easiest layer the next question may stand on: once the word is written only its other forms and sentences come,
 *  after a right sentence only sentences; a miss lets it go down one step (never back to the written word). */
export function floorOf(b: Battle): Layer {
  if (!ownDone(b)) return 0;
  const done = (b.asks ?? []).some((a) => a.ok && a.lv === 3);
  return done && lastAsk(b)?.ok ? 3 : 2;
}

/** Not the question just asked, nor one answered right in this fight. */
export function newAsk(b: Battle, q: Question): boolean {
  const k = askKey(q);
  return lastAsk(b)?.k !== k && !askedRight(b, k);
}

/** The whole sentence of a question (只听 reads it aloud without its word). */
export const lineOf = (q: Question): string => flat((q.byEar ? undefined : q.listen) ?? q.full ?? q.gram?.full ?? (q.write === 'order' || q.type === 'sentence' ? q.answer : undefined));

/** These words stand in the text one after the other (both as flat() gives them). */
const holds = (text: string, part: string): boolean => ` ${text} `.includes(` ${part} `);

/** The answer of a grammar gap between its neighbours: Ein ___ Wasser, bitte. → ein glas wasser; where a sentence begins or
 *  ends with it, beside the one it has: ___ Abend lese ich. → am abend. */
function spotOf(q: Question): string {
  const [before, after, more] = q.gram?.answer ? q.gram.focus.replace(/（[^）]*）/g, '').split(/_{3,}/) : [];
  if (before === undefined || after === undefined || more !== undefined) return '';
  const a = /[.?!:–—]\s*$/.test(before) ? '' : flat(before).split(' ').pop(), z = /^\s*[.?!]/.test(after) ? '' : flat(after).split(' ')[0];
  return a || z ? `${a} ${flat(q.answer)} ${z}`.trim() : '';
}

/** This sentence was an answer as a whole in this fight: its blocks put in order, nicht put in its place, all of it
 *  written. Nothing of it is asked again, nor a shorter sentence that stands in it (Ich komme auch mit. → Ich komme auch.). */
export const lineDone = (b: Battle, full: string): boolean =>
  full.includes(' ') && (b.asks ?? []).some((a) => a.ok && /^(order|whole|gram)\|/.test(a.k) && holds(a.k.slice(a.k.lastIndexOf('|') + 1), full));

/** hin or her for a verb that was just written with it (hinsetzen → Du kannst dich ___ setzen). */
const ownPrefix = (b: Battle, q: Question): boolean => q.gram?.sys === 'hinHer' && ownDone(b) && flat(b.word.de).startsWith(flat(q.answer));

/** What goes into this gap was written already: the same sentence had it in its gap (Er kann sich ___ kaufen. → kein Auto,
 *  then ___ Auto), or it was written with the word that stands behind the gap (das Salz → Kannst du mir ___ Salz geben?). */
function filled(b: Battle, q: Question): boolean {
  const after = (q.gram?.focus ?? q.focus ?? '').split(/_{3,}/)[1];
  if (after === undefined) return false;
  const a = flat(typedOf(q)), next = flat(after).split(' ')[0], line = lineOf(q);
  return (b.asks ?? []).some((x) => x.ok && ((!!line && x.line === line && holds(x.a ?? '', a)) || (!!next && holds(x.a ?? x.f ?? '', `${a} ${next}`))));
}

/** Rules 2 and 3 for a question that would come next (rule 4 is the caller's: it asks for the layer it wants). */
export function mayAsk(b: Battle, q: Question): boolean {
  if (!newAsk(b, q) || lineDone(b, lineOf(q)) || filled(b, q) || ownPrefix(b, q)) return false;
  const f = formOf(b.word, q);
  if (f && written(b).has(f)) return false;
  // Nor is a word that was just written picked from a list (desto → je mehr, ___ besser).
  if (q.gram && q.options && written(b).has(flat(q.answer))) return false;
  return !justGave(b, q);
}

/** This sentence stands on the last result page (as flat() gives it). */
export const onPage = (b: Battle, full: string): boolean => (b.justShown ?? []).some((x) => holds(x, full));

/** On the last page the monster said this very sentence with its own word mumbled, and what is asked is not that word: Das war
 *  … mmh …. → Das ___ kein schönes Erlebnis. Its Chinese stood under it. */
function saidIt(b: Battle, q: Question, full: string): boolean {
  const said = b.justSaid;
  if (!said || (full !== said.full && full !== said.line)) return false;
  // (… mmh …! says nothing of Gute Besserung!)
  return q.type === 'pickZh' || q.type === 'steady' || (flat(q.answer) === full && said.line !== 'mmh') || holds(said.line, flat(typedOf(q)));
}

/** The last result page still shows what this question wants: its whole sentence, or its form. After a miss the same form in
 *  another sentence is the point, so there it only counts for another one (Er heilt meine Krankheit. was missed as a
 *  whole: no 「ihr ___（heilen）」 yet). */
export function justGave(b: Battle, q: Question): boolean {
  const shown = b.justShown ?? [];
  const full = lineOf(q), spot = spotOf(q);
  if (full && (onPage(b, full) || b.justHeard?.includes(full) || saidIt(b, q, full))) return true;
  if (spot && shown.some((x) => holds(x, spot))) return true;
  // 接句怪: its line was rewritten or filled in a moment ago, so the other half stands there (Der Kurs findet heute in … Raum drei statt.).
  if (q.type === 'saying' && !b.phrase && shown.some((x) => holds(x, flat(q.say!.b)))) return true;
  const last = lastAsk(b), f = q.options ? undefined : formOf(b.word, q);
  if (!last || !f || (!last.ok && (!ownDone(b) || last.f === f || last.a === flat(typedOf(q))))) return false;
  const a = bareForm(b.word, flat(typedOf(q)));
  return !!a && shown.some((x) => holds(x, a));
}

/** A right answer gives the sentence on its lips back whole (归名的奖励): only when its word was written, or picked, in this
 *  fight. The sentence has the word in it, and an article picked, a notice or a sentence understood still leave it to write. */
export function lineBack(b: Battle, q: Question, ok: boolean): boolean {
  return ok && (ownDone(b) || (!!q.options && !q.echo && (q.type === 'pickDe' || q.type === 'cloze')));
}

/** One of two words stands in an example sentence of the other. Fought side by side, or one after the other in an elite, a
 *  sentence would say a name that is still to be written: Vorsicht, die Tasse ist noch heiß! */
export function sayEachOther(a: Word, b: Word): boolean {
  const says = (x: Word, y: Word): boolean =>
    (EXAMPLES[x.id] ?? []).some((l) => {
      const p = parse(l);
      return !!p && [y.de, y.pl].some((n) => !!n && n !== '-' && holds(letters(p.before + p.blank + p.after), letters(n)));
    });
  return says(a, b) || says(b, a);
}

/** The first `n` of them that keep each other's names to themselves; just the first `n` when there are too few. */
export function quietOnes(ws: Word[], n: number): Word[] {
  const out: Word[] = [];
  for (const w of ws) if (out.length < n && !out.some((x) => sayEachOther(x, w))) out.push(w);
  return out.length === n ? out : ws.slice(0, n);
}

/** Text left on screen by an answered question, for justGave. */
export function shownBy(texts: Array<string | undefined>): string[] {
  return [...new Set(texts.map((x) => flat(x?.replace(/___/g, ' '))).filter(Boolean))];
}
