// 告示牌「德语小规律」 (Lucas 2026-11-28): der/die/das rules and pronunciation rules, page by page. Opened from the
// board at 余烬营地 (the spawn camp) and from the 「规律」 tab of the menu, any time. Every German example can be
// clicked to hear it (browser TTS, like the monsters' lines). The gender pages show, for the rules the game can
// check, how many nouns of the game's own word list follow them (src/core/genderRules.ts).
import { h, umlautButtons } from './dom';
import { pxIcon } from './pixelIcons';
import { speak } from '../game/audio';
import { ruleById, ruleStats } from '../core/genderRules';
import { CHAPTERS, allEntries, boardsOf, entryById, lvLabel, type Entry } from './rulesBook';
import { TEACH_MAX, bookNames, formNote, isAbout, markHits, searchAll, type BookHit } from './bookSearch';
import type { GameState } from '../core/state';
import { BOOK_CFG, STATE_ZH, bookCounts, bookState, homeGroups, markRead, unreadLit } from '../core/gram/bookStat';
import { PRACTICE_N, canPractice, notePractice, practiceTasks } from '../core/gram/bookPractice';
import { gradeGram, wordDiffNote, type GramTask } from '../core/gram/task';
import { trialFixRows } from '../core/gram/trialReport';
import { BAND_COLOR_ZH, BAND_ORDER, BAND_TITLE, bandProgress } from '../core/gram/bands';

/** 'book' = the grammar book; 'gender' and 'grammar' are old names for it (old callers, saved links). */
export type RulesKind = 'book' | 'gender' | 'sound' | 'grammar';

export interface Item {
  head: string;
  body?: string;
  /** German examples; each one is a play button. "der Tag" or "Tag|天" (with Chinese). */
  ex?: string[];
  /** Common exceptions, said plainly. */
  exc?: string;
  /** A rule of src/core/genderRules.ts: its word-list count is shown. */
  rule?: string;
  /** What the suffix or prefix means / where it comes from (告示牌 2026-12-03). */
  mean?: string;
  /** A small table (first row is the header); cells are plain text. */
  table?: string[][];
  /** 以后再看 (规律书 1.0.47): rarer or harder, folded under the items a beginner needs first. */
  later?: boolean;
  /** 语法补全 9 (时态总览): an entry id per table body row; the row's first cell jumps there. */
  go?: string[];
  /** 固定搭配总表 (1.0.114): one group of a long list; closed until it is opened (or the search finds something in it). */
  fold?: boolean;
}

export interface Page {
  id: string;
  tab: string;
  title: string;
  intro?: string;
  /** Pronunciation pages: what finds them in the search (soundHits). */
  names?: string[];
  items: Item[];
}

export const GENDER_PAGES: Page[] = [
  {
    id: 'g0',
    tab: '先读这页',
    title: '词性：怎么用这几页',
    intro: 'der、die、das 大部分得跟着词一起记，但有不少规律能帮你猜，而且越到后面越准：B1、B2 的长词多半带后缀，或者是复合词，看词尾就能定。下面每条都标了「都是」还是「多半是」，后面的数字是这个游戏词表里实际数出来的。',
    items: [
      { head: '记名词永远连冠词一起记', body: '背 der Tisch，不背 Tisch。打字题也要带冠词。', ex: ['der Tisch|桌子', 'die Lampe|灯', 'das Buch|书'] },
      { head: '先看词尾，再看是不是复合词，最后看意思', body: '① 词尾最稳：-ung 一定是 die，-chen 一定是 das。② 复合词跟最后一个词：die Tür + der Schlüssel = der Türschlüssel。③ 有些词按意思就能猜：星期、月份、季节、方向、天气多是 der（der Montag、der Mai、der Sommer、der Norden、der Regen）；酒多是 der（der Wein，例外 das Bier）；金属多是 das（das Gold）；动词原形当名词一律 das（das Essen）。三样都对不上的，就是要硬记的那一批。', ex: ['die Zeitung|报纸', 'das Mädchen|女孩', 'der Türschlüssel|门钥匙', 'der Montag|星期一', 'der Wein|葡萄酒', 'das Bier|啤酒', 'das Gold|金', 'das Essen|饭'] },
      { head: '复数一律 die', body: '不管单数是什么，复数的定冠词都是 die（第三格 den）。', ex: ['der Tisch → die Tische', 'das Kind → die Kinder', 'die Frau → die Frauen'] },
      { head: '战斗里会提醒你', body: '冠词选错、写错，或者第一次见到一个新名词时，如果这个词归哪条规律，反馈里会顺带写出来；是例外也会告诉你。不归任何规律的词不显示。' },
    ],
  },
  {
    id: 'g1',
    tab: '一定是 die',
    title: '这些词尾一定是 die（阴性）',
    intro: '这一页最值得先记，几乎没有例外，而且这些词尾到了 B1、B2 越来越多。',
    items: [
      { head: '-ung', mean: '动词变名词，表示这个动作或它的结果，像中文的「…的行为 / …的结果」。wohnen 住 → Wohnung，meinen 认为 → Meinung，erfahren 经历 → Erfahrung。', rule: 'ung', ex: ['die Wohnung|住房', 'die Zeitung|报纸', 'die Meinung|看法', 'die Erfahrung|经验'], exc: 'der Sprung、der Schwung 这种单音节词的 -ung 不是后缀（来自 springen、schwingen），所以是 der。' },
      { head: '-heit、-keit', mean: '形容词变抽象名词，相当于「…性、…度」。frei → Freiheit，gesund → Gesundheit；-keit 多接在 -ig、-lich、-bar、-sam 后面：möglich → Möglichkeit，schwierig → Schwierigkeit。', rule: 'heit', ex: ['die Freiheit|自由', 'die Gesundheit|健康', 'die Möglichkeit|可能性', 'die Schwierigkeit|困难'] },
      { head: '-schaft', mean: '一群人的整体，或一种关系、状态、领域，像「…界、…关系」。Freund → Freundschaft，Mann → Mannschaft，wissen → Wissenschaft。', rule: 'schaft', ex: ['die Freundschaft|友谊', 'die Mannschaft|球队', 'die Wissenschaft|科学'] },
      { head: '-tion、-sion', mean: '拉丁语来的，和英语 -tion 一样，表示动作或结果，多对应 -ieren 动词：informieren → Information，diskutieren → Diskussion。', rule: 'tion', ex: ['die Information|信息', 'die Station|站', 'die Diskussion|讨论'], exc: '只算 -tion、-sion。别的 -ion 不一定：der Spion（间谍）、das Stadion（体育场）。' },
      { later: true, head: '-tät（-ität）', mean: '拉丁语来的，对应英语 -ty，表示性质：Qualität = quality，Realität = reality，Universität = university。', rule: 'taet', ex: ['die Universität|大学', 'die Qualität|质量', 'die Realität|现实'] },
      { later: true, head: '-enz', mean: '对应英语 -ence，多和 -ent 形容词、-ieren 动词成对：konkurrieren → Konkurrenz，Tendenz = tendency。', rule: 'enz', ex: ['die Konferenz|会议', 'die Konkurrenz|竞争', 'die Tendenz|趋势'] },
      { later: true, head: '-ade、-age、-ette', mean: '法语来的。-ade 常是饮料或一场行动（Limonade、Blockade）；-age 多表示地方、集合或费用（Garage、Etage）；-ette 原本是「小…」（Toilette 原意小布巾）。', rule: 'ade', ex: ['die Limonade|汽水', 'die Garage|车库', 'die Etage|楼层', 'die Toilette|厕所'], exc: 'das Image（形象）照英语读，不算这类。die Frage、die Lage、die Kette 是德语本族词，不是外来词；它们用 die，是因为以 -e 结尾。' },
      { later: true, head: '-erei、-elei', mean: '做某种手艺的店，或「一直在做、有点烦人」的事：backen → Bäckerei（面包店），Bücherei（图书馆）；fragen → Fragerei（问个没完）。', rule: 'erei', ex: ['die Bäckerei|面包店', 'die Metzgerei|肉铺', 'die Bücherei|图书馆'] },
      { head: '-in（指女性）', mean: '把指人的阳性名词变成女性：Lehrer → Lehrerin，Arzt → Ärztin（常加变音）。', rule: 'fem', ex: ['die Lehrerin|女老师', 'die Ärztin|女医生', 'die Freundin|女朋友'], exc: '只算指女性的 -in。别的 -in 不算：der Termin、der Wein、das Benzin。' },
    ],
  },
  {
    id: 'g2',
    tab: '多半是 die',
    title: '这些词尾多半是 die',
    intro: '准确率低一些，但遇到没把握的词，先猜 die 很划算。',
    items: [
      { head: '-e（两个音节以上）', mean: '很多是动词或形容词变来的名词：sprechen → Sprache，warm → Wärme，groß → Größe（形容词变来的常加变音，意思是「…的程度」）。', rule: 'e', body: '最大的一类。德语里 -e 结尾的名词大约八九成是 die。', ex: ['die Straße|街道', 'die Tasche|包', 'die Woche|星期', 'die Sprache|语言'], exc: '三类常见例外：① 指男人和某些动物的词是 der（der Junge、der Kunde、der Kollege、der Löwe、der Affe）；② der Name、der Gedanke、der Glaube、der Wille、der Käse；③ das Auge、das Ende、das Interesse，和 Ge-…-e 的集合词（das Gebäude、das Gemüse）。der Kaffee、der Tee、der See 的 -ee 不算 -e。' },
      { head: '-ie', mean: '多是希腊、拉丁、法语来的，学科常用 -logie（Biologie）、-graphie，对应英语 -y：Energie = energy，Familie = family。', rule: 'ie', ex: ['die Familie|家庭', 'die Biologie|生物学', 'die Energie|能量'], exc: 'das Knie、das Genie；英语借词指人的是 der（der Hippie、der Junkie）。' },
      { head: '-ik', mean: '学科、技术或方法，对应英语 -ic(s)：Musik = music，Politik = politics，Technik = technique。', rule: 'ik', ex: ['die Musik|音乐', 'die Politik|政治', 'die Technik|技术'], exc: 'der Streik、das Plastik；海洋 der Atlantik、der Pazifik。' },
      { head: '-ur（外来词）', mean: '拉丁、法语来的，对应英语 -ure：Natur = nature，Kultur = culture，Temperatur = temperature。', rule: 'ur', ex: ['die Natur|自然', 'die Kultur|文化', 'die Temperatur|温度'], exc: 'der Flur、das Abitur。注意 -eur 是另一回事，是 der（der Friseur）。' },
      { head: '-anz（外来词）', mean: '对应英语 -ance，多和 -ant 形容词成对：tolerant → Toleranz，distant → Distanz。', rule: 'anz', ex: ['die Distanz|距离', 'die Toleranz|宽容', 'die Bilanz|结算'], exc: '德语本族的单音节词不算：der Tanz、der Glanz、der Schwanz。' },
    ],
  },
  {
    id: 'g3',
    tab: 'das 的词尾',
    title: '这些多半是 das（中性）',
    items: [
      { head: '-chen、-lein（小称）', mean: '「小…」，表示小或者亲切；常把元音变音：Haus → Häuschen，Brot → Brötchen，Katze → Kätzchen。', rule: 'chen', body: '把东西说小的后缀，一定是 das，哪怕指的是女孩。所以是 das Mädchen。', ex: ['das Mädchen|女孩', 'das Brötchen|小面包', 'das Häuschen|小房子', 'das Fräulein|小姐'], exc: 'der Kuchen、der Knochen 的 -chen 本来就是词的一部分，不是小称。' },
      { head: '-um（拉丁来源）', mean: '拉丁语中性名词的词尾，多是机构、地方或抽象事物：Museum、Zentrum、Studium。复数常变成 -en：die Museen、die Zentren。', rule: 'um', ex: ['das Museum|博物馆', 'das Zentrum|中心', 'das Studium|大学学业', 'das Datum|日期'], exc: '-aum 是本族词，是 der：der Raum、der Baum、der Traum。还有 der Konsum。' },
      { head: '-ment', mean: '法语、拉丁来的，表示工具、结果或行为，对应英语 -ment：Dokument = document，Instrument = instrument。', rule: 'ment', ex: ['das Dokument|文件', 'das Instrument|乐器', 'das Experiment|实验'], exc: 'der Moment（片刻）。' },
      { later: true, head: '-ett', mean: '法语 -et / -ette 来的，原本是「小…」：Tablett（小板子 → 托盘），Etikett（标签）。', rule: 'ett', ex: ['das Ballett|芭蕾', 'das Tablett|托盘', 'das Etikett|标签'], exc: 'das Bett、das Brett 是本族词，不算这类。' },
      { later: true, head: '-ma（希腊来源）', mean: '希腊语中性名词，复数常变 -men：das Thema → die Themen，das Klima → die Klimata / Klimas。', rule: 'ma', ex: ['das Thema|话题', 'das Klima|气候', 'das Drama|戏剧'], exc: 'die Firma；指女性的 die Mama、die Oma。' },
      { later: true, head: '-tum', mean: '一种状态、身份或一类东西的整体：eigen 自己的 → Eigentum（财产），wachsen → Wachstum（增长），Christ → Christentum。', rule: 'tum', ex: ['das Eigentum|财产', 'das Wachstum|增长', 'das Christentum|基督教'], exc: 'der Reichtum、der Irrtum。' },
      { head: '动词原形当名词', body: '任何动词原形大写就成了名词，一律 das。', ex: ['das Essen|饭', 'das Leben|生活', 'das Schwimmen|游泳', 'das Lesen|阅读'], exc: '本来就是名词、碰巧像动词的不算：der Laden、der Schaden、der Regen。' },
      { later: true, head: 'Ge- 开头的集合名词', mean: 'Ge- 把很多同类东西合成一个整体，或表示一个动作的结果：Berg 山 → Gebirge（山脉），bauen → Gebäude（建筑），trinken → Getränk（饮料）。', body: '把一堆东西说成一个整体的 Ge- 词常是 das，尤其是 Ge-…-e。', ex: ['das Gebäude|建筑', 'das Gemüse|蔬菜', 'das Gebirge|山脉', 'das Getränk|饮料'], exc: '这条例外很多，只当提示：die Geschichte、der Gedanke、die Gefahr、der Geschmack。' },
      { later: true, head: '-nis', mean: '动词或形容词变来，表示结果、状态或地方：ergeben → Ergebnis（结果），erlauben → Erlaubnis（许可），geheim → Geheimnis（秘密）。', body: '大约三分之二是 das。', ex: ['das Ergebnis|结果', 'das Zeugnis|成绩单', 'das Geheimnis|秘密'], exc: '不少是 die：die Erlaubnis、die Kenntnis、die Erkenntnis、die Wildnis。' },
      { later: true, head: '-o（多是外来词的缩写）', mean: '多是长词的缩写，或者意大利语、西班牙语来的词：Auto ← Automobil，Foto ← Fotografie，Kino ← Kinematograph。', body: '大约七成是 das，缩写也多半是 das，不看原词（die Fotografie，可是 das Foto）。少数跟原词走：die Demo、die Disco、die Info。', ex: ['das Auto|汽车', 'das Büro|办公室', 'das Kino|电影院', 'das Foto|照片', 'das Radio|收音机'], exc: 'der Euro、der Zoo、der Kakao、der Espresso。' },
    ],
  },
  {
    id: 'g4',
    tab: 'der 的词尾',
    title: '这些多半是 der（阳性）',
    items: [
      { head: '-ling', mean: '「…样的人或东西」，常带一点点小或贬的味道：lehren → Lehrling（学徒），fliehen → Flüchtling（难民），früh → Frühling（春天）。', rule: 'ling', ex: ['der Frühling|春天', 'der Schmetterling|蝴蝶', 'der Lehrling|学徒', 'der Flüchtling|难民'] },
      { head: '-ismus', mean: '主义、思潮或现象，对应英语 -ism：Tourismus = tourism，Kapitalismus = capitalism。', rule: 'ismus', ex: ['der Tourismus|旅游业', 'der Kapitalismus|资本主义', 'der Rassismus|种族主义'] },
      { later: true, head: '-eur（职业）', mean: '法语来的「做…的人」，对应英语 -eur / -er：Friseur（理发师），Ingenieur = engineer。女性 -eurin：Friseurin。', rule: 'eur', ex: ['der Friseur|理发师', 'der Ingenieur|工程师', 'der Regisseur|导演'] },
      { head: '-ist、-ant，和指人的 -ent', mean: '拉丁、希腊来的「做…的人、属于…的人」，对应英语 -ist / -ant / -ent：Tourist、Polizist、Student = student。女性加 -in：Studentin。', rule: 'ist', ex: ['der Polizist|警察', 'der Tourist|游客', 'der Elefant|大象', 'der Student|大学生'], exc: 'das Restaurant（法语借词，不是人）。不指人的 -ent 没有规律：das Talent、das Prozent，但 der Kontinent、der Akzent。' },
      { later: true, head: '-or（外来词）', mean: '拉丁来的「做…的人或机器」，对应英语 -or：Autor = author，Motor = motor。复数常是 -oren，重音后移：die Doktoren。', rule: 'or', ex: ['der Motor|发动机', 'der Doktor|博士', 'der Autor|作者'], exc: 'das Labor（Laboratorium 的缩写）；单音节的 das Tor、das Moor 不算。' },
      { later: true, head: '-ig、-ich', mean: '老的本族词尾，现在不再造新词，只是记住这些词是 der 就行。', rule: 'ig', ex: ['der König|国王', 'der Honig|蜂蜜', 'der Essig|醋', 'der Teppich|地毯'], exc: 'das Sandwich（英语借词）。' },
      { head: '动词变来的 -er（做事的人或工具）', mean: '「做…的人 / 东西」，和英语 -er 一样：lehren → Lehrer，fahren → Fahrer，wecken 叫醒 → Wecker。', rule: 'agent', body: '动词词干 + -er 指「做这件事的人或东西」，几乎都是 der。', ex: ['der Lehrer|老师', 'der Fahrer|司机', 'der Wecker|闹钟', 'der Drucker|打印机'], exc: '不是从动词来的 -er 很多不是 der：das Zimmer、das Fenster、das Wasser、das Messer、die Mutter、die Butter、die Nummer。' },
      { later: true, head: '指男人和某些动物的 -e', mean: '不是后缀，是一批老词留下的词尾，多指男人、国籍和动物（der Chinese、der Franzose）。', rule: 'nmasc', body: '这批词是 -e→die 的反面，变格也特别（第二、三、四格加 -n：den Kunden）。', ex: ['der Junge|男孩', 'der Kunde|顾客', 'der Kollege|同事', 'der Löwe|狮子', 'der Affe|猴子'] },
      { later: true, head: '-en（不是动词原形）', mean: '老的本族词尾，没有固定意思，不再造新词。', body: '一半左右是 der，没那么可靠。', ex: ['der Garten|花园', 'der Wagen|车', 'der Hafen|港口', 'der Boden|地面'], exc: '动词原形当名词的是 das（das Essen）；也有 das Zeichen、das Kissen、das Becken。' },
    ],
  },
  {
    id: 'g5',
    tab: '看意思',
    title: '按意思分的规律',
    intro: '这些不看词尾，看词是什么东西。',
    items: [
      { head: 'der：星期、月份、季节、一天里的时段', rule: 'day', ex: ['der Montag|星期一', 'der Mai|五月', 'der Sommer|夏天', 'der Abend|晚上'], exc: 'die Nacht；das Frühjahr（最后一部分是 das Jahr）。' },
      { head: 'der：方位和天气', rule: 'dir', ex: ['der Norden|北方', 'der Regen|雨', 'der Schnee|雪', 'der Wind|风'], exc: 'das Gewitter；die Sonne、die Wolke 是东西，不是天气现象。' },
      { head: 'der：酒', rule: 'drink', ex: ['der Wein|葡萄酒', 'der Sekt|起泡酒', 'der Schnaps|烈酒'], exc: 'das Bier！最常见的一个。' },
      { head: 'der：汽车牌子；die：摩托车和飞机牌子', body: '跟着 der Wagen、die Maschine 走。', ex: ['der BMW', 'der Audi', 'die Boeing'] },
      { head: 'das：金属和化学元素', rule: 'metal', ex: ['das Gold|金', 'das Silber|银', 'das Eisen|铁', 'das Kupfer|铜'], exc: '合金不算：der Stahl、die Bronze。-stoff 结尾的元素跟着 der Stoff 走：der Sauerstoff（氧）、der Wasserstoff（氢）。' },
      { head: 'das：幼崽和小孩', rule: 'young', ex: ['das Kind|孩子', 'das Baby|婴儿', 'das Kalb|小牛', 'das Lamm|小羊'], exc: 'der Welpe（小狗）不算：它属于指动物的 -e 词，和 der Löwe 一样是 der。' },
      { head: 'das：大多数国家和城市', body: '平时不加冠词：Deutschland、Berlin。前面有形容词时才看得到：das schöne Berlin。', ex: ['Deutschland', 'das alte Wien'], exc: '要带冠词的国家要单独记：die Schweiz、die Türkei、der Iran、die USA（复数）。' },
      { head: 'das：颜色、语言、字母当名词', ex: ['das Rot|红色', 'das Deutsch|德语', 'das A|字母 A'] },
      { head: 'das：分数', rule: 'frac', ex: ['das Drittel|三分之一', 'das Viertel|四分之一'], exc: 'die Hälfte（一半）。' },
      { head: 'die：数字当名词，和多数树、花', ex: ['die Eins|数字一；（成绩）最好的一等', 'die Zwei|二', 'die Eiche|橡树', 'die Rose|玫瑰', 'die Tulpe|郁金香'], exc: 'der Baum 本身是 der；der Ahorn（枫树）。' },
      { head: '人：按自然性别', body: '男人 der，女人 die。', ex: ['der Mann|男人', 'der Vater|父亲', 'die Frau|女人', 'die Tochter|女儿'], exc: 'das Mädchen（-chen 优先）、das Kind、das Baby、das Mitglied（成员）；不分男女的 die Person、die Geisel（人质）、die Waise（孤儿）。' },
    ],
  },
  {
    id: 'g6',
    tab: '复合词',
    title: '复合词：看最后一个词',
    intro: '德语长词多半是几个词拼起来的。冠词只看最后一个词，前面的不管。这是全书最稳的一条规律。',
    items: [
      { head: '最后一个词决定一切', ex: ['das Haus + die Tür = die Haustür', 'die Hand + der Schuh = der Handschuh', 'die Kinder + der Garten = der Kindergarten', 'die Stadt + der Plan = der Stadtplan'] },
      { head: '中间加的 -s-、-n- 不影响', body: '拼起来时常多一个连接音，冠词照样看最后一个词。', ex: ['die Geburt + der Tag = der Geburtstag', 'die Sonne + die Brille = die Sonnenbrille', 'das Schwein + das Fleisch = das Schweinefleisch'] },
      { head: '缩写跟原词走', ex: ['die Uni ← die Universität', 'das Labor ← das Laboratorium', 'die Kita ← die Kindertagesstätte', 'der Pkw ← der Personenkraftwagen'], exc: 'das Foto 和 das Kino 不跟：原词是 die Fotografie、der Kinematograph。' },
      { head: '少数例外', exc: '最常见的两个：der Mittwoch（虽然最后是 die Woche，星期都是 der）、die Antwort（虽然最后是 das Wort）。der Teil 和 das Teil 意思不同（见「同一个词，冠词不同，意思不同」页）。' },
    ],
  },
  {
    id: 'g7',
    tab: '冠词变意思',
    title: '同一个词，冠词不同，意思不同',
    intro: '这几对要一起记，单独背其中一个容易混。',
    items: [
      { head: 'der See / die See', body: '湖 / 海（die Ostsee、die Nordsee）', ex: ['der See|湖', 'die See|海'] },
      { head: 'der Leiter / die Leiter', body: '领导 / 梯子', ex: ['der Leiter|领导', 'die Leiter|梯子'] },
      { head: 'das Steuer / die Steuer', body: '方向盘 / 税', ex: ['das Steuer|方向盘', 'die Steuer|税'] },
      { head: 'die Band / das Band / der Band', body: '乐队 / 带子 / （书的）一卷', ex: ['die Band|乐队', 'das Band|带子', 'der Band|（书的）一卷'] },
      { head: 'der Teil / das Teil', body: '部分 / 零件、一件东西', ex: ['der Teil|部分', 'das Teil|零件'] },
      { head: 'das Gehalt / der Gehalt', body: '工资 / 含量', ex: ['das Gehalt|工资', 'der Gehalt|含量'] },
      { later: true, head: 'der Kiefer / die Kiefer', body: '颌骨 / 松树', ex: ['der Kiefer|颌骨', 'die Kiefer|松树'] },
      { head: 'das Schild / der Schild', body: '牌子 / 盾', ex: ['das Schild|牌子', 'der Schild|盾'] },
      { later: true, head: 'der Moment / das Moment', body: '片刻 / 因素', ex: ['der Moment|片刻', 'das Moment|因素'] },
      { later: true, head: 'die Mark / das Mark', body: '马克（旧货币） / 骨髓', ex: ['die Mark|马克', 'das Mark|骨髓'] },
    ],
  },
  {
    id: 'g8',
    tab: '前缀',
    title: '前缀：看前面猜意思',
    intro: '后缀多半决定词性，前缀多半改变意思。认得前缀，一个动词能长出一串新词。前缀的意思只是大方向，不是每个词都对得上，当记忆钩子用。',
    items: [
      { head: '先分清：能分开的和不能分开的', body: '不可分前缀（be- emp- ent- er- ge- miss- ver- zer-）：永远不分开，完成式不加 ge-（bezahlt、verstanden、empfohlen）。可分前缀（an auf aus ein mit vor zu ab zurück weg …）：重音在前缀上，主句里（现在时、过去时、命令式）跑到句末，从句里又连在一起（…, weil ich dich anrufe），ge- 和 zu 夹在中间（angerufen、anzurufen）。', ex: ['Ich bezahle.|我付钱。', 'Ich rufe dich an.|我给你打电话。', 'Ich habe angerufen.|我打过电话了。'] },
      { head: 'be-', mean: '让动词直接带第四格宾语，常把「对…做」变成「做…」：antworten auf die Frage → die Frage beantworten。', ex: ['besuchen|拜访', 'bezahlen|付钱', 'bekommen|得到', 'beantworten|回答'] },
      { head: 'ver-', mean: '常见三种：① 做错、弄坏（verschlafen 睡过头）；② 变成（verbessern 改好）；③ 离开、用掉、不见（verkaufen 卖掉、verlieren 丢）。', ex: ['verschlafen|睡过头', 'vergessen|忘记', 'verkaufen|卖', 'verlieren|丢失', 'verbieten|禁止'] },
      { head: 'ent-', mean: '去掉、离开，或者开始出现：decken 盖 → entdecken 揭开 → 发现。', ex: ['entdecken|发现', 'entlassen|解雇', 'entkommen|逃脱', 'entstehen|产生'] },
      { head: 'er-', mean: '做到、有了结果：reichen 够得着 → erreichen 达到；klar → erklären 讲清楚。', ex: ['erreichen|达到', 'erklären|解释', 'erfinden|发明', 'erkennen|认出'] },
      { head: 'zer-', mean: '弄碎、弄散。', ex: ['zerstören|摧毁', 'zerbrechen|打碎'] },
      { head: 'miss-', mean: '错、不好，像英语 mis-。', ex: ['missverstehen|误解', 'das Missverständnis|误会'] },
      { head: 'ge-（动词）', mean: '没有固定意思，记住它不可分就行。', ex: ['gehören|属于', 'gefallen|让…喜欢', 'gewinnen|赢'] },
      { head: 'an-', mean: '接触、靠上去，或者开始、打开。', ex: ['anrufen|打电话', 'ankommen|到达', 'anfangen|开始', 'anmachen|打开（灯）', 'anziehen|穿上'] },
      { head: 'auf-', mean: '向上、打开，或者做完、停下。', ex: ['aufstehen|起床', 'aufmachen|打开', 'aufhören|停止', 'aufräumen|收拾'] },
      { head: 'aus-', mean: '出去、拿出来，或者关掉、结束。', ex: ['aussteigen|下车', 'ausgehen|出去玩', 'ausmachen|关掉', 'ausziehen|搬出；脱下'] },
      { head: 'ein-', mean: '进去、进来。', ex: ['einsteigen|上车', 'einladen|邀请', 'einkaufen|购物', 'einschalten|打开（电器）'] },
      { head: 'mit-', mean: '一起、带着。', ex: ['mitkommen|一起来', 'mitnehmen|带走', 'mitbringen|带来'] },
      { head: 'vor-', mean: '向前、在前面，或者事先。', ex: ['vorbereiten|准备', 'vorschlagen|建议', 'vorstellen|介绍；想象'] },
      { head: 'zu-', mean: '关上，或者朝向某人。', ex: ['zumachen|关上', 'zuhören|听…说'] },
      { head: 'ab-', mean: '离开、出发，或者取下、取消。', ex: ['abfahren|出发', 'abholen|去接', 'absagen|取消'] },
      { head: 'zurück-、weg-、um-', mean: 'zurück 回来、还回去；weg 走开、不见；um 换一个（车、住处）或转向。', ex: ['zurückkommen|回来', 'zurückgeben|归还', 'weggehen|离开', 'umsteigen|换乘', 'umziehen|搬家'] },
      { head: 'über- unter- wieder- durch- um-：两种都有', body: '重音在前缀上就可分，不在就不可分。常用的这几个都不可分，要整个记：', ex: ['übersetzen|翻译', 'übernachten|过夜', 'unterschreiben|签名', 'wiederholen|重复'], exc: 'umziehen、umsteigen 是可分的：Ich ziehe um. Ich steige in Köln um.' },
      { head: 'un-（形容词和名词）', mean: '不、反，像英语 un-。', ex: ['unmöglich|不可能', 'unfreundlich|不友好', 'das Unglück|不幸', 'der Unsinn|胡说'] },
      { head: 'Ge-（名词）', mean: '一堆同类合成整体，或动作的结果（见「这些多半是 das」页）。', ex: ['das Gebirge|山脉', 'das Gespräch|谈话', 'das Gepäck|行李', 'die Geschwister|兄弟姐妹'] },
      { head: 'Ur-', mean: '最早的、原来的。', ex: ['die Ursache|原因', 'der Ursprung|起源'] },
    ],
  },
];

export const SOUND_PAGES: Page[] = [
  {
    id: 's1',
    names: ['发音', '读音', '怎么读', 'Aussprache', 'Phonetik', '字母', '字母表', 'Alphabet', '元音', '长音', '短音', '长短音', 'Vokal', 'Vokale', 'lange Vokale', 'kurze Vokale'],
    tab: '元音长短',
    title: '元音读长还是读短',
    intro: '德语元音分长短，长短不同就是不同的词。基本看元音后面跟几个辅音。',
    items: [
      { head: '读长：后面只有一个辅音，或在音节末尾', ex: ['Tag|天', 'gut|好', 'Name|名字', 'Brot|面包', 'du|你'] },
      { head: '读长：双写元音', ex: ['Tee|茶', 'Boot|小船', 'Haar|头发', 'Zoo|动物园'] },
      { head: '读长：元音后面跟 h（h 不发音）', ex: ['fahren|开车', 'Uhr|钟', 'Kuh|奶牛', 'sehen|看', 'Sohn|儿子'] },
      { head: '读长：ie', ex: ['Liebe|爱', 'Bier|啤酒', 'vier|四', 'spielen|玩'] },
      { head: '读短：后面有两个或更多辅音，包括双写辅音', ex: ['Bett|床', 'kommen|来', 'Hand|手', 'Mittag|中午', 'Wasser|水'] },
      { head: '读短：ck 和 tz 前面', ex: ['Zucker|糖', 'Glück|运气', 'Katze|猫', 'jetzt|现在'] },
      { head: '听出区别', body: '下面每对只差长短，意思完全不同：', ex: ['Staat|国家', 'Stadt|城市', 'Miete|房租', 'Mitte|中间', 'Ofen|炉子', 'offen|开着的', 'bieten|提供', 'bitten|请求'] },
      { head: '例外', exc: '一些常用小词虽然只有一个辅音也读短：das、was、mit、bin、hat、ab、an、in、um、es。也有两个辅音前读长的：Obst、Mond、Arzt、Erde、Pferd。变位形式跟着原形：geht（gehen 长）。' },
    ],
  },
  {
    id: 's2',
    names: ['变音', '变音字母', 'Umlaut', 'Umlaute', 'ä', 'ö', 'ü', 'ä ö ü'],
    tab: 'ä ö ü',
    title: '变音字母 ä、ö、ü',
    intro: '打字时写不出来可以用 ae、oe、ue，但读音一定要分清，换一个字母就是另一个词（schon / schön，Mutter / Mütter）。',
    items: [
      { head: 'ä：基本就读 e', body: '短的像「诶」；长的嘴再张大一点。', ex: ['Käse|奶酪', 'Mädchen|女孩', 'Bär|熊', 'Hände|手（复数）', 'spät|晚'] },
      { head: 'ö：嘴型 o，舌头念 e', body: '先摆好 e 的舌位，再把嘴唇撮圆。', ex: ['schön|美', 'hören|听', 'Öl|油', 'können|能', 'zwölf|十二'] },
      { head: 'ü：嘴型 u，舌头念 i', body: '和汉语拼音的 ü（「鱼」）很像，长的就是它，短的更松一点。', ex: ['über|在上方', 'Tür|门', 'früh|早', 'müssen|必须', 'Glück|运气'] },
      { head: 'y 在外来词里读 ü', ex: ['Typ|类型', 'Physik|物理', 'System|系统'], exc: '词首、词尾和英语借词照原样：Yoga、Hobby、Party。' },
      { head: '一个点之差', ex: ['schon|已经', 'schön|美', 'Mutter|母亲', 'Mütter|母亲（复数）', 'zahlen|付钱', 'zählen|数'] },
    ],
  },
  {
    id: 's3',
    names: ['双元音', 'Diphthong', 'Diphthonge', 'ei', 'ie', 'ei ie', 'eu', 'äu', 'au', 'ai'],
    tab: 'ei ie eu',
    title: '双元音和 ei / ie',
    intro: 'ei 和 ie 最容易搞反。口诀：读第二个字母的英语字母名。ei 读 i 的名字「爱」，ie 读 e 的名字「伊」。',
    items: [
      { head: 'ei、ai 读「爱」', ex: ['Ei|蛋', 'mein|我的', 'Wein|葡萄酒', 'Mai|五月', 'Arbeit|工作'] },
      { head: 'ie 读长 i「伊」', ex: ['die|冠词 die', 'Brief|信', 'Bier|啤酒', 'lieben|爱'], exc: '词尾不重读的 -ie 读「伊额」两个音：Familie、Linie、Ferien。' },
      { head: 'eu、äu 读「奥伊」', ex: ['heute|今天', 'neu|新的', 'Leute|人们', 'Häuser|房子（复数）', 'Euro|欧元'] },
      { head: 'au 读「奥」（嘴先大后圆）', ex: ['Haus|房子', 'Frau|女人', 'auch|也', 'kaufen|买'] },
      { head: '对比着听', ex: ['Wein|葡萄酒', 'Wien|维也纳', 'Beine|腿', 'Biene|蜜蜂', 'leider|可惜', 'Lieder|歌'] },
    ],
  },
  {
    id: 's4',
    names: ['ch', 'ich-Laut', 'ach-Laut', 'chs'],
    tab: 'ch',
    title: 'ch 的两种读法',
    intro: 'ch 不读汉语的「吃」。看它前面是什么元音。',
    items: [
      { head: '在 a、o、u、au 后面：喉咙后部的「赫」', body: '像清嗓子，舌根抬起摩擦，比汉语 h 靠后、更用力。', ex: ['Bach|小溪', 'Buch|书', 'noch|还', 'auch|也', 'machen|做'] },
      { head: '其余情况：舌面贴近上颚的轻「希」', body: '在 e、i、ä、ö、ü、ei、eu 后面，和在 l、n、r 后面。很像汉语「希」的开头，但不带 i。', ex: ['ich|我', 'Milch|牛奶', 'Bücher|书（复数）', 'Mädchen|女孩', 'leicht|轻', 'durch|穿过'] },
      { head: '同一个词，单复数读法会变', ex: ['Buch|书', 'Bücher|书（复数）', 'Nacht|夜', 'Nächte|夜（复数）', 'Tochter|女儿', 'Töchter|女儿（复数）'] },
      { head: '-chs 读 ks', ex: ['sechs|六', 'Fuchs|狐狸', 'wachsen|生长', 'Ochse|公牛'] },
      { head: '词首的 ch 看来源', ex: ['Chef|老板（sch）', 'Chance|机会（sch）', 'Chor|合唱团（k）', 'Christ|基督徒（k）', 'China|中国（希，南德读 k）'] },
      { head: '-ig 在词尾读「伊希」', body: '和 ich 一样的轻音；南德和奥地利常读 ik，两种都对。', ex: ['König|国王', 'zwanzig|二十', 'wichtig|重要', 'billig|便宜'], exc: '后面再接元音时 g 读回 g：Könige、wichtige。' },
    ],
  },
  {
    id: 's5',
    names: ['s', 'ß', 'sch', 'sp', 'st', 'tsch', 'Eszett'],
    tab: 's sp st sch',
    title: 's、ß、sch、sp、st',
    items: [
      { head: 's 在元音前读浊音 z（像蜜蜂嗡嗡）', ex: ['Sonne|太阳', 'sehen|看', 'Hose|裤子', 'Rose|玫瑰', 'sagen|说'] },
      { head: 's 在词尾、辅音前读清音 s', ex: ['Haus|房子', 'Glas|玻璃', 'ist|是', 'Fenster|窗户', 'Bus|公交车'] },
      { head: 'ss 和 ß 都读清音 s', body: 'ß 跟在长元音或双元音后面，ss 跟在短元音后面。', ex: ['Straße|街道', 'Fuß|脚', 'heißen|叫做', 'Wasser|水', 'essen|吃', 'Fluss|河'] },
      { head: 'sch 读「诗」，嘴唇撮圆往前', ex: ['Schule|学校', 'schön|美', 'Tisch|桌子', 'Fisch|鱼', 'waschen|洗'] },
      { head: 'sp、st 在词首读 schp、scht', body: '复合词里每个词的开头也算词首，前缀后面也算。', ex: ['Sport|运动', 'sprechen|说话', 'Stadt|城市', 'Straße|街道', 'verstehen|理解', 'Bleistift|铅笔'] },
      { head: 'sp、st 在词中、词尾照常读 sp、st', ex: ['Fenster|窗户', 'ist|是', 'Wespe|黄蜂', 'Kiste|箱子', 'erst|首先'] },
      { head: 'tsch 读「吃」', ex: ['Deutsch|德语', 'tschüs|再见', 'Matsch|泥浆'] },
    ],
  },
  {
    id: 's6',
    names: ['z', 'v', 'w', 'j', 'qu', 'pf', '辅音', 'Konsonant', 'Konsonanten'],
    tab: 'z v w j',
    title: '和英语、拼音不一样的辅音',
    intro: '中国学生最容易按英语或拼音读错的几个字母。',
    items: [
      { head: 'z 和 tz 读 ts（像「次」的开头）', ex: ['Zeit|时间', 'zehn|十', 'Zug|火车', 'Katze|猫', 'Pizza|比萨'] },
      { head: 'v 多数读 f', ex: ['Vater|父亲', 'viel|多', 'vier|四', 'vor|在前', 'verstehen|理解'], exc: '外来词里读 w：Vase、Video、Klavier、Universität、November。' },
      { head: 'w 读 v（上牙碰下唇）', body: '不是英语的 w，也不是拼音的 w。', ex: ['Wasser|水', 'wie|怎样', 'Wein|葡萄酒', 'Wohnung|住房', 'schwer|重'] },
      { head: 'j 读 y（像「呀」的开头）', ex: ['ja|是', 'Jahr|年', 'jung|年轻', 'Juni|六月'], exc: '外来词照原样：Journalist（法语音 zh）、Job、Jeans（英语音）。' },
      { head: 'qu 读 kv', ex: ['Quelle|源头', 'bequem|舒服', 'Qualität|质量', 'Quittung|收据'] },
      { head: 'pf 两个音都要读出来', body: '先闭嘴发 p，马上接 f。', ex: ['Apfel|苹果', 'Pferd|马', 'Kopf|头', 'Pflanze|植物'] },
      { head: 'h：词首读，元音后不读', ex: ['Haus|房子', 'heute|今天', 'gehen|走（h 不读）', 'Schuh|鞋（h 不读）'] },
      { head: 'th 读 t，ph 读 f', ex: ['Theater|剧院', 'Thema|话题', 'Physik|物理', 'Philosophie|哲学'] },
      { head: 'x 和 chs 读 ks', ex: ['Taxi|出租车', 'Text|文本', 'sechs|六'] },
      { head: '-tion 读 tsion（t 读成 ts）', ex: ['Station|站', 'Information|信息', 'Nation|国家'] },
    ],
  },
  {
    id: 's7',
    names: ['r', '小舌音'],
    tab: 'r',
    title: 'r 的读法',
    items: [
      { head: '词首、元音前：小舌 r', body: '舌根靠近小舌，像漱口那样轻轻摩擦。舌尖颤音 r 在南德、奥地利也常听到，也能听懂。实在发不出，用舌根的轻「赫」代替，比汉语的 r 好懂得多。', ex: ['rot|红', 'Reise|旅行', 'Brot|面包', 'fahren|开车', 'grün|绿'] },
      { head: '元音后面、词尾：几乎变成元音「啊」', body: '这是最常被忽略的一条。-er 结尾读成轻的「啊」，不卷舌、不读 r。', ex: ['Vater|父亲', 'besser|更好', 'Lehrer|老师', 'der|冠词 der', 'Uhr|钟', 'vier|四', 'Tür|门'] },
      { head: '前缀 er-、ver-、zer-、her- 里的 r 也弱化', ex: ['verstehen|理解', 'erzählen|讲述', 'vergessen|忘记', 'Erfolg|成功'] },
    ],
  },
  {
    id: 's8',
    names: ['词尾', '词尾发音', 'Auslautverhärtung', '清化'],
    tab: '词尾',
    title: '词尾的读法',
    items: [
      { head: '词尾清化：b、d、g 在词尾读 p、t、k', body: '在音节末尾也一样。后面加了元音，又读回原样。', ex: ['gelb|黄', 'Hund|狗', 'Tag|天', 'Abend|晚上', 'Kind|孩子', 'Kinder|孩子们'] },
      { head: '-e 读轻而短的「额」', body: '不能省掉，也不能读成重音。', ex: ['bitte|请', 'Name|名字', 'Schule|学校', 'heute|今天'] },
      { head: '-en 的 e 很弱，常常只剩 n', ex: ['machen|做', 'haben|有', 'Garten|花园', 'essen|吃'] },
      { head: '-er 读轻「啊」', ex: ['Lehrer|老师', 'Fenster|窗户', 'immer|总是', 'Wetter|天气'] },
      { head: '-el 的 e 也很弱', ex: ['Apfel|苹果', 'Onkel|叔叔', 'Löffel|勺子', 'Mantel|大衣'] },
      { head: '-ng 只有鼻音，不读出 g', body: '像汉语「昂」的尾音。nk 是这个鼻音再加 k。', ex: ['lang|长', 'singen|唱', 'Zeitung|报纸', 'danke|谢谢', 'trinken|喝'] },
      { head: '-ig 读「伊希」', ex: ['König|国王', 'zwanzig|二十', 'fertig|完成'] },
    ],
  },
  {
    id: 's9',
    names: ['重音', 'Betonung', 'Wortakzent', 'Akzent'],
    tab: '重音',
    title: '重音落在哪',
    intro: '重音读错，德国人常常听不懂，比个别音读错影响大。',
    items: [
      { head: '本族词：重音在词干，多在第一个音节', ex: ['Arbeit|工作', 'Fenster|窗户', 'Abend|晚上', 'arbeiten|工作', 'Mutter|母亲'] },
      { head: '不可分前缀不重读', body: 'be-、ge-、er-、ver-、zer-、ent-、emp- 都不重读，重音落在后面的词干上。miss- 常常重读：das Missverständnis、missverstehen。', ex: ['besuchen|拜访', 'verstehen|理解', 'Geschenk|礼物', 'erzählen|讲述', 'entscheiden|决定'] },
      { head: '可分前缀重读', ex: ['ankommen|到达', 'aufstehen|起床', 'einkaufen|购物', 'Ausgang|出口', 'Anfang|开始'] },
      { head: '复合词：重音在第一个词', ex: ['Bahnhof|火车站', 'Haustür|大门', 'Kindergarten|幼儿园', 'Wörterbuch|词典'] },
      { head: '外来词：重音多在最后', body: '-ion、-tät、-ie、-ieren、-ur、-ent、-ant、-ist、-ment、-eur、-ei 这些后缀常常就是重音。', ex: ['Station|站', 'Universität|大学', 'Biologie|生物学', 'studieren|上大学', 'Natur|自然', 'Student|大学生', 'Bäckerei|面包店'], exc: '-ik 不一定：Musik、Physik、Politik 在最后，Technik、Grammatik 不在最后。' },
      { head: '同一个词，重音换了意思也换', ex: ['umfahren|撞倒（重音在 um）', 'umfahren|绕开（重音在 fah）', 'übersetzen|翻译（重音在 set）', 'übersetzen|摆渡过河（重音在 über）'] },
      { head: '元音开头的词前面要顿一下', body: '德语不连读：词首元音前有一个短暂的停顿（喉塞音），复合词和前缀后也一样。', ex: ['ein Apfel|一个苹果', 'beenden|结束', 'Erinnerung|回忆'] },
    ],
  },
];

/** What the 规律 panel needs from the game (1.0.78 规律书 2.0): the save (三档、我的语法、已读) and a way to save it
 *  after a practice set. */
export interface RulesCtx {
  state: GameState;
  persist: () => void;
}

/** The 规律 panel: the grammar book (rulesBook.ts) or the pronunciation pages. `start` remembers where the reader is
 *  (no page = 「我的语法」). 1.0.78: three states per entry, search, 「练 5 道」, a dot on lit entries not yet opened. */
export function rulesBoard(start: { kind: RulesKind; page?: string } = { kind: 'book' }, ctx: RulesCtx): HTMLElement {
  const s = ctx.state;
  const wrap = h('div.rules-board');
  const ENTRIES = allEntries();
  let kind: 'book' | 'sound' = start.kind === 'sound' ? 'sound' : 'book';
  let pageId = start.page ?? HOME;
  let openCh: number | null = null;
  let query = '';
  let practising = false;
  /** `found` = the query the entry was opened from: its words are marked and the page opens at the best line. */
  const go = (id: string, found = '') => ((pageId = id), (openCh = null), (practising = false), render(found));
  const posOf = (x: Entry) => `${CH_NUM[x.ch]}·${ENTRIES.filter((y) => y.ch === x.ch).indexOf(x) + 1}`;
  const render = (found = '') => {
    start.kind = kind;
    const c = bookCounts(s);
    const kinds = h(
      'div.row.rb-kinds',
      h(`button.btn.small${kind === 'book' ? '.primary' : ''}`, { onclick: () => ((kind = 'book'), (pageId = HOME), render()) }, '语法书'),
      h(`button.btn.small${kind === 'sound' ? '.primary' : ''}`, { onclick: () => ((kind = 'sound'), (pageId = ''), render()) }, '发音'),
      h('span.small.muted', kind === 'book' ? `　掌握 ${c.master} · 在练 ${c.practice} · 还没考 ${c.todo} · 灰色的也能点开看 · 点德语听读音` : '　点德语可以听读音'),
    );
    if (kind === 'sound') {
      const pages = SOUND_PAGES;
      const page = pages.find((p) => p.id === pageId) ?? pages[0];
      pageId = page.id;
      start.page = pageId;
      const tabs = h('div.rb-tabs', ...pages.map((p, i) => h(`button.btn.small${p.id === page.id ? '.on' : '.ghost'}`, { onclick: () => ((pageId = p.id), render()) }, `${i + 1} ${p.tab}`)));
      const body = h('div.rb-page', h('h3', page.title), page.intro ? h('p.rb-intro', page.intro) : '');
      for (const it of page.items) body.append(itemEl(it));
      const i = pages.indexOf(page);
      const nav = h(
        'div.row.rb-nav',
        i > 0 ? h('button.btn.small.ghost', { onclick: () => ((pageId = pages[i - 1].id), render()) }, `← ${pages[i - 1].tab}`) : h('span'),
        i < pages.length - 1 ? h('button.btn.small', { onclick: () => ((pageId = pages[i + 1].id), render()) }, `${pages[i + 1].tab} →`) : h('span'),
      );
      wrap.replaceChildren(kinds, tabs, body, nav);
      wrap.scrollTop = 0;
      return;
    }
    const home = pageId === HOME || !entryById(pageId);
    const e = home ? null : entryById(pageId)!;
    if (e) {
      markRead(s, e.id);
      start.page = e.id;
    } else start.page = undefined;
    const unread = new Set(unreadLit(s).map((x) => x.id));
    const itemBtn = (x: Entry, label: string, hit?: BookHit) => {
      const st = bookState(x, s);
      return h(
        `button.rb-it${e && x.id === e.id ? '.cur' : ''}${st === 'todo' ? '.off' : ''}`,
        { title: `${STATE_ZH[st]}${st === 'todo' ? ` · ${x.lv} 级起点亮，现在也能看` : ''}`, onclick: () => go(x.id, hit ? query : '') },
        h('span', h(`span.rb-mark.${st}`, { title: STATE_ZH[st] }), ` ${label}`, unread.has(x.id) ? h('span.rb-dot', { title: '新点亮，还没看过' }) : '', hit?.where && hit.where !== x.tab ? h('small.rb-where', hit.where) : ''),
        h('span.rb-tag', `${x.cefr}·${x.lv}`),
      );
    };
    // Table of contents: 我的语法, search, two parts, seven chapters; the open chapter lists its entries.
    const search = h('input.rb-search', { type: 'search', placeholder: '搜：Dativ、weil、-ung、第三格、被动……（按 / 跳到这里）', value: query, autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
    const tocList = h('div.rb-toc-list');
    const drawToc = () => {
      tocList.replaceChildren();
      if (query.trim()) {
        // 1.0.114 (语法书补全和搜索): the pages that teach the word first, the ones that only use it folded below.
        const { teach, rest, sounds, soundFirst } = searchAll(query, SOUND_PAGES);
        const btn = (x: BookHit) => itemBtn(x.e, `${posOf(x.e)} ${x.e.tab}`, x);
        const soundRows = sounds.map((p) => h('button.rb-it', { onclick: () => ((kind = 'sound'), (pageId = p.id), render()) }, h('span', `发音 · ${p.title}`), h('span.rb-tag', '发音')));
        if (!teach.length && !rest.length && !sounds.length) tocList.append(h('p.small.muted', '语法书里没有。这里只搜语法，查单词请到「图鉴」。'));
        if (soundFirst) tocList.append(...soundRows);
        tocList.append(...teach.slice(0, TEACH_MAX).map(btn));
        if (teach.length > TEACH_MAX) tocList.append(h('details.rb-more', h('summary', `还有 ${teach.length - TEACH_MAX} 条也讲到`), ...teach.slice(TEACH_MAX).map(btn)));
        if (rest.length) tocList.append(h('details.rb-more', { open: !teach.length }, h('summary', `只在例句或说明里出现（${rest.length} 条）`), ...rest.map(btn)));
        if (!soundFirst) tocList.append(...soundRows);
        return;
      }
      const shownCh = openCh ?? e?.ch ?? null;
      let part = '';
      for (const ch of CHAPTERS) {
        if (ch.part !== part) tocList.append(h('div.rb-part', ch.part === '词法' ? '上篇 · 词法' : '下篇 · 句法'));
        part = ch.part;
        const list = ENTRIES.filter((x) => x.ch === ch.n);
        const master = list.filter((x) => bookState(x, s) === 'master').length;
        const dots = list.filter((x) => unread.has(x.id)).length;
        tocList.append(
          h(
            `button.rb-ch${ch.n === shownCh ? '.open' : ''}`,
            { onclick: () => ((openCh = ch.n === shownCh ? -1 : ch.n), drawToc()) },
            h('span', `${CH_NUM[ch.n]} ${ch.title}`, dots ? h('span.rb-dot', { title: `${dots} 条新点亮还没看过` }) : ''),
            h('span.rb-ch-n', { title: '掌握 / 共几条' }, `${master}/${list.length}`),
          ),
          h('div.rb-bar', h('i', { style: `width:${Math.round((100 * master) / list.length)}%` })),
        );
        if (ch.n === shownCh) list.forEach((x, i) => tocList.append(itemBtn(x, `${i + 1} ${x.tab}`)));
      }
    };
    search.addEventListener('input', () => ((query = search.value), drawToc()));
    search.addEventListener('keydown', (ev) => ev.key === 'Enter' && tocList.querySelector<HTMLButtonElement>('.rb-it')?.click());
    drawToc();
    const tree = pageId === TREE;
    const toc = h(
      'nav.rb-toc',
      h('div.row.rb-toc-top', h(`button.btn.small${home && !tree ? '.primary' : '.ghost'}.rb-home`, { onclick: () => go(HOME) }, '★ 我的语法'), h(`button.btn.small${tree ? '.primary' : '.ghost'}.rb-home`, { onclick: () => go(TREE), title: '全部语法按章节和级别排成一张表' }, pxIcon('tree'), '语法树')),
      search,
      tocList,
    );
    const main = h('div.rb-page.rb-main');
    if (tree) main.append(...treeEls(s, ENTRIES, go));
    else if (!e) main.append(...homeEls(s, go));
    else if (practising) main.append(practiceEl(ctx, e, () => go(e.id), () => ((practising = true), render())));
    else main.append(...entryEls(e, s, go, posOf, () => ((practising = true), render())));
    wrap.replaceChildren(kinds, h('div.rb-book', toc, main));
    main.scrollTop = 0;
    const line = e && found ? markHits(main, found) : null;
    const form = e && found ? formNote(found, e.id) : '';
    if (form) main.prepend(h('p.rb-form', form));
    else if (line && !isAbout(e!, found)) main.scrollTop = line.getBoundingClientRect().top - main.getBoundingClientRect().top - main.clientHeight / 4;
  };
  render();
  return wrap;
}

const HOME = 'home';
const TREE = 'tree';
const LEVELS: Array<Entry['cefr']> = ['A1', 'A2', 'B1', 'B2'];

/** 语法树 (Lucas 2026-12-10): every entry on one page, chapters down, A1–B2 across, each chip coloured by its state. */
function treeEls(s: GameState, entries: Entry[], go: (id: string) => void): HTMLElement[] {
  const head = h('div.rb-tree-row.rb-tree-head', ...LEVELS.map((l) => h('span.rb-tree-lv', l)));
  const rows = CHAPTERS.map((ch) =>
    h(
      'div.rb-tree-row',
      h('span.rb-tree-ch.rb-tree-chrow', `${CH_NUM[ch.n]} ${ch.title}`),
      ...LEVELS.map((l) =>
        h(
          'span.rb-tree-cell',
          ...entries
            .filter((x) => x.ch === ch.n && (x.cefr === l || (l === 'B2' && !LEVELS.slice(0, 3).includes(x.cefr))))
            .map((x) => {
              const st = bookState(x, s);
              return h(`button.rb-chip.${st}`, { onclick: () => go(x.id), title: `${x.title ?? x.tab} · ${STATE_ZH[st]} · ${lvLabel(x)}` }, h(`span.rb-mark.${st}`), ` ${x.tab}`);
            }),
        ),
      ),
    ),
  );
  return [
    h('h3', '语法树'),
    h('p.small.muted', '点一条直接打开。圆点：实心 = 掌握，半个 = 在练，空心 = 还没考。'),
    h('div.rb-tree', head, ...rows),
  ];
}
const CH_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
/** 「我的语法」: the counts and up to four groups (突破试炼要补 / 最近答错 / 弱项 / 新点亮还没看过). */
function homeEls(s: GameState, go: (id: string) => void): HTMLElement[] {
  const c = bookCounts(s);
  const out: HTMLElement[] = [
    h('h3', '我的语法'),
    h('p.rb-intro', h('span.rb-mark.master'), ` 掌握 ${c.master} 条　`, h('span.rb-mark.practice'), ` 在练 ${c.practice} 条　`, h('span.rb-mark.todo'), ` 还没考 ${c.todo} 条。`, h('br'), `「掌握」= 至少答过 ${BOOK_CFG.masterN} 道、正确率够高。`),
  ];
  out.push(bandCard(s, go));
  const groups = homeGroups(s);
  // 语法补全 A: what the latest 突破试炼 listed to go back to, while not mastered yet.
  const trial = trialFixRows(s);
  if (trial)
    groups.unshift({
      head: '突破试炼要补',
      sub: `上次 ${trial.stage} 突破试炼（语法 ${trial.t.g[0]} / ${trial.t.g[1]}${trial.t.pass ? '，已过' : ''}）里还没掌握的。`,
      rows: trial.ids.map((id) => ({ id, note: '' })),
    });
  for (const g of groups) {
    out.push(
      h(
        'div.rb-card.rb-home-g',
        h('b', g.head),
        h('div.small.muted', g.sub),
        ...g.rows.map((r) => {
          const x = entryById(r.id);
          if (!x) return '';
          const st = bookState(x, s);
          return h('button.rb-home-row', { onclick: () => go(x.id) }, h(`span.rb-mark.${st}`, { title: STATE_ZH[st] }), h('span.rb-home-t', x.tab), h('span.small.muted', r.note), h('span.rb-home-go', '→'));
        }),
      ),
    );
  }
  if (!groups.length) out.push(h('div.rb-card', h('b', '还没有要你回头看的'), h('div', '答错的、答得差的、新开的语法会出现在这里。')));
  return out;
}

/** 一段语法全部掌握 (Lucas 2026-12-10 选 13): each band's 掌握 count, and the title and book colour it gives; a band not
 *  earned yet opens to the entries still missing. */
function bandCard(s: GameState, go: (id: string) => void): HTMLElement {
  return h(
    'div.rb-card.rb-bands',
    h('b', '一段全部掌握：称号和书的颜色'),
    h('div.small.muted', '一段的语法全部掌握，就拿这一段的称号，肩旁的书换成这一段的颜色。'),
    ...BAND_ORDER.map((st) => {
      const p = bandProgress(s, st);
      const head = [h(`span.rb-band-sw.${st}`), h('b', ` ${st}`), ` 掌握 ${p.master} / ${p.total}`];
      if (p.earned) return h('div.rb-band.got', ...head, h('span.rb-band-t', ` ✓ ${BAND_TITLE[st]}`));
      return h(
        'details.rb-band',
        h('summary', ...head, h('span.small.muted', ` · 还差 ${p.left.length} 条 →「${BAND_TITLE[st]}」，${BAND_COLOR_ZH[st]}的书`)),
        h(
          'div.rb-band-left',
          ...p.left.map((id) => {
            const x = entryById(id);
            if (!x) return '';
            const bs = bookState(x, s);
            return h('button.rb-home-row', { onclick: () => go(x.id) }, h(`span.rb-mark.${bs}`, { title: STATE_ZH[bs] }), h('span.rb-home-t', x.tab), h('span.rb-home-go', '→'));
          }),
        ),
      );
    }),
  );
}

function entryEls(e: Entry, s: GameState, go: (id: string) => void, posOf: (x: Entry) => string, practise: () => void): HTMLElement[] {
  const out: HTMLElement[] = [];
  const ch = CHAPTERS.find((c) => c.n === e.ch)!;
  const st = bookState(e, s);
  const stat = s.gram?.book?.[e.id];
  out.push(
    h('div.rb-crumb', `${ch.part} › ${CH_NUM[ch.n]} ${ch.title} › ${posOf(e).split('·')[1]}`),
    h(
      'h3',
      e.title,
      h('span.rb-lv', { title: '只是提示，现在就能看' }, `${e.cefr} · ${lvLabel(e)}`),
      h(`span.rb-lv.rb-st.${st}`, { title: stat ? `这条的题对 ${stat[0]} / ${stat[1]}` : '' }, h(`span.rb-mark.${st}`), ` ${STATE_ZH[st]}${stat ? ` · 对 ${stat[0]}/${stat[1]}` : ''}`),
    ),
  );
  const names = bookNames(e);
  if (names.length) out.push(h('div.rb-aka', `课本里叫：${names.join('、')}`));
  if (e.intro) out.push(h('p.rb-intro', e.intro));
  if (e.one) out.push(h('div.rb-one', e.one));
  if (e.why) out.push(h('div.rb-card.rb-why', h('b', '为什么'), h('div', e.why)));
  if (e.pic) out.push(h('div.rb-card.rb-pic', h('b', '形象地记'), h('div', e.pic)));
  const later = e.items.filter((it) => it.later);
  for (const it of e.items) if (!it.later) out.push(itemEl(it, go));
  if (later.length) out.push(h('details.rb-later', h('summary', `以后再看（${later.length} 条，少见一些或 B1 以后常见）`), ...later.map((it) => itemEl(it, go))));
  if (e.pit?.length) out.push(h('div.rb-card.rb-pit', h('b', '常见坑'), ...e.pit.map((p) => h('div', p))));
  const seen = s.gram?.boards ?? [];
  for (const b of boardsOf(e)) {
    const lv = b.lv !== undefined && b.lv !== e.lv ? ` · ${b.lv} 级起考` : '';
    out.push(h('details.rb-board', h('summary', pxIcon('sign'), `规则怪谈：${b.title}${lv}${seen.includes(b.sys) ? '（战斗里见过）' : ''}`), ...b.lines.map((l) => h('div', l))));
  }
  if (canPractice(e)) out.push(h('div.row.rb-practice', h('button.btn.primary', { onclick: practise }, pxIcon('word'), `练 ${PRACTICE_N} 道`), h('span.small.muted', '题从你见过的词里出，算进对错，不给奖励。')));
  const see = (e.see ?? []).map((id) => entryById(id)).filter((x): x is Entry => !!x);
  if (see.length) out.push(h('div.rb-see', h('span.small.muted', '相关：'), ...see.map((x) => h('button.btn.small.ghost', { onclick: () => go(x.id) }, `→ ${x.tab}（${posOf(x)}）`))));
  const all = allEntries();
  const i = all.indexOf(e);
  out.push(
    h(
      'div.row.rb-nav',
      i > 0 ? h('button.btn.small.ghost', { onclick: () => go(all[i - 1].id) }, `← ${all[i - 1].tab}`) : h('span'),
      i < all.length - 1 ? h('button.btn.small', { onclick: () => go(all[i + 1].id) }, `${all[i + 1].tab} →`) : h('span'),
    ),
  );
  return out;
}

/** 「练 5 道」 on the computer: the entry's own generators, graded by the game; each answer counts (no reward). */
function practiceEl(ctx: RulesCtx, e: Entry, back: () => void, again: () => void): HTMLElement {
  const s = ctx.state;
  const tasks = practiceTasks(s, e);
  if (!tasks.length) return h('div.rb-pr', h('h3', `${e.tab} · 练习`), h('p', '你见过的词里还没有合适的句子，多打几只怪再来。'), h('button.btn.small', { onclick: back }, '← 回到这一条'));
  let right = 0;
  return quizEl({
    tasks,
    label: (i, n) => `${e.tab} · 练习 ${i + 1} / ${n} · 算进对错，不给奖励`,
    backLabel: '← 回到这一条',
    back,
    onAnswer: (i, ok) => {
      if (ok) right++;
      notePractice(s, e, tasks[i], ok);
    },
    done: (box) => {
      ctx.persist();
      const st = bookState(e, s);
      box.append(
        h('h3', `${e.tab} · 练完了`),
        h('div.rb-one', `对 ${right} / ${tasks.length}。这条现在是「${STATE_ZH[st]}」。`),
        h('div.row', { style: 'gap:8px' }, h('button.btn.primary', { onclick: again }, '再来几道'), h('button.btn', { onclick: back }, '回到这一条')),
      );
    },
  });
}

interface QuizOpts {
  tasks: GramTask[];
  label: (i: number, n: number) => string;
  backLabel: string;
  back: () => void;
  onAnswer: (i: number, ok: boolean) => void;
  /** Draw the end screen into the (emptied) box. */
  done: (box: HTMLElement) => void;
}

/** One question at a time, graded by the game's own grader; Enter goes on. Shared by 练 5 道 and 阶段检测. */
function quizEl(o: QuizOpts): HTMLElement {
  const { tasks } = o;
  const box = h('div.rb-pr');
  let i = 0;
  const step = (): void => {
    box.replaceChildren();
    if (i >= tasks.length) return o.done(box);
    const t = tasks[i];
    const fb = h('div.rb-pr-fb');
    let done = false;
    const answer = (text: string) => {
      if (done) return;
      done = true;
      const v = gradeGram(t, text);
      o.onAnswer(i, v.ok);
      box.querySelectorAll<HTMLInputElement | HTMLButtonElement>('.rb-pr-in, .rb-pr-opts button, .rb-pr-row button').forEach((x) => (x.disabled = true));
      if (t.full) speak(t.full, true);
      const next = h('button.btn.primary', { onclick: () => ((i += 1), step()) }, i + 1 < tasks.length ? '下一题（Enter）' : '做完了（Enter）');
      fb.replaceChildren(
        h(`div.feedback.${v.ok ? 'ok' : 'no'}`, h('b', v.ok ? '✓ 对了' : `✗ 正确：${t.answer}`), !v.ok && text ? h('span', `  你写的：${text}`) : '', t.full && (v.ok || t.full !== t.answer) ? h('div', t.full) : '', t.zh ? h('div.small.muted', t.zh) : '', !v.ok && t.order && text.trim() ? h('div.note', wordDiffNote([t.answer, ...(t.alts ?? [])], text, t.order)) : '', !v.ok && t.rule ? h('div.note', t.rule) : ''),
        next,
      );
      next.focus();
    };
    box.append(h('div.small.muted', o.label(i, tasks.length)), h('p.rb-pr-q', t.prompt), t.passage ? h('div.rb-card', t.passage) : '', h('div.rb-pr-focus', t.focus));
    if (t.options) box.append(h('div.row.rb-pr-opts', { style: 'gap:6px;flex-wrap:wrap' }, ...t.options.map((x) => h('button.btn', { onclick: () => answer(x) }, x))));
    else {
      const input = h('input.rb-pr-in', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: '打出答案，Enter 提交' }) as HTMLInputElement;
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && input.value.trim()) {
          ev.preventDefault();
          ev.stopPropagation();
          answer(input.value);
        }
      });
      box.append(h('div.row.rb-pr-row', { style: 'gap:6px;align-items:center' }, input, h('button.btn', { onclick: () => input.value.trim() && answer(input.value) }, '写'), h('button.btn.ghost', { onclick: () => answer('') }, '不会')), umlautButtons(input, ['ä', 'ö', 'ü', 'ß']));
      window.setTimeout(() => input.focus(), 0);
    }
    box.append(fb, h('div.row', { style: 'margin-top:10px' }, h('button.btn.small.ghost', { onclick: o.back }, o.backLabel)));
  };
  step();
  return box;
}

/** One entry's essentials under a review answer (三档判分, 手机复习页教学评估 1): the one-liner, why, the items and the
 *  pitfalls, in the book's own style. Null when the entry does not exist. */
export function entryBrief(id: string): HTMLElement | null {
  const e = entryById(id);
  if (!e) return null;
  return h(
    'div.rules-board.rb-brief',
    h('h3', e.title),
    e.one ? h('div.rb-one', e.one) : '',
    e.why ? h('div.rb-card.rb-why', h('b', '为什么'), h('div', e.why)) : '',
    ...e.items.filter((it) => !it.later).map((it) => itemEl(it)),
    e.pit?.length ? h('div.rb-card.rb-pit', h('b', '常见坑'), ...e.pit.map((p) => h('div', p))) : '',
  );
}

function itemEl(it: Item, go?: (id: string) => void): HTMLElement {
  const el = h(it.fold ? 'details.rb-item' : 'div.rb-item');
  const head = h(it.fold ? 'summary.rb-head' : 'div.rb-head', h('b', it.head));
  if (it.rule) {
    const r = ruleById(it.rule);
    if (r) {
      const st = ruleStats(r);
      if (st.n >= 3) head.append(h('span.rb-stat', { title: '这个游戏词表里数出来的' }, `词表里 ${st.ok}/${st.n} 个是 ${r.art}`));
    }
  }
  el.append(head);
  if (it.mean) el.append(h('div.rb-mean', h('span.rb-mean-tag', '意思'), it.mean));
  if (it.body) el.append(h('div.rb-body', it.body));
  if (it.table) el.append(tableEl(it.table, go ? it.go : undefined, go, it.fold));
  if (it.ex?.length) el.append(h('div.rb-ex', ...it.ex.map(exEl)));
  if (it.exc) el.append(h('div.rb-exc', h('span.rb-exc-tag', '例外'), it.exc));
  return el;
}

function tableEl(rows: string[][], links?: string[], go?: (id: string) => void, list = false): HTMLElement {
  const [head, ...body] = rows;
  // 时态总览 (语法补全 9): the first cell of a linked row opens that entry. In a folded list (固定搭配总表) it is read aloud.
  const first = (c: string, k: number) => {
    const id = links?.[k];
    const x = id ? entryById(id) : undefined;
    if (x && go) return h('th', h('button.rb-cell.rb-go', { title: `打开「${x.tab}」`, onclick: () => go(x.id) }, `${c} →`));
    return list ? cellEl(c, 'th') : h('th', c);
  };
  return h(
    'table.rb-table',
    h('thead', h('tr', ...head.map((c) => h('th', c)))),
    h('tbody', ...body.map((r, k) => h('tr', ...r.map((c, i) => (i === 0 ? first(c, k) : cellEl(c)))))),
  );
}
const cellEl = (c: string, tag = 'td') => {
  const said = cellGerman(c);
  return h(tag, said ? h('button.rb-cell', { title: '点一下听读音', onclick: () => speak(said, true, 0.8) }, c) : c);
};

/** The German of a table cell, to be read aloud («auf + 四格» → «auf», «jdn./etw. bitten um + A» → «jemanden oder etwas
 *  bitten um»); '' = the cell is only Chinese, plain text. */
export function cellGerman(c: string): string {
  const de = c
    .replace(/ \+ [ADGN]$/, '')
    .replace('jdn./etw.', 'jemanden oder etwas')
    .replace('jdm.', 'jemandem')
    .replace(/（.*?）|\(.*?\)/g, ' ')
    .replace(/[\u3400-\u9fff、，。：；「」？！+·]+/g, ', ');
  return /[A-Za-zÀ-ÿ]/.test(de) ? de.replace(/(\s*,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '') : '';
}

/** "der Tag|天" → a play button saying «der Tag». Arrows and pluses are read part by part. */
function exEl(x: string): HTMLElement {
  const [de, zh] = x.split('|');
  const said = de.replace(/[←→=+]/g, ',').replace(/（.*?）/g, '');
  return h('button.rb-word', { title: '点一下听读音', onclick: () => speak(said, true, 0.8) }, h('span.rb-de', de), zh ? h('span.rb-zh', zh) : '');
}
