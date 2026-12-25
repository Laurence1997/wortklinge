// Which word of a sentence can be its finite verb, and does it fit the subject next to it (1.0.115). The old check
// looked at the word right after every pronoun and called «Können Sie bitte …», «Heute muss ich arbeiten» and «Ich habe
// es meinen Eltern gesagt» wrong. This one only speaks up where the subject and the verb certainly belong together:
//   · the subject opens the clause and the verb follows (Ich wohnst, Mein Bruder arbeiten),
//   · the verb stands right before ich / du / er / wir / man and nothing else in the clause fits it (Heute gehst ich),
//   · a weil / dass / wenn clause ends in the wrong form (weil ich müde bist).
// Word order the same way (orderSlips): the verb second in a main clause (Heute ich gehe, Ich in Berlin wohne, Wenn es
// regnet, ich bleibe), last behind weil / dass / wenn (weil ich habe Hunger).
// Everything else it leaves alone. test/finite.test.ts holds the learner mistakes it must find; every example sentence
// of the word list has to pass.

import { gendersOf } from './bothRight';
import { normalize } from './grading';
import type { Word } from './types';
import { STRONG_VERBS } from '../data/grammar/strongVerbs';
import { LEX_PAST } from '../data/lexicon';
import { CONJ, PERSONS, type Person } from '../data/verbs';
import { WORDS } from '../data/words';

const k = normalize;

/** Verbs outside the word list that a player (or one of our example sentences) uses all the same: regular ones by their
 *  infinitive, single irregular forms after it. Enough to see that the sentence has a verb. */
const MORE_VERBS =
  'spitzen schälen mahlen raspeln bügeln formen schwärmen strömen tropfen schlängeln versperren hallen vermindern durchleben dekorieren applaudieren rahmen erhellen debattieren verwüsten verleumden betrauern ranken tagen konvertieren kommandieren verstummen hauchen belagern schlichten umwickeln trotzen rücken verbeugen bewaffnen verbüßen pflügen illustrieren erstaunen verzerren lasten verströmen kapitulieren fahnden umschließen reifen funkeln fällen krempeln knirschen verschandeln konsumieren verfärben streifen zwitschern ehren spülen rühren kleben basteln malen turnen klettern rudern joggen surfen chillen googeln posten liken scrollen zoomen skypen campen grillen picknicken stricken nähen häkeln fegen wischen saugen putzen lüften falten kneten würzen pfeffern salzen braten rösten knabbern nippen schlürfen gähnen niesen husten schwitzen zittern frieren duften stinken klingeln klopfen läuten piepsen knurren bellen miauen wiehern grasen stimulieren mildern erhören schmerzen pochen';
const MORE_FORMS = 'verriss bestrich entfuhr zersprang rann schuf gefror umschloss verstößt wüsste wüsstest wüssten gäbe gäbst gäben käme kämst kämen ginge gingen fände fänden ließe ließen bliebe blieben täte täten bräuchte bräuchtest bräuchten sei seist seien siehe tu tue schau';

// Two-form modals, sein / haben / werden and the common strong pasts: always finite, whoever the subject is.
const IRREG_FINITE =
  'war warst waren wart hatte hattest hatten hattet wurde wurdest wurden wurdet würde würdest würden würdet wäre wärst wären wärt hätte hättest hätten hättet kann kannst können könnt konnte konntest konnten könnte könntest könnten könntet muss musst müssen müsst musste musstest mussten mussten müsste müssten müsstest will willst wollen wollt wollte wolltest wollten soll sollst sollen sollt sollte solltest sollten sollten darf darfst dürfen dürft durfte durftest durften dürfte dürften mag magst mögen mögt mochte mochten möchte möchtest möchten möchtet weiß weißt wissen wisst wusste wusstest wussten gibt gab gaben ging gingen kam kamen sah sahen stand standen fand fanden lag lagen saß saßen tat taten brachte dachte kannte nannte rannte';

let FINITE: Set<string> | null = null;
let PAST: Set<string> | null = null;
/** Every word (lower case, as written) that can be a finite verb: present, past, subjunctive, the common ones by hand. */
export function finiteSet(): Set<string> {
  if (FINITE) return FINITE;
  const set = new Set(IRREG_FINITE.split(' '));
  const past = new Set(IRREG_FINITE.split(' ').filter((x) => !/^(kann|kannst|können|könnt|muss|musst|müssen|müsst|will|willst|wollen|wollt|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|mag|magst|mögen|mögt|weiß|weißt|wissen|wisst|gibt)$/.test(x)));
  const weak = (stem: string) => {
    if (stem.length >= 2) for (const e of ['te', 'test', 'ten', 'tet', 'ete', 'etest', 'eten', 'etet']) set.add(stem + e), past.add(stem + e);
  };
  for (const c of Object.values(CONJ)) {
    for (const f of Object.values(c.forms)) set.add(f.split(' ')[0].toLowerCase());
    for (const l of Object.values(c.alt ?? {})) for (const f of l ?? []) set.add(f.split(' ')[0].toLowerCase());
    const wir = c.forms.wir.split(' ')[0].toLowerCase();
    if (/e[lr]n$/.test(wir)) set.add(`${wir.slice(0, -1)}e`); // ich verschlüssele beside ich verschlüssle
    weak(wir.replace(/e?n$/, ''));
  }
  // Irregular past forms of every verb of the list (verstand, riss, brachte), not only of the base verbs.
  for (const row of [...Object.values(LEX_PAST), ...STRONG_VERBS.map((v) => v.praet)]) {
    const p = row.split('|')[0].split(' ')[0].toLowerCase();
    for (const e of ['', 'st', 'en', 'n', 't', 'est', 'et']) set.add(p + e), past.add(p + e);
  }
  for (const v of STRONG_VERBS) set.add(v.er.toLowerCase());
  for (const inf of MORE_VERBS.split(' ')) {
    const stem = inf.replace(/e?n$/, '');
    for (const e of ['e', 'st', 't', 'est', 'et']) set.add(stem + e);
    if (/e[lr]$/.test(stem)) set.add(stem.replace(/e([lr])$/, '$1e'));
    set.add(inf);
    weak(stem);
  }
  for (const f of MORE_FORMS.split(' ')) set.add(f), past.add(f);
  PAST = past;
  return (FINITE = set);
}

/** Present-tense forms → the persons each is right for. */
let FORMS: Map<string, Set<Person>> | null = null;
function forms(): Map<string, Set<Person>> {
  if (FORMS) return FORMS;
  const m = new Map<string, Set<Person>>();
  for (const c of Object.values(CONJ))
    for (const p of PERSONS)
      for (const f of [c.forms[p], ...(c.alt?.[p] ?? [])]) {
        const key = k(f);
        if (!key || key.includes(' ')) continue;
        if (!m.has(key)) m.set(key, new Set());
        m.get(key)!.add(p);
      }
  return (FORMS = m);
}

/** Nouns → every gender they have, the ones the word list does not know included (der / die See, die / das Band). */
const TWO_GENDERS: Record<string, string> = {
  band: 'mfn', see: 'mf', leiter: 'mf', steuer: 'fn', gehalt: 'mn', teil: 'mn', tor: 'mn', schild: 'mn', verdienst: 'mn', erbe: 'mn', laster: 'mn', kunde: 'mf', moment: 'mn', mark: 'fn',
  flur: 'mf', kiefer: 'mf', heide: 'mf', golf: 'mn', tau: 'mn', otter: 'mf', messer: 'mn', bund: 'mn', bauer: 'mn', hut: 'mf', weise: 'mf', gefallen: 'mn', korn: 'mn', junge: 'mn', mass: 'fn', bulle: 'mf',
  single: 'mfn', service: 'mn', mangel: 'mf', pony: 'mn', kristall: 'mn', pack: 'mn', ekel: 'mn', militaer: 'mn', elf: 'mf', essen: 'n', leben: 'n',
};
let NOUNS: Map<string, { w: Word; g: Set<'m' | 'f' | 'n'> }> | null = null;
export function nounOf(token: string): { w: Word; g: Set<'m' | 'f' | 'n'> } | null {
  if (!NOUNS) {
    NOUNS = new Map();
    for (const w of WORDS) {
      if (!w.art || w.plOnly || w.de.includes(' ')) continue;
      const key = k(w.de).replace(/ /g, '');
      const e = NOUNS.get(key) ?? { w, g: new Set() };
      for (const g of gendersOf(w)) e.g.add(g);
      for (const g of TWO_GENDERS[key] ?? '') e.g.add(g as 'm' | 'f' | 'n');
      NOUNS.set(key, e);
    }
  }
  return NOUNS.get(k(token).replace(/ /g, '')) ?? null;
}

const PRON: Record<string, Person[]> = { ich: ['ich'], du: ['du'], er: ['er'], es: ['er'], man: ['er'], wir: ['wir'], ihr: ['ihr'], sie: ['er', 'sie'] };
/** Pronouns that are never an object: a verb right before one of them belongs to it. */
const ONLY_SUBJECT = new Set(['ich', 'du', 'er', 'wir', 'man']);
const SUBORD = new Set('weil dass wenn ob als obwohl damit bevor nachdem während da falls sobald bis seit seitdem sodass solange'.split(' ').map(k));
const JOIN = new Set(['und', 'oder', 'aber', 'denn', 'sondern', 'doch', 'sowie']);
/** Look like verb forms but hardly ever are one next to a pronoun (Können Sie bitte, Ich habe es meinen Eltern gesagt). */
const NOT_VERB = new Set(['bitte', 'meine', 'meinen', 'danke', 'schade', 'liebe', 'lieben', 'laut', 'lebe']);
/** Verbs that take a dative: «Ihr gefallen die Schuhe» is right, ihr is not its subject. */
const TO_HER = new Set('gefallen fehlen helfen schmecken passen stehen gehoeren gelingen reichen tun genuegen bleiben folgen danken glauben nuetzen schaden antworten begegnen gratulieren vertrauen verzeihen widersprechen drohen dienen aehneln geben bringen schenken schicken zeigen erklaeren'.split(' '));
/** Someone is being quoted: er habe, sie sei, es gebe are right then (Konjunktiv I). */
const REPORT = /\b(sag|sagt|sagte|sagten|mein|meint|meinte|behaupte|erklär|bericht|frag|fragt|fragte|schreib|schrieb|schreibt|antwort|glaub|hieß|heißt|laut|angeblich|zufolge|erzähl|versprach|verspricht|betont|betonte|dass|ob)/i;

export interface Clause {
  toks: string[];
  /** Opened by und / oder / aber … without a comma: «… mein Bruder und ich kochen» may still be one subject. */
  joined: boolean;
  /** Which sentence of the text, and which clause of it. */
  sent: number;
  at: number;
}

/** The clauses of a text as they were typed: cut at punctuation, and at und / oder / aber … once a finite verb came
 *  before them (Ich esse Brot und du trinkst Tee; but not «Mein Bruder und ich»). */
export function clausesOf(text: string): Clause[] {
  const out: Clause[] = [];
  const f = forms();
  finiteSet();
  const decisive = (t: string) => {
    if (PAST!.has(t.toLowerCase())) return true;
    const p = f.get(k(t));
    return !!p && t === t.toLowerCase() && !NOT_VERB.has(k(t)) && [...p].some((x) => x !== 'wir' && x !== 'sie');
  };
  const clean = text.replace(/[’'`´]s\b/g, ' es').replace(/[’'`´]/g, '');
  clean.split(/[.!?…:;]+/).filter((x) => x.trim()).forEach((sentence, sent) => {
    let at = 0;
    for (const part of sentence.split(/[,"„“”«»()–—/]+|\s-\s/)) {
      let cur: string[] = [];
      let verb = false;
      let joined = false;
      const push = () => cur.length && out.push({ toks: cur, joined, sent, at: at++ });
      for (const t of part.split(/\s+/).filter(Boolean)) {
        if (verb && JOIN.has(t.toLowerCase())) {
          push();
          cur = [];
          verb = false;
          joined = true;
          continue;
        }
        if (decisive(t)) verb = true;
        cur.push(t);
      }
      push();
    }
  });
  return out;
}

let FIN_KEYS: Set<string> | null = null;
/** Normalized text that opens with a finite verb (…, wohnte ich in Shanghai): what stands behind a side clause. */
export function verbFirst(normalized: string): boolean {
  FIN_KEYS ??= new Set([...finiteSet()].map(k));
  const [verb, next] = normalized.trim().split(' ');
  return !!next && FIN_KEYS.has(verb);
}

export interface PersonSlip {
  /** The two words as they stand in the text (ich wohnst, gehst ich). */
  bad: string;
  /** The subject alone, and the form it takes. */
  who: string;
  right: string;
}

/** Subject and verb that certainly do not fit each other. Empty = nothing the rules are sure about. */
export function personSlips(text: string): PersonSlip[] {
  const f = forms();
  finiteSet();
  const out: PersonSlip[] = [];
  const reported = REPORT.test(text);
  // raste is the past of rasen before it is the present of rasten: a form that can be a past tense is not judged.
  const persons = (t: string | undefined, first = false) => (t && (first || t === t.toLowerCase()) && !NOT_VERB.has(k(t)) && !PAST!.has(t.toLowerCase()) ? f.get(k(t)) ?? null : null);
  const fits = (p: Set<Person> | null | undefined, want: Person[]) => !!p && want.some((x) => p.has(x));
  const inPast = (t: string) => PAST!.has(t.toLowerCase());
  const rightOf = (t: string, who: Person) => {
    const key = k(t);
    const c = Object.values(CONJ).find((x) => PERSONS.some((p) => k(x.forms[p]) === key));
    return c?.forms[who] ?? '';
  };
  const say = (bad: string, who: string, verb: string, person: Person) => out.push({ bad, who, right: rightOf(verb, person) });
  // Konjunktiv I looks like the ich form (er habe, sie wohne): right in reported speech, so only the first clause counts.
  const konj1 = (p: Set<Person>, want: Person[], at: number) => p.size === 1 && p.has('ich') && want.includes('er') && (at > 0 || reported);

  const onlyInf = (p: Set<Person>) => [...p].every((x) => x === 'wir' || x === 'sie');

  clausesOf(text).forEach(({ toks, joined }, at) => {
    // Auch ich reite, Nur du kennst: the little word in front belongs to the subject.
    const cl = /^(auch|nur|selbst|sogar)$/i.test(toks[0]) && PRON[toks[1]?.toLowerCase()] ? toks.slice(1) : toks;
    const c0 = cl[0].toLowerCase();
    // 1. The subject opens the clause, the verb follows.
    const want = PRON[c0];
    if (want && cl.length >= 2) {
      const p = persons(cl[1]);
      const next = cl[2]?.toLowerCase() ?? '';
      // «Sie habe ich gesehen», «Ihr hilft niemand», «Es kommen viele Leute»: the pronoun is not the subject.
      const other = PRON[next] && fits(p, PRON[next]);
      const dative = c0 === 'ihr' && !!p && !p.has('ich') && !p.has('du') && (!onlyInf(p) || TO_HER.has(k(cl[1])));
      if (p && !fits(p, want) && !other && !dative && !konj1(p, want, at) && !(joined && onlyInf(p)) && !(c0 === 'es' && !p.has('du'))) say(`${cl[0]} ${cl[1]}`, cl[0].toLowerCase(), cl[1], want[0]);
    } else if (/^(der|ein|mein|dein|sein|unser|kein|dieser|jeder)$/i.test(cl[0]) && cl.length >= 3 && /^[A-ZÄÖÜ]/.test(cl[1])) {
      // Mein Bruder arbeiten: a masculine noun in the nominative is the subject, whatever comes later (der Grund sind …
      // is the one exception).
      const n = nounOf(cl[1]);
      const p = persons(cl[2]);
      if (n && n.g.size === 1 && n.g.has('m') && p && !p.has('er') && !konj1(p, ['er'], at) && k(cl[2]) !== 'sind') say(`${cl[0]} ${cl[1]} ${cl[2]}`, `${cl[0].toLowerCase()} ${cl[1]}`, cl[2], 'er');
    }
    // 2. The verb right before ich / du / er / wir / man.
    if (!SUBORD.has(k(c0)))
      for (let i = 0; i + 1 < cl.length; i++) {
        const who = cl[i + 1].toLowerCase();
        const p = persons(cl[i], i === 0);
        if (!p) {
          if (inPast(cl[i])) break;
          continue;
        }
        if (!ONLY_SUBJECT.has(who)) {
          if (!onlyInf(p)) break;
          continue;
        }
        const rest = cl.slice(i + 2);
        const later = rest.some((t) => inPast(t) || fits(f.get(k(t)), PRON[who]));
        const more = /^(und|oder|noch|sowie|bzw|auch|selbst|alleine?)$/i.test(rest[0] ?? '');
        const imperative = who === 'du' && p.size === 1 && p.has('ich');
        const zu = i > 0 && cl[i - 1].toLowerCase() === 'zu';
        if (!fits(p, PRON[who]) && !later && !more && !imperative && !zu && !konj1(p, PRON[who], at)) say(`${cl[i]} ${cl[i + 1]}`, who, cl[i], PRON[who][0]);
        break;
      }
    // 3. weil ich müde bist: the verb at the end of a clause with ich / du / er / wir / man behind the conjunction.
    if (SUBORD.has(k(c0)) && cl.length >= 3 && ONLY_SUBJECT.has(cl[1].toLowerCase())) {
      const who = cl[1].toLowerCase();
      const last = cl[cl.length - 1];
      const p = persons(last);
      const before = cl.slice(2, -1).some((t) => inPast(t) || !!f.get(k(t)));
      const zu = cl[cl.length - 2].toLowerCase() === 'zu';
      if (p && !zu && !before && !fits(p, PRON[who]) && !konj1(p, PRON[who], at) && !/^(als|bis|seit|da)$/.test(c0)) say(`${cl[1]} … ${last}`, who, last, PRON[who][0]);
    }
  });
  return out;
}

/** Adverbs that open a main clause again and again; the verb comes right after them. */
const FRONT = new Set(
  'heute gestern morgen übermorgen vorgestern jetzt dann danach manchmal oft hier dort leider vielleicht deshalb deswegen darum daher trotzdem außerdem normalerweise zuerst später bald abends morgens mittags nachmittags vormittags nachts immer endlich plötzlich natürlich zuletzt schließlich inzwischen sonst zum'.split(' '),
);
/** What may stand between a pronoun and its verb: Ich selbst, Wir beide, Ich persönlich, Ich als Arzt, Er aber. */
const BESIDE = /^(selbst|selber|auch|persönlich|als|allein|alleine|aber|jedoch|hingegen|dagegen|für|beide|beiden|alle|alles|nur|nicht|und|oder|noch|zwei|drei|vier|fünf)$/;
const FINAL = new Set('weil dass wenn obwohl ob bevor nachdem damit falls sobald'.split(' '));
const MODAL = /^(kann|kannst|können|könnt|muss|musst|müssen|müsst|will|willst|wollen|wollt|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet|mag|magst|konnte|musste|wollte|sollte|durfte|würde|würdest|würden)$/;

export interface OrderSlip {
  bad: string;
  rule: 'second' | 'after' | 'last';
}

/** A verb that certainly stands in the wrong place. Empty = nothing the rules are sure about. */
export function orderSlips(text: string): OrderSlip[] {
  const f = forms();
  const fin = finiteSet();
  const out: OrderSlip[] = [];
  const lower = (t: string | undefined): t is string => !!t && t === t.toLowerCase();
  const past = (t: string) => PAST!.has(t.toLowerCase());
  /** Can this word be the finite verb of that subject? */
  const fits = (t: string | undefined, who: string) => lower(t) && !NOT_VERB.has(k(t)) && (past(t) || (PRON[who] ?? []).some((x) => f.get(k(t))?.has(x)) || MODAL.test(t));
  const all = clausesOf(text);
  const question = /\?\s*$/.test(text);
  all.forEach(({ toks: cl, sent, at }, i) => {
    const c0 = cl[0].toLowerCase();
    const c1 = cl[1]?.toLowerCase() ?? '';
    // Heute ich gehe ins Kino.
    if (FRONT.has(c0) && ONLY_SUBJECT.has(c1) && fits(cl[2], c1)) out.push({ bad: `${cl[0]} ${cl[1]} ${cl[2]}`, rule: 'second' });
    // Ich in Berlin wohne. Er immer trinkt Kaffee.
    else if (ONLY_SUBJECT.has(c0) && c0 !== 'du' && at === 0 && cl.length >= 3 && !question && !fin.has(c1) && !fin.has(`${c1}e`) && !BESIDE.test(c1) && !(c0 === 'wir' && (!lower(cl[1]) || /^(in|mit|aus|hier|dort)$/.test(c1)))) {
      const v = cl.findIndex((t, n) => n >= 2 && fits(t, c0));
      if (v >= 2 && cl.slice(1, v).every((t) => !fin.has(t.toLowerCase()))) out.push({ bad: `${cl[0]} ${cl[1]}${v > 2 ? ' …' : ''} ${cl[v]}`, rule: 'second' });
    }
    // Wenn es regnet, ich bleibe zu Hause. (Ob …, ich komme and Wenn du mich fragst, ich … are right.)
    const prev = all[i - 1];
    if (prev && prev.sent === sent && prev.at === 0 && at === 1 && /^(wenn|weil|obwohl|nachdem|bevor|falls|sobald)$/.test(prev.toks[0].toLowerCase()) && !/(fragst|fragen|brauchst|brauchen|ehrlich bin|ehrlich sind)$/.test(prev.toks.join(' ')) && ONLY_SUBJECT.has(c0) && fits(cl[1], c0))
      out.push({ bad: `…, ${cl[0]} ${cl[1]}`, rule: 'after' });
    // weil ich habe Hunger, dass er kommt nach Hause.
    if (FINAL.has(c0) && ONLY_SUBJECT.has(c1) && cl.length >= 4 && fits(cl[2], c1)) {
      const last = cl[cl.length - 1];
      const lastForm = f.get(k(last));
      const canEnd = lower(last) && (past(last) || MODAL.test(last) || !!lastForm || fin.has(last));
      // weil ich will schlafen: the infinitive at the end cannot be the verb of ich.
      const infAtEnd = lower(last) && !!lastForm && !lastForm.has(PRON[c1][0]) && MODAL.test(cl[2]) && c1 !== 'wir';
      if (!canEnd || infAtEnd) out.push({ bad: `${cl[0]} ${cl[1]} ${cl[2]} …`, rule: 'last' });
    }
  });
  return out;
}

export const ORDER_ZH: Record<OrderSlip['rule'], string> = {
  second: '主句里变位动词放第二位',
  after: '从句放在前面时，后面的主句先说动词',
  last: 'weil / dass / wenn 这类从句里，变位动词放最后',
};

/** The first sure slip of a text in words, for answers that count all the same; null = none found. */
export function slipZh(text: string): string | null {
  const p = personSlips(text)[0];
  if (p) return `${p.bad}，${p.who} 后面是 ${p.right || '另一个形式'}`;
  const o = orderSlips(text)[0];
  return o ? `语序「${o.bad}」：${ORDER_ZH[o.rule]}` : null;
}
