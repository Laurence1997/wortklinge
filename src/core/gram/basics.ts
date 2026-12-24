// 语法书里讲了、游戏里没题的 A1–A2 语法 (1.0.50, Lucas 2026-12-04 语法体检 选 4): man 和 es gibt (16 级) · wissen 还是
// kennen (18 级) · doch 回答否定问句 (19 级) · wer / wen / wem (22 级) · dieser / welcher / jeder (31 级) ·
// da- / wo- + 介词 (41 级). Like the other grammar lines they hang on the word monster in front of you and use its own
// sentences; doch and wer / wen / wem, which example sentences don't show, are short dialogues (data/grammar/basics.ts).

import { pick, type Rng } from '../rng';
import type { GramTask } from './task';
import { exampleLines } from './lines';
import type { Many } from './auto';
import { DER_END, nounSlot } from './nouns';
import { CONJ } from '../../data/verbs';
import { DOCH_ITEMS, WFRAGE_ITEMS } from '../../data/grammar/basics';

const capLike = (x: string, like: string) => (/^[A-ZÄÖÜ]/.test(like) ? x.charAt(0).toUpperCase() + x.slice(1) : x);

// ---- wissen 还是 kennen (18 级) -------------------------------------------------------------------------------

const WK_PAIR: Record<string, string | ((de: string) => string)> = {
  weißt: 'kennst', wissen: 'kennen', wisst: 'kennt', wusste: 'kannte', wusstest: 'kanntest', wussten: 'kannten',
  kennst: 'weißt', kennen: 'wissen', kenne: 'weiß', kannte: 'wusste', kanntest: 'wusstest', kannten: 'wussten',
  weiß: (de) => (/\bich\b/i.test(de) ? 'kenne' : 'kennt'),
  kennt: (de) => (/\bihr\b/.test(de) ? 'wisst' : 'weiß'),
};
const WK_RE = /(^|[\s,])(weiß|weißt|wissen|wisst|wusste|wusstest|wussten|kenne|kennst|kennt|kennen|kannte|kanntest|kannten|Weiß|Weißt|Wissen|Kennst|Kennen|Kennt)(?=[\s,.!?])/;

/** Things one can say with either verb: Ich weiß / kenne seine Adresse nicht. */
const BOTH_WK = /\b(Adresse|[A-ZÄÖÜ]?[a-zäöüß]*nummer|Nummer|Weg|Unterschied|Geschichte|Aufenthaltsort|PIN|Passwort|[A-ZÄÖÜ][a-zäöüß]*zeiten|Uhrzeit|Namen|Antwort|Lösung|Grund|Preis|Titel|Geburtstag|Datum)\b/;
/** The clause the position stands in, up to the next comma or full stop. */
const clauseAt = (de: string, at: number) => {
  const from = Math.max(...[',', '.', '!', '?', '–', ':'].map((x) => de.lastIndexOf(x, at))) + 1;
  const to = de.slice(at).search(/[,.!?–:]/);
  return de.slice(from, to < 0 ? undefined : at + to);
};

export const wissenAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = WK_RE.exec(de);
    if (!m) continue;
    // kennenlernen, sich auskennen, Bescheid wissen and the noun Wissen are other things.
    if (/\b(kennenlernen|kennengelernt|kennen lernen|auskennen|kennt sich|kenne mich|kennst dich|Bescheid)\b/i.test(de) || /\bkenn\w* (du dich|Sie sich|ihr euch)\b/i.test(de)) continue;
    // Wissen (knowledge) and Weiß (the colour) are nouns; a question opens with the verb.
    if (/^(Wissen|Weiß)$/.test(m[2]) && (m.index + m[1].length > 0 || !/\?$/.test(de))) continue;
    // Eine Adresse, eine Nummer, den Weg can one kennen and wissen.
    if (BOTH_WK.test(clauseAt(de, m.index + m[1].length))) continue;
    const at = m.index + m[1].length;
    const low = m[2].toLowerCase();
    const p = WK_PAIR[low];
    const other = capLike(typeof p === 'function' ? p(de) : p, m[2]);
    const isW = low.startsWith('w');
    out.push({
      sys: 'wissen',
      prompt: `wissen 还是 kennen：知道一件事用 wissen，认识人、地方、东西用 kennen · ${zh}`,
      focus: `${de.slice(0, at)}___${de.slice(at + m[2].length)}`,
      answer: m[2],
      options: [m[2], other],
      tier: 0,
      rule: isW
        ? 'wissen = 知道一件事（后面常跟从句或 das / es / viel）：Ich weiß, wo er wohnt.'
        : 'kennen = 认识、熟悉（后面跟人、地方、东西）：Ich kenne ihn. Kennst du Berlin?',
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
};

// ---- man 和 es gibt (16 级) -----------------------------------------------------------------------------------

let ER_FORM: Map<string, string> | null = null;
/** er-form → infinitive (kann → können, gibt → geben), for one-word forms only. */
function infOf(form: string): string | undefined {
  if (!ER_FORM) {
    ER_FORM = new Map();
    for (const [inf, c] of Object.entries(CONJ)) if (!c.forms.er.includes(' ') && !ER_FORM.has(c.forms.er)) ER_FORM.set(c.forms.er, inf);
  }
  return ER_FORM.get(form.toLowerCase());
}

export const manAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    // «Man kann …» (verb right after) or «Hier darf man …» (verb right before, second place).
    let at = -1;
    let verb = '';
    const m1 = /^(Man) ([a-zäöüß]+)(?=[\s,.!?])/.exec(de);
    const m2 = m1 ? null : /^([A-ZÄÖÜ][^,.!?]*?) ([a-zäöüß]+) man(?=[\s,.!?])/.exec(de);
    if (m1) (verb = m1[2]), (at = 4);
    else if (m2) (verb = m2[2]), (at = m2[1].length + 1);
    const inf = verb ? infOf(verb) : undefined;
    if (inf && at > 0 && !['sein', 'haben'].includes(inf) && de.slice(at, at + verb.length) === verb) {
      out.push({
        sys: 'man',
        prompt: `man 当主语：动词跟 er 一样变 · ${zh}`,
        focus: `${de.slice(0, at)}___${de.slice(at + verb.length)}（${inf}）`,
        answer: verb,
        tier: 1,
        rule: 'man（人们、大家）当主语，动词用 er / sie / es 的形式：man kann, man muss, man spricht。',
        full: de,
        zh,
        wordId: w.id,
      });
      continue;
    }
    // es gibt + Akkusativ: the article after it.
    const g = /\b(es gibt|gibt es|Es gibt|Gibt es) (einen|eine|ein|keinen|keine|kein)(?= [A-ZÄÖÜ])/.exec(de);
    if (g) {
      const art = g[2];
      const at2 = g.index + g[1].length + 1;
      out.push({
        sys: 'man',
        prompt: `es gibt 后面用第四格：填冠词（${art.startsWith('k') ? 'kein' : 'ein'}）· ${zh}`,
        focus: `${de.slice(0, at2)}___${de.slice(at2 + art.length)}`,
        answer: art,
        tier: 1,
        rule: 'es gibt（有）后面的东西用第四格：Es gibt einen Park. Hier gibt es keinen Supermarkt.',
        full: de,
        zh,
        wordId: w.id,
      });
    }
  }
  return out;
};

// ---- doch (19 级) 和 wer / wen / wem (22 级) -----------------------------------------------------------------

const byHost = <T extends [string, ...unknown[]]>(rows: T[]) => {
  const m = new Map<string, T[]>();
  for (const r of rows) m.set(r[0], [...(m.get(r[0]) ?? []), r]);
  return m;
};
const DOCH = byHost(DOCH_ITEMS);
const WFRAGE = byHost(WFRAGE_ITEMS);

export const dochAll: Many = (w) =>
  (DOCH.get(w.de) ?? []).map(([, q, reply, ans, zh]) => ({
    sys: 'doch' as const,
    prompt: `ja、nein 还是 doch：对否定问句说「不，是……」要用 doch · ${zh}`,
    focus: `${q}  —  ${reply}`,
    answer: ans,
    options: ['Ja', 'Nein', 'Doch'],
    tier: 0 as const,
    rule: '肯定问句：ja / nein。否定问句（带 nicht / kein）：同意否定说 nein，反驳（其实是肯定的）说 doch：Kommst du nicht? — Doch!',
    full: `${q} ${reply.replace('___', ans)}`,
    zh,
    wordId: w.id,
  }));

export const wfrageAll: Many = (w) =>
  (WFRAGE.get(w.de) ?? []).map(([, q, reply, ans, zh]) => ({
    sys: 'wfrage' as const,
    prompt: `疑问词：问人，主语用 wer，第四格 wen，第三格 wem；问东西用 was · ${zh}`,
    focus: `${q}  —  ${reply}`,
    answer: ans,
    options: ['Wer', 'Wen', 'Wem', 'Was'],
    tier: 0 as const,
    rule: '问人：做主语 wer（Wer hilft dir?），第四格 wen（Wen besuchst du?），第三格 wem（Wem hilfst du?）；问东西 was。',
    full: `${q.replace('___', ans)} ${reply}`,
    zh,
    wordId: w.id,
  }));

// ---- dieser / welcher / jeder (31 级) ------------------------------------------------------------------------

const DIESER_RE = /(^|[\s,])((dies|welch|jed)(er|e|es|en|em))(?=[\s,.!?])/i;

export const dieserAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = DIESER_RE.exec(de);
    if (!m) continue;
    const stem = m[3].toLowerCase();
    // «jedes Mal», «dieses Jahr» are fine; «jeden Tag» too. Only skip a pronoun with no noun after it at the end.
    const at = m.index + m[1].length;
    const base = stem === 'dies' ? 'dieser' : stem === 'welch' ? 'welcher' : 'jeder';
    // diese Bäume, mit diesen Leuten: more than one. A noun the word list doesn't have goes by the Chinese; where the
    // German is one and the Chinese is many (dieses Stroh, 这些稻草) the hint keeps to the word alone.
    const noun = /^(?: [a-zäöüß]+)* ([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+)/.exec(de.slice(at + m[2].length));
    const x = noun && nounSlot(DER_END, m[4].toLowerCase(), noun[1], de.slice(0, at), de.slice(at + m[2].length + noun[0].length));
    const zhMany = /这些|哪些/.test(zh);
    const many = x ? x.g === 'pl' : zhMany;
    const zhw = stem === 'jed' ? '，每个' : !many && zhMany ? '' : stem === 'dies' ? (many ? '，这些' : '，这个') : many ? '，哪些' : '，哪个';
    out.push({
      sys: 'dieser',
      prompt: `${base}：词尾跟 der / die / das 一样变 · ${zh}`,
      focus: `${de.slice(0, at)}___${de.slice(at + m[2].length)}（${base}${zhw}）`,
      answer: m[2],
      tier: 1,
      rule: `${base} 的词尾和定冠词一样：der → ${base}，die → ${base.slice(0, -1)}，das → ${base.slice(0, -2)}es，den → ${base.slice(0, -2)}en，dem → ${base.slice(0, -2)}em。`,
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
};

// ---- da- / wo- + 介词 (41 级) -------------------------------------------------------------------------------

const PREPS_DW = ['auf', 'an', 'über', 'unter', 'in', 'aus', 'mit', 'für', 'von', 'zu', 'nach', 'bei', 'um', 'gegen', 'vor', 'hinter', 'neben', 'durch'];
const DW_RE = new RegExp(`(^|[\\s,])((da|wo)(r?)(${PREPS_DW.join('|')}))(?=[\\s,.!?])`, 'i');

/** Ich freue mich darauf, dich zu sehen: a clause or a zu group follows that says what it is about. */
const pointsAhead = (rest: string) => /^ zu [a-zäöüß]+n[.!?]|^[^.!?,]*, (dass|ob|wie|was|wer|wen|wem|wo|wann|warum|woher|wohin|welche[nrms]?)\b(?! denn\b)|^[^.!?,]*, [^.!?]*(\bzu [a-zäöüß]+n|[a-zäöüß]zu[a-zäöüß]+n)\b/.test(rest);

const AWAY = /(^|[\s,])(fliegt|fliegen|flog|flogen|läuft|laufen|lief|liefen|rennt|rennen|rannte|rannten|fährt|fahren|fuhr|fuhren|kommt|kommen|kam|kamen|trägt|tragen|trug|trugen|(mach(e|st|t|en|te|ten)) (mich|dich|sich|uns|euch))(?=[\s,])/i;

export const daWoAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = DW_RE.exec(de);
    if (!m) continue;
    const word = m[2];
    const low = word.toLowerCase();
    const prep = m[5].toLowerCase();
    // The r goes in before a vowel only (darauf, woran; damit, wofür): a word that breaks it is something else.
    if (/^[aeiouäöü]/.test(prep) !== (m[4] === 'r')) continue;
    // «damit» (so that) after a comma, «davon» in «davon abgesehen» etc. are conjunctions or fixed: skip damit after a comma.
    if (low === 'damit' && /,\s*$/.test(de.slice(0, m.index + m[1].length))) continue;
    // dazu (on top), dabei (with it, while), danach / davor (after, before), darunter (among them) are mostly adverbs here,
    // not a verb's preposition: left out.
    if (['darum', 'dadurch', 'dazu', 'dabei', 'danach', 'davor', 'dahinter', 'daneben', 'darunter', 'dagegen', 'darin', 'daraus'].includes(low)) continue;
    const at = m.index + m[1].length;
    // Die Blätter flogen davon, sie machten sich davon: «away», a part of the verb.
    if (low === 'davon' && /^[.!?]/.test(de.slice(at + word.length)) && AWAY.test(de)) continue;
    out.push({
      sys: 'daWo',
      prompt: `${m[3].toLowerCase() === 'wo' ? 'wo- + 介词：问什么事，或者接从句' : pointsAhead(de.slice(at + word.length)) ? 'da- + 介词：先占个位置，指后面那句话' : 'da- + 介词：指前面说过的事或东西'}（介词 ${prep}）· ${zh}`,
      focus: `${de.slice(0, at)}___${de.slice(at + word.length)}（${m[3].toLowerCase()} + ${prep}）`,
      answer: word,
      tier: 1,
      rule: '东西和事情不用 auf es / auf was，要说 darauf / worauf；介词以元音开头时中间加 r：darauf, daran, worüber；人还是用 auf ihn / auf wen。',
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
};

export const oneOf = (xs: GramTask[], rng: Rng): GramTask | null => (xs.length ? pick(rng, xs) : null);
