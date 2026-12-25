// 语法补全 7 (Lucas 2026-12-10 选 7、8、9、A, 游戏设计「语法补全」): the twelve gaps the check against the whole of
// German grammar found. Example sentences show most of them too rarely (感知动词 4 sentences, subjectless passive 1), so
// each gets a hand-written bank: the prompt gives the Chinese meaning, the answer is unique, and the wrong options are
// wrong for a reason the entry teaches (never a synonym that would also be right: weil / wenn / obwohl are not offered
// next to da / falls / auch wenn). Every item hangs on the words it names in `keys` (w.de in the word list); the
// generator (src/core/gram/gaps.ts) asks it on those monsters, and like every grammar it is borrowed onto other
// monsters through the met words.

import { GAP2_BANKS, type Gap2Sys } from './gaps2';
import { GAP3_BANKS, type Gap3Sys } from './gaps3';
import { GAP4_BANKS, type Gap4Sys } from './gaps4';
import { GAP_MORE } from './more';

/** One question. With `focus` the answer fills its ___; without it the options are whole sentences and the Chinese is
 *  the big text. No `wrong` = typed (with `hint` after the prompt). */
export interface GapItem {
  keys: string[];
  zh: string;
  focus?: string;
  ans: string;
  wrong?: string[];
  hint?: string;
  /** Other accepted typed answers. */
  alts?: string[];
  /** Its own task line, where the bank's says something this item is not. */
  prompt?: string;
  /** Its own reason, where the bank's rule does not explain this item. */
  why?: string;
}

export interface GapBank {
  /** Opening level (GRAM_LV). */
  lv: number;
  prompt: string;
  /** One line shown after a wrong answer. */
  rule: string;
  items: GapItem[];
}

export type GapSys =
  | 'gerade'
  | 'measure'
  | 'subConj'
  | 'condV1'
  | 'brauchenZu'
  | 'postPrep'
  | 'perceive'
  | 'quantAdj'
  | 'passImp'
  | 'k2Strong'
  | 'zuPerf'
  | 'partPhrase'
  | Gap2Sys
  | Gap3Sys
  | Gap4Sys;

/** 正在 / 刚做完 / 马上: one verb, three sentences; each item asks one of the first two. */
const GERADE: Array<[string[], string, string, string, string, string]> = [
  // keys, 正在 (zh), 刚做完 (zh), present + gerade, perfect + gerade, present + gleich
  [['kochen'], '我正在做饭。', '我刚做完饭。', 'Ich koche gerade.', 'Ich habe gerade gekocht.', 'Ich koche gleich.'],
  [['essen'], '我们正在吃饭。', '我们刚吃过饭。', 'Wir essen gerade.', 'Wir haben gerade gegessen.', 'Wir essen gleich.'],
  [['duschen'], '他正在洗澡。', '他刚洗完澡。', 'Er duscht gerade.', 'Er hat gerade geduscht.', 'Er duscht gleich.'],
  [['telefonieren'], '她正在打电话。', '她刚打完电话。', 'Sie telefoniert gerade.', 'Sie hat gerade telefoniert.', 'Sie telefoniert gleich.'],
  [['regnen'], '外面正在下雨。', '刚下过雨。', 'Es regnet gerade.', 'Es hat gerade geregnet.', 'Es regnet gleich.'],
  [['ankommen', 'Zug'], '火车正在进站。', '火车刚到。', 'Der Zug kommt gerade an.', 'Der Zug ist gerade angekommen.', 'Der Zug kommt gleich an.'],
  [['einkaufen'], '我正在买东西。', '我刚买完东西。', 'Ich kaufe gerade ein.', 'Ich habe gerade eingekauft.', 'Ich kaufe gleich ein.'],
  [['aufräumen'], '我们正在收拾屋子。', '我们刚收拾完屋子。', 'Wir räumen gerade auf.', 'Wir haben gerade aufgeräumt.', 'Wir räumen gleich auf.'],
  [['schreiben', 'E-Mail'], '我正在写一封邮件。', '我刚写完一封邮件。', 'Ich schreibe gerade eine E-Mail.', 'Ich habe gerade eine E-Mail geschrieben.', 'Ich schreibe gleich eine E-Mail.'],
  [['fernsehen'], '孩子们正在看电视。', '孩子们刚看完电视。', 'Die Kinder sehen gerade fern.', 'Die Kinder haben gerade ferngesehen.', 'Die Kinder sehen gleich fern.'],
];

export const GAP_BANKS: Record<GapSys, GapBank> = {
  // A1–B1 考纲对照 1 (Lucas 2026-12-10)
  ...GAP2_BANKS,
  // 考纲对照 第二版 7、8 (Lucas 2026-12-10)
  ...GAP3_BANKS,
  // 语法书补全 (1.0.114, Lucas 2026-12-24)
  ...GAP4_BANKS,
  gerade: {
    lv: 22,
    prompt: '「正在」还是「刚……完」：选意思对的一句',
    rule: '德语没有进行时：正在做 = 现在时 + gerade（Ich koche gerade.）；刚做完 = 完成时 + gerade（Ich habe gerade gekocht.）；gleich 是「马上、一会儿」。',
    items: GERADE.flatMap(([keys, zhNow, zhDone, now, done, soon]) => [
      { keys: [...keys, 'gerade'], zh: zhNow, ans: now, wrong: [done, soon] },
      { keys: [...keys, 'gerade'], zh: zhDone, ans: done, wrong: [now, soon] },
    ]),
  },
  measure: {
    lv: 12,
    prompt: '数量和单位：选对的说法',
    rule: '数量 + 单位 + 东西，中间不加 von：eine Tasse Kaffee、zwei Kilo Äpfel。阴性单位词要变复数（zwei Flaschen），Kilo、Gramm、Liter 跟数字时不变。',
    items: [
      { keys: ['Flasche', 'Wasser'], zh: '我买两瓶水。', focus: 'Ich kaufe zwei ___ Wasser.', ans: 'Flaschen', wrong: ['Flasche', 'Flaschen von'] },
      { keys: ['Tasse', 'Kaffee'], zh: '我每天喝三杯咖啡。', focus: 'Ich trinke jeden Tag drei ___ Kaffee.', ans: 'Tassen', wrong: ['Tasse', 'Tassen von'] },
      { keys: ['Kilo', 'Apfel'], zh: '我要两公斤苹果。', focus: 'Ich nehme zwei ___ Äpfel.', ans: 'Kilo', wrong: ['Kilo von', 'Kilos von'] },
      { keys: ['Gramm', 'Käse'], zh: '请给我 200 克奶酪。', focus: 'Ich hätte gern 200 ___ Käse.', ans: 'Gramm', wrong: ['Gramm von', 'Gramms'] },
      { keys: ['Liter', 'Milch'], zh: '我们需要三升牛奶。', focus: 'Wir brauchen drei ___ Milch.', ans: 'Liter', wrong: ['Liter von', 'Litern'] },
      { keys: ['Packung', 'Reis'], zh: '我买两包米。', focus: 'Ich kaufe zwei ___ Reis.', ans: 'Packungen', wrong: ['Packung', 'Packungen von'] },
      { keys: ['Dose', 'Tomate'], zh: '做汤要三罐西红柿。', focus: 'Für die Suppe brauche ich drei ___ Tomaten.', ans: 'Dosen', wrong: ['Dose', 'Dosen von'] },
      { keys: ['Scheibe', 'Brot'], zh: '早饭我吃两片面包。', focus: 'Zum Frühstück esse ich zwei ___ Brot.', ans: 'Scheiben', wrong: ['Scheibe', 'Scheiben von'] },
      { keys: ['Glas', 'Wasser'], zh: '请来一杯水。', focus: 'Ein ___ Wasser, bitte.', ans: 'Glas', wrong: ['Glas von', 'Gläser'] },
      { keys: ['Stück', 'Kuchen'], zh: '我要两块蛋糕。', focus: 'Ich nehme zwei ___ Kuchen.', ans: 'Stück', wrong: ['Stück von', 'Stücke von'] },
      { keys: ['Flasche', 'Wein'], zh: '我们要一瓶葡萄酒。', focus: 'Wir nehmen eine ___ Wein.', ans: 'Flasche', wrong: ['Flasche von', 'Flaschen'] },
      { keys: ['Zucker', 'Mehl'], zh: '蛋糕里放一公斤面粉和 500 克糖。', focus: 'In den Kuchen kommen ein Kilo Mehl und 500 ___ Zucker.', ans: 'Gramm', wrong: ['Gramm von', 'Gramms'] },
      { keys: ['Bier', 'Flasche'], zh: '他喝了三瓶啤酒。', focus: 'Er hat drei ___ Bier getrunken.', ans: 'Flaschen', wrong: ['Flasche', 'Flaschen von'] },
      { keys: ['Tee', 'Tasse'], zh: '下午我们喝了两杯茶。', focus: 'Am Nachmittag haben wir zwei ___ Tee getrunken.', ans: 'Tassen', wrong: ['Tasse', 'Tassen von'] },
    ],
  },
  subConj: {
    lv: 87,
    prompt: '从属连词：按中文选',
    rule: 'da = 既然、因为（对方也知道的原因）；falls = 万一、如果……的话；sobald = 一……就；solange = 只要还……、……期间一直；auch wenn = 即使。都引出从句，变位动词放最后。',
    items: [
      { keys: ['anrufen'], zh: '我一到家就给你打电话。', focus: '___ ich zu Hause bin, rufe ich dich an.', ans: 'Sobald', wrong: ['Solange', 'Auch wenn'] },
      { keys: ['Medikament', 'wirken'], zh: '药一起作用，你就会好受些。', focus: '___ das Medikament wirkt, geht es dir besser.', ans: 'Sobald', wrong: ['Auch wenn', 'Da'] },
      { keys: ['Verspätung', 'Zug'], zh: '万一火车晚点，我给你发消息。', focus: '___ der Zug Verspätung hat, schreibe ich dir.', ans: 'Falls', wrong: ['Solange', 'Auch wenn'] },
      { keys: ['Frage'], zh: '如果你有问题的话，随时来找我。', focus: '___ du Fragen hast, komm jederzeit zu mir.', ans: 'Falls', wrong: ['Da', 'Auch wenn'] },
      { keys: ['regnen', 'feiern'], zh: '万一下雨，我们就在屋里庆祝。', focus: '___ es regnet, feiern wir drinnen.', ans: 'Falls', wrong: ['Sobald', 'Auch wenn'] },
      { keys: ['helfen'], zh: '既然你已经在这儿了，就帮我一下吧。', focus: '___ du schon hier bist, kannst du mir helfen.', ans: 'Da', wrong: ['Falls', 'Solange'] },
      { keys: ['Geschäft', 'Tankstelle'], zh: '因为商店都关门了，我们只好在加油站买。', focus: '___ alle Geschäfte geschlossen sind, kaufen wir an der Tankstelle ein.', ans: 'Da', wrong: ['Sobald', 'Auch wenn'] },
      { keys: ['anfangen'], zh: '既然大家都到齐了，我们开始吧。', focus: '___ jetzt alle da sind, können wir anfangen.', ans: 'Da', wrong: ['Falls', 'Auch wenn'] },
      { keys: ['bleiben'], zh: '你想待多久就待多久。', focus: 'Du kannst bleiben, ___ du willst.', ans: 'solange', wrong: ['sobald', 'da'] },
      { keys: ['wohnen', 'schwimmen'], zh: '只要我还住在这儿，就每天去游泳。', focus: '___ ich hier wohne, gehe ich jeden Tag schwimmen.', ans: 'Solange', wrong: ['Sobald', 'Auch wenn'] },
      { keys: ['Fieber'], zh: '只要你还发烧，就待在床上。', focus: '___ du Fieber hast, bleibst du im Bett.', ans: 'Solange', wrong: ['Sobald', 'Auch wenn'] },
      { keys: ['regnen', 'spazieren'], zh: '即使下雨，我们也去散步。', focus: '___ es regnet, gehen wir spazieren.', ans: 'Auch wenn', wrong: ['Solange', 'Sobald'] },
      { keys: ['mögen', 'probieren'], zh: '就算你不喜欢，也得尝一口。', focus: '___ du es nicht magst, musst du es probieren.', ans: 'Auch wenn', wrong: ['Da', 'Sobald'] },
      { keys: ['schneien'], zh: '即使明天下雪，我们也开车去。', focus: '___ es morgen schneit, fahren wir mit dem Auto.', ans: 'Auch wenn', wrong: ['Da', 'Solange'] },
      { keys: ['Schlüssel', 'warten'], zh: '因为我没带钥匙，只能等你回来。', focus: '___ ich keinen Schlüssel dabeihabe, muss ich auf dich warten.', ans: 'Da', wrong: ['Falls', 'Auch wenn'] },
    ],
  },
  condV1: {
    lv: 105,
    prompt: '不用 wenn 的条件句：选对的一句',
    rule: '条件句可以省掉 wenn，把变位动词放到句首：Wenn ich Zeit hätte, … → Hätte ich Zeit, …；Wenn Sie Fragen haben, … → Sollten Sie Fragen haben, …（万一）。后面的主句动词紧跟在逗号后。',
    items: [
      { keys: ['Zeit'], zh: '要是我有时间，我就来了。', ans: 'Hätte ich Zeit, würde ich kommen.', wrong: ['Ich hätte Zeit, würde ich kommen.', 'Wenn hätte ich Zeit, würde ich kommen.'] },
      { keys: ['Frage'], zh: '万一您有问题，请给我打电话。', ans: 'Sollten Sie Fragen haben, rufen Sie mich bitte an.', wrong: ['Sie sollten Fragen haben, rufen Sie mich bitte an.', 'Wenn sollten Sie Fragen haben, rufen Sie mich bitte an.'] },
      { keys: ['Geld', 'reisen'], zh: '要是我有钱，我就去旅行。', ans: 'Hätte ich Geld, würde ich reisen.', wrong: ['Ich hätte Geld, würde ich reisen.', 'Hätte ich Geld, ich reisen würde.'] },
      { keys: ['Wetter'], zh: '要是天气好，我们就去湖边。', ans: 'Ist das Wetter gut, fahren wir an den See.', wrong: ['Wenn ist das Wetter gut, fahren wir an den See.', 'Ist gut das Wetter, fahren wir an den See.'] },
      { keys: ['Verspätung', 'Zug'], zh: '万一火车晚点，请通知我们。', ans: 'Sollte der Zug Verspätung haben, informieren Sie uns bitte.', wrong: ['Der Zug sollte Verspätung haben, informieren Sie uns bitte.', 'Wenn sollte der Zug Verspätung haben, informieren Sie uns bitte.'] },
      { keys: ['wissen'], zh: '要是我早知道，我就不来了。', ans: 'Hätte ich das gewusst, wäre ich nicht gekommen.', wrong: ['Ich hätte das gewusst, wäre ich nicht gekommen.', 'Wenn hätte ich das gewusst, wäre ich nicht gekommen.'] },
      { keys: ['Problem'], zh: '万一有问题，我们会联系您。', ans: 'Sollte es Probleme geben, melden wir uns.', wrong: ['Es sollte Probleme geben, melden wir uns.', 'Wenn sollte es Probleme geben, melden wir uns.'] },
      { keys: ['studieren', 'jung'], zh: '要是我更年轻，我就再读一次大学。', ans: 'Wäre ich jünger, würde ich noch einmal studieren.', wrong: ['Ich wäre jünger, würde ich noch einmal studieren.', 'Wäre ich jünger, ich noch einmal studieren würde.'] },
      { keys: ['Auto', 'kaputt'], zh: '要是车没坏，我们早就到了。', ans: 'Wäre das Auto nicht kaputt, wären wir schon da.', wrong: ['Das Auto wäre nicht kaputt, wären wir schon da.', 'Wenn wäre das Auto nicht kaputt, wären wir schon da.'] },
      { keys: ['Hilfe'], zh: '万一您需要帮助，请按这个按钮。', ans: 'Sollten Sie Hilfe brauchen, drücken Sie bitte diesen Knopf.', wrong: ['Sie sollten Hilfe brauchen, drücken Sie bitte diesen Knopf.', 'Wenn sollten Sie Hilfe brauchen, drücken Sie bitte diesen Knopf.'] },
      { keys: ['kommen'], zh: '要是他早点来，就见到她了。', ans: 'Wäre er früher gekommen, hätte er sie gesehen.', wrong: ['Er wäre früher gekommen, hätte er sie gesehen.', 'Wenn wäre er früher gekommen, hätte er sie gesehen.'] },
      { keys: ['Termin', 'passen'], zh: '万一这个时间不合适，请联系我们。', ans: 'Sollte der Termin nicht passen, melden Sie sich bitte.', wrong: ['Der Termin sollte nicht passen, melden Sie sich bitte.', 'Wenn sollte der Termin nicht passen, melden Sie sich bitte.'] },
    ],
  },
  brauchenZu: {
    lv: 88,
    prompt: '「不必」和「好像」：选对的一句',
    rule: 'nicht brauchen + zu + 原形 = 不必（和 nicht müssen 一样）；nicht dürfen 是「不许」。brauchen 带 zu 时一定有 nicht、kein 或 nur。scheinen（好像）后面也要 zu：Er scheint krank zu sein. 用 dass 时说 Es scheint, dass …',
    items: [
      { keys: ['kommen'], zh: '你明天不必来。', ans: 'Du brauchst morgen nicht zu kommen.', wrong: ['Du darfst morgen nicht kommen.', 'Du brauchst morgen zu kommen.'] },
      { keys: ['bezahlen'], zh: '您不必付钱，这是免费的。', ans: 'Sie brauchen nichts zu bezahlen, es ist kostenlos.', wrong: ['Sie dürfen nichts bezahlen, es ist kostenlos.', 'Sie brauchen zu bezahlen, es ist kostenlos.'] },
      { keys: ['warten'], zh: '你不必等我。', ans: 'Du brauchst nicht auf mich zu warten.', wrong: ['Du darfst nicht auf mich warten.', 'Du brauchst auf mich zu warten.'] },
      { keys: ['anrufen'], zh: '你只要给我打个电话就行。', ans: 'Du brauchst mich nur anzurufen.', wrong: ['Du brauchst mich anzurufen.', 'Du brauchst mich nur anrufen zu.'] },
      { keys: ['kochen'], zh: '今天你不用做饭，我们出去吃。', ans: 'Heute brauchst du nicht zu kochen, wir gehen essen.', wrong: ['Heute darfst du nicht kochen, wir gehen essen.', 'Heute brauchst du zu kochen, wir gehen essen.'] },
      { keys: ['Termin'], zh: '您不必预约。', ans: 'Sie brauchen keinen Termin zu machen.', wrong: ['Sie dürfen keinen Termin machen.', 'Sie brauchen einen Termin zu machen.'] },
      { keys: ['krank'], zh: '他好像病了。', ans: 'Er scheint krank zu sein.', wrong: ['Er scheint krank sein.', 'Er scheint, dass er krank ist.'] },
      { keys: ['Drucker', 'kaputt'], zh: '打印机好像坏了。', ans: 'Der Drucker scheint kaputt zu sein.', wrong: ['Der Drucker scheint kaputt sein.', 'Der Drucker scheint, dass er kaputt ist.'] },
      { keys: ['müde'], zh: '孩子们好像很累。', ans: 'Die Kinder scheinen müde zu sein.', wrong: ['Die Kinder scheinen müde sein.', 'Die Kinder scheint müde zu sein.'] },
      { keys: ['verstehen'], zh: '她好像不明白。', ans: 'Sie scheint das nicht zu verstehen.', wrong: ['Sie scheint das nicht verstehen.', 'Sie scheint, dass sie das nicht versteht.'] },
      { keys: ['Wetter'], zh: '天气好像要变好了。', ans: 'Das Wetter scheint besser zu werden.', wrong: ['Das Wetter scheint besser werden.', 'Das Wetter scheint, dass es besser wird.'] },
      { keys: ['Problem'], zh: '好像有个问题。', ans: 'Es scheint ein Problem zu geben.', wrong: ['Es scheint ein Problem geben.', 'Es scheint ein Problem gibt.'] },
    ],
  },
  postPrep: {
    lv: 93,
    prompt: '放在后面的介词：选介词',
    rule: '几个介词放在名词后面：meiner Meinung nach（依我看）、dem Bericht zufolge（据报道）、den Fluss entlang（沿着河）、dem Bahnhof gegenüber（在火车站对面）。zufolge、gegenüber 接第三格，entlang 放后面接第四格。',
    items: [
      { keys: ['Meinung'], zh: '依我看，这个太贵了。', focus: 'Meiner Meinung ___ ist das zu teuer.', ans: 'nach', wrong: ['entlang', 'gegenüber'] },
      { keys: ['Bericht'], zh: '据报道，明天有暴风雨。', focus: 'Dem Bericht ___ kommt morgen ein Sturm.', ans: 'zufolge', wrong: ['entlang', 'gegenüber'] },
      { keys: ['Fluss'], zh: '我们沿着河散步。', focus: 'Wir gehen den Fluss ___ spazieren.', ans: 'entlang', wrong: ['gegenüber', 'nach'] },
      { keys: ['Bahnhof', 'Hotel'], zh: '酒店就在火车站对面。', focus: 'Das Hotel liegt dem Bahnhof ___.', ans: 'gegenüber', wrong: ['entlang', 'nach'] },
      { keys: ['Straße'], zh: '您顺着这条街走就行。', focus: 'Gehen Sie einfach die Straße ___.', ans: 'entlang', wrong: ['gegenüber', 'nach'] },
      { keys: ['Polizei', 'verletzt'], zh: '据警方说，没有人受伤。', focus: 'Der Polizei ___ wurde niemand verletzt.', ans: 'zufolge', wrong: ['entlang', 'gegenüber'] },
      { keys: ['Ansicht'], zh: '在我看来，他说得对。', focus: 'Meiner Ansicht ___ hat er recht.', ans: 'nach', wrong: ['entlang', 'gegenüber'] },
      { keys: ['Kirche', 'Bäckerei'], zh: '面包店在教堂对面。', focus: 'Die Bäckerei ist der Kirche ___.', ans: 'gegenüber', wrong: ['entlang', 'nach'] },
      { keys: ['Ufer'], zh: '我们沿着河岸骑车。', focus: 'Wir fahren mit dem Rad das Ufer ___.', ans: 'entlang', wrong: ['gegenüber', 'nach'] },
      { keys: ['Studie'], zh: '据这项研究，咖啡对心脏有好处。', focus: 'Der Studie ___ ist Kaffee gut für das Herz.', ans: 'zufolge', wrong: ['entlang', 'gegenüber'] },
      { keys: ['freundlich'], zh: '他对我很友好。', focus: 'Er ist mir ___ sehr freundlich.', ans: 'gegenüber', wrong: ['entlang', 'nach'] },
    ],
  },
  perceive: {
    lv: 77,
    prompt: '感知动词 + 原形：选对的一句',
    rule: 'sehen、hören、fühlen、spüren + 第四格 + 原形，不加 zu：Ich höre ihn singen. 被看见、被听见的人用第四格（ihn、den Hund、die Kinder）。',
    items: [
      { keys: ['singen'], zh: '我听见他在唱歌。', ans: 'Ich höre ihn singen.', wrong: ['Ich höre ihn zu singen.', 'Ich höre ihm singen.'] },
      { keys: ['spielen', 'Garten'], zh: '我看见孩子们在花园里玩。', ans: 'Ich sehe die Kinder im Garten spielen.', wrong: ['Ich sehe die Kinder im Garten zu spielen.', 'Ich sehe den Kindern im Garten spielen.'] },
      { keys: ['kommen'], zh: '我看见她来了。', ans: 'Ich sah sie kommen.', wrong: ['Ich sah sie zu kommen.', 'Ich sah ihr kommen.'] },
      { keys: ['Herz', 'schlagen'], zh: '我感觉到心在怦怦跳。', ans: 'Ich spüre mein Herz schlagen.', wrong: ['Ich spüre mein Herz zu schlagen.', 'Ich spüre meinem Herzen schlagen.'] },
      { keys: ['klopfen', 'Tür'], zh: '我们听见有人敲门。', ans: 'Wir hören jemanden an die Tür klopfen.', wrong: ['Wir hören jemanden an die Tür zu klopfen.', 'Wir hören jemandem an die Tür klopfen.'] },
      { keys: ['Hund', 'bellen'], zh: '我听见狗在叫。', ans: 'Ich höre den Hund bellen.', wrong: ['Ich höre den Hund zu bellen.', 'Ich höre dem Hund bellen.'] },
      { keys: ['Boden'], zh: '他感觉到地面在晃。', ans: 'Er fühlte den Boden zittern.', wrong: ['Er fühlte den Boden zu zittern.', 'Er fühlte dem Boden zittern.'] },
      { keys: ['Zug', 'abfahren'], zh: '我们看着火车开走了。', ans: 'Wir sahen den Zug abfahren.', wrong: ['Wir sahen den Zug abzufahren.', 'Wir sahen dem Zug abfahren.'] },
      { keys: ['lachen'], zh: '我听见你在笑。', ans: 'Ich höre dich lachen.', wrong: ['Ich höre dich zu lachen.', 'Ich höre dir lachen.'] },
      { keys: ['Auto', 'halten'], zh: '她看见一辆车停在房子前面。', ans: 'Sie sah ein Auto vor dem Haus halten.', wrong: ['Sie sah ein Auto vor dem Haus zu halten.', 'Sie sah einem Auto vor dem Haus halten.'] },
    ],
  },
  quantAdj: {
    lv: 83,
    prompt: 'alle / viele 后面的形容词：写出带词尾的形容词',
    rule: 'alle（和 die、diese、keine 一样）后面的形容词用 -en：alle neuen Bücher。viele、einige、wenige、mehrere 不算冠词，形容词自己带词尾，第一、四格复数是 -e：viele neue Bücher。',
    items: [
      { keys: ['Buch'], zh: '所有的新书都很贵。', focus: 'Alle ___ Bücher sind teuer.', ans: 'neuen', hint: 'neu' },
      { keys: ['Buch', 'Bibliothek'], zh: '图书馆有很多新书。', focus: 'Die Bibliothek hat viele ___ Bücher.', ans: 'neue', hint: 'neu' },
      { keys: ['Leute'], zh: '很多年轻人住在市中心。', focus: 'Viele ___ Leute wohnen im Zentrum.', ans: 'junge', hint: 'jung' },
      { keys: ['Freund'], zh: '几个老朋友来看我了。', focus: 'Einige ___ Freunde haben mich besucht.', ans: 'alte', hint: 'alt' },
      { keys: ['Student', 'anmelden'], zh: '所有外国学生都要报名。', focus: 'Alle ___ Studenten müssen sich anmelden.', ans: 'ausländischen', hint: 'ausländisch' },
      { keys: ['Idee'], zh: '他有很多好主意。', focus: 'Er hat viele ___ Ideen.', ans: 'gute', hint: 'gut' },
      { keys: ['Kind', 'Geschenk'], zh: '所有的小孩子都得到一份礼物。', focus: 'Alle ___ Kinder bekommen ein Geschenk.', ans: 'kleinen', hint: 'klein' },
      { keys: ['Wohnung'], zh: '这个城市只有很少便宜的公寓。', focus: 'In der Stadt gibt es nur wenige ___ Wohnungen.', ans: 'billige', hint: 'billig' },
      { keys: ['Kollege'], zh: '所有新同事都很友好。', focus: 'Alle ___ Kollegen sind sehr nett.', ans: 'neuen', hint: 'neu' },
      { keys: ['Frage'], zh: '我还有几个重要的问题。', focus: 'Ich habe noch einige ___ Fragen.', ans: 'wichtige', hint: 'wichtig' },
      { keys: ['Fehler'], zh: '这篇文章里有好几个小错误。', focus: 'Im Text sind mehrere ___ Fehler.', ans: 'kleine', hint: 'klein' },
      { keys: ['Fenster'], zh: '请把所有开着的窗户关上。', focus: 'Mach bitte alle ___ Fenster zu.', ans: 'offenen', hint: 'offen' },
      { keys: ['Tag', 'Meer'], zh: '我们在海边度过了很多美好的日子。', focus: 'Wir haben viele ___ Tage am Meer verbracht.', ans: 'schöne', hint: 'schön' },
      { keys: ['Mensch'], zh: '那里只住着很少的老人。', focus: 'Dort wohnen nur wenige ___ Menschen.', ans: 'alte', hint: 'alt' },
    ],
  },
  passImp: {
    lv: 69,
    prompt: '没有主语的被动：选 werden 的形式',
    rule: '没有主语的被动（Hier wird nicht geraucht.）没有人当主语，werden 一律用单数：现在 wird，过去 wurde。第三格照样保留：Hier wird dir geholfen.',
    items: [
      { keys: ['rauchen'], zh: '这里禁止吸烟。', focus: 'Hier ___ nicht geraucht.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['arbeiten', 'Sonntag'], zh: '星期天不工作。', focus: 'Am Sonntag ___ nicht gearbeitet.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['tanzen', 'Party'], zh: '晚会上大家跳了很多舞。', focus: 'Auf der Party ___ viel getanzt.', ans: 'wurde', wrong: ['wurden', 'war'] },
      { keys: ['lachen'], zh: '我们家里常有笑声。', focus: 'Bei uns ___ viel gelacht.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['sprechen', 'Bibliothek'], zh: '图书馆里要小声说话。', focus: 'In der Bibliothek ___ leise gesprochen.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['feiern'], zh: '昨天一直庆祝到深夜。', focus: 'Gestern ___ bis spät in die Nacht gefeiert.', ans: 'wurde', wrong: ['wurden', 'war'] },
      { keys: ['essen'], zh: '现在开饭！', focus: 'Jetzt ___ gegessen!', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['diskutieren', 'Sitzung'], zh: '会上讨论了很久。', focus: 'In der Sitzung ___ lange diskutiert.', ans: 'wurde', wrong: ['wurden', 'war'] },
      { keys: ['helfen'], zh: '在这里会有人帮你。', focus: 'Hier ___ dir geholfen.', ans: 'wird', wrong: ['wirst', 'werden'] },
      { keys: ['tanzen', 'singen'], zh: '大家在跳舞唱歌。', focus: 'Es ___ getanzt und gesungen.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['Bahn'], zh: '今天铁路罢工。', focus: 'Heute ___ bei der Bahn gestreikt.', ans: 'wird', wrong: ['werden', 'ist'] },
      { keys: ['parken'], zh: '这里不许停车。', focus: 'Hier ___ nicht geparkt.', ans: 'wird', wrong: ['werden', 'ist'] },
    ],
  },
  k2Strong: {
    lv: 123,
    prompt: '强变化动词的第二虚拟式：选虚拟式',
    rule: '强变化动词的第二虚拟式 = 过去式 + 变音 + e：kam → käme，gab → gäbe，ging → ginge，blieb → bliebe，wusste → wüsste。说假设和愿望用它，不用过去式，也不用现在时。',
    items: [
      { keys: ['kommen'], zh: '要是他现在来就好了，一切都会好的。', focus: 'Wenn er jetzt ___, wäre alles gut.', ans: 'käme', wrong: ['kam', 'kommt'] },
      { keys: ['geben', 'Problem'], zh: '要是没有问题，我会很高兴。', focus: 'Wenn es keine Probleme ___, wäre ich glücklich.', ans: 'gäbe', wrong: ['gab', 'gibt'] },
      { keys: ['wissen', 'Antwort'], zh: '我要是知道答案就好了！', focus: 'Wenn ich nur die Antwort ___!', ans: 'wüsste', wrong: ['wusste', 'weiß'] },
      { keys: ['gehen', 'Arzt'], zh: '换了是我，我会马上去看医生。', focus: 'An deiner Stelle ___ ich sofort zum Arzt.', ans: 'ginge', wrong: ['ging', 'gehe'] },
      { keys: ['bleiben'], zh: '我要是你，就待在家里。', focus: 'Wenn ich du wäre, ___ ich zu Hause.', ans: 'bliebe', wrong: ['blieb', 'bleibe'] },
      { keys: ['finden', 'Arbeit'], zh: '我要是能找到工作就好了！', focus: 'Wenn ich doch eine Arbeit ___!', ans: 'fände', wrong: ['fand', 'finde'] },
      { keys: ['tun'], zh: '换了我，我不会这么做。', focus: 'Ich ___ das an deiner Stelle nicht.', ans: 'täte', wrong: ['tat', 'tue'] },
      { keys: ['liegen', 'Strand'], zh: '我现在要是躺在海滩上就好了！', focus: 'Wenn ich jetzt nur am Strand ___!', ans: 'läge', wrong: ['lag', 'liege'] },
      { keys: ['sehen', 'lachen'], zh: '要是她看到他这样，一定会笑的。', focus: 'Wenn sie ihn so ___, würde sie lachen.', ans: 'sähe', wrong: ['sah', 'sieht'] },
      { keys: ['kommen', 'Ausland'], zh: '他装得好像是从国外来的一样。', focus: 'Er tut so, als ___ er aus dem Ausland.', ans: 'käme', wrong: ['kam', 'kommt'] },
      { keys: ['geben', 'Handy'], zh: '要是没有手机，生活会是什么样？', focus: 'Wie wäre das Leben, wenn es keine Handys ___?', ans: 'gäbe', wrong: ['gab', 'gibt'] },
      { keys: ['wissen'], zh: '他装得好像什么都知道。', focus: 'Er tut so, als ___ er alles.', ans: 'wüsste', wrong: ['wusste', 'weiß'] },
    ],
  },
  zuPerf: {
    lv: 133,
    prompt: 'zu 不定式的完成式和被动：选对的形式',
    rule: '先发生的事：第二分词 + zu haben / zu sein（gefunden zu haben、angekommen zu sein）；被做的事：第二分词 + zu werden（eingeladen zu werden）；同时或以后的事：zu + 原形。haben 还是 sein 跟完成时一样。',
    items: [
      { keys: ['finden', 'Geld'], zh: '他说他昨天捡到了钱。', focus: 'Er behauptet, das Geld gestern ___.', ans: 'gefunden zu haben', wrong: ['zu finden', 'gefunden zu werden'] },
      { keys: ['einladen', 'Party'], zh: '她希望被邀请去聚会。', focus: 'Sie hofft, zur Party ___.', ans: 'eingeladen zu werden', wrong: ['einzuladen', 'eingeladen zu haben'] },
      { keys: ['ankommen'], zh: '我很高兴终于到了。', focus: 'Ich bin froh, endlich ___.', ans: 'angekommen zu sein', wrong: ['angekommen zu haben', 'angekommen zu werden'] },
      { keys: ['sehen'], zh: '她说她从没见过他。', focus: 'Sie behauptet, ihn noch nie ___.', ans: 'gesehen zu haben', wrong: ['zu sehen', 'gesehen zu werden'] },
      { keys: ['Chef', 'kritisieren'], zh: '他讨厌被老板批评。', focus: 'Er hasst es, von seinem Chef ___.', ans: 'kritisiert zu werden', wrong: ['zu kritisieren', 'kritisiert zu haben'] },
      { keys: ['operieren', 'Patient'], zh: '病人害怕明天被动手术。', focus: 'Der Patient hat Angst, morgen ___.', ans: 'operiert zu werden', wrong: ['zu operieren', 'operiert zu haben'] },
      { keys: ['vergessen', 'Geburtstag'], zh: '对不起，我忘了你的生日。', focus: 'Es tut mir leid, deinen Geburtstag ___.', ans: 'vergessen zu haben', wrong: ['zu vergessen', 'vergessen zu werden'] },
      { keys: ['Prüfung', 'bestehen'], zh: '他为通过了考试而骄傲。', focus: 'Er ist stolz darauf, die Prüfung ___.', ans: 'bestanden zu haben', wrong: ['zu bestehen', 'bestanden zu werden'] },
      { keys: ['wählen'], zh: '她希望被选进理事会。', focus: 'Sie hofft, in den Vorstand ___.', ans: 'gewählt zu werden', wrong: ['zu wählen', 'gewählt zu haben'] },
      { keys: ['umziehen', 'Stadt'], zh: '他后悔搬到了这个城市。', focus: 'Er bereut, in diese Stadt ___.', ans: 'umgezogen zu sein', wrong: ['umgezogen zu haben', 'umgezogen zu werden'] },
    ],
  },
  partPhrase: {
    lv: 137,
    prompt: '分词：正在做的、做完的、要做的，选一个',
    rule: '第一分词（-end）= 正在做的：das weinende Kind；第二分词 = 做完的、被做的：das reparierte Fahrrad；zu + 第一分词 = 要做的：das zu lesende Buch。分词短语放句首代替从句：In Berlin angekommen, rief sie an.',
    items: [
      { keys: ['lesen', 'Buch'], zh: '这是明天之前要读完的书。', focus: 'Das ist das bis morgen ___ Buch.', ans: 'zu lesende', wrong: ['lesende', 'gelesene'] },
      { keys: ['erledigen', 'Aufgabe'], zh: '已经做完的作业我放在这儿。', focus: 'Die schon ___ Aufgaben lege ich hierhin.', ans: 'erledigten', wrong: ['zu erledigenden', 'erledigenden'] },
      { keys: ['weinen', 'Kind'], zh: '那个正在哭的孩子在找妈妈。', focus: 'Das ___ Kind sucht seine Mutter.', ans: 'weinende', wrong: ['geweinte', 'zu weinende'] },
      { keys: ['bezahlen', 'Rechnung'], zh: '还要付的账单放在桌上。', focus: 'Die noch ___ Rechnungen liegen auf dem Tisch.', ans: 'zu bezahlenden', wrong: ['bezahlenden', 'bezahlten'] },
      { keys: ['sprechen', 'Kollege'], zh: '我们在找一位会说德语的同事。', focus: 'Wir suchen einen Deutsch ___ Kollegen.', ans: 'sprechenden', wrong: ['gesprochenen', 'zu sprechenden'] },
      { keys: ['reparieren', 'Fahrrad'], zh: '已经修好的自行车在院子里。', focus: 'Das schon ___ Fahrrad steht im Hof.', ans: 'reparierte', wrong: ['reparierende', 'zu reparierende'] },
      { keys: ['ankommen'], zh: '到了柏林以后，她马上给妈妈打了电话。', focus: '___, rief sie sofort ihre Mutter an.', ans: 'In Berlin angekommen', wrong: ['In Berlin ankommend', 'In Berlin anzukommen'] },
      { keys: ['pfeifen'], zh: '他吹着口哨走回家。', focus: '___ ging er nach Hause.', ans: 'Pfeifend', wrong: ['Gepfiffen', 'Zu pfeifen'] },
      { keys: ['Nachricht'], zh: '他被这个消息吓坏了，一句话也说不出来。', focus: '___ von der Nachricht, konnte er kein Wort sagen.', ans: 'Geschockt', wrong: ['Schockierend', 'Zu schockieren'] },
      { keys: ['erledigen', 'Liste'], zh: '明天要做的事都在单子上。', focus: 'Die morgen ___ Aufgaben stehen auf der Liste.', ans: 'zu erledigenden', wrong: ['erledigten', 'erledigenden'] },
      { keys: ['fahren', 'Auto'], zh: '一辆飞驰的汽车差点撞到他。', focus: 'Ein schnell ___ Auto hätte ihn fast überfahren.', ans: 'fahrendes', wrong: ['gefahrenes', 'zu fahrendes'] },
      { keys: ['schreiben', 'Brief'], zh: '她收到一封手写的信。', focus: 'Sie bekam einen mit der Hand ___ Brief.', ans: 'geschriebenen', wrong: ['schreibenden', 'zu schreibenden'] },
    ],
  },
};

// A1–B1 考纲对照 2 (Lucas 2026-12-10): the thin banks get more items (src/data/grammar/more.ts).
for (const [sys, xs] of Object.entries(GAP_MORE)) GAP_BANKS[sys as GapSys].items.push(...xs);
