// A whole sentence written from the Chinese, read against the one we know (游戏设计 六「终结技写句子」, 1.0.115):
//   right – the same sentence; another good word order, in dem for im, Perfekt for Präteritum, either article where the
//           Chinese leaves it open and little words like sehr make no difference;
//   near  – one or two slips the rules are sure of (an ending, the verb's form or its place, a typo, a missing article)
//           and nothing else different: `fix` is the player's own sentence put right;
//   wrong – no sentence, the asked word is missing, most of it is missing, or three sure slips;
//   ask   – other words, another way to say it: may be just as good, the rules can't tell. The AI decides, or the player.
// The old check wanted our own words in our own order and turned away 31 of 60 blind answers, most of them right.

import { sentenceShape } from './aiPractice';
import { gendersOf } from './bothRight';
import { big, cutMain, ways } from './clauses';
import { OPTIONAL, PREPS, zhNamesDet } from './cloze';
import { formsOf, isWord, nounForms, type Entry } from './cues';
import { finiteSet, ORDER_ZH, orderSlips, personSlips } from './finite';
import { levenshtein, normalize } from './grading';
import { checkJournal, findUse, isMistake } from './journal';
import { sameSay } from './sameSay';
import { long, otherWording } from './slotAlt';
import type { Word } from './types';
import { fullForm } from '../data/words';

export interface Task {
  answer: string;
  zh: string;
  /** The word the sentence is asked for; none for 连句, whose words are all on screen. */
  w?: Word;
  /** The connector it has to use (weil, um … zu). */
  conj?: string;
  /** What it has to open with (Am Wochenende). */
  front?: string;
  /** Other sentences that say the same. */
  alts?: string[];
}

export interface Reading {
  read: 'right' | 'near' | 'wrong' | 'ask';
  notes: string[];
  /** near: the player's sentence without its slips. */
  fix?: string;
}

const key = (v: string) => normalize(v).replace(/\s+/g, ' ').trim();
const set = (s: string) => new Set(s.split(' '));

// ---- determiners ---------------------------------------------------------------------------------------------------

type G = 'm' | 'f' | 'n' | 'pl';
/** nominative, accusative, dative, genitive */
const DER: Record<G, string[]> = { m: ['der', 'den', 'dem', 'des'], f: ['die', 'die', 'der', 'der'], n: ['das', 'das', 'dem', 'des'], pl: ['die', 'die', 'den', 'der'] };
const DIES: Record<G, string[]> = { m: ['er', 'en', 'em', 'es'], f: ['e', 'e', 'er', 'er'], n: ['es', 'es', 'em', 'es'], pl: ['e', 'e', 'en', 'er'] };
const EIN: Record<G, string[]> = { ...DIES, m: ['', 'en', 'em', 'es'], n: ['', '', 'em', 'es'] };

interface Det {
  ends: Record<G, string[]>;
  stem: string;
  end: string;
}
function detOf(t: string): Det | null {
  const d = t.toLowerCase();
  if (/^(der|die|das|den|dem|des)$/.test(d)) return { ends: DER, stem: 'der', end: d };
  const dies = /^(dies|jen|jed|welch|manch|solch|all|viel|einig|wenig|beid)(er|e|es|en|em)$/.exec(d);
  if (dies) return { ends: DIES, stem: dies[1], end: dies[2] };
  const ein = /^(k?ein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/.exec(d);
  return ein ? { ends: EIN, stem: ein[1].replace(/^eur$/, 'euer'), end: ein[2] ?? '' } : null;
}
const CASE_ZH = ['第一格', '第四格', '第三格', '第二格'];
const GENDER_ZH: Record<G, string> = { m: '阳性', f: '阴性', n: '中性', pl: '复数' };
const ONE_CASE = /^(mit|nach|bei|seit|von|zu|aus|gegenüber|für|gegen|ohne|um|durch)$/;
const casesOf = (d: Det, gs: G[]): number[] => [...new Set(gs.flatMap((g) => [0, 1, 2, 3].filter((c) => d.ends[g][c] === d.end)))];
/** The article of this family for a gender and case: den, meinen, eure. */
const inflect = (d: Det, g: G, c: number) => (d.ends === DER ? '' : d.stem === 'euer' && d.ends[g][c] ? 'eur' : d.stem) + d.ends[g][c];
const gendersIn = (noun: string): G[] => [...new Set(nounForms(noun).flatMap((e): G[] => (e.plural || e.w.plOnly ? ['pl'] : gendersOf(e.w))))];
/** Ich lese das / ein Buch, der / dieser Satz for 这个句子: the same for the Chinese that stands there? */
function sameDet(a: string, b: string, zh: string): boolean {
  if (/^(der|ein)$/.test(a) && /^(der|ein)$/.test(b)) return !zhNamesDet(zh);
  return /^(der|dies|jen)$/.test(a) && /^(der|dies|jen)$/.test(b) && /[这那该此]/.test(zh);
}

// ---- word by word --------------------------------------------------------------------------------------------------

interface Tok {
  /** As written, compared, and what follows it (a comma). */
  t: string;
  k: string;
  post: string;
}
const cut = (s: string): Tok[] =>
  long(s.replace(/([A-Za-zÄÖÜäöüß])[’'`´]s\b/g, '$1 es'))
    .split(/\s+/)
    .map((x) => {
      const t = x.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '');
      return { t, k: normalize(t).replace(/ /g, '').replace(/^gerne$/, 'gern'), post: /[,;:.!?]+$/.exec(x)?.[0] ?? '' };
    })
    .filter((x) => x.t);

const PRON = ['ich mich mir', 'du dich dir', 'er ihn ihm', 'es ihm', 'wir uns', 'ihr euch', 'sie ihr ihnen'].map((x) => x.split(' '));
const SUBJECT = set('ich du er wir man es sie ihr');
const REFL = set('sich mich dich uns euch');
const HAVE_BE = set('habe hast hat haben habt bin bist ist sind seid');
const HELPING = /^(hab|hat|bin|bist|ist|sind|seid|war|wird|werd|wurd)/;
const MODAL = /^(kann|muss|will|soll|darf|mag|koenn|muess|woll|duerf|moecht)/;
const SUB = /^(weil|dass|wenn|ob|obwohl|als|bevor|nachdem|damit|waehrend|sobald|falls|solange|bis|seit|seitdem|sodass|indem)$/;
/** Eaten, drunk and bought without an article as well (Tee trinken). */
const bare = (w: Word) => w.cat === 'food' || !w.pl || w.pl === '-';
const isNoun = (t: string) => /^[A-ZÄÖÜ]/.test(t) && nounForms(t).length > 0;

type Kin = 'same' | 'det' | 'pron' | 'word' | 'typo';
const kinKept = new Map<string, Kin | null>();
/** How a written word belongs to one of ours, or null: another word. */
function kin(a: Tok, b: Tok): Kin | null {
  if (a.k === b.k) return 'same';
  const id = `${a.t} ${b.t}`;
  const had = kinKept.get(id);
  if (had !== undefined) return had;
  const far = a.k.length >= 8 ? 2 : a.k.length >= 4 ? 1 : 0;
  const share = () => {
    const mine = new Set(formsOf(b.t).map((e) => e.w));
    return formsOf(a.t).some((e) => mine.has(e.w));
  };
  let r: Kin | null = null;
  if (detOf(a.t) && detOf(b.t)) r = 'det';
  else if (PRON.some((g) => g.includes(a.k) && g.includes(b.k))) r = 'pron';
  else if (share()) r = 'word';
  else if (far && !isWord(b.t) && levenshtein(a.k, b.k) <= far) r = 'typo';
  if (kinKept.size > 5000) kinKept.clear();
  kinKept.set(id, r);
  return r;
}

interface Op {
  /** Our word and the player's; -1: missing, or added. */
  i: number;
  j: number;
  kin?: Kin;
}
/** Our sentence beside the player's, with as little changed as possible. */
function align(A: Tok[], B: Tok[], free: (k: string) => boolean): { ops: Op[]; cost: number } {
  const n = A.length, m = B.length;
  const gone = (t: Tok) => (free(t.k) ? 0.1 : detOf(t.t) ? 0.8 : 1);
  const pair = (a: Tok, b: Tok) => {
    const r = kin(a, b);
    return r === 'same' ? 0 : r ? 0.6 : 9;
  };
  const C = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n; i >= 0; i--)
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      C[i][j] = Math.min(i < n ? C[i + 1][j] + gone(A[i]) : 99, j < m ? C[i][j + 1] + gone(B[j]) : 99, i < n && j < m ? C[i + 1][j + 1] + pair(A[i], B[j]) : 99);
    }
  const ops: Op[] = [];
  const same = (x: number, y: number) => Math.abs(x - y) < 1e-6;
  for (let i = 0, j = 0; i < n || j < m; )
    if (i < n && j < m && same(C[i][j], C[i + 1][j + 1] + pair(A[i], B[j]))) ops.push({ i: i++, j: j++, kin: kin(A[i - 1], B[j - 1])! });
    else if (i < n && same(C[i][j], C[i + 1][j] + gone(A[i]))) ops.push({ i: i++, j: -1 });
    else ops.push({ i: -1, j: j++ });
  return { ops, cost: C[0][0] };
}

/** The noun a determiner or an adjective stands in front of. */
function nounAfter(T: Tok[], at: number): number {
  for (let i = at + 1; i < T.length && i <= at + 4; i++) {
    if (isNoun(T[i].t)) return i;
    if (/^[A-ZÄÖÜ]/.test(T[i].t) || !/(e|en|em|er|es)$/.test(T[i].t)) return -1;
  }
  return -1;
}

/** The clause of T that holds word `at`: from behind the last comma to the next one. */
function clauseAt(T: Tok[], at: number): [from: number, to: number] {
  let from = at, to = at;
  while (from > 0 && !T[from - 1].post) from--;
  while (to < T.length - 1 && !T[to].post) to++;
  return [from, to];
}

/** All the words are there and one stands wrong for sure, seen against our own order: Am Wochenende ich besuche … (ours
 *  opens the same way), weil mein Bruder ist krank, Ich habe gekauft ein Haus. */
function misplaced(A: Tok[], B: Tok[], answer: string): string | null {
  const at = (T: Tok[], k: string, from = 0) => T.findIndex((x, i) => i >= from && x.k === k);
  const p = /^[^,]+$/.test(answer) ? cutMain(answer) : null;
  if (p && !p.asks) {
    const front = cut(p.front), verb = normalize(p.verb).replace(/ /g, '');
    if (front.every((x, i) => B[i]?.k === x.k) && B[front.length]?.k !== verb && at(B, verb, front.length) > 0) return ORDER_ZH.second;
  }
  for (let i = 0; i < A.length; i++) {
    const [from, to] = clauseAt(A, i);
    if (i !== from) continue;
    const last = A[to], j = at(B, last.k);
    if (j < 0) continue;
    const [bFrom, bTo] = clauseAt(B, j);
    if (SUB.test(A[from].k)) {
      if (finiteSet().has(last.t.toLowerCase()) && B[bFrom].k === A[from].k && j < bTo) return ORDER_ZH.last;
      // Weil ich krank bin, ich bleibe …
      const v = A[to + 1], w = v ? at(B, v.k, bTo + 1) : -1;
      if (from === 0 && v && finiteSet().has(v.t.toLowerCase()) && w > bTo + 1) return ORDER_ZH.after;
    } else if (to > from + 1 && j < bTo && !/^(als|wie)$/.test(B[j + 1].k) && endsClause(A.slice(from, to + 1))) return '第二分词、动词原形和可分前缀要放在句末';
  }
  return null;
}
/** Is the last word the second half of the verb: gekauft, schwimmen, an? */
function endsClause(c: Tok[]): boolean {
  const last = c[c.length - 1];
  const f = formsOf(last.t);
  if (c.some((x) => HAVE_BE.has(x.k)) && f.some((e) => e.form === 'pp')) return true;
  if (c.some((x) => MODAL.test(x.k)) && f.some((e) => e.form === 'inf')) return true;
  return c.some((x) => formsOf(x.t).some((e) => e.particle && normalize(e.particle) === last.k));
}

// ---- the comparison ------------------------------------------------------------------------------------------------

class Compared {
  /** Sure slips by the place they belong to: den kleine Hund is one. */
  private slips = new Map<string, string>();
  /** Something is different that may be right. */
  open = false;
  /** The asked word is there, with a slip. */
  own = false;
  cost: number;
  private A: Tok[];
  private B: Tok[];
  private ops: Op[];
  /** The player's sentence with every slip put right, word for word beside `ops`. */
  private words: string[];

  constructor(private input: string, private answer: string, private zh: string, private w: Word | undefined) {
    const asked = new Set(w ? cut(fullForm(w)).map((x) => x.k) : []);
    this.free = (k) => OPTIONAL.has(k) && !asked.has(k);
    this.A = cut(answer);
    const raw = cut(input);
    const { ops, cost } = align(this.A, raw, this.free);
    this.ops = ops;
    this.cost = cost;
    // mit den bus: a noun all the same.
    this.B = raw.map((b, j) => (ops.some((o) => o.j === j && o.i > 0 && /^[A-ZÄÖÜ]/.test(this.A[o.i].t)) ? { ...b, t: b.t[0].toUpperCase() + b.t.slice(1) } : b));
    this.words = ops.map(() => '');
  }
  private free: (k: string) => boolean;

  get n() {
    return this.slips.size;
  }
  get notes() {
    return [...this.slips.values()];
  }

  private slip(at: string, note: string, i = -1) {
    if (!this.slips.has(at)) this.slips.set(at, note);
    if (this.w && i >= 0 && findUse(this.A[i].t, this.w)) this.own = true;
  }
  private toB(i: number) {
    return this.ops.find((o) => o.i === i)?.j ?? -1;
  }
  private has(T: Tok[], k: Set<string>) {
    return T.filter((x) => k.has(x.k)).map((x) => x.k).sort().join();
  }

  read(): this {
    const { A, B, ops } = this;
    const lost = ops.filter((o) => o.j < 0 && !this.free(A[o.i].k)), added = ops.filter((o) => o.i < 0 && !this.free(B[o.j].k));
    const moved = new Set(lost.map((o) => A[o.i].k).filter((k) => added.some((x) => B[x.j].k === k)));
    if (moved.size) {
      const o = orderSlips(this.input)[0];
      const note = o ? ORDER_ZH[o.rule] : misplaced(A, B, this.answer);
      if (note) this.slip('order', `语序：${note}`);
      else this.open = true;
    }
    const otherSubject = this.has(A, SUBJECT) !== this.has(B, SUBJECT);
    ops.forEach((o, at) => {
      if (o.i < 0) {
        this.words[at] = this.free(B[o.j].k) ? B[o.j].t : '';
        if (!this.words[at] && !moved.has(B[o.j].k)) this.added(o, at);
        return;
      }
      if (o.j < 0) {
        this.words[at] = this.free(A[o.i].k) ? '' : A[o.i].t + A[o.i].post;
        if (this.words[at] && !moved.has(A[o.i].k)) this.lost(o, at);
        return;
      }
      this.words[at] = A[o.i].t + A[o.i].post;
      if (o.kin === 'typo') this.slip(`t${o.i}`, `拼写：${A[o.i].t}`, o.i);
      else if (o.kin === 'pron') otherSubject ? (this.open = true) : this.slip(`t${o.i}`, `这里用 ${A[o.i].t}，不是 ${B[o.j].t}`);
      else if (o.kin === 'det') this.det(o, at);
      else if (o.kin === 'word') this.form(o, at, otherSubject);
    });
    return this;
  }

  private added(o: Op, at: number) {
    const { A, B, ops } = this;
    const b = B[o.j], next = ops[at + 1];
    // Ich kann zu schwimmen.
    if (b.k === 'zu' && next?.kin === 'same' && A.some((x) => MODAL.test(x.k))) this.slip(`+${at}`, '情态动词后面的动词不带 zu');
    // Er ist ein Arzt.
    else if (/^eine?$/.test(b.k) && next?.kin === 'same' && nounForms(A[next.i].t).some((e) => e.w.cat === 'person') && HAVE_BE.has(A[next.i - 1]?.k)) this.slip(`+${at}`, '说职业、身份时前面不用冠词');
    else this.open = true;
  }

  private lost(o: Op, at: number) {
    const { A, B, ops } = this;
    const a = A[o.i], next = ops[at + 1];
    const kept = (f: (e: Entry) => boolean) => A.some((x, i) => this.toB(i) >= 0 && formsOf(x.t).some(f));
    const ni = detOf(a.t) ? nounAfter(A, o.i) : -1, nj = ni >= 0 ? this.toB(ni) : -1;
    if (nj >= 0) {
      // Ich lese Buch. But Tee trinken, Er ist Arzt and Kinder spielen need none.
      const es = nounForms(A[ni].t);
      const naked = !B.slice(Math.max(0, nj - 3), nj).some((x) => detOf(x.t));
      if (naked && es.length && es.every((e) => !e.plural && !e.w.plOnly && !bare(e.w) && e.w.cat !== 'person')) this.slip(`n${ni}`, `${A[ni].t} 前面要有冠词`, ni);
      else this.open = true;
    } else if (a.k === 'zu' && next?.kin === 'same' && /en$/.test(A[next.i].k)) this.slip(`z${o.i}`, '不定式前面少了 zu');
    else if (REFL.has(a.k) && kept((e) => /^sich ~/.test(e.w.refl ?? ''))) this.slip(`r${o.i}`, `这个动词要带 ${a.t}`);
    else if (clauseAt(A, o.i)[1] === o.i && kept((e) => !!e.particle && normalize(e.particle) === a.k)) {
      this.slip('part', `可分动词的 ${a.t} 要放在句末`);
      if (this.w && kept((e) => e.w === this.w && normalize(e.particle) === a.k)) this.own = true;
    } else if (HAVE_BE.has(a.k) && kept((e) => e.form === 'pp') && !B.some((x) => finiteSet().has(x.t.toLowerCase()) && !formsOf(x.t).some((e) => e.form === 'pp'))) this.slip(`h${o.i}`, `完成时少了 ${a.t}`);
    else this.open = true;
  }

  private det(o: Op, at: number) {
    const { A, B } = this;
    const a = A[o.i], b = B[o.j];
    const ni = nounAfter(A, o.i), nj = nounAfter(B, o.j);
    const da = detOf(a.t)!, db = detOf(b.t)!;
    const ga = ni >= 0 ? gendersIn(A[ni].t) : [], gb = nj >= 0 ? gendersIn(B[nj].t) : [];
    if (!ga.length || !gb.length) {
      if (da.stem === db.stem && ni >= 0) this.slip(`n${ni}`, `词尾：${a.t}`, ni);
      else this.open = true;
      return;
    }
    const cb = casesOf(db, gb);
    if (!casesOf(da, ga).some((c) => cb.includes(c))) {
      // Ich lese den Buch: das Buch, although ours says ein Buch.
      const own = sameDet(da.stem, db.stem, this.zh) && !(ga[0] === 'pl' && db.ends === EIN);
      const det = own ? inflect(db, ga[0], casesOf(da, ga)[0]) : a.t.toLowerCase();
      this.words[at] = det;
      this.slip(`n${ni}`, this.caseNote(o.i, ni, det), ni);
    } else if (da.stem !== db.stem) {
      if (sameDet(da.stem, db.stem, this.zh)) this.words[at] = b.t;
      else this.open = true;
    }
  }

  /** Why this article: mit 后面总是第三格：mit dem Bus. */
  private caseNote(i: number, ni: number, det: string): string {
    const { A } = this;
    const noun = A[ni].t, gs = gendersIn(noun);
    const np = [det, ...A.slice(i + 1, ni + 1).map((x) => x.t)].join(' '), is = `${noun} 是${gs.map((g) => GENDER_ZH[g]).join('或')}`;
    const cases = casesOf(detOf(A[i].t)!, gs);
    const prep = PREPS.has(A[i - 1]?.t.toLowerCase()) ? A[i - 1].t.toLowerCase() : '';
    if (prep) {
      const c = CASE_ZH[cases.find((x) => x > 0) ?? cases[0]];
      return `${prep} ${ONE_CASE.test(prep) ? '后面总是用' : '在这里接'}${c}：${melted(`${prep} ${np}`, this.answer)}`;
    }
    return cases.length === 1 ? `这里用${CASE_ZH[cases[0]]}：${np}（${is}）` : `${is}，这里用 ${np}`;
  }

  /** Another form of the same word. */
  private form(o: Op, at: number, otherSubject: boolean) {
    const { A, B, ops } = this;
    const a = A[o.i], b = B[o.j];
    const fa = formsOf(a.t), fb = formsOf(b.t);
    const same = fa.find((x) => fb.some((y) => y.w === x.w))!.w;
    const ours = fa.filter((x) => x.w === same), theirs = fb.filter((x) => x.w === same);
    if (same.pos === 'v' && !same.art) {
      const is = (l: Entry[], f: Entry['form']) => l.some((x) => x.form === f);
      // Ich anrufe dich.
      const apart = ours.find((x) => x.particle && b.k === normalize(x.particle).replace(/ /g, '') + a.k);
      if (apart) this.slip('part', `可分动词在这里要拆开：${a.t} … ${apart.particle}`, o.i), (this.own ||= same === this.w);
      else if (otherSubject) this.open = true;
      else if ((is(ours, 'fin') && is(theirs, 'fin')) || (is(ours, 'past') && is(theirs, 'past') && !is(theirs, 'fin'))) {
        const p = personSlips(this.input)[0];
        this.slip(`v${o.i}`, p?.right ? `${p.who} 后面是 ${p.right}` : `动词形式：${a.t}`, o.i);
      } else if (is(ours, 'pp') && !is(theirs, 'pp') && ops.some((x) => x.kin === 'same' && HELPING.test(A[x.i].k))) this.slip(`v${o.i}`, `这里用第二分词 ${a.t}`, o.i);
      else this.open = true;
      return;
    }
    if (same.art) return this.noun(o, same, ours, theirs);
    // schönen / schöne: the ending, as long as the article in front is ours.
    const stem = (t: string) => normalize(t).replace(/(e|en|em|er|es)$/, '');
    const ni = nounAfter(A, o.i), before = ops[at - 1];
    const otherDet = before && before.i >= 0 && detOf(A[before.i].t) && before.kin !== 'same' && !this.slips.has(`n${ni}`);
    if (stem(a.t) === stem(b.t) && !otherDet) this.slip(ni >= 0 ? `n${ni}` : `a${o.i}`, `词尾：${a.t}`, o.i);
    else this.open = true;
  }

  private noun(o: Op, w: Word, ours: Entry[], theirs: Entry[]) {
    const { A, B } = this;
    const a = A[o.i], b = B[o.j];
    const many = (l: Entry[]) => l.some((x) => x.plural), one = (l: Entry[]) => l.some((x) => !x.plural);
    if ((many(ours) && many(theirs)) || (one(ours) && one(theirs))) return this.slip(`n${o.i}`, `词尾：${a.t}`, o.i);
    const det = B[o.j - 1] && detOf(B[o.j - 1].t);
    // Die Kind spielen: no such case. Ich kaufe Apfel: neither article nor plural.
    const wrong = det ? !casesOf(det, gendersIn(b.t)).length : many(ours) && !bare(w) && !detOf(A[o.i - 1]?.t ?? '');
    if (wrong) this.slip(`n${o.i}`, many(ours) ? `这里用复数 ${a.t}` : `这里用单数 ${a.t}`, o.i);
    else this.open = true;
  }

  /** The player's sentence without its slips. */
  get fix(): string {
    const s = melted(this.words.filter(Boolean).join(' ').replace(/[,;:.!?]*$/, ''), `${this.answer} ${this.input}`);
    return big(s) + (/[.!?]$/.exec(this.answer.trim())?.[0] ?? '');
  }

  /** Less than half of what the sentence says is there. */
  get half(): boolean {
    const heavy = (T: Tok[]) => T.filter((x) => !this.free(x.k) && !SUBJECT.has(x.k) && !HELPING.test(x.k) && !detOf(x.t) && (isNoun(x.t) || formsOf(x.t).some((e) => !!e.w.art || /^(v|adj)$/.test(e.w.pos)))).length;
    return heavy(this.A) >= 3 && heavy(this.B) * 2 < heavy(this.A);
  }
}

const MELTED = [['im', 'in dem'], ['ins', 'in das'], ['am', 'an dem'], ['ans', 'an das'], ['zum', 'zu dem'], ['zur', 'zu der'], ['beim', 'bei dem'], ['vom', 'von dem'], ['aufs', 'auf das'], ['ums', 'um das'], ['fürs', 'für das']];
/** im again for in dem, when one of the two texts had it. */
function melted(s: string, seen: string): string {
  let out = s;
  for (const [short, full] of MELTED)
    if (new RegExp(`(^|\\s)${short}(?=\\s|$)`, 'i').test(seen)) out = out.replace(new RegExp(`(^|\\s)${full}(?=\\s)`, 'gi'), (x, lead: string) => lead + (/^[A-Z]/.test(x.trim()) ? big(short) : short));
  return out;
}

/** weil, um … zu: is it there? */
export const usesConj = (text: string, conj: string): boolean => (conj === 'um … zu' ? /\bum\b.*\bzu\b|\bum\b.*[a-zäöüß]zu[a-zäöüß]+en\b/i.test(text) : new RegExp(`(^|[^A-Za-zÄÖÜäöüß])${conj}(?![A-Za-zÄÖÜäöüß])`, 'i').test(text));
export const opensWith = (text: string, front: string): boolean => ` ${key(long(text))} `.startsWith(` ${key(long(front))} `);

export function readSentence(input: string, t: Task): Reading {
  const text = input.trim();
  if (!/\p{L}/u.test(text)) return { read: 'wrong', notes: [] };
  // What else the task asked for: a right sentence without it is a small slip.
  const rule = t.conj && !usesConj(text, t.conj) ? `这次要用 ${t.conj}` : t.front && !opensWith(text, t.front) ? `这次要用「${t.front}」开头` : '';
  const done = (r: Reading): Reading => {
    if (!rule || r.read === 'wrong') return r;
    return { ...r, notes: [rule, ...r.notes], ...(r.read === 'right' ? { read: 'near' as const, fix: t.answer } : {}) };
  };
  const answers = [t.answer, ...(t.alts ?? [])];
  if (answers.some((a) => key(a) === key(text))) return done({ read: 'right', notes: [] });
  const both = otherWording(t.answer, text);
  if (both) return done({ read: 'right', notes: [`你写的也对（${both}）`] });

  let c: Compared | null = null;
  for (const a of new Set([...answers, ...answers.flatMap((x) => sameSay(x, t.zh))].flatMap((x) => ways(x)))) {
    const next = new Compared(text, a, t.zh, t.w);
    if (!c || next.cost < c.cost - 1e-6) c = next;
    if (c.cost < 0.05) break;
  }
  const best = c!.read();
  if (t.w && !best.own && !findUse(text, t.w)) return { read: 'wrong', notes: [`这句要用上 ${fullForm(t.w)}`] };
  if (!best.open) {
    if (!best.n) return done({ read: 'right', notes: [] });
    return best.n <= 2 ? done({ read: 'near', notes: best.notes, fix: best.fix }) : { read: 'wrong', notes: best.notes.slice(0, 3) };
  }
  const shape = sentenceShape(text, Math.min(3, cut(t.answer).length));
  if (shape) return { read: 'wrong', notes: [shape] };
  if (best.half) return { read: 'wrong', notes: ['只写了一部分，中文里还有别的意思'] };
  const sure = checkJournal(text, t.w ? [t.w] : []).filter(isMistake).map((h) => h.text);
  if (sure.length >= 3) return { read: 'wrong', notes: sure.slice(0, 3) };
  return done({ read: 'ask', notes: sure });
}
