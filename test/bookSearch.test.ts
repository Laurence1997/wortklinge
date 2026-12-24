import { describe, expect, it } from 'vitest';
import { BOOK_INDEX } from '../src/data/rulesBookIndex';
import { bookNames, foldDe, formNote, isAbout, searchAll, searchBook, searchEntries, soundHits } from '../src/ui/bookSearch';
import { allEntries, boardsOf, entryById } from '../src/ui/rulesBook';
import { SOUND_PAGES, cellGerman } from '../src/ui/rulesBoard';
// Queries written down the way they come to mind, before looking at the results («als和wenn的区别», «去德国», «Verneinung»).
import typed from './fixtures/book-queries.txt?raw';

// 语法书补全和搜索 (1.0.114). What people type = the entries, one of which must be among the first three: the names in Chinese
// and German course books, the small words everybody looks up, and queries typed carelessly.
const FIND = `
双宾语 = c4 caseSense
静三动四 = p3
双格介词 = p3
支配第三格的介词 = p1
支配第四格的介词 = p2
框型结构 = klammer
框架结构 = klammer
正语序 = v2 sentMap
反语序 = v2 sentMap
状语 = mittelfeld parts
定语从句 = relative
时间状语从句 = tempClause alsWenn
原因从句 = conj subClause
因果 = conj connAdv
条件从句 = k2 condV1 alsWenn
条件句 = k2 condV1
让步从句 = concess
目的从句 = zuInf
结果从句 = sodass
推测 = modalSubj
主观情态动词 = modalSubj
否定词 = nicht kein
变格 = c0 c1
动词变位 = present
变位 = present
不规则动词 = ablaut
状态被动 = passive
被动语态 = passive
Wechselpräpositionen = p3
Präposition = p1 p2 p3
Präpositionen mit Dativ = p1
Modalpartikel = particles
Modalpartikeln = particles
Adverb = adverbs
Adverbien = adverbs
Konnektoren = conj connAdv
Konjunktion = conj
Subjunktion = subConj subClause
Nebensatz = subClause
Hauptsatz = v2 sentMap
Relativsatz = relative
Temporalsatz = tempClause
Kausalsatz = conj
Konzessivsatz = concess
Finalsatz = zuInf
Konsekutivsatz = sodass
Konditionalsatz = k2 condV1
Indirekte Rede = k1
indirekte Frage = indirect
Konjunktiv = k2
Konjunktiv II = k2
Konjunktiv I = k1
Passiv = passive
Zustandspassiv = passive
Vorgangspassiv = passive
Passiversatz = passAlt
Partizip I = partAdj
Partizip II = perfekt
Partizip = perfekt partAdj
Partizipialattribut = longAttr
Nominalisierung = nominal
Nomen-Verb-Verbindungen = fvg
Funktionsverbgefüge = fvg
n-Deklination = nDecl
Deklination = c0 c1 signal
Adjektivdeklination = adj
Konjugation = present
Komparativ = compare
Superlativ = compare
Pronominaladverb = daWo
Indefinitpronomen = man irgend
Reflexivpronomen = mirror
reflexive Verben = mirror
trennbare Verben = sep
untrennbar = sep g8
Verben mit Präpositionen = p5
Verben mit Dativ = c3
Satzklammer = klammer
Mittelfeld = mittelfeld
tekamolo = mittelfeld
Satzbau = sentMap v2
Wortstellung = v2 sentMap
Negation = nicht kein
Komposita = g6
Wortbildung = suffix wordfam
Präfix = g8
Suffix = suffix
Kasus = c0
Dativ = c0 c3 p1
Genitiv = genitive
Nominativ = c0 c1
Akkusativ = c0 p2
Perfekt = perfekt
Präteritum = praet praetSein
Plusquamperfekt = plq
Futur = future
Futur II = futur2
Imperativ = imp
Infinitiv = zuInf
Artikel = articleUse c1
Plural = plural
Genus = g0
Uhrzeit = numbers
Ordinalzahlen = ordinal
Doppelkonnektoren = dblConj
zweiteilige Konnektoren = dblConj
als = alsWenn compare
wenn = alsWenn
ob = indirect
dass = subClause conj
weil = conj subClause
denn = conj particles
da = subConj daWo
doch = doch particles
mal = particles
ja = doch particles
sehr = degree
viel = degree quantAdj
zu viel = degree
genug = degree
schon = negAdv
erst = negAdv
noch = negAdv
nur = negAdv
auch = degree
sogar = degree
außerdem = connAdv
nämlich = connAdv
daher = connAdv
dagegen = contrast
stattdessen = contrast
dennoch = concess
inzwischen = timeAdv
um zu = zuInf
um … zu = zuInf
ohne zu = ohneZu
damit = zuInf
trotz = p6
trotzdem = connAdv
obwohl = conj subClause concess
während = tempClause p6
bevor = nachdem
seit = tempClause p1
seitdem = tempClause
bis = tempClause timePrep
je desto = dblConj
je … desto = dblConj
weder noch = dblConj
sowohl als auch = dblConj
nicht nur sondern auch = dblConj
entweder oder = dblConj
zwar aber = concess
sondern = conj
lassen = lassen
brauchen = brauchenZu
möchten = modal
mögen = modal
gern = compare adverbs
lieber = compare
am liebsten = compare
sich = mirror
mir mich = c2 mirror
mir oder mich = c2 mirror
einander = einander
hin her = hinHer
raus = hinHer
rein = hinHer
morgens = timeAdv
heute Abend = timeAdv
jeden Tag = timeAdv
letzte Woche = timeAdv
vor einem Jahr = timePrep
in einer Woche = timePrep
am Montag = p4 timePrep
um 8 Uhr = p4 numbers
nach Hause = p4
zu Hause = p4
in der Schule = p3 p4
auf dem Markt = p4
warten auf = p5
denken an = p5
Interesse an = adjPrep
stolz auf = adjPrep
helfen = c3
gefallen = c3
geben = c4
kennen = wissen
wissen = wissen
stehen stellen = p3
liegen legen = p3
hätte = k2
wäre = k2
würde = k2
könnte = k2
hätte sollen = modalPerf
als ob = alsOb
worden = passive
geworden = werdenAll perfekt
wird gemacht = passive
man = man
jemand = man
etwas = nomAdj man
nichts = negWord
alles = relWas
beide = quantAdj
derselbe = dieser
solche = articleUse
so ein = articleUse
Prozent = measure
Komma = subClause
Viertel vor = numbers
halb acht = numbers
Datum = ordinal
Geburtstag = ordinal
ung = g1
chen = g3
bar = suffix passAlt
ver = g8
an = p3
auf = p3 p5
für = p2
mit = p1
bei = p1
时间副词 = timeAdv
频率副词 = timeAdv
程度副词 = degree
对比 = contrast
条件 = condAlt
连接词总表 = connTable
篇章衔接 = textLink
固定搭配 = comboTable
Temporaladverbien = timeAdv
Gradpartikeln = degree
Adversativsatz = contrast
zum ersten Mal = timeAdv
zweimal = timeAdv
gar nicht = negWord
niemand = negWord man
je nachdem = condAlt
ansonsten = condAlt
vorausgesetzt = condAlt
im Gegensatz zu = contrast
dadurch = textLink daWo
als hätte = alsOb
zu Ende gehen = comboTable
innerhalb von = p6
meinetwegen = p6
Hälfte = measure
逗号 = subClause
aus Angst = p1
dahin = hinHer
selbst wenn = concess
folglich = sodass
fur = p2
fuer = p2
praeteritum = praet praetSein
WEIL = conj subClause
„weil“ = conj subClause
der, die, das = g0 c1 demPron
动词第三格 = c3
被动过去式 = passive
Konjunktiv 2 Vergangenheit = k2Past modalPerf
helfen dativ = c3
Ich warte auf dich = p5
-ung = g1
ver- = g8
`;
const rowsOf = (text: string) =>
  text
    .trim()
    .split('\n')
    .map((l) => l.split(' = '))
    .map(([q, ids]) => ({ q, ids: ids.split(' ') }));
const ROWS = rowsOf(FIND);
/** The queries whose entries are not among the first three. */
function missed(rows: typeof ROWS): string[] {
  const bad: string[] = [];
  for (const { q, ids } of rows) {
    for (const id of ids) expect(entryById(id), `${q} → ${id}`).toBeTruthy();
    const top = searchEntries(q).slice(0, 3).map((e) => e.id);
    if (!ids.some((id) => top.includes(id))) bad.push(`${q}: ${top.join(', ')} (want ${ids.join(' / ')})`);
  }
  return bad;
}

describe('语法书搜索', () => {
  it('every name and word finds its entry among the first three', () => {
    expect(ROWS.length).toBeGreaterThan(250);
    expect(missed(ROWS)).toEqual([]);
  });

  it('so do the queries people type without knowing the name', () => {
    const rows = rowsOf(typed);
    expect(rows.length).toBeGreaterThan(700);
    expect(missed(rows)).toEqual([]);
  });

  it('every entry is found by its title, its tab and each of its course-book names', () => {
    for (const id of Object.keys(BOOK_INDEX)) expect(entryById(id), id).toBeTruthy();
    for (const e of allEntries()) {
      const { de = [], zh = [] } = BOOK_INDEX[e.id] ?? {};
      for (const q of [e.title, e.tab]) expect(searchEntries(q)[0]?.id, q).toBe(e.id);
      for (const q of [...de, ...zh]) expect(searchEntries(q).slice(0, 5).map((x) => x.id), `${e.id}: ${q}`).toContain(e.id);
    }
  });

  it('the German words the index lists for an entry are in its text', () => {
    // Not the names of the thing (Kompositum, trennbar), «mir oder mich» and patterns (wird gemacht).
    const TERMS = new Set(['reflexiv', 'konjugieren', 'trennbar', 'untrennbar', 'oder', 'und', 'gemacht', 'machen']);
    const missing: string[] = [];
    for (const e of allEntries()) {
      const text = foldDe(JSON.stringify([e, boardsOf(e)]));
      for (const w of BOOK_INDEX[e.id]?.w ?? [])
        if (/^[a-zäöüß ]+$/.test(w)) for (const x of w.split(' ')) if (!TERMS.has(x) && !text.includes(foldDe(x))) missing.push(`${e.id}: ${w}`);
    }
    expect(missing).toEqual([]);
  });

  it('a German word does not match in the middle of another one; the pages that teach it come before those that use it', () => {
    const gen = searchBook('Genitiv').map((x) => x.e.id);
    expect(gen[0]).toBe('genitive');
    expect(gen).not.toContain('irgend');
    expect(gen).not.toContain('degree');
    for (const q of ['Genitiv', 'schon', 'weil', '虚拟', 'zu']) {
      const t = searchBook(q).map((x) => x.teaches);
      expect(t.lastIndexOf(true), q).toBeLessThan(t.includes(false) ? t.indexOf(false) : Infinity);
    }
  });

  it('case, umlauts, quotes and 「…」 make no difference; several words may stand in any order', () => {
    const ids = (q: string) => searchEntries(q).map((e) => e.id);
    expect(ids('PRÄTERITUM')).toEqual(ids('praeteritum'));
    expect(ids('weder … noch')).toEqual(ids('weder noch'));
    expect(ids('Konjunktiv II')).toEqual(ids('Konjunktiv 2'));
    expect(new Set(ids('Dativ helfen'))).toEqual(new Set(ids('helfen Dativ')));
    expect(ids('')).toEqual([]);
    expect(ids('Waschmaschinenfilter')).toEqual([]);
  });

  it('leaves out the words around the question, cuts long words and puts typing mistakes right', () => {
    const first = (q: string) => searchEntries(q)[0]?.id;
    for (const q of ['als和wenn的区别', '什么时候用als还是wenn', 'als oder wenn', 'Unterschied zwischen als und wenn']) expect(first(q), q).toBe('alsWenn');
    expect(first('lassen怎么用')).toBe('lassen');
    expect(first('Reflexivverben')).toBe('mirror');
    expect(first('Konjuktiv')).toBe('k2');
    expect(first('trenbare Verben')).toBe('sep');
    // Part of a longer query is a phrase the book has as a name.
    expect(first('um zu lernen')).toBe('zuInf');
    expect(first('in oder nach Deutschland')).toBe('p4');
    // A word cut out of a longer one is not what was asked for.
    expect(first('名词性物主代词')).toBe('einer');
  });

  it('a verb form leads to the page that explains it, and says which verb it is', () => {
    const top = (q: string) => searchBook(q).slice(0, 1).map((x) => [x.e.id, x.where])[0];
    expect(top('trank')).toEqual(['praet', 'trank：trinken 的过去式（trinken · trank · getrunken）']);
    expect(top('aßen')).toEqual(['praet', 'aßen：essen 的过去式（essen · aß · gegessen）']);
    expect(top('gekommen')?.[0]).toBe('perfekt');
    expect(top('hilft')?.[0]).toBe('ablaut');
    expect(top('rufe an')).toEqual(['sep', 'rufe an：可分动词 anrufen（anrufen · rief an · angerufen）']);
    expect(top('hat getrunken')).toEqual(['perfekt', 'hat getrunken：trinken 的完成时']);
    expect(top('wurde operiert')?.[0]).toBe('passive');
    expect(top('ist geschlossen')).toEqual(['passive', 'ist geschlossen：schließen 的状态被动']);
    // The entry opened from it says it again on top; other entries and other words say nothing.
    expect(formNote('trank', 'praet')).toBe(top('trank')?.[1]);
    expect(formNote('trank', 'perfekt')).toBe('');
    expect(formNote('Dativ', 'c3')).toBe('');
    // A word the book teaches under that very name stays first.
    expect(top('gefallen')?.[0]).toBe('c3');
    expect(top('wäre')?.[0]).toBe('k2');
  });

  it('finds the pronunciation pages, too', () => {
    const ids = (q: string) => soundHits(q, SOUND_PAGES).map((p) => p.id);
    expect(ids('重音')).toEqual(['s9']);
    expect(ids('ch怎么读')).toEqual(['s4']);
    expect(ids('Aussprache')).toEqual(['s1']);
    expect(ids('Umlaut')).toEqual(['s2']);
    expect(ids('Dativ')).toEqual([]);
    expect(ids('')).toEqual([]);
    for (const p of SOUND_PAGES) expect(p.names?.length, p.id).toBeGreaterThan(0);
    // Before the entries that only mention it, after an entry that has it in its name.
    expect(searchAll('重音', SOUND_PAGES).soundFirst).toBe(true);
    expect(searchAll('词尾', SOUND_PAGES)).toMatchObject({ soundFirst: false, sounds: [{ id: 's8' }] });
    expect(searchAll('Dativ', SOUND_PAGES).soundFirst).toBe(false);
  });

  it('a row of the long table counts only with every word in it', () => {
    const combo = (q: string) => searchBook(q).find((x) => x.e.id === 'comboTable');
    expect(combo('warten auf')?.teaches).toBe(true);
    expect(combo('wegen dem Wetter')).toBeUndefined();
  });

  it('says where the word was found, and the names a course book uses', () => {
    const p6 = searchBook('innerhalb').find((x) => x.e.id === 'p6')!;
    expect(p6.where).toContain('innerhalb');
    const combo = searchBook('verheiratet').find((x) => x.e.id === 'comboTable')!;
    expect(combo.where).toContain('verheiratet mit');
    expect(bookNames(entryById('p3')!)).toContain('Wechselpräpositionen');
    // The whole page is about it: it opens at the top. Otherwise it opens at the line.
    expect(isAbout(entryById('p3')!, 'Wechselpräpositionen')).toBe(true);
    expect(isAbout(entryById('comboTable')!, 'warten auf')).toBe(false);
  });

  it('a table cell is read aloud without the signs around it', () => {
    expect(cellGerman('denken an + A')).toBe('denken an');
    expect(cellGerman('jdn./etw. bitten um + A')).toBe('jemanden oder etwas bitten um');
    expect(cellGerman('jdm. helfen bei + D')).toBe('jemandem helfen bei');
    expect(cellGerman('auf + 四格（对人）')).toBe('auf');
    expect(cellGerman('在……期间')).toBe('');
    for (const it of entryById('comboTable')!.items) for (const [c] of it.table?.slice(1) ?? []) if (it.fold) expect(cellGerman(c), c).toMatch(/^[A-Za-zÄÖÜäöüß() ]+$/);
  });
});
