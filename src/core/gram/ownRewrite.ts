// 改写怪 only asks for sentences with its own word (Lucas 2026-12-25「单词怪只考自己句子里的语法」). They come from the word's
// example sentences, and what the player writes is the example itself: only the sentence before the change is built, so no
// answer is made up (自动出的题只问真句子, 1.0.110).
//   时间词放句首   Heute gehe ich ins Kino.                 ← Ich gehe heute ins Kino.
//   加情态动词     Ich muss heute arbeiten.                 ← Ich arbeite heute.   (müssen)
//   改成完成时     Ich habe ein Brot gekauft.               ← Ich kaufe ein Brot.
//   weil 连句      Ich bleibe zu Hause, weil ich krank bin. ← Ich bleibe zu Hause. Ich bin krank.
// The hand-written ones (data/grammar/rewrites.ts) count for every word they have in them. Whatever can't be read for
// sure is left out; test/ownRewrite.test.ts reads every sentence built here again.

import type { Word } from '../types';
import { LEX_PAST } from '../../data/lexicon';
import { PERFEKT } from '../../data/perfekt';
import { CONJ, type Person } from '../../data/verbs';
import { REWRITES, RW_BANKS, type RwItem, type RwKind } from '../../data/grammar/rewrites';
import { big, cutMain, otherFronts, small } from '../clauses';
import { finiteSet } from '../finite';
import { findUse } from '../journal';
import { chunks, readClause } from '../order';
import { exampleLines } from './lines';
import { rwItemTask, nominalItemTask, RW_KINDS } from './rewrite';
import type { GramTask } from './task';
import { weilOf } from './weil';

/** Longer sentences are too much to type out twice. */
const MAX_WORDS = 11;
/** One statement, nothing that makes a second clause (nor a second sentence). */
const PLAIN = /^[A-ZÄÖÜ]((?! - )[^.,;:?!„“"()–—…/])*\.$/;

const bare = (x: string): string => x.trim().replace(/\.$/, '');
const count = (x: string): number => x.split(' ').length;

/** ich (or er) · du · er · wir and sie · ihr, as they stand in the second place. */
const FINITE: Array<[string, string]> = [
  ['können', 'kann kannst kann können könnt'],
  ['müssen', 'muss musst muss müssen müsst'],
  ['wollen', 'will willst will wollen wollt'],
  ['sollen', 'soll sollst soll sollen sollt'],
  ['dürfen', 'darf darfst darf dürfen dürft'],
  ['möchten', 'möchte möchtest möchte möchten möchtet'],
  ['haben', 'habe hast hat haben habt'],
  ['sein', 'bin bist ist sind seid'],
];
const HELPER = new Map<string, { inf: string; p: Person }>();
for (const [inf, fs] of FINITE) fs.split(' ').forEach((f, i) => HELPER.set(f, { inf, p: (['ich', 'du', 'er', 'sie', 'ihr'] as const)[i] }));

/** What does not go with the present: Ich habe gestern … gekauft is no «Ich kaufe gestern …». */
const PAST =
  /(?<![a-zäöüß])(gestern|vorgestern|letzte[nrsm]?|vorige[nrsm]?|vergangene[nrsm]?|früher|damals|schon|bereits|gerade|eben|soeben|endlich|nie|niemals|jemals|je|vor|seit|seitdem|seither|bisher|bislang|bis jetzt|bis heute|neulich|kürzlich|vorhin|letztens|letztendlich|letztlich|lange|längst|zuletzt|einmal|zweimal|dreimal|mal|zuvor|vorher|inzwischen|mittlerweile|noch (gar )?(nicht|nie|kein\w*)|heute (früh|nacht)|(18|19|20)\d\d)(?![a-zäöüß])/i;

/** Ich, Auch ich, Ich selbst: the subject is ich. */
const ME = /^((auch|nur|selbst|sogar) )?ich( |$)/i;

/** Which helper stands second and in which person: kann is ich's or er's, whichever is in the sentence. */
function helperOf(front: string, verb: string, rest: string[]): { inf: string; p: Person } | undefined {
  const h = HELPER.get(verb);
  return h && (h.p === 'er' || h.p === 'ich') && !/^(habe|hat|bin|ist)$/.test(verb) ? { inf: h.inf, p: ME.test(front) || ME.test(rest.join(' ')) ? 'ich' : 'er' } : h;
}

/** The present of this verb for this subject, its separable part last: stehe / auf. */
function present(inf: string, p: Person): [string, string] | null {
  const f = CONJ[inf]?.forms[p];
  if (!f) return null;
  const [core, ...rest] = f.split(' ');
  return [core, rest.join(' ')];
}

const line = (...xs: string[]): string => `${xs.filter(Boolean).join(' ')}.`;

let byPp: Map<string, Array<{ inf: string; aux: string }>> | null = null;
/** gekauft → kaufen (haben). */
function ofParticiple(pp: string): Array<{ inf: string; aux: string }> {
  if (!byPp) {
    byPp = new Map();
    const add = (f: string, inf: string, aux: string) => {
      const l = byPp!.get(f) ?? [];
      if (!l.some((x) => x.inf === inf)) byPp!.set(f, [...l, { inf, aux }]);
    };
    for (const [inf, e] of Object.entries(PERFEKT)) add(e.pp, inf, e.aux);
    for (const [inf, row] of Object.entries(LEX_PAST)) {
      const [, aux, f] = row.split('|');
      if (f) add(f, inf, aux.replace('hat', 'haben').replace('ist', 'sein'));
    }
  }
  return byPp.get(pp) ?? [];
}

/** Heute gehe ich ins Kino. ← Ich gehe heute ins Kino.; an example with the time inside is turned round itself. */
function fronts(de: string, zh: string): RwItem[] {
  const p = cutMain(de);
  if (!p || p.asks || twoVerbs(p.verb, p.rest)) return [];
  const others = otherFronts(de);
  if (!p.subject) {
    const src = others[0], add = src && small(p.front, p.verb), who = src && cutMain(src)?.front;
    // (beide Mannschaften Spieler, viele ihren Arbeitsplatz: two nouns in a row are not one subject.)
    if (!who || /(^| )(?!Herr|Frau|Familie)[A-ZÄÖÜ][a-zäöüß]+ [A-ZÄÖÜ]|^\S+ (ihr|sein|mein|dein|unser|ein|d)(e|en|em)(?![a-zäöüß])/.test(small(who))) return [];
    const ts = timesIn(src);
    // (Der Film beginnt um acht heute.: the bigger time comes first.)
    return ts.includes(add) && (ts.length === 1 || !/^(um|gegen|nachts|abends|morgens)(?![a-zäöüß])/.test(ts[0])) && otherFronts(src).some((x) => x.toLowerCase() === de.toLowerCase()) ? [{ src, add, ans: de, zh }] : [];
  }
  // (Of two times the first one goes in front: Gestern habe ich den ganzen Tag gelesen.)
  const add = timesIn(de)[0];
  if (!add || !movable(de, p.front, add)) return [];
  // Heute hat mich mein Enkel besucht. before Heute hat mein Enkel mich besucht.; small sie for them.
  const you = /您/.test(zh);
  const all = others
    .filter((x) => x.startsWith(`${big(add)} `))
    .reverse()
    .map((x) => (p.front === 'Sie' && !you ? x.replace(` ${p.verb} Sie `, ` ${p.verb} sie `) : /^Ihre? /.test(p.front) && you ? x.replace(` i${p.front.slice(1)}`, ` ${p.front}`) : x));
  return all.length ? [{ src: de, add, ans: all[0], ...(all.length > 1 ? { alts: all.slice(1) } : {}), zh }] : [];
}

/** Ihr Sohn ist sechs und geht seit September in die Schule.: the time belongs to the second verb. */
function twoVerbs(verb: string, rest: string): boolean {
  const more = / (?:und|oder|aber|denn|sondern) (.+)/.exec(` ${rest}`)?.[1].split(' ') ?? [];
  return more.some((x, i) => finiteSet().has(x) && (i < more.length - 1 || !HELPER.has(verb)));
}

/** What reads like a time and is none, or belongs to something else: um eine Woche verschieben, bis zehn zählen, drei Meter
 *  lang, zwei Tabletten am Tag, in meiner Uhr, in einer schönen Zeit leben. */
const NO_TIME =
  /^(im (Monat|Jahr)|am Tag|in der (Stunde|Woche|Minute)|in (Voll|Teil)zeit|bis [a-zäöü]+|endlich|(täg|wöchent|monat|jähr)lich)$|^pro |^um .*(Minuten?|Stunden?|Tagen?|Wochen?|Monate?n?|Jahre?n?)$|(Meter|Kilometer|Zentimeter) lang$|(der|die|eine[rn]?|[mds]einer|ihrer|unserer) Uhr$|(?<!(letzt|nächst|dies|jen|kurz|lang|länger|einig|jed)er) Zeit$/;

/** Can the time go in front alone? Not with schon, nur, praktisch … before it (schon seit gestern goes together), not next to
 *  a phrase it may belong to (vom Kino letzte Woche, am ersten Sonntag im Monat, vom nächsten Jahr an). */
function movable(de: string, front: string, add: string): boolean {
  if (NO_TIME.test(add) || / (Jahre|Monate|Wochen|Tage|Stunden|Minuten)( lang)?$/.test(front) || / kaputt/.test(de)) return false;
  const [head, tail] = bare(de).split(` ${add}`);
  if (/(^| )(schon|erst|nur|noch|bereits|fast|etwa|ungefähr|genau|kurz|praktisch|beinahe|nahezu|mindestens|spätestens|frühestens|ausgerechnet|[a-z]*mal|oft|bis|seit|ab)$| vo[nm] (\S+ )?[A-ZÄÖÜ]\S+$/.test(head)) return false;
  if (/^ ((im (Monat|Jahr)|in der Woche|am Tag|pro|hindurch)( |$)|über [a-zäöüß]+$)/.test(tail) || (/^vo[nm] /.test(add) && / an( |$)/.test(tail))) return false;
  const us = readClause(chunks(bare(de)), true, false)!.units;
  return us[us.findIndex((u) => u.text[0] === add) - 1]?.kind !== 'prep';
}

/** The times that stand behind the verb. */
function timesIn(de: string): string[] {
  const c = readClause(chunks(bare(de)), true, false);
  return (c?.units ?? []).filter((u) => u.kind === 'time').map((u) => u.text[0]);
}

/** Ich muss heute arbeiten. ← Ich arbeite heute. (müssen) */
function modals(de: string, zh: string): RwItem[] {
  const p = cutMain(de);
  if (!p || p.asks || /(?<![a-zäöüß])bitte(?![a-zäöüß])/.test(de)) return [];
  const rest = p.rest.split(' '), inf = rest.pop()!;
  const h = helperOf(p.front, p.verb, rest);
  // (repariert werden, gewesen sein: two verbs in one; zwingen zu gehen: the infinitive is not the modal's)
  if (!h || h.inf === 'haben' || h.inf === 'sein' || !CONJ[inf] || /^(zu|worden|gewesen)$/.test(rest[rest.length - 1] ?? '') || (ofParticiple(rest[rest.length - 1] ?? '').length && /^(werden|haben|sein)$/.test(inf))) return [];
  const f = present(inf, h.p);
  return f ? [{ src: line(p.front, f[0], ...rest, f[1]), add: h.inf, ans: de, zh }] : [];
}

/** Ich habe ein Brot gekauft. ← Ich kaufe ein Brot. */
function perfects(w: Word, de: string, zh: string): RwItem[] {
  const p = cutMain(de);
  if (!p || p.asks || PAST.test(de)) return [];
  const rest = p.rest.split(' '), pp = rest.pop()!;
  const h = helperOf(p.front, p.verb, rest);
  if (h?.inf !== 'haben' && h?.inf !== 'sein') return [];
  const of = ofParticiple(pp).filter((x) => x.aux.split('/').includes(h.inf));
  const inf = (of.find((x) => x.inf === w.de) ?? (of.length === 1 ? of[0] : undefined))?.inf;
  // Die Botschaft hat heute geschlossen.: it is closed, no Perfekt. Jesus ersteht auf: nobody says it.
  const f = inf && !/^(öffnen|schließen|auferstehen)$/.test(inf) ? present(inf, h.p) : null;
  return f ? [{ src: line(p.front, f[0], ...rest, f[1]), ans: de, zh }] : [];
}

/** Ich bleibe zu Hause, weil ich krank bin. ← Ich bleibe zu Hause. Ich bin krank. */
function reasons(de: string, zh: string): RwItem[] {
  const m = /^([^,;:?!„“"()–—…]+), weil ((ich|du|er|sie|es|wir|ihr|man|Sie) [^,;:?!„“"()–—…]+)\.$/.exec(de);
  if (!m) return [];
  const [, main, sub, subj] = m;
  const mid = sub.split(' ').slice(1), v = mid.pop()!;
  const own = big(subj);
  const cands = [line(own, v, ...mid)];
  // aufstehe → stehe … auf
  for (const c of Object.values(CONJ)) for (const f of Object.values(c.forms)) {
    const [core, part] = f.split(' ');
    if (part && part + core === v) cands.push(line(own, core, ...mid, part));
  }
  const back = cands.find((x) => {
    const r = weilOf(x, subj === 'Sie' ? '您' : '');
    return 'ok' in r && r.ok === `weil ${sub}`;
  });
  return back ? [{ src: `${main}. ${back}`, ans: de, zh }] : [];
}

const kept = new Map<string, Map<RwKind, GramTask[]>>();
const plain = (x: string): string => x.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');

/** Every rewrite this word's monster can ask, by kind. */
export function ownRewrites(w: Word): Map<RwKind, GramTask[]> {
  const had = kept.get(w.id);
  if (had) return had;
  const items: Partial<Record<Exclude<RwKind, 'nominal'>, RwItem[]>> = {};
  const add = (k: Exclude<RwKind, 'nominal'>, xs: RwItem[]) => {
    for (const x of xs) if (count(x.ans) <= MAX_WORDS && count(x.src) <= MAX_WORDS + 1 && !(items[k] ?? []).some((y) => y.ans === x.ans)) (items[k] ??= []).push(x);
  };
  for (const { de, zh } of exampleLines(w)) {
    if (!zh) continue;
    if (PLAIN.test(de)) {
      add('front', fronts(de, zh));
      add('modal', modals(de, zh));
      add('perfekt', perfects(w, de, zh));
    } else add('weil', reasons(de, zh));
  }
  // (A noun starts the same in every form, so most sentences are out at a glance.)
  const start = w.art ? plain(w.de).slice(0, 3) : '';
  const has = (...xs: string[]) => xs.some((x) => plain(x).includes(start) && findUse(x, w));
  const out = new Map<RwKind, GramTask[]>();
  for (const k of RW_KINDS) {
    if (k === 'nominal') {
      const ts = REWRITES.filter((r) => has(r.a2, r.b2)).map((r) => nominalItemTask(r));
      if (ts.length) out.set(k, ts);
      continue;
    }
    add(k, RW_BANKS[k].items.filter((x) => has(x.src, x.ans)));
    if (items[k]?.length) out.set(k, items[k]!.map((x) => rwItemTask(k, x)));
  }
  kept.set(w.id, out);
  return out;
}
