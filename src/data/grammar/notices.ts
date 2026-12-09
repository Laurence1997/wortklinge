// 告示怪 / 信件怪 (15 级, 游戏设计 十六 + Lucas 2026-11-25 「先框架和 5–10 篇样文」): a monster carrying a short
// notice or letter of its scene; its attack questions ask what the text says. One sample per field zone (regions 1–3), plus three per region 1–12 from data/wortschatz/aushaenge-1-12.tsv (1.0.36, NOTICES_112);
// six per B2 region 13–16 (NOTICES_B2) and per C1 region 17, 18, 20 (NOTICES_C1, 2026-12-09);
// the full set follows the 6000-word scenes. Written by Claude; goes through the auto-proofreading pipeline.

export interface NoticeQ {
  /** The question, in Chinese. */
  q: string;
  /** B2 articles: the German question's Chinese (shown after answering). */
  qZh?: string;
  options: string[];
  answer: string;
}

export interface Notice {
  id: string;
  zone: string;
  kind: 'notice' | 'letter' | 'article';
  /** B2 notices and letters (1.0): by region instead of zone; any field monster of that region may carry one. */
  region?: number;
  title: string;
  text: string;
  qs: NoticeQ[];
  /** 线索 (用德语解决问题, 2026-12-04): the field scene the text points to; once the monster is beaten the player looks
   *  for it on the map. The questions never ask for the place. */
  goal?: string;
}

import { NOTICES_112, NOTICES_B2, NOTICES_C1 } from './noticesB2-gen';
import { CLUES_MORE } from './cluesMore';

export const NOTICES: Notice[] = [
  {
    id: 'aschehof-feuer',
    zone: 'aschehof',
    kind: 'notice',
    title: 'Am Lagerfeuer',
    text: 'Liebe Gäste!\nDas Feuer brennt jeden Tag von 18 bis 23 Uhr.\nBitte kein Essen ins Feuer werfen.\nHolz liegt hinter dem Haus.',
    qs: [
      { q: '营火几点灭？', options: ['18 点', '23 点', '20 点'], answer: '23 点' },
      { q: '不能往火里扔什么？', options: ['木头', '吃的', '纸'], answer: '吃的' },
      { q: '木头在哪儿？', options: ['屋子后面', '火旁边', '门口'], answer: '屋子后面' },
    ],
  },
  {
    id: 'echogasse-brief',
    zone: 'echogasse',
    kind: 'letter',
    title: 'Ein Zettel an der Tür',
    text: 'Hallo Nachbar,\nich heiße Anna und wohne jetzt im zweiten Stock.\nAm Samstag feiere ich meinen Geburtstag. Es wird ein bisschen laut. Sorry!\nDu bist herzlich eingeladen.\nAnna',
    qs: [
      { q: 'Anna 住几楼？', options: ['一楼', '二楼', '三楼'], answer: '二楼' },
      { q: '星期六有什么事？', options: ['搬家', '过生日', '装修'], answer: '过生日' },
      { q: 'Anna 想让邻居做什么？', options: ['安静一点', '来参加', '帮忙搬东西'], answer: '来参加' },
    ],
  },
  {
    id: 'schilderstrasse-baustelle',
    zone: 'schilderstrasse',
    kind: 'notice',
    title: 'Baustelle',
    text: 'Achtung! Die Straße ist vom 3. bis 14. Mai gesperrt.\nFußgänger gehen bitte links über die Brücke.\nDer Bus fährt in dieser Zeit nicht.',
    qs: [
      { q: '路封到哪天？', options: ['5 月 3 日', '5 月 14 日', '4 月 14 日'], answer: '5 月 14 日' },
      { q: '行人怎么走？', options: ['从左边过桥', '从右边走', '坐公交'], answer: '从左边过桥' },
      { q: '这段时间公交车怎样？', options: ['照常开', '不开', '改晚上开'], answer: '不开' },
    ],
  },
  {
    id: 'gemuesegasse-angebot',
    zone: 'gemuesegasse',
    kind: 'notice',
    title: 'Angebot der Woche',
    text: 'Heute frisch: Tomaten 1 kg nur 2,50 €.\nÄpfel aus der Region: 3 kg für 4 €.\nKartoffeln sind leider aus.\nWir haben Montag bis Samstag offen.',
    qs: [
      { q: '一公斤番茄多少钱？', options: ['2.50 欧', '4 欧', '1 欧'], answer: '2.50 欧' },
      { q: '今天没有什么？', options: ['苹果', '土豆', '番茄'], answer: '土豆' },
      { q: '星期天开门吗？', options: ['开', '不开', '只开上午'], answer: '不开' },
    ],
  },
  {
    id: 'waagegasse-waage',
    zone: 'waagegasse',
    kind: 'notice',
    title: 'Die Waage',
    text: 'Bitte das Obst selbst wiegen.\nLegen Sie die Tüte auf die Waage und drücken Sie die Nummer.\nDann kleben Sie den Zettel auf die Tüte.\nDanke!',
    qs: [
      { q: '水果谁来称？', options: ['店员', '顾客自己', '收银员'], answer: '顾客自己' },
      { q: '称完要做什么？', options: ['把标签贴在袋子上', '直接付钱', '交给店员'], answer: '把标签贴在袋子上' },
    ],
  },
  {
    id: 'kornspeicher-brief',
    zone: 'kornspeicher',
    kind: 'letter',
    title: 'Eine Nachricht vom Bäcker',
    text: 'Lieber Kunde,\nunser Mehl kommt diese Woche erst am Donnerstag.\nBis dahin gibt es nur Brötchen, kein Brot.\nWir bitten um Verständnis.\nIhr Bäcker Konrad',
    qs: [
      { q: '面粉什么时候到？', options: ['星期二', '星期四', '星期六'], answer: '星期四' },
      { q: '在那之前有什么卖？', options: ['只有面包', '只有小面包', '什么都没有'], answer: '只有小面包' },
    ],
  },
  {
    id: 'bahnhofstrasse-fundbuero',
    zone: 'bahnhofstrasse',
    kind: 'notice',
    title: 'Fundbüro',
    text: 'Etwas verloren?\nDas Fundbüro ist im Bahnhof, Gleis 1, neben dem Kiosk.\nÖffnungszeiten: Mo–Fr 9–17 Uhr.\nBitte bringen Sie Ihren Ausweis mit.',
    qs: [
      { q: '失物招领处在哪儿？', options: ['1 站台报亭旁边', '售票处里面', '出口外面'], answer: '1 站台报亭旁边' },
      { q: '去的时候要带什么？', options: ['车票', '证件', '照片'], answer: '证件' },
      { q: '星期六开吗？', options: ['开', '不开', '只开上午'], answer: '不开' },
    ],
  },
  {
    id: 'fahrplanhalle-verspaetung',
    zone: 'fahrplanhalle',
    kind: 'notice',
    title: 'Information',
    text: 'Der Zug nach Hamburg hat heute 20 Minuten Verspätung.\nEr fährt von Gleis 5, nicht von Gleis 3.\nDer Zug nach Köln fällt leider aus.',
    qs: [
      { q: '去汉堡的车晚多久？', options: ['5 分钟', '20 分钟', '3 分钟'], answer: '20 分钟' },
      { q: '它从几站台开？', options: ['3 站台', '5 站台', '20 站台'], answer: '5 站台' },
      { q: '去科隆的车怎么了？', options: ['取消了', '提前了', '换站台了'], answer: '取消了' },
    ],
  },
  // 线索 (用德语解决问题, Lucas 2026-12-04): each text names a place on the map (`goal`). Beat the monster, then walk
  // there yourself and press 「📍 在这儿找」 (src/core/solve.ts). The questions never ask where.
  {
    id: 'clue-r2-oma', zone: 'kornspeicher', kind: 'letter', goal: 'r2-c6',
    title: 'Ein Brief von Oma',
    text: 'Lieber Leon,\nich habe ein Geschenk für dich versteckt.\nEs liegt im kalten Schlafzimmer, ganz am Ende vom Kornspeicher.\nViel Spaß beim Suchen!\nDeine Oma',
    qs: [
      { q: '这封信是谁写的？', options: ['奶奶', '妈妈', '邻居'], answer: '奶奶' },
      { q: '信是写给谁的？', options: ['Leon', 'Lena', '奶奶'], answer: 'Leon' },
      { q: '奶奶藏了什么？', options: ['一件礼物', '一把钥匙', '一些钱'], answer: '一件礼物' },
    ],
  },
  {
    id: 'clue-r2-tipp', zone: 'r2d', kind: 'notice', goal: 'r2-d6',
    title: 'Flohmarkt-Tipp',
    text: 'Flohmarkt-Tipp!\nDie besten Sachen gibt es nicht in der Mitte vom Platz.\nSie liegen am Ende vom Marktplatz, hinter dem Schild „Willkommen“.\nNur heute!',
    qs: [
      { q: '这张纸讲的是什么？', options: ['跳蚤市场的小提示', '一张罚单', '一份菜单'], answer: '跳蚤市场的小提示' },
      { q: '最好的东西不在哪儿？', options: ['广场中间', '欢迎牌后面', '广场尽头'], answer: '广场中间' },
      { q: '这条提示什么时候有效？', options: ['只有今天', '每个周末', '整个月'], answer: '只有今天' },
    ],
  },
  {
    id: 'clue-r2-schluessel', zone: 'r2e', kind: 'letter', goal: 'r2-e3',
    title: 'Ihr Schlüssel',
    text: 'Liebe Frau Hahn,\nIhr Schlüssel ist nicht weg!\nIch habe ihn gestern gefunden und an die Kasse vom alten Theater gelegt.\nDort ist er sicher.\nViele Grüße\nIhr Nachbar Herr Ott',
    qs: [
      { q: 'Hahn 太太丢了什么？', options: ['钥匙', '钱包', '手机'], answer: '钥匙' },
      { q: '东西是什么时候找到的？', options: ['昨天', '今天', '上个星期'], answer: '昨天' },
      { q: 'Ott 先生是 Hahn 太太的什么人？', options: ['邻居', '儿子', '同事'], answer: '邻居' },
    ],
  },
  {
    id: 'clue-r3-kita', zone: 'altstadt', kind: 'notice', goal: 'r3-b4',
    title: 'Liebe Eltern',
    text: 'Liebe Eltern,\nder Kindergarten ist im Moment leer.\nDie Spielsachen für das Sommerfest liegen aber noch im Kindergarten.\nBitte holt sie bis Freitag ab.\nDanke! Das Team',
    qs: [
      { q: '这张告示写给谁？', options: ['家长们', '孩子们', '老师们'], answer: '家长们' },
      { q: '要去拿什么东西？', options: ['夏日节的玩具', '孩子的衣服', '书包'], answer: '夏日节的玩具' },
      { q: '最晚哪天去拿？', options: ['星期五', '星期一', '夏天'], answer: '星期五' },
    ],
  },
  {
    id: 'clue-r3-sonne', zone: 'r3d', kind: 'letter', goal: 'r3-d3',
    title: 'Für Max',
    text: 'Lieber Max,\nich warte nicht im Hotel. Da ist es so kalt!\nIch sitze am Fluss in der Sonne – da ist es auch im Winter warm.\nKomm einfach!\nLea',
    qs: [
      { q: 'Lea 为什么不在旅馆等？', options: ['旅馆太冷', '旅馆太贵', '旅馆关门了'], answer: '旅馆太冷' },
      { q: '现在是什么季节？', options: ['冬天', '夏天', '春天'], answer: '冬天' },
      { q: 'Lea 想让 Max 做什么？', options: ['直接过来', '打电话', '在旅馆等'], answer: '直接过来' },
    ],
  },
  {
    id: 'clue-r3-licht', zone: 'r3e', kind: 'notice', goal: 'r3-e7',
    title: 'An alle Reisenden',
    text: 'An alle, die auf den Zug warten:\nGegenüber vom Wartesaal ist eine Wohnung mit Licht.\nHerr Lenz hat Tee und Decken für Sie.\nKlingeln Sie einfach!',
    qs: [
      { q: '这张告示写给谁？', options: ['等车的人', '车站员工', 'Lenz 先生'], answer: '等车的人' },
      { q: 'Lenz 先生有什么？', options: ['茶和毯子', '车票和地图', '面包和水'], answer: '茶和毯子' },
      { q: '告示让大家怎么做？', options: ['直接按门铃', '先打电话', '写信'], answer: '直接按门铃' },
    ],
  },
  ...CLUES_MORE,
  ...NOTICES_112,
  ...NOTICES_B2,
  // C1 regions 17, 18, 20 (2026-12-09, data/wortschatz/aushaenge-c1.tsv): six each, by the map region.
  ...NOTICES_C1,
];

/** 文章群怪 (81 级, framework + one sample): a pack shares one short article; each monster asks one question on it. */
export const ARTICLES: Notice[] = [
  {
    id: 'artikel-fahrrad',
    zone: '*',
    kind: 'article',
    title: 'Immer mehr Menschen fahren Rad',
    text:
      'In vielen deutschen Städten fahren heute mehr Menschen mit dem Fahrrad als vor zehn Jahren. ' +
      'Der wichtigste Grund ist nicht das Wetter, sondern das Geld: Ein Fahrrad kostet wenig, und man braucht keinen Parkplatz. ' +
      'Viele Städte bauen deshalb neue Radwege. Kritiker sagen aber, dass die Wege oft zu schmal sind und dass es im Winter gefährlich ist. ' +
      'Trotzdem wollen die meisten Radfahrer nicht zurück zum Auto.',
    qs: [
      { q: '文章说骑车的人变多的最主要原因是什么？', options: ['天气好', '省钱', '更快'], answer: '省钱' },
      { q: '很多城市因此做了什么？', options: ['修新的自行车道', '建停车场', '降低车票价格'], answer: '修新的自行车道' },
      { q: '批评者说什么？', options: ['车道太窄、冬天危险', '自行车太贵', '骑车的人太少'], answer: '车道太窄、冬天危险' },
      { q: '大多数骑车的人怎么想？', options: ['想换回汽车', '不想回到开车', '想坐公交'], answer: '不想回到开车' },
    ],
  },
];
