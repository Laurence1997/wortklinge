// The same thing in another form (1.0.115), for sentences written from the Chinese. Where the Chinese leaves it open,
//   · Er sah sich die Daten an. and Er hat sich die Daten angesehen. are one sentence, in whichever tense ours stands;
//   · Lies bitte den Satz., Lest … and Lesen Sie … are one request, unless the Chinese says 你, 您 or 你们;
//   · Ich werde dir helfen. may be Ich helfe dir.
// Built from our own sentence by the verb tables. What can't be read for sure adds nothing.

import { formsOf } from './cues';
import { finiteSet } from './finite';
import { imperative } from './gram/imperative';
import { praetForms } from './gram/praet';
import { pastOf, ppOf } from '../data/past';
import { PERFEKT } from '../data/perfekt';
import { CONJ, PERSONS, type Person } from '../data/verbs';
import type { Word } from './types';

const HABEN: Record<Person, string> = { ich: 'habe', du: 'hast', er: 'hat', wir: 'haben', ihr: 'habt', sie: 'haben' };
const SEIN: Record<Person, string> = { ich: 'bin', du: 'bist', er: 'ist', wir: 'sind', ihr: 'seid', sie: 'sind' };
const WERDEN: Record<Person, string> = { ich: 'werde', du: 'wirst', er: 'wird', wir: 'werden', ihr: 'werdet', sie: 'werden' };
/** Their Perfekt sounds odd for the plain past (ist gewesen, hat gekonnt). */
const KEEP_PAST = /^(sein|haben|werden|können|müssen|dürfen|sollen|wollen|mögen|wissen)$/;

const infOf = (w: Word) => w.de.replace(/^sich /, '');
const person = (table: Record<Person, string>, form: string) => PERSONS.find((p) => table[p] === form.toLowerCase());
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const join = (xs: Array<string | undefined>) => cap(xs.filter(Boolean).join(' '));

/** What stands apart at the end of a clause with a verb the list has only without it (herumreisen, anfeuern). */
const APART = /^(ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|vor|weg|zu|zurück|zusammen|herum|umher|herbei|heraus|hinaus|herein|hinein|hinunter|herunter|herauf|hinauf|weiter|vorbei|nieder|um|bereit|frei|fern|hoch|wieder|entgegen|voraus|davon|vorüber|empor|auseinander)$/;

function auxOf(inf: string): { haben: boolean; sein: boolean; pp: string } | null {
  const pp = PERFEKT[inf]?.pp ?? ppOf(inf);
  if (!pp) return null;
  const aux = pastOf(inf)?.aux ?? [PERFEKT[inf]?.aux === 'sein' ? 'ist' : 'hat'];
  return { haben: aux.includes('hat'), sein: aux.includes('ist'), pp };
}

/** One main clause without comma: Präteritum ⇄ Perfekt, Futur → Präsens. */
function otherTense(words: string[]): string[] {
  const last = words[words.length - 1];
  // Two verbs joined by und: one of them would be left as it is.
  if (words.some((x) => /^(und|oder|aber|sowie)$/.test(x)) && words.filter((x) => formsOf(x).some((e) => e.form === 'pp' || e.form === 'past')).length > 1) return [];
  const at = (table: Record<Person, string>) => words.findIndex((x) => !!person(table, x));
  const have = at(HABEN), be = at(SEIN), will = at(WERDEN);
  // hat … gegessen → aß …
  for (const [i, table, kind] of [[have, HABEN, 'haben'], [be, SEIN, 'sein']] as const) {
    if (i < 0 || i === words.length - 1) continue;
    const e = formsOf(last).find((x) => x.form === 'pp' && x.w.pos === 'v' && auxOf(infOf(x.w))?.[kind]);
    if (!e || KEEP_PAST.test(infOf(e.w))) continue;
    return praetForms(infOf(e.w), person(table, words[i])!).map((f) => {
      const [v, ...particle] = f.split(' ');
      return join([...words.slice(0, i), v, ...words.slice(i + 1, -1), ...particle]);
    });
  }
  // wird … helfen → hilft …
  if (will >= 0 && will < words.length - 1) {
    const e = formsOf(last).find((x) => x.form === 'inf' && x.w.pos === 'v' && CONJ[infOf(x.w)]);
    if (!e || !/n$/.test(last)) return [];
    const [v, ...particle] = CONJ[infOf(e.w)].forms[person(WERDEN, words[will])!].split(' ');
    return [join([...words.slice(0, will), v, ...words.slice(will + 1, -1), ...particle])];
  }
  if (have >= 0 || be >= 0) return [];
  // aß … → hat … gegessen
  const pasts = words.map((x, i) => ({ i, e: x === x.toLowerCase() || i === 0 ? formsOf(x).filter((f) => f.form === 'past' && f.w.pos === 'v' && !KEEP_PAST.test(infOf(f.w))) : [] })).filter((x) => x.e.length);
  if (pasts.length !== 1 || /^(und|oder|aber)$/.test(words[pasts[0].i + 1] ?? '') || formsOf(last).some((x) => x.form === 'inf' || x.form === 'pp')) return [];
  const { i, e } = pasts[0];
  const out: string[] = [];
  for (const { w, particle } of e) {
    const inf = infOf(w), a = auxOf(inf);
    if (!a || (particle && !` ${words.slice(i + 1).join(' ')}`.endsWith(` ${particle}`))) continue;
    if (!particle && e.some((x) => x.particle && x.particle === last)) continue;
    const apart = !particle && APART.test(last);
    const mid = words.slice(i + 1, words.length - (particle ? particle.split(' ').length : apart ? 1 : 0));
    const who: Person = words.some((x) => /^ich$/i.test(x)) ? 'ich' : PERSONS.slice(1).find((p) => praetForms(inf, p).some((f) => f.split(' ')[0] === words[i].toLowerCase())) ?? 'er';
    for (const table of [a.haben && HABEN, a.sein && SEIN]) if (table) out.push(join([...words.slice(0, i), table[who], ...mid, `${apart ? last : ''}${a.pp}`]));
  }
  return out;
}

/** Lies bitte den Satz → Lest …, Lesen Sie …: the same request to somebody else. */
function otherWhom(words: string[], tail: string): string[] {
  const lead = /^bitte$/i.test(words[0]) ? 1 : 0;
  const v = words[lead]?.toLowerCase();
  // Mein Vater …, Regen macht …: no request.
  if (!v || words.length < lead + 2 || /^(k?ein|mein|dein|sein|ihr|unser)/.test(v) || (words[lead + 1] !== 'bitte' && finiteSet().has(words[lead + 1]))) return [];
  const sie = words[lead + 1] === 'Sie';
  const rest = words.slice(lead + (sie ? 2 : 1));
  // Whose (dein, Ihr) and whom (dich, sich) would have to change with it.
  if ([...rest, ...tail.split(/[^\p{L}]+/u)].some((x) => /^(dich|dir|sich|euch|dein\w*|eue?r\w*|Ihnen|Ihr\w*|du|Sie)$/.test(x))) return [];
  const last = rest[rest.length - 1];
  const whoms = ['du', 'ihr', 'Sie'] as const;
  const found = formsOf(v)
    .filter((e) => e.w.pos === 'v' && !e.w.de.startsWith('sich '))
    .map((e) => infOf(e.w))
    .concat(v === 'lies' ? ['lesen'] : [])
    .filter((inf) => {
      const i = imperative(inf, sie ? 'Sie' : 'du') ?? null, y = sie ? null : imperative(inf, 'ihr');
      const hit = (x: typeof i) => !!x && x.forms.includes(v);
      return (hit(i) || hit(y)) && ((i ?? y)!.particle ? (i ?? y)!.particle === last : true);
    });
  // Füllen … aus: ausfüllen, not füllen.
  const inf = found.find((x) => imperative(x, 'du')?.particle) ?? found[0];
  if (!inf) return [];
  return whoms.flatMap((w) => imperative(inf, w)!.forms.map((f) => join([...words.slice(0, lead), lead ? f : cap(f), w === 'Sie' ? 'Sie' : '', ...rest])));
}

export function sameSay(answer: string, zh: string): string[] {
  const s = answer.trim();
  const end = /[.!?]$/.exec(s)?.[0] ?? '.';
  const [head, ...tail] = s.replace(/[.!?]$/, '').split(', ');
  const words = head.split(' ');
  const out: string[] = [];
  if (end !== '?' && !/[你您]/.test(zh)) out.push(...otherWhom(words, tail.join(' ')));
  if (!out.length && !tail.length) out.push(...otherTense(words));
  return [...new Set(out.map((x) => [x, ...tail].join(', ') + end))].filter((x) => x !== s);
}
