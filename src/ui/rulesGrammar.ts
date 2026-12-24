// 告示牌「语法」栏 (Lucas 2026-12-03, 方案 wortklinge-docs/告示牌语法/方案-2026-12-03.md): cases, articles,
// pronouns and prepositions as pages to look up any time. Only for reading: the questions stay in 介词空, 介词秘境,
// 与格代词 and the 言石. `lv` is the level from which the game asks it (shown on the page, never a lock).
import type { Item, Page } from './rulesBoard';
import type { GramSys } from '../core/gram/task';
import { entryForSys } from './rulesBook';

export interface GramPage extends Page {
  /** The level from which battles ask this (GRAM_LV / PREP_LV / LINE_LV); shown as a tag, never a lock. */
  lv?: number;
}

const T = (rows: string[][]): Item['table'] => rows;

export const GRAMMAR_PAGES: GramPage[] = [
  {
    id: 'c0',
    tab: '先读这页',
    title: '四个格：谁、谁的、给谁、什么',
    intro: '德语的名词前面的冠词会跟着「格」变。格不用背定义，看它在句子里干什么：谁在做（第一格）、做给谁（第三格）、做什么（第四格）、谁的（第二格，口语少用）。决定格的只有两样：动词，和名词前面的介词。',
    items: [
      { head: '第一格 Nominativ：谁在做', body: '主语，还有 sein / werden / bleiben 后面的那个名词。', ex: ['Der Mann kommt.|那个男人来了。', 'Das ist der Chef.|这是老板。'] },
      { head: '第四格 Akkusativ：做什么、做谁', body: '大多数动词的宾语。只有阳性看得出来：der → den，ein → einen。', ex: ['Ich sehe den Mann.|我看见那个男人。', 'Ich habe einen Hund.|我有一只狗。'] },
      { head: '第三格 Dativ：给谁、对谁', body: '东西给到的那个人；helfen、gefallen 这类动词的对象；mit、bei、zu 这些介词后面。', ex: ['Ich gebe dem Mann das Buch.|我把书给那个男人。', 'Ich helfe dir.|我帮你。', 'mit dem Bus|坐公交'] },
      { head: '第二格 Genitiv：谁的', body: '书面语多，口语常用 von + 第三格代替。', ex: ['das Auto des Vaters|父亲的车', 'das Auto von meinem Vater|我父亲的车', 'Annas Auto|安娜的车'] },
      { head: '怎么判断', body: '① 名词前面有介词：格由介词定（看第七章「介词」）。② 没有介词：看动词。大多数动词要第四格；少数要第三格（看「这些动词后面的人用第三格」）；给东西类动词两个都要（看「给谁（第三格）什么（第四格）」）。③ 不带介词的时间说法用第四格：jeden Tag, nächsten Montag。' },
    ],
  },
  {
    id: 'c1',
    tab: '冠词表',
    title: '冠词变格表',
    intro: '只需要盯住两行：第四格只有阳性变（den / einen）；第三格全变（dem / der / dem / den）。kein、mein、dein、unser 的词尾和 ein 一样。',
    items: [
      {
        head: '定冠词 der / die / das',
        table: T([
          ['', '阳性', '阴性', '中性', '复数'],
          ['第一格', 'der', 'die', 'das', 'die'],
          ['第四格', 'den', 'die', 'das', 'die'],
          ['第三格', 'dem', 'der', 'dem', 'den (+n)'],
          ['第二格', 'des (+s)', 'der', 'des (+s)', 'der'],
        ]),
        ex: ['der Tisch → den Tisch → dem Tisch|桌子', 'die Tür → die Tür → der Tür|门', 'die Kinder → den Kindern|孩子们'],
      },
      {
        head: '不定冠词 ein / kein / mein',
        table: T([
          ['', '阳性', '阴性', '中性', '复数'],
          ['第一格', 'ein', 'eine', 'ein', 'keine'],
          ['第四格', 'einen', 'eine', 'ein', 'keine'],
          ['第三格', 'einem', 'einer', 'einem', 'keinen (+n)'],
          ['第二格', 'eines', 'einer', 'eines', 'keiner'],
        ]),
        ex: ['mit einem Freund|和一个朋友', 'mit meiner Mutter|和我妈妈', 'Ich habe keinen Hunger.|我不饿。'],
      },
      { head: '口诀：第三格看词尾 -m、-r、-m、-n', body: '阳性中性 -m（dem, einem, meinem），阴性 -r（der, einer, meiner），复数 -n，名词本身也加 -n（den Kindern, mit Freunden）。', exc: '已经以 -n 或 -s 结尾的复数不再加：den Frauen, den Autos。' },
      { head: '有些阳性名词自己也变：-(e)n', body: 'der Junge、der Kollege、der Student、der Herr、der Nachbar 这类阳性名词，除了第一格都加 -(e)n。', ex: ['Ich kenne den Jungen.|我认识那个男孩。', 'Ich spreche mit dem Kollegen.|我和同事说话。', 'Ich frage Herrn Müller.|我问米勒先生。'] },
    ],
  },
  {
    id: 'c2',
    tab: 'mich 和 mir',
    title: '人称代词：ich – mich – mir',
    lv: 15,
    intro: '最常用的第三格就是代词。mir / dir 比 dem / der 出现得还多，整行记住。',
    items: [
      {
        head: '代词表',
        table: T([
          ['第一格', 'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'sie / Sie'],
          ['第四格', 'mich', 'dich', 'ihn', 'sie', 'es', 'uns', 'euch', 'sie / Sie'],
          ['第三格', 'mir', 'dir', 'ihm', 'ihr', 'ihm', 'uns', 'euch', 'ihnen / Ihnen'],
        ]),
        ex: ['Er sieht mich.|他看见我。', 'Er hilft mir.|他帮我。', 'Ich rufe dich an.|我给你打电话。', 'Ich danke dir.|谢谢你。'],
      },
      { head: 'mich 还是 mir', body: '看动词要哪一格：sehen、fragen、besuchen、anrufen、lieben 要第四格 → mich / dich；helfen、danken、gefallen、antworten 要第三格 → mir / dir。介词也一样：für mich（四格），mit mir（三格）。自己洗自己这类说法见「反身代词」页。', ex: ['Das ist für mich.|这是给我的。', 'Komm mit mir!|跟我来！'] },
      { head: 'ihr 有两个', body: '第一格 ihr = 你们；第三格 ihr = 她（给她）。看动词：ihr 当主语时动词用 -t 形（ihr seid, ihr kommt）；前面已经有别的主语，ihr 就是「给她」。', ex: ['Ihr kommt zu spät.|你们迟到了。', 'Ich gebe ihr das Buch.|我把书给她。'] },
    ],
  },
  {
    id: 'c3',
    tab: '要第三格的动词',
    title: '这些动词后面的人用第三格',
    lv: 15,
    intro: '中文里「帮你」「谢谢你」「这个我喜欢」的「你」「我」，德语里是第三格。这批动词不多，常用的就下面这些。',
    items: [
      { head: '最常用', body: 'helfen 帮、danken 谢、gefallen 让…喜欢、gehören 属于、schmecken 好吃、passen 合适、antworten 回答、glauben 相信（某人）。', ex: ['Kann ich Ihnen helfen?|我能帮您吗？', 'Das gefällt mir.|我喜欢这个。', 'Das Buch gehört mir.|这本书是我的。', 'Schmeckt es dir?|好吃吗？', 'Passt Ihnen Montag?|周一您方便吗？'] },
      { head: '也常见', body: 'gratulieren 祝贺、fehlen 缺/想念、folgen 跟随、wehtun 疼、zuhören 听…说、vertrauen 信任、begegnen 遇到。', ex: ['Ich gratuliere dir!|祝贺你！', 'Du fehlst mir.|我想你。', 'Mir tut der Kopf weh.|我头疼。', 'Hör mir zu!|听我说！'] },
      { head: '固定说法：人用第三格，不做主语', body: '身体感觉和状态常这么说，记整句。', ex: ['Mir ist kalt.|我冷。', 'Mir ist schlecht.|我恶心。', 'Wie geht es dir?|你好吗？', 'Es tut mir leid.|对不起。', 'Das ist mir egal.|我无所谓。'] },
      { head: 'gefallen 别弄反', body: '喜欢的东西是主语，人是第三格：Das Kleid gefällt mir.（裙子让我喜欢）。说「我喜欢做」用 gern：Ich koche gern.', exc: 'mögen 正常：Ich mag das Kleid.（我是主语，裙子第四格）' },
    ],
  },
  {
    id: 'c4',
    tab: '给谁什么',
    title: '给谁（第三格）什么（第四格）',
    lv: 35,
    intro: 'geben、schenken、zeigen、bringen、schicken、erklären、sagen、empfehlen、leihen、kaufen：人用第三格，东西用第四格。',
    items: [
      { head: '两个名词：人在前，东西在后', ex: ['Ich gebe dem Kind den Ball.|我把球给孩子。', 'Er schenkt seiner Frau Blumen.|他送妻子花。', 'Können Sie mir den Weg zeigen?|您能给我指路吗？'] },
      { head: '代词比名词靠前', ex: ['Ich gebe ihm den Ball.|我把球给他。', 'Ich gebe ihn dem Kind.|我把它给孩子。'] },
      { head: '两个都是代词：第四格在前', body: 'es / ihn / sie 先，mir / dir / ihm 后。', ex: ['Ich gebe ihn ihm.|我把它给他。', 'Kannst du es mir erklären?|你能给我解释一下吗？'] },
    ],
  },
  {
    id: 'p1',
    tab: '三格介词',
    title: '永远接第三格：aus bei mit nach seit von zu',
    lv: 15,
    intro: '这七个后面不管什么情况都用第三格，最好整串背下来：aus – bei – mit – nach – seit – von – zu（再加 gegenüber）。',
    items: [
      { head: '每个是什么意思', body: 'aus 从…里出来 / 来自；bei 在…那里；mit 和 / 用 / 乘；nach 之后 / 去（城市国家）；seit 自从；von 从 / …的；zu 去（人、地点）。', ex: ['aus dem Haus|从房子里出来', 'bei meinen Eltern|在我父母家', 'mit dem Zug|坐火车', 'nach dem Essen|饭后', 'seit einem Jahr|一年以来', 'von der Arbeit|下班回来', 'zu meiner Freundin|去我女朋友那'] },
      { head: '常缩写', body: 'zu dem → zum，zu der → zur，bei dem → beim，von dem → vom。', ex: ['zum Bahnhof|去火车站', 'zur Post|去邮局', 'beim Arzt|在医生那', 'vom Markt|从市场来'] },
      { head: 'seit 不是「从」', body: 'seit 说从过去一直持续到现在，动词用现在时：Ich wohne seit zwei Jahren hier.（我在这住了两年了）。', exc: '从…开始（将来）用 ab：ab Montag。' },
    ],
  },
  {
    id: 'p2',
    tab: '四格介词',
    title: '永远接第四格：durch für gegen ohne um',
    lv: 15,
    intro: '五个：durch – für – gegen – ohne – um（再加 bis）。只有阳性看得出来：den / einen / meinen。',
    items: [
      { head: '每个是什么意思', body: 'durch 穿过 / 通过；für 为了 / 给；gegen 反对 / 撞上 / 大约（钟点）；ohne 没有；um 围绕 / 在（钟点）。', ex: ['durch den Park|穿过公园', 'für meinen Bruder|给我哥哥', 'gegen den Baum|撞到树上', 'ohne meinen Mann|不带我丈夫', 'um den Tisch|围着桌子', 'um acht Uhr|八点'] },
      { head: '代词也是第四格', ex: ['für dich|给你', 'ohne mich|没有我', 'gegen ihn|反对他'] },
      { head: 'bis 常不带冠词', body: 'bis 后面多半直接接时间、地名：bis Montag, bis morgen, bis Berlin。要带冠词时加 zu / in，格就跟 zu / in 走：bis zum Bahnhof（第三格）。', ex: ['Bis morgen!|明天见！', 'Ich fahre bis zum Bahnhof.|我坐到火车站。'] },
    ],
  },
  {
    id: 'p3',
    tab: '双向介词',
    title: '在哪里（第三格）还是去哪里（第四格）',
    lv: 32,
    intro: 'in、an、auf、über、unter、vor、hinter、neben、zwischen：问 Wo?（在哪里）用第三格，问 Wohin?（去哪里、放到哪里）用第四格。',
    items: [
      { head: 'Wo? 在哪里 → 第三格', ex: ['Ich bin in der Küche.|我在厨房。', 'Das Buch liegt auf dem Tisch.|书在桌上。', 'Das Bild hängt an der Wand.|画挂在墙上。'] },
      { head: 'Wohin? 去哪里 → 第四格', ex: ['Ich gehe in die Küche.|我去厨房。', 'Ich lege das Buch auf den Tisch.|我把书放到桌上。', 'Ich hänge das Bild an die Wand.|我把画挂到墙上。'] },
      { head: '放下 / 放着 两组动词', body: 'stellen / legen / setzen / hängen（放过去，动作）→ 第四格；stehen / liegen / sitzen / hängen（在那儿，状态）→ 第三格。', ex: ['Ich stelle die Flasche in den Kühlschrank.|我把瓶子放进冰箱。', 'Die Flasche steht im Kühlschrank.|瓶子在冰箱里。'] },
      { head: '在里面走动不算「去」', body: '动作在同一个地方里进行、没有换到别处，还是问 Wo? → 第三格。', ex: ['Wir laufen im Park.|我们在公园里跑步。', 'Wir laufen in den Park.|我们跑进公园。'] },
      { head: '常缩写', body: 'in dem → im，in das → ins，an dem → am，an das → ans。', ex: ['im Kino|在电影院', 'ins Kino|去电影院', 'am Fenster|在窗边'] },
    ],
  },
  {
    id: 'p4',
    tab: '时间和去处',
    title: 'am / um / im，zum / beim / vom',
    lv: 10,
    items: [
      { head: '时间', body: '星期、一天的时段、日期、周末：am；钟点：um；月份、季节：im。', ex: ['am Montag|周一', 'am Abend|晚上', 'um halb acht|七点半', 'im Mai|五月', 'im Winter|冬天'], exc: '夜里：in der Nacht。年份不加介词：2020（或 im Jahr 2020），不说 in 2020。' },
      { head: '去、在、从：人和店', body: '去：zu（zum Arzt, zur Bank）；在：bei（beim Arzt）；从：von（vom Arzt）。三个都是第三格。', ex: ['Ich gehe zum Arzt.|我去看医生。', 'Ich bin beim Arzt.|我在医生那。', 'Ich komme vom Arzt.|我从医生那回来。'] },
      { head: '去、在、从：城市和国家', body: '去：nach；在：in；从：aus。', ex: ['nach Berlin|去柏林', 'in Berlin|在柏林', 'aus China|来自中国'], exc: '带冠词的国家照双向介词：in die Schweiz / in der Schweiz / aus der Schweiz，in die USA。' },
      { head: '去、在、从：建筑和房间', body: '去：in + 第四格（ins Kino）；在：in + 第三格（im Kino）；从：aus（aus dem Kino）。', ex: ['ins Büro|去办公室', 'im Büro|在办公室', 'aus dem Büro|从办公室出来'], exc: '只说去那个地方、不强调进到里面，常用 zu：zum Bahnhof, zur Schule, zur Arbeit。' },
      { head: '回家和在家', body: '固定说法，不用冠词。', ex: ['nach Hause|回家', 'zu Hause|在家'] },
    ],
  },
  {
    id: 'p5',
    tab: '动词配介词',
    title: '常见动词配介词（连格一起记）',
    lv: 41,
    intro: '这类搭配没有道理可讲，整块记。双向介词在这里大多跟第四格（auf、über 几乎都是）。更多在介词秘境里练。',
    items: [
      { head: '+ 第四格', ex: ['warten auf + A|等', 'sich freuen auf + A|期待', 'sich freuen über + A|为…高兴', 'denken an + A|想到', 'sich interessieren für + A|对…感兴趣', 'sich kümmern um + A|照顾', 'sich ärgern über + A|生…的气', 'sprechen über + A|谈论', 'Lust haben auf + A|想要', 'sich erinnern an + A|记得', 'bitten um + A|请求'] },
      { head: '+ 第三格', ex: ['Angst haben vor + D|害怕', 'teilnehmen an + D|参加', 'sich treffen mit + D|和…见面', 'sprechen mit + D|和…说话', 'fragen nach + D|询问', 'träumen von + D|梦到', 'gehören zu + D|属于'] },
      { head: '问东西用 wo(r)+介词，问人用介词+wen/wem', body: 'Worauf wartest du?（等什么） / Auf wen wartest du?（等谁）。回答东西用 da(r)+介词：Ich warte darauf；回答人用介词+代词：Ich warte auf ihn。介词以元音开头才加 r：worauf, darüber；womit, dafür 不加。', ex: ['Worauf wartest du?|你在等什么？', 'Auf wen wartest du?|你在等谁？', 'Ich freue mich darauf.|我很期待。', 'Ich warte auf ihn.|我在等他。'] },
    ],
  },
  {
    id: 'p6',
    tab: '二格介词',
    title: 'wegen、trotz、während：后面用第二格',
    lv: 91,
    items: [
      {
        head: '最常用的六个',
        body: '书面用第二格。口语里 wegen、trotz、während、statt 后面也常听到第三格（wegen dem Regen）。',
        table: [
          ['介词', '意思', '后面是句子时换成'],
          ['wegen', '因为', 'weil'],
          ['trotz', '尽管', 'obwohl'],
          ['während', '在……期间', 'während'],
          ['statt · anstatt', '代替、而不是', 'statt … zu'],
          ['innerhalb', '在……之内', '—'],
          ['außerhalb', '在……之外', '—'],
        ],
        ex: [
          'Wegen des Regens bleiben wir zu Hause.|因为下雨，我们待在家里。',
          'Trotz der Kälte geht er schwimmen.|天这么冷，他还是去游泳。',
          'Während des Films darf man nicht telefonieren.|电影放映期间不能打电话。',
          'Statt eines Autos kaufe ich ein Fahrrad.|我不买汽车，买自行车。',
          'Innerhalb einer Woche bekommen Sie eine Antwort.|一周之内您会收到答复。',
          'Außerhalb der Öffnungszeiten ist niemand da.|营业时间以外没有人在。',
        ],
      },
      {
        head: '没有冠词时：innerhalb von zwei Wochen',
        body: '后面直接是数字，或者是不带冠词的复数，第二格看不出来，就改用 von + 第三格。',
        ex: ['Bitte antworten Sie innerhalb von zwei Wochen.|请在两周之内答复。', 'Innerhalb von drei Tagen war alles fertig.|三天之内全弄好了。'],
        exc: 'wegen 后面的名词不带冠词时，日常直接说：wegen Regen（因为下雨）。',
      },
      {
        head: '「因为我」：meinetwegen、wegen mir',
        body: '说「因为我、因为你」，书面用 meinetwegen、deinetwegen，口语说 wegen mir、wegen dir。',
        ex: ['Bist du nur wegen mir gekommen?|你是专门因为我才来的吗？'],
        exc: 'meinetwegen 还有一个意思，「我没意见」：Meinetwegen können wir gehen.（要走就走，我没意见。）',
      },
    ],
  },
];

/** 答错跳转: the 规律书 entry that explains this grammar system (every 规则怪谈 board has one). */
export function gramPageFor(sys: GramSys | undefined): string | null {
  return entryForSys(sys);
}
