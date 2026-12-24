// 关键词 (1.0.115): the words a sentence is made of, in dictionary form. «Ich fahre mit dem Bus zur Arbeit.» → mit · der
// Bus · zu · die Arbeit · fahren. 看中文写整句 gives them at the first levels, later only those the player has never met,
// and all of them for a hint. The verb stands last, as in a dictionary (mit dem Bus fahren), so the endings, the articles
// and the word order stay the player's own work. Pronouns, articles, nicht / kein, und / oder are never given: the Chinese
// says them. A word the list can't place is given as it stands (a name, a rare word), so no sentence asks for a word
// nobody could know.

import { likeAdjective, pluralsOf } from './bothRight';
import { normalize } from './grading';
import { praetForms } from './gram/praet';
import { imperative } from './gram/imperative';
import { findUse } from './journal';
import type { Word } from './types';
import { pastOf, ppOf, secondPast } from '../data/past';
import { PERFEKT } from '../data/perfekt';
import { CONJ, PERSONS } from '../data/verbs';
import { fullForm, objForms, WORDS } from '../data/words';

const k = (v: string) => normalize(v).replace(/ /g, '');

export interface Cue {
  /** What is shown: der Bus, fahren, mit. */
  de: string;
  /** The word of the list, when it is one. */
  w?: Word;
  /** A preposition, jeder, dieser … : in no word book, so only given together with everything else. */
  small?: boolean;
  verb?: boolean;
  /** Which clause it stands in (0, 1 …). */
  clause: number;
}

/** The tense that the Chinese alone does not tell apart. */
export type Tense = 'perf' | 'praet' | 'plusq' | 'passive' | 'passPast' | 'passPerf';
const TENSE_ZH: Record<Tense, string> = { perf: '完成时', praet: '过去式', plusq: '过去完成时', passive: '被动', passPast: '被动的过去式', passPerf: '被动的完成时' };

export interface Cues {
  cues: Cue[];
  tenses: Tense[];
  /** 用完成时 · 主句用过去式，从句用过去完成时: said beside the Chinese. */
  tenseZh?: string;
}

type Form = 'fin' | 'past' | 'pp' | 'inf' | 'imp' | '';
export interface Entry {
  w: Word;
  form: Form;
  /** What stands apart from this form: rufe … an. */
  particle: string;
  plural?: string;
}

const set = (s: string) => new Set(s.split(' '));
/** Never given: the Chinese says them, or they are grammar the player has to put in. */
const SILENT = set(
  'ich du er sie es wir ihr man mich dich ihn uns euch mir dir ihm ihnen sich der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines mein meine meinen meinem meiner meines dein deine deinen deinem deiner deines seine seinen seinem seiner seines ihre ihren ihrem ihrer ihres unser unsere unseren unserem unserer unseres unsre unsren euer eure euren eurem eurer eures und oder aber nicht zu worden was wer wen wem wessen hab',
);
const PREPS = set('mit ohne für gegen um durch an auf in über unter vor hinter neben zwischen nach bei seit von aus gegenüber wegen trotz während statt bis außer ab entlang laut dank innerhalb außerhalb'.replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c]!));
const MELT: Record<string, string> = { am: 'an', ans: 'an', im: 'in', ins: 'in', zum: 'zu', zur: 'zu', vom: 'von', beim: 'bei', aufs: 'auf', fuers: 'für', ums: 'um', uebers: 'über' };
/** Little words with endings, given as jeder, dieser … */
const LITTLE: Array<[RegExp, string]> = [
  [/^jed(er|e|es|en|em)$/, 'jeder'], [/^dies(er|e|es|en|em)$/, 'dieser'], [/^welch(er|e|es|en|em)$/, 'welcher'], [/^jen(er|e|es|en|em)$/, 'jener'],
  [/^all(e|en|er|em|es)$/, 'alle'], [/^einig(e|en|er)$/, 'einige'], [/^mehrere(n|r)?$/, 'mehrere'], [/^solch(e|er|es|en|em)$/, 'solcher'], [/^manch(e|er|es|en|em)$/, 'manche'], [/^beide(n|r|s)?$/, 'beide'],
  [/^etwas$/, 'etwas'], [/^nichts$/, 'nichts'], [/^jemand(en|em)?$/, 'jemand'], [/^niemand(en|em)?$/, 'niemand'], [/^selbst$/, 'selbst'], [/^dass$/, 'dass'], [/^moecht(e|est|en|et)$/, 'möchte'], [/^wuerd(e|est|en|et)$/, 'würde'],
];
/** Said as one thing. */
const PHRASES = ['zu Hause', 'nach Hause', 'zu Fuß', 'zum Glück', 'zum Beispiel', 'wie viel', 'wie viele', 'in Ordnung', 'ab und zu', 'vor allem', 'ein bisschen', 'ein paar', 'gar nicht', 'auf keinen Fall', 'auf jeden Fall', 'zu Bett'].map((x) => ({ x, t: x.split(' ').map(k) }));
/** Not in the list and first in a sentence, where the capital says nothing: how the word is written elsewhere. */
const FIRST: Record<string, string> = {
  eingemachtes: 'Eingemachtes', dieselbe: 'dieselbe', vervollstaendige: 'vervollständigen', waerst: 'wäre', moege: 'möge', schachmatt: 'schachmatt',
  ...Object.fromEntries('qualitativ aufgrund bezüglich hinsichtlich mithilfe anhand gemäß beidseits sowohl keinerlei idealerweise zuallererst irgendwas dies all deren hey oh psst nanu bravo oje kriechend'.split(' ').map((x) => [k(x), x])),
};
const first = (raw: string, next: string): string =>
  FIRST[k(raw)] ?? (/^(Sie|wir)$/.test(next) && /en$/.test(raw) ? raw.toLowerCase() : /(isch|ig|iv|ett)(e|er|es|en)$/.test(raw) && /^[A-ZÄÖÜ]/.test(next) ? raw.toLowerCase().replace(/(e|er|es|en)$/, '') : raw);
/** Comparatives that are words of their own. */
const OWN_DEGREE = set('spaeter frueher lieber weiter eher naeher');
const YOU = /^(Sie|Ihnen|Ihr(e|en|em|er|es)?|Dir|Dich|Dein(e|en|em|er|es)?)$/;
const K2: Record<string, string> = { haette: 'haben', waere: 'sein', koennte: 'können', muesste: 'müssen', duerfte: 'dürfen', sollte: 'sollen', wollte: 'wollen', braeuchte: 'brauchen', wuesste: 'wissen', gaebe: 'geben', kaeme: 'kommen', ginge: 'gehen' };
const SEIN = set('bin bist ist sind seid');
const HABEN = set('habe hast hat haben habt');
const WAR = set('war warst waren wart');
const HATTE = set('hatte hattest hatten hattet');
const WERDEN = set('werde wirst wird werden werdet wurde wurdest wurden wurdet');

let index: Map<string, Entry[]> | null = null;
function lookup(): Map<string, Entry[]> {
  if (index) return index;
  const m = new Map<string, Entry[]>();
  const put = (f: string, e: Entry) => {
    const key = k(f);
    if (!key) return;
    const l = m.get(key) ?? [];
    if (!l.some((x) => x.w === e.w && x.form === e.form && x.particle === e.particle && !x.plural === !e.plural)) l.push(e);
    m.set(key, l);
  };
  for (const w of WORDS) {
    const inf = w.de.replace(/^sich /i, '');
    if (w.pos === 'v' && (CONJ[inf] || CONJ[w.de])) {
      const c = CONJ[inf] ?? CONJ[w.de];
      const particle = c.forms.er.split(' ').slice(1).join(' ');
      const glue = particle.replace(/ /g, '');
      const both = (f: string, form: Form) => {
        const core = f.split(' ')[0];
        put(core, { w, form, particle });
        if (glue) put(glue + core, { w, form, particle: '' });
      };
      for (const p of PERSONS) {
        for (const f of [c.forms[p], ...(c.alt?.[p] ?? [])]) both(f, 'fin');
        for (const f of praetForms(inf, p)) both(f, 'past');
      }
      const base = glue && k(inf).startsWith(k(glue)) ? inf.replace(/ /g, '').slice(glue.length) : inf;
      // Nimm!, Gib … zurück!
      for (const f of imperative(inf, 'du')?.forms ?? []) both(glue ? `${f} ${particle}` : f, 'imp');
      put(inf, { w, form: 'inf', particle: '' });
      if (glue) put(`${glue}zu${base}`, { w, form: 'inf', particle: '' });
      for (const x of [ppOf(inf), PERFEKT[inf]?.pp, secondPast(inf)?.pp]) if (x) put(x, { w, form: 'pp', particle: '' });
      continue;
    }
    if (inf.includes(' ')) continue;
    put(inf, { w, form: '', particle: '' });
    if (!w.art && w.pos !== 'name') continue;
    for (const pl of pluralsOf(w)) for (const f of /[ns]$/.test(pl) ? [pl] : [pl, `${pl}n`]) put(f, { w, form: '', particle: '', plural: w.plOnly ? undefined : pl });
    // des Mannes, des Busses, dem Hause, den Studenten, den Namen, einem Bekannten.
    const more = w.pos === 'name' ? [`${w.de}s`] : likeAdjective(w) ? ['er', 'en', 'em', 'es'].map((e) => w.de.replace(/e$/, '') + e) : w.art === 'die' ? [] : [...['s', 'es', 'e', 'ns', ...(/[^s]s$/.test(w.de) ? ['ses'] : [])].map((e) => w.de + e), ...objForms(w)];
    for (const f of more) put(f, { w, form: '', particle: '' });
  }
  return (index = m);
}

const ENDS = ['', 'e', 'en', 'em', 'er', 'es'];
const DEGREE = ['', 'er', 'st', 'est'];
const plain = (s: string) => s.replace(/aeu/g, 'au').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
/** kleinen, teure, älteste, besser → the adjective. */
function adjective(token: string): Entry | null {
  const m = lookup();
  const t = k(token);
  for (const e of ENDS) {
    if (e && (!t.endsWith(e) || t.length - e.length < 3)) continue;
    const a = e ? t.slice(0, -e.length) : t;
    for (const d of DEGREE) {
      if (d && !a.endsWith(d)) continue;
      const b = d ? a.slice(0, -d.length) : a;
      for (const x of new Set([b, `${b}e`, b.replace(/([lr])$/, 'e$1'), b.replace(/h$/, 'ch'), ...(d ? [plain(b), plain(b).replace(/([lr])$/, 'e$1')] : [])]))
        for (const c of m.get(x) ?? []) if ((c.w.pos === 'adj' && findUse(token, c.w)) || (c.w.pos === 'phr' && e && !d)) return c;
    }
  }
  for (const [bad, good] of [['bess', 'gut'], ['best', 'gut'], ['groesst', 'gross'], ['lieb', 'gern'], ['mehr', 'viel'], ['meist', 'viel'], ['hoh', 'hoch'], ['hoeh', 'hoch'], ['hoechst', 'hoch'], ['naechst', 'nah']])
    if (t.startsWith(bad)) for (const c of m.get(good) ?? []) if (findUse(token, c.w)) return c;
  return null;
}

/** Jobangebot, Vorschule: not in the list, but its last part is, and that part has the article. */
function lastPart(noun: string): Entry | null {
  for (let i = 2; i <= noun.length - 4; i++) {
    const tail = noun[i].toUpperCase() + noun.slice(i + 1);
    const e = (lookup().get(k(tail)) ?? []).find((x) => x.w.art && (x.plural ? x.plural === tail : x.w.de === tail));
    if (e) return e;
  }
  return null;
}
function compound(noun: string): string | null {
  const e = lastPart(noun);
  return e ? `${e.plural ? 'die' : e.w.art} ${noun}` : null;
}

/** What a written word can be: every word of the list it is a form of (fahre, Männern, schönen), the adjective last. */
export function formsOf(token: string): Entry[] {
  const list = lookup().get(k(token)) ?? [];
  const a = adjective(token);
  return a && !list.some((e) => e.w === a.w) ? [...list, a] : list;
}

/** Is it a word at all, one of the list or one of the little ones (nach, dem, jeder)? What is not may be a typo. */
export const isWord = (token: string): boolean => {
  const t = k(token);
  return SILENT.has(t) || PREPS.has(t) || !!MELT[t] || LITTLE.some(([re]) => re.test(t)) || formsOf(token).length > 0;
};

/** The same for a noun, compounds by their last part (Jobangebot → Angebot). */
export function nounForms(token: string): Entry[] {
  const list = (lookup().get(k(token)) ?? []).filter((e) => e.w.art);
  const part = list.length || !/^[A-ZÄÖÜ]/.test(token) ? null : lastPart(token);
  return part ? [part] : list;
}

/** The first word of a side clause. The relative der / die / das is told by its verb, which stands last. */
const SIDE = /^(weil|dass|wenn|ob|obwohl|damit|als|bevor|nachdem|waehrend|seit|seitdem|bis|sobald|falls|sofern|soweit|solange|da|sodass|indem|wer|was|wo|wohin|woher|wie|warum|wann|wieso|wem|wen|wessen|welche[rsnm]?|deren|dessen|denen)$/i;
const MODAL = /^(kann|kannst|koennen|koennt|muss|musst|muessen|muesst|will|willst|wollen|wollt|soll|sollst|sollen|sollt|darf|darfst|duerfen|duerft|mag|magst|moegen|konnte|musste|wollte|sollte|durfte|mochte|moechte|koennte|muesste|duerfte|wuerde|haette|waere)(n|st|t|est|en|et)?$/;
/** Is this word the conjugated verb of a clause (ist, hat, kann, geht, ging)? */
const isFinite = (t: string): boolean =>
  SEIN.has(t) || HABEN.has(t) || WAR.has(t) || HATTE.has(t) || (WERDEN.has(t) && t !== 'werden') || MODAL.test(t) || (lookup().get(t) ?? []).some((e) => e.form === 'fin' || e.form === 'past');

/** Which tense goes where. One clause has one; the Chinese of a sentence with two does not tell which half is meant.
 *  Clauses without a tense don't count (um … zu kaufen, Oh!, Äpfel, Birnen). */
function tenseZh(ts: string[], clause: number[], tense: Array<Tense | undefined>): string | undefined {
  const parts: Array<{ ws: string[]; tense?: Tense }> = [];
  ts.forEach((t, i) => (parts[clause[i]] ??= { ws: [], tense: tense[clause[i]] }).ws.push(t));
  const real = parts.filter((p) => p.tense || (p.ws.some(isFinite) && p.ws[p.ws.length - 2] !== 'zu'));
  const side = real.map((p, i) => {
    const [a = '', b = ''] = PREPS.has(p.ws[0]) && !SIDE.test(p.ws[0]) ? p.ws.slice(1) : p.ws;
    // Als er kam, ging sie: the first one is a side clause when the next one opens with its verb.
    if (p === parts[0]) return SIDE.test(a) && isFinite(real[i + 1]?.ws[0] ?? '');
    return SIDE.test(a) || (/^(der|die|das|den|dem)$/.test(a) && !isFinite(b) && isFinite(p.ws[p.ws.length - 1]));
  });
  const names = (l: typeof real) => [...new Set(l.flatMap((p) => (p.tense ? [TENSE_ZH[p.tense]] : [])))];
  const all = names(real);
  if (!all.length) return undefined;
  if (all.length === 1 && real.every((p) => p.tense)) return `用${all[0]}`;
  const [main, sub] = [false, true].map((x) => names(real.filter((_, i) => side[i] === x)));
  if (side.includes(true) && main.length < 2 && sub.length < 2) return [main.length && `主句用${main[0]}`, sub.length && `从句用${sub[0]}`].filter(Boolean).join('，');
  if (real.length === 2 && !side.includes(true)) return real.flatMap((p, i) => (p.tense ? [`${i ? '后' : '前'}半句用${TENSE_ZH[p.tense]}`] : [])).join('，');
  return `用${all.join('和')}`;
}

const kept = new Map<string, Cues>();

/** The words of one sentence in dictionary form, clause by clause, the verb last in each. */
export function cuesOf(sentence: string): Cues {
  const had = kept.get(sentence);
  if (had) return had;
  const m = lookup();
  const raw: string[] = [];
  const clause: number[] = [];
  let at = 0;
  for (const x of sentence.replace(/[„“"()]/g, ' ').split(/\s+/)) {
    const t = x.replace(/^[^\p{L}0-9]+|[^\p{L}0-9]+$/gu, '');
    if (t) raw.push(t), clause.push(at);
    if (/[,;:.!?]$/.test(x)) at++;
  }
  const ts = raw.map(k);
  const n = raw.length;
  const cap = (i: number) => /^[A-ZÄÖÜ]/.test(raw[i]);
  const opens = (i: number) => i === 0 || clause[i] !== clause[i - 1];
  const last = (i: number) => i === n - 1 || clause[i + 1] !== clause[i];
  const taken = new Array<boolean>(n).fill(false);
  const out: Array<Cue & { i: number }> = [];
  const tense: Array<Tense | undefined> = [];
  const give = (i: number, de: string, more: Partial<Cue> = {}) => out.push({ de, clause: clause[i], i, ...more });
  /** ich … mich, du … dir, sich: the verb of this clause is said of oneself. */
  const oneself = (i: number) => {
    const has = (...xs: string[]) => ts.some((t, j) => clause[j] === clause[i] && xs.includes(t));
    return has('sich') || (has('ich') && has('mich', 'mir')) || (has('du') && has('dich', 'dir')) || (has('wir') && has('uns')) || (has('ihr') && has('euch'));
  };
  const verb = (i: number, e: Entry) => {
    const refl = !!e.w.refl && (/^sich ~/.test(e.w.refl) || oneself(i));
    give(i, refl ? `sich ${e.w.de.replace(/^sich /, '')}` : e.w.de, { w: e.w, verb: true });
  };
  const verbs = (i: number, forms: Form[]) => (m.get(ts[i]) ?? []).filter((e) => e.w.pos === 'v' && forms.includes(e.form));

  for (const ph of PHRASES)
    for (let i = 0; i + ph.t.length <= n; i++)
      if (ph.t.every((t, j) => ts[i + j] === t && !taken[i + j])) {
        ph.t.forEach((_, j) => (taken[i + j] = true));
        give(i, ph.x, { small: true });
      }
  // The participle at the end of a clause and its helper: one verb, and a tense.
  for (let i = 0; i < n; i++) {
    if (cap(i) && !opens(i)) continue;
    const pp = verbs(i, ['pp']).filter((e) => !e.particle);
    if (!pp.length || ts[i - 1] === 'zu') continue; // das Schiff zu verlassen haben
    // ist dem Aufruf gefolgt und wird … spenden: the helper behind the participle belongs to it only without «und» between.
    const near = (s: Set<string>) => ts.findIndex((t, j) => j !== i && !taken[j] && clause[j] === clause[i] && s.has(t) && !(j > i && ts.slice(i, j).some((x) => /^(und|oder)$/.test(x))));
    const by = pp.find((e) => (pastOf(e.w.de)?.aux ?? [PERFEKT[e.w.de]?.aux === 'sein' ? 'ist' : 'hat']).includes('ist'));
    const helper: Array<[number, Tense]> = [[near(WERDEN), ts.some((t, j) => clause[j] === clause[i] && /^wurde/.test(t)) ? 'passPast' : 'passive'], [near(HABEN), 'perf'], [near(HATTE), 'plusq'], ...(by ? ([[near(SEIN), 'perf'], [near(WAR), 'plusq']] as Array<[number, Tense]>) : ts.includes('worden') ? ([[near(SEIN), 'passPerf']] as Array<[number, Tense]>) : [])];
    const h = helper.find(([j]) => j >= 0);
    // hat geöffnet, but ist geöffnet (a state) and das gebrauchte Auto stay adjectives; gehört, bekommt … may be the present.
    if (!h || !(last(i) || taken[i + 1] || h[0] === i + 1 || (ts[i + 1] === 'zu' && h[0] === i + 2) || ts[i + 1] === 'worden' || /^(und|als|wie)$/.test(ts[i + 1]) || PREPS.has(ts[i + 1]) || MELT[ts[i + 1]])) continue;
    taken[i] = taken[h[0]] = true;
    // Er wird es übersehen: the participle looks like the infinitive, and wird … may be the future.
    if (h[1] !== 'passive' || !pp.some((e) => k(e.w.de) === ts[i])) tense[clause[i]] ??= h[1];
    verb(i, (h[1] === 'perf' && SEIN.has(ts[h[0]]) && by) || pp[0]);
  }
  // rufe … an: the verb and what stands apart from it at the end of the clause.
  for (let i = 0; i < n; i++) {
    if (taken[i] || (cap(i) && !opens(i))) continue;
    for (const e of verbs(i, ['fin', 'past', 'imp'])) {
      if (!e.particle) continue;
      const parts = e.particle.split(' ').map(k);
      const j = ts.findIndex((_, x) => x > i && clause[x] === clause[i] && !taken[x] && parts.every((p, y) => ts[x + y] === p) && last(x + parts.length - 1));
      if (j < 0) continue;
      taken[i] = true;
      parts.forEach((_, y) => (taken[j + y] = true));
      if (e.form === 'past' && !verbs(i, ['fin']).some((x) => x.w === e.w)) tense[clause[i]] ??= 'praet';
      verb(i, e);
      break;
    }
  }
  for (let i = 0; i < n; i++) {
    if (taken[i]) continue;
    const t = ts[i];
    if (/^\d/.test(t)) continue;
    const inner = cap(i) && !opens(i);
    if (cap(i) && YOU.test(raw[i])) continue;
    if (!inner) {
      if (t === 'es' || t === 'gibt' || t === 'gab') {
        const g = ts.findIndex((x, j) => clause[j] === clause[i] && /^(gibt|gab)$/.test(x));
        const es = ts.findIndex((x, j) => clause[j] === clause[i] && x === 'es');
        if (g >= 0 && es >= 0 && Math.abs(g - es) <= 1) {
          taken[g] = taken[es] = true;
          if (ts[g] === 'gab') tense[clause[i]] ??= 'praet';
          give(g, 'es gibt', { w: (m.get('geben') ?? []).find((e) => e.w.pos === 'v')?.w, verb: true });
          continue;
        }
      }
      // sein: his, but the verb at the end of a clause (Ich möchte zu Hause sein).
      if (t === 'sein' ? !last(i) : SILENT.has(t)) continue;
      const melt = MELT[t];
      // laut and dank are prepositions only in front of a noun (so laut; laut Wetterbericht).
      if (melt || (PREPS.has(t) && !(last(i) && !opens(i)) && !(/^(laut|dank)$/.test(t) && !/^([A-ZÄÖÜ]|d(er|em|es)$|ein)/.test(raw[i + 1])))) {
        give(i, melt ?? raw[i].toLowerCase(), { small: true });
        continue;
      }
      const little = LITTLE.find(([re]) => re.test(t));
      if (little) {
        give(i, little[1], { small: true });
        continue;
      }
      const k2 = Object.keys(K2).find((x) => t.startsWith(x) && /^(|st|n|t)$/.test(t.slice(x.length)));
      // gingen: said of yesterday far more often than of what might be.
      if (k2 && !/^(soll|woll|gingen$)/.test(t)) {
        const w = (m.get(k(K2[k2])) ?? []).find((e) => e.w.pos === 'v')?.w;
        give(i, `${raw[i].toLowerCase().replace(/(st|n|t)$/, '')}`, { w, verb: true });
        continue;
      }
    }
    const all = m.get(t) ?? [];
    const nouns = all.filter((e) => e.w.art || e.w.pos === 'name');
    const others = all.filter((e) => !e.w.art && e.w.pos !== 'name' && e.w.pos !== 'v');
    const vs = verbs(i, ['fin', 'past', 'inf', 'imp', 'pp']).filter((e) => !e.particle);
    // deinen Namen, den Kollegen: one, though the plural looks the same; die Pilger, viele Fehler: more than one.
    const one = /^((ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed)(en|em|es)|den|dem|des|im|am|zum|beim|vom)$/.test(ts[i - 1] ?? '');
    const many = /^(die|viele|wenige|einige|mehrere|alle|beide|keine|meine|deine|seine|ihre|unsere|eure|diese|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|\d+)$/.test(ts[i - 1] ?? '');
    const more = nouns.find((e) => e.plural);
    const single = nouns.find((e) => !e.plural && e.w.de === raw[i]);
    const noun = (many && more && single?.w === more.w && more.w.art !== 'die' ? more : single) ?? (one ? nouns.find((e) => !e.plural) : undefined) ?? more ?? nouns[0];
    const alone = opens(i) && last(i);
    const named = (e: Entry) => give(i, e.w.pos === 'name' || alone ? raw[i] : e.plural ? `die ${e.plural}` : fullForm(e.w), { w: e.w });
    if (inner) {
      const inf = vs.find((e) => e.form === 'inf');
      // beim Spielen: the verb as a noun, not the plural of das Spiel.
      if (inf && noun?.w.de !== raw[i] && /^(das|beim|zum|im|am|dem|vom)$/.test(ts[i - 1] ?? '')) give(i, `das ${raw[i]}`, { w: inf.w });
      else if (noun) named(noun);
      else {
        const a = adjective(raw[i]);
        if (a) give(i, k(a.w.de) === t ? raw[i] : a.w.de, { w: a.w });
        else if (inf && /^(ein|kein|mein|dein|sein|ihr|unser|euer)(em|es)?$/.test(ts[i - 1] ?? '')) give(i, `das ${raw[i]}`, { w: inf.w });
        else give(i, compound(raw[i]) ?? raw[i]);
      }
      continue;
    }
    // The first word: a noun when it is written like one of ours and no article could stand before it.
    if (cap(i) && noun && !others.length && !(vs.length && (opens(i) && /^(sie|du|ihr|mir|mich|bitte|doch|mal|die|den|das|dem|nicht)$/.test(ts[i + 1] ?? '')))) {
      named(noun);
      continue;
    }
    // kleinen Hund, am gleichen Ort: what stands in front of a noun with an ending is no verb.
    const before = /^[A-ZÄÖÜ]/.test(raw[i + 1] ?? '') && !last(i) && /(e|en|em|er|es)$/.test(t) && !YOU.test(raw[i + 1]) && (i > 0 && !opens(i)) && /^((d(er|ie|as|en|em|es)|im|am|zum|zur|beim|vom|ins|ans)|(ein|kein|mein|dein|sein|ihr|unser|eur|dies|jed)(e|en|em|er|es)?)$/.test(ts[i - 1]);
    if (before) {
      const a = adjective(raw[i]);
      give(i, a ? a.w.de : raw[i].replace(/(en|em|er|es)$/, 'e'), { w: a?.w });
      continue;
    }
    if (OWN_DEGREE.has(t)) {
      give(i, raw[i].toLowerCase(), { w: others[0]?.w ?? adjective(raw[i])?.w });
      continue;
    }
    // ist für vier Personen reserviert: a state, said with the participle.
    const state = vs.find((e) => e.form === 'pp');
    if (state && last(i) && !others.length && ts.some((x, j) => j < i && clause[j] === clause[i] && (SEIN.has(x) || WAR.has(x)))) {
      give(i, raw[i].toLowerCase(), { w: state.w });
      continue;
    }
    const past = vs.find((e) => e.form === 'past');
    const v = vs.find((e) => e.form === 'fin') ?? vs.find((e) => e.form === 'inf') ?? past ?? vs.find((e) => e.form === 'imp');
    const adj = others.length ? null : adjective(raw[i]);
    // laut, bekannt, offen: the list has the adjective; schnell never is schnellen here.
    if (others.length && !(v && v.form === 'fin' && !out.some((c) => c.verb && c.clause === clause[i]) && i <= 2 && !others.some((e) => e.w.pos !== 'adj'))) give(i, others[0].w.de, { w: others[0].w });
    else if (adj && !(v && (v.form === 'fin' || v.form === 'past') && !out.some((c) => c.verb && c.clause === clause[i]) && !/^[A-ZÄÖÜ]/.test(raw[i + 1] ?? ''))) give(i, adj.w.de, { w: adj.w });
    else if (v) {
      // mit übersetzten Clips, schnell behoben: a participle, when the clause has its verb elsewhere or no subject for it.
      const other = ts.some((x, j) => j !== i && clause[j] === clause[i] && isFinite(x) && !taken[j]) || out.some((c) => c.verb && c.clause === clause[i]);
      const part = v === past && (other && /^[A-ZÄÖÜ]/.test(raw[i + 1] ?? '') ? formsOf(raw[i].replace(/e[nrsm]?$/, '')).find((e) => e.form === 'pp') : last(i) && /^(und|aber|oder|sondern)$/.test(ts[clause.indexOf(clause[i])]) ? vs.find((e) => e.form === 'pp') : undefined);
      if (part) {
        give(i, raw[i].toLowerCase().replace(/(t)e[nrsm]?$/, '$1'), { w: part.w });
        continue;
      }
      if (v === past && !/^(war|hatte|konnte|musste|wollte|sollte|durfte|wurde|mochte)/.test(t)) tense[clause[i]] ??= 'praet';
      verb(i, v);
    } else if (vs.length) give(i, raw[i].toLowerCase(), { w: vs[0].w });
    else give(i, cap(i) ? first(raw[i], raw[i + 1] ?? '') : raw[i].toLowerCase());
  }
  // Clause by clause: the rest as it stands, then the verbs, the finite one last (Auto fahren können).
  const cues = out
    .sort((a, b) => a.clause - b.clause || Number(!!a.verb) - Number(!!b.verb) || (a.verb ? b.i - a.i : a.i - b.i))
    .filter((c, i, l) => l.findIndex((x) => x.de === c.de && x.clause === c.clause) === i)
    .map(({ i: _i, ...c }) => c);
  const res = { cues, tenses: tense.filter((x): x is Tense => !!x), tenseZh: tenseZh(ts, clause, tense) };
  if (kept.size > 2000) kept.clear();
  kept.set(sentence, res);
  return res;
}
