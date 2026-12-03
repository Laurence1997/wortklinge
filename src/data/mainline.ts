// 学习主线 (1.0.29, Lucas 2026-12-03 九项按推荐; 游戏设计 十一「学习主线」, wortklinge-docs/学习主线/方案-2026-12-03.md).
// A1 = regions 1–3, one chapter per field (15 chapters), the tasks along the route order. A scene task asks for the
// 必会词 (Goethe A1 list words) of its scenes; a grammar task for right answers of one grammar point; the region boss
// and the A1 trial close the line. Task ids are stable: the save keys progress by them, so never renumber — add new
// ids instead. The last scene task of every chapter carries a short 章末对话 instead of the usual three 收尾 questions.
//
// Answers in a 章末对话 are checked on normalize()d text (lower case, ä → ae, ß → ss, punctuation gone): the patterns
// look for the chunk the line teaches, never for one exact sentence.

export type MainKind = 'scene' | 'gram' | 'boss' | 'trial';

export interface TalkLine {
  /** What the other person says (German) and its Chinese. */
  de: string;
  zh: string;
  /** What you should answer, in Chinese (the task). */
  ask: string;
  /** Any of these on the normalized answer counts. */
  ok: RegExp[];
  /** A model answer, shown after a miss. */
  model: string;
}

export interface MainTask {
  id: string;
  /** Chapter number (1–15 for A1). */
  ch: number;
  kind: MainKind;
  /** What you can do once it's done, in Chinese. */
  zh: string;
  /** One or two core chunks, shown under the title. */
  chunk?: string;
  /** scene: the scenes whose 必会词 count. */
  scenes?: string[];
  /** gram: the grammar keys counted (GramSys, 'stance:acc', 'stance:perfekt', 'conj', 'link'). */
  gram?: string[];
  /** gram: questions of it answered right that finish the task. */
  need?: number;
  /** gram: the level its questions start coming (shown while lower). */
  lv?: number;
  /** gram: the 告示牌 page to point at (rulesBoard key), when there is one. */
  rule?: string;
  /** boss: the save flag set by beating it. */
  flag?: string;
  /** boss: the level the boss is meant for. */
  bossLv?: number;
  /** The chapter-end talk (last scene task of a chapter). */
  talk?: { who: string; lines: TalkLine[] };
}

export interface MainChapter {
  ch: number;
  region: 1 | 2 | 3;
  zh: string;
}

export const MAIN_CHAPTERS: MainChapter[] = [
  { ch: 1, region: 1, zh: '回声巷 · 搬进来' },
  { ch: 2, region: 1, zh: '名牌街 · 我是谁' },
  { ch: 3, region: 1, zh: '灰烬公寓 · 邻居和数字' },
  { ch: 4, region: 1, zh: '夜校楼 · 最常用的小词' },
  { ch: 5, region: 1, zh: '职介所 · 爱好和工作' },
  { ch: 6, region: 2, zh: '菜摊街 · 吃和喝' },
  { ch: 7, region: 2, zh: '秤巷 · 买东西' },
  { ch: 8, region: 2, zh: '粮仓 · 超市和集市' },
  { ch: 9, region: 2, zh: '集市广场 · 咖啡馆' },
  { ch: 10, region: 2, zh: '公所街 · 周末和银行' },
  { ch: 11, region: 3, zh: '站前街 · 坐车' },
  { ch: 12, region: 3, zh: '老城路口 · 问路' },
  { ch: 13, region: 3, zh: '时刻表大厅 · 时间' },
  { ch: 14, region: 3, zh: '河岸 · 天气、旅行和看病' },
  { ch: 15, region: 3, zh: '候车楼 · 填表和大数字' },
];

/** Number words (normalized), for answers that must say a number in German. */
const NUM = '(?:null|ein|eins|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf|zwanzig|dreissig|vierzig|fuenfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend)';
const DAY = '(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)';
const MONTH = '(?:januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)';

export const MAIN_A1: MainTask[] = [
  // ---- 第 1 区 ----
  { id: 'a1-01', ch: 1, kind: 'scene', zh: '搬进新家：能说房间和家里有什么', chunk: 'Das ist mein Zimmer. / Wo ist die Küche?', scenes: ['r1-a1', 'r1-a2'] },
  { id: 'a1-02', ch: 1, kind: 'scene', zh: '地下室和厨房：能说家具和电器在哪儿', chunk: 'Der Kühlschrank ist in der Küche.', scenes: ['r1-a3'] },
  { id: 'a1-g01', ch: 1, kind: 'gram', zh: 'kein 还是 nicht：会说「没有」和「不」', chunk: 'Ich habe keine Zeit. / Das ist nicht mein Schlüssel.', gram: ['kein', 'nicht'], need: 5, lv: 5 },
  {
    id: 'a1-03', ch: 1, kind: 'scene', zh: '日常物品：能说东西的颜色、拿和放', chunk: 'Die Jacke ist schwarz. / Ich lege das Buch auf den Tisch.', scenes: ['r1-a4', 'r1-a5', 'r1-a6', 'r1-a7'],
    talk: {
      who: '楼里的邻居',
      lines: [
        { de: 'Hallo! Wohnen Sie hier?', zh: '你好！您住在这儿吗？', ask: '说：是的，我住在这儿（Ich wohne …）。', ok: [/\bich wohne\b/], model: 'Ja, ich wohne hier.' },
        { de: 'Ist die Wohnung groß?', zh: '房子大吗？', ask: '说：不大，但是很安静。', ok: [/\bruhig\b/], model: 'Nein, sie ist nicht groß, aber ruhig.' },
        { de: 'Haben Sie schon einen Schrank?', zh: '您已经有柜子了吗？', ask: '说：没有，我还没有柜子。', ok: [/\bkeinen schrank\b/], model: 'Nein, ich habe noch keinen Schrank.' },
      ],
    },
  },
  { id: 'a1-04', ch: 2, kind: 'scene', zh: '门铃：能跟新邻居打招呼、说自己叫什么', chunk: 'Ich heiße … / Entschuldigung!', scenes: ['r1-b1'] },
  { id: 'a1-05', ch: 2, kind: 'scene', zh: '医学生：能说自己学什么、家里人做什么', chunk: 'Ich studiere Medizin. / Mein Vater ist Lehrer.', scenes: ['r1-b2'] },
  { id: 'a1-06', ch: 2, kind: 'scene', zh: '家庭照片：能介绍家人', chunk: 'Das ist meine Mutter. / Ich habe einen Bruder.', scenes: ['r1-b3'] },
  { id: 'a1-g02', ch: 2, kind: 'gram', zh: '我的、你的：mein / dein 的词尾', chunk: 'Das ist mein Bruder. / Wie heißt deine Schwester?', gram: ['mein'], need: 5, lv: 6 },
  {
    id: 'a1-07', ch: 2, kind: 'scene', zh: '去登记：能报姓名、拼写、说地址，会道歉', chunk: 'Wie schreibt man das? / Es tut mir leid.', scenes: ['r1-b4', 'r1-b5', 'r1-b6'],
    talk: {
      who: '登记处的职员',
      lines: [
        { de: 'Wie heißen Sie?', zh: '您叫什么名字？', ask: '用 Ich heiße … 说你的名字。', ok: [/\b(ich heisse|mein name ist)\s+\S+/], model: 'Ich heiße Lin.' },
        { de: 'Wie schreibt man das?', zh: '这个怎么写？', ask: '把名字一个字母一个字母拼出来，用空格或横线隔开（比如 L-I-N）。', ok: [/^(?:[a-z] )+[a-z]$/], model: 'L - I - N' },
        { de: 'Und wo wohnen Sie?', zh: '那您住在哪儿？', ask: '说你住在哪儿（Ich wohne in …）。', ok: [/\bich wohne\b/], model: 'Ich wohne in Berlin.' },
      ],
    },
  },
  { id: 'a1-08', ch: 3, kind: 'scene', zh: '邻居之间：能说喜欢谁、认识谁、请人来玩', chunk: 'Ich mag dich. / Wir lernen uns kennen.', scenes: ['r1-c1', 'r1-c2', 'r1-c3'] },
  { id: 'a1-09', ch: 3, kind: 'scene', zh: '夜里的声音：能说认识、见面', chunk: 'Kennst du ihn? / Wir treffen uns morgen.', scenes: ['r1-c4'] },
  {
    id: 'a1-10', ch: 3, kind: 'scene', zh: '会数到 100、会说第几', chunk: 'Ich bin dreiundzwanzig Jahre alt. / die zweite Tür', scenes: ['r1-c5', 'r1-c6', 'r1-c7'],
    talk: {
      who: '楼梯间的小孩',
      lines: [
        { de: 'Wie alt bist du?', zh: '你几岁？', ask: '说你多大，数字用德语写（比如 dreiundzwanzig）。', ok: [new RegExp(`\\bich bin\\b.*\\b\\w*${NUM}\\w*\\b`)], model: 'Ich bin dreiundzwanzig Jahre alt.' },
        { de: 'Welche Tür ist deine?', zh: '哪扇门是你家的？', ask: '说：第二扇门。', ok: [/\bzweite\b/], model: 'Die zweite Tür.' },
        { de: 'Wie ist deine Telefonnummer?', zh: '你的电话号码是多少？', ask: '用德语说出三个数字（比如 null eins sieben）。', ok: [new RegExp(`\\b${NUM}\\s+${NUM}\\s+${NUM}\\b`)], model: 'Null eins sieben drei.' },
      ],
    },
  },
  { id: 'a1-11', ch: 4, kind: 'scene', zh: '小词：能问在哪儿、为什么、什么时候', chunk: 'Wo ist …? / Warum? / Wann?', scenes: ['r1-d1'] },
  { id: 'a1-12', ch: 4, kind: 'scene', zh: '最常用的动词：有、做、问', chunk: 'Ich habe Zeit. / Was machst du?', scenes: ['r1-d2'] },
  { id: 'a1-g03', ch: 4, kind: 'gram', zh: '动词变位：ich wohne, du wohnst, er wohnt', chunk: 'Du wohnst hier. / Er nimmt den Bus.', gram: ['conj'], need: 5, lv: 6 },
  { id: 'a1-13', ch: 4, kind: 'scene', zh: '能说想要、需要、在找', chunk: 'Ich brauche … / Ich suche …', scenes: ['r1-d3'] },
  { id: 'a1-14', ch: 4, kind: 'scene', zh: '能说必须、应该、听不懂', chunk: 'Ich muss … / Ich verstehe das nicht.', scenes: ['r1-d4'] },
  { id: 'a1-15', ch: 4, kind: 'scene', zh: '能说会、去、看见', chunk: 'Kann ich …? / Wir gehen nach Hause.', scenes: ['r1-d5'] },
  { id: 'a1-g04', ch: 4, kind: 'gram', zh: '情态动词：真正的动词放句尾', chunk: 'Ich muss heute arbeiten. / Kannst du kommen?', gram: ['modal'], need: 5, lv: 8 },
  { id: 'a1-16', ch: 4, kind: 'scene', zh: '等车的老妇：能帮忙、等人、说话', chunk: 'Kann ich Ihnen helfen? / Ich warte auf den Bus.', scenes: ['r1-d6'] },
  {
    id: 'a1-17', ch: 4, kind: 'scene', zh: '电话和网络：能打电话、发照片', chunk: 'Ich rufe dich an. / Ich schicke dir ein Foto.', scenes: ['r1-d7', 'r1-d8'],
    talk: {
      who: '电话那头',
      lines: [
        { de: 'Hallo? Wer ist da?', zh: '喂？哪位？', ask: '说：我是……（Hier ist … / Ich bin …）。', ok: [/\b(hier ist|ich bin|hier spricht)\s+\S+/], model: 'Hier ist Lin.' },
        { de: 'Kannst du heute kommen?', zh: '你今天能来吗？', ask: '说：不行，我今天必须工作。', ok: [/\bmuss\b.*\barbeiten\b/], model: 'Nein, ich muss heute arbeiten.' },
        { de: 'Schade. Schickst du mir ein Foto?', zh: '可惜。你给我发张照片吗？', ask: '说：好，我给你发一张照片。', ok: [/\bschicke\b.*\bfoto\b/], model: 'Ja, ich schicke dir ein Foto.' },
      ],
    },
  },
  { id: 'a1-18', ch: 5, kind: 'scene', zh: '爱好：能说喜欢听什么、玩什么', chunk: 'Ich spiele gern Karten. / Ich höre Musik.', scenes: ['r1-e1', 'r1-e2'] },
  { id: 'a1-19', ch: 5, kind: 'scene', zh: '工作和课：能说在哪儿工作、上什么课', chunk: 'Ich arbeite im Büro. / Ich mache einen Kurs.', scenes: ['r1-e3', 'r1-e4', 'r1-e5'] },
  {
    id: 'a1-20', ch: 5, kind: 'scene', zh: '每天的计划：能说多久做一次、喜不喜欢', chunk: 'Ich lerne oft am Abend. / Das gefällt mir.', scenes: ['r1-e6', 'r1-e7', 'r1-e8'],
    talk: {
      who: '职介所的顾问',
      lines: [
        { de: 'Was sind Sie von Beruf?', zh: '您是做什么的？', ask: '说你的职业或身份（Ich bin … / Ich arbeite als …）。', ok: [/\bich bin\s+\S+/, /\bich arbeite\b/, /\bich studiere\b/], model: 'Ich bin Student.' },
        { de: 'Wo arbeiten Sie?', zh: '您在哪儿工作？', ask: '说：我在办公室工作。', ok: [/\bich arbeite\b/], model: 'Ich arbeite im Büro.' },
        { de: 'Was machen Sie gern in der Freizeit?', zh: '您业余时间喜欢做什么？', ask: '说你喜欢做什么（Ich … gern …）。', ok: [/\bgerne?\b/], model: 'Ich lese gern.' },
      ],
    },
  },
  { id: 'a1-b1', ch: 5, kind: 'boss', zh: '打败第 1 区首领「无名的邻居」', flag: 'bossKills', bossLv: 8 },
  // ---- 第 2 区 ----
  { id: 'a1-21', ch: 6, kind: 'scene', zh: '面包房：能说吃的喝的、好不好吃', chunk: 'Das schmeckt gut. / Ein Wasser, bitte.', scenes: ['r2-a1', 'r2-a2', 'r2-a3'] },
  { id: 'a1-g05', ch: 6, kind: 'gram', zh: '第四格：Ich möchte einen Kaffee', chunk: 'Ich nehme den Käse. / Ich möchte einen Tee.', gram: ['stance:acc'], need: 5, lv: 7 },
  {
    id: 'a1-22', ch: 6, kind: 'scene', zh: '做饭：能说肉、鱼、水果', chunk: 'Ich koche heute Fisch. / Ich esse gern Obst.', scenes: ['r2-a4', 'r2-a5', 'r2-a6'],
    talk: {
      who: '面包房的店员',
      lines: [
        { de: 'Guten Tag! Was möchten Sie?', zh: '您好！您要什么？', ask: '说：我想要一个面包（Ich möchte … / Ich hätte gern …）。', ok: [/\b(ich moechte|ich haette gern|ich nehme)\b.*\b(ein|einen|eine)\s+\S+/], model: 'Ich möchte ein Brot, bitte.' },
        { de: 'Möchten Sie auch etwas trinken?', zh: '您还要喝点什么吗？', ask: '说：要，一杯咖啡，谢谢。', ok: [/\b(kaffee|tee|wasser|saft|milch)\b/], model: 'Ja, einen Kaffee, bitte.' },
        { de: 'Und? Schmeckt es?', zh: '怎么样？好吃吗？', ask: '说：很好吃！', ok: [/\bschmeckt\b.*\b(gut|lecker)\b/], model: 'Ja, es schmeckt sehr gut.' },
      ],
    },
  },
  { id: 'a1-23', ch: 7, kind: 'scene', zh: '买东西：能问价格、说太贵、要发票', chunk: 'Was kostet das? / Das ist zu teuer.', scenes: ['r2-b1', 'r2-b2', 'r2-b3', 'r2-b4'] },
  { id: 'a1-g06', ch: 7, kind: 'gram', zh: 'mir / dir：Das gefällt mir', chunk: 'Das gefällt mir. / Kann ich dir helfen?', gram: ['datPron'], need: 5, lv: 15 },
  {
    id: 'a1-24', ch: 7, kind: 'scene', zh: '收银台：能付钱、问开门时间', chunk: 'Ich zahle bar. / Mit Karte, bitte.', scenes: ['r2-b5', 'r2-b6'],
    talk: {
      who: '收银员',
      lines: [
        { de: 'Das macht zwölf Euro.', zh: '一共十二欧。', ask: '问：能用卡付吗？', ok: [/\bkarte\b/], model: 'Kann ich mit Karte zahlen?' },
        { de: 'Nein, leider nur bar.', zh: '不行，只收现金。', ask: '说：好，那我付现金。', ok: [/\bbar\b/], model: 'Gut, dann zahle ich bar.' },
        { de: 'Brauchen Sie die Rechnung?', zh: '您要收据吗？', ask: '说：要，请给我收据。', ok: [/\brechnung\b/], model: 'Ja, die Rechnung, bitte.' },
      ],
    },
  },
  {
    id: 'a1-25', ch: 8, kind: 'scene', zh: '超市和集市：能说买几瓶、价钱、要去哪儿', chunk: 'Eine Flasche Wasser, bitte. / Wohin gehst du?', scenes: ['r2-c1', 'r2-c2', 'r2-c3', 'r2-c4', 'r2-c5', 'r2-c6'],
    talk: {
      who: '超市的店员',
      lines: [
        { de: 'Was suchen Sie?', zh: '您在找什么？', ask: '说：我在找米（Ich suche …）。', ok: [/\bich suche\b/], model: 'Ich suche Reis.' },
        { de: 'Wie viele Flaschen möchten Sie?', zh: '您要几瓶？', ask: '说：两瓶，谢谢。', ok: [new RegExp(`\\b${NUM}\\b.*\\bflaschen?\\b|\\bflaschen?\\b`)], model: 'Zwei Flaschen, bitte.' },
        { de: 'Möchten Sie noch etwas?', zh: '您还要别的吗？', ask: '问：鸡蛋多少钱？', ok: [/\b(was|wie viel)\s+kostet\b|\b(was|wie viel)\s+kosten\b/], model: 'Was kosten die Eier?' },
      ],
    },
  },
  { id: 'a1-26', ch: 9, kind: 'scene', zh: '咖啡馆：能点单、聊家里人', chunk: 'Ich bestelle einen Kaffee. / Das ist mein Partner.', scenes: ['r2-d1', 'r2-d2', 'r2-d3', 'r2-d4'] },
  { id: 'a1-g07', ch: 9, kind: 'gram', zh: '礼貌地请人做事：Geben Sie mir bitte …', chunk: 'Geben Sie mir bitte das Brot. / Kommen Sie herein!', gram: ['imp'], need: 5, lv: 14 },
  {
    id: 'a1-27', ch: 9, kind: 'scene', zh: '欢迎牌：能欢迎客人、说长什么样', chunk: 'Herzlich willkommen! / Du siehst gut aus.', scenes: ['r2-d5', 'r2-d6'],
    talk: {
      who: '咖啡馆老板',
      lines: [
        { de: 'Herzlich willkommen! Kommen Sie herein.', zh: '欢迎欢迎！请进。', ask: '说：谢谢！', ok: [/\bdanke\b/], model: 'Danke schön!' },
        { de: 'Möchten Sie etwas bestellen?', zh: '您要点些什么吗？', ask: '说：我点一杯咖啡（Ich bestelle … / Ich möchte …）。', ok: [/\b(bestelle|moechte|nehme|haette gern)\b/], model: 'Ich bestelle einen Kaffee.' },
        { de: 'Wer ist das auf dem Foto?', zh: '照片上这位是谁？', ask: '说：那是我奶奶。', ok: [/\boma\b/], model: 'Das ist meine Oma.' },
      ],
    },
  },
  {
    id: 'a1-28', ch: 10, kind: 'scene', zh: '周末和银行：能说起床、跳舞、开账户', chunk: 'Ich stehe um sieben Uhr auf. / Ich möchte ein Konto eröffnen.', scenes: ['r2-e1', 'r2-e2', 'r2-e3', 'r2-e4', 'r2-e5', 'r2-e6'],
    talk: {
      who: '银行的职员',
      lines: [
        { de: 'Guten Tag. Wie kann ich Ihnen helfen?', zh: '您好，有什么可以帮您？', ask: '说：我想开一个账户。', ok: [/\bkonto\b/], model: 'Ich möchte ein Konto eröffnen.' },
        { de: 'Haben Sie Ihren Ausweis dabei?', zh: '您带证件了吗？', ask: '说：带了，这是我的证件。', ok: [/\bausweis\b/], model: 'Ja, hier ist mein Ausweis.' },
        { de: 'Gut. Haben Sie noch eine Frage?', zh: '好的。您还有问题吗？', ask: '问：这个账户要钱吗？（用 kosten）', ok: [/\bkostet\b|\bkosten\b/], model: 'Kostet das Konto etwas?' },
      ],
    },
  },
  { id: 'a1-b2', ch: 10, kind: 'boss', zh: '打败第 2 区首领「吞秤者」', flag: 'boss2Kills', bossLv: 18 },
  // ---- 第 3 区 ----
  { id: 'a1-29', ch: 11, kind: 'scene', zh: '火车站：能问车、买票', chunk: 'Wann fährt der nächste Zug nach …? / eine Fahrkarte', scenes: ['r3-a1', 'r3-a2', 'r3-a3'] },
  {
    id: 'a1-30', ch: 11, kind: 'scene', zh: '换乘：能说上车、下车、接人', chunk: 'Ich steige in Köln um. / Ich hole dich ab.', scenes: ['r3-a4', 'r3-a5', 'r3-a6', 'r3-a7', 'r3-a8'],
    talk: {
      who: '售票处',
      lines: [
        { de: 'Wohin möchten Sie fahren?', zh: '您要去哪儿？', ask: '说：我想去汉堡（nach …）。', ok: [/\bnach\s+\S+/], model: 'Ich möchte nach Hamburg fahren.' },
        { de: 'Hin und zurück?', zh: '往返吗？', ask: '说：只要单程（nur hin）。', ok: [/\bnur hin\b|\beinfach\b/], model: 'Nur hin, bitte.' },
        { de: 'Bitte schön. Noch eine Frage?', zh: '给您。还有问题吗？', ask: '问：下一班车什么时候开？', ok: [/\bwann\b.*\b(faehrt|kommt)\b/], model: 'Wann fährt der nächste Zug?' },
      ],
    },
  },
  { id: 'a1-g08', ch: 11, kind: 'gram', zh: '可分动词：Ich steige hier aus', chunk: 'Ich stehe um sieben auf. / Wo steigen wir um?', gram: ['sep'], need: 5, lv: 12 },
  { id: 'a1-31', ch: 12, kind: 'scene', zh: '问路：能说在哪儿、左右上下', chunk: 'Wo ist das Museum? / rechts, links, oben', scenes: ['r3-b1', 'r3-b2', 'r3-b3', 'r3-b4'] },
  {
    id: 'a1-32', ch: 12, kind: 'scene', zh: '指路：能说直走、拐弯、在中间', chunk: 'Gehen Sie geradeaus, dann links.', scenes: ['r3-b5', 'r3-b6', 'r3-b7'],
    talk: {
      who: '路口的行人',
      lines: [
        { de: 'Kann ich Ihnen helfen?', zh: '要帮忙吗？', ask: '问：博物馆在哪儿？', ok: [/\b(wo ist|wie komme ich)\b.*\bmuseum\b/], model: 'Wo ist das Museum?' },
        { de: 'Gehen Sie geradeaus und dann links.', zh: '一直往前走，然后左转。', ask: '复述一遍确认：直走，然后左转？', ok: [/\bgeradeaus\b.*\blinks\b/], model: 'Geradeaus und dann links?' },
        { de: 'Genau! Fahren Sie mit dem Bus?', zh: '对！您坐公交车吗？', ask: '说：是的，我坐公交车去。', ok: [/\bmit dem bus\b/], model: 'Ja, ich fahre mit dem Bus.' },
      ],
    },
  },
  { id: 'a1-g09', ch: 12, kind: 'gram', zh: 'mit / zu / für：介词后面的格是固定的', chunk: 'Ich fahre mit dem Bus zum Bahnhof. / Das ist für dich.', gram: ['prepDat', 'prepAcc'], need: 5, lv: 15 },
  { id: 'a1-33', ch: 13, kind: 'scene', zh: '能说星期、早上、中午', chunk: 'am Montag / am Wochenende', scenes: ['r3-c1'] },
  { id: 'a1-34', ch: 13, kind: 'scene', zh: '能说现在、然后、几月', chunk: 'Jetzt habe ich Zeit. / im Juli', scenes: ['r3-c2'] },
  { id: 'a1-35', ch: 13, kind: 'scene', zh: '能说节日、几点开始', chunk: 'Der Kurs fängt um neun an.', scenes: ['r3-c3'] },
  { id: 'a1-g10', ch: 13, kind: 'gram', zh: 'am / um / im：时间介词', chunk: 'am Montag, um acht Uhr, im Mai', gram: ['timePrep'], need: 5, lv: 10 },
  { id: 'a1-36', ch: 13, kind: 'scene', zh: '约时间：能说下周、生日、准时', chunk: 'Am Sonntag habe ich Geburtstag.', scenes: ['r3-c4', 'r3-c5'] },
  {
    id: 'a1-37', ch: 13, kind: 'scene', zh: '能说几点、要多久', chunk: 'Wie spät ist es? / Es dauert zwei Stunden.', scenes: ['r3-c6', 'r3-c7', 'r3-c8'],
    talk: {
      who: '诊所前台',
      lines: [
        { de: 'Wann haben Sie Zeit?', zh: '您什么时候有空？', ask: '说：星期一有空（am …）。', ok: [new RegExp(`\\bam ${DAY}\\b`)], model: 'Am Montag habe ich Zeit.' },
        { de: 'Um wie viel Uhr?', zh: '几点？', ask: '说：十点（um … Uhr）。', ok: [new RegExp(`\\bum\\s+\\w*${NUM}\\w*\\b|\\bum\\s+\\d+`)], model: 'Um zehn Uhr.' },
        { de: 'Gut. Wann ist Ihr Geburtstag?', zh: '好。您的生日是几月？', ask: '说你的生日在几月（im …）。', ok: [new RegExp(`\\bim ${MONTH}\\b`)], model: 'Mein Geburtstag ist im Mai.' },
      ],
    },
  },
  { id: 'a1-38', ch: 14, kind: 'scene', zh: '天气和度假：能说天气怎么样', chunk: 'Es regnet. / Wie ist das Wetter?', scenes: ['r3-d1', 'r3-d2'] },
  { id: 'a1-39', ch: 14, kind: 'scene', zh: '旅行：能订酒店、说去哪儿玩', chunk: 'Ich mache einen Ausflug. / Das Hotel ist im Dorf.', scenes: ['r3-d3'] },
  { id: 'a1-g11', ch: 14, kind: 'gram', zh: 'war / hatte：说过去的状态', chunk: 'Ich war krank. / Ich hatte keine Zeit.', gram: ['praetSein'], need: 5, lv: 21 },
  {
    id: 'a1-40', ch: 14, kind: 'scene', zh: '看病：能说哪里不舒服、约时间', chunk: 'Ich habe Kopfschmerzen. / Ich brauche einen Termin.', scenes: ['r3-d4', 'r3-d5', 'r3-d6', 'r3-d7'],
    talk: {
      who: '医生',
      lines: [
        { de: 'Was fehlt Ihnen?', zh: '您哪儿不舒服？', ask: '说：我头疼。', ok: [/\bkopfschmerzen\b/, /\bkopf\b.*\bweh\b/], model: 'Ich habe Kopfschmerzen.' },
        { de: 'Haben Sie auch Fieber?', zh: '您也发烧吗？', ask: '说：有，而且我很累。', ok: [/\bmuede\b/], model: 'Ja, und ich bin sehr müde.' },
        { de: 'Warum kommen Sie erst heute?', zh: '您怎么今天才来？', ask: '用 weil 说：因为我昨天没时间。', ok: [/\bweil\b.*\b(hatte|war)\b/], model: 'Weil ich gestern keine Zeit hatte.' },
      ],
    },
  },
  { id: 'a1-g12', ch: 14, kind: 'gram', zh: 'weil / dass：动词跑到句尾', chunk: 'Ich bleibe zu Hause, weil ich krank bin.', gram: ['link'], need: 5, lv: 23 },
  { id: 'a1-41', ch: 15, kind: 'scene', zh: '填表：能说出生日期、婚姻、家里人', chunk: 'Ich bin 1999 geboren. / Ich bin ledig.', scenes: ['r3-e1', 'r3-e2', 'r3-e3'] },
  { id: 'a1-g13', ch: 15, kind: 'gram', zh: '完成时：haben 还是 sein', chunk: 'Ich habe gegessen. / Ich bin gefahren.', gram: ['stance:perfekt'], need: 5, lv: 21 },
  {
    id: 'a1-42', ch: 15, kind: 'scene', zh: '大数字：能说公斤、公里、百分之几', chunk: 'zwei Kilo Äpfel / fünfzig Kilometer', scenes: ['r3-e4', 'r3-e5', 'r3-e6', 'r3-e7', 'r3-e8'],
    talk: {
      who: '候车楼的检票员',
      lines: [
        { de: 'Wann sind Sie geboren?', zh: '您哪年出生？', ask: '说你哪年出生（Ich bin … geboren，年份可以写数字）。', ok: [/\bich bin\b.*\bgeboren\b/], model: 'Ich bin 1999 geboren.' },
        { de: 'Sind Sie verheiratet?', zh: '您结婚了吗？', ask: '说：没有，我单身。', ok: [/\bledig\b/], model: 'Nein, ich bin ledig.' },
        { de: 'Wie viel Gepäck haben Sie?', zh: '您有多少行李？', ask: '说：二十公斤（数字用德语写）。', ok: [new RegExp(`\\b\\w*${NUM}\\w*\\s+kilo`)], model: 'Zwanzig Kilo.' },
      ],
    },
  },
  { id: 'a1-b3', ch: 15, kind: 'boss', zh: '打败第 3 区首领「晚点之王」', flag: 'boss3Kills', bossLv: 28 },
  { id: 'a1-t', ch: 15, kind: 'trial', zh: '通过 A1 突破试炼（主城考官）' },
];

/** Titles for finishing a region's chapters, and the whole A1 line (achievements ml1–ml3, mlA1). */
export const MAIN_REGION_TITLE: Record<1 | 2 | 3, string> = { 1: '新邻居', 2: '集市常客', 3: '会坐车的人' };
