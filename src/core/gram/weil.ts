// 结构魔 (B1 红名怪; 游戏设计「怪物图谱」连词和从句): a simple main clause turned into a weil clause, the conjugated verb at the
// end (Ich muss heute arbeiten. → …, weil ich heute arbeiten muss.; Ich stehe um sieben auf. → …, weil ich um sieben
// aufstehe.). 1.0.110: the sentence is read, not only cut apart. Whatever cannot be turned over by moving one verb is
// skipped (two sentences, two verbs, als / wie comparisons, zu + Infinitiv, a place-holder es).

import { CONJ, type Person } from '../../data/verbs';
import { LEX_PAST } from '../../data/lexicon';
import { PERFEKT } from '../../data/perfekt';
import { praetForms } from './praet';

const PERSONS_OF: Record<string, Person[]> = { ich: ['ich'], du: ['du'], er: ['er'], es: ['er'], man: ['er'], sie: ['er', 'sie'], wir: ['wir'], ihr: ['ihr'] };

/** Subjunctive forms of everyday use, by person ending (möchte, könntest, wären). */
const K2_STEMS: Record<string, string> = { möchte: 'mögen', würde: 'werden', hätte: 'haben', wäre: 'sein', könnte: 'können', müsste: 'müssen', dürfte: 'dürfen', sollte: 'sollen', wollte: 'wollen', wüsste: 'wissen', bräuchte: 'brauchen', käme: 'kommen', ginge: 'gehen', gäbe: 'geben', ließe: 'lassen', fände: 'finden' };
const K2_END: Record<Person, string> = { ich: '', du: 'st', er: '', wir: 'n', ihr: 't', sie: 'n' };

interface Fin {
  inf: string;
  particle: string;
}
let forms: Map<string, Fin[]> | null = null;
let participles: Set<string> | null = null;
let infinitives: Set<string> | null = null;

/** person + finite form (without the particle), present or past → the verbs it can belong to (räume → räumen, aufräumen …). */
export function finOf(p: Person, form: string): Fin[] {
  if (!forms) {
    forms = new Map();
    const add = (q: Person, f: string, v: Fin) => {
      const k = `${q} ${f.toLowerCase()}`;
      const l = forms!.get(k) ?? [];
      if (!l.some((x) => x.inf === v.inf)) forms!.set(k, [...l, v]);
    };
    for (const [inf, c] of Object.entries(CONJ)) {
      for (const [q, f] of Object.entries(c.forms) as Array<[Person, string]>) {
        const [core, ...rest] = f.split(' ');
        const v = { inf, particle: rest.join(' ') };
        add(q, core, v);
        for (const a of c.alt?.[q] ?? []) add(q, a.split(' ')[0], v);
        for (const x of praetForms(inf, q)) add(q, x.split(' ')[0], v);
      }
    }
    for (const [st, inf] of Object.entries(K2_STEMS)) for (const [q, e] of Object.entries(K2_END) as Array<[Person, string]>) add(q, st + e, { inf, particle: '' });
  }
  return forms.get(`${p} ${form.toLowerCase()}`) ?? [];
}

let analyses: Map<string, Set<string>> | null = null;
/** Everything a verb form can be: «er:pres», «wir:past», «ich:k2», inf, pp, zu (aufzustehen), imp. Empty = not known. */
export function formsOf(form: string): Set<string> {
  if (!analyses) {
    analyses = new Map();
    const add = (f: string, what: string) => (analyses!.get(f) ?? analyses!.set(f, new Set()).get(f)!).add(what);
    for (const [inf, c] of Object.entries(CONJ)) {
      const front = (f: string) => f.split(' ')[0].toLowerCase();
      for (const [q, f] of Object.entries(c.forms) as Array<[Person, string]>) {
        for (const x of [f, ...(c.alt?.[q] ?? [])]) add(front(x), `${q}:pres`);
        for (const x of praetForms(inf, q)) add(front(x), `${q}:past`);
      }
      add(inf, 'inf');
      // komm, komme · nimm, lies (du nimmst, liest) — not fahr from fährst
      const particle = c.forms.ich.split(' ').slice(1).join('');
      const base = inf.slice(particle.length).trim();
      const stem = base.replace(/(?<=[lr])n$|en$/, '');
      add(stem, 'imp');
      add(`${stem}e`, 'imp');
      const du = front(c.forms.du).replace(/(?<=[sßxz])t$|st$/, '');
      if (!/[äöü]/.test(du) || /[äöü]/.test(stem)) add(du, 'imp');
      const pp = LEX_PAST[inf]?.split('|')[2];
      if (pp) add(pp, 'pp');
      if (particle && base) add(`${particle}zu${base}`, 'zu');
    }
    for (const [st] of Object.entries(K2_STEMS)) for (const [q, e] of Object.entries(K2_END) as Array<[Person, string]>) add(st + e, `${q}:k2`);
    for (const e of Object.values(PERFEKT)) if (e.pp) add(e.pp, 'pp');
  }
  return analyses.get(form.toLowerCase()) ?? new Set();
}

function isParticiple(t: string): boolean {
  if (!participles) {
    participles = new Set([...Object.values(LEX_PAST).map((r) => r.split('|')[2]), ...Object.values(PERFEKT).map((e) => e.pp)].filter(Boolean));
  }
  return participles.has(t) || t === 'worden' || (/^([a-zäöüß]{2,}(?<!g))?ge[a-zäöüß]{3,}t$/.test(t) && t !== 'insgesamt');
}
function isInfinitive(t: string): boolean {
  if (!infinitives) infinitives = new Set(Object.keys(CONJ));
  return infinitives.has(t);
}
/** An infinitive in the sentence, not the look-alike in front of a noun (meinen Schlüssel, sein Alter, den gleichen Flieger). */
function verbAt(rest: string[], i: number): boolean {
  if (!isInfinitive(rest[i] ?? '')) return false;
  return !(/^(meinen|sein|gleichen|gegen|weiten|breiten|fremden|hohlen|lauten|stillen|trocknen|reifen)$/.test(rest[i]) && i < rest.length - 1);
}

const MODALS = ['können', 'müssen', 'wollen', 'sollen', 'dürfen', 'mögen'];
/** Words that can be the front part of a separable verb although the conjugation table doesn't have that verb (Sie nickte
 *  ihm zu → zunickte, Er holte Münzen hervor → hervorholte). */
const PARTICLE = /^(ab|an|auf|aus|ein|zu|durch|nach|vor|um|hoch|runter|raus|rein|rauf|rum|zurück|weiter|weg|los|voran|vorbei|umher|entgegen|frei|drein|hierher|(her|hin)(ab|an|auf|aus|bei|ein|durch|über|um|unter|vor|zu|weg)?)$/;
/** Adverbs that stay a word of their own (Ich wohne hier → hier wohne). */
const APART = /^(hier|gleich|leicht|schwer|da|zusammen|mit|vorwärts|rückwärts)$/;
/** zusammen with the sense «into one»: rechnen … zusammen → zusammenrechne. */
const INTO_ONE = new Set(['rechnen', 'rufen', 'mischen', 'kleben', 'nähen', 'zählen', 'legen']);

export type WeilSkip = 'shape' | 'subject' | 'coord' | 'compare' | 'zu' | 'nachfeld' | 'ersatz' | 'particle' | 'es' | 'bitte';
export type Weil = { ok: string; alts?: string[] } | { skip: WeilSkip };

/** The weil clause of a simple main clause, or why there is none. `zh` tells Sie (您) from sie. */
export function weilOf(de: string, zh = ''): Weil {
  const m = /^([A-ZÄÖÜ][a-zäöüß]*) ([a-zäöüß]+)( [^,;:?!.…–—„“"()]+)?\.$/.exec(de.trim());
  if (!m || !PERSONS_OF[m[1].toLowerCase()]) return { skip: 'shape' };
  const s = m[1].toLowerCase();
  const verb = m[2];
  const rest = (m[3] ?? '').trim().split(' ').filter(Boolean);
  const fins = PERSONS_OF[s].flatMap((p) => finOf(p, verb));
  if (!fins.length) return { skip: 'subject' };
  const is = (...infs: string[]) => fins.some((f) => infs.includes(f.inf));
  const low = rest.map((x) => x.toLowerCase());
  if (rest.includes('bitte')) return { skip: 'bitte' };
  // A second verb behind und / oder / aber: two clauses in one.
  const c = rest.findIndex((x) => /^(und|oder|aber|sondern|denn|doch|sowie|bzw)$/.test(x));
  if (c >= 0) {
    const tail = rest.slice(c + 1).filter((x) => /^[a-zäöüß]/.test(x));
    if (c === 0 || tail.some((x) => PERSONS_OF[s].some((p) => finOf(p, x).length) || isInfinitive(x) || isParticiple(x)) || /^(sondern|denn|doch|aber)$/.test(rest[c])) return { skip: 'coord' };
  }
  if (rest.some((x, i) => x === 'wie' || (x === 'als' && /(er|mehr|weniger|anders|nichts|etwas|so)$/.test(low[i - 1] ?? '')))) return { skip: 'compare' };
  if (rest.some((x, i) => (x === 'zu' && verbAt(rest, i + 1)) || (/^[a-zäöüß]{2,}zu[a-zäöüß]+n$/.test(x) && isInfinitive(x.replace(/^([a-zäöüß]{2,}?)zu/, '$1')))) && !is('haben', 'sein', 'brauchen', 'scheinen')) return { skip: 'zu' };
  // haben + noun + its own infinitive clause (keinen Grund, uns zu schämen): haben stands in front of that clause.
  if (is('haben') && /[A-ZÄÖÜ][a-zäöüß]+ (mich|dich|sich|uns|euch) zu [a-zäöüß]+n$/.test(rest.join(' '))) return { skip: 'zu' };
  const last = rest[rest.length - 1] ?? '';
  // Two verbs at the end behind haben / werden (habe … lassen, werde … gehen können) keep the finite one in front of them.
  if (is('haben', 'werden') && isInfinitive(last) && verbAt(rest, rest.length - 2)) return { skip: 'ersatz' };
  // Something stands behind the participle or the infinitive (Ich habe gewartet auf dich): the verb can't just go last.
  const at = rest.findIndex((x, i) => (is('haben', 'sein', 'werden') && isParticiple(x)) || (is(...MODALS, 'werden') && verbAt(rest, i)));
  if (at >= 0 && at < rest.length - 1 && !rest.slice(at + 1).every((x) => /^(und|oder)$/.test(x) || isParticiple(x) || isInfinitive(x))) return { skip: 'nachfeld' };
  // Es as a place holder goes away when another word opens the clause (Es steht ein Korb hier → weil hier ein Korb steht).
  if (s === 'es' && placeHolder(fins, low, rest)) return { skip: 'es' };
  const formal = m[1] === 'Sie' && /您/.test(zh) && PERSONS_OF.sie.some((p) => p === 'sie' && finOf(p, verb).length);
  const subj = formal ? 'Sie' : s;
  const out = (words: string[], v: string) => `weil ${[subj, ...words].join(' ')} ${v}`;
  // Separable verbs come back together: räume … auf → aufräume, stelle … wieder her → wiederherstelle, gehe … spazieren →
  // spazieren gehe (two words in the infinitive as well).
  for (const n of [2, 1]) {
    const tail = rest.slice(-n).join(' ');
    const f = rest.length >= n && tail ? fins.find((x) => x.particle === tail) : undefined;
    if (f) return { ok: out(rest.slice(0, -n), f.inf.includes(' ') ? `${tail} ${verb}` : tail.replace(/ /g, '') + verb) };
  }
  const front = rest.slice(0, -1);
  if (is(...MODALS) && /^(zurück|weg|los|mit|rein|raus|runter|rauf|hin|her|heim|fort|weiter|vorbei)$/.test(last)) return { ok: out(front, last + verb), alts: [out(rest, verb)] };
  if (last === 'wohl' && is('fühlen')) return { ok: out(front, `wohl${verb}`), alts: [out(rest, verb)] };
  // «vor sich hin», «aus dem Bauch heraus», «von weit her»: a frame around the noun, no part of the verb.
  if (/^(hin|her|heraus|aus|an|ab)$/.test(last) && /\b(vor (mich|dich|sich|uns)|(aus|von) .*)$/.test(front.join(' '))) return { skip: 'particle' };
  if (last === 'voll' && is('stopfen', 'machen', 'tanken', 'laden', 'laufen', 'schreiben', 'gießen', 'packen', 'füllen')) return { ok: out(front, last + verb), alts: [out(rest, verb)] };
  if (last === 'zusammen' && fins.some((f) => INTO_ONE.has(f.inf))) return { ok: out(front, last + verb) };
  if (PARTICLE.test(last) && !APART.test(last) && !is('sein', 'haben', 'bleiben', 'werden')) return { ok: out(front, last + verb) };
  return { ok: out(rest, verb) };
}

const PREP = /^(in|im|ins|an|am|ans|auf|zu|zum|zur|bei|beim|für|mit|ohne|von|vom|aus|nach|vor|seit|bis|um|über|unter|durch|gegen|wegen|während|zwischen|neben|hinter|östlich|gegenüber)$/;
/** Whether es only holds the first place: the real subject stands behind the verb (Es kamen viele Leute → weil viele Leute
 *  kamen). With geben, regnen … es is the subject and stays; else only where no other noun could be it: Es schmeckt mir,
 *  Es ist kalt in der Mine, Es war eine schöne Reise (the noun last). */
function placeHolder(fins: Fin[], low: string[], rest: string[]): boolean {
  if (fins.some((f) => /^(geben|regnen|schneien)$/.test(f.inf)) || (fins.some((f) => f.inf === 'handeln') && low[0] === 'sich')) return false;
  if (low.some((x, i) => /^(viel|viele|jemand|niemand|alles|alle|etwas|nichts|jeder|jede|einer|keiner|einige|wenige|mehrere|da|übrig|nötig)$/.test(x) || (x === 'zu' && isInfinitive(low[i + 1] ?? '')))) return true;
  const nouns = rest.map((_, i) => i).filter((i) => /^[A-ZÄÖÜ]/.test(rest[i]));
  const free = nouns.filter((i) => ![1, 2, 3, 4].some((k) => PREP.test(low[i - k] ?? '')));
  if (!free.length) return false;
  // Es war eine schöne Reise. / Es war der Beginn einer Romanze.: «it was …», when nothing else follows.
  return !(fins.some((f) => f.inf === 'sein') && /^(ein|eine|kein|keine|der|die|das|mein|meine|dein|deine|unser|unsere)$/.test(low.find((x) => !/^(nur|noch|ja|doch|jedoch|sicher|bestimmt|wirklich|leider)$/.test(x)) ?? '') && nouns.includes(rest.length - 1) && !low.some((x) => PREP.test(x)));
}

export function weilClause(de: string, zh = ''): string | null {
  const r = weilOf(de, zh);
  return 'ok' in r ? r.ok : null;
}
