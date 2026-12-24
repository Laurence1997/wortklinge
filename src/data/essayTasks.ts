// 小作文的题目 (1.0.115, 游戏设计「小作文分文体、自己改一遍」): a situation, whom it is written to, du or Sie, the points to
// cover and a length, in the kinds of text the Goethe exams of each level ask for. From a note to the flatmate (25 words)
// to a letter to the editor (150). The points are what an answer is measured by, so each names one thing to say and
// nothing that gives the German away.

export type EssayKind = 'zettel' | 'nachricht' | 'mail' | 'forum' | 'beschwerde' | 'brief' | 'leserbrief' | 'rezension' | 'rede';

export const KIND_ZH: Record<EssayKind, string> = {
  zettel: '便条', nachricht: '短消息', mail: '邮件', forum: '论坛发言', beschwerde: '投诉信', brief: '正式信', leserbrief: '读者来信', rezension: '评论', rede: '讲话稿',
};

/** What is to be written: here and in the writing part of a 突破试炼. */
export interface EssayAsk {
  kind: EssayKind;
  /** How long the text should be, about. */
  words: number;
  /** Whom it is written to, with who that is: Lena（室友）. Absent for a forum. */
  who?: string;
  /** Sie or du; absent where neither is asked for. */
  formal?: boolean;
  zh: string;
  points: string[];
}

export interface EssayTask extends EssayAsk {
  id: string;
  /** The levels it is asked at. */
  from: number;
  to: number;
  /** Words of the same situations in the word list: the words to practise are drawn from their scenes. */
  topic: string[];
}

type Band = Pick<EssayTask, 'from' | 'to' | 'words'>;
const A1: Band = { from: 20, to: 30, words: 25 };
const A2: Band = { from: 31, to: 55, words: 40 };
const A2B: Band = { from: 56, to: 80, words: 60 };
const B1: Band = { from: 81, to: 100, words: 80 };
const B1B: Band = { from: 101, to: 120, words: 100 };
const B2: Band = { from: 121, to: 140, words: 120 };
const B2B: Band = { from: 141, to: 200, words: 150 };

type Row = [id: string, kind: EssayKind, who: string, zh: string, points: string[], topic: string[]];
const du = (b: Band, rows: Row[]): EssayTask[] => rows.map(([id, kind, who, zh, points, topic]) => ({ id, kind, ...b, who, formal: false, zh, points, topic }));
const sie = (b: Band, rows: Row[]): EssayTask[] => rows.map(([id, kind, who, zh, points, topic]) => ({ id, kind, ...b, who, formal: true, zh, points, topic }));
/** Forum: the question everybody is discussing. */
const forum = (b: Band, rows: Array<[id: string, question: string, points: string[], topic: string[]]>): EssayTask[] =>
  rows.map(([id, q, points, topic]) => ({ id, kind: 'forum', ...b, zh: `论坛在讨论：${q}`, points, topic }));

const OPINION = ['说出你的看法', '给两个理由', '讲一次你自己或身边人的经历'];
const ARGUE = ['说出你的看法', '说明理由', '举一个例子', '回应一条反对你的理由'];
const LETTER = ['提到那篇文章，说出你的看法', '说明理由', '举你自己或身边人的例子', '提一个建议'];

export const ESSAY_TASKS: EssayTask[] = [
  // 20–30: a note, a short message
  ...du(A1, [
    ['zettel-abend', 'zettel', 'Lena（室友）', '你今晚不在家，在桌上给室友 Lena 留一张便条。', ['你去哪里、去做什么', '你几点回来', '冰箱里有什么她可以吃'], ['Kühlschrank', 'kochen', 'Abend']],
    ['markt', 'nachricht', 'Tom（朋友）', '周六你想去集市，约朋友 Tom 一起去。', ['几点、在哪里见面', '你想买什么', '问他有没有时间'], ['Markt', 'Gemüse', 'Rechnung']],
    ['zug-spaet', 'nachricht', 'Felix（朋友）', '你坐的火车晚点了，朋友 Felix 在车站等你。', ['你现在在哪里', '火车几点到', '请他在哪里等你'], ['Verspätung', 'Bahnhof', 'Zug']],
    ['party', 'nachricht', 'Mia（朋友）', 'Mia 周日过生日，请你去她家。回她一条消息。', ['谢谢她请你', '你几点来、和谁一起来', '你带什么，或者问她要带什么'], ['Geburtstag', 'besuchen', 'Wein']],
    ['einkauf', 'zettel', 'Paul（室友）', '今晚有客人来，可你还在上班。请室友 Paul 去超市买东西。', ['要买什么，至少三样', '几点以前要', '钱在哪里'], ['Supermarkt', 'bestellen', 'Obst']],
    ['besuch', 'nachricht', 'Anna（朋友）', '周末你坐火车去看朋友 Anna。', ['哪天、几点到', '你住几天', '问她能不能来车站接你'], ['abholen', 'Reise', 'Koffer']],
    ['essen', 'nachricht', 'Ben（同学）', '你想请同学 Ben 周五来家里吃饭。', ['几点来', '你做什么菜', '问他有什么不吃'], ['kochen', 'Rezept', 'Küche']],
  ]),
  ...sie(A1, [
    ['schluessel-weg', 'zettel', 'Frau Berger（房东）', '你的钥匙找不到了，进不了家门。给房东 Frau Berger 留一张便条。', ['发生了什么事', '你现在在哪里、怎么找你', '请她帮忙'], ['Schlüssel', 'Kühlschrank', 'Post']],
    ['kurs-fehlt', 'mail', 'Herr Vogt（德语老师）', '你今天不能去上德语课。给老师 Herr Vogt 写一封短邮件。', ['你为什么不能来', '问今天的作业是什么', '你什么时候再来上课'], ['Kurs', 'krank', 'Termin']],
    ['paket', 'zettel', 'Herr Kaiser（邻居）', '邻居 Herr Kaiser 替你收了一个包裹。给他留一张便条。', ['谢谢他', '你什么时候在家', '问他你今天晚上能不能过来拿'], ['Paket', 'Post', 'Kühlschrank']],
  ]),
  // 31–55: a short message, an e-mail
  ...sie(A2, [
    ['wohnung', 'mail', 'Frau Hoffmann（房东）', '你在网上看到一套小房子，想去看房。给房东 Frau Hoffmann 写邮件。', ['你是谁、做什么工作或学什么', '你为什么喜欢这套房子', '问什么时候可以看房'], ['Umzug', 'Wohnung', 'Heizung']],
    ['heizung', 'mail', 'Herr Krämer（物业）', '你家的暖气坏了。给物业的 Herr Krämer 写邮件。', ['什么坏了、从什么时候开始', '家里现在怎么样', '问什么时候有人来修，说你什么时候在家'], ['Heizung', 'Wohnung', 'reparieren']],
    ['krank', 'mail', 'Frau Kaya（上司）', '你生病了，不能去上班。给上司 Frau Kaya 写邮件。', ['你哪里不舒服、从什么时候开始', '医生说了什么', '你什么时候能再来上班'], ['Erkältung', 'Termin', 'krank']],
    ['termin', 'mail', 'Dr. Weiß 的诊所', '你在 Dr. Weiß 的诊所约好了时间，可那天去不了。给诊所写邮件。', ['你约的是哪天几点', '为什么来不了', '你想改到什么时候'], ['Termin', 'krank', 'Erkältung']],
    ['kurs', 'mail', '业余大学（Volkshochschule）', '你想在业余大学报一门课。写邮件去问。', ['你想上什么课、为什么', '问什么时候上课、多少钱', '再问一件你想知道的事'], ['Kurs', 'anmelden', 'Training']],
  ]),
  ...du(A2, [
    ['umzug', 'nachricht', 'Max（朋友）', '你下周六搬家，想请朋友 Max 帮忙。', ['几点开始、搬到哪里', '你需要他帮什么', '搬完以后你请他吃什么、做什么'], ['Umzug', 'Tisch', 'Wohnung']],
    ['gute-besserung', 'nachricht', 'Lukas（朋友）', '朋友 Lukas 感冒了，躺在家里。', ['问他现在怎么样', '给他两个建议', '你可以替他做什么'], ['Erkältung', 'krank', 'Termin']],
    ['tisch', 'nachricht', 'Nina（卖家）', '你在网上看到 Nina 卖一张二手桌子。给她发消息（二手买卖一般用 du）。', ['问桌子还在不在、有多大', '你想出多少钱', '你什么时候能来取'], ['Tisch', 'Rechnung', 'Paket']],
    ['kochen', 'mail', 'Clara（朋友）', '你上次做的菜很好吃，朋友 Clara 问你怎么做。', ['要买什么', '先做什么、再做什么', '配什么一起吃'], ['kochen', 'Rezept', 'Gemüse']],
  ]),
  // 56–80
  ...du(A2B, [
    ['urlaub', 'mail', 'Sarah（朋友）', '你正在度假，给朋友 Sarah 写邮件。', ['你在哪里、住得怎么样', '天气怎么样', '你昨天做了什么'], ['Urlaub', 'Hotel', 'Einzelzimmer']],
    ['reise', 'mail', 'Felix（朋友）', '你想和朋友 Felix 一起去旅行。', ['想去哪里、为什么', '怎么去、去几天', '问他有什么想法'], ['Reise', 'Urlaub', 'packen']],
    ['anmeldung', 'mail', 'Yue（朋友）', '朋友 Yue 下个月搬来德国，问你要办哪些手续。', ['先去哪里、带什么', '怎么开银行账户', '再给她一个你自己的建议'], ['anmelden', 'Behörde', 'Nebenkosten']],
    ['kindheit', 'mail', 'Nora（朋友）', '朋友 Nora 想知道你小时候最难忘的一个假期。', ['那时候你多大、去了哪里', '发生了什么', '为什么你现在还记得'], ['Kindheit', 'Urlaub', 'besuchen']],
    ['tausch', 'mail', 'Jule（同事）', '你下周要去看医生，想和同事 Jule 换一天班。', ['哪天、为什么', '你可以替她上哪天班', '谢谢她，请她什么时候以前回答'], ['Kollege', 'Termin', 'Kurs']],
  ]),
  ...sie(A2B, [
    ['hotel', 'mail', '酒店', '你想订酒店，先写邮件问清楚。', ['什么时候来、几个人、住几晚', '你想要什么样的房间', '问价格和早餐'], ['Hotel', 'Einzelzimmer', 'Urlaub']],
    ['rechnung', 'mail', '电话公司', '你这个月的手机账单比平时高很多。给电话公司写邮件。', ['你的合同是什么时候签的、平时付多少', '这次的账单哪里不对', '你希望他们怎么做'], ['Rechnung', 'sperren', 'Abteilung']],
    ['karte-weg', 'mail', '银行', '你的银行卡丢了。给银行写邮件。', ['什么时候、在哪里丢的', '你已经做了什么', '问新卡什么时候到、要多少钱'], ['sperren', 'Karte', 'Konto']],
    ['schuhe', 'mail', '网店', '你在网上买的鞋子，寄来的不对。给网店写邮件。', ['你订的是什么、哪天收到的', '哪里不对', '你想换货还是退钱'], ['Supermarkt', 'Paket', 'Rechnung']],
  ]),
  // 81–100: e-mails and a forum
  ...sie(B1, [
    ['praktikum', 'mail', 'Frau Albrecht（人事）', '你看到一则实习招聘。给人事 Frau Albrecht 写邮件申请。', ['在哪里看到的、你现在做什么或学什么', '你有什么经验、为什么想去这家公司', '你什么时候能开始，请她回复'], ['Kollege', 'Branche', 'Kurs']],
    ['besprechung', 'mail', 'Herr Hartmann（主管）', '你错过了今天上午的会。给主管 Herr Hartmann 写邮件。', ['道歉，说明原因', '你为这个会准备了什么', '建议另一个时间'], ['Konferenz', 'Kollege', 'besprechen']],
    ['feier', 'mail', 'Herr und Frau Sommer（邻居）', '你周六要在家办聚会，先给邻居 Herr und Frau Sommer 写封邮件。', ['什么时候、来多少人', '会吵到几点、你会注意什么', '请他们也来，或者告诉他们怎么找你'], ['Kühlschrank', 'Geburtstag', 'Laune']],
  ]),
  ...du(B1, [
    ['uebergabe', 'mail', 'Tobias（同事）', '你下周休假，工作要交给同事 Tobias。', ['哪些事还没做完', '先做哪一件、为什么', '有问题时他可以找谁'], ['aufteilen', 'Kollege', 'Konferenz']],
    ['podcast', 'mail', 'Julia（朋友）', '你最近很喜欢听一个播客，推荐给朋友 Julia。', ['它讲什么', '你为什么喜欢', '建议她从哪一集听起、什么时候听'], ['Aufzeichnung', 'Abwechslung', 'mehrmals']],
    ['streit', 'mail', 'Lea（朋友）', '你和朋友 Lea 吵了一架，想跟她和好。', ['当时你为什么生气', '为自己说过的话道歉', '提议什么时候见面、做什么'], ['enttäuschen', 'Laune', 'Wut']],
  ]),
  ...forum(B1, [
    ['homeoffice', '在家办公好，还是去办公室好？', OPINION, ['Kollege', 'Konferenz', 'aufteilen']],
    ['handy', '孩子几岁可以有自己的手机？', OPINION, ['Aufzeichnung', 'Kindheit', 'Regel']],
    ['zeitung', '现在还需要纸质报纸吗？', ['说出你的看法', '说一个好处、一个坏处', '讲讲你自己怎么看新闻'], ['bezeichnen', 'Aufzeichnung', 'mehrmals']],
    ['wg', '跟好朋友合租，是不是好主意？', OPINION, ['Nebenkosten', 'Laune', 'Wohnung']],
  ]),
  // 101–120
  ...sie(B1B, [
    ['antrag', 'brief', '主管部门', '你的申请被拒绝了，可你觉得不对。给主管部门写信。', ['你什么时候申请了什么、得到什么答复', '你为什么觉得这个决定不对', '你附上了什么、请他们做什么'], ['Behörde', 'abweisen', 'benachrichtigen']],
    ['internet', 'beschwerde', '网络公司', '你家断网一个星期了，打电话也没用。给网络公司写投诉信。', ['从什么时候开始、你已经试过什么', '这给你带来什么麻烦', '你要求他们做什么、到什么时候'], ['Server', 'Steuerung', 'Schwierigkeit']],
    ['ehrenamt', 'mail', '志愿者中心', '你想做志愿者。给志愿者中心写邮件。', ['你为什么想做', '你会什么、一周有几个小时', '你还想问什么'], ['Engagement', 'Tätigkeit', 'Hilfe']],
  ]),
  ...du(B1B, [
    ['jobwechsel', 'mail', 'Miriam（以前的同事）', '以前的同事 Miriam 想换工作，问你怎么看。', ['换工作有什么好处、什么风险', '你自己或朋友换工作的经历', '你建议她先做什么'], ['riskant', 'Kollege', 'Tätigkeit']],
    ['sprache', 'mail', 'Emil（朋友）', '朋友 Emil 想学中文，问你该怎么学。', ['你自己学外语时什么最有用', '你建议他每天做什么', '你可以怎么帮他'], ['Kurs', 'Engagement', 'mehrmals']],
  ]),
  ...forum(B1B, [
    ['zoo', '现在还应该有动物园吗？', ['说出你的看法', '给两个理由', '说说反对的人会怎么想'], ['Affe', 'Tiger', 'Regel']],
    ['fernbeziehung', '两个人住在不同的城市，感情能长久吗？', OPINION, ['verloben', 'enttäuschen', 'Verspätung']],
    ['auto', '住在城里，还需要自己的车吗？', ['说出你的看法', '说好处和坏处', '讲讲你自己平时怎么出门'], ['Verspätung', 'Transport', 'Regel']],
  ]),
  // 121–140: complaints, formal letters, a forum that wants an argument
  ...sie(B2, [
    ['baustelle', 'beschwerde', '市政府', '你家门口的工地每天早上六点就开工。给市政府写投诉信。', ['情况是什么、已经多久了', '对你和邻居有什么影响', '你已经做过什么、结果怎么样', '你要求什么、到什么时候'], ['Baustelle', 'Beschreibung', 'Behörde']],
    ['waschmaschine', 'beschwerde', '网店', '你在网上买的洗衣机用了两个星期就坏了，网店一直不回信。写投诉信。', ['买了什么、什么时候买的', '毛病在哪里', '你联系过他们几次、得到什么答复', '你要求什么，他们不答应你会怎么做'], ['Bearbeitung', 'reparieren', 'Rechnung']],
    ['theater', 'beschwerde', '剧院', '你买了票的演出临时取消，剧院只肯给代金券。给剧院写投诉信。', ['哪一场演出、你付了多少钱', '那天发生了什么', '为什么代金券对你没有用', '你要求什么'], ['absagen', 'Rechnung', 'ausspielen']],
    ['fitness', 'brief', '健身房', '你要搬到别的城市，想提前解除健身房的合同，可他们不同意。写信说明。', ['你的合同是什么时候签的', '你为什么要提前走', '你能给他们看什么证明', '请他们书面答复、到什么时候'], ['Training', 'Umzug', 'Regel']],
    ['miete', 'brief', 'Herr Krüger（房东）', '房东 Herr Krüger 要把房租一次涨三分之一。给他写信。', ['提到他的来信和涨的数目', '你为什么觉得太多', '你能接受多少', '请他答复、到什么时候'], ['Nebenkosten', 'Wohnung', 'Umzug']],
  ]),
  ...forum(B2, [
    ['wahlalter', '16 岁该不该有选举权？', ARGUE, ['Abgeordnete', 'demokratisch', 'Opposition']],
    ['plastik', '一次性塑料是不是应该全部禁掉？', ARGUE, ['gefährden', 'verhindern', 'Müll']],
    ['bargeld', '该不该取消现金？', ARGUE, ['Banker', 'sperren', 'Markt']],
    ['sprachkurs', '新来的移民是不是必须上语言课？', ARGUE, ['Integrität', 'Kurs', 'anmelden']],
  ]),
  // 141–200: a letter to the editor, a review, an argument with two sides
  ...sie(B2B, [
    ['jugend', 'leserbrief', '报社', '报纸上有篇文章说：现在的年轻人不关心政治。写一封读者来信。', LETTER, ['demokratisch', 'Abgeordnete', 'Engagement']],
    ['fliegen', 'leserbrief', '报社', '报纸上有篇文章说：机票太便宜，应该多收税。写一封读者来信。', LETTER, ['Urlaub', 'gefährden', 'Transport']],
    ['altstadt', 'leserbrief', '报社', '报纸上说：城里要拆一栋一百年的老楼，盖购物中心。写一封读者来信。', LETTER, ['Aufbau', 'Baracke', 'Markt']],
    ['archiv', 'brief', '档案馆', '你在查家里老人留下的一段往事。给档案馆写信。', ['你在找什么、为什么找', '你已经知道什么（名字、年份、地方）', '问怎么查、要什么证件、多少钱', '你什么时候可以过去'], ['Kindheit', 'Behörde', 'Aufzeichnung']],
    ['strafzettel', 'brief', '秩序局', '你收到一张停车罚单，可那天你的车根本不在那里。写信提出异议。', ['哪一张罚单、哪一天', '为什么不对', '你有什么证据', '你请求什么'], ['Kläger', 'Behörde', 'Einfahrt']],
    ['kulturfest', 'brief', '市政府', '你们社团想在市政厅的大厅里办一次文化活动。给市政府写信申请。', ['你们是谁、想办什么', '什么时候、来多少人', '为什么对大家有意义', '你们需要什么，请他们答复'], ['Engagement', 'harmonisch', 'Bearbeitung']],
  ]),
  ...forum(B2B, [
    ['museum', '博物馆该不该免费？', ARGUE, ['ausspielen', 'Jahrtausend', 'Kommune']],
    ['noten', '学校该不该取消分数？', ARGUE, ['fortgeschritten', 'Kurs', 'überspringen']],
    ['bussgeld', '超速的罚款该不该按收入来算？', ARGUE, ['Kläger', 'Regel', 'Einfahrt']],
    ['ki', '学生写作业能不能用 AI？', ARGUE, ['Android', 'fortgeschritten', 'Kurs']],
    ['viertage', '每周只工作四天，工资不变，行得通吗？', ARGUE, ['Kollege', 'Tätigkeit', 'Investor']],
  ]),
  { id: 'rezension', kind: 'rezension', ...B2B, zh: '给校报写一篇评论，介绍一本书或者一部电影。', points: ['它讲什么，别说出结局', '你觉得哪里好，举一个具体的地方', '哪里不够好', '你推荐给谁、为什么'], topic: ['Aufzeichnung', 'zärtlich', 'ausspielen'] },
  { id: 'mein-weg', kind: 'forum', ...B2B, zh: '一个刚开始学德语的人在论坛上问：真的学得会吗？把你自己走过的路写给他。', points: ['你是怎么开始的', '最难的是什么', '什么帮了你最多，举一个例子', '给他两条建议'], topic: ['Kurs', 'überspringen', 'Schwierigkeit'] },
  { id: 'abschied', kind: 'rede', ...B2B, who: '朋友们', formal: false, zh: '你要搬走了，在告别的晚上对朋友们讲几句话（对大家用 ihr）。', points: ['谢谢他们来', '讲一件你们一起经历的事', '你从他们身上学到了什么', '对他们说一句祝愿'], topic: ['Kindheit', 'Laune', 'Geburtstag'] },
];

export const ESSAY_BY_ID: Record<string, EssayTask> = Object.fromEntries(ESSAY_TASKS.map((t) => [t.id, t]));

/** 常用句: how such a text opens, what is said in it and how it ends. German | Chinese. */
type Phrase = [de: string, zh: string];
const OPEN_DU: Phrase[] = [['Liebe Anna, / Lieber Tom,', '亲爱的……（女 Liebe，男 Lieber；逗号后另起一行，小写开头）'], ['Hallo Tom,', '你好，……']];
const OPEN_SIE: Phrase[] = [['Sehr geehrte Frau Berger, / Sehr geehrter Herr Vogt,', '尊敬的……女士 / 先生（逗号后另起一行，小写开头）']];
const OPEN_ANY: Phrase[] = [['Sehr geehrte Damen und Herren,', '不知道谁来读信时这样开头']];
const END_DU: Phrase[] = [['Viele Grüße / Liebe Grüße', '结尾的问候，下一行写名字']];
const END_SIE: Phrase[] = [['Mit freundlichen Grüßen', '结尾的问候，下一行写全名']];

/** The phrases for one task: first the opening, last the greeting. */
export function phrasesFor(t: EssayTask): Phrase[] {
  const early = t.to <= 55;
  // No name to write to: the bank, the hotel.
  const noName = !!t.formal && !/^(Frau|Herr)/.test(t.who ?? '');
  const open = t.formal ? (noName ? OPEN_ANY : OPEN_SIE) : OPEN_DU;
  switch (t.kind) {
    case 'zettel':
    case 'nachricht':
      return [
        ...open,
        ...(t.formal
          ? ([['Vielen Dank für Ihre Hilfe!', '非常感谢您帮忙！'], ['Können Sie mich bitte anrufen?', '您能给我打个电话吗？']] as Phrase[])
          : ([['Hast du am Samstag Zeit?', '你周六有空吗？'], ['Kannst du mir bitte helfen?', '你能帮帮我吗？'], ['Bis später! / Bis Samstag!', '回头见！/ 周六见！']] as Phrase[])),
        ...(t.formal ? END_SIE : END_DU),
      ];
    case 'mail':
      if (t.formal)
        return [
          ...open,
          ...(early
            ? ([['Leider kann ich am Montag nicht kommen.', '可惜我周一来不了。'], ['Können Sie mir bitte sagen, wann …?', '您能告诉我什么时候……吗？'], ['Vielen Dank im Voraus.', '先谢谢您。']] as Phrase[])
            : ([['ich schreibe Ihnen, weil …', '我给您写信，是因为……（动词放最后）'], ['Könnten Sie mir bitte mitteilen, ob …?', '您能告诉我是不是……吗？'], ['Ich würde mich über eine Antwort freuen.', '盼望您的回复。']] as Phrase[])),
          ...END_SIE,
        ];
      return [
        ...open,
        ...(t.to <= 80
          ? ([['danke für deine E-Mail.', '谢谢你的邮件。'], ['Zuerst … Dann … Zum Schluss …', '先……然后……最后……（动词放第二位）'], ['Was meinst du?', '你觉得呢？'], ['Schreib mir bald!', '早点给我回信！']] as Phrase[])
          : ([['es tut mir leid, dass …', '对不起，我……（动词放最后）'], ['An deiner Stelle würde ich …', '我要是你，我会……'], ['Wie wäre es, wenn wir …?', '我们……怎么样？'], ['Ich freue mich auf deine Antwort.', '等你回信。']] as Phrase[])),
        ...END_DU,
      ];
    case 'forum':
      return t.to <= 120
        ? [
            ['Ich finde, dass …', '我觉得……（动词放最后）'],
            ['Meiner Meinung nach ist …', '依我看，……是……（动词放第二位）'],
            ['Ein Vorteil ist, dass … / Ein Nachteil ist, dass …', '一个好处 / 坏处是……'],
            ['Ich habe selbst erlebt, dass …', '我自己就经历过……'],
            ['Deshalb bin ich dafür / dagegen.', '所以我赞成 / 反对。'],
          ]
        : [
            ['Ich bin der Ansicht, dass …', '我认为……'],
            ['Dafür spricht vor allem, dass …', '最主要的理由是……'],
            ['Einerseits …, andererseits …', '一方面……，另一方面……'],
            ['Manche sagen, dass … Das stimmt zwar, aber …', '有人说……这话没错，可是……'],
            ['Aus diesen Gründen halte ich es für richtig, … zu …', '因此我认为……是对的'],
          ];
    case 'beschwerde':
      return [
        ...open,
        ['am 3. Mai habe ich bei Ihnen … gekauft.', '5 月 3 日我在你们那里买了……'],
        ['Leider musste ich feststellen, dass …', '可惜我发现……'],
        ['Trotz mehrerer Anrufe habe ich keine Antwort bekommen.', '我打了好几次电话，都没有得到答复。'],
        ['Ich bitte Sie deshalb, … bis zum 15. Juni zu …', '因此请您在 6 月 15 日以前……'],
        ['Sollte ich bis dahin nichts von Ihnen hören, …', '如果到那时还没有您的消息，……'],
        ...END_SIE,
      ];
    case 'brief':
      return [
        ...open,
        ['ich wende mich an Sie, weil …', '我写信给您，是因为……'],
        ['Wie Sie den Unterlagen entnehmen können, …', '从材料里您可以看到，……'],
        ['Ich wäre Ihnen dankbar, wenn Sie …', '如果您能……，我会很感激。'],
        ['Über eine baldige Antwort würde ich mich freuen.', '盼早日回复。'],
        ...END_SIE,
      ];
    case 'leserbrief':
      return [
        ...open,
        ['in Ihrem Artikel „…“ schreiben Sie, dass …', '你们在《……》这篇文章里写道，……'],
        ['Dem stimme ich nur zum Teil zu.', '这一点我只同意一部分。'],
        ['Dabei wird oft vergessen, dass …', '人们常常忘了，……'],
        ['Hinzu kommt, dass …', '再加上……'],
        ['Ich würde mir wünschen, dass …', '我希望……'],
        ...END_SIE,
      ];
    case 'rezension':
      return [
        ['Der Film handelt von … / Das Buch handelt von …', '这部电影 / 这本书讲的是……'],
        ['Im Mittelpunkt steht …', '主角是…… / 中心是……'],
        ['Besonders gut hat mir … gefallen.', '我特别喜欢……'],
        ['Weniger überzeugend fand ich …', '我觉得不太有说服力的是……'],
        ['Empfehlen kann ich das Buch allen, die …', '我把这本书推荐给所有……的人。'],
      ];
    case 'rede':
      return [
        ['Liebe Freunde,', '亲爱的朋友们：'],
        ['ich freue mich, dass ihr alle gekommen seid.', '很高兴你们都来了。'],
        ['Ich erinnere mich noch gut daran, wie …', '我还清楚地记得……'],
        ['Ohne euch hätte ich …', '没有你们，我……'],
        ['Ich wünsche euch, dass …', '我祝你们……'],
      ];
  }
}
