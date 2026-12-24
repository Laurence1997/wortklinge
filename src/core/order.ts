// 排句 (1.0.110): which other orders of the same blocks are good German too. The verb's places are fixed (second, first in
// a question, last in a side clause; participle, infinitive and prefix at the end), and so are the personal pronouns
// right behind the verb; heute / im Park / das Buch between them may change places (Ich lese heute im Park das Buch. ·
// Ich lese das Buch heute im Park.). A sentence where nobody can say for sure (nur, auch, schon … change the meaning
// with their place) is not asked at all.

import { WORDS } from '../data/words';
import { pluralsOf } from './bothRight';
import { finOf, formsOf } from './gram/weil';

// Words that lean on the next word: kept in one chunk with it (am Abend, einen Tee, mit Butter, sehr kalt).
const LEAN = new Set(
  'der die das den dem des ein eine einen einem einer eines kein keine keinen keinem mein meine meinen meinem dein deine deinen sein seine seinen ihr ihre ihren unser unsere zum zur am im ins vom beim in an auf mit für zu von bei nach aus um über unter vor hinter neben zwischen sehr so zu noch nicht gern ganz zwei drei vier fünf'.split(' '),
);

/** Cut a sentence into 3–6 chunks: each chunk ends on a word that doesn't lean on the next. */
export function chunks(sentence: string): string[] {
  const words = sentence.replace(/\s+/g, ' ').trim().replace(/[.!?]$/, '').split(' ');
  const out: string[] = [];
  let cur: string[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const bare = w.toLowerCase().replace(/[,;:]/g, '');
    // Könnt ihr den Tisch …: «ihr» the person stands alone, ihr Buch / ihr neues Buch doesn't.
    const person = bare === 'ihr' && /^(d(er|ie|as|en|em)|(ein|kein|mein|dein|sein|unser|euer|eur)(e|en|em|er)?|mich|mir|uns|euch|ihn|ihm|sie|es|in|an|auf|mit|zu|nach|heute|morgen|jetzt|nicht|auch|schon|bitte)$/.test(words[i + 1] ?? '');
    if (!LEAN.has(bare) || person || /[,;:]$/.test(w)) {
      out.push(cur.join(' '));
      cur = [];
    }
  });
  if (cur.length) out.push(cur.join(' '));
  return out;
}

type Kind =
  | 'fix' //  keeps its place (the verb, what stands before it, the end of the frame)
  | 'pron' // ich, dir, sich
  | 'time' // heute, am Montag, um acht Uhr
  | 'often' // immer, oft
  | 'adv' //  hier, leider, zusammen
  | 'noun' // das Buch, Tom, etwas
  | 'none' // nichts, kein Geld
  | 'prep' // mit dem Zug, im Park, für dich
  | 'goal' // ins Kino, nach Berlin, auf den Bus (belongs to the verb, stands at the end)
  | 'pred' // müde, sehr schön
  | '?'; //   can't be told

interface Unit {
  /** The same words in every order that is right inside the unit (Brot und Käse / Käse und Brot). */
  text: string[];
  kind: Kind;
  /** Nouns: der / mein / a name (true), ein / Brot (false). */
  def?: boolean;
  /** The noun that is the subject behind the verb (Heute kommt Tom). */
  subj?: boolean;
}

const set = (s: string) => new Set(s.split(' '));
const PRON = set('ich du er sie es wir ihr man mich dich ihn uns euch mir dir ihm ihnen sich einander');
const NOM = set('ich du er wir man');
const TIME = set('heute morgen gestern vorgestern übermorgen jetzt bald später früher abends morgens mittags nachts vormittags nachmittags damals neulich kürzlich derzeit momentan zurzeit sonntags montags dienstags mittwochs donnerstags freitags samstags täglich wöchentlich jährlich sofort danach zuerst vorher nachher inzwischen');
const OFTEN = set('immer oft nie niemals manchmal selten meistens meist häufig ständig jemals');
const ADV = set('hier dort draußen drinnen oben unten überall irgendwo nirgendwo unterwegs zusammen gemeinsam allein alleine leider vielleicht wahrscheinlich natürlich hoffentlich normalerweise glücklicherweise plötzlich online kostenlos bitte');
const TIME_NOUN = /^(Tage?n?|Wochen?|Monate?n?|Jahre?n?|Stunden?|Minuten?|Sekunden?|Uhr|Abends?|Abende|Morgens?|Nacht|Nächten?|Mittag|Vormittag|Nachmittag|Mitternacht|Wochenendes?|Wochenenden|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Frühjahr|Sommer|Herbst|Winter|Weihnachten|Ostern|Silvester|Moment|Augenblick|Anfang|Zeit|Zukunft|Vergangenheit|Mittelalter|Jahrhunderts?|Jahrzehnten?|Mal|Male|Kindheit|Essen|Frühstück|Mittagessen|Abendessen|Schlafen|Unterricht|Pause|Krieg|Ferien|Urlaub|Feierabend|[A-ZÄÖÜ][a-zäöü]+(tag|abend|morgen|nacht|zeit))$/;
const NUM = /^(\d[\d.,:]*|ein|eine|einen|einem|einer|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[a-zäöüß]*(zehn|zig|ßig|hundert|tausend)|paar|halb|halbe|halben)$/;
const DET = /^(d(er|ie|as|en|em|es)|(ein|kein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?|(dies|jed|jen|welch|manch|solch|all|viel|wenig|einig|mehrer|beid|ander|sämtlich|verschieden|irgendwelch|irgendein|zahlreich|bestimmt|letzt|nächst|vorig|kommend|ganz|erst|zweit|dritt)(e|en|em|er|es)|paar|bisschen|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[a-zäöüß]*(zehn|zig|ßig|hundert|tausend)|mehr|weniger|genug|etwas|viel|wenig|lauter|allerlei|allerhand|\d[\d.,]*)$/;
const TITLE = /^(Herrn?|Frau|Doktor|Dr|Professor|Prof|Familie|König|Königin|Onkel|Tante|Präsident|Firma|Hotel|Café|Restaurant|Straße|Gleis|Seite|Zimmer|Nummer|Kapitel|Klasse|Linie|Artikel|Punkt|Platz|Bahnsteig|Bereich|Stadt|Kanton|Fach|Thema|Abteilung|Marke|Monat|Gruppe|Insel|Dorf|Provinz)$/;
const MEASURE = /^(Tasse|Tassen|Glas|Gläser|Flaschen?|Stück|Stücke|Liter|Kilo|Kilogramm|Gramm|Scheiben?|Dosen?|Packung|Packungen|Handvoll|Menge|Mengen|Teller|Haufen|Reihe|Art|Arten|Prozent|Becher|Kiste|Kisten|Löffel|Esslöffel|Teelöffel|Portion|Portionen|Meter|Kilometer|Euro|Cent|Paar|Schluck|Sack|Tüte|Korb|Eimer|Tropfen|Blatt|Dutzend|Dutzende|Hunderte|Tausende|Million|Millionen|Milliarden?|Tonnen?|Runde|Bissen|Kanne|Krug|Topf|Schüssel|Bund|Strauß|Sorte|Sorten|Spur|Hauch|Tafel|Riegel|Fass|Schachtel|Tube|Karton)$/;
const INTENS = set('wirklich ziemlich fast völlig besonders total echt absolut ganz extrem relativ viel etwas gar überhaupt wahnsinnig unglaublich richtig halb recht beinahe kaum wie so immer noch viel furchtbar schrecklich vollkommen komplett');
/** After these the case tells place (Dat.) from goal (Akk.). */
const TWO_WAY = set('in an auf über unter vor hinter neben zwischen');
const PREPS = set('infolge angesichts mithilfe anhand mangels zugunsten hinsichtlich bezüglich anlässlich mittels entsprechend zuliebe in im ins an am ans auf aufs über unter vor hinter neben zwischen mit für ohne von vom aus bei beim nach zu zum zur seit bis um durch gegen wegen während trotz aufgrund außer statt anstatt innerhalb außerhalb dank ab laut per pro entlang gegenüber fürs ums durchs übers vors hinters unters');
const JOIN = set('und oder sowie');
const SUB = set('dass weil wenn ob obwohl damit bevor nachdem sodass falls sobald solange seitdem indem als bis während wo wer was wie warum wann wohin woher wen wem wessen wozu womit worüber worauf woran wovon welche welcher welches welchen welchem ehe da obgleich sofern nachdem weshalb wieso');

let bases: Set<string> | null = null;
const isAdj = (t: string): boolean => {
  if (!bases) bases = new Set(WORDS.filter((w) => w.pos === 'adj').map((w) => w.de.toLowerCase()));
  return bases.has(t);
};
/** neuen, wichtige, dunkle, größeren, geplante, kommenden: an adjective in front of its noun. */
function attributive(t: string): boolean {
  if (TIME.has(t) || OFTEN.has(t) || ADV.has(t) || PRON.has(t) || /^(lieber|weiter|eher|über|unter|aber|oder|außer|immer|leider|wieder|gerne|heute|bitte|danke|alleine|etwa|sogar|hinter|sondern|weder|entweder|später|früher|unser|euer|einander|selber|voller|gestern|morgen|neben|zwischen|gegen|wegen|oben|unten|hinten|draußen|drinnen|zusammen|eben|daneben|dagegen|deswegen|meistens|wenigstens)$/.test(t)) return false;
  const m = /^(.{2,}?)(e|en|em|er|es)$/.exec(t);
  if (!m) return false;
  const s = m[1];
  if (isAdj(s) || isAdj(s.replace(/([lr])$/, 'e$1')) || isAdj(s.replace(/h$/, 'ch'))) return true;
  if (/(er|st)$/.test(s) && [s.replace(/(er|e?st)$/, ''), s.replace(/(er|e?st)$/, '').replace(/ä/, 'a').replace(/ö/, 'o').replace(/ü/, 'u')].some(isAdj)) return true;
  if (formsOf(s).has('pp') || (/end$/.test(s) && formsOf(s.slice(0, -1)).has('inf'))) return true;
  return /(lich|isch|ig|bar|sam|haft|los|voll|iv|ell|al|ant|ent|när)$/.test(s) && s.length > 4;
}

const bare = (x: string) => x.replace(/[.,;:!?…]/g, '');
const words = (x: string) => bare(x).split(' ').filter(Boolean);
const cap = (x: string) => /^[A-ZÄÖÜ0-9]/.test(x);
const lastOf = (x: string) => words(x).pop() ?? '';
const firstOf = (x: string) => words(x)[0] ?? '';

/** Nouns that bring their own preposition along: Lust auf, Angst vor, Interesse an. */
const OWN_PREP: Record<string, RegExp> = {
  auf: /^(Lust|Antwort|Hoffnung|Recht|Einfluss|Blick|Appetit|Aussicht|Hinweis|Anspruch|Vorfreude|Reaktion|Hunger|Durst|Antrag|Rücksicht|Wert|Angriff|Verzicht|Druck|Zugriff|Zugang|Sieg|Jagd|Bezug|Rabatt|Eifersucht|Wut|Auswirkungen?|Stolz|Chancen?|Neid)$/,
  an: /^(Interesse|Bedarf|Mangel|Kritik|Erinnerung|Erinnerungen|Teilnahme|Zweifel|Arbeit|Schuld|Anteil|Brief|Fragen?|Spaß|Freude|Interessen|Beteiligung|Glaube|Rache|Verrat|Anpassung)$/,
  vor: /^(Angst|Respekt|Furcht|Schutz|Flucht|Ekel|Scheu|Warnung|Vorsprung|Achtung)$/,
  für: /^(Zeit|Gründe?|Interesse|Verständnis|Dank|Gefühl|Ideen?|Beispiele?|Platz|Verantwortung|Beweise?|Vorliebe|Geld|Strafe|Belohnung|Sinn|Ersatz|Vorschläge?|Rezept|Lösung|Voraussetzung|Symbol|Anzeichen|Hinweise|Informationen|Talent|Fachmann|Experte|Expertin|Ort|Erklärung|Entschuldigung)$/,
  nach: /^(Suche|Frage|Sehnsucht|Verlangen|Nachfrage|Bedürfnis|Durst|Hunger|Weg|Reise|Flug|Zug|Fahrkarte|Ticket|Bus|Wunsch|Streben|Gier|Fahrt)$/,
  zu: /^(Zeit|Grund|Möglichkeit|Gelegenheit|Anlass|Anleitung|Beziehung|Beziehungen|Zugang|Weg|Verhältnis|Mut|Lust|Liebe|Beitrag|Schlüssel|Fragen?|Informationen|Gegensatz|Alternative|Vergleich|Einladung|Kontakt|Tür|Meinung|Kommentar)$/,
  mit: /^(Problem|Probleme|Erfahrung|Erfahrungen|Kontakt|Schwierigkeiten|Termin|Umgang|Gespräch|Streit|Beziehung|Geduld|Mitleid|Vertrag|Zusammenarbeit|Verbindung|Treffen|Verabredung|Vergleich|Mann|Frau|Haus|Wohnung|Zimmer|Hose|Kleid|Ärger|Interview)$/,
  über: /^(Bücher|Buch|Film|Informationen|Artikel|Bericht|Berichte|Kontrolle|Überblick|Witze?|Gespräch|Diskussion|Vortrag|Nachricht|Geschichten?|Lied|Freude|Klage|Beschwerde|Meinung|Gerüchte|Streit|Vorurteile|Wissen)$/,
  bei: /^(Termin|Hilfe|Probleme|Praktikum|Erfolg)$/,
  um: /^(Kampf|Streit|Sorgen?|Bitte|Rennen|Bewerbung)$/,
  zwischen: /^(Unterschiede?|Beziehung|Beziehungen|Grenze|Abstand|Streit|Konflikt|Vergleich|Verbindung|Spiel|Wahl)$/,
  gegen: /^(Mittel|Kampf|Medikament|Protest|Krieg|Allergie|Argumente?|Impfung|Widerstand|Spiel|Maßnahmen|Verstoß|Beweise)$/,
};
const MELT: Record<string, string> = { am: 'an', ans: 'an', im: 'in', ins: 'in', zum: 'zu', zur: 'zu', vom: 'von', beim: 'bei', aufs: 'auf', fürs: 'für', übers: 'über', ums: 'um' };
/** Verbs that take «from somebody» as a part of their own (von meiner Oma einen Brief bekommen). */
const FROM = set('bekommen kriegen erhalten hören kaufen leihen ausleihen lernen wissen nehmen borgen erwarten verlangen haben fordern stehlen klauen empfangen kennen');

/** Blocks that only make sense together: mit meiner + Familie, eine Tasse + Kaffee, das Ende + der Straße, Frau + Weber. */
function sticks(a: string, b: string): boolean {
  const l = lastOf(a), f = firstOf(b);
  const low = l.toLowerCase();
  const start = firstOf(a).toLowerCase();
  // von einer besseren + Welt, am fünften + Oktober: the group has begun and its noun is still missing.
  if ((PREPS.has(start) || DET.test(start)) && !words(a).some(cap) && cap(f) && /(e|en|em|er|es)$/.test(low) && !PRON.has(low) && !/^(alles|dieses|jeder|jedes|beides|allen|unten|oben|hinten|vorne|später|früher)$/.test(low)) return true;
  if (/^(nichts|etwas|viel|wenig|alles|allerlei)$/.test(low) && /^[A-ZÄÖÜ][a-zäöüß]+es$/.test(f)) return true;
  if (low === 'und' || low === 'oder' || low === 'als' || low === 'wie' || low === 'bis' || low === 'pro' || low === 'per' || PREPS.has(low)) return true;
  if ((DET.test(low) || attributive(low)) && !PRON.has(f) && (cap(f) || attributive(f) || isAdj(f) || DET.test(f)) && !(PRON.has(low) && !DET.test(low))) return true;
  if (INTENS.has(low) && (isAdj(f) || attributive(f) || TIME.has(f) || ADV.has(f) || OFTEN.has(f) || /^(viel|viele|mehr|weniger|nichts|kein|keine|keinen)$/.test(f))) return true;

  if (cap(l) && cap(f) && (TITLE.test(l) || MEASURE.test(l))) return true;
  if (/^(heute|morgen|gestern|vorgestern|übermorgen)$/.test(low) && /^(Früh|früh|Morgen|Vormittag|Mittag|Nachmittag|Abend|Nacht)$/.test(f)) return true;
  if (cap(l) && /^(als|wie)$/.test(f)) return true;
  return false;
}

/** What belongs to the noun in front of it: das Ende + der Straße, der Geruch + von Kaffee, Hemden + aus Leinen, Lust + auf
 *  ein Eis, ein Krug + Saft. `from`: the verb takes the von-part itself (von meiner Oma einen Brief bekommen); `share`: the
 *  mit-part (die Wohnung mit Freunden teilen). */
function belongs(a: string, b: string, from: boolean, share: boolean): boolean {
  const l = lastOf(a), f = firstOf(b), n = words(b).length;
  // fünf Tage + die Woche, zweimal + am Tag
  if ((/^(Tage|Stunden|Minuten|Mal|Male|Euro|Kilometer|Wochen)$/.test(l) || /mal$/.test(l)) && /^(die Woche|den Tag|am Tag|pro [A-Z][a-zä]+|in der (Woche|Stunde|Minute)|im (Monat|Jahr)|täglich)$/.test(bare(b))) return true;
  if (!cap(l)) return false;
  if (/^(des|eines|meines|deines|seines|unseres|eures)$/.test(f) && n > 1) return true;
  if (/^(ihres|dieses|jedes|jenes|welches)$/.test(f) && n > 1 && /s$/.test(lastOf(b))) return true;
  if (/^(der|einer|meiner|deiner|seiner|ihrer|unserer|eurer|dieser|aller|beider|deren|dessen)$/.test(f) && n > 1) return true;
  // von hier, von dort aus: where from, not whose
  if (/^(von|vom)$/.test(f)) return !from && !/^von (hier|dort|da|oben|unten|außen|innen)\b/.test(bare(b));
  if (f === 'aus' && n === 2) return true;
  if (cap(f) && n === 1 && /^(ein|eine|einen|einem|einer|zwei|drei|vier|fünf|sechs|zehn|\d.*)$/.test(firstOf(a)) && !NAME.has(l)) return true;
  if (f === 'nach' && firstOf(a) === 'mit') return false; // mit dem Zug + nach München
  if (f === 'mit' && share) return false;
  return !!OWN_PREP[MELT[f] ?? f]?.test(l);
}

/** in den Bergen (place, plural Dat.) against in den Park (goal). */
let datPl: Set<string> | null = null;
function datPlural(noun: string): boolean {
  if (!datPl) datPl = new Set(WORDS.filter((w) => w.pos === 'n').flatMap(pluralsOf).map((pl) => (/[ns]$/.test(pl) ? pl : `${pl}n`)));
  return datPl.has(noun);
}

function kindOf(text: string): Kind {
  const ws = words(text);
  const low = ws.map((x) => x.toLowerCase());
  const f = low[0];
  const end = ws[ws.length - 1];
  if (ws.length === 1) {
    if (PRON.has(f) && !cap(ws[0])) return 'pron';
    if (/^(Sie|Ihnen)$/.test(ws[0])) return 'pron';
    if (TIME.has(f)) return 'time';
    if (OFTEN.has(f)) return 'often';
    if (ADV.has(f)) return 'adv';
  }
  if (/^(nichts|niemand|niemanden|niemandem)$/.test(f) || /^kein(e|en|em|er|es)?$/.test(f)) return 'none';
  if (low.includes('nicht') || low.includes('nur') || low.includes('auch') || low.includes('als') || low.includes('wie')) return '?';
  if (TIME.has(f) && ws.every((x) => TIME.has(x.toLowerCase()) || TIME_NOUN.test(x) || /^früh$/i.test(x))) return 'time';
  if (/^zu$/.test(f) && /^(Hause)$/.test(end)) return 'adv';
  if (f === 'am' && /sten$/.test(end) && !cap(end)) return '?';
  if (PREPS.has(f)) {
    // am Montag, um acht Uhr, vor zwei Jahren, im letzten Sommer
    if (TIME_NOUN.test(end) && ws.slice(1, -1).every((x) => DET.test(x.toLowerCase()) || NUM.test(x) || attributive(x)) && !/^(zu|zur|zum|für|mit|aus|von|auf|an|ans|ins|durch|gegen|über|ohne)$/.test(f)) return 'time';
    if (/^(um|gegen|ab|bis|seit)$/.test(f) && NUM.test(low[1] ?? '') && (ws.length === 2 || /^Uhr$/.test(ws[2]))) return 'time';
    if (/^zum$/.test(f) && /^(Frühstück|Mittagessen|Abendessen|Geburtstag|Glück|Beispiel|Nachtisch|Schluss|ersten|letzten)$/.test(ws[1])) return 'prep';
    if (f === 'zu' && ws.length > 1 && (isAdj(low[1]) || attributive(low[1]) || /^(viel|viele|wenig|wenige|oft|sehr)$/.test(low[1]))) return cap(end) ? 'noun' : 'pred';
    if (/^zu (fuß|zweit|dritt|viert)$/.test(low.join(' '))) return 'prep';
    if (/^(zu|zum|zur|ins|ans|aufs|bis|um|ums|gegen|übers|unters|hinters|vors)$/.test(f)) return 'goal';
    if (f === 'nach') return /^(d(em|er|en)|ein(em|er)|mein(em|er))$/.test(low[1] ?? '') ? 'prep' : 'goal';
    if (TWO_WAY.has(f)) {
      const d = low[1] ?? '';
      if (/^(dem|der|einem|einer|(m|d|s)?einem|(m|d|s)?einer|ihrem|ihrer|unserem|unserer|eurem|eurer|diesem|dieser|jedem|jeder|welchem|welcher|keinem|keiner)$/.test(d)) return 'prep';
      if (d === 'den' || /en$/.test(d) || NUM.test(d)) return datPlural(end) ? 'prep' : 'goal';
      if (cap(ws[1] ?? '')) return f === 'in' && ws.length === 2 ? 'prep' : 'goal';
      return 'goal';
    }
    return 'prep';
  }
  if (DET.test(f) || cap(ws[0]) || /^(etwas|alles|jemand|jemanden|jemandem|das|dies|was)$/.test(f)) {
    if (TIME_NOUN.test(end) && /^(jede[nsm]?|diese[nrsm]?|nächste[nsr]?|letzte[nsr]?|vorige[nsr]?|kommende[nsr]?|den|die|das|ein|eine|einen|zwei|drei|vier|fünf|sechs|zehn|viele|mehrere|einige)$/.test(f) && ws.length <= 3 && !/^(Essen|Frühstück|Mittagessen|Abendessen|Schlafen|Unterricht|Urlaub|Ferien|Krieg|Weihnachten)$/.test(end) && (/^(jede|diese|nächste|letzte|vorige|kommende)/.test(f) || /^(ganze|zwei|drei|vier|fünf|sechs|zehn|viele|mehrere|einige)/.test(low[1] ?? f))) return 'time';
    if (!cap(end) && !/^(etwas|alles|jemand|jemanden|jemandem|das|dies)$/.test(end.toLowerCase())) return '?';
    return 'noun';
  }
  if (ws.every((x, i) => isAdj(x) || formsOf(x).has('pp') || (i < ws.length - 1 && (INTENS.has(x) || /^(sehr|so|zu|noch|nicht|ganz)$/.test(x))))) return 'pred';
  return '?';
}

const definite = (text: string) => {
  const f = firstOf(text);
  if (cap(f)) return NAME.has(lastOf(text)) || /^(Herrn?|Frau|Ihr|Ihre|Ihren|Ihrem|Ihrer)$/.test(f);
  return !/^(ein|eine|einen|einem|einer|etwas|jemand|jemanden|viel|viele|zwei|drei|vier|fünf|einige|mehrere|wenig|\d)/.test(f.toLowerCase());
};
const NAME = set('Tom Maria Lina Anna Lena Peter Paul Lukas Max Emma Mia Ben Jan Lisa Julia Sarah Laura Karl Hans Greta Marie Felix Leon Jonas Tim Tina Sami Deutsch Mama Papa Oma Opa');

/** May a block that stands before another one also stand behind it? true / false / null (nobody can say for sure). */
function mayPass(a: Unit, b: Unit, frame: boolean): boolean | null {
  if (b.kind === 'pron') return a.kind === 'noun' ? !!a.subj : a.kind === 'pron' ? false : a.kind === '?' ? null : true;
  if (a.kind === 'pron') return b.kind === 'noun' && !!b.subj;
  // Das Wetter ist schön heute. · Es ist kalt hier.: said every day, though heute / hier usually comes first.
  if (b.kind === 'pred') return a.kind === '?' ? null : !frame && (a.kind === 'time' || (a.kind === 'adv' && /^(hier|dort|draußen|drinnen|oben|unten)$/.test(a.text[0])));
  if (a.kind === 'pred' || a.kind === '?' || b.kind === '?') return null;
  if (b.kind === 'goal') return a.kind === 'prep' || (a.kind === 'goal' && /^(zu|zum|zur|nach) /.test(a.text[0]) && /^(zu|zum|zur|nach) /.test(b.text[0]));
  if (a.kind === 'goal') return true;
  if (a.kind === 'noun' && b.kind === 'noun') return false;
  if (b.kind === 'none') return a.kind === 'often' ? null : a.kind === 'prep' ? true : a.kind === 'time' || a.kind === 'adv' ? !frame : false;
  if (a.kind === 'none') return b.kind === 'often' ? null : true;
  if (a.kind === 'noun' && a.subj) return b.kind === 'time' || b.kind === 'adv' ? true : b.kind === 'often' ? false : !a.def;
  if (a.kind === 'often') return b.kind === 'noun' ? !!b.def : null;
  if (b.kind === 'often') return a.kind === 'noun' || a.kind === 'prep' ? true : null;
  return true;
}

function permutations<T>(xs: T[]): T[][] {
  return xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
}

/** A word alone at the end that belongs to the verb: aus, zurück, los, weg. */
const PREFIX = /^(ab|an|auf|aus|bei|ein|mit|nach|vor|zu|um|durch|los|weg|fort|zurück|weiter|vorbei|statt|teil|fest|frei|hin|her|(her|hin|vor|r)(ab|an|auf|aus|bei|ein|durch|über|um|unter|vor|zu|weg|runter)|raus|rein|rauf|rum|runter|rüber|hoch|heim|kaputt|entlang|entgegen|bevor|dar|wieder|zusammen)$/;

const finite = (t: string) => [...formsOf(t)].some((x) => /:(pres|past|k2)$/.test(x));
const verbal = (t: string) => ['inf', 'pp', 'zu'].some((k) => formsOf(t).has(k)) || /^(worden|werden|sein|haben|zu)$/.test(t);

interface Clause {
  /** Blocks before the middle: the first part and the verb. */
  head: string[];
  units: Unit[];
  tail: string[];
}

/** One clause (no comma inside) read as first part + verb, movable blocks, end of the frame; null = can't be read. */
export function readClause(cs: string[], first = true, asks = false): Clause | null {
  if (cs.length <= 2) return { head: cs, units: [], tail: [] };
  // Blocks → units. The first constituent and the verb are found on the blocks themselves.
  const low = (i: number) => words(cs[i]).map((x) => x.toLowerCase());
  const f0 = low(0)[0];
  let v = -1; // the block with the finite verb; -1 = at the end (side clause, zu + infinitive)
  const isSub = SUB.has(f0) && (!first || /^(dass|weil|wenn|ob|obwohl|damit|bevor|nachdem|falls|sobald|solange|seitdem|indem|als|während|bis|da)$/.test(f0)) && finite(lastOf(cs[cs.length - 1]).toLowerCase());
  const relative = !first && /^(der|die|das|den|dem|deren|dessen|denen)$/.test(low(0).find((x) => !PREPS.has(x)) ?? '') && finite(lastOf(cs[cs.length - 1]).toLowerCase()) && !(low(1).length === 1 && finite(low(1)[0]) && cs.length > 2);
  const zu = !first && (/^(um|ohne|anstatt|statt)$/.test(f0) || / zu [a-zäöüß]+n[.!?]?$/.test(` ${cs.join(' ')}`) || formsOf(lastOf(cs[cs.length - 1]).toLowerCase()).has('zu'));
  if (!isSub && !relative && !zu) {
    if (low(0).length === 1 && (finite(f0) || formsOf(f0).has('imp')) && (cs.length > 1 && !(low(1).length === 1 && finite(low(1)[0]) && !PRON.has(low(1)[0])))) v = 0;
    else {
      // Das ist …, Ihr müsst …: the verb stands in the first block already.
      if (low(0).length > 1 && !cap(words(cs[0]).pop()!) && finite(low(0).pop()!) && /^(das|dies|ihr|die|der|den)$/.test(f0)) v = 0;
      for (let i = 1; v < 0 && i < cs.length; i++)
        if (low(i).length === 1 && !cap(words(cs[i])[0]) && finite(low(i)[0]) && !(DET.test(low(i)[0]) || PREPS.has(low(i)[0]))) {
          v = i;
          break;
        }
      if (v < 0) return null;
    }
  }
  const verb = v >= 0 ? low(v)[low(v).length - 1] : '';
  const imperative = v === 0 && low(0).length === 1 && !asks;
  const start = v >= 0 ? v + 1 : 1;
  // The end of the frame: participle, infinitive, prefix, or the verb of a side clause.
  let stop = cs.length;
  const particle = (t: string) => PREFIX.test(t) || (['ich', 'du', 'er', 'wir', 'ihr', 'sie'] as const).some((p) => finOf(p, verb).some((x) => x.particle.split(' ').pop() === t));
  if (v < 0) stop--;
  else {
    const t = lastOf(cs[stop - 1]).toLowerCase();
    const aux = /^(hab|hat|ist|sind|bin|bist|seid|war|wurd|wird|werd|word)/.test(verb);
    const modal = /^(kann|könn|muss|müss|soll|will|woll|darf|dürf|möcht|würd|werd|wird)/.test(verb);
    const looks = (aux && /^[a-zäöüß]*(ge|be|er|ver|zer|ent|miss)[a-zäöüß]{2,}(t|en)$/.test(t) && !isAdj(t)) || (modal && /[a-zäöüß]{3,}n$/.test(t) && !isAdj(t) && !TIME.has(t));
    if (stop - 1 >= start && !cap(lastOf(cs[stop - 1])) && ((verbal(t) && !isAdj(t)) || looks || particle(t) || (verbal(t) && /^(hab|hat|ist|sind|bin|bist|seid|war|wurd|wird|werd|kann|könn|muss|müss|soll|will|woll|darf|dürf|möcht|würd)/.test(verb)))) stop--;
  }
  while (stop - 1 >= start && !cap(lastOf(cs[stop - 1])) && stop < cs.length && words(cs[stop - 1]).every((x) => verbal(x.toLowerCase()) && !isAdj(x))) stop--;
  // Glue what belongs together.
  const infs = [verb, ...cs.slice(stop).flatMap((x) => words(x).map((t) => t.toLowerCase()))];
  const from = infs.some((t) => FROM.has(t) || (['ich', 'du', 'er', 'wir', 'ihr', 'sie'] as const).some((p) => finOf(p, t).some((x) => FROM.has(x.inf) && x.inf !== 'haben'))) || infs.some((t) => /^(bekommen|gehört|gelernt|erhalten|gekauft|gekriegt|geliehen|ausgeliehen|gestohlen|genommen|geklaut|erwartet|verlangt)$/.test(t));
  const glue = (xs: string[], fits: (a: string, b: string) => boolean): string[] => {
    const out: string[] = [];
    for (const x of xs) {
      const prev = out[out.length - 1];
      if (prev !== undefined && fits(prev, x)) out[out.length - 1] = `${prev} ${x}`;
      else out.push(x);
    }
    return out;
  };
  const share = infs.some((t) => /^(ge)?teil(e|st|t|en|te|ten)?$/.test(t));
  const mid = glue(glue(cs.slice(start, stop), sticks), (a, b) => belongs(a, b, from, share));
  // mir gegenüber: the preposition stands behind its word
  if (mid.some((x) => words(x).some((t) => /^(aber|sondern|denn|weder|entweder|sowohl|desto|umso|je|wiederum)$/.test(t.toLowerCase())) || bare(x) === 'gegenüber')) return null;
  // Brot und Käse = Käse und Brot, when both sides are built alike.
  const units: Unit[] = [];
  const mk = (t: string): Unit => {
    const kind = kindOf(t);
    return { text: [t], kind, def: kind === 'noun' ? definite(t) : undefined };
  };
  for (let i = 0; i < mid.length; i++) {
    const ws = words(mid[i]);
    if (ws.some((x) => JOIN.has(x))) {
      const j = ws.findIndex((x) => JOIN.has(x));
      const left = units[units.length - 1];
      const right = ws.slice(j + 1).join(' ');
      if (j !== 0 || !left || !right || ws.slice(j + 1).some((x) => JOIN.has(x))) return null;
      const r = mk(right);
      const alike = left.text.length === 1 && left.kind === r.kind && cap(firstOf(left.text[0])) === cap(right) && (cap(right) || words(left.text[0]).length === words(right).length);
      if (left.kind !== r.kind && !(r.kind === 'noun' && (left.kind === 'prep' || left.kind === 'goal' || left.kind === 'none'))) return null;
      left.text = alike ? [`${left.text[0]} ${ws[j]} ${right}`, `${right} ${ws[j]} ${left.text[0]}`] : [`${left.text[0]} ${ws[j]} ${right}`];
      left.def = left.def && r.def;
      continue;
    }
    units.push(mk(mid[i]));
  }
  // zu Hause bleiben, in Berlin bleiben: the place belongs to the verb.
  if (infs.some((t) => /^(bleib|blieb|geblieben)/.test(t))) for (const u of units) if ((u.kind === 'adv' && /^(zu Hause|hier|dort|draußen|drinnen|oben|unten)$/.test(u.text[0])) || (u.kind === 'prep' && /^(in|im|an|am|auf|bei|beim) /.test(u.text[0]))) u.kind = 'goal';
  // The subject behind the verb: the first noun block, unless the subject is a pronoun there or stands before the verb.
  const early = v > 0 ? cs.slice(0, v).join(' ') : '';
  const nomPron = imperative || units.some((u) => u.kind === 'pron' && NOM.has(u.text[0].toLowerCase()));
  const question = v === 0 || v < 0 || /^(wann|wo|wie|warum|wohin|woher|wieso|weshalb|womit|worüber|worauf|wozu)\b/i.test(early);
  const inverted = v > 0 && (question || /^(prep|time|adv|goal|often|\?)$/.test(kindOf(early)));
  if (!nomPron && !(v === 0 && low(0).length > 1) && (inverted || v === 0 || (v < 0 && !relative && !zu))) {
    const s = units.find((u) => u.kind === 'noun');
    const sie = units.find((u) => u.kind === 'pron' && /^(sie|es|ihr)$/i.test(u.text[0]));
    if (s && !(sie && units.indexOf(sie) < units.indexOf(s))) s.subj = true;
  }
  return { head: cs.slice(0, start), units, tail: cs.slice(stop) };
}

/** Every order of a clause's blocks that is right; null = can't be told. */
function clauseOrders(cs: string[], first: boolean, asks: boolean): string[][] | null {
  const c = readClause(cs, first, asks);
  if (!c) return null;
  const { head, units, tail } = c;
  const frame = tail.length > 0;
  for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) if (mayPass(units[i], units[j], frame) === null) return null;
  const out: string[][] = [];
  const idx = units.map((_, i) => i);
  for (const p of permutations(idx)) {
    let ok = true;
    for (let i = 0; ok && i < p.length; i++) for (let j = i + 1; ok && j < p.length; j++) if (p[i] > p[j] && !mayPass(units[p[j]], units[p[i]], frame)) ok = false;
    if (!ok) continue;
    let rows: string[][] = [[]];
    for (const k of p) rows = rows.flatMap((r) => units[k].text.map((t) => [...r, t]));
    for (const r of rows) out.push([...head, ...r, ...tail]);
  }
  return out;
}

const MANY = 48;
const cache = new Map<string, string[] | null>();
/** Every right order of a sentence's blocks, its own first; null when it can't be told for sure (then it isn't asked).
 *  The first block keeps its place: the question says which one it is. */
export function goodOrders(sentence: string): string[] | null {
  const had = cache.get(sentence);
  if (had !== undefined) return had;
  if (/[.!?…–] /.test(sentence.replace(/\b(z\. ?B|Dr|Nr|St|ca|bzw|\d+)\. /g, '$1 '))) return null; // two sentences in one
  const cs = chunks(sentence);
  const parts: string[][] = [[]];
  for (const c of cs) {
    parts[parts.length - 1].push(c);
    if (/[,;:]$/.test(c)) parts.push([]);
  }
  let rows: string[][] | null = [[]];
  for (const [i, p] of parts.filter((x) => x.length).entries()) {
    const o = clauseOrders(p, i === 0, /\?\s*$/.test(sentence));
    if (!o || rows.length * o.length > MANY) {
      rows = null;
      break;
    }
    rows = rows.flatMap((r) => o.map((x) => [...r, ...x]));
  }
  const own = cs.join(' ');
  const out = rows ? [own, ...new Set(rows.map((r) => r.join(' ')).filter((x) => x !== own))] : null;
  if (cache.size > 4000) cache.clear();
  cache.set(sentence, out);
  return out;
}
