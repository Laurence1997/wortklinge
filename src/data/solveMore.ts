// 用德语解决问题 · 铺到全部 16 区 (Lucas 2026-12-09「12345 同时进行」选了铺开; 游戏设计 十一「用德语解决问题」).
// Regions 4–20 (the 13 map regions after the 1–3 pilot): per region 3 麻烦事 (one per field), 1 办事, the 3 local
// persuasion people of src/data/persuadeRegions.ts on the map. The 线索 letters are in src/data/grammar/cluesMore.ts.
//
// Same rules as the pilot (src/data/solve.ts): `ok` asks for the point of the answer, `best` for the form a short answer
// still needs, and `plus` gives a little extra XP for the region's grammar (游戏设计 十五, regionGramSys):
//  4 wo/wohin (in den / im), legen/liegen · 5 Komparativ, deshalb, nicht mehr · 6 Konjunktiv II höflich, wenn ·
//  7 Passiv, Relativsatz, um … zu · 9 Passiv Präteritum, Genitiv · 10 wegen / trotz / während ·
//  12 entweder … oder, sowohl … als auch, weder … noch, seit / bis · 13 Konjunktiv I, Funktionsverbgefüge ·
//  14 sich lassen / sein + zu, aufgrund / bezüglich · 16 Partizipialattribut, Konjunktiv II Vergangenheit ·
//  17 hätte … sollen, sofern / indem / soweit · 18 zwar … aber, obwohl · 20 Rückblick (alles).
// Places in the texts are the names a player sees on the map: a field's entrance (口) or end (尽头), or the word a
// scene is named after (洗衣机 = Waschmaschine). Written by Claude in short everyday German; checked with LanguageTool
// before release.

import type { Errand, PersuadeSpot, SolveLine, Trouble } from "./solve";
import { CALM, NO, SORRY, YES } from "./solveSay";

const T = (
  de: string,
  zh: string,
  ask: string,
  ok: RegExp[],
  model: string,
  more: Pick<SolveLine, "best" | "plus" | "plusModel"> = {},
): SolveLine => ({ de, zh, ask, ok, model, ...more });

export const TROUBLES_MORE: Trouble[] = [
  // ---- 第 4 区 租屋城 · 住房、家具、办手续 (wo / wohin, legen / liegen) ----
  {
    id: "t4-waesche",
    region: 4,
    scene: "r4-a5",
    from: 31,
    who: "Frau Novak（新邻居）",
    title: "湿衣服挂哪儿？",
    intro:
      "新搬来的 Frau Novak 抱着一筐刚洗好的湿衣服，想挂在楼道里。可楼规上写着楼道里不能晾衣服。",
    talk: [
      T(
        "Darf ich die Wäsche hier in den Flur hängen?",
        "我能把衣服挂在楼道里吗？",
        "告诉她：不行，楼道里不能挂。",
        [NO, /verboten/],
        "Nein, leider nicht.",
        { plus: [/\bim flur\b/], plusModel: "Nein, im Flur ist das leider verboten." },
      ),
      T(
        "Wohin soll ich sie denn hängen?",
        "那我该挂到哪儿去？",
        "回答：挂到烘干室去。",
        [/trockenraum/],
        "In den Trockenraum.",
        {
          best: [/\b(in den|zum) trockenraum\b/],
          plus: [/\bin den trockenraum\b/],
          plusModel: "In den Trockenraum.",
        },
      ),
      T(
        "Und wo ist der Trockenraum?",
        "烘干室在哪儿？",
        "回答：在管理员办公室旁边。",
        [/hausmeister|\bbuero\b/],
        "Beim Büro vom Hausmeister.",
        { plus: [/\bneben dem (buero|hausmeister\w*)\b/], plusModel: "Neben dem Büro vom Hausmeister." },
      ),
    ],
    doc: {
      kind: "洗衣房的楼规",
      title: "Hausordnung – Waschkeller",
      de: [
        "Wäsche bitte nicht im Flur aufhängen!",
        "Der Trockenraum ist neben dem Büro vom Hausmeister.",
        "Waschzeiten: 8 bis 20 Uhr.",
      ],
      zh: [
        "请不要在楼道里晾衣服！",
        "烘干室在管理员办公室旁边。",
        "洗衣时间：8 点到 20 点。",
      ],
    },
    goal: "r4-a8",
    thanks: [
      "Danke! Dann gibt es keinen Ärger mit dem Hausmeister.",
      "谢谢！这样就不会跟管理员闹不愉快了。",
    ],
  },
  {
    id: "t4-schrank",
    region: 4,
    scene: "r4-b3",
    from: 34,
    who: "Herr Petrov（顾客）",
    title: "衣柜去哪儿取？",
    intro:
      "Herr Petrov 在家具市场买了一个大衣柜，手里攥着取货单，却找不到在哪儿取货。",
    talk: [
      T(
        "Ich habe einen Schrank gekauft. Wo hole ich ihn ab?",
        "我买了个柜子。去哪儿取？",
        "回答：在仓库取。",
        [/\blager\b|\btor 3\b/],
        "Im Lager.",
        { plus: [/\bim lager\b|\b(am|an) tor 3\b/], plusModel: "Im Lager, an Tor 3." },
      ),
      T(
        "Und wie komme ich dahin?",
        "那怎么走？",
        "回答：一直走，然后左转。",
        [/^(?!.*rechts).*(geradeaus|links)/],
        "Geradeaus und dann links.",
        { best: [/^(?!.*rechts).*geradeaus.*links/] },
      ),
      T(
        "Der Schrank ist so groß! Wohin stelle ich ihn zu Hause?",
        "柜子这么大！到家放哪儿？",
        "回答：放到卧室里。",
        [/schlafzimmer/],
        "Ins Schlafzimmer.",
        {
          best: [/\b(ins|in das) schlafzimmer\b/],
          plus: [/\b(ins|in das) schlafzimmer\b/],
          plusModel: "Stellen Sie ihn ins Schlafzimmer.",
        },
      ),
    ],
    doc: {
      kind: "取货单",
      title: "Möbelmarkt – Abholschein",
      de: [
        "Kleiderschrank „Nora“, weiß",
        "Abholung im Lager, Tor 3",
        "Montag bis Samstag, 9 bis 18 Uhr",
      ],
      zh: ["衣柜「Nora」，白色", "在仓库 3 号门取货", "周一到周六，9 点到 18 点"],
    },
    goal: "r4-b7",
    thanks: [
      "Super, danke! Jetzt brauche ich nur noch einen Freund mit Auto.",
      "太好了，谢谢！现在只差一个有车的朋友了。",
    ],
  },
  {
    id: "t4-kopie",
    region: 4,
    scene: "r4-c2",
    from: 37,
    who: "Frau Osei（来办手续的人）",
    title: "去哪儿复印？",
    intro:
      "Frau Osei 在市民局排了一个小时的队，轮到她了才发现少一份护照复印件。二楼的复印机坏了。",
    talk: [
      T(
        "Entschuldigung, wo kann man hier kopieren?",
        "请问，这儿哪里能复印？",
        "回答：在入口那儿。",
        [/eingang/],
        "Am Eingang.",
        { plus: [/\b(am|beim|neben dem) eingang\b/], plusModel: "Am Eingang vom Bürgeramt." },
      ),
      T(
        "Brauche ich wirklich eine Kopie vom Pass?",
        "真的要护照复印件吗？",
        "回答：对，要一份护照复印件。",
        [YES, /^(?!.*\b(nein|keine)\b).*(kopie|leider|\bmuss\b|brauchen)/],
        "Ja, eine Kopie vom Pass.",
      ),
      T(
        "Und wohin lege ich die Kopie dann?",
        "复印好了放哪儿？",
        "回答：放到桌子上。",
        [/tisch/],
        "Auf den Tisch, bitte.",
        {
          best: [/\bauf (den|diesen|meinen|einen) tisch\b/],
          plus: [/\bauf (den|diesen|meinen|einen) tisch\b/],
          plusModel: "Legen Sie sie auf den Tisch.",
        },
      ),
    ],
    doc: {
      kind: "市民局的告示",
      title: "Hinweis",
      de: [
        "Der Kopierer im 2. Stock ist leider kaputt.",
        "Bitte benutzen Sie den Kopierer am Eingang vom Bürgeramt.",
        "Eine Kopie kostet 20 Cent.",
      ],
      zh: [
        "二楼的复印机坏了。",
        "请使用市民局入口处的复印机。",
        "复印一张 20 分。",
      ],
    },
    goal: "r4-c1",
    thanks: [
      "Danke! Hoffentlich muss ich nicht noch einmal warten.",
      "谢谢！但愿不用再排一次队。",
    ],
  },
  // ---- 第 5 区 泉疗镇 · 身体、健康、看医生 (Komparativ, deshalb, nicht mehr) ----
  {
    id: "t5-knie",
    region: 5,
    scene: "r5-a2",
    from: 41,
    who: "Herr Brandl（老人）",
    title: "膝盖摔伤了",
    intro:
      "Herr Brandl 在浴场街上滑了一跤，膝盖疼得站不起来。他要找理疗诊所，可诊所刚搬了家。",
    talk: [
      T(
        "Au! Mein Knie!",
        "哎哟！我的膝盖！",
        "问他：您还能走吗？",
        [/\bkoennen sie\b|gehen|laufen|aufstehen/],
        "Können Sie noch laufen?",
      ),
      T(
        "Ich war schon beim Arzt, aber es wird nicht besser.",
        "我已经看过医生了，可就是不见好。",
        "回答：所以您应该去做理疗。",
        [/physio|therapie/],
        "Dann gehen Sie doch zur Physiotherapie.",
        {
          plus: [/\b(deshalb|deswegen|darum|daher)\b/],
          plusModel: "Deshalb sollten Sie zur Physiotherapie gehen.",
        },
      ),
      T(
        "Und wo ist die Physiotherapie jetzt?",
        "理疗诊所现在在哪儿？",
        "回答：在浴场街尽头。",
        [/\bende\b|badgasse/],
        "Am Ende der Badgasse.",
      ),
    ],
    doc: {
      kind: "诊所门上的告示",
      title: "Praxis für Physiotherapie",
      de: [
        "Wir sind umgezogen!",
        "Neue Adresse: am Ende der Badgasse.",
        "Termine: Montag bis Freitag, 8 bis 18 Uhr.",
      ],
      zh: ["我们搬家了！", "新地址：浴场街尽头。", "预约时间：周一到周五，8 点到 18 点。"],
    },
    goal: "r5-a9",
    thanks: [
      "Vielen Dank! Mit Ihrer Hilfe geht es schon besser.",
      "多谢！有您帮忙，已经好多了。",
    ],
  },
  {
    id: "t5-apotheke",
    region: 5,
    scene: "r5-b2",
    from: 44,
    who: "Frau Lang（病人）",
    title: "药店都关门了",
    intro:
      "晚上八点，Frau Lang 拿着处方站在诊所门口。附近的药店都关了，她发着烧，不知道去哪儿拿药。",
    talk: [
      T(
        "Die Apotheke hier hat schon zu. Kennen Sie eine andere?",
        "这家药店已经关了。您知道别的吗？",
        "回答：康复林苑入口的药店今天值夜班。",
        [/kurpark|notdienst/],
        "Ja, die Apotheke am Kurpark hat heute Notdienst.",
      ),
      T(
        "Ist das weiter als der Bahnhof?",
        "比火车站还远吗？",
        "回答：不，比火车站近。",
        [/naeher|nicht (so )?weit|\bnein\b|kuerzer/],
        "Nein, gar nicht weit.",
        { plus: [/\bnaeher\b|nicht so weit wie/], plusModel: "Nein, es ist näher als der Bahnhof." },
      ),
      T(
        "Ich habe seit gestern Fieber und Husten.",
        "我从昨天起发烧、咳嗽。",
        "回答：所以您得多喝水。",
        [/trink|wasser|\btee\b/],
        "Trinken Sie viel Wasser.",
        { plus: [/\b(deshalb|deswegen|darum|daher)\b/], plusModel: "Deshalb müssen Sie viel trinken." },
      ),
    ],
    doc: {
      kind: "药店门上的牌子",
      title: "Apotheken-Notdienst",
      de: [
        "Heute ab 20 Uhr hat Notdienst:",
        "die Apotheke am Eingang vom Kurpark.",
        "Bitte klingeln Sie.",
      ],
      zh: ["今天 20 点以后值夜班的是：", "康复林苑入口的药店。", "请按门铃。"],
    },
    goal: "r5-c1",
    thanks: [
      "Danke! Ich gehe sofort hin und dann ins Bett.",
      "谢谢！我这就去，然后上床睡觉。",
    ],
  },
  {
    id: "t5-oma",
    region: 5,
    scene: "r5-c2",
    from: 47,
    who: "Lukas（来探病的男孩）",
    title: "奶奶不在病房",
    intro:
      "小男孩 Lukas 来疗养院看奶奶，可 12 号病房空着。前台给奶奶留了张纸条。他还小，对他用 du。",
    talk: [
      T(
        "Meine Oma ist nicht in Zimmer 12! Wo ist sie?",
        "我奶奶不在 12 号房！她在哪儿？",
        "告诉他：她已经不在病房里了。",
        [/nicht (mehr )?(im|in|da|hier)\b|kurpark|\bpark\b|draussen/],
        "Sie ist nicht da. Sie sitzt im Kurpark.",
        { plus: [/\bnicht mehr\b/], plusModel: "Sie ist nicht mehr im Zimmer. Sie sitzt im Kurpark." },
      ),
      T(
        "Geht es ihr schon besser?",
        "她好点了吗？",
        "回答：对，比上周好多了。",
        [/^(?!.*\bnein\b).*(\bbesser\b|\bja\b|\bgut\b)/],
        "Ja, schon viel besser.",
        { plus: [/\bbesser als\b/], plusModel: "Ja, viel besser als letzte Woche." },
      ),
      T(
        "Darf ich ihr Blumen bringen?",
        "我能给她带花吗？",
        "回答：当然，她一定会很高兴。",
        [YES, /^(?!.*\bnein\b).*freu/],
        "Klar, sie freut sich bestimmt.",
      ),
    ],
    doc: {
      kind: "前台的纸条",
      title: "Für den Besuch von Frau Ertl",
      de: [
        "Frau Ertl ist nicht mehr in Zimmer 12.",
        "Es geht ihr besser.",
        "Sie sitzt jeden Nachmittag ganz hinten im Kurpark, am Ende vom Weg.",
      ],
      zh: [
        "Ertl 太太已经不在 12 号房了。",
        "她好多了。",
        "她每天下午坐在康复林苑最里面，小路的尽头。",
      ],
    },
    goal: "r5-c9",
    thanks: ["Danke! Da ist sie ja! Oma!", "谢谢！她在那儿！奶奶！"],
  },
  // ---- 第 6 区 雾港 · 旅行、天气、度假 (Konjunktiv II höflich, wenn) ----
  {
    id: "t6-faehre",
    region: 6,
    scene: "r6-a2",
    from: 51,
    who: "Frau Berg（游客）",
    title: "渡轮还开吗？",
    intro:
      "游客 Frau Berg 拖着箱子在码头等去小岛的渡轮，可船一直没来。港口贴了一张通知。",
    talk: [
      T(
        "Entschuldigung, fährt die Fähre heute noch?",
        "请问，渡轮今天还开吗？",
        "回答：因为风暴，下午三点才开。",
        [/\b(15|3)\b|sturm|spaeter/],
        "Ja, aber erst um 15 Uhr.",
      ),
      T(
        "So lange! Was würden Sie an meiner Stelle machen?",
        "这么久！换了是您，您会怎么做？",
        "回答：要是我是您，我会先去喝杯咖啡。",
        [/kaffee|\bcafe\b|\btee\b|warten|trinken/],
        "Trinken Sie doch erst mal einen Kaffee.",
        {
          plus: [/\bich wuerde\b|\bwuerde ich\b|an ihrer stelle/],
          plusModel: "An Ihrer Stelle würde ich einen Kaffee trinken.",
        },
      ),
      T(
        "Gute Idee. Und wo fährt die Fähre ab?",
        "好主意。渡轮从哪儿开？",
        "回答：不在码头，在灯塔栈桥尽头。",
        [/leuchtturm|\bsteg\b/],
        "Am Ende vom Leuchtturmsteg.",
      ),
    ],
    doc: {
      kind: "港口通知",
      title: "Fähre zur Insel",
      de: [
        "Wegen Sturm fährt die Fähre heute erst um 15 Uhr.",
        "Abfahrt nicht am Hafen, sondern am Ende vom Leuchtturmsteg.",
        "Wir bitten um Verständnis.",
      ],
      zh: [
        "因为风暴，渡轮今天下午三点才开。",
        "不在港口上船，而是在灯塔栈桥尽头。",
        "敬请谅解。",
      ],
    },
    goal: "r6-c8",
    thanks: [
      "Wie nett von Ihnen! Fast hätte ich die Fähre verpasst.",
      "您真好！我差点就错过渡轮了。",
    ],
  },
  {
    id: "t6-gewitter",
    region: 6,
    scene: "r6-b3",
    from: 54,
    who: "Frau Holm（徒步向导）",
    title: "今天上不上山？",
    intro:
      "徒步向导 Frau Holm 带着一队人想今天爬山。气象台刚贴出今天的天气预报。",
    talk: [
      T(
        "Wir wollen heute auf den Berg. Wie wird das Wetter?",
        "我们今天想上山。天气怎么样？",
        "回答：下午山里有雷雨。",
        [/gewitter|regnet|\bregen\b|unwetter/],
        "Am Nachmittag gibt es ein Gewitter.",
      ),
      T(
        "Und was sollen wir dann machen?",
        "那我们该怎么办？",
        "回答：换了我，我就去森林里走。",
        [/\bwald\w*\b/],
        "Gehen Sie lieber in den Wald.",
        {
          plus: [/\bich wuerde\b|\bwuerde ich\b|an (ihrer|eurer) stelle|\bwenn ich\b/],
          plusModel: "Ich würde im Wald wandern.",
        },
      ),
      T(
        "Wäre es am Meer nicht schöner?",
        "去海边不是更好吗？",
        "回答：也行，海边一直是晴天。",
        [YES, /sonn|\btrocken\b/],
        "Stimmt, am Meer bleibt es sonnig.",
      ),
    ],
    doc: {
      kind: "天气预报",
      title: "Wetterbericht für heute",
      de: [
        "Am Nachmittag Gewitter in den Bergen.",
        "Am Meer bleibt es sonnig.",
        "Wenn Sie wandern wollen: lieber im Wald am Eingang der Wetterwarte.",
      ],
      zh: [
        "下午山里有雷雨。",
        "海边一直是晴天。",
        "想徒步的话，最好去气象台入口那片森林。",
      ],
    },
    goal: "r6-b1",
    thanks: [
      "Danke! Dann gehen wir in den Wald und sind trotzdem draußen.",
      "谢谢！那我们去森林，照样能在外面走走。",
    ],
  },
  {
    id: "t6-zimmer",
    region: 6,
    scene: "r6-c3",
    from: 57,
    who: "Mateo（背包客）",
    title: "今晚住哪儿？",
    intro:
      "背包客 Mateo 在雾港找了一下午住处，家家都满了。他和你差不多大，对他用 du。",
    talk: [
      T(
        "Hey, weißt du, wo ich heute schlafen kann? Alles ist voll!",
        "嘿，你知道我今晚能睡哪儿吗？到处都满了！",
        "回答：岛上的旅馆还有空房。",
        [/insel|pension|moewe/],
        "Die Pension auf der Insel hat noch Zimmer frei.",
      ),
      T(
        "Wie viel kostet das?",
        "多少钱？",
        "回答：45 欧，含早餐。",
        [/\b45\b/],
        "45 Euro mit Frühstück.",
        { best: [/\b45 euro\b|fruehstueck/] },
      ),
      T(
        "Wenn ich dort anrufe, spricht man da Englisch?",
        "我要是打电话过去，他们说英语吗？",
        "回答：不知道，不过你可以说德语啊。",
        [/deutsch/],
        "Keine Ahnung, aber du kannst doch Deutsch.",
        { plus: [/\bkoenntest\b/], plusModel: "Keine Ahnung, aber du könntest doch Deutsch sprechen." },
      ),
    ],
    doc: {
      kind: "码头上的小广告",
      title: "Zimmer frei!",
      de: [
        "Pension „Möwe“ auf der kleinen Insel",
        "Zimmer frei: 45 Euro mit Frühstück",
        "Anrufen oder einfach vorbeikommen!",
      ],
      zh: ["小岛上的「海鸥」旅馆", "有空房：45 欧，含早餐", "打电话或者直接过来！"],
    },
    goal: "r6-c7",
    thanks: [
      "Danke! Ich rufe an – auf Deutsch!",
      "谢谢！我这就打电话——用德语！",
    ],
  },
  // ---- 第 7 区 印章城 · 银行、保险、合同 (Passiv, Relativsatz, um … zu) ----
  {
    id: "t7-karte",
    region: 7,
    scene: "r7-a3",
    from: 61,
    who: "Frau Kühn（取钱的人）",
    title: "取款机吞了卡",
    intro:
      "Frau Kühn 在银行街取钱，取款机把她的卡吞了。机器旁边贴着一张告示。",
    talk: [
      T(
        "Der Automat hat meine Karte genommen! Was mache ich jetzt?",
        "取款机把我的卡吞了！我现在怎么办？",
        "回答：卡会在柜台还给您。",
        [/schalter|zurueck/],
        "Die bekommen Sie am Schalter zurück.",
        {
          plus: [/\b(wird|werden)\b.*(zurueckgegeben|ausgegeben)/],
          plusModel: "Die Karte wird am Schalter zurückgegeben.",
        },
      ),
      T(
        "Brauche ich da etwas?",
        "要带什么吗？",
        "回答：要带身份证，用来证明卡是您的。",
        [/ausweis|\bpass\b/],
        "Ja, Ihren Ausweis.",
        {
          plus: [/\bum\b.*\bzu (zeigen|beweisen|belegen)\b/],
          plusModel: "Ja, Ihren Ausweis, um zu zeigen, dass es Ihre Karte ist.",
        },
      ),
      T(
        "Hoffentlich ist der Schalter noch offen.",
        "但愿柜台还开着。",
        "回答：会开着的，开到 18 点。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\b(18|6)\b|\boffen\b|geoeffnet|\bauf\b|keine sorge)/],
        "Ja, der ist bis 18 Uhr offen.",
      ),
    ],
    doc: {
      kind: "取款机旁的告示",
      title: "Geldautomat außer Betrieb",
      de: [
        "Dieser Automat ist leider außer Betrieb.",
        "Eingezogene Karten werden am Schalter am Ende der Bankstraße zurückgegeben.",
        "Bitte bringen Sie Ihren Ausweis mit. Geöffnet bis 18 Uhr.",
      ],
      zh: [
        "这台取款机暂停使用。",
        "被吞的卡在银行街尽头的柜台退还。",
        "请带上身份证。营业到 18 点。",
      ],
    },
    goal: "r7-a8",
    thanks: [
      "Danke! Ohne Karte bin ich hier völlig verloren.",
      "谢谢！没了卡我在这儿寸步难行。",
    ],
  },
  {
    id: "t7-wasser",
    region: 7,
    scene: "r7-b7",
    from: 64,
    who: "Herr Brand（住户）",
    title: "天花板漏水了",
    intro:
      "楼上的洗衣机漏水，Herr Brand 家的天花板一直在滴水。物业给每户发过一封信，讲漏水了该怎么办。",
    talk: [
      T(
        "Bei mir tropft Wasser von der Decke! Was soll ich tun?",
        "我家天花板在滴水！我该怎么办？",
        "回答：您得马上通知保险公司。",
        [/versicherung/],
        "Rufen Sie sofort die Versicherung an.",
      ),
      T(
        "Welche denn? Ich habe zwei Versicherungen.",
        "哪一家？我有两份保险。",
        "回答：就是赔水灾的那家。",
        [/wasser|hausrat|schaden|schaeden|gebaeude/],
        "Die Hausratversicherung.",
        {
          plus: [/\bdie\b.*\b(zahlt|bezahlt|uebernimmt|versichert)\b/],
          plusModel: "Die, die Wasserschäden bezahlt.",
        },
      ),
      T(
        "Soll ich Fotos machen?",
        "我要拍照吗？",
        "回答：要，为了证明损失。",
        [YES, /^(?!.*\bnein\b).*(foto|beweis)/],
        "Ja, unbedingt.",
        {
          plus: [/\bum\b.*\bzu (zeigen|beweisen|dokumentieren|belegen)\b/],
          plusModel: "Ja, um den Schaden zu beweisen.",
        },
      ),
    ],
    doc: {
      kind: "物业的信",
      title: "Was tun bei einem Wasserschaden?",
      de: [
        "Melden Sie den Schaden sofort Ihrer Versicherung.",
        "Machen Sie Fotos von allen Schäden.",
        "Das Büro der Versicherung finden Sie am Eingang der Versicherungsgasse.",
      ],
      zh: [
        "请立即向您的保险公司报损。",
        "把所有损坏都拍下来。",
        "保险公司的办公室在保险巷入口。",
      ],
    },
    goal: "r7-b1",
    thanks: [
      "Danke! Dann hole ich jetzt einen Eimer und die Kamera.",
      "谢谢！那我先去拿个桶和相机。",
    ],
  },
  {
    id: "t7-vertrag",
    region: 7,
    scene: "r7-c2",
    from: 67,
    who: "Ayla（大学生）",
    title: "合同先别签",
    intro:
      "大学生 Ayla 正要签一份手机合同，后面几页的小字她根本没看。她和你是朋友，对她用 du。",
    talk: [
      T(
        "Ich unterschreibe jetzt einfach, oder?",
        "我直接签了吧？",
        "回答：等等，先把合同读完。",
        [/\bles\w*\b|\blies\b|\bwarte\b|\bnicht\b|\bnein\b|moment|stopp|\bhalt\b/],
        "Warte, lies zuerst den Vertrag!",
      ),
      T(
        "Okay … wie lange läuft der Vertrag?",
        "好吧……合同期多长？",
        "回答：最少 24 个月。",
        [/\b24\b|\b2 jahre\b/],
        "Mindestens 24 Monate.",
        { best: [/\b24 monate\b|\b2 jahre\b/] },
      ),
      T(
        "Und wenn ich kündigen will?",
        "我要是想解约呢？",
        "回答：解约必须书面办理。",
        [/schriftlich|\bbrief\b|\bpost\b/],
        "Dann musst du schriftlich kündigen.",
        {
          plus: [/\b(muss|wird|werden)\b.*schriftlich/],
          plusModel: "Die Kündigung muss schriftlich erfolgen.",
        },
      ),
    ],
    doc: {
      kind: "合同第 7 页的小字",
      title: "§ 7 Laufzeit und Kündigung",
      de: [
        "Die Mindestlaufzeit beträgt 24 Monate.",
        "Eine Kündigung ist nur schriftlich möglich.",
        "Kündigungen gehen an den Kundenservice ganz hinten in der Vertragshalle.",
      ],
      zh: [
        "最短合同期为 24 个月。",
        "只能书面解约。",
        "解约函交到合同馆最里面的客服处。",
      ],
    },
    goal: "r7-c8",
    thanks: [
      "Puh, gut, dass du da warst! Ich lese das zu Hause noch mal.",
      "呼，幸好有你在！我回家再好好读一遍。",
    ],
  },
  // ---- 第 9 区 工坊城 · 求职、职场 (Passiv Präteritum, Genitiv) ----
  {
    id: "t9-beratung",
    region: 9,
    scene: "r9-a2",
    from: 81,
    who: "Herr Nowak（找工作的人）",
    title: "进修咨询在哪儿？",
    intro:
      "Herr Nowak 是从波兰来的电工，想咨询怎么让他的文凭在德国被承认。可咨询处不在原来的房间了。",
    talk: [
      T(
        "Ich suche die Beratung für Weiterbildung. Wo ist sie?",
        "我找进修咨询处，在哪儿？",
        "回答：咨询处被挪到「进修」那间屋了。",
        [/\braum\b|verlegt|umgezogen/],
        "Die ist jetzt im Raum „Weiterbildung“.",
        {
          plus: [/\b(wurde|worden)\b/],
          plusModel: "Die Beratung wurde in den Raum „Weiterbildung“ verlegt.",
        },
      ),
      T(
        "Mein Abschluss ist aus Polen. Gilt der hier?",
        "我的文凭是波兰的。在这儿有效吗？",
        "回答：得先办认证。",
        [/anerkenn|anerkannt|antrag|beantrag/],
        "Noch nicht. Sie brauchen erst eine Anerkennung.",
        {
          plus: [/\b(muss|wird)\b.*(anerkannt|beantragt)/],
          plusModel: "Der Abschluss muss erst anerkannt werden.",
        },
      ),
      T(
        "Wessen Unterschrift brauche ich dafür?",
        "要谁的签名？",
        "回答：要你以前学校校长的签名。",
        [/direktor|leiter|rektor|schule/],
        "Die von Ihrem Schulleiter.",
        {
          plus: [/\b(des|der|ihres|ihrer) (\w+ )?(\w*(direktors|leiters|rektors)|\w*(leiterin|direktorin|rektorin))\b/],
          plusModel: "Die Unterschrift des Direktors Ihrer Schule.",
        },
      ),
    ],
    doc: {
      kind: "招聘街的告示",
      title: "Infotag Weiterbildung",
      de: [
        "Die Beratung wurde in den Raum „Weiterbildung“ verlegt.",
        "Thema heute: Anerkennung von Abschlüssen aus dem Ausland.",
        "Bitte bringen Sie Ihre Zeugnisse mit.",
      ],
      zh: ["咨询处已挪到「进修」室。", "今天的主题：外国文凭的认证。", "请带上您的证书。"],
    },
    goal: "r9-a5",
    thanks: [
      "Danke! Vielleicht arbeite ich bald wieder als Elektriker.",
      "谢谢！也许我很快又能当电工了。",
    ],
  },
  {
    id: "t9-unfall",
    region: 9,
    scene: "r9-b5",
    from: 84,
    who: "Herr Kaya（工人）",
    title: "手指被割伤了",
    intro:
      "工人 Herr Kaya 在车间被机器割破了手指，血流个不停。墙上挂着一块安全须知。",
    talk: [
      T(
        "Ich habe mich an der Maschine geschnitten!",
        "我被机器割伤了！",
        "回答：急救箱在车间尽头。",
        [/verband|erste hilfe|pflaster|\bhinten\b|\bende\b/],
        "Der Verbandskasten hängt ganz hinten.",
        {
          plus: [/\bam ende der werkstatt\b/],
          plusModel: "Der Verbandskasten hängt am Ende der Werkstatt.",
        },
      ),
      T(
        "Muss ich das melden?",
        "这事要报告吗？",
        "回答：要，事故必须马上报告。",
        [YES, /^(?!.*\bnein\b).*(meister|melden|gemeldet|sofort)/],
        "Ja, sofort dem Meister.",
        {
          plus: [/\b(muss|wird)\b.*\bgemeldet\b/],
          plusModel: "Ja, jeder Unfall muss sofort gemeldet werden.",
        },
      ),
      T(
        "Der Meister fragt bestimmt, wie das passiert ist.",
        "师傅肯定会问怎么出的事。",
        "回答：告诉他，机器的盖子开着。",
        [/deckel|klappe|maschine|\boffen\b/],
        "Sagen Sie ihm, dass der Deckel offen war.",
        {
          plus: [/\b(deckel|klappe) der maschine\b/],
          plusModel: "Sagen Sie ihm, dass der Deckel der Maschine offen war.",
        },
      ),
    ],
    doc: {
      kind: "车间的安全须知",
      title: "Sicherheit in der Werkstatt",
      de: [
        "Erste Hilfe: Der Verbandskasten hängt am Ende der Werkstatt.",
        "Jeder Unfall wird sofort dem Meister gemeldet.",
        "Maschinen nur mit geschlossenem Deckel benutzen!",
      ],
      zh: [
        "急救：急救箱挂在车间尽头。",
        "任何事故都要马上报告师傅。",
        "机器只能在盖子关好时使用！",
      ],
    },
    goal: "r9-b8",
    thanks: [
      "Danke dir! Das war knapp.",
      "谢谢你！刚才真险。",
    ],
  },
  {
    id: "t9-zeugnis",
    region: 9,
    scene: "r9-c3",
    from: 87,
    who: "Frau Schulte（前员工）",
    title: "工作证明没收到",
    intro:
      "Frau Schulte 上个月离职了，新公司要她交工作证明（Arbeitszeugnis），可她一直没收到。",
    talk: [
      T(
        "Ich warte seit Wochen auf mein Arbeitszeugnis.",
        "我等工作证明已经好几个星期了。",
        "回答：证明上周就寄出去了。",
        [/schickt|\bpost\b|versendet|letzte woche/],
        "Das haben wir letzte Woche geschickt.",
        { plus: [/\b(wurde|wurden|worden)\b/], plusModel: "Die Zeugnisse wurden letzte Woche verschickt." },
      ),
      T(
        "Aber bei mir ist nichts angekommen!",
        "可我什么也没收到！",
        "回答：那您可以去前台取。",
        [/empfang|\babholen\b|eingang|\bholen\b/],
        "Dann können Sie es am Empfang abholen.",
      ),
      T(
        "Was steht eigentlich in so einem Zeugnis?",
        "这种证明里到底写什么？",
        "回答：写您做过的工作和上司的评价。",
        [/bewert|beurteil|aufgaben|\barbeit\w*\b|leistung|gemacht/],
        "Ihre Aufgaben und wie gut Sie gearbeitet haben.",
        {
          plus: [/\b(bewertung|beurteilung) (des|der|ihres|ihrer) \w+/],
          plusModel: "Ihre Aufgaben und die Bewertung Ihres Chefs.",
        },
      ),
    ],
    doc: {
      kind: "人事楼的通知",
      title: "Arbeitszeugnisse",
      de: [
        "Alle Arbeitszeugnisse wurden letzte Woche verschickt.",
        "Ihr Zeugnis ist nicht angekommen?",
        "Abholung am Empfang, am Eingang vom Personalbüro.",
      ],
      zh: [
        "所有工作证明上周已寄出。",
        "您的证明没收到？",
        "请到人事楼入口的前台领取。",
      ],
    },
    goal: "r9-c1",
    thanks: [
      "Danke! Dann kann ich es morgen der neuen Firma geben.",
      "谢谢！那我明天就能交给新公司了。",
    ],
  },
  // ---- 第 10 区 电波塔 · 媒体、新闻、科技 (wegen, trotz, während) ----
  {
    id: "t10-sender",
    region: 10,
    scene: "r10-a9",
    from: 91,
    who: "Herr Vogt（老人）",
    title: "电台不见了",
    intro:
      "Herr Vogt 每天早上听「电波塔电台」，今天收音机里只剩沙沙声。报刊亭贴着电台的通知。",
    talk: [
      T(
        "Mein Sender ist weg! Nur noch Rauschen.",
        "我的电台没了！只剩沙沙声。",
        "回答：因为施工，频率换了。",
        [/frequenz|baustelle|bauarbeit|gebaut|\b98\b/],
        "Der hat jetzt eine neue Frequenz.",
        {
          plus: [/\bwegen (der )?bauarbeiten\b/],
          plusModel: "Wegen der Bauarbeiten gibt es eine neue Frequenz.",
        },
      ),
      T(
        "Welche denn?",
        "换成哪个了？",
        "回答：98.4。",
        [/\b98( komma)? 4\b/],
        "98,4.",
        { best: [/\b98( komma)? 4\b/] },
      ),
      T(
        "Und das Morgenprogramm läuft trotzdem?",
        "早间节目还照常播吗？",
        "回答：对，尽管施工，节目照常。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(normal|laeuft|wie immer)/],
        "Ja, ganz normal.",
        {
          plus: [/\btrotz (der )?bauarbeiten\b/],
          plusModel: "Ja, trotz der Bauarbeiten läuft alles normal.",
        },
      ),
    ],
    doc: {
      kind: "电台的通知",
      title: "Radio Funkturm informiert",
      de: [
        "Wegen Bauarbeiten senden wir ab heute auf 98,4.",
        "Trotz der Bauarbeiten läuft das Programm normal.",
        "Unser Studio finden Sie jetzt beim Radiosender in der Zeitungsgasse.",
      ],
      zh: [
        "因为施工，从今天起我们在 98.4 播出。",
        "尽管施工，节目照常。",
        "我们的演播室现在在报刊街的电台那儿。",
      ],
    },
    goal: "r10-a10",
    thanks: [
      "Ah, da ist er wieder! Danke schön!",
      "啊，又听到了！太谢谢了！",
    ],
  },
  {
    id: "t10-falsch",
    region: 10,
    scene: "r10-b7",
    from: 94,
    who: "Mia（中学生）",
    title: "大桥封了？",
    intro:
      "中学生 Mia 刷到一条消息：「大桥封了，别出门！」大家都在转发。她和你很熟，对她用 du。",
    talk: [
      T(
        "Hast du gesehen? Die Brücke ist gesperrt! Alle teilen das!",
        "你看到了吗？大桥封了！大家都在转！",
        "回答：那是假消息。",
        [/falsch|\bfake\b|stimmt (doch |gar |ueberhaupt )*nicht|nicht wahr|\bluege\b|quatsch|unsinn|geruecht/],
        "Das stimmt nicht, das ist eine Falschmeldung.",
      ),
      T(
        "Woher weißt du das?",
        "你怎么知道？",
        "回答：警察发了声明。",
        [/polizei/],
        "Das hat die Polizei geschrieben.",
      ),
      T(
        "Während ich das gelesen habe, hatte es schon 500 Likes!",
        "我看的时候它已经有 500 个赞了！",
        "回答：所以转发之前要先查一查。",
        [/pruef|check|nachsehen|nachschauen|kontrollier|nicht (gleich|sofort|einfach|alles) .*teil/],
        "So was muss man erst prüfen.",
        { plus: [/\bbevor\b|\bvor dem teilen\b/], plusModel: "Bevor du etwas teilst, musst du es prüfen." },
      ),
    ],
    doc: {
      kind: "警察的声明",
      title: "Die Polizei informiert",
      de: [
        "Die Nachricht über eine gesperrte Brücke ist falsch.",
        "Bitte teilen Sie sie nicht weiter.",
        "Fragen? Kommen Sie zu unserem Posten in der Digitalgasse, bei den Polizisten.",
      ],
      zh: [
        "大桥被封的消息是假的。",
        "请不要再转发。",
        "有疑问？到数码巷我们的岗亭来，找警察。",
      ],
    },
    goal: "r10-b5",
    thanks: [
      "Okay, ich lösche meinen Post. Peinlich!",
      "好吧，我把帖子删了。太丢人了！",
    ],
  },
  {
    id: "t10-gast",
    region: 10,
    scene: "r10-c4",
    from: 97,
    who: "Frau Cordes（主持人）",
    title: "嘉宾找不到了",
    intro:
      "主持人 Frau Cordes 的直播还有二十分钟开始，嘉宾还没到。播音楼里贴着节目安排。",
    talk: [
      T(
        "Mein Gast ist noch nicht da! Wo kann er sein?",
        "我的嘉宾还没到！他能在哪儿？",
        "回答：彩排的时候嘉宾要去播音楼尽头的演播室报到。",
        [/studio|\bende\b|\bhinten\b/],
        "Vielleicht im Studio am Ende vom Sendehaus.",
        {
          plus: [/\bwaehrend der probe\b/],
          plusModel: "Während der Probe melden sich die Gäste im Studio am Ende.",
        },
      ),
      T(
        "Warum ist er so spät?",
        "他怎么这么晚？",
        "回答：因为堵车。",
        [/\bstaus?\b|verkehr/],
        "Er steht im Stau.",
        {
          plus: [/\bwegen (des |dem |eines |einem )?(staus?|verkehrs?)\b/],
          plusModel: "Wegen des Staus auf der Brücke.",
        },
      ),
      T(
        "Die Sendung beginnt trotzdem pünktlich, oder?",
        "节目还是准时开始吧？",
        "回答：对，尽管堵车，节目还是准时开始。",
        [YES, /^(?!.*\b(nein|nicht)\b).*puenktlich/],
        "Ja, ganz pünktlich.",
        {
          plus: [/\btrotz (des |dem )?(staus?|verkehrs?)\b/],
          plusModel: "Ja, trotz des Staus beginnt sie pünktlich.",
        },
      ),
    ],
    doc: {
      kind: "节目安排",
      title: "Talkshow „Stadtgespräch“",
      de: [
        "Beginn: 20:15 Uhr, live.",
        "Gäste melden sich während der Probe im Studio am Ende vom Sendehaus.",
        "Wegen Stau auf der Brücke: bitte früher losfahren.",
      ],
      zh: [
        "开始：20:15，直播。",
        "嘉宾在彩排期间到播音楼尽头的演播室报到。",
        "桥上堵车，请提早出发。",
      ],
    },
    goal: "r10-c14",
    thanks: [
      "Da ist er! Sie haben meine Sendung gerettet.",
      "他来了！您救了我的节目。",
    ],
  },
  // ---- 第 12 区 心巷 · 人际关系、情感 (entweder … oder, sowohl … als auch, weder … noch, seit, bis) ----
  {
    id: "t12-hund",
    region: 12,
    scene: "r12-a4",
    from: 111,
    who: "Frau Pohl（邻居）",
    title: "狗跑丢了",
    intro:
      "邻居 Frau Pohl 的小狗早上跑丢了，她在巷子里来回找。墙上有一张孩子们贴的纸条。",
    talk: [
      T(
        "Haben Sie meinen Hund gesehen? Seit heute Morgen ist er weg!",
        "您见过我的狗吗？从早上起它就不见了！",
        "回答：没有，我既没看见也没听见。",
        [NO, /\bweder\b/],
        "Nein, leider nicht.",
        { plus: [/\bweder\b.*\bnoch\b/], plusModel: "Nein, ich habe ihn weder gesehen noch gehört." },
      ),
      T(
        "Was soll ich jetzt machen?",
        "我现在该怎么办？",
        "回答：要么去问邻居，要么贴寻狗启事。",
        [/nachbar|zettel|plakat|such|aushang|tierheim/],
        "Fragen Sie doch mal die Nachbarn.",
        {
          plus: [/\bentweder\b.*\boder\b/],
          plusModel: "Entweder fragen Sie die Nachbarn oder Sie hängen Zettel auf.",
        },
      ),
      T(
        "Würden Sie mir suchen helfen?",
        "您能帮我一起找吗？",
        "回答：好，我帮您，直到找到为止。",
        [YES, /^(?!.*\b(nein|nicht|leider)\b).*(helf|suche)/],
        "Ja, natürlich!",
        { plus: [/\bbis\b/], plusModel: "Klar, ich helfe Ihnen, bis wir ihn finden." },
      ),
    ],
    doc: {
      kind: "孩子们贴的纸条",
      title: "Hund gefunden!",
      de: [
        "Wir haben einen kleinen braunen Hund gefunden!",
        "Er wartet bei uns im Garten der Gemeinschaft (Hausgemeinschaft Nr. 5).",
        "Er hat schon Wasser bekommen. Lena und Tim",
      ],
      zh: [
        "我们捡到一只棕色的小狗！",
        "它在我们公共花园里等着（5 号楼的大家）。",
        "已经给它喝过水了。Lena 和 Tim",
      ],
    },
    goal: "r12-a5",
    thanks: [
      "Bello! Danke, danke! Sie sind ein Engel.",
      "Bello！谢谢，谢谢！您真是天使。",
    ],
  },
  {
    id: "t12-streit",
    region: 12,
    scene: "r12-b3",
    from: 114,
    who: "Jonas（朋友）",
    title: "和好友吵翻了",
    intro:
      "Jonas 和好朋友 Sara 上周五大吵一架，Sara 一直不理他。她刚给 Jonas 发了一条短信。对 Jonas 用 du。",
    talk: [
      T(
        "Sara redet nicht mehr mit mir. Seit Freitag!",
        "Sara 不跟我说话了。从星期五开始！",
        "回答：她既难过又生气。",
        [/traurig|wuetend|\bsauer\b|verletzt|\bboese\b|enttaeuscht/],
        "Sie ist traurig und wütend.",
        { plus: [/\bsowohl\b.*\bals auch\b/], plusModel: "Sie ist sowohl traurig als auch wütend." },
      ),
      T(
        "Soll ich ihr schreiben oder sie anrufen?",
        "我该给她写信还是打电话？",
        "回答：都别，直接去找她。",
        [/\bgeh\w*\b|besuch|direkt|persoenlich|\btriff\b|zu ihr|vorbei/],
        "Geh einfach zu ihr.",
        { plus: [/\bweder\b.*\bnoch\b/], plusModel: "Weder noch. Geh einfach zu ihr." },
      ),
      T(
        "Und was sage ich dann?",
        "那我说什么？",
        "回答：说「对不起，从周五起我一直在想这事」。",
        [/leid|entschuldig|\bsorry\b|verzeih/],
        "Sag einfach: Es tut mir leid.",
        {
          plus: [/\bseit freitag\b/],
          plusModel: "Sag, dass es dir leidtut und dass du seit Freitag daran denkst.",
        },
      ),
    ],
    doc: {
      kind: "Sara 的短信",
      title: "Nachricht von Sara",
      de: [
        "Jonas, ich bin sowohl traurig als auch wütend.",
        "Wenn du reden willst: Ich bin am Ende der Gefühlsgasse, beim Pfannkuchen-Stand.",
        "Aber nur, wenn du es ernst meinst.",
      ],
      zh: [
        "Jonas，我又难过又生气。",
        "你要是想谈：我在情绪街尽头的煎饼摊。",
        "但只有你是认真的才来。",
      ],
    },
    goal: "r12-b11",
    thanks: [
      "Danke. Ich gehe jetzt zu ihr – ohne Ausreden.",
      "谢谢。我这就去找她——不找借口。",
    ],
  },
  {
    id: "t12-geburtstag",
    region: 12,
    scene: "r12-c4",
    from: 117,
    who: "Herr Lindqvist（独居老人）",
    title: "没人记得的生日",
    intro:
      "Herr Lindqvist 一个人住在冷漠之屋，今天是他八十岁生日，没有一个人打电话来。门上贴着一张邀请。",
    talk: [
      T(
        "Heute ist mein Geburtstag, aber niemand ruft an.",
        "今天是我生日，可没人打电话来。",
        "回答：生日快乐！",
        [/alles (gute|liebe)|glueckwunsch|gratul/],
        "Alles Gute zum Geburtstag!",
      ),
      T(
        "Ach, ich bin seit Jahren allein.",
        "唉，我一个人好多年了。",
        "回答：今天三点到七点有邻里聚会，您一起来吧。",
        [/\bfest\b|\bfeier\b|party|\bkomm\w*\b|treffen|nachbar/],
        "Kommen Sie doch heute zum Fest!",
        {
          plus: [/\bvon (15|3)( uhr)? bis\b|\bbis (19|7)\b/],
          plusModel: "Kommen Sie zum Fest, von 15 bis 19 Uhr.",
        },
      ),
      T(
        "Ich kenne dort doch niemanden …",
        "可那儿我谁也不认识……",
        "回答：您既能吃蛋糕，也能认识新邻居。",
        [/kuchen|nachbar|kennen|nicht schlimm|macht (doch )?nichts|kein problem|\bleute\b/],
        "Da lernen Sie Ihre Nachbarn kennen.",
        {
          plus: [/\bsowohl\b.*\bals auch\b/],
          plusModel: "Sie können sowohl Kuchen essen als auch Nachbarn kennenlernen.",
        },
      ),
    ],
    doc: {
      kind: "门上的邀请",
      title: "Nachbarschaftsfest",
      de: [
        "Samstag, 15 bis 19 Uhr",
        "am Eingang vom Haus der Kälte",
        "Kuchen, Musik – alle sind willkommen!",
      ],
      zh: ["星期六，15 点到 19 点", "在冷漠之屋入口", "有蛋糕、有音乐——欢迎所有人！"],
    },
    goal: "r12-c1",
    thanks: [
      "Wissen Sie was? Ich komme. Und ich bringe meine Geige mit.",
      "您知道吗？我去。我还要带上我的小提琴。",
    ],
  },
  // ---- 第 13 区 议会堡 · 社会、政治、辩论 (Konjunktiv I, Funktionsverbgefüge) ----
  {
    id: "t13-kundgebung",
    region: 13,
    scene: "r13-a2",
    from: 121,
    who: "Herr Jansen（游客）",
    title: "广场上怎么这么多人",
    intro:
      "游客 Herr Jansen 要去市政厅办事，可市政广场上全是举着牌子的人。广场边贴着警察的通告。",
    talk: [
      T(
        "Was ist hier los? Warum sind hier so viele Leute?",
        "这儿怎么了？怎么这么多人？",
        "回答：这是集会，警察说四点结束。",
        [/\bdemo\w*\b|kundgebung|versammlung/],
        "Das ist eine Kundgebung, die geht bis 16 Uhr.",
        {
          plus: [/\blaut (der )?polizei\b|\bpolizei sagt\b|\bsie ende\b/],
          plusModel: "Das ist eine Kundgebung. Laut Polizei endet sie um 16 Uhr.",
        },
      ),
      T(
        "Wie viele Leute sind das?",
        "有多少人？",
        "回答：据主办方说，约 2000 人。",
        [/\b2000\b/],
        "Ungefähr 2000.",
        {
          best: [/\b2000\b/],
          plus: [/\blaut (dem )?veranstalter\w*\b|\bveranstalter (sagt|sagen|sprechen|spricht)\b/],
          plusModel: "Laut Veranstalter etwa 2000.",
        },
      ),
      T(
        "Ich muss aber ins Rathaus. Geht das noch?",
        "可我得进市政厅。还进得去吗？",
        "回答：可以，侧门开着，在广场尽头。",
        [YES, /^(?!.*\bnein\b).*(seiteneingang|seitentuer|\bende\b|\bhinten\b)/],
        "Ja, der Seiteneingang ist offen.",
        { best: [/seiteneingang|seitentuer|\bende\b|\bhinten\b/] },
      ),
    ],
    doc: {
      kind: "警察通告",
      title: "Hinweis der Polizei",
      de: [
        "Die Kundgebung auf dem Rathausplatz endet um 16 Uhr.",
        "Laut Veranstalter nehmen etwa 2000 Personen teil.",
        "Besucher des Rathauses nutzen bitte den Seiteneingang am Ende des Rathausplatzes.",
      ],
      zh: [
        "市政广场的集会 16 点结束。",
        "据主办方称约有 2000 人参加。",
        "去市政厅的人请走市政广场尽头的侧门。",
      ],
    },
    goal: "r13-a9",
    thanks: [
      "Danke! Und jetzt verstehe ich sogar, worum es geht.",
      "谢谢！现在我连他们在争什么都明白了。",
    ],
  },
  {
    id: "t13-protokoll",
    region: 13,
    scene: "r13-b3",
    from: 124,
    who: "Elif（大学生）",
    title: "议会决定了什么？",
    intro:
      "大学生 Elif 要为校报写一篇议会报道，可她睡过头，错过了昨天的会。报亭街贴着市政府的新闻稿。对她用 du。",
    talk: [
      T(
        "Was hat der Rat gestern beschlossen?",
        "议会昨天决定了什么？",
        "说（转述）：据说公交票要变便宜。",
        [/\bbus\w*\b|ticket|billig|guenstig/],
        "Das Busticket wird billiger.",
        {
          plus: [/\b(soll|sollen|angeblich|werde|wuerden)\b|\bes heisst\b/],
          plusModel: "Das Busticket soll billiger werden.",
        },
      ),
      T(
        "Und ab wann?",
        "从什么时候开始？",
        "回答：明年一月生效。",
        [/januar/],
        "Ab Januar.",
        { plus: [/\bin kraft\b/], plusModel: "Die Regel tritt im Januar in Kraft." },
      ),
      T(
        "Wo finde ich das ganze Protokoll?",
        "完整的会议记录在哪儿？",
        "回答：在报亭街口的市民办公室放着。",
        [/buergerbuero|kioskgasse/],
        "Im Bürgerbüro.",
        { plus: [/\bliegt\b.*\baus\b/], plusModel: "Es liegt im Bürgerbüro am Eingang der Kioskgasse aus." },
      ),
    ],
    doc: {
      kind: "新闻稿",
      title: "Pressemitteilung der Stadt",
      de: [
        "Der Rat hat beschlossen: Das Busticket wird um 20 Prozent günstiger.",
        "Die Regel tritt im Januar in Kraft.",
        "Das Protokoll liegt im Bürgerbüro am Eingang der Kioskgasse aus.",
      ],
      zh: [
        "议会决定：公交票便宜 20%。",
        "新规一月生效。",
        "会议记录放在报亭街口的市民办公室，可供查阅。",
      ],
    },
    goal: "r13-b1",
    thanks: [
      "Danke! Jetzt kann ich den Artikel noch heute schreiben.",
      "谢谢！今天就能把文章写完了。",
    ],
  },
  {
    id: "t13-debatte",
    region: 13,
    scene: "r13-c5",
    from: 127,
    who: "Dr. Okafor（辩论社指导老师）",
    title: "辩论缺一个人",
    intro:
      "大学辩论社今晚辩「16 岁能不能投票」，一位辩手病了。指导老师 Dr. Okafor 想请你顶上。",
    talk: [
      T(
        "Uns fehlt eine Rednerin oder ein Redner. Sind Sie für oder gegen das Wahlrecht ab 16?",
        "我们缺一位辩手。您赞成还是反对 16 岁投票？",
        "回答：我赞成。",
        [/\bdafuer\b|\bfuer\b|\bdagegen\b|\bgegen\b/],
        "Ich bin dafür.",
      ),
      T(
        "Und warum?",
        "为什么？",
        "回答：因为年轻人同样受政治决定的影响。",
        [/jugend|\bjung\w*\b|betroffen|betrifft|entscheid|zukunft/],
        "Weil politische Entscheidungen auch junge Leute betreffen.",
      ),
      T(
        "Ein Gegner sagt, Sechzehnjährige seien zu jung. Was antworten Sie?",
        "一位对手说 16 岁太年轻。您怎么回？",
        "回答：他说他们太年轻，可很多人消息很灵通。",
        [/informiert|wissen|interess|nicht zu jung|alt genug/],
        "Viele sind aber sehr gut informiert.",
        {
          plus: [/\bseien\b|\bzwar\b.*\baber\b/],
          plusModel: "Er sagt, sie seien zu jung, aber viele sind gut informiert.",
        },
      ),
    ],
    doc: {
      kind: "礼堂的海报",
      title: "Debattierclub",
      de: [
        "Heute, 19 Uhr: „Wahlrecht ab 16?“",
        "Treffpunkt: Hörsaal am Ende der Aula.",
        "Gäste sind willkommen.",
      ],
      zh: ["今天 19 点：「16 岁投票？」", "地点：大学礼堂尽头的阶梯教室。", "欢迎旁听。"],
    },
    goal: "r13-c9",
    thanks: [
      "Überzeugend! Wir sehen uns um 19 Uhr.",
      "很有说服力！19 点见。",
    ],
  },
  // ---- 第 14 区 铸币场 · 经济、消费、环境 (sich lassen / sein + zu, aufgrund, bezüglich) ----
  {
    id: "t14-tafel",
    region: 14,
    scene: "r14-a1",
    from: 131,
    who: "Frau Kowalski（退休老人）",
    title: "什么都贵了",
    intro:
      "退休的 Frau Kowalski 拿着空钱包站在交易所门口：物价涨得太快，她这个月快买不起吃的了。",
    talk: [
      T(
        "Alles ist so teuer geworden! Ich kann mir kaum noch Essen leisten.",
        "什么都贵了！我快买不起吃的了。",
        "回答：因为物价上涨，食物银行现在每周二发放。",
        [/\btafel\b|dienstag/],
        "Gehen Sie doch zur Tafel, die hat jeden Dienstag offen.",
        {
          plus: [/\baufgrund\b|\binfolge\b/],
          plusModel: "Aufgrund der hohen Preise gibt es die Tafel jetzt jeden Dienstag.",
        },
      ),
      T(
        "Muss man sich da anmelden?",
        "要登记吗？",
        "回答：要，在那儿就能直接办。",
        [YES, /^(?!.*\bnein\b).*(anmeld|vor ort|\bdort\b|\bdirekt\b)/],
        "Ja, aber das geht direkt dort.",
        {
          plus: [/\blaesst sich\b|\bist\b.*\bzu erledigen\b/],
          plusModel: "Ja, aber das lässt sich vor Ort erledigen.",
        },
      ),
      T(
        "Und wo genau ist das?",
        "具体在哪儿？",
        "回答：在交易所尽头，2 号厅。",
        [/\bende\b|\bhalle\b|boerse/],
        "In Halle 2, am Ende der Börse.",
      ),
    ],
    doc: {
      kind: "交易所门口的告示",
      title: "Die Tafel informiert",
      de: [
        "Aufgrund gestiegener Preise: Ausgabe jetzt jeden Dienstag.",
        "Ort: am Ende der Börse, Halle 2.",
        "Die Anmeldung lässt sich vor Ort erledigen.",
      ],
      zh: [
        "因物价上涨：现在每周二发放。",
        "地点：交易所尽头，2 号厅。",
        "登记可以现场办理。",
      ],
    },
    goal: "r14-a9",
    thanks: [
      "Danke. Es ist mir ein bisschen peinlich, aber ich gehe hin.",
      "谢谢。有点不好意思，但我会去的。",
    ],
  },
  {
    id: "t14-reklamation",
    region: 14,
    scene: "r14-b2",
    from: 134,
    who: "Herr Dietz（网购的人）",
    title: "快递到了是坏的",
    intro:
      "Herr Dietz 网购的台灯寄到时碎成了两半。商场废墟里贴着关于网购退换货的说明。",
    talk: [
      T(
        "Meine Bestellung ist kaputt angekommen. Kann man das reklamieren?",
        "我买的东西到了是坏的。能投诉吗？",
        "回答：可以，在客户柜台就能办。",
        [YES, /schalter|kundenservice/],
        "Ja, am Kundenschalter.",
        {
          plus: [/\blaesst sich\b|\bist\b.*\bzu reklamieren\b/],
          plusModel: "Ja, das lässt sich am Kundenschalter reklamieren.",
        },
      ),
      T(
        "Brauche ich die Rechnung?",
        "要发票吗？",
        "回答：要，网购的投诉都得带发票。",
        [YES, /^(?!.*\bnein\b).*rechnung/],
        "Ja, bei Online-Bestellungen brauchen Sie die Rechnung.",
      ),
      T(
        "Bekomme ich mein Geld zurück?",
        "钱能退回来吗？",
        "回答：可以选退款或者换货。",
        [YES, /\bgeld\b|tausch|zurueck|erstatt/],
        "Ja, oder Sie tauschen die Ware um.",
        { best: [/\bgeld\b|tausch|zurueck|erstatt/] },
      ),
    ],
    doc: {
      kind: "退换货说明",
      title: "Reklamationen",
      de: [
        "Reklamationen bezüglich Online-Bestellungen werden nur am Kundenschalter angenommen.",
        "Sie finden ihn in der Kaufhausruine, bei den Kunden.",
        "Bitte bringen Sie die Rechnung mit.",
      ],
      zh: [
        "网购商品的投诉只在客户柜台受理。",
        "柜台在商场废墟里，「顾客」那儿。",
        "请带上发票。",
      ],
    },
    goal: "r14-b6",
    thanks: [
      "Danke! Die Lampe war ein Geschenk – ich brauche sie bis Samstag.",
      "谢谢！这台灯是礼物——星期六前我得拿到。",
    ],
  },
  {
    id: "t14-kuehlschrank",
    region: 14,
    scene: "r14-c2",
    from: 137,
    who: "Herr Baumann（住户）",
    title: "旧冰箱扔哪儿？",
    intro:
      "Herr Baumann 推着一台旧冰箱，打算趁没人看见扔在垃圾山脚下。旁边立着回收站的牌子。",
    talk: [
      T(
        "Ich stelle den alten Kühlschrank einfach hier ab. Geht schon, oder?",
        "我把旧冰箱放这儿就行了吧？",
        "回答：不行，这会被罚款。",
        [/\b(nein|nicht|verboten)\b|bussgeld|strafe/],
        "Nein, dafür gibt es ein Bußgeld.",
      ),
      T(
        "Und wohin damit?",
        "那放哪儿？",
        "回答：电器可以免费交到回收站。",
        [/wertstoffhof|recycling|kostenlos|umsonst/],
        "Elektrogeräte können Sie kostenlos beim Wertstoffhof abgeben.",
        {
          plus: [/\b(laesst|lassen) sich\b|\b(ist|sind)\b.*\babzugeben\b/],
          plusModel: "Elektrogeräte lassen sich kostenlos beim Wertstoffhof abgeben.",
        },
      ),
      T(
        "Und wo ist der?",
        "回收站在哪儿？",
        "回答：在垃圾山入口。",
        [/eingang|muellberg/],
        "Am Eingang vom Müllberg.",
      ),
    ],
    doc: {
      kind: "回收站的牌子",
      title: "Wertstoffhof",
      de: [
        "Elektrogeräte sind hier kostenlos abzugeben.",
        "Annahme am Eingang des Müllbergs, Montag bis Samstag 8 bis 16 Uhr.",
        "Infolge illegaler Entsorgung drohen Bußgelder bis 5000 Euro.",
      ],
      zh: [
        "电器可在此免费交投。",
        "收件处在垃圾山入口，周一到周六 8 点到 16 点。",
        "非法丢弃最高罚款 5000 欧。",
      ],
    },
    goal: "r14-c1",
    thanks: [
      "Na gut, du hast recht. Hilfst du mir beim Schieben?",
      "好吧，你说得对。帮我推一下？",
    ],
  },
  // ---- 第 16 区 面具剧场 · 文化、艺术、科学、教育 (Partizipialattribut, Konjunktiv II Vergangenheit) ----
  {
    id: "t16-maske",
    region: 16,
    scene: "r16-a4",
    from: 151,
    who: "Frau Weidner（演员）",
    title: "首演前面具不见了",
    intro:
      "还有十分钟首演，女演员 Frau Weidner 的面具不见了。服装部在化妆镜上留了一张纸条。",
    talk: [
      T(
        "In zehn Minuten ist Premiere und meine Maske ist weg!",
        "还有十分钟首演，我的面具不见了！",
        "回答：修好的面具在后台尽头。",
        [/\bende\b|\bhinten\b|\w*lager\b|hinterbuehne|repariert/],
        "Die liegt ganz hinten im Kostümlager.",
        { plus: [/\breparierte maske\b/], plusModel: "Die reparierte Maske liegt am Ende der Hinterbühne." },
      ),
      T(
        "Wer hat sie denn repariert?",
        "谁修的？",
        "回答：服装部，昨天晚上修的。",
        [/kostuem|schneider|gestern/],
        "Die Kostümabteilung, gestern Abend.",
      ),
      T(
        "Hätte man mir das nicht sagen können?!",
        "就不能早点告诉我吗？！",
        "回答：是啊，本来应该早点告诉您的。",
        [YES, /\bleid\b|\bsorry\b|\brecht\b|entschuldig|\bhaette\b/],
        "Stimmt, das tut mir leid.",
        {
          plus: [/\bhaette\b.*\b(sollen|muessen|koennen)\b/],
          plusModel: "Doch, das hätte man Ihnen früher sagen sollen.",
        },
      ),
    ],
    doc: {
      kind: "服装部的纸条",
      title: "An Frau Weidner",
      de: [
        "Ihre Maske ist gestern kaputtgegangen.",
        "Die reparierte Maske liegt im Kostümlager am Ende der Hinterbühne.",
        "Toi, toi, toi für die Premiere!",
      ],
      zh: [
        "您的面具昨天坏了。",
        "修好的面具在后台尽头的服装库里。",
        "祝首演顺利！",
      ],
    },
    goal: "r16-a9",
    thanks: [
      "Gerettet! Bleiben Sie zur Vorstellung? Ich schenke Ihnen eine Karte.",
      "得救了！您留下来看演出吗？我送您一张票。",
    ],
  },
  {
    id: "t16-schueler",
    region: 16,
    scene: "r16-b7",
    from: 154,
    who: "Herr Gruber（老师）",
    title: "学生走丢了",
    intro:
      "Herr Gruber 带一个班参观博物馆，点名时少了一个学生。刚才博物馆的广播里说了什么。",
    talk: [
      T(
        "Einer meiner Schüler fehlt! Haben Sie die Durchsage gehört?",
        "我少了一个学生！您听到广播了吗？",
        "回答：听到了，Paul 在入口的问讯处等着。",
        [/eingang|information|\bpaul\b/],
        "Ja, Paul wartet am Informationsschalter.",
      ),
      T(
        "Wie konnte das nur passieren?",
        "怎么会这样？",
        "回答：他大概在看那块曾经被偷、后来找回的玉。",
        [/\bjade\w*\b|\bstein\b/],
        "Er wollte sich bestimmt die Jade ansehen.",
        {
          plus: [/\b(gestohlene|wiedergefundene|zurueckgekehrte)\w* jade\b/],
          plusModel: "Er hat sich wohl die gestohlene Jade angesehen.",
        },
      ),
      T(
        "Ich hätte besser aufpassen müssen.",
        "我本该看紧一点的。",
        "回答：别自责，这种事谁都可能碰上。",
        [/passier|\bjedem\b|nicht (so )?schlimm|vorwuerfe|vorwurf|kein problem/],
        "Machen Sie sich keine Vorwürfe, das kann jedem passieren.",
      ),
    ],
    doc: {
      kind: "博物馆广播",
      title: "Durchsage",
      de: [
        "Achtung, eine Durchsage:",
        "Der zehnjährige Paul aus der Klasse 4b",
        "wartet am Informationsschalter beim Eingang des Museums.",
      ],
      zh: ["请注意，广播通知：", "4b 班十岁的 Paul", "在博物馆入口的问讯处等候。"],
    },
    goal: "r16-b1",
    thanks: [
      "Danke! Und jetzt halten sich alle an den Händen.",
      "谢谢！现在大家手拉着手走。",
    ],
  },
  {
    id: "t16-proben",
    region: 16,
    scene: "r16-c5",
    from: 157,
    who: "Dana（博士生）",
    title: "样品放坏了",
    intro:
      "博士生 Dana 的样品在桌上放了一夜，全变热了。实验室墙上贴着规定。她和你是同学，对她用 du。",
    talk: [
      T(
        "Meine Proben sind warm geworden! Ist alles kaputt?",
        "我的样品都变热了！全完了吗？",
        "回答：要冷藏的样品得放进冷藏室。",
        [/kuehl/],
        "Leider ja. Die gehören in den Kühlraum.",
        {
          plus: [/\b(zu kuehlende|gekuehlte)\w* proben\b|\bdie\b.*\bgekuehlt werden\b/],
          plusModel: "Proben, die gekühlt werden müssen, gehören in den Kühlraum.",
        },
      ),
      T(
        "Wo ist der Kühlraum?",
        "冷藏室在哪儿？",
        "回答：在实验室入口那边。",
        [/eingang/],
        "Im Eingangsbereich vom Labor.",
      ),
      T(
        "Hätte ich das gestern gewusst …",
        "要是我昨天就知道……",
        "回答：你要是早知道就不会出事了，下次就知道了。",
        [/naechste\w* mal|beim naechsten|jetzt weisst du/],
        "Nächstes Mal weißt du es.",
        {
          plus: [/\bhaettest du\b|\bwaere\b.*\bpassiert\b/],
          plusModel: "Hättest du es gewusst, wäre das nicht passiert. Nächstes Mal weißt du es.",
        },
      ),
    ],
    doc: {
      kind: "实验室规定",
      title: "Laborordnung § 4",
      de: [
        "Proben, die über Nacht gekühlt werden müssen,",
        "gehören in den Kühlraum im Eingangsbereich des Labors.",
        "Bitte beschriften Sie alle Proben mit Datum und Namen.",
      ],
      zh: [
        "需要过夜冷藏的样品",
        "放进实验室入口处的冷藏室。",
        "请在所有样品上写好日期和姓名。",
      ],
    },
    goal: "r16-c1",
    thanks: [
      "Danke. Ich fange morgen neu an – und diesmal richtig.",
      "谢谢。我明天重新来——这次好好来。",
    ],
  },
  // ---- 第 17 区 档案深处 · 历史、记忆 (hätte … sollen, sofern, indem, soweit) ----
  {
    id: "t17-feldpost",
    region: 17,
    scene: "r17-a3",
    from: 161,
    who: "Herr Sander（来查档案的人）",
    title: "祖父的战地信",
    intro:
      "Herr Sander 来找祖父 1944 年写回家的战地信。架子上那一格是空的，旁边夹着一张档案目录的便条。",
    talk: [
      T(
        "Ich suche die Feldpost meines Großvaters. Im Regal ist sie nicht.",
        "我找我祖父的战地信。架子上没有。",
        "回答：因为受潮，那批档案挪到最里面了。",
        [/\bhinten\b|letzten raum|\bende\b|verlegt|feucht/],
        "Die liegt jetzt ganz hinten, weil es hier zu feucht war.",
      ),
      T(
        "Darf ich die Briefe fotografieren?",
        "我能拍这些信吗？",
        "回答：只要不用闪光灯就可以。",
        [YES, /^(?!.*\bnein\b).*blitz/],
        "Ja, aber ohne Blitz.",
        { plus: [/\b(sofern|solange)\b/], plusModel: "Ja, sofern Sie keinen Blitz benutzen." },
      ),
      T(
        "Mein Vater hat sie nie gelesen. Er ist letztes Jahr gestorben.",
        "我父亲从没读过这些信。他去年去世了。",
        "回答：真遗憾，可惜他没能读到这些信。",
        [SORRY],
        "Das tut mir sehr leid. Schade, dass er sie nicht mehr lesen konnte.",
      ),
    ],
    doc: {
      kind: "档案目录的便条",
      title: "Findbuch – Hinweis",
      de: [
        "Bestand „Feldpost 1944–1945“:",
        "wegen Feuchtigkeit verlegt in den letzten Raum des Kellerarchivs.",
        "Fotografieren ohne Blitz erlaubt.",
      ],
      zh: [
        "「1944–1945 年战地信」卷宗：",
        "因受潮已移到地下档案室最里面的房间。",
        "可以拍照，但不能用闪光灯。",
      ],
    },
    goal: "r17-a9",
    thanks: [
      "Danke. Ich lese sie jetzt für ihn.",
      "谢谢。现在我替他读。",
    ],
  },
  {
    id: "t17-mikrofilm",
    region: 17,
    scene: "r17-b4",
    from: 164,
    who: "Frau Arslan（记者）",
    title: "1989 年的报纸",
    intro:
      "记者 Frau Arslan 要找 1989 年 11 月 10 日的报纸写纪念文章，可旧报库的架子上找不到。",
    talk: [
      T(
        "Ich brauche die Ausgabe vom 10. November 1989. Wo finde ich sie?",
        "我要 1989 年 11 月 10 日那期。在哪儿找？",
        "回答：那几年的报纸只能看缩微胶片。",
        [/mikrofilm/],
        "Diese Jahrgänge gibt es nur auf Mikrofilm.",
      ),
      T(
        "Und wie kann ich sie lesen?",
        "那怎么看？",
        "回答：把胶片放进入口那儿的阅读机就能看。",
        [/eingang|geraet/],
        "Am Eingang stehen Lesegeräte.",
        { plus: [/\bindem\b/], plusModel: "Indem Sie den Film am Eingang ins Lesegerät legen." },
      ),
      T(
        "Darf ich Kopien machen?",
        "能复印吗？",
        "回答：在版权允许的范围内可以。",
        [YES, /^(?!.*\bnein\b).*urheberrecht/],
        "Ja, wenn das Urheberrecht es erlaubt.",
        { plus: [/\b(soweit|sofern)\b/], plusModel: "Ja, soweit das Urheberrecht es erlaubt." },
      ),
    ],
    doc: {
      kind: "阅览须知",
      title: "Hinweis für Benutzer",
      de: [
        "Zeitungsjahrgänge 1980–1999 sind nur auf Mikrofilm einsehbar.",
        "Lesegeräte stehen am Eingang des Zeitungsarchivs.",
        "Kopien sind erlaubt, soweit das Urheberrecht es zulässt.",
      ],
      zh: [
        "1980–1999 年的报纸只能看缩微胶片。",
        "阅读机在旧报库入口。",
        "在版权允许范围内可以复印。",
      ],
    },
    goal: "r17-b1",
    thanks: [
      "Danke! Der Tag nach dem Mauerfall – da ist er.",
      "谢谢！柏林墙倒塌的第二天——找到了。",
    ],
  },
  {
    id: "t17-synagoge",
    region: 17,
    scene: "r17-c3",
    from: 167,
    who: "Emil（中学生）",
    title: "这里原来是什么？",
    intro:
      "中学生 Emil 跟着班级来纪念碑园，站在一块铜牌前不明白上面写的是什么。他问你。对他用 du。",
    talk: [
      T(
        "Was stand hier früher?",
        "这儿以前是什么？",
        "回答：1938 年以前这里是城里的犹太会堂。",
        [/synagoge/],
        "Bis 1938 stand hier die Synagoge der Stadt.",
      ),
      T(
        "Und warum ist sie weg?",
        "为什么没了？",
        "回答：1938 年 11 月被纳粹毁掉了。",
        [/zerstoert|verbrannt|\bbrand\b|\bnazis?\b|nationalsozialisten|angezuendet/],
        "Die Nazis haben sie im November 1938 zerstört.",
      ),
      T(
        "Kann man sie noch irgendwo sehen?",
        "现在还能在哪儿看到吗？",
        "回答：纪念碑园尽头有一个模型。",
        [/modell|\bende\b/],
        "Ja, am Ende vom Denkmalgarten steht ein Modell.",
      ),
    ],
    doc: {
      kind: "铜牌",
      title: "Gedenktafel",
      de: [
        "Hier stand bis 1938 die Synagoge der Stadt.",
        "Sie wurde in der Nacht zum 10. November 1938 zerstört.",
        "Ein Modell des Gebäudes steht am Ende des Denkmalgartens.",
      ],
      zh: [
        "1938 年以前，这里是本城的犹太会堂。",
        "它在 1938 年 11 月 10 日凌晨被毁。",
        "建筑的模型在纪念碑园尽头。",
      ],
    },
    goal: "r17-c9",
    thanks: [
      "Danke. Das erzähle ich meiner Klasse.",
      "谢谢。我要讲给全班听。",
    ],
  },
  // ---- 第 18 区 天平庭 · 法律、论证、哲学 (zwar … aber, obwohl) ----
  {
    id: "t18-zeuge",
    region: 18,
    scene: "r18-a4",
    from: 171,
    who: "Herr Klein（证人）",
    title: "第一次当证人",
    intro:
      "Herr Klein 看到了一起车祸，被法院传唤作证。他很紧张，手里的传票都捏皱了。",
    talk: [
      T(
        "Ich bin als Zeuge geladen, aber ich habe Angst, etwas Falsches zu sagen.",
        "我被传来作证，可我怕说错话。",
        "回答：您只需要说您亲眼看到的。",
        [/gesehen|wahrheit|erlebt/],
        "Sagen Sie einfach, was Sie gesehen haben.",
      ),
      T(
        "Aber ich erinnere mich nicht an alles.",
        "可我记不全。",
        "回答：虽然记不全，但这不要紧。",
        [/\begal\b|kein problem|nicht (so )?schlimm|macht (doch |gar )?nichts|in ordnung|normal/],
        "Das macht nichts, das ist ganz normal.",
        {
          plus: [/\bzwar\b.*\baber\b|\bobwohl\b|\bauch wenn\b/],
          plusModel: "Sie erinnern sich zwar nicht an alles, aber das ist nicht schlimm.",
        },
      ),
      T(
        "Und wohin muss ich jetzt?",
        "我现在该去哪儿？",
        "回答：4 号厅，在法庭尽头，提前 15 分钟报到。",
        [/\bsaal\b|\bende\b|\b4\b/],
        "In Saal 4, ganz am Ende.",
      ),
    ],
    doc: {
      kind: "法院传票",
      title: "Ladung als Zeuge",
      de: [
        "Verfahren 3 C 112/26 – Zeugenvernehmung",
        "Ort: Saal 4, am Ende des Gerichtssaals",
        "Bitte melden Sie sich 15 Minuten vorher.",
      ],
      zh: ["案件 3 C 112/26——询问证人", "地点：法庭尽头的 4 号厅", "请提前 15 分钟报到。"],
    },
    goal: "r18-a9",
    thanks: [
      "Danke. Jetzt bin ich viel ruhiger.",
      "谢谢。我平静多了。",
    ],
  },
  {
    id: "t18-vormerkung",
    region: 18,
    scene: "r18-b3",
    from: 174,
    who: "Noah（大学生）",
    title: "预约的书不在架上",
    intro:
      "大学生 Noah 下周考试，他预约的那本参考书不在书架上。图书馆的邮件他今天才看到。对他用 du。",
    talk: [
      T(
        "Das Buch, das ich vorgemerkt habe, ist nicht im Regal!",
        "我预约的书不在架子上！",
        "回答：预约的书放在入口的取书架上。",
        [/abholregal|eingang|abholen/],
        "Das liegt im Abholregal am Eingang.",
      ),
      T(
        "Ich habe die Mail erst heute gelesen, obwohl sie vor sechs Tagen kam.",
        "邮件六天前就来了，可我今天才看到。",
        "回答：还好，书放七天，今天还在。",
        [/\b7\b|noch da|\beine woche\b/],
        "Kein Problem, es liegt sieben Tage da.",
      ),
      T(
        "Darf ich es mit nach Hause nehmen?",
        "我能带回家吗？",
        "回答：不行，参考书虽然能在这儿看，但不能借走。",
        [/\b(nicht|nein|leider)\b|\bnur\b|lesesaal/],
        "Nein, das darf man nur hier lesen.",
        {
          plus: [/\bzwar\b.*\baber\b|\bobwohl\b/],
          plusModel: "Nein, du darfst es zwar hier lesen, aber nicht ausleihen.",
        },
      ),
    ],
    doc: {
      kind: "图书馆的邮件",
      title: "Ihre Vormerkung ist da",
      de: [
        "Ihr vorgemerktes Buch liegt jetzt für Sie bereit.",
        "Vorgemerkte Medien liegen 7 Tage im Abholregal am Eingang der Bibliothek.",
        "Präsenzexemplare können nur im Lesesaal benutzt werden.",
      ],
      zh: [
        "您预约的书已经到了。",
        "预约的资料在图书馆入口的取书架上放 7 天。",
        "馆内参考书只能在阅览室使用。",
      ],
    },
    goal: "r18-b1",
    thanks: [
      "Danke! Dann lerne ich eben hier.",
      "谢谢！那我就在这儿学。",
    ],
  },
  {
    id: "t18-disputation",
    region: 18,
    scene: "r18-c4",
    from: 177,
    who: "Frau Wagner（哲学系学生）",
    title: "为了保护人能不能说谎？",
    intro:
      "哲学系学生 Frau Wagner 今晚要参加辩论，想先找人练一练。她问你一个老问题。",
    talk: [
      T(
        "Darf man lügen, um jemanden zu schützen? Was meinen Sie?",
        "为了保护别人能不能说谎？您怎么看？",
        "回答：我认为在某些情况下可以。",
        [/\bja\b|manchmal|umstaenden|\bnein\b|niemals|\bnie\b|faellen|situation|kommt (darauf|drauf) an|\berlaubt\b/],
        "Ich finde, in manchen Situationen darf man das.",
      ),
      T(
        "Aber Kant sagt, Lügen sei immer falsch.",
        "可康德说，说谎永远是错的。",
        "回答：康德虽然这么说，但救一条命比说真话更重要。",
        [/wichtig|\bleben\b|retten|schuetz/],
        "Ein Leben ist doch wichtiger als die Wahrheit.",
        {
          plus: [/\bzwar\b.*\baber\b|\bobwohl\b|\bauch wenn\b/],
          plusModel: "Kant sagt das zwar, aber ein Leben ist wichtiger als die Wahrheit.",
        },
      ),
      T(
        "Können Sie ein Beispiel geben?",
        "能举个例子吗？",
        "回答：比如有人在躲避暴力。",
        [/zum beispiel|\betwa\b|\bwenn\b|flieh|verfolg|versteck|gewalt/],
        "Zum Beispiel, wenn sich jemand vor Gewalt versteckt.",
      ),
    ],
    doc: {
      kind: "哲学系的海报",
      title: "Disputation",
      de: [
        "„Darf man lügen, um jemanden zu schützen?“",
        "Heute, 18 Uhr, im Hörsaal am Eingang des Philosophicums.",
        "Alle Meinungen sind willkommen – mit Begründung.",
      ],
      zh: [
        "「为了保护别人能说谎吗？」",
        "今天 18 点，哲学系入口的阶梯教室。",
        "欢迎任何观点——但要有理由。",
      ],
    },
    goal: "r18-c1",
    thanks: [
      "Stark argumentiert! Kommen Sie heute Abend auch?",
      "论证得好！您今晚也来吗？",
    ],
  },
  // ---- 第 20 区 沉默之心 · 回顾、演讲 (alles: Rückblick) ----
  {
    id: "t20-neu",
    region: 20,
    scene: "r20-a2",
    from: 191,
    who: "Herr Haddad（刚来的人）",
    title: "刚到的人",
    intro:
      "失语的城市里站着一个刚到德国的人，Herr Haddad。他说话一个词一个词往外蹦，就像你刚来的时候。",
    talk: [
      T(
        "Ich … neu. Deutsch … schwer.",
        "我……新来。德语……难。",
        "说（说慢一点）：慢慢来，您已经说得很好了。",
        [CALM, /langsam|\bgut\b|\bzeit\b|\bruhe\b|kein problem/],
        "Lassen Sie sich Zeit. Sie sprechen schon gut.",
      ),
      T(
        "Wo … lernen?",
        "哪里……学？",
        "回答：每天晚上在城市尽头有语言咖啡馆。",
        [/sprachcaf|\bende\b|\babend\b/],
        "Im Sprachcafé am Ende der Stadt, jeden Abend.",
      ),
      T(
        "Sie … auch so? Am Anfang?",
        "您……也这样？刚开始？",
        "回答：是的，我刚来的时候一个词都不会。",
        [YES, /^(?!.*\bnein\b).*(\bauch\b|anfang|kein\w* (einziges )?wort)/],
        "Ja, ich auch. Am Anfang konnte ich gar nichts.",
        { plus: [/\bals ich\b/], plusModel: "Ja. Als ich ankam, konnte ich kein einziges Wort." },
      ),
    ],
    doc: {
      kind: "墙上的纸条",
      title: "Willkommen!",
      de: [
        "Sprachcafé – jeden Abend um 19 Uhr",
        "im letzten Haus am Ende der Stummen Stadt.",
        "Keine Vorkenntnisse nötig. Einfach kommen!",
      ],
      zh: [
        "语言咖啡馆——每晚 19 点",
        "在失语的城市尽头最后一栋房子里。",
        "不需要基础，直接来！",
      ],
    },
    goal: "r20-a9",
    thanks: ["Danke. Ich … komme. Heute!", "谢谢。我……来。今天！"],
  },
  {
    id: "t20-stimmen",
    region: 20,
    scene: "r20-b3",
    from: 194,
    who: "Herr Okonkwo（晚会组织者）",
    title: "声音之夜还缺一个人",
    intro:
      "Herr Okonkwo 在组织今晚的「声音之夜」：每个人上台讲三分钟。他问你要不要讲。",
    talk: [
      T(
        "Wollen Sie heute Abend sprechen? Worüber?",
        "您今晚想讲吗？讲什么？",
        "回答：讲我学德语这一路。",
        [/deutsch|lernen|gelernt|sprache|\bweg\b/],
        "Ja, gern. Ich erzähle, wie ich Deutsch gelernt habe.",
      ),
      T(
        "Was war am schwersten?",
        "什么最难？",
        "回答：语法虽然难，但最难的是开口。",
        [/sprechen|\breden\b|\bmund\b|grammatik/],
        "Das Sprechen war noch schwerer als die Grammatik.",
        {
          plus: [/\bzwar\b.*\baber\b|\bobwohl\b/],
          plusModel: "Die Grammatik war zwar schwer, aber am schwersten war das Sprechen.",
        },
      ),
      T(
        "Und was würden Sie Anfängern raten?",
        "您会给初学者什么建议？",
        "回答：每天说一点，别怕犯错。",
        [/fehler|jeden tag|taeglich|keine angst|sprechen|\breden\b/],
        "Jeden Tag ein bisschen sprechen und keine Angst vor Fehlern haben.",
      ),
    ],
    doc: {
      kind: "晚会节目单",
      title: "Abend der Stimmen",
      de: [
        "Jede und jeder darf drei Minuten sprechen.",
        "Anmeldung bis 19 Uhr am Eingang des Echogangs.",
        "Thema frei.",
      ],
      zh: ["每个人都可以讲三分钟。", "19 点前到回声走廊入口报名。", "题目不限。"],
    },
    goal: "r20-b1",
    thanks: [
      "Wunderbar. Sie sind die Letzte oder der Letzte – das Beste kommt zum Schluss.",
      "太好了。您压轴——最好的留到最后。",
    ],
  },
  {
    id: "t20-feuer",
    region: 20,
    scene: "r20-c4",
    from: 197,
    who: "Frau Albers（营地伙房的老人）",
    title: "第一堆火在哪儿",
    intro:
      "开场的篝火旁坐着一位老太太。你认出来了：是第 1 区营地伙房给你盛过汤的 Frau Albers。",
    talk: [
      T(
        "Kennst du mich noch? Ich habe dir damals Suppe gegeben.",
        "你还认得我吗？那时我给你盛过汤。",
        "回答：当然记得！那时我几乎不会说德语。",
        [YES, /^(?!.*\bnein\b).*(erinnere|damals)/],
        "Natürlich! Damals konnte ich kaum Deutsch.",
      ),
      T(
        "Und jetzt? Was hat sich verändert?",
        "那现在呢？有什么变了？",
        "回答：现在我不但能读报，还能吵架、能安慰人。",
        [/lesen|zeitung|streiten|troesten|sprechen|\bsagen\b/],
        "Jetzt kann ich Zeitung lesen, streiten und trösten.",
        {
          plus: [/\bsowohl\b.*\bals auch\b|\bnicht nur\b.*\bsondern\b/],
          plusModel: "Ich kann nicht nur Zeitung lesen, sondern auch streiten und trösten.",
        },
      ),
      T(
        "Weißt du noch, wo das erste Feuer war?",
        "你还记得第一堆火在哪儿吗？",
        "回答：在入口，就是现在放着石头的地方。",
        [/eingang|\bsteinen?\b/],
        "Am Eingang, bei den Steinen.",
        {
          plus: [/\bwo\b.*\bsteine\b.*\bliegen\b/],
          plusModel: "Am Eingang, dort, wo heute die Steine liegen.",
        },
      ),
    ],
    doc: {
      kind: "Frau Albers 的旧本子",
      title: "Aus meinem Heft",
      de: [
        "Das erste Feuer haben wir am Eingang angezündet,",
        "dort, wo heute die Steine liegen.",
        "Niemand konnte sprechen. Aber alle haben zugehört.",
      ],
      zh: [
        "第一堆火是我们在入口点起来的，",
        "就是现在放着石头的地方。",
        "那时谁也说不出话。可大家都在听。",
      ],
    },
    goal: "r20-c1",
    thanks: [
      "Siehst du? Du hast deine Stimme gefunden.",
      "你看？你找到自己的声音了。",
    ],
  },
];

export const ERRANDS_MORE: Errand[] = [
  {
    id: "e4-miete",
    region: 4,
    scene: "r4-a3",
    from: 35,
    who: "Frau Hoffmann（房东）",
    title: "看房，交租房自述表",
    intro:
      "看房街有一套两居室出租。先看房屋广告，再填 Mieterselbstauskunft（租房自述表），最后在看房时跟房东说几句。",
    doc: {
      kind: "房屋广告",
      title: "2-Zimmer-Wohnung zu vermieten",
      de: [
        "52 m², 2. Stock, Balkon",
        "Kaltmiete 620 €, Nebenkosten 150 €",
        "Frei ab 1. März",
        "Besichtigung Samstag 11 Uhr – bitte die Mieterselbstauskunft mitbringen.",
      ],
      zh: [
        "52 平方米，三楼，带阳台",
        "净租 620 欧，杂费 150 欧",
        "3 月 1 日起可入住",
        "周六 11 点看房——请带上租房自述表。",
      ],
    },
    qs: [
      {
        q: "加上杂费，每月一共多少钱？",
        options: ["770 欧", "620 欧", "150 欧"],
        answer: "770 欧",
      },
      {
        q: "什么时候能搬进去？",
        options: ["3 月 1 日", "周六", "马上"],
        answer: "3 月 1 日",
      },
    ],
    form: {
      title: "Mieterselbstauskunft",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "Derzeitige Adresse", zh: "现住址（街道 门牌号）", check: "street", ph: "Musterstraße 12" },
        { de: "Beruf", zh: "职业（德语，如 Student / Studentin）", check: "text" },
        { de: "Monatliches Nettoeinkommen (€)", zh: "每月税后收入（欧元，随便编）", check: "number" },
        {
          de: "Haustiere (ja / nein)",
          zh: "养宠物吗（ja / nein）",
          check: "text",
          must: /^(ja|nein)$/,
          mustZh: "只填 ja 或 nein",
        },
        {
          de: "Gewünschter Einzug",
          zh: "希望入住日期（广告上写着）",
          check: "date",
          must: /^0?1 0?3 /,
          mustZh: "照广告写 3 月 1 日：01.03. 加年份",
        },
      ],
    },
    talk: [
      T(
        "Guten Tag! Sie kommen zur Besichtigung?",
        "您好！您是来看房的吗？",
        "回答：是的，我来看房。",
        [YES, /^(?!.*\bnein\b).*(besichtigung|wohnung)/],
        "Ja, ich möchte mir die Wohnung ansehen.",
      ),
      T(
        "Wann möchten Sie einziehen?",
        "您想什么时候搬进来？",
        "回答：3 月 1 日。",
        [/maerz|\b1 3\b|\bersten\b/],
        "Zum ersten März.",
        { best: [/\b(1|ersten)\b|anfang maerz/] },
      ),
      T(
        "Haben Sie die Mieterselbstauskunft dabei?",
        "租房自述表带来了吗？",
        "回答：带了，我已经放到桌上了。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\bhier\b|tisch)/],
        "Ja, hier, bitte.",
        {
          plus: [/\bauf den tisch gelegt\b|\bliegt .*\bauf dem tisch\b/],
          plusModel: "Ja, ich habe sie schon auf den Tisch gelegt.",
        },
      ),
    ],
    achieve: "solveMiete",
  },
  {
    id: "e5-arzt",
    region: 5,
    scene: "r5-b4",
    from: 45,
    who: "Frau Demir（诊所前台）",
    title: "第一次去看家庭医生",
    intro:
      "嗓子疼了好几天，你第一次去一家诊所。先看诊所门上的说明，再填 Patientenaufnahmebogen（初诊登记表），最后跟前台说几句。",
    doc: {
      kind: "诊所门上的说明",
      title: "Hausarztpraxis Dr. Kuhn",
      de: [
        "Neue Patienten: Bitte bringen Sie Ihre Gesundheitskarte mit.",
        "Füllen Sie vor dem Termin den Aufnahmebogen aus.",
        "Sprechstunde: Mo–Fr 8–12 Uhr, Do auch 15–18 Uhr.",
        "Ohne Termin nur bei Fieber über 39 Grad.",
      ],
      zh: [
        "新病人：请带上医保卡。",
        "看病前请填好初诊登记表。",
        "门诊时间：周一到周五 8–12 点，周四另有 15–18 点。",
        "不预约的话，只有发烧 39 度以上才能看。",
      ],
    },
    qs: [
      {
        q: "新病人要带什么？",
        options: ["医保卡", "护照", "处方"],
        answer: "医保卡",
      },
      {
        q: "周四下午开门吗？",
        options: ["开，15–18 点", "不开", "开，12–15 点"],
        answer: "开，15–18 点",
      },
    ],
    form: {
      title: "Patientenaufnahmebogen",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "Krankenkasse", zh: "医保公司（如 AOK、TK，随便写一个）", check: "text" },
        {
          de: "Versichertennummer",
          zh: "医保号（一个字母加 9 位数字，随便编）",
          check: "text",
          must: /^[a-z] ?\d{9}$/,
          mustZh: "医保号是一个字母加 9 位数字，如 A123456789",
          ph: "A123456789",
        },
        { de: "Telefon", zh: "电话", check: "phone" },
        { de: "Allergien", zh: "过敏（没有就写 keine）", check: "text" },
        { de: "Beschwerden seit", zh: "哪天开始不舒服（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Guten Morgen. Haben Sie einen Termin?",
        "早上好。您有预约吗？",
        "回答：没有，我是新病人。",
        [/\b(nein|keinen|kein|leider nicht|noch nicht)\b|\bneu\w*\b|zum ersten mal/],
        "Nein, ich bin zum ersten Mal hier.",
      ),
      T(
        "Was fehlt Ihnen denn?",
        "您哪里不舒服？",
        "回答：我从星期一开始嗓子疼。",
        [/hals|schluck/],
        "Ich habe Halsschmerzen.",
        { plus: [/\bseit montag\b/], plusModel: "Ich habe seit Montag Halsschmerzen." },
      ),
      T(
        "Heute ist es sehr voll. Können Sie am Donnerstag um 16 Uhr kommen?",
        "今天人很多。您周四 16 点能来吗？",
        "回答：可以，周四比今天方便。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\bgeht\b|\bpasst\b|\bgut\b|besser)/],
        "Ja, das passt.",
        { plus: [/\bbesser\b/], plusModel: "Ja, Donnerstag passt mir besser als heute." },
      ),
    ],
    achieve: "solveArzt",
  },
  {
    id: "e6-koffer",
    region: 6,
    scene: "r6-a1",
    from: 55,
    who: "Herr Lindgren（行李查询柜台）",
    title: "行李没到，报失",
    intro:
      "你从罗马飞到雾港，可箱子没出来。先看行李大厅的告示，再填 Verlustmeldung（行李报失单），最后在柜台说几句。",
    doc: {
      kind: "行李大厅的告示",
      title: "Gepäck nicht angekommen?",
      de: [
        "Flug LH 2041 aus Rom: Ein Teil des Gepäcks kommt erst morgen.",
        "Bitte gehen Sie zum Schalter „Lost & Found“ in Halle B.",
        "Bringen Sie Ihre Bordkarte und den Gepäckschein mit.",
        "Wir bringen Ihren Koffer innerhalb von 3 Tagen kostenlos zu Ihnen.",
      ],
      zh: [
        "从罗马来的 LH 2041 航班：部分行李明天才到。",
        "请到 B 厅的「失物招领」柜台。",
        "请带上登机牌和行李条。",
        "我们会在 3 天内免费把箱子送到您那里。",
      ],
    },
    qs: [
      {
        q: "去柜台要带什么？",
        options: ["登机牌和行李条", "护照和机票", "钥匙和箱子"],
        answer: "登机牌和行李条",
      },
      {
        q: "箱子几天内送到？",
        options: ["3 天", "1 天", "1 周"],
        answer: "3 天",
      },
    ],
    form: {
      title: "Verlustmeldung Reisegepäck",
      fields: [
        { de: "Familienname", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        {
          de: "Flugnummer",
          zh: "航班号（告示上写着）",
          check: "text",
          must: /^lh ?2041$/,
          mustZh: "照告示写航班号：LH 2041",
        },
        { de: "Farbe des Koffers", zh: "箱子颜色（德语）", check: "text" },
        { de: "Urlaubsadresse", zh: "度假地址（街道 门牌号）", check: "street", ph: "Hafenstraße 3" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        { de: "Telefon", zh: "电话", check: "phone" },
        { de: "Ankunftsdatum", zh: "到达日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Guten Tag, wie kann ich Ihnen helfen?",
        "您好，有什么可以帮您？",
        "回答：我的箱子没到。",
        [/koffer|gepaeck/],
        "Mein Koffer ist nicht angekommen.",
      ),
      T(
        "Wie sieht der Koffer aus?",
        "箱子是什么样的？",
        "回答：一个大的蓝色箱子。",
        [/\bblau\w*\b|\bgross\w*\b/],
        "Ein großer blauer Koffer.",
        { best: [/\bgross\w*\b.*\bblau|\bblau\w*\b.*\bgross/] },
      ),
      T(
        "Wir bringen ihn morgen zu Ihrer Adresse.",
        "我们明天把它送到您的地址。",
        "回答：好的，您能不能先给我打个电话？",
        [/anruf|\brufen .*\ban\b|telefon|bescheid/],
        "Gut. Können Sie mich vorher anrufen?",
        {
          best: [/\bkoennen\b|\bkoennten\b|\bwuerden\b|\bbitte\b|\brufen sie\b/],
          plus: [/\bkoennten sie\b|\bwuerden sie\b/],
          plusModel: "Gut. Könnten Sie mich vorher anrufen?",
        },
      ),
    ],
    achieve: "solveGepaeck",
  },
  {
    id: "e7-dauerauftrag",
    region: 7,
    scene: "r7-b5",
    from: 65,
    who: "Herr Engel（银行顾问）",
    title: "给房租设定期转账",
    intro:
      "每个月手动转房租太麻烦，你想设一个 Dauerauftrag（定期转账）。先看物业的付款说明，再填转账单，最后跟银行顾问说几句。",
    doc: {
      kind: "物业的付款说明",
      title: "Mietzahlung",
      de: [
        "Bitte überweisen Sie die Miete jeden Monat bis zum 3.",
        "Empfänger: Hausverwaltung Keller GmbH",
        "Betrag: 690 €",
        "Verwendungszweck: „Miete“ und der Monat",
      ],
      zh: [
        "请每月 3 号前转账付房租。",
        "收款人：Keller 物业有限公司",
        "金额：690 欧",
        "转账用途：写「Miete」加月份",
      ],
    },
    qs: [
      {
        q: "钱转给谁？",
        options: ["Keller 物业公司", "房东本人", "银行"],
        answer: "Keller 物业公司",
      },
      {
        q: "每月转多少？",
        options: ["690 欧", "3 欧", "620 欧"],
        answer: "690 欧",
      },
    ],
    form: {
      title: "Dauerauftrag",
      fields: [
        { de: "Kontoinhaber", zh: "账户持有人（你的名字）", check: "name" },
        {
          de: "Empfänger",
          zh: "收款人（说明里写着）",
          check: "text",
          must: /keller/,
          mustZh: "照说明写收款人：Hausverwaltung Keller GmbH",
        },
        { de: "IBAN des Empfängers", zh: "收款人 IBAN（DE 加 20 位数字，随便编）", check: "iban", ph: "DE00 0000 0000 0000 0000 00" },
        {
          de: "Betrag (€)",
          zh: "金额（欧元）",
          check: "number",
          must: /^690( 0{1,2})?$/,
          mustZh: "照说明写金额：690",
        },
        {
          de: "Verwendungszweck",
          zh: "转账用途",
          check: "text",
          must: /miete/,
          mustZh: "用途里要有 Miete",
        },
        {
          de: "Rhythmus",
          zh: "频率（每月）",
          check: "text",
          must: /monatlich/,
          mustZh: "每月 = monatlich",
        },
        { de: "Erste Ausführung", zh: "第一次转账日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Guten Tag. Was kann ich für Sie tun?",
        "您好。有什么可以帮您？",
        "回答：我想设一个定期转账。",
        [/dauerauftrag/],
        "Ich möchte einen Dauerauftrag einrichten.",
      ),
      T(
        "Wofür ist das Geld?",
        "这笔钱是做什么用的？",
        "回答：用来付房租。",
        [/miete|wohnung/],
        "Für die Miete.",
        { plus: [/\bum\b.*\bzu (zahlen|bezahlen|ueberweisen)\b/], plusModel: "Um die Miete zu bezahlen." },
      ),
      T(
        "Gut. Ab wann soll das Geld überwiesen werden?",
        "好。从什么时候开始转？",
        "回答：从下个月一号开始。",
        [/\bnaechste\w*\b|\bersten\b|\b1\b/],
        "Ab dem Ersten nächsten Monats.",
      ),
    ],
    achieve: "solveDauerauftrag",
  },
  {
    id: "e9-bewerbung",
    region: 9,
    scene: "r9-a9",
    from: 85,
    who: "Frau Lenz（人事）",
    title: "投一份兼职申请",
    intro:
      "招聘街贴着一份仓库兼职。先看招聘广告，再填网上申请表，最后接人事 Frau Lenz 打来的电话。",
    doc: {
      kind: "招聘广告",
      title: "Lagerhelfer/in (m/w/d) gesucht",
      de: [
        "Teilzeit, 20 Stunden pro Woche, Start am 1. April",
        "Staplerschein von Vorteil",
        "Bewerbung online mit Lebenslauf",
        "Ansprechpartnerin: Frau Lenz",
      ],
      zh: [
        "兼职，每周 20 小时，4 月 1 日开始",
        "有叉车证优先",
        "网上申请，附简历",
        "联系人：Lenz 女士",
      ],
    },
    qs: [
      {
        q: "每周工作多少小时？",
        options: ["20 小时", "40 小时", "1 小时"],
        answer: "20 小时",
      },
      {
        q: "联系人是谁？",
        options: ["Lenz 女士", "叉车司机", "仓库经理"],
        answer: "Lenz 女士",
      },
    ],
    form: {
      title: "Online-Bewerbung",
      fields: [
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Nachname", zh: "姓", check: "name" },
        { de: "E-Mail", zh: "电子邮箱（随便编一个）", check: "email" },
        { de: "Telefon", zh: "电话", check: "phone" },
        {
          de: "Gewünschte Stelle",
          zh: "申请的职位（广告上写着）",
          check: "text",
          must: /lager/,
          mustZh: "照广告写：Lagerhelfer / Lagerhelferin",
        },
        { de: "Frühester Eintrittstermin", zh: "最早入职日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        {
          de: "Wochenstunden",
          zh: "每周小时数（广告上写着）",
          check: "number",
          must: /^20$/,
          mustZh: "照广告写：20",
        },
        { de: "Ihre Erfahrung (ein Satz)", zh: "一句话写你的经验（德语）", check: "text" },
      ],
    },
    talk: [
      T(
        "Bauer Logistik, Lenz am Apparat.",
        "Bauer 物流，我是 Lenz。",
        "回答：您好，我申请了仓库助理的职位。",
        [/beworben|bewerb|\blager\w*\b|\bstelle\b/],
        "Guten Tag, ich habe mich auf die Stelle im Lager beworben.",
      ),
      T(
        "Haben Sie schon Erfahrung im Lager?",
        "您有仓库工作经验吗？",
        "回答：有，我在一家超市干过两年。",
        [YES, /^(?!.*\bnein\b).*(erfahrung|gearbeitet|\bjahre?\b)/],
        "Ja, ich habe zwei Jahre in einem Supermarkt gearbeitet.",
      ),
      T(
        "Gut. Können Sie am Montag um 10 Uhr zum Gespräch kommen?",
        "好。您周一 10 点能来面谈吗？",
        "回答：可以，谢谢您的邀请。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\bkomme\b|einladung|\bgeht\b)/],
        "Ja, gern. Vielen Dank für die Einladung.",
      ),
    ],
    achieve: "solveBewerbung",
  },
  {
    id: "e10-stoerung",
    region: 10,
    scene: "r10-a7",
    from: 95,
    who: "Herr Voss（网络公司技术客服）",
    title: "断网了，报故障",
    intro:
      "家里的网断了三天。先看网络公司的故障说明，再在网上填 Störungsmeldung（故障报修单），最后接技术客服的电话。",
    doc: {
      kind: "网络公司的说明",
      title: "Störung melden",
      de: [
        "Leuchtet die Lampe am Router rot, gibt es keine Verbindung.",
        "Ihre Kundennummer (8 Ziffern) steht auf der Rechnung.",
        "Wegen hoher Nachfrage warten Sie am Telefon etwa 30 Minuten.",
        "Online geht es schneller.",
      ],
      zh: [
        "路由器上的灯亮红色，表示没有连接。",
        "您的客户号（8 位数字）在账单上。",
        "因为来电太多，电话要等大约 30 分钟。",
        "网上报修更快。",
      ],
    },
    qs: [
      {
        q: "路由器亮红灯是什么意思？",
        options: ["没有连接", "正在更新", "一切正常"],
        answer: "没有连接",
      },
      {
        q: "为什么打电话要等很久？",
        options: ["打电话的人多", "客服下班了", "路由器坏了"],
        answer: "打电话的人多",
      },
    ],
    form: {
      title: "Störungsmeldung",
      fields: [
        {
          de: "Kundennummer",
          zh: "客户号（8 位数字，随便编）",
          check: "number",
          must: /^\d{8}$/,
          mustZh: "客户号是 8 位数字",
          ph: "12345678",
        },
        { de: "Name", zh: "姓", check: "name" },
        { de: "Adresse", zh: "地址（街道 门牌号）", check: "street", ph: "Funkweg 7" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        { de: "Störung seit", zh: "从哪天开始断网（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        {
          de: "Farbe der Lampe am Router",
          zh: "路由器灯的颜色（德语）",
          check: "text",
          must: /\brot\b/,
          mustZh: "说明里讲了，断网时灯是红的：rot",
        },
        { de: "Telefon für Rückruf", zh: "回电电话", check: "phone" },
      ],
    },
    talk: [
      T(
        "Guten Tag, technischer Kundendienst. Was ist das Problem?",
        "您好，技术客服。出了什么问题？",
        "回答：我三天没网了。",
        [/internet|router|verbindung|\bnetz\b|\bwlan\b/],
        "Ich habe seit drei Tagen kein Internet.",
      ),
      T(
        "Leuchtet am Router eine Lampe?",
        "路由器上有灯亮着吗？",
        "回答：亮着红灯。",
        [/\brot\w*\b/],
        "Ja, sie leuchtet rot.",
      ),
      T(
        "Wir schicken einen Techniker. Sind Sie am Vormittag zu Hause?",
        "我们派技术员过去。您上午在家吗？",
        "回答：在，整个上午都在家。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(zu hause|zuhause|daheim|\bda\b)/],
        "Ja, ich bin den ganzen Vormittag zu Hause.",
      ),
    ],
    achieve: "solveStoerung",
  },
  {
    id: "e12-ehrenamt",
    region: 12,
    scene: "r12-a8",
    from: 115,
    who: "Frau Kaiser（志愿者协调人）",
    title: "报名当探访志愿者",
    intro:
      "心巷有个探访独居老人的志愿项目。先看招募告示，再填报名表，最后在说明会上跟协调人聊几句。",
    doc: {
      kind: "招募告示",
      title: "Besuchsdienst „Zeit schenken“",
      de: [
        "Wir suchen Freiwillige, die einmal pro Woche ältere Menschen besuchen.",
        "Voraussetzung: ein erweitertes Führungszeugnis.",
        "Infoabend: Dienstag, 18 Uhr, im Nachbarschaftszentrum.",
        "Sowohl Studierende als auch Berufstätige sind willkommen.",
      ],
      zh: [
        "我们招募每周探访一次老人的志愿者。",
        "条件：一份扩展版无犯罪记录证明。",
        "说明会：星期二 18 点，在邻里中心。",
        "学生和上班族都欢迎。",
      ],
    },
    qs: [
      {
        q: "多久去探访一次？",
        options: ["每周一次", "每天一次", "每月一次"],
        answer: "每周一次",
      },
      {
        q: "需要什么证明？",
        options: ["无犯罪记录证明", "大学文凭", "驾照"],
        answer: "无犯罪记录证明",
      },
    ],
    form: {
      title: "Anmeldung Ehrenamt",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "E-Mail", zh: "电子邮箱（随便编一个）", check: "email" },
        {
          de: "Welcher Wochentag passt Ihnen?",
          zh: "哪天方便（写一个星期几，德语）",
          check: "text",
          must: /montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag/,
          mustZh: "写一个德语的星期几，如 Mittwoch",
        },
        {
          de: "Führungszeugnis vorhanden?",
          zh: "有无犯罪记录证明吗（ja / nein / beantragt）",
          check: "text",
          must: /^(ja|nein|beantragt)$/,
          mustZh: "只填 ja、nein 或 beantragt（已申请）",
        },
        { de: "Warum möchten Sie mitmachen?", zh: "为什么想参加（德语一句话）", check: "text" },
      ],
    },
    talk: [
      T(
        "Schön, dass Sie da sind! Warum möchten Sie mitmachen?",
        "很高兴您来了！您为什么想参加？",
        "回答：因为我既有时间，又喜欢和老人聊天。",
        [/\bzeit\b|\bgern\w*\b|spass|helfen|\blust\b|menschen/],
        "Ich habe Zeit und rede gern mit älteren Menschen.",
        {
          plus: [/\bsowohl\b.*\bals auch\b/],
          plusModel: "Ich habe sowohl Zeit als auch Lust, mit älteren Menschen zu reden.",
        },
      ),
      T(
        "Seit wann wohnen Sie in der Herzgasse?",
        "您在心巷住多久了？",
        "回答：从去年开始。",
        [/\bjahr\w*\b|\bseit\b/],
        "Seit letztem Jahr.",
        {
          best: [/\bseit\b|\bvor einem jahr\b/],
          plus: [/\bseit (letztem|dem letzten|einem|ungefaehr einem|etwa einem) jahr\b/],
          plusModel: "Seit letztem Jahr.",
        },
      ),
      T(
        "Haben Sie das Führungszeugnis schon?",
        "无犯罪记录证明办好了吗？",
        "回答：还没，我明天或者周五去申请。",
        [/^(?!.*\bja\b).*(noch nicht|\bnein\b|beantrag)/],
        "Noch nicht, ich beantrage es morgen.",
        {
          plus: [/\bentweder\b.*\boder\b/],
          plusModel: "Noch nicht, ich beantrage es entweder morgen oder am Freitag.",
        },
      ),
    ],
    achieve: "solveEhrenamt",
  },
  {
    id: "e13-briefwahl",
    region: 13,
    scene: "r13-a3",
    from: 125,
    who: "Herr Fischer（选举办公室）",
    title: "申请邮寄投票",
    intro:
      "选举那天你要出差，想邮寄投票。先看选举通知，再填 Briefwahl（邮寄投票）申请表，最后在选举办公室说几句。",
    doc: {
      kind: "选举通知",
      title: "Wahlbenachrichtigung",
      de: [
        "Die Kommunalwahl findet am 15. März statt.",
        "Ihr Wahlbezirk: 042.",
        "Sie können auch per Brief wählen.",
        "Den Antrag auf Briefwahl stellen Sie bis zum 13. März, 18 Uhr.",
      ],
      zh: [
        "地方选举在 3 月 15 日举行。",
        "您的选区：042。",
        "您也可以邮寄投票。",
        "邮寄投票的申请截止到 3 月 13 日 18 点。",
      ],
    },
    qs: [
      {
        q: "选举是哪天？",
        options: ["3 月 15 日", "3 月 13 日", "3 月 18 日"],
        answer: "3 月 15 日",
      },
      {
        q: "申请最晚什么时候交？",
        options: ["3 月 13 日 18 点", "选举当天", "3 月 15 日 18 点"],
        answer: "3 月 13 日 18 点",
      },
    ],
    form: {
      title: "Antrag auf Briefwahlunterlagen",
      fields: [
        { de: "Familienname", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "Straße und Hausnummer", zh: "街道 门牌号", check: "street", ph: "Ratsweg 4" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        {
          de: "Wahlbezirk",
          zh: "选区（通知上写着）",
          check: "text",
          must: /^0?42$/,
          mustZh: "照通知写选区号：042",
        },
        { de: "Datum", zh: "今天的日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Guten Tag, was kann ich für Sie tun?",
        "您好，有什么可以帮您？",
        "回答：我想申请邮寄投票。",
        [/briefwahl|\bper brief\b/],
        "Ich möchte Briefwahl beantragen.",
        {
          plus: [/\bantrag\b.*\b(stellen|gestellt)\b/],
          plusModel: "Ich möchte einen Antrag auf Briefwahl stellen.",
        },
      ),
      T(
        "Warum können Sie nicht ins Wahllokal kommen?",
        "您为什么不能去投票站？",
        "回答：那天我出差。",
        [/reise|nicht (da|hier)|arbeit|unterwegs|beruflich/],
        "An dem Tag bin ich beruflich unterwegs.",
      ),
      T(
        "Die Unterlagen kommen per Post. Was müssen Sie dann tun?",
        "材料会寄给您。之后您要做什么？",
        "回答：填好，在选举日前及时寄回去。",
        [/zurueck|schick|einwerfen|\bpost\b/],
        "Ausfüllen und rechtzeitig zurückschicken.",
      ),
    ],
    achieve: "solveBriefwahl",
  },
  {
    id: "e14-strom",
    region: 14,
    scene: "r14-a5",
    from: 135,
    who: "Frau Busch（电力公司客服）",
    title: "换一家电力公司",
    intro:
      "电费又涨了，你想换一家更便宜的电力公司。先看价格对比，再填供电委托书，最后接客服电话。",
    doc: {
      kind: "价格对比",
      title: "Tarif „Ökostrom Plus“",
      de: [
        "Grundpreis 9,90 € pro Monat, Arbeitspreis 29 Cent pro kWh",
        "Preisgarantie: 24 Monate, Wechselbonus 50 €",
        "Für den Wechsel brauchen Sie: Zählernummer, Jahresverbrauch, bisherigen Anbieter.",
        "Die Kündigung beim alten Anbieter ist von uns zu erledigen.",
      ],
      zh: [
        "基本费每月 9.90 欧，电价每度 29 分",
        "价格保证 24 个月，换约奖励 50 欧",
        "换约需要：电表号、年用电量、原供应商。",
        "原供应商的解约由我们办理。",
      ],
    },
    qs: [
      {
        q: "价格保证多久？",
        options: ["24 个月", "12 个月", "50 个月"],
        answer: "24 个月",
      },
      {
        q: "原供应商由谁去解约？",
        options: ["新公司", "你自己", "房东"],
        answer: "新公司",
      },
    ],
    form: {
      title: "Auftrag Stromlieferung",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Lieferadresse", zh: "供电地址（街道 门牌号）", check: "street", ph: "Münzgasse 9" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        { de: "Zählernummer", zh: "电表号（数字，随便编）", check: "number" },
        { de: "Jahresverbrauch (kWh)", zh: "年用电量（度，如 1500）", check: "number" },
        { de: "Bisheriger Anbieter", zh: "原供应商（随便写一个）", check: "text" },
        {
          de: "Gewünschter Tarif",
          zh: "想要的套餐（对比表上写着）",
          check: "text",
          must: /oekostrom/,
          mustZh: "照对比表写：Ökostrom Plus",
        },
      ],
    },
    talk: [
      T(
        "Grünstrom-Service, guten Tag.",
        "绿电客服，您好。",
        "回答：我想换电力供应商。",
        [/wechsel|anbieter/],
        "Guten Tag, ich möchte meinen Stromanbieter wechseln.",
      ),
      T(
        "Darf ich fragen, warum?",
        "可以问问为什么吗？",
        "回答：因为价格涨了。",
        [/preis|\bteuer\w*\b|\bteurer\b|gestiegen|kosten/],
        "Weil der Strom zu teuer geworden ist.",
        { plus: [/\baufgrund\b|\binfolge\b/], plusModel: "Aufgrund der gestiegenen Preise." },
      ),
      T(
        "Haben Sie beim alten Anbieter schon gekündigt?",
        "您已经向原供应商解约了吗？",
        "回答：没有，这得由你们来办。",
        [/\bnein\b|noch nicht|\b(machen|uebernehmen|erledigen|kuendigen) (das )?(doch )?(nicht )?sie\b|\bvon ihnen\b/],
        "Nein, das übernehmen doch Sie, oder?",
        {
          plus: [/\bvon ihnen\b.*\berledigt\b|\blaesst sich\b/],
          plusModel: "Nein, das wird doch von Ihnen erledigt, oder?",
        },
      ),
    ],
    achieve: "solveStrom",
  },
  {
    id: "e16-dsh",
    region: 16,
    scene: "r16-b3",
    from: 155,
    who: "Frau Yilmaz（国际处）",
    title: "报名 DSH 考试",
    intro:
      "想在德国上大学，你要考 DSH（大学入学德语考试）。先看国际处的通知，再填报名表，最后在窗口说几句。",
    doc: {
      kind: "国际处的通知",
      title: "DSH-Prüfung im Sommersemester",
      de: [
        "Schriftliche Prüfung: 20. März, mündliche Prüfung eine Woche später.",
        "Anmeldeschluss: 1. März.",
        "Prüfungsgebühr: 150 €.",
        "Erforderlich: ein Nachweis über Deutschkenntnisse auf Niveau B2.",
      ],
      zh: [
        "笔试：3 月 20 日，口试一周后。",
        "报名截止：3 月 1 日。",
        "考试费：150 欧。",
        "需要：B2 水平的德语证明。",
      ],
    },
    qs: [
      {
        q: "报名截止是哪天？",
        options: ["3 月 1 日", "3 月 20 日", "3 月 27 日"],
        answer: "3 月 1 日",
      },
      {
        q: "需要哪个水平的证明？",
        options: ["B2", "A2", "C2"],
        answer: "B2",
      },
    ],
    form: {
      title: "Anmeldung zur DSH",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "Staatsangehörigkeit", zh: "国籍（德语形容词，如 chinesisch）", check: "nation" },
        { de: "E-Mail", zh: "电子邮箱（随便编一个）", check: "email" },
        { de: "Angestrebter Studiengang", zh: "想读的专业（德语）", check: "text" },
        {
          de: "Nachweis Deutschkenntnisse (Niveau)",
          zh: "德语证明的级别",
          check: "text",
          must: /^(b ?2|c ?1|c ?2)$/,
          mustZh: "通知要 B2：写 B2（或更高 C1 / C2）",
        },
        {
          de: "Gebühr (€)",
          zh: "考试费（欧元，通知上写着）",
          check: "number",
          must: /^150$/,
          mustZh: "照通知写：150",
        },
      ],
    },
    talk: [
      T(
        "Hallo, was kann ich für Sie tun?",
        "您好，有什么可以帮您？",
        "回答：我想报名参加 DSH 考试。",
        [/\bdsh\b|pruefung/],
        "Ich möchte mich für die DSH-Prüfung anmelden.",
      ),
      T(
        "Haben Sie einen Nachweis über B2?",
        "您有 B2 证明吗？",
        "回答：有，是去年考过的那次考试的证书。",
        [YES, /^(?!.*\bnein\b).*(zertifikat|zeugnis|\bhier\b)/],
        "Ja, hier ist das Zertifikat vom letzten Jahr.",
        {
          plus: [/\bbestandene\w* pruefung\b/],
          plusModel: "Ja, das Zertifikat über die im letzten Jahr bestandene Prüfung.",
        },
      ),
      T(
        "Und wann möchten Sie anfangen zu studieren?",
        "您想什么时候开始上学？",
        "回答：要是一切顺利，十月就开始。",
        [/oktober|wintersemester/],
        "Wenn alles klappt, im Oktober.",
      ),
    ],
    achieve: "solveDsh",
  },
  {
    id: "e17-archiv",
    region: 17,
    scene: "r17-b6",
    from: 165,
    who: "Frau Roth（档案馆阅览室）",
    title: "申请查阅档案",
    intro:
      "你想查家族战后的历史。先看档案馆的使用说明，再填 Benutzungsantrag（使用申请），最后在阅览室跟管理员说几句。",
    doc: {
      kind: "档案馆的使用说明",
      title: "Benutzung des Stadtarchivs",
      de: [
        "Bitte geben Sie Thema und Zweck Ihrer Recherche an.",
        "Personenbezogene Akten sind bis 30 Jahre nach dem Tod gesperrt,",
        "sofern keine Einwilligung der Angehörigen vorliegt.",
        "Lesesaal: Dienstag bis Donnerstag, 9–16 Uhr.",
      ],
      zh: [
        "请写明您查阅的题目和用途。",
        "涉及个人的档案在当事人去世后 30 年内封存，",
        "除非有家属的同意书。",
        "阅览室：周二到周四，9–16 点。",
      ],
    },
    qs: [
      {
        q: "个人档案在去世后封存多少年？",
        options: ["30 年", "16 年", "9 年"],
        answer: "30 年",
      },
      {
        q: "阅览室哪几天开？",
        options: ["周二到周四", "周一到周五", "只有周末"],
        answer: "周二到周四",
      },
    ],
    form: {
      title: "Benutzungsantrag",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Anschrift", zh: "地址（街道 门牌号）", check: "street", ph: "Archivgasse 1" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        { de: "E-Mail", zh: "电子邮箱（随便编一个）", check: "email" },
        { de: "Thema der Recherche", zh: "查阅题目（德语）", check: "text" },
        {
          de: "Zweck",
          zh: "用途（privat / wissenschaftlich / beruflich）",
          check: "text",
          must: /privat|wissenschaft|beruf|familie|schul/,
          mustZh: "用途写一个：privat、wissenschaftlich 或 beruflich",
        },
        { de: "Gewünschter Termin", zh: "想来的日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Worum geht es bei Ihrer Recherche?",
        "您查的是什么？",
        "回答：我家在战后的历史。",
        [/familie|geschichte|\bkrieg\b/],
        "Um die Geschichte meiner Familie nach dem Krieg.",
      ),
      T(
        "Die Akte Ihres Großonkels ist leider noch gesperrt.",
        "您叔祖父的档案还在封存期。",
        "回答：只要有家属同意书就能看，对吧？",
        [/einwilligung|erlaubnis|zustimmung|genehmigung/],
        "Mit einer Einwilligung der Familie geht es aber, oder?",
        {
          plus: [/\b(sofern|solange)\b/],
          plusModel: "Sofern eine Einwilligung vorliegt, darf ich sie sehen, oder?",
        },
      ),
      T(
        "Ja. Hätten Sie die gleich mitgebracht, könnten Sie heute schon lesen.",
        "对。要是您带来了，今天就能看了。",
        "回答：本该带来的，我下周四再来。",
        [/donnerstag|naechste woche|\bwieder\b|mitbringen/],
        "Dann komme ich nächsten Donnerstag wieder.",
        {
          plus: [/\bhaette\b.*\b(sollen|muessen|koennen)\b/],
          plusModel: "Die hätte ich mitbringen sollen. Ich komme nächsten Donnerstag wieder.",
        },
      ),
    ],
    achieve: "solveArchiv",
  },
  {
    id: "e18-widerspruch",
    region: 18,
    scene: "r18-a6",
    from: 175,
    who: "Herr Keller（物业）",
    title: "对杂费结算提异议",
    intro:
      "物业寄来 Nebenkostenabrechnung（杂费结算），要你补交一大笔钱，有一项涨得离谱。先看结算单，再填 Widerspruch（异议书），最后给物业打电话。",
    doc: {
      kind: "杂费结算单（节选）",
      title: "Nebenkostenabrechnung 2025",
      de: [
        "Nachzahlung: 486 €, zahlbar bis 31.03.",
        "Position „Hausmeister“: 1.240 € (Vorjahr: 410 €).",
        "Einwände sind innerhalb von 12 Monaten schriftlich zu erheben.",
        "Belege können nach Vereinbarung eingesehen werden.",
      ],
      zh: [
        "补交：486 欧，3 月 31 日前付清。",
        "「管理员」一项：1240 欧（去年：410 欧）。",
        "异议须在 12 个月内书面提出。",
        "可预约查看单据。",
      ],
    },
    qs: [
      {
        q: "要补交多少？",
        options: ["486 欧", "1240 欧", "410 欧"],
        answer: "486 欧",
      },
      {
        q: "哪一项明显涨了？",
        options: ["管理员", "水费", "暖气"],
        answer: "管理员",
      },
    ],
    form: {
      title: "Widerspruch gegen die Nebenkostenabrechnung",
      fields: [
        { de: "Name", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Anschrift", zh: "地址（街道 门牌号）", check: "street", ph: "Richterweg 18" },
        { de: "PLZ", zh: "邮编（5 位）", check: "plz" },
        { de: "Datum der Abrechnung", zh: "结算单日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        {
          de: "Beanstandete Position",
          zh: "有异议的那一项（结算单上写着）",
          check: "text",
          must: /hausmeister/,
          mustZh: "照结算单写：Hausmeister",
        },
        { de: "Begründung", zh: "理由（德语一句话）", check: "text" },
        {
          de: "Forderung",
          zh: "你的要求：Belegeinsicht（查看单据）或 Korrektur（更正）",
          check: "text",
          must: /beleg|einsicht|pruef|korrektur/,
          mustZh: "写你要什么：Belegeinsicht 或 Korrektur",
        },
      ],
    },
    talk: [
      T(
        "Hausverwaltung Keller, guten Tag.",
        "Keller 物业，您好。",
        "回答：我对杂费结算提出异议。",
        [/widerspruch|einspruch|widersprech|abrechnung/],
        "Ich lege Widerspruch gegen die Nebenkostenabrechnung ein.",
      ),
      T(
        "Was genau beanstanden Sie?",
        "您具体对哪一项有异议？",
        "回答：管理员费用涨了三倍，虽然什么都没变。",
        [/hausmeister/],
        "Die Kosten für den Hausmeister sind dreimal so hoch wie im letzten Jahr.",
        {
          plus: [/\bobwohl\b|\bzwar\b.*\baber\b/],
          plusModel: "Die Hausmeisterkosten haben sich verdreifacht, obwohl sich nichts geändert hat.",
        },
      ),
      T(
        "Wir können Ihnen die Belege gern zeigen.",
        "我们可以给您看单据。",
        "回答：好，看到单据之前我先不付补交的钱。",
        [/\bbelege?n?\b|einsicht|\bzahle\b|\bbezahle\b|ansehen/],
        "Gut, vorher zahle ich aber nichts.",
        {
          plus: [/\bbis (dahin|ich)\b|\bsolange\b|\bbevor\b/],
          plusModel: "Gut. Bis ich die Belege gesehen habe, zahle ich nichts.",
        },
      ),
    ],
    achieve: "solveWiderspruch",
  },
  {
    id: "e20-einbuergerung",
    region: 20,
    scene: "r20-b6",
    from: 195,
    who: "Frau Brandt（入籍办公室）",
    title: "申请入籍",
    intro:
      "最后一件事：申请入籍。先看入籍办公室的说明，再填申请表节选，最后在窗口回答几个问题。",
    doc: {
      kind: "入籍办公室的说明",
      title: "Einbürgerung",
      de: [
        "Voraussetzungen sind unter anderem Deutschkenntnisse auf Niveau B1",
        "und ein bestandener Einbürgerungstest.",
        "In der Regel braucht man 5 Jahre rechtmäßigen Aufenthalt.",
        "Gebühr: 255 € pro Person. Termine nur online.",
      ],
      zh: [
        "条件包括 B1 水平的德语",
        "和通过入籍考试。",
        "一般需要合法居留满 5 年。",
        "费用：每人 255 欧。只能网上预约。",
      ],
    },
    qs: [
      {
        q: "一般要合法居留几年？",
        options: ["5 年", "1 年", "10 年"],
        answer: "5 年",
      },
      {
        q: "费用是多少？",
        options: ["每人 255 欧", "每人 5 欧", "免费"],
        answer: "每人 255 欧",
      },
    ],
    form: {
      title: "Antrag auf Einbürgerung (Auszug)",
      fields: [
        { de: "Familienname", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        { de: "Geburtsdatum", zh: "出生日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        { de: "Geburtsort", zh: "出生地（德语或拼音）", check: "text" },
        { de: "Staatsangehörigkeit", zh: "现国籍（德语形容词，如 chinesisch）", check: "nation" },
        { de: "In Deutschland seit", zh: "来德国的日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
        {
          de: "Sprachnachweis (Niveau)",
          zh: "德语证书级别（至少 B1）",
          check: "text",
          must: /^(b ?1|b ?2|c ?1|c ?2)$/,
          mustZh: "说明要求至少 B1：写 B1、B2、C1 或 C2",
        },
        { de: "Einbürgerungstest bestanden am", zh: "入籍考试通过日期（日.月.年）", check: "date", ph: "TT.MM.JJJJ" },
      ],
    },
    talk: [
      T(
        "Warum möchten Sie die deutsche Staatsangehörigkeit?",
        "您为什么想要德国国籍？",
        "回答：因为德国已经成了我的家。",
        [/zuhause|zu hause|heimat|\blebe\b|bleiben|zukunft/],
        "Weil Deutschland mein Zuhause geworden ist.",
      ),
      T(
        "Wie haben Sie Deutsch gelernt?",
        "您是怎么学会德语的？",
        "回答：每天说、读、犯错，就这么学会的。",
        [/jeden tag|sprechen|gesprochen|lesen|gelesen|fehler|\bkurs\w*\b|ueben|geuebt/],
        "Ich habe jeden Tag gesprochen, gelesen und Fehler gemacht.",
        {
          plus: [/\bindem ich\b/],
          plusModel: "Indem ich jeden Tag gesprochen, gelesen und Fehler gemacht habe.",
        },
      ),
      T(
        "Gibt es noch Schwierigkeiten?",
        "还有困难吗？",
        "回答：虽然有时还会犯错，但我已经不怕了。",
        [/fehler|\bangst\b|manchmal/],
        "Manchmal mache ich noch Fehler, aber ich habe keine Angst mehr.",
        {
          plus: [/\bzwar\b.*\baber\b|\bobwohl\b|\bauch wenn\b/],
          plusModel: "Ich mache zwar manchmal Fehler, aber ich habe keine Angst mehr.",
        },
      ),
    ],
    achieve: "solveEinbuergerung",
  },
];

/** The local persuasion people of regions 4–20 on the map (ids from src/data/persuadeRegions.ts). One per region
 *  makes the shop cheaper, one opens a shortcut, one gives a small hourly service (回血) where they stand. */
export const PERSUADE_SPOTS_MORE: PersuadeSpot[] = [
  // 4
  { id: "r4-besichtigung", scene: "r4-a3", effect: { kind: "discount", region: 4 }, payZh: "多付一个月押金，以后本区商店 95 折" },
  { id: "r4-kaution", scene: "r4-a4", effect: { kind: "short", a: "r4-hub", b: "r4-c1" }, payZh: "认了扣押金，只拿到单程近路" },
  { id: "r4-wg", scene: "r4-b5", effect: { kind: "service", label: "合租厨房：一起吃顿饭", line: ["Komm, iss mit uns!", "来，跟我们一起吃！"] }, payZh: "付一份伙食费，每小时能蹭半顿饭" },
  // 5
  { id: "r5-termin", scene: "r5-b1", effect: { kind: "service", label: "诊所：让护士看一眼", line: ["Setzen Sie sich, ich schaue mal.", "您坐，我看看。"] }, payZh: "付一笔加急费，每小时让护士看一眼（效果减半）" },
  { id: "r5-arzt", scene: "r5-c3", effect: { kind: "short", a: "r5-hub", b: "r5-c1" }, payZh: "请 Tim 吃饭让他带路，只开单程近路" },
  { id: "r5-apotheke", scene: "r5-stand", effect: { kind: "discount", region: 5 }, payZh: "自己去别的城市买药，以后本区商店 95 折" },
  // 6
  { id: "r6-hotel", scene: "r6-hub", effect: { kind: "service", label: "酒店：午睡一会儿", line: ["Ihr neues Zimmer ist ruhig. Schlafen Sie gut!", "您的新房间很安静。睡个好觉！"] }, payZh: "加钱升级房间，每小时能歇一会儿（效果减半）" },
  { id: "r6-koffer", scene: "r6-a1", effect: { kind: "short", a: "r6-hub", b: "r6-c1" }, payZh: "交超重费，只开单程近路" },
  { id: "r6-urlaub", scene: "r6-b4", effect: { kind: "discount", region: 6 }, payZh: "答应 Sophie 一半天数躺海边，以后本区商店 95 折" },
  // 7
  { id: "r7-gebuehr", scene: "r7-a2", effect: { kind: "discount", region: 7 }, payZh: "认了手续费，以后本区商店 95 折" },
  { id: "r7-versicherung", scene: "r7-b6", effect: { kind: "short", a: "r7-hub", b: "r7-b1" }, payZh: "自己赔朋友的手机，只开单程近路" },
  { id: "r7-vertrag", scene: "r7-c1", effect: { kind: "service", label: "健身房：冲个热水澡", line: ["Die Dusche ist frei. Bis bald!", "淋浴间空着。回头见！"] }, payZh: "付违约金，每小时能冲个澡（效果减半）" },
  // 9
  { id: "r9-praktikum", scene: "r9-c3", effect: { kind: "discount", region: 9 }, payZh: "先做一周免费试工，以后本区商店 95 折" },
  { id: "r9-homeoffice", scene: "r9-b1", effect: { kind: "short", a: "r9-hub", b: "r9-c1" }, payZh: "答应周末加班，只开单程近路" },
  { id: "r9-projekt", scene: "r9-stand", effect: { kind: "service", label: "食堂：和 Tobias 吃午饭", line: ["Mahlzeit! Setz dich zu mir.", "吃饭啦！坐我这儿。"] }, payZh: "请 Tobias 吃饭，每小时能一起吃半顿" },
  // 10
  { id: "r10-oma", scene: "r10-hub", effect: { kind: "service", label: "和 Oma Gerda 视频聊几句", line: ["Hallo, mein Schatz! Ich sehe dich!", "你好呀，宝贝！我看见你了！"] }, payZh: "给奶奶买个更简单的手机，每小时能打一次语音（效果减半）" },
  { id: "r10-zeitung", scene: "r10-a2", effect: { kind: "discount", region: 10 }, payZh: "买一个广告位，以后本区商店 95 折" },
  { id: "r10-router", scene: "r10-a7", effect: { kind: "short", a: "r10-hub", b: "r10-c1" }, payZh: "自己买新路由器，只开单程近路" },
  // 12
  { id: "r12-geburtstag", scene: "r12-a2", effect: { kind: "short", a: "r12-hub", b: "r12-b1" }, payZh: "送 Lea 一份贵礼物，只开单程近路" },
  { id: "r12-weihnachten", scene: "r12-stand", effect: { kind: "discount", region: 12 }, payZh: "两边各住几天，以后本区商店 95 折" },
  { id: "r12-nachbarin", scene: "r12-a5", effect: { kind: "service", label: "Frau Haas：喝杯咖啡吃块蛋糕", line: ["Kommen Sie rein, der Kuchen ist noch warm.", "快进来，蛋糕还热着。"] }, payZh: "帮 Frau Haas 跑腿买东西，每小时能喝半杯咖啡" },
  // 13
  { id: "r13-zebra", scene: "r13-a1", effect: { kind: "short", a: "r13-hub", b: "r13-c1" }, payZh: "自己去收签名请愿，只开单程近路" },
  { id: "r13-wahl", scene: "r13-b5", effect: { kind: "discount", region: 13 }, payZh: "陪 Jan 去投票站，以后本区商店 95 折" },
  { id: "r13-verein", scene: "r13-c6", effect: { kind: "service", label: "俱乐部：冲个澡歇一会儿", line: ["Die Kabine ist offen. Gutes Training!", "更衣室开着。练得好！"] }, payZh: "交会费，每小时能歇一会儿（效果减半）" },
  // 14
  { id: "r14-balkon", scene: "r14-c8", effect: { kind: "short", a: "r14-hub", b: "r14-c1" }, payZh: "自己出安装费，只开单程近路" },
  { id: "r14-kaffee", scene: "r14-b6", effect: { kind: "discount", region: 14 }, payZh: "自己付修理费，以后本区商店 95 折" },
  { id: "r14-kantine", scene: "r14-c6", effect: { kind: "service", label: "食堂：吃一份素餐", line: ["Heute gibt es Linsencurry. Guten Appetit!", "今天是扁豆咖喱。祝胃口好！"] }, payZh: "包一个月素餐，每小时能吃半份" },
  // 16
  { id: "r16-theater", scene: "r16-a2", effect: { kind: "discount", region: 16 }, payZh: "买一张年票，以后本区商店 95 折" },
  { id: "r16-frist", scene: "r16-c2", effect: { kind: "short", a: "r16-hub", b: "r16-c1" }, payZh: "按时交一份半成品，只开单程近路" },
  { id: "r16-camp", scene: "r16-b2", effect: { kind: "service", label: "Brück 一家送来的点心", line: ["Von uns, als Dank für Ihr Engagement.", "我们一点心意，谢谢您的付出。"] }, payZh: "替孩子付一半营费，每小时能拿半份点心" },
  // 17
  { id: "r17-akte", scene: "r17-a2", effect: { kind: "short", a: "r17-hub", b: "r17-c1" }, payZh: "交一笔加急费，只开单程近路" },
  { id: "r17-zeitzeuge", scene: "r17-c5", effect: { kind: "service", label: "Herr Wendt：喝茶听他讲过去", line: ["Setzen Sie sich. Ich erzähle Ihnen noch etwas.", "坐吧。我再给您讲点事。"] }, payZh: "给老人买书，每小时能听半段故事" },
  { id: "r17-bahnhof", scene: "r17-b2", effect: { kind: "discount", region: 17 }, payZh: "捐一笔保护基金，以后本区商店 95 折" },
  // 18
  { id: "r18-strafzettel", scene: "r18-a2", effect: { kind: "short", a: "r18-hub", b: "r18-c1" }, payZh: "交了罚款，只开单程近路" },
  { id: "r18-anwalt", scene: "r18-a7", effect: { kind: "discount", region: 18 }, payZh: "付全额律师费，以后本区商店 95 折" },
  { id: "r18-kommentar", scene: "r18-b5", effect: { kind: "service", label: "Finn 请你喝一杯", line: ["Danke, dass du mich gebremst hast. Prost!", "谢谢你拦住了我。干杯！"] }, payZh: "陪 Finn 打一晚游戏，每小时能喝半杯" },
  // 20
  { id: "r20-rede", scene: "r20-b2", effect: { kind: "short", a: "r20-hub", b: "r20-c1" }, payZh: "买一个发言名额，只开单程近路" },
  { id: "r20-lehrerin", scene: "r20-a3", effect: { kind: "discount", region: 20 }, payZh: "替语言学校捐一批书，以后本区商店 95 折" },
  { id: "r20-yuki", scene: "r20-c2", effect: { kind: "service", label: "Yuki：一起喝杯茶", line: ["Danke, dass du mir Mut machst.", "谢谢你给我打气。"] }, payZh: "替 Yuki 付一个月课费，每小时能一起喝半杯茶" },
];
