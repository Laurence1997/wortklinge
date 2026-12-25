// A2 / B1 / B2 语法线 (游戏设计 十六「语法线」32–111 级; 四「121–200 级」121–171): each rule is asked on the word monster in front of you, from that
// word's own example sentences (语法教学统一框架: the sentence was seen before as 初印象, now the rule is tested in it).
// A rule whose sentence form the word's examples don't show simply doesn't come up on that word.
//
// One builder for all of them: find the rule in the sentence, blank the part that carries it, and either ask for it
// typed (tier 1) or offer the contrast the rule is about (tier 0: stellen / stehen, als / wenn, noch nicht / nicht
// mehr …). Answers are always the sentence's own words, so a right answer is never graded wrong.

import { EXAMPLES, parse } from '../cloze';
import { shuffle, type Rng } from '../rng';
import type { Word } from '../types';
import type { GramSys, GramTask } from './task';
import { objForms, WORDS } from '../../data/words';
import { PREP_VERBS } from '../../data/grammar/prepVerbs';
import { CONJ, PERSONS } from '../../data/verbs';
import { PERFEKT } from '../../data/perfekt';
import { formsOf } from './weil';
import { praetForms } from './praet';

interface Line {
  de: string;
  zh: string;
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();

export function exampleLines(w: Word): Line[] {
  return lines(w);
}

function lines(w: Word): Line[] {
  const out: Line[] = [];
  for (const l of EXAMPLES[w.id] ?? []) {
    const p = parse(l);
    if (p) out.push({ de: tidy(`${p.before}${p.blank}${p.after}`), zh: p.zh });
  }
  return out;
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** The edges of a word. \b only knows a–z: it finds an über in «gegenüber» and none in « über », a Schwei in «Schweiß». */
const L = '(?<![A-Za-zÄÖÜäöüß])';
const R = '(?![A-Za-zÄÖÜäöüß])';

/** A form that can be the verb of a clause (ist, riecht, habe, würde), present, past or subjunctive. */
const finite = (x: string) => [...formsOf(x)].some((f) => /:(pres|past|k2)$/.test(f));

interface Spec {
  sys: GramSys;
  re: RegExp;
  /** Capture group that is blanked. */
  group: number;
  prompt: string;
  rule: string;
  /** The task line for this very answer, where one line can't fit them all. */
  ask?: (ans: string) => string;
  /** Skip a match (false positives the regex can't rule out). */
  skip?: (m: RegExpExecArray, de: string) => boolean;
  /** Choice options for this answer (must contain it); none = typed. */
  options?: (ans: string, m: RegExpExecArray) => string[] | null;
  /** A hint after the prompt, e.g. the infinitive. Null = this match can't be hinted, skip it. */
  hint?: (ans: string, m: RegExpExecArray) => string | null | undefined;
  /** Other answers that are just as right in this sentence. */
  alts?: (ans: string, m: RegExpExecArray, de: string) => string[] | undefined;
  altNote?: (ans: string) => string;
}

function altsOf(sp: Spec, ans: string, m: RegExpExecArray, de: string): Pick<GramTask, 'alts' | 'altNote'> {
  const alts = sp.alts?.(ans, m, de);
  return alts?.length ? { alts, altNote: sp.altNote?.(ans) } : {};
}

/** Every task this spec can make on this word. */
function build(w: Word, sp: Spec): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of lines(w)) {
    const re = new RegExp(sp.re.source, sp.re.flags.replace('g', ''));
    const m = re.exec(de);
    if (!m || !m[sp.group]) continue;
    if (sp.skip?.(m, de)) continue;
    const ans = m[sp.group];
    const at = m.index + m[0].indexOf(ans);
    const hint = sp.hint ? sp.hint(ans, m) : undefined;
    if (hint === null) continue;
    let options = sp.options?.(ans, m) ?? undefined;
    if (sp.options && !options) continue;
    if (options) {
      // Keep the sentence's capital on every option when the blank opens the sentence.
      const first = at === 0;
      options = [...new Set(options.map((o) => (first ? cap(o) : o)))];
      if (!options.includes(ans)) continue;
    }
    out.push({
      sys: sp.sys,
      prompt: `${sp.ask?.(ans) ?? sp.prompt}${hint ? `（${hint}）` : ''} · ${zh}`,
      focus: `${de.slice(0, at)}___${de.slice(at + ans.length)}`,
      answer: ans,
      ...altsOf(sp, ans, m, de),
      options,
      tier: options ? 0 : 1,
      rule: sp.rule,
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
}

/** Whole-sentence choice: the sentence as written against one with the rule broken (word order rules). */
function orderTask(w: Word, sys: GramSys, prompt: string, rule: string, wrongOf: (de: string) => string | null): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of lines(w)) {
    const wrong = wrongOf(de);
    if (!wrong || wrong === de) continue;
    out.push({ sys, prompt, focus: zh, answer: de, options: [de, wrong], tier: 0, rule, full: de, zh, wordId: w.id });
  }
  return out;
}

const pickOne = (rng: Rng, xs: GramTask[]): GramTask | null => {
  if (!xs.length) return null;
  const t = xs[Math.floor(rng() * xs.length)];
  return t.options ? { ...t, options: shuffle(rng, [...t.options]) } : t;
};

// ---- 32 双向介词 wo / wohin, woher, 位置动词 -----------------------------------------------------------------

// 试玩 #90: a two-way preposition that a verb takes as its fixed partner (sich halten an, denken an, warten auf) asks
// no Wo? / Wohin?: its case belongs to the verb. Per preposition, the verb forms that pair with it (with a separable
// particle: the stem form and the particle as two words, «nehme … teil»).
// Verbs that just as often stand with a real place (hängt an der Wand, arbeitet an der Schule, auf dem Platz ankommen).
const SPATIAL_TOO = new Set(['hängen', 'arbeiten', 'bestehen', 'ankommen', 'verlieren', 'teilen', 'eintragen', 'eintreten', 'beißen', 'geraten', 'pfeifen', 'halten']);
const REFL = new Set(['mich', 'dich', 'sich', 'uns', 'euch']);
const PARTICLES = ['vorbei', 'zurück', 'heraus', 'teil', 'fest', 'nach', 'auf', 'aus', 'ein', 'mit', 'an', 'ab', 'zu', 'weg', 'her', 'hin', 'vor', 'um'];
let pairedVerbs: Map<string, Array<{ ws: string[]; kasus: string }>> | null = null;
function prepPartners(prep: string): Array<{ ws: string[]; kasus: string }> {
  if (!pairedVerbs) {
    pairedVerbs = new Map();
    for (const v of PREP_VERBS) {
      if (!v.fixed) continue;
      const ws = v.combo.replace(/\+.*$/, '').replace(/\b(sich|jdn\.|jdm\.|etw\.)(\/\S+)?/g, '').trim().split(/\s+/).filter((x) => x !== v.prep);
      // «es liegt an», «es fehlt an»: only together with es (das Buch liegt an der Wand is a place).
      const withEs = ws[0] === 'es';
      const lemma = withEs ? ws[1] : ws[0];
      if (!lemma || !/^[a-zäöüß]{3,}$/.test(lemma) || (SPATIAL_TOO.has(lemma) && !v.reflexive)) continue;
      const c = CONJ[lemma];
      const part = PARTICLES.find((x) => lemma.startsWith(x) && lemma.length > x.length + 2);
      const base = part ? lemma.slice(part.length) : '';
      // Separable: CONJ writes «nehme teil» (or, for some, «teilnehme»); the base verb's forms give the split ones.
      const sepC = !!c && c.forms.ich.includes(' ');
      const baseC = part ? CONJ[base] : undefined;
      const list = pairedVerbs.get(v.prep) ?? [];
      // A reflexive pairing only counts with its pronoun (sich halten an ≠ an der Kasse halten).
      const es = withEs ? ['es'] : v.reflexive ? ['@refl'] : [];
      const add = (ws: string[]) => list.push({ ws: [...ws.map((x) => x.toLowerCase()), ...es], kasus: v.kasus });
      if (part && (sepC || baseC)) {
        const pp = PERFEKT[lemma]?.pp ?? (PERFEKT[base] ? part + PERFEKT[base].pp : undefined);
        for (const f of [lemma, `${part}zu${base}`, ...(pp ? [pp] : [])]) add([f]);
        const bforms = new Set<string>([base, base.replace(/e?n$/, ''), ...Object.values((sepC ? c : baseC)!.forms).map((f) => f.split(' ')[0]), ...PERSONS.flatMap((q) => praetForms(sepC ? lemma : base, q)).map((f) => f.split(' ')[0])]);
        // aufpassen auf: the particle is the preposition itself, so the split form needs it twice (Pass auf die Straße auf).
        for (const f of bforms) add([f, part === v.prep ? `${part}#2` : part]), add([part + f]);
      } else {
        const forms = new Set<string>([lemma, lemma.replace(/e?n$/, ''), ...(c ? Object.values(c.forms) : []), ...PERSONS.flatMap((q) => praetForms(lemma, q)), ...(PERFEKT[lemma] ? [PERFEKT[lemma].pp] : [])]);
        for (const f of forms) {
          add([f]);
          if (part && !c && f.startsWith(part) && f.length > part.length + 1) add([f.slice(part.length), part]);
        }
      }
      pairedVerbs.set(v.prep, list);
    }
  }
  return pairedVerbs.get(prep) ?? [];
}
function prepObjectVerb(prep: string, art: string, de: string): boolean {
  const all = de.toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean);
  const toks = new Set(all);
  const has = (x: string) => (x.endsWith('#2') ? all.filter((t) => t === x.slice(0, -2)).length >= 2 : toks.has(x));
  // The article must fit the pairing's case (ich warte auf dem Bahnsteig is a place, warten auf takes Akk.).
  const fits = (k: string) => (k === 'A' ? ['den', 'die', 'das', 'einen', 'eine', 'ein'] : k === 'D' ? ['dem', 'den', 'der', 'einem', 'einer'] : [art]).includes(art.toLowerCase());
  return prepPartners(prep.toLowerCase()).some(({ ws, kasus }) => fits(kasus) && ws.every((x) => (x === '@refl' ? [...REFL].some((r) => toks.has(r)) : has(x))));
}

const OTHER_ART: Record<string, string> = { dem: 'einem', einem: 'dem', den: 'einen', einen: 'den', das: 'ein', ein: 'das', die: 'eine', eine: 'die', der: 'einer', einer: 'der', des: 'eines', eines: 'des' };
/** Nouns that only stand with der / die / das in these sentences (in der Nähe, auf dem Land, des Himmels). */
const NO_EIN = new Set(
  ('Nähe Suche Land Welt Mitte Innenstadt Altstadt Natur Erde Sonne Himmel Griff Zwischenzeit Vergangenheit Gegenwart Zukunft Süden Westen Osten Norden Öffentlichkeit Reihe Lage Regel Tat Höhe Probe ' +
    'Sprung Quere Klemme Vordergrund Palme Internet Heimweg Rückweg Lunge Kehle Kinn Stirn Nase Börse Gastronomie Kälte Dunkelheit Dämmerung Luft Mars Mond Weltraum Kosmos Universum Bibel Antike Karibik ' +
    'Ostküste Bundesrepublik Sowjetunion Umgebung Not Zeit Titelseite Tagesordnung Obhut Fürsorge Wildnis Ruhestand Knast Restmüll Biomüll Müll Fußboden Boden Unschuld Einsamkeit Realität Moral ' +
    'Gesellschaft Politik Grund Hälfte Horizont Schulzeit Luftwaffe Armee Urlaub Uhr Jagd Woche Nacht Praxis Wetter Mittelalter Eishockey Alltag Datenschutz Adel Neid Terror Anstand Gleichgewicht ' +
    'Selbstbewusstsein Straßenverkehr Verkehr Wasser Regen Schnee Nebel Geld Frieden Mindestlohn Lebensunterhalt Unterricht Studium Landwirtschaft Industrie Last Forschung Architektur Volk Verlängerung').split(' '),
);
let formNum: Map<string, 'sg' | 'pl' | 'both'> | null = null;
/** Whether a noun form is singular, plural or both (Fenster), from the word list; undefined for names and unknown words. */
function nounNumber(form: string): 'sg' | 'pl' | 'both' | undefined {
  if (!formNum) {
    formNum = new Map();
    const add = (f: string, n: 'sg' | 'pl') => formNum!.set(f, formNum!.has(f) && formNum!.get(f) !== n ? 'both' : n);
    for (const w of WORDS) {
      if (w.pos !== 'n' || !w.art) continue;
      if (!w.plOnly) for (const f of [w.de, ...objForms(w), ...(w.art === 'die' ? [] : [`${w.de}s`, `${w.de}es`])]) add(f, 'sg');
      if (w.pl && w.pl !== '-') for (const f of [w.pl, `${w.pl}n`]) add(f, 'pl');
    }
  }
  return formNum.get(form);
}
/** 1.0.110: the blank asks for the case, so ein and der of the same case both count (auf dem / auf einem Tisch). Not before a plural (in den Bergen) or a name (in der Schweiz). */
function otherArticle(ans: string, m: RegExpExecArray, de: string): string[] | undefined {
  const o = OTHER_ART[ans.toLowerCase()];
  const noun = /^[^a-zäöüßA-ZÄÖÜ]*([A-ZÄÖÜ][A-Za-zäöüßÄÖÜ-]+)/.exec(de.slice(m.index + m[0].indexOf(ans) + ans.length))?.[1];
  if (!o || !noun) return undefined;
  // «in einer Stunde» (from now) is not «in der Stunde», «eines Tages» not «des Tages».
  if (/^ein/i.test(ans) && /^(Stunde|Woche|Sekunde|Minute|Jahr|Tag|Monat|Moment|Augenblick|Tages|Nachts|Abends|Morgens)$/.test(noun)) return undefined;
  // In the genitive the noun carries its -(e)s (des Himmels).
  if (/^d/i.test(ans) && [noun, noun.replace(/s$/, ''), noun.replace(/es$/, '')].some((x) => NO_EIN.has(x))) return undefined;
  const num = nounNumber(noun);
  return num === 'sg' || (num === 'both' && !/^(die|den)$/.test(ans.toLowerCase())) ? [o] : undefined;
}

/** The preposition belongs to a noun, an adjective or a verb outside the list (Interesse an, stolz auf, Angst vor, ein
 *  Bericht über): nobody asks Wo? or Wohin? there. Per preposition, tested on the whole sentence. */
const OWN_CASE: Record<string, RegExp> = {
  an: /Interess|interessier|Schuld|Gedanke|Gedenken|Erinner|erinner|Anforderung|gewöhn|Mangel|Bedarf|zweif|Zweif|Anteil|beteilig|Beteilig|Kritik|[Gg]laub|Vorteil|orientier|starb|sterb|stirb|gestorben/,
  auf: /Lust|Rabatt|Auswirk|Einfluss|Rücksicht|Anspruch|(?<![A-Za-z])Recht(?![a-z])|Appetit|Angriff|Anschlag|Hinblick|vorbereit|Vorbereit|Bezug|[Aa]ntwort|Toast|[Vv]erzicht|stolz|böse|neidisch|eifersüchtig|schimpf|einig|verw[ei]+s|zugreif|Zugriff|schließen|Amtszeit|Hoffnung|gespannt|reagier|[Hh]inweis|hinwies|(?<![a-zäöüß])aus sein|auf einen (Kaffee|Tee|Dollar|Euro)|[Bb]is auf/,
  vor: /Angst|[Ff]urcht|fürcht|Schutz|schütz|Respekt|flieh|flieg|floh|flücht|Flucht|kapitulier|[Ww]arn|weglauf|weggelaufen|[Ee]kel|Scheu|versteck|[Nn]ach wie vor/,
  in: /verlieb|besteh|bestand|erfahren|involvier/,
  unter: /(?<![a-zäöüß])(leid|litt)/,
  über: /[Ss]prech|sprich|sprach|gesproch|[Rr]ede|[Bb]ericht|[Ll]ach|[Ff]reu|froh|[Ää]rger|aufreg|aufgeregt|[Dd]iskut|Diskussion|[Ss]treit|stritt|[Ii]nformier|Information|[Dd]enk|[Dd]acht|wunder|[Kk]lag|[Bb]eschw|Kontrolle|Überblick|schreib|schrieb|Buch|Bücher|Film|Artikel|Aufsatz|Vortrag|Witz|[Ee]rzähl|wissen|[Ww]eiß|wusst|lern|[Vv]erfüg|[Hh]errsch|[Ee]ntsch[ei]+d|[Uu]rteil|Gespräch|[Uu]nterh[aie]+lt|lustig|traurig|glücklich|enttäusch|überrasch|staun|hinweg|Meinung|Geschicht|Dokumentation|Nachricht|Klarheit|Macht|[Aa]bstimm|[Bb]erat|nachgedacht|erfahren|[Aa]ufklär|schimpf|jammer|Sorgen|Gedanken|[Ll]üg|gelogen|[Ss]pott|mecker|Übersicht|Enthüllung|Auskunft|Kolumne|geeinigt|einig(en|t|te|ten) (uns|sich|euch)|(uns|sich|euch) einig|abgestimmt|[Bb]enachrichtig|Unmut|berät|beriet|Kommando|(?<![a-zäöüß])wach(t|en|te|ten)(?![a-zäöüß])|die Runden|Million|Periode|Termin|einen Bekannten|eine Bekannte|Seiteneingang|finanzier|Funkgerät|Nahrung|Anzeige|Agentur|Plattform|das Internet|seit über/,
};
/** Said with either case, only seen another way: auf den / auf dem Tisch trommeln, das Wort in das / in dem Heft notieren. */
const EITHER_CASE = /trommel|platzier|[Nn]otier|insperr|ingesperrt|festbind|festgebunden|ausbreit|ausgebreitet|verkriech|verkroch|aufschreib|aufgeschrieben|integrier|aufgenommen/;
const TWOWAY: Spec = {
  sys: 'twoway',
  re: new RegExp(`${L}(in|an|auf|über|unter|vor|hinter|neben|zwischen) (dem|den|der|die|das|einem|einen|einer|eine|ein) (?=[A-ZÄÖÜ])`),
  group: 2,
  prompt: '双向介词：填冠词（Wo? 第三格 / Wohin? 第四格）',
  rule: '双向介词（in, an, auf, über, unter, vor, hinter, neben, zwischen）：在哪里（Wo?）用第三格，去哪里、放到哪里（Wohin?）用第四格；从上面越过、横过去（über die Straße gehen, die Brücke über den Fluss）用第四格；说时间（Wann?）用第三格（vor dem Essen, in einer Stunde）。',
  // vor + time (vor einem Jahr) and fixed phrases are not places.
  // 1.0.50 (语法体检): «es kommt auf … an» (it depends on) is no place either.
  // An den Bäumen vorbei, unter der Brücke hindurch: the way past or through takes the dative although somebody moves.
  skip: (m, de) =>
    (m[1] === 'vor' && /\b(Jahr|Jahren|Monat|Monaten|Woche|Wochen|Tag|Tagen|Stunde|Stunden|Minute|Minuten)\b/.test(de.slice(m.index))) ||
    !!OWN_CASE[m[1]]?.test(de) ||
    EITHER_CASE.test(de) ||
    /^[^,.!?]* (vorbei|durch|hindurch|entlang)(?![a-zäöüß])/.test(de.slice(m.index)) ||
    prepObjectVerb(m[1], m[2], de) ||
    (m[1] === 'auf' && /\b(kommt|kommen|kam|ankommen)\b/.test(de) && /\ban[.!?,]|\bankommen\b/.test(de)),
  alts: otherArticle,
  altNote: (a) => `格对了。这句原来用的是 ${a}。`,
};

const PLACES = 'Arzt|Ärztin|Zahnarzt|Bäcker|Metzger|Friseur|Amt|Bahnhof|Supermarkt|Markt|Post|Bank|Apotheke|Flughafen|Rathaus|Kino|Training|Arbeit|Schule|Uni|Universität|Haltestelle|Kiosk|Hausarzt|Notarzt|Notaufnahme|Bürgeramt|Jobcenter|Ausländerbehörde|Konsulat|Fitnessstudio|Schwimmbad|Strand|Sport|Kurs|Unterricht|Kindergarten|Kita|Krankenhaus|Termin';
const WOHER: Spec = {
  sys: 'woher',
  re: new RegExp(`\\b(zum|zur|beim|vom) (${PLACES})\\b`),
  group: 1,
  prompt: '去哪 / 在哪 / 从哪：选介词',
  rule: '去哪里：zum / zur（zum Arzt）；在哪里：beim / bei der（beim Arzt）；从哪里来：vom / von der（vom Arzt）。',
  options: (a) => (a.toLowerCase() === 'zur' ? ['zur', 'bei der', 'von der'] : ['zum', 'beim', 'vom']),
  // 1.0.50 (语法体检): «der Eingang vom Kino» is «of the cinema», not «from where» (and beim would fit as well).
  // Bought or fetched: Brötchen vom Bäcker and beim Bäcker are both right, and so is dich vom / beim Arzt abholen.
  skip: (m, de) =>
    (m[1] === 'vom' && /[a-zäöüß,] [A-ZÄÖÜ][a-zäöüß]+ $/.test(de.slice(0, m.index))) ||
    (/^(beim|vom)$/.test(m[1]) && /^(Arzt|Zahnarzt|Hausarzt|Bäcker|Metzger|Friseur|Kiosk|Supermarkt|Markt)$/.test(m[2]) && /hol|kauf/i.test(de)),
};

const POS_PAIR: Record<string, string> = { stelle: 'stehe', stellst: 'stehst', stellt: 'steht', stellen: 'stehen', lege: 'liege', legst: 'liegst', legt: 'liegt', legen: 'liegen' };
for (const [a, b] of Object.entries(POS_PAIR)) POS_PAIR[b] = a;
const POS_VERB: Spec = {
  sys: 'posVerb',
  re: /\b(stelle|stellst|stellt|stellen|stehe|stehst|steht|stehen|lege|legst|legt|legen|liege|liegst|liegt|liegen)\b/,
  group: 1,
  prompt: '放（Wohin?）还是在（Wo?）：选对的动词',
  rule: 'stellen / legen：把东西放到某处（动作，Wohin? + 第四格）；stehen / liegen：东西在某处（状态，Wo? + 第三格）。',
  // Separable or fixed uses (aufstehen, vorstellen, es liegt an …) are not the place pair.
  skip: (m, de) => /\b(auf|an|vor|fest|her|aus|zu|ein|ab|um|still|bereit|hin|fern|zurück|dar|weg)[.!?,]/.test(de.slice(m.index)) || /\bsich\b|\b(mich|dich|uns|euch)\b/.test(de) || !/\b(?:(?:auf|in|an|unter|über|neben|hinter|vor|zwischen) (?:dem|den|der|die|das|einem|einen|einer|eine|ein|meinem|meinen|meiner|meine|mein|deinem|deinen|deiner|deine|dein|seinem|seinen|seiner|seine|sein|ihrem|ihren|ihrer|ihre|unserem|unseren|unserer|unsere)|im|am|ins|aufs)\b/.test(de),
  options: (a) => {
    const k = a.toLowerCase();
    return POS_PAIR[k] ? [k, POS_PAIR[k]] : null;
  },
};

// ---- 35 双宾语顺序 -----------------------------------------------------------------------------------------

const DAT_PRON = '(mir|dir|ihm|Ihnen)';
const DBL_OBJ = new RegExp(`${L}${DAT_PRON} ((den|die|das|einen|eine|ein|meinen|meine|mein|deinen|deine|dein) ([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+))${R}`);
/** The noun behind the pronoun is an object for sure: its article says so (den, einen, meinen), or the subject stands in
 *  front of the pronoun — a pronoun, the first words of the clause, or the you of a command. «… hat mir die Ärztin
 *  erklärt», «Fällt dir ein Beispiel ein?»: there the noun is the subject, and both orders are right. */
function objectAfter(head: string, art: string, asks: boolean): boolean {
  if (/^(den|einen|meinen|deinen)$/.test(art)) return true;
  const ws = head.split(' ').filter(Boolean);
  if (ws.some((x) => /^(ich|du|er|wir|man|sie|ihr|wer)$/i.test(x))) return true;
  const v = ws.findIndex((x, i) => i > 0 && finite(x));
  if (v > 0) return /^(Der|Ein|Mein|Dein|Sein|Unser)$/.test(ws[0]) || /^(Die|Das|Eine|Meine|Deine|Seine|Unsere)$/.test(ws[0]) || (v === 1 && NAMES_1.test(ws[0]));
  return !asks && ws.length > 0 && formsOf(ws[0].toLowerCase()).has('imp');
}
const NAMES_1 = /^(Tom|Maria|Lina|Anna|Mama|Papa|Oma|Opa|Peter|Paul|Max|Lisa|Julia)$/;
/** Swap the two objects: (dative pronoun)(article noun) → (article noun)(dative pronoun); es/ihn + dative the other way. */
export function dblObjWrong(de: string): string | null {
  if (/\b([Ll]ass|[Ll]asst|[Ll]assen|[Ll]ässt|ließ)\b/.test(de)) return null;
  let m = DBL_OBJ.exec(de);
  if (m && !/^(Woche|Wochen|Jahr|Jahre|Stunde|Stunden|Tag|Tage|Monat|Minute|Minuten|Weile|Zeit|Umständen)$/.test(m[4])) {
    const before = de.slice(0, m.index);
    const after = de.slice(m.index + m[0].length);
    const clause = `${before.slice(Math.max(...[',', ';', ':', '.', '!', '?', '–', '„'].map((x) => before.lastIndexOf(x))) + 1)}`.trim();
    const rest = after.split(/[,;:.!?–]/)[0];
    if (/(^|\s)(von|vor|mit|zu|bei|nach|aus|hinter|neben|über|unter|an|in|auf|zwischen|gegenüber|außer|wie|als|und)$/.test(clause)) return null;
    // Es ist mir eine Ehre: no object at all. eine Reihe von Fragen, eine Schachtel Streichhölzer: the noun goes on.
    if (/(^|\s)([Ii]st|[Ss]ind|[Ww]ar|[Ww]aren|[Ww]äre|sei|[Bb]in|[Bb]ist|[Ww]ird|[Ww]erden|[Ww]urde)(?=\s|$)/.test(`${clause} ${rest}`)) return null;
    if (/^ (von|vom|des|der|für|am|im|in|an|aus|über|und|oder|zu|zum|zur|mit|auf|als|[A-ZÄÖÜ])/.test(after)) return null;
    if (!objectAfter(clause, m[3], /\?/.test(after))) return null;
    return `${before}${m[2]} ${m[1]}${after}`;
  }
  m = new RegExp(`${L}(ihn) ${DAT_PRON}${R}`).exec(de);
  if (m) return de.slice(0, m.index) + `${m[2]} ${m[1]}` + de.slice(m.index + m[0].length);
  return null;
}

// ---- 37 冠词后缀规律 ---------------------------------------------------------------------------------------

const SUFFIX: Array<[RegExp, 'der' | 'die' | 'das', string]> = [
  [/ung$/, 'die', '-ung'],
  [/heit$/, 'die', '-heit'],
  [/keit$/, 'die', '-keit'],
  [/schaft$/, 'die', '-schaft'],
  [/tion$/, 'die', '-tion'],
  [/sion$/, 'die', '-sion'],
  [/tät$/, 'die', '-tät'],
  [/ei$/, 'die', '-ei'],
  [/ik$/, 'die', '-ik'],
  [/chen$/, 'das', '-chen'],
  [/lein$/, 'das', '-lein'],
  [/ment$/, 'das', '-ment'],
  [/ium$/, 'das', '-ium'],
  [/ling$/, 'der', '-ling'],
  [/ismus$/, 'der', '-ismus'],
];

export function suffixTask(w: Word, rng: Rng): GramTask | null {
  if (w.pos !== 'n' || !w.art || w.de.length < 5 || /\s/.test(w.de)) return null;
  const hit = SUFFIX.find(([re]) => re.test(w.de));
  // Only words that keep the rule; exceptions are not taught as the rule.
  if (!hit || hit[1] !== w.art) return null;
  return {
    sys: 'artSuffix',
    prompt: `看词尾选冠词：${hit[2]} 结尾的名词`,
    focus: `___ ${w.de}（${w.zh}）`,
    answer: w.art,
    options: shuffle(rng, ['der', 'die', 'das']),
    tier: 0,
    rule: '-ung / -heit / -keit / -schaft / -tion / -tät / -ei / -ik 是阴性 die；-chen / -lein / -ment / -ium 是中性 das；-ling / -ismus 是阳性 der。',
    full: `${w.art} ${w.de}`,
    wordId: w.id,
  };
}

// ---- 41 比较级、最高级、als / wie ----------------------------------------------------------------------------

const ADJ = new Set(WORDS.filter((x) => x.pos === 'adj').map((x) => x.de.toLowerCase()));
const IRREG_COMP: Record<string, string> = { besser: 'gut', lieber: 'gern', mehr: 'viel', höher: 'hoch', näher: 'nah', teurer: 'teuer', dunkler: 'dunkel', größer: 'groß', besten: 'gut', liebsten: 'gern', meisten: 'viel', höchsten: 'hoch', nächsten: 'nah', größten: 'groß' };
const deUml = (x: string) => x.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
/** The base adjective of a comparative / superlative, when it is a known word (else the task is skipped). */
export function baseAdj(form: string, end: RegExp): string | null {
  const f = form.toLowerCase();
  if (IRREG_COMP[f]) return IRREG_COMP[f];
  const stem = f.replace(end, '');
  for (const c of [stem, deUml(stem)]) if (ADJ.has(c)) return c;
  return null;
}
const COMP: Spec = {
  sys: 'compare',
  re: /\b([a-zäöüß]{3,}er) als\b/,
  group: 1,
  prompt: '填比较级',
  rule: '比较级：形容词 + er，再加 als（älter als, frischer als）；单音节的 a / o / u 常变音，gut → besser，gern → lieber，viel → mehr。',
  hint: (a) => baseAdj(a, /er$/),
};
const SUP: Spec = {
  sys: 'compare',
  re: /\bam ([a-zäöüß]{3,}(?:e)?sten)\b/,
  group: 1,
  prompt: '填最高级（am …sten）',
  rule: '最高级：am + 形容词 + (e)sten（am schnellsten, am besten, am liebsten）。',
  // «am nächsten Morgen» is an ordinary adjective in front of its noun.
  skip: (m, de) => m[1] === 'nächsten' && /^ [A-ZÄÖÜ]/.test(de.slice(m.index + m[0].length)),
  hint: (a) => baseAdj(a, /e?sten$/),
};
const ALS_WIE: Spec = {
  sys: 'compare',
  re: /\b(?:so [a-zäöüß]+ (wie)|[a-zäöüß]{3,}er (als))\b/,
  group: 0,
  prompt: '比较：als 还是 wie',
  rule: '不一样用比较级 + als（größer als）；一样用 so … wie（so groß wie）。',
};
function alsWieTask(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of lines(w)) {
    const m = /\b(?:so [a-zäöüß]+ (wie)|([a-zäöüß]{3,}er) (als))\b/.exec(de);
    if (!m) continue;
    const ans = m[1] ?? m[3];
    if (m[2] && !baseAdj(m[2], /er$/)) continue;
    const at = m.index + m[0].lastIndexOf(ans);
    out.push({ sys: 'compare', prompt: `${ALS_WIE.prompt} · ${zh}`, focus: `${de.slice(0, at)}___${de.slice(at + ans.length)}`, answer: ans, options: ['als', 'wie'], tier: 0, rule: ALS_WIE.rule, full: de, zh, wordId: w.id });
  }
  return out;
}

// ---- 45 第一位连接副词（倒装）、否定进阶 ----------------------------------------------------------------------

/** deshalb / trotzdem / dann / sonst … at the start of a clause: the verb comes right after it. Wrong = subject first. */
function connWrong(de: string): string | null {
  const m = /(^|, (?:und )?|\bund )(Deshalb|deshalb|Deswegen|deswegen|Trotzdem|trotzdem|Dann|dann|Sonst|sonst|Darum|darum|Danach|danach) ([a-zäöüß]+) ([a-zäöüßA-ZÄÖÜ]+)\b/.exec(de);
  if (!m) return null;
  const [, lead, adv, verb, subj] = m;
  // The subject must be a pronoun or a name-like word, and the verb a finite verb (not an infinitive at the end).
  if (!/^(ich|du|er|sie|es|wir|ihr|man|Sie)$/.test(subj)) return null;
  if (/^(ich|du|er|sie|es|wir|ihr|man|nicht|noch|auch|schon|immer)$/.test(verb)) return null;
  const start = m.index + lead.length;
  const end = m.index + m[0].length;
  return de.slice(0, start) + `${adv} ${subj} ${verb}` + de.slice(end);
}

const NEG_ADV: Spec = {
  sys: 'negAdv',
  re: /\b(noch nicht|nicht mehr)\b(?! als)/,
  group: 1,
  prompt: '选 noch nicht 还是 nicht mehr',
  rule: 'noch nicht = 还没有（以后会）；nicht mehr = 不再（以前是）。名词前：noch kein … / kein … mehr。',
  options: () => ['noch nicht', 'nicht mehr'],
};

// ---- 55 第二虚拟式 ------------------------------------------------------------------------------------------

const K2_BASE: Record<string, string> = { würde: 'werden', würdest: 'werden', würden: 'werden', würdet: 'werden', hätte: 'haben', hättest: 'haben', hätten: 'haben', hättet: 'haben', wäre: 'sein', wärst: 'sein', wären: 'sein', wäret: 'sein', könnte: 'können', könntest: 'können', könnten: 'können', könntet: 'können' };
const K2: Spec = {
  sys: 'k2',
  re: /\b(würde|würdest|würden|würdet|hätte|hättest|hätten|hättet|wäre|wärst|wären|wäret|könnte|könntest|könnten|könntet)\b/,
  group: 1,
  prompt: '第二虚拟式：填变位',
  rule: '第二虚拟式（客气、愿望、假设）：hätte gern、wäre、könnte，其他动词多用 würde + 不定式。',
  hint: (a) => K2_BASE[a.toLowerCase()],
};

// ---- 61 将来时 werden -------------------------------------------------------------------------------------

const WERDEN_P = '(werde|wirst|wird|werden|werdet)';
/** The word at the end is the infinitive of the future. vergessen, erhalten … are participles too: those count only when a
 *  person does it (Ich werde das nie vergessen; Die Termine werden nach Datum vergeben is the passive). */
function futureVerb(x: string, de: string): boolean {
  const f = formsOf(x);
  if (!f.size) {
    const base = /^(?:an|auf|aus|ein|gut|mit|ver|vor|weg|zu)([a-zäöüß]{4,})$/.exec(x)?.[1];
    return !!base && formsOf(base).has('inf');
  }
  if (!f.has('inf') || /^ge[a-zäöüß]+(t|en)$/.test(x)) return false;
  return !f.has('pp') || /\b(werde ich|ich werde|wirst du|du wirst|werden wir|wir werden|(er|sie) wird|wird (er|sie))\b/i.test(de);
}
const FUTURE: Spec = {
  sys: 'future',
  re: new RegExp(`\\b${WERDEN_P}\\b([^.!?,]* )([a-zäöüß]+en)[.!?]`),
  group: 1,
  prompt: '将来时：填 werden 的变位',
  rule: '将来时和推测：werden 变位放第二位，动词原形放句末（Ich werde morgen anrufen. Er wird krank sein.）。',
  // A participle at the end is the passive (Der Rabatt wird vom Preis abgezogen), an adjective is «to become» (Die Haut
  // wird trocken), and werden as a full verb ("Ärztin werden") is not the future.
  // gewartet werden müssen: the passive after a modal. «…, er werde kommen» is reported speech (wird is right as well).
  skip: (m, de) => !futureVerb(m[3], de) || m[3] === 'werden' || (m[1] === 'werden' && m.index === 0) || (m[1] === 'werden' && /^(müssen|können|sollen|dürfen|wollen)$/.test(m[3]) && m[2].trim() === '') || (m[1] === 'werde' && !/\bich\b/i.test(de)),
  hint: () => 'werden',
};

// ---- 63 关系从句 ------------------------------------------------------------------------------------------

/** «…, das ist sehr praktisch.»: the verb comes right after das, so it is a new main clause (das = that) and no relative
 *  clause. «…, das entwendet worden war» only starts with a participle. */
const verbSecond = (rest: string) => {
  const first = rest.split(' ')[0];
  return finite(first) && !/\b(worden|gewesen)\b/.test(rest);
};
const WELCH: Record<string, string> = { der: 'welcher', die: 'welche', das: 'welches', den: 'welchen', dem: 'welchem', denen: 'welchen' };
const RELATIVE: Spec = {
  sys: 'relative',
  re: /[A-ZÄÖÜ][a-zäöüß]+, (der|die|das|den|dem|deren|dessen|denen) ([^,.!?]*) ([a-zäöüß]+)[,.!?]/,
  group: 1,
  skip: (m) => (!/^(dessen|deren)$/.test(m[1]) && /^[A-ZÄÖÜ]/.test(m[2])) || /\bzu$|\bzu [a-zäöüß]+$/.test(m[2]) || /^[a-zäöüß]+zu[a-zäöüß]+en$/.test(m[3]) || m.index === 0 || verbSecond(m[2]),
  prompt: '填关系代词',
  rule: '关系代词跟前面名词的性和数一样，格看它在从句里做什么（Der Mann, der hier wohnt / den ich kenne / dem ich helfe）；变位动词放从句末尾。',
  // welcher, welche … stand for the same pronoun (书面).
  alts: (a) => (WELCH[a] ? [WELCH[a]] : undefined),
  altNote: (a) => `对。平时更常说 ${a}，welch- 是书面写法。`,
};

// ---- 65 被动、81 被动过去式 ---------------------------------------------------------------------------------

/** A participle, not an infinitive that looks like one: «Das Buch wird dir gefallen», «Wer wird gewinnen?» are the future. */
const isPassive = (x: string) => {
  const f = formsOf(x);
  return !f.has('inf') && (f.has('pp') || /iert$/.test(x) || (/^ge[a-zäöüß]+(t|en)$/.test(x) && !/^(gerecht|gewiss|gesamt|gegen)$/.test(x)));
};
const PASSIVE: Spec = {
  sys: 'passive',
  re: /\b(wird|werden)\b[^.!?,]* ([a-zäöüß]{4,}(?:t|en))[.!?,]/,
  group: 1,
  skip: (m) => !isPassive(m[2]),
  prompt: '被动（现在）：填 werden 的变位',
  rule: '被动：werden + 第二分词放句末（Das Haus wird gebaut. Die Möbel werden geliefert.）。',
  hint: () => 'werden',
};
const PASS_PAST: Spec = {
  sys: 'passPast',
  re: /\b(wurde|wurden)\b[^.!?,]* (ge[a-zäöüß]+(?:t|en)|[a-zäöüß]+(?:iert))[.!?,]/,
  group: 1,
  skip: (m) => !isPassive(m[2]),
  prompt: '被动过去式：填 werden 的过去式',
  rule: '被动过去式：wurde / wurden + 第二分词（Das Haus wurde 1900 gebaut.）。',
  hint: () => 'werden，过去',
};

// ---- 67 zu + 不定式、um … zu / damit、obwohl ------------------------------------------------------------------

const ZU_INF: Spec = {
  sys: 'zuInf',
  re: /, [^,.!?]*\b(zu [a-zäöüß]{3,}en)[,.!?]/,
  group: 1,
  // (Not «zu + 不定式»: with essen beside it that would be the answer, only to be copied.)
  prompt: '把动词的正确形式填进去',
  rule: 'Es ist wichtig / Ich habe vor / Er rät mir … 后面的动作用 zu + 不定式，放句末；可分动词 zu 夹在中间（anzurufen）。',
  hint: (a) => a.slice(3),
};
const unZu = (a: string): string => a.replace(/^(.+?)zu(?=[a-zäöüß]{2,}n$)/, '$1');
let verbs: Set<string> | undefined;
const isVerb = (x: string): boolean => (verbs ??= new Set([...Object.keys(CONJ), ...WORDS.filter((w) => w.pos === 'v').map((w) => w.de)].map((v) => v.replace(/^sich /, '')))).has(x);
/** Ich bin an der Reihe, abzuwaschen. (abwaschen): zu stands inside a separable verb. */
const ZU_SEP: Spec = {
  ...ZU_INF,
  re: new RegExp(`${L}([a-zäöüß]+zu[a-zäöüß]{2,}n)(?=[,.!?]|$)`),
  // (Wir sollten einen Arzt hinzuziehen: a verb that begins with hinzu or dazu may have no zu of its own.)
  skip: (m) => /^(hinzu|dazu)(?!zu)/.test(m[1]) || !isVerb(unZu(m[1])),
  hint: unZu,
};
const CONNECTOR: Spec = {
  sys: 'zuInf',
  re: /(?:^|, )(um|damit|obwohl|weil)\b/i,
  group: 1,
  prompt: '选连接词：um … zu / damit / obwohl / weil',
  rule: '目的：主语相同用 um … zu + 不定式，不同用 damit + 从句；让步「虽然」用 obwohl；原因用 weil。',
  // um must really be um … zu here (not "um acht Uhr"), and damit the conjunction («Damit löste er …» = with that).
  skip: (m, de) => {
    const rest = de.slice(m.index + m[0].length).trim();
    return m[1].toLowerCase() === 'um' ? !/\bzu [a-zäöüß]+en\b/.test(rest) : m[1].toLowerCase() === 'damit' && finite(rest.split(' ')[0]);
  },
  options: () => ['um', 'damit', 'obwohl', 'weil'],
};

// ---- 71 als / wenn、过去完成时、nachdem / bevor -----------------------------------------------------------------

/** The clause in front of «, als» compares: älter, eine größere Wohnung, mehr, anders, eher, insofern. */
function compares(before: string): boolean {
  const clause = before.slice(Math.max(...[',', ';', ':', '.', '!', '?'].map((x) => before.lastIndexOf(x))) + 1);
  return clause.split(/[^A-Za-zÄÖÜäöüß]+/).some((x) => /^(mehr|weniger|anders|andere[nrsm]?|eher|lieber|besser[a-z]*|insofern|insoweit|umso|desto)$/i.test(x) || (/er(e|en|er|es|em)?$/.test(x) && !!baseAdj(x.toLowerCase().replace(/(er)(e|en|er|es|em)$/, '$1'), /er$/)));
}
const SUBJ = '(?:ich|du|er|sie|es|wir|ihr|man|Sie|mein[a-z]*|dein[a-z]*|der|die|das|unser[a-z]*)';
const ALS_WENN: Spec = {
  sys: 'alsWenn',
  re: new RegExp(`(?:^|, )(Als|als|Wenn|wenn) ${SUBJ} [^,.!?]*[a-zäöüß][,.!?]`),
  group: 1,
  prompt: '时间从句：als 还是 wenn',
  rule: '过去发生过一次（或一段时期）用 als；反复发生、现在或将来用 wenn。',
  options: () => ['als', 'wenn'],
  // A clause at the very start needs its comma; "…er, als ich dachte", «mehr Zeit, als wir haben» are comparisons.
  skip: (m, de) => (m.index === 0 && !de.includes(',')) || (m[1] === 'als' && compares(de.slice(0, m.index))),
};
const PLQ: Spec = {
  sys: 'plq',
  re: /\b(hatte|hatten|hattest|war|waren|warst)\b((?:(?! und | aber | oder )[^.!?,—–;:])*) ([a-zäöüß]*(?:ge[a-zäöüß]+(?:t|en)|iert))[,.!?]/,
  group: 1,
  // war + participle is mostly a state (war geschlossen); only verbs that take sein in the perfect count.
  // 考纲对照 2: the whole participle must be one of these (heruntergekommen 破旧的 is an adjective, not -gekommen).
  skip: (m) => /^war/.test(m[1].toLowerCase()) && !/^(?:[a-zäöü]*(?:gegangen|gefahren|gekommen|geflogen|gelaufen|geblieben|gewesen|geworden|passiert|gestorben|geschwommen|gereist|gefallen)|eingeschlafen|aufgewacht|umgezogen|angekommen|abgefahren|ausgestiegen|eingestiegen|zurückgekommen|losgegangen|aufgestanden|aufgewachsen|weggelaufen|ausgezogen|eingezogen)$/.test(m[3]) || /^(?:herunter|vorge|unge|ange(?:sehen|nehm|messen))/.test(m[3]) ||
    // «echt abgefahren» (cool) is an adjective.
    (m[3] === 'abgefahren' && /\b(echt|total|voll|so|richtig|ganz schön)$/.test(m[2])),
  prompt: '过去完成时：填 hatte / war 的变位',
  rule: '过去完成时（比过去更早的事）：hatte / war + 第二分词（Nachdem ich gegessen hatte, …）。位移和状态变化用 war。',
  hint: (a) => (/^h/.test(a.toLowerCase()) ? 'haben，过去' : 'sein，过去'),
};
const NACHDEM: Spec = {
  sys: 'nachdem',
  re: /(?:^|, )(Nachdem|nachdem|Bevor|bevor)\b/,
  group: 1,
  prompt: '选连接词：nachdem 还是 bevor',
  rule: 'nachdem = 在……之后（从句常用过去完成时）；bevor = 在……之前；两个都是从句，动词放末尾。',
  options: () => ['nachdem', 'bevor'],
};

// ---- 73 ob / w- 间接疑问句 -------------------------------------------------------------------------------------

const OB: Spec = {
  sys: 'indirect',
  re: /, (ob|dass)\b/,
  group: 1,
  skip: (m, de) => !ASKS.test(de.slice(0, m.index)),
  prompt: '间接疑问：ob 还是 dass',
  rule: '是不是、会不会（没有疑问词的问题）用 ob；陈述一件事用 dass；从句里变位动词放末尾。',
  options: () => ['ob', 'dass'],
};
/** What may stand first in the clause behind wie: anything else belongs to wie (wie spät, wie gut). */
const SUBJECT_WORD = /^(ich|du|er|sie|es|wir|ihr|man|der|die|das|den|dem|dieser?|dieses|diesen|ein|eine[nmr]?|kein|keine[nmr]?|(mein|dein|sein|ihr|unser|euer|eur)(e[nmr]?)?|jemand|alle|mir|mich|dir|dich|sich|uns|euch|ihm|ihn|ihnen)$/;
/** w-clause: verb last. Wrong = the verb right after the question word, as in a direct question. */
const ASKS = /\b(weiß|weißt|wissen|wisst|frage|fragt|fragen|fragte|sag|sagen|sagt|erklär|erklären|erklärt|zeig|zeigen|zeigt|verstehe|verstehen|versteht|Ahnung|beigebracht|überlegen|überlege|diskutierten|diskutieren|erzähl|erzählen|herausfinden|entscheiden|vergessen|klar|egal|mitteilen|gesagt|gefragt|erfahren|hängt|unklar|wundere|neugierig)\b/;
function indirectWrong(de: string): string | null {
  const m = /, (wo|wann|wie|was|warum|wer|wohin|woher|welche[nrms]?) ([^,.!?]+) ([a-zäöüß]+)([,.!?])/.exec(de);
  if (!m || !ASKS.test(de.slice(0, m.index))) return null;
  // wie spät, wie viel Geld, welche Wohnung: asked as one, so the verb goes in behind all of it.
  const words = m[2].split(' ');
  let n = 0;
  if (/^welche/.test(m[1])) while (n < words.length && !/^[A-ZÄÖÜ]/.test(words[n++]));
  else if (m[1] === 'wie' && /^[a-zäöüß]/.test(words[0]) && !SUBJECT_WORD.test(words[0])) n = /^viele?$/.test(words[0]) && /^[A-ZÄÖÜ]/.test(words[1] ?? '') ? 2 : 1;
  if (n >= words.length) return null;
  return de.slice(0, m.index) + `, ${[m[1], ...words.slice(0, n), m[3], ...words.slice(n)].join(' ')}${m[4]}` + de.slice(m.index + m[0].length);
}

// ---- 75 lassen + 不定式 ---------------------------------------------------------------------------------------

const LASSEN: Spec = {
  sys: 'lassen',
  re: /\b(lasse|lässt|lassen|lasst|ließ|ließen)\b [^.!?,]*\b[a-zäöüß]+en[.!?,]/,
  group: 1,
  prompt: 'lassen：填变位',
  rule: 'lassen + 不定式 = 让别人做 / 让某事发生（Ich lasse mein Auto reparieren.）：lassen 变位放第二位，不定式放末尾。lassen 是强变化：du lässt, er lässt。',
  hint: () => 'lassen',
};

// ---- 81 属格、91 属格介词 ---------------------------------------------------------------------------------------

const GENITIVE: Spec = {
  sys: 'genitive',
  re: /\b(des|eines|meines|deines|seines|ihres|unseres) [A-ZÄÖÜ][a-zäöüß]*e?s\b/,
  group: 1,
  prompt: '填属格冠词',
  rule: '属格（……的）：阳性和中性 des / eines + 名词加 -(e)s（des Monats）；阴性和复数 der。',
  // Which word goes in: während ___ Studiums is des as well as meines.
  hint: (a) => (a === 'des' ? 'der / das' : a.replace(/es$/, '')),
  // «des Nachts» is a fixed old form (die Nacht).
  skip: (m) => /^des Nachts$/.test(m[0]),
  alts: otherArticle,
  altNote: (a) => `格对了。这句原来用的是 ${a}。`,
};
const TIME_SPAN = /^(während|innerhalb)$/i;
let masc: Set<string> | null = null;
/** «…, während der Wächter schlief»: the conjunction. Its clause ends in the verb, or der stands with a masculine singular
 *  (der Hund), which can't be a genitive. */
function whileClause(before: string, after: string): boolean {
  masc ??= new Set(WORDS.filter((w) => w.pos === 'n' && w.art === 'der' && !w.plOnly && w.pl !== w.de).map((w) => w.de));
  const clause = after.split(/[,.!?;]/)[0].trim().split(' ');
  return (/,\s*$/.test(before) && finite(clause[clause.length - 1])) || masc.has(clause.find((x) => /^[A-ZÄÖÜ]/.test(x)) ?? '');
}
const GEN_PREP: Spec = {
  sys: 'genPrep',
  re: /\b(Wegen|wegen|Trotz|trotz|Während|während|Innerhalb|innerhalb|Statt|statt) (des|der|eines|einer|meines|meiner|seines|seiner|ihres|ihrer|unseres|unserer)\b/,
  group: 1,
  prompt: '属格介词：选 wegen / trotz / während / innerhalb',
  rule: 'wegen、trotz、während、innerhalb、statt 后面跟属格（wegen des Regens, während der Arbeit）。',
  // während der Arbeitszeit = innerhalb der Arbeitszeit: the two are never offered side by side.
  options: (a) => ['wegen', 'trotz', 'während', 'innerhalb'].filter((x) => x === a.toLowerCase() || !(TIME_SPAN.test(a) && TIME_SPAN.test(x))),
  skip: (m, de) => /^während$/i.test(m[1]) && m[2] === 'der' && whileClause(de.slice(0, m.index), de.slice(m.index + m[0].length)),
};

// ---- 101 n 变化名词、形容词名词化 -------------------------------------------------------------------------------

const N_DECL: Spec = {
  sys: 'nDecl',
  re: /\b(?:den|dem|des|einen|einem|eines|meinen|meinem) ((?:Mensch|Student|Kolleg|Jung|Nam|Herr|Kund|Nachbar|Praktikant|Polizist|Expert|Patient|Kunde|Junge|Kollege|Name)e?n)\b/,
  group: 1,
  prompt: '填名词（n 变化）',
  rule: 'n 变化名词（der Kunde, der Kollege, der Herr, der Patient …）：除了第一格单数，都加 -(e)n（den Kunden, dem Herrn）。',
  hint: (a) => a.replace(/e?n$/, (x) => (/^(Herr|Mensch|Student|Praktikant|Polizist|Patient|Nachbar)/.test(a) ? '' : x === 'en' && /(Kolleg|Jung|Nam|Kund|Expert)$/.test(a.replace(/en$/, '')) ? 'e' : '')) || null,
};
const NOM_ADJ: Spec = {
  sys: 'nomAdj',
  re: /\b(?:etwas|nichts|viel|wenig) ([A-ZÄÖÜ][a-zäöüß]+es)\b/,
  group: 1,
  prompt: '形容词变名词：etwas / nichts + 大写形容词 + es',
  rule: '形容词当名词用要大写：etwas Gutes, nichts Neues, viel Schönes（中性，词尾 -es）；der / die Deutsche 按形容词词尾变。',
  hint: (a) => {
    const base = a.toLowerCase().replace(/es$/, '');
    return ADJ.has(base) ? base : IRREG_COMP[base.replace(/(er)$/, '$1')] ? null : ADJ.has(base.replace(/er$/, '')) ? `${base.replace(/er$/, '')} 的比较级` : null;
  },
};

// ---- 111 双连词、je … desto、时间从句 ---------------------------------------------------------------------------

const DBL_PAIR: Record<string, string> = { weder: 'noch', entweder: 'oder', sowohl: 'als auch', 'nicht nur': 'sondern auch', je: 'desto' };
function dblConjTask(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of lines(w)) {
    const m = /\b(Weder|weder|Entweder|entweder|Sowohl|sowohl|Nicht nur|nicht nur|Je|je)\b(.+?)\b(noch|oder|als auch|sondern(?: auch)?|desto|umso)\b/.exec(de);
    if (!m) continue;
    const first = m[1].toLowerCase();
    // je alone (= ever) without desto is not the pair.
    if (first === 'je' && !/^(desto|umso)$/.test(m[3])) continue;
    const ans = m[3];
    const at = m.index + m[0].length - ans.length;
    const opts = [...new Set([ans, ...Object.values(DBL_PAIR).filter((x) => x !== DBL_PAIR[first])].slice(0, 4))];
    out.push({ sys: 'dblConj', prompt: `双连词：${first} … ___ · ${zh}`, focus: `${de.slice(0, at)}___${de.slice(at + ans.length)}`, answer: ans, alts: ans === 'desto' ? ['umso'] : ans === 'umso' ? ['desto'] : undefined, options: opts, tier: 0, rule: 'entweder … oder（要么……要么）、weder … noch（既不……也不）、sowohl … als auch（既……又）、nicht nur … sondern auch（不但……而且）、je + 比较级 … desto + 比较级（越……越）。', full: de, zh, wordId: w.id });
  }
  return out;
}
const TEMP_CLAUSE: Spec = {
  sys: 'tempClause',
  re: new RegExp(`(?:^|, )(Während|während|Seit|seit|Seitdem|seitdem|Bis|bis) ${SUBJ} [^,.!?]*[a-zäöüß][,.!?]`),
  group: 1,
  prompt: '时间从句：选 während / seit / bis',
  rule: 'während = 同时进行；seit(dem) = 从过去某时开始一直到现在；bis = 直到某时为止。都是从句，动词放末尾。',
  skip: (m, de) => m.index === 0 && !de.slice(0, de.search(/[.!?]/)).includes(','),
  options: (a) => [a.toLowerCase().startsWith('seitdem') ? 'seitdem' : 'seit', 'während', 'bis'].map((o) => (o === 'seit' && a.toLowerCase() === 'seitdem' ? 'seitdem' : o)),
};

// ---- B2 (121–171) -------------------------------------------------------------------------------------------
// 游戏设计 四「121–200 级」语法表. The example corpus is thin here (B1 sentences, few reported-speech or nominal-style
// lines), so each rule comes up on few words until the B2 regions' article sentences are in.

// 121 第一虚拟式（间接引语）: after a reporting verb, er/sie/es/man + K1. Choice against the indicative and K2.
const K1_SET: Record<string, [string, string]> = { sei: ['ist', 'wäre'], habe: ['hat', 'hätte'], werde: ['wird', 'würde'], könne: ['kann', 'könnte'], müsse: ['muss', 'müsste'], solle: ['soll', 'sollte'], wolle: ['will', 'wollte'], dürfe: ['darf', 'dürfte'] };
const K1: Spec = {
  sys: 'k1',
  re: /\b(?:sagt|sagte|meint|meinte|dachte|denkt|erzählt|erzählte|behauptet|behauptete|berichtet|berichtete|schreibt|schrieb|erklärt|erklärte|hört|heißt)\b[^.!?]*, (?:er|sie|es|man|der [A-ZÄÖÜ][a-zäöüß]+|die [A-ZÄÖÜ][a-zäöüß]+|das [A-ZÄÖÜ][a-zäöüß]+) (?:[a-zäöüß]+ )*?(sei|habe|werde|könne|müsse|solle|wolle|dürfe)\b/,
  group: 1,
  prompt: '间接引语（书面）：选第一虚拟式',
  rule: '转述别人的话（书面、新闻）用第一虚拟式：er sei, er habe, er könne, er werde（Er sagte, er sei krank.）。第一虚拟式和直陈式一样时（wir haben）才换成第二虚拟式。',
  options: (a) => [a, ...K1_SET[a]],
};

// 125 功能动词结构: the noun fixes the verb (eine Entscheidung treffen, Rücksicht nehmen …). Infinitives and
// participles only, so the options share one form.
const FVG_VERB: Record<string, string> = { Entscheidung: 'treffen', Rücksicht: 'nehmen', Anspruch: 'nehmen', Kauf: 'nehmen', Verfügung: 'stellen', Frage: 'stellen', Ausdruck: 'bringen', Sprache: 'bringen', Betracht: 'ziehen', Kenntnis: 'nehmen', Abschied: 'nehmen', Bescheid: 'geben', Antwort: 'geben', Mühe: 'geben' };
const FVG_INF = ['treffen', 'nehmen', 'stellen', 'bringen', 'ziehen', 'geben'];
const FVG_PART = ['getroffen', 'genommen', 'gestellt', 'gebracht', 'gezogen', 'gegeben'];
const FVG: Spec = {
  sys: 'fvg',
  re: new RegExp(`\\b(${Object.keys(FVG_VERB).join('|')})\\b[^.!?,]*?\\b(${[...FVG_INF, ...FVG_PART].join('|')})\\b`),
  group: 2,
  prompt: '功能动词结构：这个名词配哪个动词？',
  rule: '功能动词结构是固定搭配，名词定动词：eine Entscheidung treffen, Rücksicht nehmen, zur Verfügung stellen, zum Ausdruck bringen, in Betracht ziehen, Bescheid geben。要整块记。',
  skip: (m) => {
    const inf = FVG_INF.includes(m[2]) ? m[2] : FVG_INF[FVG_PART.indexOf(m[2])];
    return FVG_VERB[m[1]] !== inf;
  },
  options: (a) => {
    const pool = FVG_INF.includes(a) ? FVG_INF : FVG_PART;
    const i = pool.indexOf(a);
    return [a, pool[(i + 1) % pool.length], pool[(i + 3) % pool.length]];
  },
};

// 131 被动的替代形式: sein + zu + 不定式（ist … zu erreichen）against haben + zu（hat … zu tun = 必须）;
// sich lassen + 不定式; -bar 形容词.
const SEIN_HABEN: Record<string, string> = { ist: 'hat', sind: 'haben', war: 'hatte', waren: 'hatten' };
const SEIN_ZU: Spec = {
  sys: 'passAlt',
  re: /\b(ist|sind|war|waren)\b ([^.!?,]*?) zu ([a-zäöüß]+en)([.!?,])/,
  group: 1,
  prompt: '被动的替代：sein + zu 还是 haben + zu？',
  rule: 'sein + zu + 不定式 = 能被 / 必须被（Der Bahnhof ist nur über den Seiteneingang zu erreichen.），主语是被做的东西；haben + zu + 不定式 = 必须做（Ich habe viel zu tun.），主语是做事的人。',
  skip: (m, de) =>
    /^(trocken|offen|eigen|golden|seltsam)$/.test(m[3]) ||
    /\b(gewillt|bereit|Pflicht|froh|dabei|fähig|unfähig|Begriff|Vergnügen|Zeit|Gefühl|Ziel|Aufgabe)\b/.test(m[2]) ||
    // «Es ist schön zu sehen, mit wie viel …», «Es ist absurd zu versuchen …»: it is nice / absurd to …, nothing is «to be done».
    (/^Es (ist|war|wäre) (?:(?:nicht|sehr|so|auch|immer|wirklich) )?(?:absurd|nötig|schön|gut|wichtig|toll|interessant|traurig|besser|möglich|sinnlos|unmöglich|verboten|erlaubt|klug|dumm)$/.test(`Es ${m[1]} ${m[2]}`) && /^Es\b/.test(de)) ||
    // Es ist + adjective + zu-infinitive (Es ist ungefährlich, Fisch zu essen) is not sein + zu.
    (/^Es (ist|war) [a-zäöüß]+ /.test(de) && /^[a-zäöüß]+ [A-ZÄÖÜ]/.test(m[2])) ||
    (m[4] === ',' && /^, (was|wie|wo|ob|dass)\b/.test(de.slice(m.index + m[0].length - 1))),
  options: (a) => [a, SEIN_HABEN[a]],
};
const LASSEN_SICH: Spec = {
  sys: 'passAlt',
  re: /\b(?:lässt|lassen) (sich) (?:[^.!?,]* )?[a-zäöüß]+en[.!?,]/,
  group: 1,
  prompt: '「能被……」：带 lassen 的句子里缺哪个词？',
  rule: 'sich lassen + 不定式 = 能被……（Das lässt sich reparieren. = Das kann repariert werden.）。',
  // sich etwas einfallen lassen, sich scheiden lassen … say what somebody does.
  skip: (m) => /\b(einfallen|scheiden|gehen|anmerken|entgehen|gefallen|bieten)[.!?,]$/.test(m[0]),
  options: () => ['sich', 'es', 'man'],
};
const BAR_VERB: Record<string, string> = { liefer: 'liefern', bezahl: 'bezahlen', erneuer: 'erneuern', sicht: 'sehen', verfüg: 'verfügen', ess: 'essen', trink: 'trinken', mach: 'machen', erreich: 'erreichen', les: 'lesen', wasch: 'waschen', vermeid: 'vermeiden', vergleich: 'vergleichen', erkenn: 'erkennen', halt: 'halten', brauch: 'brauchen', denk: 'denken', zahl: 'zahlen', trag: 'tragen', heil: 'heilen', erklär: 'erklären', bewohn: 'bewohnen', befahr: 'befahren', verwend: 'verwenden', kontrollier: 'kontrollieren' };
const BAR: Spec = {
  sys: 'passAlt',
  re: new RegExp(`\\b((?:un)?(?:${Object.keys(BAR_VERB).join('|')})bar)(?:e|en|er|es|em)?\\b`),
  group: 1,
  prompt: '-bar 形容词：能被……的',
  rule: '动词词干 + -bar = 能被……的（lesen → lesbar 能读的，bezahlen → bezahlbar 付得起的）；un- 表示「不能」（unvermeidbar）。',
  hint: (a) => {
    const stem = a.replace(/^un/, '').replace(/bar$/, '');
    if (!BAR_VERB[stem]) return null;
    return `${a.startsWith('un') ? '不' : ''}能被 ${BAR_VERB[stem]} 的`;
  },
};

// 135 书面介词: aufgrund, infolge, angesichts, mithilfe, anhand … (all with the genitive). Typed, with the meaning.
const NOM_PREP_ZH: Record<string, string> = { aufgrund: '由于', infolge: '由于……的结果', angesichts: '鉴于', mithilfe: '借助', anhand: '根据、凭借', bezüglich: '关于', hinsichtlich: '关于', mittels: '借助' };
/** Other prepositions that are right in the same place: the reason words among each other, mittels and mithilfe … */
function nomPrepAlso(ans: string, m: RegExpExecArray, de: string): string[] {
  const a = ans.toLowerCase();
  const next = de.slice(m.index + m[0].length).trim();
  const von = /^von\b/.test(next);
  const det = /^(d[a-z]+|ein[a-z]*|kein[a-z]*|mein[a-z]*|sein[a-z]*|ihr[a-z]*|unser[a-z]*)\b/.test(next);
  switch (a) {
    case 'bezüglich':
    case 'hinsichtlich':
      return ['bezüglich', 'hinsichtlich'].filter((x) => x !== a);
    case 'aufgrund': {
      // infolge: only behind something that happens (infolge des Unwetters), not aufgrund ihres Geschlechts.
      const event = !/^[^,.!?]*(Geschlecht|Erfahrung|Immunität|Stunde|Mutation|Alter|Herkunft|Religion|Hautfarbe|Aussehen|Lage|Größe)/.test(next);
      return [...(von ? [] : ['wegen']), ...(event ? ['infolge'] : [])];
    }
    case 'infolge':
      return von ? ['aufgrund'] : ['aufgrund', 'wegen'];
    case 'angesichts':
      // «Angesichts seines Alters hat er sich gut geschlagen» weighs up, it gives no reason.
      return /^[^,.!?]*Alters?(?![a-z])/.test(next) ? [] : ['aufgrund', 'wegen'];
    case 'mittels':
      return det ? ['mithilfe'] : [];
    case 'mithilfe':
      // «mittels der Nachbarn»: only with things.
      return det && !/^der [A-ZÄÖÜ][a-zäöüß]+n\b/.test(next) ? ['mittels'] : [];
    case 'anhand':
      return /^[^,.!?]*(Fingerabdr|Nummernschild|Kleidung)/.test(next) ? ['mithilfe', 'aufgrund'] : ['mithilfe'];
    default:
      return [];
  }
}
const NOM_PREP: Spec = {
  sys: 'nomPrep',
  re: new RegExp(`\\b(${Object.keys(NOM_PREP_ZH).map((x) => `${cap(x)}|${x}`).join('|')})\\b`),
  group: 1,
  prompt: '书面介词',
  rule: '书面语常用介词，后面多跟属格：aufgrund（由于）、infolge（由于……的结果）、angesichts（鉴于）、mithilfe（借助）、anhand（根据）、bezüglich / hinsichtlich（关于）。aufgrund 后面没有冠词时用 von（aufgrund von Regen）。',
  hint: (a) => NOM_PREP_ZH[a.toLowerCase()],
  alts: nomPrepAlso,
  altNote: (a) => `对。原句用的是 ${a}。`,
};

// 53 hin / her: her = 朝说话人, hin = 离开说话人. Only directional compounds (herein / hinaus, herkommen / hingehen).
const HIN_HER: Spec = {
  sys: 'hinHer',
  re: /\b([Hh]er|[Hh]in)(?:ein|aus|auf|unter|über|ab|kommen|komm|kommt|kam|gekommen|gehen|geh|geht|ging|gegangen|fahren|fährt|fuhr|gefahren|bringen|bringt|gebracht|setzen|legen|gelegt|gesetzt)(?![a-zäöüß])/,
  group: 1,
  prompt: 'hin、her 和 rein、raus：哪个对？',
  rule: 'her = 朝说话人这边来（Komm herein! 进来！），hin = 从说话人这边去（Geh hinaus! 出去！）。口语里两个都缩成 rein（进）、raus（出）、rauf（上）、runter（下）。',
  // Directional only: a motion verb in the sentence, and not the fixed frames (aus einem Impuls heraus, er ist hinüber).
  skip: (m, de) =>
    /^her(ein|aus)?ge(stellt|geben)/i.test(m[0]) ||
    (/^(her|hin)(ein|aus|auf|unter|über|ab)$/i.test(m[0]) && !/\b(komm|kam|geh|ging|gegangen|lauf|lief|fahr|fuhr|fall|fiel|kletter|steig|stieg|renn|rann|hastet|eil|setz|leg|stell|trag|zieh|zog)/i.test(de)) ||
    /Impuls heraus/.test(de) ||
    // Down a hill, the stairs …: where the speaker stands is open (den Hügel hinunter / herunter laufen).
    (/(unter|ab)$/.test(m[0]) && /\b(den|die|das) (?:[a-zäöüß]+n )?[A-ZÄÖÜ][a-zäöüß]+ $/.test(de.slice(0, m.index)) && !/\b(in|auf) (den|die|das) [A-ZÄÖÜ][a-zäöüß]+ $/.test(de.slice(0, m.index)) && !/\b(komm|kam|geh|ging|trag|bring)/i.test(de)),
  options: (a) => (a[0] === 'H' ? ['Hin', 'Her'] : ['hin', 'her']),
};

// 101 第二虚拟式过去时: hätte / wäre + 第二分词. 126 als ob + 第二虚拟式 (its own entry since 1.0.114).
const K2_PAST_PAIR: Record<string, string> = { hätte: 'wäre', wäre: 'hätte', hätten: 'wären', wären: 'hätten', hättest: 'wärst', wärst: 'hättest', Hätte: 'Wäre', Wäre: 'Hätte' };
const K2_PAST: Spec = {
  sys: 'k2Past',
  re: /\b([Hh]ätte|hätten|hättest|[Ww]äre|wären|wärst)\b[^.!?,]* ((?:[a-zäöüß]+)?ge[a-zäöüß]+(?:t|en))\b/,
  group: 1,
  prompt: '第二虚拟式过去时：hätte 还是 wäre？',
  rule: '过去没发生的事：hätte / wäre + 第二分词（Ich hätte dich angerufen. Ich wäre gekommen.）；用 sein 构成完成时的动词（kommen, gehen, fallen …）用 wäre。',
  skip: (m) => /^(gegen|genug|gestern|gern|gerne|gegenüber)$/.test(m[2]),
  options: (a) => [a, K2_PAST_PAIR[a]],
};
const ALS_OB: Spec = {
  sys: 'alsOb',
  re: /\bals (?:ob|wenn)\b[^.!?]*?\b(wäre|wären|hätte|hätten|würde|würden|könnte|könnten)\b[.!?,]/,
  group: 1,
  prompt: '好像：als ob + 第二虚拟式',
  rule: 'als ob / als wenn = 好像（其实不是），后面用第二虚拟式，动词放末尾（Er tut so, als ob er nichts wüsste.）；省掉 ob，动词就紧跟在 als 后面（als wüsste er nichts）。',
  hint: (a) => K2_BASE[a],
};

// 165 sofern / indem / soweit / wohingegen.
const B2_CONJ: Spec = {
  sys: 'b2Conj',
  re: /(?:^|, )(Sofern|sofern|Indem|indem|Soweit|soweit|Wohingegen|wohingegen)\b/,
  group: 1,
  prompt: '选连接词：sofern / indem / soweit / wohingegen',
  rule: 'sofern = 只要、如果（条件）；indem = 通过……（方式：Man lernt, indem man spricht.）；soweit = 就……而言（Soweit ich weiß …）；wohingegen = 而（对比）。都是从句连词，动词放末尾。',
  // «Sofern möglich» and «Soweit möglich», «sofern / soweit ich das beurteilen kann» are both right: never side by side.
  options: (a) => {
    const other: Record<string, string> = { sofern: 'soweit', soweit: 'sofern' };
    const xs = ['sofern', 'indem', 'soweit', 'wohingegen'].filter((x) => x !== other[a.toLowerCase()]);
    return a[0] === a[0].toUpperCase() ? xs.map(cap) : xs;
  },
};

// 171 让步、对比: zwar … aber, einerseits … andererseits.
function concessTask(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of lines(w)) {
    const m = /\b(zwar|[Ee]inerseits)\b[^.!?]*?(?:, | )(aber|doch|andererseits)\b/.exec(de);
    if (!m || /\bund zwar\b/.test(de)) continue;
    const ans = m[2];
    const at = m.index + m[0].length - ans.length;
    const options = ans === 'andererseits' ? ['andererseits', 'außerdem', 'deshalb'] : [ans, 'sondern', 'oder'];
    out.push({ sys: 'concess', prompt: `${m[1].toLowerCase()} … ___ · ${zh}`, focus: `${de.slice(0, at)}___${de.slice(at + ans.length)}`, answer: ans, alts: ans === 'aber' ? ['doch'] : ans === 'doch' ? ['aber'] : undefined, options, tier: 0, rule: 'zwar …, aber …（虽然……但是），einerseits …, andererseits …（一方面……另一方面），wenngleich（尽管，从句）。zwar 后面不用 sondern。', full: de, zh, wordId: w.id });
  }
  return out;
}

// ---- the generators, one per system -------------------------------------------------------------------------

type Gen = (w: Word, rng: Rng) => GramTask | null;
// ---- 1.0.78 语法到 B2 (Lucas 2026-12-09 选 1 和 3) --------------------------------------------------------------

// 3 排语序: the three word-order rules Chinese learners break most, each as «the sentence as written vs. the rule broken».
const PRON_SUBJ = '(ich|du|er|sie|es|wir|ihr|man)';
const NOT_VERB = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man', 'nicht', 'noch', 'auch', 'schon', 'immer', 'sehr', 'so', 'oft', 'gern', 'hier', 'da', 'dort', 'mehr', 'jetzt', 'heute', 'morgen', 'bald', 'nur', 'ganz', 'gar', 'zu', 'ja', 'mal', 'doch', 'wieder']);
/** V2: a time / place word first, then the verb, then the subject. Wrong = subject before the verb (Heute ich gehe …). */
export function v2Wrong(de: string): string | null {
  const m = new RegExp(`^(Heute|Morgen|Gestern|Dann|Jetzt|Hier|Danach|Leider|Vielleicht|Zuerst|Abends|Morgens|Mittags|Bald|Oft|Manchmal|Meistens|Am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Wochenende|Abend|Morgen|Nachmittag)|Im (?:Sommer|Winter|Frühling|Herbst|Sommer|Januar|Mai|Juli|August|Dezember)|Um [a-z0-9]+ Uhr) ([a-zäöüß]+) ${PRON_SUBJ}\\b`).exec(de);
  if (!m || NOT_VERB.has(m[2])) return null;
  return `${m[1]} ${m[3]} ${m[2]}${de.slice(m[0].length)}`;
}
const MODALS = '(muss|musst|müssen|müsst|kann|kannst|können|könnt|will|willst|wollen|wollt|möchte|möchtest|möchten|möchtet|darf|darfst|dürfen|dürft|soll|sollst|sollen|sollt)';
const NOT_INF = new Set(['einen', 'keinen', 'meinen', 'deinen', 'seinen', 'ihren', 'unseren', 'den', 'denen', 'ihnen', 'oben', 'unten', 'morgen', 'eben', 'allen', 'vielen', 'wen', 'gestern', 'zusammen', 'trotzdem', 'offen', 'selten', 'anderen', 'beiden', 'kleinen', 'großen', 'guten', 'neuen', 'alten', 'netten', 'schönen']);
/** 句框: modal second, infinitive last. Wrong = the infinitive pulled up beside the modal (Ich muss kaufen heute Brot). */
export function klammerWrong(de: string): string | null {
  const m = new RegExp(`^(Ich|Du|Er|Sie|Es|Wir|Ihr|Man) ${MODALS} ([^,;:]+) ([a-zäöüß]{3,}en)([.!?])$`).exec(de);
  // hingehen und die Kühe melken: two infinitives, two frames.
  if (!m || NOT_INF.has(m[4]) || /\b(zu|und|oder|aber)$/.test(m[3]) || /[a-zäöüß]{3,}en (und|oder) /.test(m[3])) return null;
  return `${m[1]} ${m[2]} ${m[4]} ${m[3]}${m[5]}`;
}
/** 从句: the finite verb last. Wrong = the verb right after the subject (…, weil ich bin müde). */
export function subOrderWrong(de: string): string | null {
  const m = new RegExp(`, (weil|dass|wenn|ob|obwohl|bevor|nachdem|damit|sobald) ${PRON_SUBJ} ([^,.!?;:]+) ([a-zäöüß]+)([,.!?])`).exec(de);
  if (!m || NOT_VERB.has(m[4]) || NOT_INF.has(m[4]) || /\bzu$/.test(m[3])) return null;
  // weil ihr Freund …: her friend, not you; dass er unschuldig ist und nichts gestohlen hat: two verbs.
  if (m[2] === 'ihr' && /^([a-zäöüß]+ )?[A-ZÄÖÜ]/.test(m[3]) && !/(t|seid)$/.test(m[4].replace(/^(ist|hat|wird)$/, ''))) return null;
  // … dass ich bald aufgebe und stattdessen …: joined to its particle, the first verb is still one.
  if ([...m[3].matchAll(/([a-zäöüß]+) (?:und|oder|aber)(?= )/g)].some((x) => finite(x[1]) || finite(x[1].replace(/^(ab|an|auf|aus|ein|her|hin|los|mit|nach|um|vor|weg|zu|zurück)/, '')))) return null;
  const start = m.index + 2;
  const end = m.index + m[0].length - 1;
  return `${de.slice(0, start)}${m[1]} ${m[2]} ${m[4]} ${m[3]}${de.slice(end)}`;
}

// 1 B2 缺口.
const ADJ_PREP: Record<string, string> = { stolz: 'auf', interessiert: 'an', zufrieden: 'mit', abhängig: 'von', verantwortlich: 'für', gespannt: 'auf', neidisch: 'auf', verliebt: 'in', verheiratet: 'mit', einverstanden: 'mit', überzeugt: 'von', sauer: 'auf', wütend: 'auf', bekannt: 'für', typisch: 'für', gewöhnt: 'an', fertig: 'mit', Angst: 'vor', Lust: 'auf', Interesse: 'an', Hoffnung: 'auf' };
/** Prepositions that would also be right with this word (never offered as wrong). */
const ADJ_PREP_ALSO: Record<string, string[]> = { Interesse: ['für'], sauer: ['über'], wütend: ['über'], Angst: ['um'], fertig: ['für'] };
const PREP_POOL = ['auf', 'an', 'mit', 'von', 'für', 'vor', 'über', 'in'];
const ADJ_PREP_SPEC: Spec = {
  sys: 'adjPrep',
  re: new RegExp(`\\b(${Object.keys(ADJ_PREP).join('|')}) (auf|an|mit|von|für|vor|über|in)\\b`),
  group: 2,
  prompt: '形容词 / 名词配介词：选介词',
  rule: 'stolz auf、zufrieden mit、interessiert an、Angst vor、Lust auf：形容词和名词也像动词一样固定配一个介词，连着记。',
  skip: (m) => ADJ_PREP[m[1]] !== m[2],
  options: (a, m) => {
    const bad = new Set([a, ...(ADJ_PREP_ALSO[m[1]] ?? [])]);
    const i = PREP_POOL.indexOf(a);
    const rest = [...PREP_POOL.slice(i + 1), ...PREP_POOL.slice(0, i)].filter((x) => !bad.has(x));
    return [a, ...rest.slice(0, 3)];
  },
};
const SODASS: Spec = {
  sys: 'sodass',
  re: /\bso ([a-zäöüß]+), (dass)\b/,
  group: 2,
  prompt: '结果：so … , ___ …（选连接词）',
  rule: 'so + 形容词 …, dass …：太……以至于（结果）；也可以连写成 …, sodass …。damit 是「为了」（目的），不表示结果。',
  options: () => ['dass', 'damit'],
};
const OHNE_ZU: Spec = {
  sys: 'ohneZu',
  re: /(?:^|, )(ohne|statt|anstatt|Ohne|Statt|Anstatt) [^,.!?]*\bzu [a-zäöüß]+en\b/,
  group: 1,
  // «ohne Wasser … zu überleben»: ohne + noun, not ohne … zu.
  skip: (m) => /^(?:, )?\S+ [A-ZÄÖÜ]/.test(m[0]),
  prompt: 'ohne / statt / um … zu：选哪个',
  rule: 'ohne … zu = 没做……就；statt … zu = 不做……而是；um … zu = 为了。zu + 原形放末尾；前后主语不同时用 ohne dass / statt dass + 从句。',
  options: (a) => (a.toLowerCase() === 'anstatt' ? ['anstatt', 'ohne', 'um'] : ['ohne', 'statt', 'um']),
};
const REL_WAS: Spec = {
  sys: 'relWas',
  // Lookbehind, so the blank is the relative was and not the «was» inside «etwas».
  re: /(?<=\b(?:alles|etwas|nichts|vieles|das|Alles|Das|Etwas|Nichts|Vieles), )(was)\b/,
  group: 1,
  prompt: '关系从句：alles / etwas / das 后面填什么',
  rule: 'alles、nichts、vieles、das 和最高级（das Beste）后面的关系从句用 was，不用 das；etwas 后面多用 was，也能用 das；指代前面一整句话也用 was。',
  options: (_, m) => (/\betwas, $/i.test(m.input.slice(0, m.index)) ? ['was', 'wo', 'die'] : ['was', 'das', 'die']),
};
const IRGEND_GROUP: Record<string, string[]> = {
  irgendwo: ['irgendwo', 'irgendwann', 'irgendwie'],
  irgendwann: ['irgendwann', 'irgendwo', 'irgendwie'],
  irgendwie: ['irgendwie', 'irgendwo', 'irgendwann'],
  irgendwas: ['irgendwas', 'irgendjemand', 'irgendwo'],
  irgendetwas: ['irgendetwas', 'irgendjemand', 'irgendwo'],
  irgendjemand: ['irgendjemand', 'irgendwas', 'irgendwann'],
};
const IRGEND: Spec = {
  sys: 'irgend',
  re: /\b([Ii]rgend(?:wo|wann|wie|was|etwas|jemand))\b/,
  group: 1,
  prompt: 'irgend-：按中文选',
  rule: 'irgend- = 说不准是哪个：irgendwo 某个地方，irgendwann 某个时候，irgendwie 不知怎么地，irgendwas 什么东西，irgendjemand 随便哪个人。',
  options: (a) => IRGEND_GROUP[a.toLowerCase()] ?? null,
};
const MODAL_PP: Record<string, string> = { müssen: 'gemusst', können: 'gekonnt', sollen: 'gesollt', dürfen: 'gedurft', wollen: 'gewollt' };
const MODAL_PERF: Spec = {
  sys: 'modalPerf',
  re: /\b(hätte|hätten|hättest|hättet|habe|hat|haben|hast|habt) (?:[^,.!?]* )?[a-zäöüß]{2,}en (müssen|können|sollen|dürfen|wollen)\b/,
  group: 2,
  prompt: '情态动词的完成时：选原形还是 ge- 的分词',
  ask: (a) => `情态动词的完成时：选 ${a} 还是 ${MODAL_PP[a]}`,
  rule: '情态动词前面还有一个动词时，完成时用两个原形：Ich habe arbeiten müssen. Du hättest anrufen sollen.（不说 gemusst / gesollt）。从句里 hätte / habe 放到两个原形前面：…, dass ich hätte anrufen sollen.',
  skip: (m) => /\bzu [a-zäöüß]+en (müssen|können|sollen|dürfen|wollen)$/.test(m[0]),
  options: (a) => [a, MODAL_PP[a]],
};

/** 名词化改写 (Nominalstil, B2): hand-picked pairs, asked on the noun's monster. Distractors: wrong meaning, wrong case. */
interface NomPair {
  verbal: string;
  zh: string;
  ans: string;
  wrong: [string, string];
}
export const NOMINAL: Record<string, NomPair> = {
  Regen: { verbal: 'Weil es stark regnete, fiel das Spiel aus.', zh: '因为下大雨，比赛取消了。', ans: 'Wegen des starken Regens fiel das Spiel aus.', wrong: ['Trotz des starken Regens fiel das Spiel aus.', 'Wegen des starken Regen fiel das Spiel aus.'] },
  Ankunft: { verbal: 'Nachdem wir angekommen waren, riefen wir an.', zh: '我们到了以后打了电话。', ans: 'Nach unserer Ankunft riefen wir an.', wrong: ['Vor unserer Ankunft riefen wir an.', 'Nach unsere Ankunft riefen wir an.'] },
  Abfahrt: { verbal: 'Bevor der Zug abfährt, kaufe ich Wasser.', zh: '火车开之前我买水。', ans: 'Vor der Abfahrt des Zuges kaufe ich Wasser.', wrong: ['Nach der Abfahrt des Zuges kaufe ich Wasser.', 'Vor der Abfahrt der Zug kaufe ich Wasser.'] },
  Verspätung: { verbal: 'Obwohl der Bus Verspätung hatte, kam ich pünktlich.', zh: '虽然公交晚点，我还是准时到了。', ans: 'Trotz der Verspätung des Busses kam ich pünktlich.', wrong: ['Wegen der Verspätung des Busses kam ich pünktlich.', 'Trotz der Verspätung der Bus kam ich pünktlich.'] },
  Krankheit: { verbal: 'Weil er krank war, blieb er zu Hause.', zh: '因为生病，他待在家里。', ans: 'Wegen seiner Krankheit blieb er zu Hause.', wrong: ['Trotz seiner Krankheit blieb er zu Hause.', 'Wegen seine Krankheit blieb er zu Hause.'] },
  Arbeit: { verbal: 'Während ich arbeite, höre ich Musik.', zh: '我工作的时候听音乐。', ans: 'Während der Arbeit höre ich Musik.', wrong: ['Nach der Arbeit höre ich Musik.', 'Während die Arbeit höre ich Musik.'] },
  Umzug: { verbal: 'Seit wir umgezogen sind, schlafe ich besser.', zh: '搬家以后我睡得更好了。', ans: 'Seit unserem Umzug schlafe ich besser.', wrong: ['Vor unserem Umzug schlafe ich besser.', 'Seit unser Umzug schlafe ich besser.'] },
  Prüfung: { verbal: 'Bevor ich die Prüfung mache, lerne ich jeden Tag.', zh: '考试之前我每天学习。', ans: 'Vor der Prüfung lerne ich jeden Tag.', wrong: ['Nach der Prüfung lerne ich jeden Tag.', 'Vor die Prüfung lerne ich jeden Tag.'] },
  Hilfe: { verbal: 'Weil du mir geholfen hast, habe ich es geschafft.', zh: '多亏你帮忙，我做成了。', ans: 'Dank deiner Hilfe habe ich es geschafft.', wrong: ['Trotz deiner Hilfe habe ich es geschafft.', 'Dank deine Hilfe habe ich es geschafft.'] },
  Kälte: { verbal: 'Obwohl es kalt war, gingen wir spazieren.', zh: '虽然很冷，我们还是去散步了。', ans: 'Trotz der Kälte gingen wir spazieren.', wrong: ['Wegen der Kälte gingen wir spazieren.', 'Trotz die Kälte gingen wir spazieren.'] },
  Rückkehr: { verbal: 'Wenn du zurückkommst, reden wir darüber.', zh: '等你回来我们再谈。', ans: 'Nach deiner Rückkehr reden wir darüber.', wrong: ['Vor deiner Rückkehr reden wir darüber.', 'Nach deine Rückkehr reden wir darüber.'] },
  Lärm: { verbal: 'Weil es so laut war, konnte ich nicht schlafen.', zh: '因为太吵，我睡不着。', ans: 'Wegen des Lärms konnte ich nicht schlafen.', wrong: ['Trotz des Lärms konnte ich nicht schlafen.', 'Wegen der Lärm konnte ich nicht schlafen.'] },
  Essen: { verbal: 'Nachdem wir gegessen hatten, gingen wir spazieren.', zh: '吃完饭我们去散步了。', ans: 'Nach dem Essen gingen wir spazieren.', wrong: ['Vor dem Essen gingen wir spazieren.', 'Nach das Essen gingen wir spazieren.'] },
};
export function nominalTask(w: Word): GramTask[] {
  const p = w.pos === 'n' ? NOMINAL[w.de] : undefined;
  if (!p) return [];
  return [{ sys: 'nominal', prompt: '名词化改写（书面语）：选意思不变、语法也对的一句', focus: p.verbal, answer: p.ans, options: [p.ans, ...p.wrong], tier: 0, rule: '书面语常把从句压成「介词 + 名词」：weil → wegen + 第二格，obwohl → trotz + 第二格，nachdem → nach + 第三格，bevor → vor + 第三格，während → während + 第二格。', full: p.ans, zh: p.zh, wordId: w.id }];
}

const one = (...specs: Spec[]): Gen => (w, rng) => pickOne(rng, specs.flatMap((sp) => build(w, sp)));

/** 考纲对照 2: prompt and rule of the grammars that also get hand-written items (src/data/grammar/more.ts). */
export const LINE_TEXT = {
  plq: PLQ,
  lassen: LASSEN,
  irgend: IRGEND,
  relWas: REL_WAS,
  nomAdj: NOM_ADJ,
  ohneZu: OHNE_ZU,
  hinHer: HIN_HER,
  alsOb: ALS_OB,
  posVerb: POS_VERB,
  compare: { prompt: SUP.prompt, rule: '比较级：形容词 + er（größer als），最高级：am … -sten；放在名词前面时后面还要加形容词词尾：eine größere Wohnung, das beste Restaurant。a / o / u 常变音，gut → besser → best-，viel → mehr → meist-，hoch → höher → höchst-，nah → näher → nächst-。' },
  adjPrep: ADJ_PREP_SPEC,
  woher: { prompt: WOHER.prompt, rule: '去哪里：zum / zur、nach（城市和没有冠词的国家）、in die（Schweiz、Türkei）、ins Kino、ans Meer；在哪里：beim、bei；从哪里来：vom、von、aus。回家 nach Hause，在家 zu Hause。人用 zu / bei / von：zu Oma, bei Oma, von Oma。' },
} satisfies Record<string, { prompt: string; rule: string }>;

export const LINE_GENS: Partial<Record<GramSys, Gen>> = {
  twoway: one(TWOWAY),
  woher: one(WOHER),
  posVerb: one(POS_VERB),
  dblObj: (w, rng) => pickOne(rng, orderTask(w, 'dblObj', '双宾语：选语序正确的一句', '两个宾语都是名词：第三格（人）在前，第四格（物）在后；代词在名词前；两个都是代词：第四格在前（Ich gebe es ihm.）。', dblObjWrong)),
  artSuffix: suffixTask,
  compare: (w, rng) => pickOne(rng, [...build(w, COMP), ...build(w, SUP), ...alsWieTask(w)]),
  connAdv: (w, rng) => pickOne(rng, orderTask(w, 'connAdv', 'deshalb / trotzdem / dann 放句首：选语序正确的一句', 'deshalb、trotzdem、dann、sonst、danach 放第一位时，变位动词紧跟在后面（第二位），主语放到动词后面（Deshalb bleibe ich zu Hause.）。', connWrong)),
  negAdv: one(NEG_ADV),
  k2: one(K2),
  future: one(FUTURE),
  relative: one(RELATIVE),
  passive: one(PASSIVE),
  zuInf: one(ZU_INF, ZU_SEP, CONNECTOR),
  alsWenn: one(ALS_WENN),
  plq: one(PLQ),
  nachdem: one(NACHDEM),
  indirect: (w, rng) => pickOne(rng, [...build(w, OB), ...orderTask(w, 'indirect', '间接疑问：选语序正确的一句', '间接疑问句（Weißt du, wo …? Ich frage, ob …）是从句：疑问词或 ob 之后，变位动词放末尾。', indirectWrong)]),
  lassen: one(LASSEN),
  passPast: one(PASS_PAST),
  genitive: one(GENITIVE),
  genPrep: one(GEN_PREP),
  nDecl: one(N_DECL),
  nomAdj: one(NOM_ADJ),
  dblConj: (w, rng) => pickOne(rng, dblConjTask(w)),
  tempClause: one(TEMP_CLAUSE),
  k1: one(K1),
  fvg: one(FVG),
  passAlt: one(SEIN_ZU, LASSEN_SICH, BAR),
  nomPrep: one(NOM_PREP),
  hinHer: one(HIN_HER),
  k2Past: one(K2_PAST),
  alsOb: one(ALS_OB),
  b2Conj: one(B2_CONJ),
  concess: (w, rng) => pickOne(rng, concessTask(w)),
  v2: (w, rng) => pickOne(rng, orderTask(w, 'v2', '时间、地点放句首：选语序正确的一句', '陈述句里变位动词永远站第二位：heute、am Montag、dann 放句首占了第一位，动词紧跟，主语退到动词后面（Heute gehe ich …）。', v2Wrong)),
  klammer: (w, rng) => pickOne(rng, orderTask(w, 'klammer', '情态动词 + 原形：选语序正确的一句', '句框：情态动词（muss、kann、will）站第二位，另一个动词用原形放到句子最后，其余成分夹在中间（Ich muss heute Brot kaufen.）。', klammerWrong)),
  subOrder: (w, rng) => pickOne(rng, orderTask(w, 'subOrder', '从句：选语序正确的一句', 'weil、dass、wenn、ob、obwohl 引出的从句里，变位动词放最后（…, weil ich müde bin.）。', subOrderWrong)),
  adjPrep: one(ADJ_PREP_SPEC),
  sodass: one(SODASS),
  ohneZu: one(OHNE_ZU),
  relWas: one(REL_WAS),
  irgend: one(IRGEND),
  modalPerf: one(MODAL_PERF),
  nominal: (w, rng) => pickOne(rng, nominalTask(w)),
};

/** Opening level of each line rule (十六「语法线」; 十五 wins where they differ). */
export const LINE_LV: Partial<Record<GramSys, number>> = {
  twoway: 32,
  woher: 32,
  posVerb: 32,
  dblObj: 35,
  artSuffix: 37,
  compare: 41,
  connAdv: 45,
  negAdv: 45,
  k2: 55,
  future: 61,
  relative: 63,
  passive: 65,
  zuInf: 67,
  alsWenn: 71,
  plq: 71,
  nachdem: 71,
  indirect: 73,
  lassen: 75,
  passPast: 81,
  genitive: 81,
  genPrep: 91,
  nDecl: 101,
  nomAdj: 101,
  dblConj: 85,
  tempClause: 89,
  k1: 121,
  fvg: 125,
  passAlt: 131,
  nomPrep: 135,
  // 1.0.114 (Lucas 2026-12-24): rein, raus, runter are heard every day, so not at 141 any more.
  hinHer: 53,
  k2Past: 101,
  alsOb: 126,
  b2Conj: 165,
  concess: 105,
  // 1.0.78 语法到 B2
  v2: 7,
  klammer: 9,
  subOrder: 23,
  irgend: 57,
  adjPrep: 85,
  sodass: 91,
  ohneZu: 95,
  relWas: 97,
  nominal: 145,
  modalPerf: 151,
};

/** For tests and the dev panel: every task one system can make on one word. */
export function allLineTasks(w: Word, sys: GramSys): GramTask[] {
  const specs: Record<string, Spec[]> = { twoway: [TWOWAY], woher: [WOHER], posVerb: [POS_VERB], negAdv: [NEG_ADV], k2: [K2], future: [FUTURE], relative: [RELATIVE], passive: [PASSIVE], zuInf: [ZU_INF, ZU_SEP, CONNECTOR], alsWenn: [ALS_WENN], plq: [PLQ], nachdem: [NACHDEM], lassen: [LASSEN], passPast: [PASS_PAST], genitive: [GENITIVE], genPrep: [GEN_PREP], nDecl: [N_DECL], nomAdj: [NOM_ADJ], tempClause: [TEMP_CLAUSE], compare: [COMP, SUP], indirect: [OB], k1: [K1], fvg: [FVG], passAlt: [SEIN_ZU, LASSEN_SICH, BAR], nomPrep: [NOM_PREP], hinHer: [HIN_HER], k2Past: [K2_PAST], alsOb: [ALS_OB], b2Conj: [B2_CONJ], adjPrep: [ADJ_PREP_SPEC], sodass: [SODASS], ohneZu: [OHNE_ZU], relWas: [REL_WAS], irgend: [IRGEND], modalPerf: [MODAL_PERF] };
  const out = (specs[sys] ?? []).flatMap((sp) => build(w, sp));
  if (sys === 'compare') out.push(...alsWieTask(w));
  if (sys === 'dblConj') out.push(...dblConjTask(w));
  if (sys === 'concess') out.push(...concessTask(w));
  if (sys === 'dblObj') out.push(...orderTask(w, 'dblObj', '', '', dblObjWrong));
  if (sys === 'connAdv') out.push(...orderTask(w, 'connAdv', '', '', connWrong));
  if (sys === 'indirect') out.push(...orderTask(w, 'indirect', '', '', indirectWrong));
  if (sys === 'v2') out.push(...orderTask(w, 'v2', '', '', v2Wrong));
  if (sys === 'klammer') out.push(...orderTask(w, 'klammer', '', '', klammerWrong));
  if (sys === 'subOrder') out.push(...orderTask(w, 'subOrder', '', '', subOrderWrong));
  if (sys === 'nominal') out.push(...nominalTask(w));
  if (sys === 'artSuffix') {
    const t = suffixTask(w, () => 0);
    if (t) out.push(t);
  }
  return out;
}
