// 排句 (1.0.110): which other orders of the same blocks are good German too. The verb's places are fixed (second, first in
// a question, last in a side clause; participle, infinitive and prefix at the end), and so are the personal pronouns
// right behind the verb; heute / im Park / das Buch between them may change places (Ich lese heute im Park das Buch. ·
// Ich lese das Buch heute im Park.). A sentence where nobody can say for sure (nur, auch, schon … change the meaning
// with their place) is not asked at all. 1.0.115: about one accepted order in seven was no German a teacher would let
// stand (Ich möchte Pizza heute Abend essen, einen Termin beim Arzt morgen, in den Urlaub nächste Woche): time stands in
// front of places, of a new thing (eine Pizza) and of a later time; what the verb needs (auf den Bus) stays behind.

import { PREP_VERBS } from '../data/grammar/prepVerbs';
import { PERFEKT } from '../data/perfekt';
import { WORDS } from '../data/words';
import { pluralsOf } from './bothRight';
import { nounOf } from './finite';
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
    // St. Helena, Dr. Weber, am 3. Mai: a short form with its dot leans on what follows.
    const short = /^(st|dr|prof|nr|ca|\d{1,2})\.$/.test(bare) && i < words.length - 1;
    if ((!LEAN.has(bare) && !short) || person || /[,;:]$/.test(w)) {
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
  /** A preposition the verb asks for (auf den Bus warten, um Hilfe bitten). */
  comp?: boolean;
  /** The noun after sein / werden / bleiben (Das ist heute das Ziel): keeps the last place. */
  nom?: boolean;
  /** A goal of going somewhere: zum Gottesdienst in die Kirche = in die Kirche zum Gottesdienst. */
  moves?: boolean;
  /** An adjective after sein / bleiben: its preposition may stand on either side (fertig mit der Arbeit). */
  cop?: boolean;
}

const set = (s: string) => new Set(s.split(' '));
const PRON = set('ich du er sie es wir ihr man mich dich ihn uns euch mir dir ihm ihnen sich einander');
const NOM = set('ich du er wir man');
const TIME = set('heute morgen gestern vorgestern übermorgen jetzt bald endlich später früher abends morgens mittags nachts vormittags nachmittags damals neulich kürzlich derzeit momentan zurzeit sonntags montags dienstags mittwochs donnerstags freitags samstags täglich wöchentlich jährlich sofort danach zuerst vorher nachher inzwischen');
const OFTEN = set('immer oft nie niemals manchmal selten meistens meist häufig ständig jemals');
const ADV = set('hier dort draußen drinnen oben unten überall irgendwo nirgendwo unterwegs zusammen gemeinsam allein alleine leider vielleicht wahrscheinlich natürlich hoffentlich normalerweise glücklicherweise plötzlich online kostenlos bitte');
/** hier, dort against leider, vielleicht (about the whole sentence): only the first may stand behind a new thing. */
const PLACE = /^(hier|dort|draußen|drinnen|oben|unten|überall|irgendwo|nirgendwo|unterwegs|zu Hause)$/;
const ABOUT = /^(leider|vielleicht|wahrscheinlich|natürlich|hoffentlich|normalerweise|glücklicherweise|plötzlich|in der Regel|im Allgemeinen|zum Glück)$/;
const TIME_NOUN = /^(Tage?n?|Wochen?|Monate?n?|Jahre?n?|Stunden?|Minuten?|Sekunden?|Uhr|Abends?|Abende|Morgens?|Nacht|Nächten?|Mittag|Vormittag|Nachmittag|Mitternacht|Wochenendes?|Wochenenden|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Frühjahr|Sommer|Herbst|Winter|Weihnachten|Ostern|Silvester|Moment|Augenblick|Anfang|Zeit|Zukunft|Vergangenheit|Mittelalter|Jahrhunderts?|Jahrzehnten?|Mal|Male|Kindheit|Essen|Frühstück|Mittagessen|Abendessen|Schlafen|Unterricht|Pause|Krieg|Ferien|Urlaub|Feierabend|[A-ZÄÖÜ][a-zäöü]+(tag|abend|morgen|nacht|zeit))$/;
const NUM = /^(\d[\d.,:]*|ein|eine|einen|einem|einer|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[a-zäöüß]*(zehn|zig|ßig|hundert|tausend)|paar|halb|halbe|halben|anderthalb|eineinhalb|zweieinhalb)$/;
const DET = /^(d(er|ie|as|en|em|es)|(ein|kein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?|(dies|jed|jen|welch|manch|solch|all|viel|wenig|einig|mehrer|beid|ander|sämtlich|verschieden|irgendwelch|irgendein|zahlreich|bestimmt|letzt|nächst|vorig|kommend|ganz|erst|zweit|dritt)(e|en|em|er|es)|paar|bisschen|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[a-zäöüß]*(zehn|zig|ßig|hundert|tausend)|anderthalb|eineinhalb|zweieinhalb|mehr|weniger|genug|etwas|viel|wenig|lauter|allerlei|allerhand|\d[\d.,]*)$/;
const TITLE = /^(Herrn?|Frau|Doktor|Dr|Professor|Prof|Familie|König|Königin|Onkel|Tante|Präsident|Firma|Hotel|Café|Restaurant|Straße|Gleis|Seite|Zimmer|Nummer|Kapitel|Klasse|Linie|Artikel|Punkt|Platz|Bahnsteig|Bereich|Stadt|Kanton|Fach|Thema|Abteilung|Marke|Monat|Gruppe|Insel|Dorf|Provinz|Richtung|Universität|Uni|Schule|Flughafen|Bahnhof|Anfang|Mitte|Ende|Sankt|New|Sri|San|Los|Costa|Bad)$/;
const MEASURE = /^(Tasse|Tassen|Glas|Gläser|Flaschen?|Stück|Stücke|Liter|Kilo|Kilogramm|Gramm|Scheiben?|Dosen?|Packung|Packungen|Handvoll|Menge|Mengen|Teller|Haufen|Reihe|Art|Arten|Prozent|Becher|Kiste|Kisten|Löffel|Esslöffel|Teelöffel|Portion|Portionen|Meter|Kilometer|Euro|Cent|Paar|Schluck|Sack|Tüte|Korb|Eimer|Tropfen|Blatt|Dutzend|Dutzende|Hunderte|Tausende|Million|Millionen|Milliarden?|Tonnen?|Runde|Bissen|Kanne|Krug|Topf|Schüssel|Bund|Strauß|Sorte|Sorten|Spur|Hauch|Tafel|Riegel|Fass|Schachtel|Tube|Karton|Fetzen|Klumpen|Stapel|Rolle|Stange|Schale|Stückchen|Gläschen|Hälfte|Viertel|Drittel|Großteil|Häppchen|Bündel|Kugel|Kugeln)$/;
const INTENS = set('wirklich ziemlich fast völlig besonders total echt absolut ganz extrem relativ viel etwas gar überhaupt wahnsinnig unglaublich richtig halb recht beinahe kaum wie so immer noch viel furchtbar schrecklich vollkommen komplett');
/** After these the case tells place (Dat.) from goal (Akk.). */
const TWO_WAY = set('in an auf über unter vor hinter neben zwischen');
const PREPS = set('infolge angesichts mithilfe anhand mangels zugunsten hinsichtlich bezüglich anlässlich mittels entsprechend zuliebe in im ins an am ans auf aufs über unter vor hinter neben zwischen mit für ohne von vom aus bei beim nach zu zum zur seit bis um durch gegen wegen während trotz aufgrund außer statt anstatt innerhalb außerhalb dank ab laut per pro entlang gegenüber fürs ums durchs übers vors hinters unters');
const JOIN = set('und oder sowie beziehungsweise bzw');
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
  an: /^(Interesse|Bedarf|Mangel|Kritik|Erinnerung|Erinnerungen|Teilnahme|Zweifel|Arbeit|Schuld|Anteil|Brief|Fragen?|Spaß|Freude|Interessen|Beteiligung|Glaube|Rache|Verrat|Anpassung|Gedenken|Andenken)$/,
  vor: /^(Angst|Respekt|Furcht|Schutz|Flucht|Ekel|Scheu|Warnung|Vorsprung|Achtung)$/,
  für: /^(Zeit|Gründe?|Interesse|Verständnis|Dank|Gefühl|Ideen?|Beispiele?|Platz|Verantwortung|Beweise?|Vorliebe|Geld|Strafe|Belohnung|Sinn|Ersatz|Vorschläge?|Rezept|Lösung|Voraussetzung|Symbol|Anzeichen|Hinweise|Informationen|Talent|Fachmann|Experte|Expertin|Ort|Erklärung|Entschuldigung|Sorgerecht|Preis|Preise|Rechnung|Termin|Ausrede|Tipps?|Zeichen|Schwäche|Nachfolger|Kampf)$/,
  nach: /^(Suche|Frage|Sehnsucht|Verlangen|Nachfrage|Bedürfnis|Durst|Hunger|Weg|Reise|Flug|Zug|Fahrkarte|Ticket|Bus|Wunsch|Streben|Gier|Fahrt)$/,
  zu: /^(Zeit|Grund|Möglichkeit|Gelegenheit|Anlass|Anleitung|Beziehung|Beziehungen|Zugang|Weg|Verhältnis|Mut|Lust|Liebe|Beitrag|Schlüssel|Fragen?|Informationen|Gegensatz|Alternative|Vergleich|Einladung|Kontakt|Tür|Meinung|Kommentar|Aufforderung|Aufforderungen|Neigung|Erlaubnis|Fähigkeit|Bereitschaft|Zufahrt|Eintritt|Schlüssel|Nähe|Vorbereitung|Hinweise|Hilfe|Zustimmung)$/,
  mit: /^(Problem|Probleme|Erfahrung|Erfahrungen|Kontakt|Schwierigkeiten|Termin|Umgang|Gespräch|Streit|Beziehung|Geduld|Mitleid|Vertrag|Zusammenarbeit|Verbindung|Treffen|Verabredung|Vergleich|Mann|Frau|Haus|Wohnung|Zimmer|Hose|Kleid|Ärger|Interview|Kaffee|Tee|Wasser|Brot|Pizza|Suppe|Eis|Salat|Reis|Nudeln|Kuchen)$/,
  ohne: /^(Kaffee|Tee|Wasser|Brot|Pizza|Suppe|Eis|Salat|Leben|Tag|Mann|Frau|Haus|Wohnung|Zimmer|Welt|Cola|Milch)$/,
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
  // Max Weber, Rio Grande: a name of two words (no noun of the list, no weekday, nothing in front of it).
  if (cap(l) && cap(f) && words(a).length === 1 && !nounOf(l) && !nounOf(f) && !NAME.has(f) && !/^(Sie|Ihnen|Ihr)/.test(l) && !/^(Sie|Ihnen|Ihr)/.test(f) && !TIME_NOUN.test(l) && !TIME_NOUN.test(f)) return true;
  // zehn Minuten später, zwei Tage lang, kurz danach · für rechtlich fragwürdig · oben auf dem Zaun, hier im Dorf
  if (/^(später|früher|lang|zuvor|vorher|danach|darauf|alt|breit|hoch|lang|tief|weit|entfernt|schwer|groß)$/.test(f) && TIME_NOUN.test(l) || (/^(Meter|Kilometer|Zentimeter|Kilo|Euro|Grad)$/.test(l) && /^(lang|alt|breit|hoch|tief|weit|entfernt|schwer|groß|teuer|dick)$/.test(f))) return true;
  if (/^(kurz|lange|gleich|bald|direkt|mitten|schräg|dicht|nahe|knapp|rund|genau|erst|spätestens|frühestens|nah|weit|tief|hoch)$/.test(low) && (PREPS.has(f) || TIME.has(f) || DET.test(f))) return true;
  if (start === 'für' && !cap(l) && !cap(f) && (isAdj(f) || attributive(f)) && words(a).length > 1 && !PRON.has(low)) return true;
  if (/^(hier|dort|da|oben|unten|draußen|drinnen|hinten|vorne)$/.test(bare(a)) && /^(in|im|an|am|auf|bei|beim|unter|unterm|über|vor|vorm|hinter|neben|zwischen)$/.test(f)) return true;
  if (/^(gestern|heute|morgen|gleich)$/.test(low) && /^(um|gegen|vor|nach|ab|bis)$/.test(f) && TIME_NOUN.test(lastOf(b))) return true;
  if (/^(heute|morgen|gestern|vorgestern|übermorgen)$/.test(low) && /^(Früh|früh|Morgen|Vormittag|Mittag|Nachmittag|Abend|Nacht)$/.test(f)) return true;
  if (cap(l) && /^(als|wie)$/.test(f)) return true;
  if (low === 'halb' && NUM.test(f)) return true; // um halb + acht
  // den Vereinigten + Staaten, der Berliner + Unterwelt · zu drei Jahren + Haft · eine Nummer + zu groß
  if (cap(l) && cap(f) && words(a).length > 1 && ((/(en|e)$/.test(l) && !nounOf(l) && !datPlural(l) && !NAME.has(l)) || /^(Berliner|Wiener|Hamburger|Münchner|Münchener|Kölner|Frankfurter|Leipziger|Dresdner|Pariser|Londoner|Schweizer|Yorker)$/.test(l))) return true;
  if (/^Uhr$/.test(l) && /^(morgens|abends|früh|nachts|mittags|nachmittags|vormittags)$/.test(f)) return true;
  if (cap(l) && cap(f) && words(b).length === 1 && (TIME_NOUN.test(l) || /^(Punkten?|Toren?|Metern?|Grad|Prozent)$/.test(l)) && words(a).some((x) => NUM.test(x)) && !TIME_NOUN.test(f)) return true;
  if (/^(Nummer|Grad|Stück|Spur|Tick|Prozent|Stunde|Stunden|Minuten)$/.test(l) && /^(zu|mehr|weniger|größer|kleiner|länger|kürzer|später|früher|wärmer|kälter|älter|jünger)$/.test(f)) return true;
  if (/^\d+$/.test(f) && /^(Jahr|Jahre|Jahren|Kapitel|Gleis|Seite)$/.test(l)) return true; // im Jahr 1096
  if (/^(fast|beinahe|nahezu|etwa|ungefähr|rund|circa|genau|gar|ganz)$/.test(low) && (DET.test(f) || NUM.test(f))) return true;
  // in Marias + Stimme · mit all + den Ziegen · zu den besten + der Welt · so gut + gelaunt · bis spät + am Abend
  if (cap(l) && /s$/.test(l) && !nounOf(l) && cap(f) && nounOf(f)) return true;
  if (low === 'all' || (low === 'voller' && cap(f))) return true;
  if (PREPS.has(start) && words(a).length > 1 && !words(a).some(cap) && cap(f) && !PRON.has(low) && !ADV.has(low) && !TIME.has(low) && !/^(uns|euch|sich|mir|dir|einander|allem|allen|kurzem|langem|neuestem|immer|sofort|da|anderem|vornherein)$/.test(low)) return true;
  if (/st(e|en)$/.test(low) && words(a).length > 1 && /^(der|des|aller|unserer|meiner|seiner|ihrer)$/.test(f)) return true;
  if (words(a).every((x) => !cap(x)) && isAdj(low) && !PREPS.has(start) && (isAdj(f) || attributive(f) || formsOf(f).has('pp')) && !TIME.has(low) && !ADV.has(low) && !OFTEN.has(low)) return true;
  if (/^bis (spät|früh)$/.test(bare(a)) && PREPS.has(f)) return true;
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
  if (TIME.has(f) && ws.every((x) => TIME.has(x.toLowerCase()) || TIME_NOUN.test(x) || NUM.test(x) || /^(früh|um|gegen|vor|nach|ab|bis)$/i.test(x))) return 'time';
  if (/^(ein|zwei|drei|vier|fünf|sechs|zehn|einige|wenige|ein paar|kurz|\d+)\b/.test(low.join(' ')) && /^(später|früher|danach|zuvor|vorher|lang|darauf)$/.test(end)) return 'time';
  // vor allem, zum Teil, unter anderem weigh what stands behind them; in der Regel is normalerweise; am besten a superlative.
  if (/^(vor allem|unter anderem|zum teil|zum beispiel|am besten|im grunde|vor allen dingen|in erster linie)$/.test(low.join(' '))) return '?';
  if (/^(in der regel|im allgemeinen|zum glück)$/.test(low.join(' '))) return 'adv';
  if (/^(seit|vor|bis vor) (kurzem|langem|neuestem|längerem)$|^(ab sofort|von nun an|bis jetzt|bis heute|seit gestern|seit heute|ab heute|ab morgen|bis morgen)$/.test(low.join(' '))) return 'time';
  // hier auf dem Stuhl, oben im Regal
  if (/^(hier|dort|da|oben|unten|draußen|drinnen|hinten|vorne|direkt|mitten|dicht|nah|nahe|weit|tief|hoch|schräg)$/.test(f) && PREPS.has(low[1] ?? '')) return kindOf(ws.slice(1).join(' '));
  // Ich nehme dich mit nach Athen: mit belongs to the verb, all of it stands at the end.
  if (PREPS.has(f) && PREPS.has(low[1] ?? '') && !/^(bis|von|außer|seit)$/.test(f)) return 'goal';
  if (/^zu$/.test(f) && /^(Hause)$/.test(end)) return 'adv';
  if (f === 'am' && /sten$/.test(end) && !cap(end)) return '?';
  if (PREPS.has(f)) {
    // in den Urlaub, in die Pause, in die Zukunft: where to, not when (but in den Ferien, in den Tagen).
    if (/^(in|an|ins|ans)$/.test(f) && ((/^den$/.test(low[1] ?? '') && /^(Urlaub|Krieg|Unterricht|Feierabend|Frühling|Sommer|Herbst|Winter|Tag|Abend|Morgen)$/.test(end)) || (/^(die|eine)$/.test(low[1] ?? '') && cap(end)) || /^(ins|ans)$/.test(f))) return 'goal';
    // am Montag, um acht Uhr, vor zwei Jahren, im letzten Sommer
    if (TIME_NOUN.test(end) && ws.slice(1, -1).every((x) => DET.test(x.toLowerCase()) || NUM.test(x) || attributive(x)) && !/^(zu|zur|zum|für|mit|aus|von|auf|an|ans|ins|durch|gegen|über|ohne)$/.test(f)) return 'time';
    if (/^(um|gegen|ab|bis|seit)$/.test(f) && NUM.test(low[1] ?? '') && (ws.length === 2 || /^Uhr$/.test(ws[2]) || low[1] === 'halb')) return 'time';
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
  return !NUM.test(f.toLowerCase()) && !/^(etwas|jemand|jemanden|jemandem|viele?n?|vieler|einige[nr]?|mehrere[nr]?|wenige?n?|genug|genügend|verschiedene|ander(e|en|er|es)|solche?n?|so|mehr|weniger|lauter|zahlreiche|manche|allerlei|was)$/.test(f.toLowerCase());
};
const NAME = set('Tom Maria Lina Anna Lena Peter Paul Lukas Max Emma Mia Ben Jan Lisa Julia Sarah Laura Karl Hans Greta Marie Felix Leon Jonas Tim Tina Sami Deutsch Mama Papa Oma Opa');

/** The means and the company are parts of their own wherever they stand (mit dem Bus, mit Freunden). */
const RIDE = /^(Zug|Zügen|Bus|Bussen|Auto|Autos|Bahn|Straßenbahn|U-Bahn|S-Bahn|Fahrrad|Rad|Taxi|Flugzeug|Schiff|Boot|Fähre|Motorrad|Roller|Wagen|Tram|Aufzug|Lift|Handy|Computer|Laptop|Messer|Gabel|Löffel|Schere|Stift|Kugelschreiber|Hammer|Hand|Händen|Karte|Kreditkarte)$/;
const COMPANY = /^(Freund|Freunden|Freundin|Freundinnen|Familie|Eltern|Mutter|Vater|Bruder|Schwester|Geschwistern|Sohn|Tochter|Kind|Kindern|Kollegen|Kollegin|Kolleginnen|Oma|Opa|Großeltern|Mann|Frau|Partner|Partnerin|Nachbarn|Nachbarin|Chef|Chefin|Hund|Mitbewohner|Mitbewohnerin|Klasse|Team|Gästen|Leuten|mir|dir|ihm|ihr|uns|euch|ihnen|Ihnen)$/;
const withThem = (t: string) => /^mit /.test(t) && (RIDE.test(lastOf(t)) || COMPANY.test(lastOf(t)) || NAME.has(lastOf(t)));
/** What one does at a place: the place is its own part then (Ich treffe Lina im Park), not the noun's (Kennst du das Café
 *  am Bahnhof?). */
const ACTS = set('kaufen einkaufen verkaufen treffen lesen essen trinken kochen spielen lernen sehen hören suchen feiern verbringen machen singen schreiben bestellen holen besuchen vergessen abholen backen reparieren waschen putzen verlieren kennenlernen trainieren üben bezahlen frühstücken fotografieren mieten leihen ausleihen pflanzen bauen braten grillen beobachten besorgen zubereiten gießen füttern entdecken fangen sammeln trocknen lagern parken erledigen abgeben anprobieren');
const PLACE_PREP = /^(im|in (der|einem|einer|meinem|meiner|unserem|unserer|seinem|seiner|ihrem|ihrer|den) |in [A-ZÄÖÜ]|am |an der |auf (dem|der|einem|einer) |bei[m ]|vor (dem|der) |hinter (dem|der) |neben (dem|der) |unter (dem|der) |zu Hause)/;
/** b stands right behind a: is it surely a part of its own? */
function apart(a: Unit, b: Unit, verbs: string[]): boolean {
  const t = b.text[0];
  if (withThem(t) || withThem(a.text[0])) return true;
  if (a.kind === 'noun' && NAME.has(a.text[0])) return true;
  const acts = verbs.some((v) => ACTS.has(v));
  if (/^für /.test(t) && (COMPANY.test(lastOf(t)) || NAME.has(lastOf(t)) || /^(mich|dich|ihn|sie|uns|euch|Sie)$/.test(lastOf(t)))) return acts || verbs.includes('haben');
  return acts && PLACE_PREP.test(t) && !/^(in|an|auf) (den|die|das) /.test(a.text[0]);
}

/** May a block that stands before another one also stand behind it? true / false / null (nobody can say for sure). */
function mayPass(a: Unit, b: Unit, frame: boolean): boolean | null {
  const x = a.text[0], y = b.text[0];
  if (b.kind === 'pron') return a.kind === 'noun' ? !!a.subj : a.kind === 'pron' ? false : a.kind === '?' ? null : true;
  // Heute hat mich der Chef angerufen. · Heute hat der Chef mich angerufen. (not: hat ein Mann mich, kommen die Leute sich)
  if (a.kind === 'pron') return b.kind === 'noun' && !!b.subj && !!b.def && frame;
  if (b.nom) return a.kind === '?' ? null : false;
  // Das Wetter ist schön heute. · Es ist kalt hier.: said every day, though heute / hier usually comes first.
  if (b.kind === 'pred') return a.kind === '?' ? null : !frame && ((!!b.cop && takesPrep(y, x)) || /^(heute|jetzt|gestern|hier|dort|draußen|drinnen|oben|unten)$/.test(x));
  if (a.nom) return false;
  if (a.kind === 'pred' && a.cop && (b.kind === 'prep' || b.kind === 'goal') && takesPrep(x, y)) return true;
  if (a.kind === 'pred' || a.kind === '?' || b.kind === '?') return null;
  // What the verb asks for stands last: ins Kino, auf den Bus (warten), den Chef um Hilfe (bitten).
  if (b.comp) return !!a.comp;
  if (a.comp) return true;
  // Ich fahre mit dem Bus zur Arbeit. · Ich fahre zur Arbeit mit dem Bus. Only the means and the company, and no frame.
  if (b.kind === 'goal') return (a.kind === 'prep' && !frame && withThem(x)) || (a.kind === 'goal' && !!a.moves && /^(zu|zum|zur|nach|in die|in den|ins|auf die|auf den) /.test(x) && /^(zu|zum|zur|nach|in die|in den|ins|auf die|auf den) /.test(y) && /^(zum|zur|zu) /.test(/^(zum|zur|zu) /.test(x) ? x : y));
  if (a.kind === 'goal') return true;
  if (a.kind === 'noun' && b.kind === 'noun') return false;
  if (b.kind === 'none') return a.kind === 'often' ? null : (a.kind === 'prep' && !REASON.test(x) && !(PLACE_PREP.test(x) && (frame || !/^kein/.test(y)))) || (a.kind === 'adv' && !frame && PLACE.test(x));
  if (a.kind === 'none') return b.kind === 'often' ? null : b.kind !== 'noun' || !!b.def;
  if (a.kind === 'noun' && a.subj) return TOGETHER.test(y) ? false : b.kind === 'time' ? !/^(den|die|das|jede[nsr]?|zwei|drei|vier|fünf|zehn|viele|mehrere|einige|\d)/.test(y) : b.kind === 'adv' ? true : b.kind === 'often' ? false : !a.def && !/^(mit|ohne|für) /.test(y);
  if (TOGETHER.test(x) && b.subj) return false;
  if (a.kind === 'often') return b.kind === 'noun' ? !!b.def : null;
  if (b.kind === 'often') return a.kind === 'noun' || a.kind === 'prep' ? true : null;
  // Time first: before a place, a means and a new thing. Only something known may come before it (Ich habe das Buch
  // gestern gelesen.).
  if (a.kind === 'time') return (b.kind === 'noun' && !!b.def) || (b.kind === 'adv' && ABOUT.test(y));
  if (a.kind === 'adv') {
    if (b.kind === 'time') return !PLACE.test(x) && !ABOUT.test(x);
    if (b.kind === 'noun') return !!b.def || PLACE.test(x) || (!frame && x === 'bitte');
    if (b.kind === 'prep') return !ABOUT.test(x) && x !== 'bitte';
    return PLACE.test(y) ? false : null;
  }
  // wegen des Regens, ohne Grund: in front of a new thing (Sie hat ohne Grund einen Streit angefangen.).
  if (a.kind === 'prep' && REASON.test(x) && b.kind === 'noun') return !!b.def;
  return true;
}
/** Adjectives with their own preposition stand on either side of it: Sie ist mit der Arbeit fertig. · Sie ist fertig mit der
 *  Arbeit. */
const ADJ_PREP: Record<string, RegExp> = {
  mit: /\b(fertig|zufrieden|unzufrieden|glücklich|unglücklich|verheiratet|einverstanden|befreundet|verwandt|beschäftigt|vertraut|vergleichbar|identisch|verbunden|verlobt|vorsichtig|streng|bedeckt|voll|überfordert|kompatibel|sparsam|großzügig|geduldig|ehrlich|verabredet)$/,
  von: /\b(abhängig|unabhängig|begeistert|enttäuscht|überzeugt|frei|müde|weit|entfernt|beeindruckt|voll|betroffen|überrascht|genervt|umgeben|getrennt|gelangweilt|fasziniert|krank)$/,
  auf: /\b(stolz|neugierig|gespannt|böse|sauer|wütend|neidisch|eifersüchtig|angewiesen|vorbereitet|allergisch|scharf|spezialisiert|beschränkt|aufmerksam)$/,
  für: /\b(wichtig|gut|schlecht|verantwortlich|bekannt|dankbar|typisch|zuständig|geeignet|ungeeignet|gefährlich|nützlich|bereit|notwendig|nötig|schädlich|interessant|charakteristisch|ideal|entscheidend|offen|blind|berühmt|peinlich|schwierig|schwer|leicht|teuer|gesund|ungesund|zu [a-zäöüß]+)$/,
  über: /\b(froh|glücklich|traurig|erstaunt|überrascht|erfreut|verärgert|empört|enttäuscht|besorgt|verwundert|entsetzt|schockiert|informiert|wütend|erleichtert|verzweifelt)$/,
  an: /\b(interessiert|reich|arm|schuld|beteiligt|gewöhnt|erkrankt|schuldig)$/,
  zu: /\b(nett|freundlich|unfreundlich|gut|gemein|bereit|fähig|höflich|grausam|lieb|streng|ehrlich|entschlossen|parallel)$/,
  gegen: /\b(allergisch|immun|machtlos|resistent|geimpft|wirksam|empfindlich)$/,
  in: /\b(gut|schlecht|verliebt|beliebt|erfahren|geübt|bekannt)$/,
  bei: /\b(beliebt|behilflich|anwesend|bekannt|angestellt|unbeliebt)$/,
  nach: /\b(süchtig|verrückt|benannt)$/,
  um: /\b(besorgt|bemüht)$/,
  vor: /\b(sicher|starr|blass|krank)$/,
};
const takesPrep = (pred: string, prep: string) => !!ADJ_PREP[MELT[firstOf(prep)] ?? firstOf(prep)]?.test(bare(pred));
const REASON = /^(wegen|trotz|aufgrund|dank|ohne|während|nach|vor|außer|statt|anstatt|infolge|mithilfe|laut|bei|beim|durch|unter|zwischen|seit|gegen) /;
const TOGETHER = /^(gemeinsam|zusammen|allein|alleine)$/;
/** Said in this order only. */
const PAIRS = /^(Mann und Frau|Tag und Nacht|Damen und Herren|Obst und Gemüse|Ebbe und Flut|Messer und Gabel|Salz und Pfeffer|Leben und Tod|Mutter und Kind|Vater und Mutter|Haut und Haare|Schritt und Tritt|Kaffee und Kuchen|Brot und Butter|Frage und Antwort|Angebot und Nachfrage|Name und Adresse|Glück und Unglück|Feuer und Flamme|Grund und Boden|Bruder und Schwester|Ruhe und Ordnung|Theorie und Praxis|Freund und Helfer|Freunde und Helfer|Sonne und Mond|Himmel und Erde|Himmel und Hölle|Arbeit und Freizeit)$/;

function permutations<T>(xs: T[]): T[][] {
  return xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));
}

/** A word alone at the end that belongs to the verb: aus, zurück, los, weg. */
const PREFIX = /^(ab|an|auf|aus|bei|ein|mit|nach|vor|zu|um|durch|los|weg|fort|zurück|weiter|vorbei|statt|teil|fest|frei|hin|her|(her|hin|vor|r)(ab|an|auf|aus|bei|ein|durch|über|um|unter|vor|zu|weg|runter)|raus|rein|rauf|rum|runter|rüber|hoch|heim|kaputt|entlang|entgegen|bevor|dar|wieder|zusammen)$/;

const finite = (t: string) => [...formsOf(t)].some((x) => /:(pres|past|k2)$/.test(x));
const verbal = (t: string) => ['inf', 'pp', 'zu'].some((k) => formsOf(t).has(k)) || /^(worden|werden|sein|haben|zu)$/.test(t);

let byVerb: Map<string, Set<string>> | null = null;
/** The prepositions the clause's verbs bring along (warte → auf; bittet → um), from the fixed pairs of the verb table. */
function verbPreps(tokens: string[]): Set<string> {
  if (!byVerb) {
    byVerb = new Map();
    for (const r of PREP_VERBS) {
      if (!r.fixed) continue;
      const v = r.combo.replace(/^\(?sich\)? /, '').split(' ')[0].toLowerCase();
      (byVerb.get(v) ?? byVerb.set(v, new Set()).get(v)!).add(r.prep.toLowerCase());
    }
  }
  const out = new Set<string>();
  if (verbsOf(tokens).some((x) => /^(verbinden|verwechseln|mischen|vermischen|kombinieren|füllen|bedecken|versorgen|verabreden|abfinden)$/.test(x))) out.add('mit');
  for (const i of verbsOf(tokens)) for (const p of byVerb.get(i.toLowerCase()) ?? []) out.add(p);
  return out;
}

let byPp: Map<string, string[]> | null = null;
/** wartet, gewartet, warten → warten; the particle at the end counts (kaufe … ein → einkaufen). */
function verbsOf(tokens: string[]): string[] {
  if (!byPp) {
    byPp = new Map();
    for (const [inf, e] of Object.entries(PERFEKT)) byPp.set(e.pp, [...(byPp.get(e.pp) ?? []), inf]);
  }
  return tokens.flatMap((t) => [t, ...(byPp!.get(t) ?? []), ...(['ich', 'du', 'er', 'wir', 'ihr', 'sie'] as const).flatMap((p) => finOf(p, t).filter((x) => !x.particle || tokens.includes(x.particle)).map((x) => x.inf))]);
}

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
      // Das heiße Bad brachte …, Die verletzte Katze ist …: an adjective that looks like a verb, the verb comes behind the noun.
      if (v === 0 && attributive(low(0).pop()!) && cap(cs[1])) {
        const n = cs.findIndex((x, i) => i > 0 && !cap(x));
        if (n > 1 && low(n).length === 1 && finite(low(n)[0]) && !(n === cs.length - 1 && formsOf(low(n)[0]).has('pp'))) v = n;
      }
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
      // Brot und Käse, der Vater und die Mutter — not «Jagd auf Wildschweine und Rehe», not Tag und Nacht.
      const long = words(left.text[0]).length;
      const alike = left.text.length === 1 && left.kind === r.kind && cap(firstOf(left.text[0])) === cap(right) && long === words(right).length && long <= 2 && cap(lastOf(left.text[0])) === cap(lastOf(right)) && !PAIRS.test(`${lastOf(left.text[0])} und ${lastOf(right)}`);
      if (left.kind !== r.kind && !(r.kind === 'noun' && (left.kind === 'prep' || left.kind === 'goal' || left.kind === 'none'))) return null;
      left.text = alike ? [`${left.text[0]} ${ws[j]} ${right}`, `${right} ${ws[j]} ${left.text[0]}`] : [`${left.text[0]} ${ws[j]} ${right}`];
      left.def = left.def && r.def;
      continue;
    }
    units.push(mk(mid[i]));
  }
  // zu Hause bleiben, in Berlin bleiben: the place belongs to the verb.
  if (infs.some((t) => /^(bleib|blieb|geblieben)/.test(t))) for (const u of units) if ((u.kind === 'adv' && /^(zu Hause|hier|dort|draußen|drinnen|oben|unten)$/.test(u.text[0])) || (u.kind === 'prep' && /^(in|im|an|am|auf|bei|beim) /.test(u.text[0]))) u.kind = 'goal';
  // auf den Bus warten, um Hilfe bitten: the preposition the verb brings along.
  const takes = verbPreps(infs);
  if (takes.size) for (const u of units) if ((u.kind === 'prep' || u.kind === 'goal') && takes.has(MELT[firstOf(u.text[0]).toLowerCase()] ?? firstOf(u.text[0]).toLowerCase())) u.comp = true;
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
  const verbs = verbsOf(infs);
  // Das ist für uns das Ziel, Sie wird Ärztin: the noun after sein / werden / bleiben / heißen, unless it is the subject.
  if (/^(bin|bist|ist|sind|seid|war|warst|waren|wart|sei|wäre|wären|wird|wirst|werde|werden|werdet|wurde|wurden|bleibt|bleibe|bleiben|blieb|blieben|heißt|heiße|hieß|scheint)$/.test(verb) && cs.slice(stop).every((x) => /^(sein|werden|geworden|gewesen|bleiben|geblieben)$/.test(bare(x)))) {
    const nouns = units.filter((u) => u.kind === 'noun' && !u.subj);
    if (nouns.length) nouns[nouns.length - 1].nom = true;
  }
  // Er ist mit der Arbeit fertig.: only behind sein / bleiben, one adjective (not aktiv und gut in Form).
  if (/^(bin|bist|ist|sind|seid|war|warst|waren|wart|sei|wäre|wären|bleibt|bleibe|bleiben|blieb|blieben)$/.test(verb) && stop === cs.length) for (const u of units) if (u.kind === 'pred' && !words(u.text[0]).some((x) => JOIN.has(x))) u.cop = true;
  // die Jacke aus dem Auto holen, Oma vom Bahnhof abholen: where from, needed by the verb like where to.
  if (verbs.some((t) => /^(holen|abholen|nehmen|herausnehmen|herausholen|kommen|zurückkommen|steigen|aussteigen|bringen|ziehen|ausziehen|fallen|werfen|entfernen|auspacken|springen|fliehen|verschwinden|stehlen|klettern|laufen|rennen|trinken|essen|lesen|fischen|räumen|tragen|reißen|lassen)$/.test(t))) for (const u of units) if (u.kind === 'prep' && /^(aus (dem|der|den|einem|einer|meinem|meiner|deinem|deiner|seinem|seiner|ihrem|ihrer) |vom |von (der|den) )/.test(u.text[0])) u.kind = 'goal';
  if (verbs.some((t) => /^(gehen|fahren|kommen|fliegen|reisen|laufen|rennen|ziehen|mitkommen|mitfahren|mitgehen|zurückfahren|zurückkommen)$/.test(t))) for (const u of units) if (u.kind === 'goal') u.moves = true;
  // etwas bei sich haben, bei uns sein: where the verb needs it, last.
  if (verbs.some((t) => /^(haben|sein|tragen)$/.test(t))) for (const u of units) if (u.kind === 'prep' && /^bei (mir|dir|sich|ihm|ihr|uns|euch|ihnen|Ihnen)$/.test(u.text[0])) u.kind = 'goal';
  // den Schaden + am Fahrrad, eine Beratung + für Familien: a part of the noun or of the sentence? Not asked then.
  for (let i = 1; i < units.length; i++) {
    const a = units[i - 1], b = units[i];
    if (b.kind === 'prep' && !b.comp && /^(noun|prep|goal|none)$/.test(a.kind) && !a.subj && !apart(a, b, verbs)) return null;
    if (b.kind === 'prep' && !b.comp && a.subj && !a.def && !PLACE_PREP.test(b.text[0])) return null;
    // ein Buch über Spanien + im Mittelalter · keinen Grund + uns zu schämen
    if (b.kind === 'time' && /^(noun|none)$/.test(a.kind) && words(a.text[0]).some((x) => PREPS.has(x)) && PREPS.has(firstOf(b.text[0]))) return null;
    // über das Chaos + zu Hause
    if (b.kind === 'adv' && /^(prep|goal)$/.test(a.kind) && PLACE.test(b.text[0]) && cap(lastOf(a.text[0])) && !withThem(a.text[0])) return null;
    if (b.kind === 'pron' && /^(noun|none)$/.test(a.kind) && !a.subj && /^zu /.test(cs[stop] ?? '')) return null;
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
  // den Drang, laut loszulachen: what the next clause belongs to stays right in front of it.
  const carries = !frame && /[,;:]$/.test(cs[cs.length - 1]);
  for (const p of permutations(idx)) {
    let ok = !carries || p[p.length - 1] === units.length - 1;
    for (let i = 0; ok && i < p.length; i++) for (let j = i + 1; ok && j < p.length; j++) if (p[i] > p[j] && !mayPass(units[p[j]], units[p[i]], frame)) ok = false;
    // verantwortlich für die Reparaturen: nothing goes between the adjective and its preposition behind it.
    for (let i = 0; ok && i < p.length; i++) if (units[p[i]].cop) for (let j = i + 2; ok && j < p.length; j++) if (takesPrep(units[p[i]].text[0], units[p[j]].text[0])) ok = false;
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
