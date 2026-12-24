// 固定搭配总表 (1.0.114, Lucas 2026-12-24「12345全做」第 5 项): the rows of the grammar book's entry comboTable, one folded
// group per item, so the book's search finds every word in it.
//   · verbs: data/grammar/prepVerbs.ts (介词秘境), the fixed pairs up to B2 — the same rows battles ask, never copied here;
//   · adjectives, nouns, noun + verb: written by hand below.
// A = 第四格, D = 第三格, G = 第二格, N = 第一格.
import type { Item } from '../ui/rulesBoard';
import { PREP_VERBS, type PrepVerb } from './grammar/prepVerbs';

type Row = [combo: string, zh: string, ex: string];
const HEAD = ['搭配', '意思', '例句'];
const group = (head: string, rows: Row[]): Item => ({ head: `${head}（${rows.length} 个）`, fold: true, table: [HEAD, ...rows] });

/** Rated C1 in the source list, but in every B1 / B2 course book. */
const ALSO = new Set(['sorgen für + Akk.', 'sich unterscheiden von + Dat.', 'es handelt sich um + Akk.', 'beruhen auf + Dat.', 'sich ergeben aus + Dat.', 'wählen zu + Dat.']);
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const CASE_ZH: Record<string, string> = { A: '第四格', D: '第三格', G: '第二格', N: '第一格' };

const verbRow = (v: PrepVerb): Row => [
  v.combo.replace('(Buch/Film) handelt von', 'handeln von').replace(/ \+ ([ADGN])[a-z]+\.$/, ' + $1'),
  // «原因在于（es liegt an）»: the pair is in the first column already.
  v.zh.replace(/（es [^（）]*）/, '').replace('（es handelt von，书/电影内容）', '（书、电影的内容）'),
  v.ex,
];

function verbGroups(): Item[] {
  const rows = PREP_VERBS.filter((v) => v.fixed && (LEVELS.includes(v.ref) || ALSO.has(v.combo)));
  const at = (v: PrepVerb) => (LEVELS.includes(v.ref) ? LEVELS.indexOf(v.ref) : LEVELS.length);
  const groups = new Map<string, PrepVerb[]>();
  for (const v of rows) groups.set(`${v.prep} + ${CASE_ZH[v.kasus]}`, [...(groups.get(`${v.prep} + ${CASE_ZH[v.kasus]}`) ?? []), v]);
  const big = [...groups].filter(([, xs]) => xs.length > 3 || xs[0].prep === 'auf');
  const small = [...groups].filter((g) => !big.includes(g));
  const sorted = (xs: PrepVerb[]) => [...xs].sort((a, b) => at(a) - at(b) || a.order - b.order).map(verbRow);
  return [...big.map(([k, xs]) => group(`动词：${k}`, sorted(xs))), group(`动词：${small.map(([k]) => k.split(' ')[0]).join('、')}`, small.flatMap(([, xs]) => sorted(xs)))];
}

const ADJ_A: Row[] = [
  ['stolz auf + A', '为……骄傲', 'Sie ist stolz auf ihre Tochter.'],
  ['gespannt auf + A', '很想知道', 'Ich bin gespannt auf den neuen Chef.'],
  ['neugierig auf + A', '对……好奇', 'Er ist neugierig auf ihre Antwort.'],
  ['sauer auf + A', '生（某人）的气', 'Bist du sauer auf mich?'],
  ['wütend auf + A', '对……很恼火', 'Er ist wütend auf seinen Vermieter.'],
  ['neidisch auf + A', '嫉妒，眼红', 'Viele sind neidisch auf seinen Erfolg.'],
  ['eifersüchtig auf + A', '吃醋', 'Sie ist eifersüchtig auf seine Kollegin.'],
  ['angewiesen auf + A', '离不开，得靠', 'Ich bin auf das Auto angewiesen.'],
  ['vorbereitet auf + A', '为……准备好了', 'Bist du auf die Prüfung vorbereitet?'],
  ['froh über + A', '为……高兴', 'Ich bin froh über die Zusage.'],
  ['traurig über + A', '为……难过', 'Alle sind traurig über den Abschied.'],
  ['erstaunt über + A', '对……感到惊讶', 'Ich war erstaunt über den Preis.'],
  ['informiert über + A', '了解……的情况', 'Sind Sie über die neuen Regeln informiert?'],
  ['gewöhnt an + A', '习惯了', 'Ich bin an das Wetter gewöhnt.'],
  ['verliebt in + A', '爱上', 'Er ist in seine Nachbarin verliebt.'],
  ['verantwortlich für + A', '对……负责', 'Wer ist für die Planung verantwortlich?'],
  ['zuständig für + A', '主管，归……管', 'Für Visa ist ein anderes Amt zuständig.'],
  ['geeignet für + A', '适合', 'Der Film ist nicht für Kinder geeignet.'],
  ['bekannt für + A', '以……闻名', 'Die Stadt ist bekannt für ihr Bier.'],
  ['typisch für + A', '（某人、某地）典型的', 'Das ist typisch für ihn.'],
  ['wichtig für + A', '对……重要', 'Schlaf ist wichtig für die Gesundheit.'],
  ['dankbar für + A', '为……感激', 'Ich bin Ihnen dankbar für die Hilfe.'],
  ['offen für + A', '愿意接受', 'Wir sind offen für neue Ideen.'],
  ['allergisch gegen + A', '对……过敏', 'Ich bin allergisch gegen Nüsse.'],
  ['besorgt um + A', '为……担心', 'Die Eltern sind besorgt um ihr Kind.'],
];

const ADJ_D: Row[] = [
  ['zufrieden mit + D', '对……满意', 'Bist du mit deiner Wohnung zufrieden?'],
  ['einverstanden mit + D', '同意', 'Ich bin mit dem Vorschlag einverstanden.'],
  ['fertig mit + D', '做完', 'Bist du mit der Arbeit fertig?'],
  ['verheiratet mit + D', '和……结了婚', 'Sie ist mit einem Arzt verheiratet.'],
  ['befreundet mit + D', '和……是朋友', 'Ich bin mit seinem Bruder befreundet.'],
  ['verwandt mit + D', '和……是亲戚', 'Bist du mit Frau Weber verwandt?'],
  ['beschäftigt mit + D', '忙着', 'Er ist mit dem Umzug beschäftigt.'],
  ['vergleichbar mit + D', '能和……相比', 'Die Preise sind mit denen in München vergleichbar.'],
  ['abhängig von + D', '取决于，依赖', 'Der Preis ist abhängig von der Größe.'],
  ['überzeugt von + D', '深信', 'Ich bin von der Idee überzeugt.'],
  ['begeistert von + D', '非常喜欢', 'Alle waren begeistert von dem Konzert.'],
  ['enttäuscht von + D', '对……失望', 'Ich bin enttäuscht von dem Film.'],
  ['entfernt von + D', '离……（多远）', 'Das Hotel ist weit vom Zentrum entfernt.'],
  ['frei von + D', '不含', 'Der Saft ist frei von Zucker.'],
  ['interessiert an + D', '对……感兴趣', 'Sie ist an der Stelle interessiert.'],
  ['schuld an + D', '是……的错', 'Wer ist schuld an dem Unfall?'],
  ['beteiligt an + D', '参与，牵涉', 'Drei Autos waren an dem Unfall beteiligt.'],
  ['reich an + D', '富含', 'Orangen sind reich an Vitamin C.'],
  ['freundlich zu + D', '对……友好', 'Der Arzt war sehr freundlich zu mir.'],
  ['nett zu + D', '对……好', 'Sei nett zu deiner Schwester!'],
  ['bereit zu + D', '愿意', 'Wir sind zu einem Gespräch bereit.'],
  ['fähig zu + D', '做得出', 'Er ist zu allem fähig.'],
  ['beliebt bei + D', '受……欢迎', 'Der Lehrer ist bei den Schülern beliebt.'],
  ['gut in + D', '擅长', 'Ich bin nicht gut in Mathe.'],
  ['süchtig nach + D', '对……上瘾', 'Er ist süchtig nach Schokolade.'],
  ['verrückt nach + D', '对……着迷', 'Die Kinder sind verrückt nach Eis.'],
  ['sicher vor + D', '不会受到……', 'Hier sind wir sicher vor dem Sturm.'],
];

const NOUN_A: Row[] = [
  ['die Lust auf + A', '想要', 'Hast du Lust auf Pizza?'],
  ['die Antwort auf + A', '对……的回答', 'Das ist keine Antwort auf meine Frage.'],
  ['die Hoffnung auf + A', '对……的希望', 'Es gibt noch Hoffnung auf eine Lösung.'],
  ['die Reaktion auf + A', '对……的反应', 'Wie war die Reaktion auf den Vorschlag?'],
  ['der Einfluss auf + A', '对……的影响', 'Das Wetter hat Einfluss auf die Stimmung.'],
  ['die Wirkung auf + A', '对……的作用', 'Kaffee hat keine Wirkung auf mich.'],
  ['das Recht auf + A', '……的权利', 'Jeder hat ein Recht auf Bildung.'],
  ['der Anspruch auf + A', '有权得到', 'Sie haben Anspruch auf 30 Tage Urlaub.'],
  ['die Vorbereitung auf + A', '为……做的准备', 'Die Vorbereitung auf die Prüfung dauert drei Monate.'],
  ['die Erinnerung an + A', '对……的回忆', 'Ich habe schöne Erinnerungen an diese Zeit.'],
  ['der Grund für + A', '……的原因', 'Was ist der Grund für die Verspätung?'],
  ['das Beispiel für + A', '……的例子', 'Das ist ein gutes Beispiel für Teamarbeit.'],
  ['das Verständnis für + A', '对……的理解', 'Mein Chef hat Verständnis für meine Situation.'],
  ['der Ersatz für + A', '……的替代', 'Wir suchen einen Ersatz für Herrn Klein.'],
  ['die Information über + A', '关于……的信息', 'Hier finden Sie Informationen über den Kurs.'],
  ['die Beschwerde über + A', '对……的投诉', 'Es gab viele Beschwerden über den Lärm.'],
  ['die Diskussion über + A', '关于……的讨论', 'Die Diskussion über das Thema war lang.'],
  ['der Überblick über + A', '对……的整体了解', 'Ich habe keinen Überblick über die Kosten.'],
  ['die Bewerbung um + A', '应聘', 'Ihre Bewerbung um die Stelle haben wir erhalten.'],
  ['die Bitte um + A', '对……的请求', 'Auf die Bitte um Hilfe hat niemand reagiert.'],
  ['die Sorge um + A', '对……的担心', 'Die Sorge um seine Gesundheit ist groß.'],
  ['der Protest gegen + A', '对……的抗议', 'Der Protest gegen das Gesetz wächst.'],
];

const NOUN_D: Row[] = [
  ['die Angst vor + D', '怕', 'Ich habe Angst vor Hunden.'],
  ['der Respekt vor + D', '对……的尊重', 'Ich habe großen Respekt vor ihrer Arbeit.'],
  ['der Schutz vor + D', '免受……的保护', 'Die Creme bietet Schutz vor der Sonne.'],
  ['das Interesse an + D', '对……的兴趣', 'Vielen Dank für Ihr Interesse an der Stelle.'],
  ['der Spaß an + D', '在……中的乐趣', 'Sie hat Spaß an ihrer Arbeit.'],
  ['der Mangel an + D', '缺乏', 'In der Stadt herrscht ein Mangel an Wohnungen.'],
  ['die Kritik an + D', '对……的批评', 'Die Kritik an dem Plan war hart.'],
  ['der Zweifel an + D', '对……的怀疑', 'Ich habe Zweifel an seiner Geschichte.'],
  ['die Teilnahme an + D', '参加', 'Die Teilnahme an dem Kurs ist kostenlos.'],
  ['der Bedarf an + D', '对……的需要', 'Der Bedarf an Pflegekräften steigt.'],
  ['die Frage nach + D', '关于……的提问', 'Die Frage nach dem Preis kam sofort.'],
  ['die Suche nach + D', '寻找', 'Die Suche nach einer Wohnung dauert lange.'],
  ['die Nachfrage nach + D', '（市场上）对……的需求', 'Die Nachfrage nach Fahrrädern ist groß.'],
  ['die Sehnsucht nach + D', '思念，渴望', 'Er hat Sehnsucht nach seiner Familie.'],
  ['die Erfahrung mit + D', '……的经验', 'Haben Sie Erfahrung mit Kindern?'],
  ['das Problem mit + D', '……上的问题', 'Ich habe ein Problem mit dem Internet.'],
  ['die Schwierigkeiten mit + D', '……上的困难', 'Viele haben Schwierigkeiten mit der Grammatik.'],
  ['der Streit mit + D', '和……的争吵', 'Er hat Streit mit seinem Nachbarn.'],
  ['das Gespräch mit + D', '和……的谈话', 'Das Gespräch mit der Ärztin war gut.'],
  ['die Einladung zu + D', '……的邀请', 'Danke für die Einladung zur Hochzeit!'],
  ['die Beziehung zu + D', '和……的关系', 'Sie hat eine gute Beziehung zu ihren Eltern.'],
  ['der Zugang zu + D', '能用上、能进入', 'Nicht alle haben Zugang zum Internet.'],
  ['der Beitrag zu + D', '对……的贡献', 'Das ist ein Beitrag zum Umweltschutz.'],
  ['die Gelegenheit zu + D', '……的机会', 'Es gab keine Gelegenheit zu einem Gespräch.'],
  ['die Hilfe bei + D', '在……上的帮助', 'Ich brauche Hilfe bei der Steuererklärung.'],
];

const NOUN_VERB_DAILY: Row[] = [
  ['Bescheid sagen', '说一声', 'Sag mir bitte Bescheid, wenn du da bist.'],
  ['Bescheid wissen', '知道情况', 'Weißt du schon Bescheid?'],
  ['einen Termin vereinbaren', '约时间', 'Ich möchte einen Termin vereinbaren.'],
  ['einen Termin absagen', '取消预约', 'Ich muss den Termin leider absagen.'],
  ['eine Frage stellen', '提问', 'Darf ich Ihnen eine Frage stellen?'],
  ['eine Entscheidung treffen', '做决定', 'Wir müssen heute eine Entscheidung treffen.'],
  ['einen Antrag stellen', '提交申请', 'Den Antrag können Sie online stellen.'],
  ['einen Vertrag abschließen', '签合同', 'Er hat einen neuen Vertrag abgeschlossen.'],
  ['einen Vertrag kündigen', '解约', 'Ich möchte meinen Vertrag kündigen.'],
  ['ein Konto eröffnen', '开账户', 'Ich möchte ein Konto eröffnen.'],
  ['Geld abheben', '取钱', 'Wo kann ich hier Geld abheben?'],
  ['Geld überweisen', '转账', 'Ich überweise dir das Geld morgen.'],
  ['eine Pause machen', '休息一下', 'Wir machen jetzt eine Pause.'],
  ['einen Fehler machen', '犯错', 'Jeder macht mal einen Fehler.'],
  ['eine Prüfung bestehen', '通过考试', 'Sie hat die Prüfung bestanden.'],
  ['Sport treiben', '做运动', 'Wie oft treibst du Sport?'],
  ['Platz nehmen', '坐下（客气）', 'Bitte nehmen Sie Platz.'],
  ['den Tisch decken', '摆餐具', 'Kannst du bitte den Tisch decken?'],
  ['den Müll rausbringen', '倒垃圾', 'Wer bringt heute den Müll raus?'],
  ['eine Rolle spielen', '起作用', 'Das spielt keine Rolle.'],
  ['sich Mühe geben', '下功夫', 'Er gibt sich wirklich Mühe.'],
  ['in Ordnung bringen', '弄好', 'Ich bringe das wieder in Ordnung.'],
  ['eine Lösung finden', '找到办法', 'Wir finden bestimmt eine Lösung.'],
  ['Rücksicht nehmen auf + A', '顾及', 'Nehmen Sie bitte Rücksicht auf die Nachbarn.'],
];

const NOUN_VERB_FORMAL: Row[] = [
  ['zur Verfügung stellen', '提供', 'Die Firma stellt uns Laptops zur Verfügung.'],
  ['zur Verfügung stehen', '可以使用，随时能找', 'Für Fragen stehe ich gern zur Verfügung.'],
  ['in Frage kommen', '可以考虑', 'Das kommt nicht in Frage.'],
  ['in Frage stellen', '质疑', 'Niemand stellt das in Frage.'],
  ['Maßnahmen ergreifen', '采取措施', 'Die Stadt muss Maßnahmen ergreifen.'],
  ['Verantwortung übernehmen', '承担责任', 'Er übernimmt die Verantwortung für den Fehler.'],
  ['Kritik üben an + D', '批评', 'Viele üben Kritik an dem Projekt.'],
  ['einen Beitrag leisten zu + D', '为……出力', 'Jeder kann einen Beitrag zum Umweltschutz leisten.'],
  ['Stellung nehmen zu + D', '表态', 'Die Firma will zu den Vorwürfen Stellung nehmen.'],
  ['Kontakt aufnehmen mit + D', '联系', 'Bitte nehmen Sie mit uns Kontakt auf.'],
  ['Einfluss haben auf + A', '影响', 'Das hat keinen Einfluss auf den Preis.'],
  ['Bezug nehmen auf + A', '参照（写信用）', 'Ich nehme Bezug auf Ihr Schreiben vom 3. Mai.'],
  ['in Anspruch nehmen', '使用（服务、权利）', 'Nur wenige nehmen das Angebot in Anspruch.'],
  ['zum Ausdruck bringen', '表达', 'Sie bringt ihre Sorgen zum Ausdruck.'],
  ['zur Sprache bringen', '提出来谈', 'Ich werde das Thema morgen zur Sprache bringen.'],
  ['in Kraft treten', '生效', 'Das Gesetz tritt im Januar in Kraft.'],
  ['zu Ende gehen', '结束', 'Der Urlaub geht leider zu Ende.'],
  ['ums Leben kommen', '丧生', 'Bei dem Unfall kam niemand ums Leben.'],
  ['im Stich lassen', '丢下不管', 'Du kannst mich jetzt nicht im Stich lassen!'],
  ['auf dem Laufenden halten', '随时告知进展', 'Bitte halten Sie mich auf dem Laufenden.'],
  ['unter Druck stehen', '有压力', 'Das ganze Team steht unter Druck.'],
  ['den Überblick verlieren', '理不清头绪', 'Bei so vielen Regeln verliert man den Überblick.'],
];

/** The folded groups of the entry, in reading order. */
export const COMBO_ITEMS: Item[] = [
  ...verbGroups(),
  group('形容词 + 介词：第四格', ADJ_A),
  group('形容词 + 介词：第三格', ADJ_D),
  group('名词 + 介词：第四格', NOUN_A),
  group('名词 + 介词：第三格', NOUN_D),
  group('名词 + 动词：平时办事', NOUN_VERB_DAILY),
  group('名词 + 动词：写作和正式场合', NOUN_VERB_FORMAL),
];

/** The hand-written sentences, for the proofreading script (scripts/proof/extract.ts). */
export const COMBO_HAND_ROWS: Row[] = [...ADJ_A, ...ADJ_D, ...NOUN_A, ...NOUN_D, ...NOUN_VERB_DAILY, ...NOUN_VERB_FORMAL];
