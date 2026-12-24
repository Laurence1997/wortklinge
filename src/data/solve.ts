// 用德语解决问题 (游戏设计 十一「用德语解决问题」, Lucas 2026-12-04「按推荐」; 方案 wortklinge-docs/德语解决问题/方案-2026-12-04.md).
// 1–3 区试点 here: 15 麻烦事 (one per field), 3 办事, the 6 local persuasion people standing on the map; regions 4–20
// (铺开, 2026-12-09) in solveMore.ts. 线索 letters live
// with the other notices (src/data/grammar/notices.ts, field `goal`).
//
// Every answer is judged by rules on normalize()d text (lower case, ä → ae, ß → ss, punctuation and hyphens become
// spaces, so 10:15 reads "10 15"), once as it is and once with every number and time in digits (core/spoken.ts), so
// the patterns only name digits. `ok` asks for the point of the answer, never for one exact sentence: whatever a German
// would say there has to pass. `best` is for lines whose short answer still needs its article or preposition (In den
// Keller). `plus` is the grammar of the region: a little extra XP, never a condition (1.0.115). Written by Claude in
// short everyday German (announcements, notices, notes, counter talk), only with words of the region; checked with
// LanguageTool before release.

import { ERRANDS_MORE, PERSUADE_SPOTS_MORE, TROUBLES_MORE } from "./solveMore";
import { CALM, CLOSED, NO, SORRY, WELCOME, YES } from "./solveSay";

export interface SolveLine {
  /** What the other person says (German) and its Chinese. */
  de: string;
  zh: string;
  /** What you should answer, in Chinese. */
  ask: string;
  /** The point is there: understood. */
  ok: RegExp[];
  /** Said the way people say it. Absent = any right answer of two words or more (or a whole one, like „Gern!“). */
  best?: RegExp[];
  /** What people would answer here (shown after a miss or an answer that was too short). */
  model: string;
  /** The grammar of the region, for a little extra XP, and an answer that uses it. */
  plus?: RegExp[];
  plusModel?: string;
}

/** A short real-life text: an announcement, a notice, a note, a text message. */
export interface SolveDoc {
  kind: string;
  title: string;
  de: string[];
  zh: string[];
}

export interface Trouble {
  id: string;
  region: number;
  /** The scene it waits in. */
  scene: string;
  /** Shown from this level on. */
  from: number;
  who: string;
  title: string;
  /** The situation, in Chinese. */
  intro: string;
  /** 说: the short talk. */
  talk: SolveLine[];
  /** 读: the text that tells where to go, and the scene it means. */
  doc: SolveDoc;
  goal: string;
  /** The thanks at the end (German, Chinese). */
  thanks: [string, string];
}

export type FieldCheck =
  | "name"
  | "date"
  | "plz"
  | "street"
  | "phone"
  | "email"
  | "nation"
  | "number"
  | "iban"
  | "text";

export interface FormField {
  de: string;
  zh: string;
  check: FieldCheck;
  /** The content has to match the notice (on normalize()d text). */
  must?: RegExp;
  mustZh?: string;
  ph?: string;
}

export interface Errand {
  id: string;
  region: number;
  scene: string;
  from: number;
  who: string;
  title: string;
  intro: string;
  doc: SolveDoc;
  qs: Array<{ q: string; options: string[]; answer: string }>;
  form: { title: string; fields: FormField[] };
  talk: SolveLine[];
  achieve: string;
}

export type FavorEffect =
  | { kind: "discount"; region: number }
  | { kind: "soup" }
  | { kind: "short"; a: string; b: string }
  /** 小服务 (regions 4–20): once an hour where the person stands, heal like the soup; `line` is what they say. */
  | { kind: "service"; label: string; line: [string, string] };

/** A local persuasion person (src/data/persuadeRegions.ts) standing on the map, and what winning them over does. */
export interface PersuadeSpot {
  id: string;
  scene: string;
  effect: FavorEffect;
  /** What paying instead looks like (Chinese). */
  payZh: string;
}

const T = (
  de: string,
  zh: string,
  ask: string,
  ok: RegExp[],
  model: string,
  more: Pick<SolveLine, "best" | "plus" | "plusModel"> = {},
): SolveLine => ({ de, zh, ask, ok, model, ...more });

const PILOT_TROUBLES: Trouble[] = [
  // ---- 第 1 区 ----
  {
    id: "t1-umzug",
    region: 1,
    scene: "r1-a6",
    from: 2,
    who: "Herr Wolf（搬家工人）",
    title: "这箱放哪儿？",
    intro:
      "搬家工人 Herr Wolf 抱着一个大箱子站在楼道里，箱子上写着 Bücher。他不知道这箱该放哪儿。",
    talk: [
      T(
        "Hallo! Wohin kommt die Kiste?",
        "你好！这个箱子放哪儿？",
        "告诉他：放到地下室去。",
        [/keller|\bunten\b/],
        "In den Keller, bitte.",
        { best: [/\b(in den|zum) (\w+ )?keller\b|\bnach unten\b/] },
      ),
      T(
        "Puh, die ist schwer. Sind da Bücher drin?",
        "哎，好重。里面是书吗？",
        "回答：对，是书。",
        [YES, /^(?!.*\bnein\b).*buecher/],
        "Ja, das sind meine Bücher.",
      ),
      T(
        "Okay. Brauchen Sie noch Hilfe?",
        "好。您还需要帮忙吗？",
        "回答：不用了，非常感谢。",
        [/^(?!.*\bja\b).*(\bdank|\bnein\b|geht schon|schaffe)/],
        "Nein, vielen Dank!",
      ),
    ],
    doc: {
      kind: "箱子上的纸条",
      title: "Zettel auf der Kiste",
      de: [
        "Küche: Kiste 1–3",
        "Schlafzimmer: Kiste 4",
        "Bücher bitte in den Keller!",
      ],
      zh: ["厨房：1–3 号箱", "卧室：4 号箱", "书请放到地下室！"],
    },
    goal: "r1-a3",
    thanks: [
      "Super, danke! Jetzt ist der Flur frei.",
      "太好了，谢谢！楼道终于空出来了。",
    ],
  },
  {
    id: "t1-paket",
    region: 1,
    scene: "r1-b2",
    from: 3,
    who: "Frau Kaya（快递员）",
    title: "包裹没人收",
    intro:
      "快递员 Frau Kaya 拿着一个给 Familie Yilmaz 的包裹，按了半天门铃没人开门。门上贴着一张纸条。",
    talk: [
      T(
        "Guten Tag! Wohnen Sie hier?",
        "您好！您住在这儿吗？",
        "回答：不，我不住这儿。",
        [NO],
        "Nein, ich wohne nicht hier.",
      ),
      T(
        "Kennen Sie Familie Yilmaz?",
        "您认识 Yilmaz 一家吗？",
        "回答：认识，他们是我的邻居。",
        [YES, /nachbar|nebenan|neben (mir|uns)/],
        "Ja, das sind meine Nachbarn.",
        { best: [/nachbar|nebenan|neben (mir|uns)|\bkenne (ich )?(sie|die)\b|\bdie kenne ich\b/] },
      ),
      T(
        "Können Sie das Paket nehmen?",
        "您能收下这个包裹吗？",
        "回答：可以，没问题。",
        [YES],
        "Ja, kein Problem.",
      ),
    ],
    doc: {
      kind: "门上的纸条",
      title: "Zettel an der Tür",
      de: [
        "Liebe Paketbotin,",
        "wir sind heute nicht zu Hause.",
        "Bitte geben Sie das Paket unserer Nachbarin, Frau Roth.",
        "Sie wohnt am Ende der Straße und backt heute einen Kuchen.",
        "Danke! Familie Yilmaz",
      ],
      zh: [
        "亲爱的快递员：",
        "我们今天不在家。",
        "请把包裹交给我们的邻居 Roth 太太。",
        "她住在这条街的尽头，今天在烤蛋糕。",
        "谢谢！Yilmaz 一家",
      ],
    },
    goal: "r1-b6",
    thanks: [
      "Vielen Dank! Dann muss ich nicht noch einmal kommen.",
      "太感谢了！这样我就不用再跑一趟了。",
    ],
  },
  {
    id: "t1-emma",
    region: 1,
    scene: "r1-c2",
    from: 4,
    who: "Emma（楼里的小女孩）",
    title: "妈妈去哪儿了？",
    intro:
      "楼梯上坐着一个小女孩 Emma，她找不到妈妈了，手里攥着一张妈妈留的纸条。她还小，对她用 du。",
    talk: [
      T(
        "Wo ist meine Mama?",
        "我妈妈在哪儿？",
        "告诉她：她在做饭。",
        [/koch|kueche|macht .*essen/],
        "Sie kocht.",
      ),
      T(
        "Mit wem?",
        "和谁一起？",
        "回答：和 Ali 太太一起。",
        [/\bali\b/],
        "Mit Frau Ali.",
        { best: [/\b(mit|bei) (der )?(frau )?ali\b/] },
      ),
      T(
        "Kommst du mit?",
        "你跟我一起去吗？",
        "回答：好，我们一起去。",
        [YES, /zusammen|\bkomme\b|gehen wir|\blos\b/],
        "Ja, wir gehen zusammen.",
      ),
    ],
    doc: {
      kind: "妈妈的纸条",
      title: "Zettel von Mama",
      de: [
        "Emma, ich koche heute mit Frau Ali.",
        "Komm bitte zu uns:",
        "im Erdgeschoss, gleich am Eingang.",
        "Mama",
      ],
      zh: [
        "Emma，我今天和 Ali 太太一起做饭。",
        "你来我们这儿吧：",
        "一楼（Erdgeschoss），进门就是。",
        "妈妈",
      ],
    },
    goal: "r1-c1",
    thanks: ["Danke! Mama, Mama, ich bin da!", "谢谢！妈妈，妈妈，我来啦！"],
  },
  {
    id: "t1-kurs",
    region: 1,
    scene: "r1-d3",
    from: 6,
    who: "Yusuf（新学生）",
    title: "找不到教室",
    intro:
      "走廊里有个陌生人 Yusuf，拿着课表转来转去，找不到他的德语课。他和你差不多大，可以用 du。",
    talk: [
      T(
        "Entschuldigung, ist der Deutschkurs in Raum 12?",
        "打扰一下，德语课是在 12 号教室吗？",
        "回答：今天不在 12 号教室。",
        [/\b(nicht|nein|woanders)\b|anderen? raum/],
        "Nein, heute nicht.",
      ),
      T(
        "Und wann beginnt er?",
        "那几点开始？",
        "回答：九点开始。",
        [/\b9\b/],
        "Um neun Uhr.",
        { best: [/\bum 9\b|\b9 uhr\b/] },
      ),
      T(
        "Danke! Ich bin Yusuf. Und du?",
        "谢谢！我叫 Yusuf。你呢？",
        "告诉他你叫什么。",
        [/(ich heisse|ich bin|mein name ist|^bin|^heisse|nenn mich) \S+|^(?!(?:ich|nein|nicht|ja|weiss|keine?) )[a-z]+( [a-z]+)?$/],
        "Ich heiße Lin.",
      ),
    ],
    doc: {
      kind: "门上的告示",
      title: "Achtung, Deutschkurs!",
      de: [
        "Der Deutschkurs A1 ist heute nicht in Raum 12.",
        "Wir sind im Raum mit den vielen Zetteln an der Wand.",
        "Beginn: 9 Uhr",
        "Frau Berg",
      ],
      zh: [
        "A1 德语课今天不在 12 号教室。",
        "我们在墙上贴满纸条的那个房间。",
        "开始：9 点",
        "Berg 老师",
      ],
    },
    goal: "r1-d2",
    thanks: [
      "Ah, da ist es! Danke, bis später!",
      "啊，就是这儿！谢谢，回头见！",
    ],
  },
  {
    id: "t1-kalender",
    region: 1,
    scene: "r1-e2",
    from: 8,
    who: "Herr Schulz（职介所顾问）",
    title: "日程本丢了",
    intro:
      "职介所的顾问 Herr Schulz 急得满头汗：他的日程本不见了，十一点还有约。他的桌上有一张便条。",
    talk: [
      T(
        "Haben Sie meinen Kalender gesehen?",
        "您看见我的日程本了吗？",
        "回答：没有，很抱歉。",
        [NO, SORRY],
        "Nein, leider nicht.",
      ),
      T(
        "Ich habe um elf einen Termin. Wie spät ist es?",
        "我十一点有个约。现在几点了？",
        "回答：现在十点半。",
        [/\b10 30\b/],
        "Es ist halb elf.",
      ),
      T(
        "Oh nein! Können Sie mir helfen?",
        "糟了！您能帮我吗？",
        "回答：可以，我帮您找。",
        [YES, /^(?!.*\b(nein|leider)\b).*(such|helf|finden)/],
        "Ja, ich helfe Ihnen.",
      ),
    ],
    doc: {
      kind: "桌上的便条",
      title: "Notiz",
      de: [
        "10 Uhr: Kurs im Hörsaal – Kalender war noch da.",
        "10:20 Uhr: kurz ins Büro, Akten holen.",
        "Jetzt: kein Kalender!",
        "Das Büro ist leer, die Tür ist offen.",
      ],
      zh: [
        "10 点：讲堂上课——日程本还在。",
        "10:20：去办公室拿了一下文件。",
        "现在：日程本不见了！",
        "办公室空着，门开着。",
      ],
    },
    goal: "r1-e4",
    thanks: [
      "Mein Kalender! Sie haben mir den Tag gerettet.",
      "我的日程本！您可救了我一天。",
    ],
  },
  // ---- 第 2 区 ----
  {
    id: "t2-kaese",
    region: 2,
    scene: "r2-a4",
    from: 11,
    who: "Herr Novak（外地来的老人）",
    title: "哪儿有奶酪？",
    intro:
      "一位外地来的老人 Herr Novak 在菜摊街问来问去，想买山里的奶酪。他手里有一张集市传单。",
    talk: [
      T(
        "Entschuldigung, wo gibt es hier Käse?",
        "打扰一下，这儿哪儿有奶酪？",
        "回答：在 4 号摊。",
        [/\b4\b|messerladen/],
        "Am Stand vier.",
      ),
      T(
        "Ist er teuer?",
        "贵吗？",
        "回答：不贵，一公斤 9 欧。",
        [/\b9\b|nicht (so |sehr |zu )?teuer|billig|guenstig|\bnein\b/],
        "Nein, neun Euro das Kilo.",
      ),
      T(
        "Danke! Sie sind sehr nett.",
        "谢谢！您人真好。",
        "回答：不客气。",
        [WELCOME],
        "Gern geschehen!",
      ),
    ],
    doc: {
      kind: "集市传单",
      title: "Käse aus den Bergen",
      de: [
        "Frischer Käse aus den Bergen!",
        "1 Kilo nur 9 Euro.",
        "Stand 4 – neben dem Messerladen.",
      ],
      zh: ["山里来的新鲜奶酪！", "一公斤只要 9 欧。", "4 号摊——在刀具店旁边。"],
    },
    goal: "r2-a2",
    thanks: ["Mmh, der riecht gut! Vielen Dank.", "嗯，真香！多谢。"],
  },
  {
    id: "t2-kleid",
    region: 2,
    scene: "r2-b1",
    from: 13,
    who: "Frau Petrović（顾客）",
    title: "裙子买小了",
    intro:
      "Frau Petrović 在秤巷买了一条裙子，回家一试太小了。她拿着小票，不知道该去哪儿换。",
    talk: [
      T(
        "Das Kleid ist zu klein. Was mache ich jetzt?",
        "这条裙子太小了。我现在怎么办？",
        "回答：您可以换。",
        [/tausch|zurueck/],
        "Sie können es umtauschen.",
      ),
      T(
        "Brauche ich den Bon?",
        "我需要小票吗？",
        "回答：要，您需要小票。",
        [YES, /^(?!.*\b(nein|keinen?)\b).*(\bbon\b|kassen\w+|quittung)/],
        "Ja, den brauchen Sie.",
      ),
      T(
        "Wie lange kann ich es umtauschen?",
        "多久之内可以换？",
        "回答：14 天之内。",
        [/\b14\b|\b2 wochen\b/],
        "Vierzehn Tage.",
        { best: [/\b14 tagen?\b|\b2 wochen\b/] },
      ),
    ],
    doc: {
      kind: "小票",
      title: "Kassenbon – Mode Lange",
      de: [
        "Mode Lange, Waagegasse 8",
        "1 Kleid, blau, Größe 36: 39,90 €",
        "Umtausch nur mit Bon, 14 Tage.",
        "Bitte an der Kasse.",
      ],
      zh: [
        "Lange 时装，秤巷 8 号",
        "连衣裙一条，蓝色，36 码：39.90 欧",
        "凭小票 14 天内可换。",
        "请到收银台办理。",
      ],
    },
    goal: "r2-b5",
    thanks: ["Größe 38 passt! Danke schön.", "38 码正合适！谢谢。"],
  },
  {
    id: "t2-einkauf",
    region: 2,
    scene: "r2-c3",
    from: 15,
    who: "Leon（学生）",
    title: "去哪儿买菜？",
    intro:
      "学生 Leon 第一次自己做饭，站在粮仓门口发愁。他妈妈刚给他发了一条短信。他是同龄人，用 du。",
    talk: [
      T(
        "Hey! Ist der Markt heute offen?",
        "嘿！集市今天开吗？",
        "回答：不开，集市今天关门。",
        [CLOSED, /\bnein\b|leider nicht/],
        "Nein, der Markt ist heute zu.",
      ),
      T(
        "Wo kaufe ich dann Milch?",
        "那我去哪儿买牛奶？",
        "回答：在超市。",
        [/supermarkt/],
        "Im Supermarkt.",
      ),
      T(
        "Und wie viele Eier brauche ich für einen Kuchen?",
        "做一个蛋糕要几个鸡蛋？",
        "回答：你需要四个鸡蛋。",
        [/\b4\b/],
        "Du brauchst vier Eier.",
        { best: [/\b4\b/] },
      ),
    ],
    doc: {
      kind: "短信",
      title: "SMS von Mama",
      de: [
        "Leon, kauf bitte Milch, Eier und Reis.",
        "Der Markt ist heute zu.",
        "Geh in den Supermarkt!",
        "Kuss, Mama",
      ],
      zh: [
        "Leon，请买牛奶、鸡蛋和米。",
        "集市今天关门。",
        "去超市吧！",
        "亲亲，妈妈",
      ],
    },
    goal: "r2-c2",
    thanks: [
      "Cool, danke! Heute Abend gibt es Kuchen.",
      "酷，谢啦！今晚有蛋糕吃。",
    ],
  },
  {
    id: "t2-cafe",
    region: 2,
    scene: "r2-d2",
    from: 16,
    who: "Herr und Frau Svensson（游客）",
    title: "约好的咖啡馆",
    intro:
      "一对游客夫妇 Svensson 拿着朋友的邀请，在集市广场找一家咖啡馆，找了半个小时。",
    talk: [
      T(
        "Entschuldigung, wir suchen das Café „Morgen“.",
        "打扰一下，我们在找「Morgen」咖啡馆。",
        "回答：它在广场入口那儿。",
        [/anfang|vorne|eingang|\bdort\b|drueben|marktplatz|\bda\b/],
        "Das ist am Anfang vom Marktplatz.",
      ),
      T(
        "Ist es weit?",
        "远吗？",
        "回答：不远，五分钟。",
        [/\b5\b|nicht (so |sehr )?weit|\bnein\b|gleich|um die ecke/],
        "Nein, nur fünf Minuten.",
      ),
      T(
        "Was können wir dort essen?",
        "我们在那儿能吃点什么？",
        "向他们推荐蛋糕。",
        [/kuchen/],
        "Probieren Sie den Kuchen, der ist super!",
      ),
    ],
    doc: {
      kind: "朋友的邀请",
      title: "Einladung",
      de: [
        "Wir treffen uns am Samstag um drei",
        "im Café „Morgen“ am Anfang vom Marktplatz.",
        "Das Café ist fast leer – aber der Kuchen ist super!",
        "Bis dann, Karin",
      ],
      zh: [
        "我们星期六三点见，",
        "在集市广场入口的「Morgen」咖啡馆。",
        "咖啡馆几乎没人——但蛋糕超好吃！",
        "到时见，Karin",
      ],
    },
    goal: "r2-d1",
    thanks: [
      "Da ist Karin! Danke, und schönen Tag noch!",
      "Karin 在那儿！谢谢，祝您今天愉快！",
    ],
  },
  {
    id: "t2-geld",
    region: 2,
    scene: "r2-e3",
    from: 18,
    who: "Herr Vogel（老先生）",
    title: "星期六取钱",
    intro:
      "今天是星期六。老先生 Herr Vogel 下午要付房租，可是身上没现金。他手里有一张银行的传单。",
    talk: [
      T(
        "Ist die Bank heute offen?",
        "银行今天开门吗？",
        "回答：不开，星期六关门。",
        [CLOSED, /\bnein\b|leider nicht/],
        "Nein, am Samstag ist sie zu.",
      ),
      T(
        "Aber ich brauche Geld!",
        "可我需要钱！",
        "回答：您可以去取款机取。",
        [/automat/],
        "Gehen Sie zum Geldautomaten.",
      ),
      T(
        "Und wo ist der?",
        "取款机在哪儿？",
        "回答：在银行门厅里，24 小时开。",
        [/foyer|vorraum|\b24\b|\bbank\b|rund um die uhr/],
        "Im Foyer von der Bank.",
      ),
    ],
    doc: {
      kind: "银行传单",
      title: "Sparkasse am Markt",
      de: [
        "Öffnungszeiten: Montag bis Freitag, 9–16 Uhr",
        "Samstag und Sonntag geschlossen.",
        "Geldautomat im Foyer: 24 Stunden.",
      ],
      zh: [
        "营业时间：周一到周五，9–16 点",
        "周六、周日关门。",
        "门厅取款机：24 小时。",
      ],
    },
    goal: "r2-e4",
    thanks: [
      "Ach so, der Automat! Danke, junger Mensch.",
      "原来还有取款机！谢谢你，年轻人。",
    ],
  },
  // ---- 第 3 区 ----
  {
    id: "t3-zug",
    region: 3,
    scene: "r3-a2",
    from: 21,
    who: "Herr Albrecht（老人）",
    title: "火车取消了",
    intro:
      "无名小站的站台上，老人 Herr Albrecht 急得团团转：去 Hanau 的车一直没来。喇叭里刚播过一条广播。",
    talk: [
      T(
        "Fährt der Zug nach Hanau?",
        "去 Hanau 的火车开吗？",
        "回答：不开，火车今天取消了。",
        [/faellt .*aus|faehrt (heute )?(leider )?nicht|kein zug|ausgefallen|gestrichen|\bnein\b|leider nicht/],
        "Nein, der Zug fällt heute aus.",
      ),
      T(
        "Und jetzt? Wie komme ich nach Hanau?",
        "那怎么办？我怎么去 Hanau？",
        "回答：您可以坐公交车。",
        [/\bbus\b|ersatzverkehr/],
        "Nehmen Sie den Bus.",
      ),
      T(
        "Wann fährt der Bus?",
        "公交车几点开？",
        "回答：10 点 15 分。",
        [/\b10 15\b/],
        "Um Viertel nach zehn.",
        { best: [/\bum\b|\buhr\b|viertel/] },
      ),
    ],
    doc: {
      kind: "车站广播",
      title: "Durchsage",
      de: [
        "Der Zug nach Hanau fällt heute aus.",
        "Bitte nehmen Sie den Bus.",
        "Der Bus fährt um 10:15 Uhr am Anfang der Bahnhofstraße ab.",
      ],
      zh: [
        "去 Hanau 的火车今天取消。",
        "请改乘公交车。",
        "公交车 10:15 从站前街口发车。",
      ],
    },
    goal: "r3-a1",
    thanks: [
      "Da kommt der Bus! Danke, Sie sind ein Engel.",
      "车来了！谢谢，您真是个好人。",
    ],
  },
  {
    id: "t3-tasche",
    region: 3,
    scene: "r3-b3",
    from: 23,
    who: "Frau Okafor（游客）",
    title: "包丢了",
    intro:
      "老城里绕晕了的游客 Frau Okafor 发现包不见了，快哭了。街边咖啡馆门上贴着一张纸条。",
    talk: [
      T(
        "Ich habe meine Tasche verloren!",
        "我的包丢了！",
        "先安慰她：别担心。",
        [CALM, SORRY],
        "Keine Sorge! Wir finden sie.",
      ),
      T(
        "Wohin soll ich gehen?",
        "我该去哪儿？",
        "回答：去失物招领处。",
        [/fundbuero/],
        "Zum Fundbüro.",
      ),
      T(
        "Wie komme ich dahin?",
        "怎么走？",
        "指路：直走，然后第二条街左拐。",
        [/^(?!.*rechts).*(geradeaus|links)/],
        "Geradeaus und dann die zweite Straße links.",
        { best: [/^(?!.*rechts)(.*geradeaus.*links|.*\b(zweite|2)\b.*links|.*links.*\b(zweite|2)\b)/] },
      ),
    ],
    doc: {
      kind: "咖啡馆门上的纸条",
      title: "Tasche gefunden?",
      de: [
        "Hier im Café gibt es keine Fundsachen.",
        "Bitte gehen Sie zum Fundbüro:",
        "geradeaus, dann die zweite Straße links.",
      ],
      zh: [
        "本咖啡馆不收失物。",
        "请去失物招领处：",
        "直走，然后第二条街左拐。",
      ],
    },
    goal: "r3-b5",
    thanks: [
      "Meine Tasche! Alles ist noch da. Danke!",
      "我的包！东西都在。谢谢！",
    ],
  },
  {
    id: "t3-kuchen",
    region: 3,
    scene: "r3-c2",
    from: 25,
    who: "Herr Kim（旅客）",
    title: "晚点的二十五分钟",
    intro:
      "旅客 Herr Kim 的火车晚点了。今天是他女儿的生日，他想趁这段时间买个蛋糕。女儿刚发来一条短信。",
    talk: [
      T(
        "Mein Zug hat Verspätung. Wie viel?",
        "我的车晚点了。晚多久？",
        "看看时刻表，说：晚 25 分钟。",
        [/\b25\b/],
        "Fünfundzwanzig Minuten.",
        { best: [/\b25 min/] },
      ),
      T(
        "Dann habe ich Zeit. Meine Tochter hat heute Geburtstag!",
        "那我有时间了。我女儿今天过生日！",
        "祝贺他：祝你女儿生日快乐（Herzlichen Glückwunsch）。",
        [/glueckwunsch|alles (gute|liebe)|happy birthday|gratul/],
        "Herzlichen Glückwunsch!",
      ),
      T(
        "Wo kann ich hier einen Kuchen kaufen?",
        "这儿哪里能买到蛋糕？",
        "回答：在车站的面包店。",
        [/baecker/],
        "In der Bäckerei im Bahnhof.",
      ),
    ],
    doc: {
      kind: "女儿的短信",
      title: "SMS von Mina",
      de: [
        "Papa, bringst du einen Kuchen mit?",
        "Im Bahnhof gibt es heute Geburtstagsbrot!",
        "Die Bäckerei ist in der Fahrplanhalle.",
      ],
      zh: [
        "爸爸，你带个蛋糕回来好吗？",
        "车站今天有生日面包！",
        "面包店在时刻表大厅里。",
      ],
    },
    goal: "r3-c5",
    thanks: [
      "Ein Geburtstagsbrot! Mina wird sich freuen.",
      "生日面包！Mina 一定会高兴的。",
    ],
  },
  {
    id: "t3-fieber",
    region: 3,
    scene: "r3-d2",
    from: 26,
    who: "Paul（年轻旅客）",
    title: "星期天发烧",
    intro:
      "今天是星期天。年轻旅客 Paul 坐在旅馆窗边，发着烧。旅馆前台给了他一张信息卡。他和你差不多大，用 du。",
    talk: [
      T(
        "Mir geht es nicht gut. Ich habe Fieber.",
        "我不舒服，发烧了。",
        "关心他：问他哪儿疼。",
        [/\bweh\b|schmerz|\bwo\b/],
        "Was tut dir weh?",
      ),
      T(
        "Der Kopf. Ist die Apotheke heute offen?",
        "头疼。药店今天开门吗？",
        "回答：今天是星期天，药店关门。",
        [CLOSED, /sonntag|\bnein\b|leider nicht/],
        "Nein, heute ist Sonntag, sie ist zu.",
      ),
      T(
        "Was mache ich jetzt?",
        "那我现在怎么办？",
        "回答：你去医院吧。",
        [/krankenhaus|\barzt\b|notdienst|station 3/],
        "Geh ins Krankenhaus, dort ist ein Arzt.",
      ),
    ],
    doc: {
      kind: "旅馆信息卡",
      title: "Hotel-Info",
      de: [
        "Apotheke am Fluss: Montag bis Samstag, 8–20 Uhr.",
        "Sonntag: Notdienst im Krankenhaus.",
        "Gehen Sie zur Station 3, dort ist ein Arzt.",
      ],
      zh: [
        "河边药店：周一到周六，8–20 点。",
        "星期天：医院值班。",
        "请去 3 号病房，那里有医生。",
      ],
    },
    goal: "r3-d6",
    thanks: [
      "Danke … der Arzt sagt, es ist nur eine Grippe.",
      "谢谢……医生说只是流感。",
    ],
  },
  {
    id: "t3-karte",
    region: 3,
    scene: "r3-e3",
    from: 28,
    who: "Herr Braun（旅客）",
    title: "车票不见了",
    intro:
      "候车楼里，Herr Braun 翻遍了口袋也找不到车票，二十分钟后就要开车。他手机里还有一条自己写的备忘。",
    talk: [
      T(
        "Ich finde meine Fahrkarte nicht!",
        "我找不到我的车票了！",
        "问他：您刚才在哪儿？",
        [/\bwo\b/],
        "Wo waren Sie vorhin?",
      ),
      T(
        "Ich weiß nicht … Der Zug fährt in zwanzig Minuten!",
        "我不知道……二十分钟后就开车了！",
        "回答：别着急，我们还有时间。",
        [CALM, /\bzeit\b/],
        "Keine Sorge, wir haben noch Zeit.",
      ),
      T(
        "Und wenn ich sie nicht finde? Eine neue Karte kostet 89 Euro!",
        "要是找不到呢？新票要 89 欧！",
        "回答：89 欧太贵了，我们再找找。",
        [/teuer|such|finden/],
        "Das ist zu teuer. Wir suchen noch einmal.",
      ),
    ],
    doc: {
      kind: "手机备忘",
      title: "Notiz im Handy",
      de: [
        "21:30 Wartesaal.",
        "Müde – auf der letzten Bank geschlafen,",
        "ganz am Ende, bei der Tür.",
        "Fahrkarte??",
      ],
      zh: [
        "21:30 候车室。",
        "累了——在最后一张长椅上睡了一觉，",
        "最里面，门边上。",
        "车票？？",
      ],
    },
    goal: "r3-e8",
    thanks: [
      "Da ist sie, unter der Bank! Tausend Dank!",
      "在这儿，就在长椅底下！千恩万谢！",
    ],
  },
];

const PILOT_ERRANDS: Errand[] = [
  {
    id: "e1-vhs",
    region: 1,
    scene: "r1-d4",
    from: 6,
    who: "Frau Berg（夜校秘书）",
    title: "报名夜校德语课",
    intro:
      "夜校楼里贴着德语课的告示。报名要先看清告示，再填一张报名表，最后到办公室窗口交表。",
    doc: {
      kind: "告示",
      title: "Volkshochschule – Deutschkurse",
      de: [
        "Deutsch A1 (Kurs 241-03)",
        "Montag und Mittwoch, 18–20 Uhr",
        "Beginn: 2. März, 10 Termine",
        "Preis: 120 Euro",
        "Anmeldung: Formular ausfüllen und im Büro abgeben.",
      ],
      zh: [
        "德语 A1（课号 241-03）",
        "每周一和周三，18–20 点",
        "开课：3 月 2 日，共 10 次",
        "费用：120 欧",
        "报名：填好表格交到办公室。",
      ],
    },
    qs: [
      {
        q: "课在星期几上？",
        options: ["星期一和星期三", "星期二和星期四", "只有星期六"],
        answer: "星期一和星期三",
      },
      {
        q: "这门课多少钱？",
        options: ["120 欧", "12 欧", "210 欧"],
        answer: "120 欧",
      },
    ],
    form: {
      title: "Anmeldung zum Kurs",
      fields: [
        {
          de: "Kursnummer",
          zh: "课号（告示上写着）",
          check: "text",
          must: /^241 ?03$/,
          mustZh: "课号照告示上抄：241-03",
        },
        { de: "Familienname", zh: "姓", check: "name", ph: "z. B. Wang" },
        { de: "Vorname", zh: "名", check: "name", ph: "z. B. Lin" },
        {
          de: "Geburtsdatum",
          zh: "出生日期（日.月.年）",
          check: "date",
          ph: "TT.MM.JJJJ",
        },
        {
          de: "Straße und Hausnummer",
          zh: "街道和门牌号",
          check: "street",
          ph: "z. B. Lindenstraße 5",
        },
        { de: "PLZ", zh: "邮编（5 位数字）", check: "plz" },
        { de: "Ort", zh: "城市", check: "name" },
        { de: "Telefon", zh: "电话", check: "phone" },
      ],
    },
    talk: [
      T(
        "Guten Tag! Was kann ich für Sie tun?",
        "您好！有什么可以帮您？",
        "回答：我想报名德语课。",
        [/anmeld|kurs\b/],
        "Ich möchte mich für den Deutschkurs anmelden.",
        { best: [/\b(moechte|wuerde|suche|interessiere|brauche|gern|gerne|wegen|fuer)\b/] },
      ),
      T(
        "Gern. Der Kurs kostet 120 Euro. Zahlen Sie bar oder mit Karte?",
        "好的。课程 120 欧。您付现金还是刷卡？",
        "回答：刷卡。",
        [/karte\b|\bbar\b/],
        "Mit Karte, bitte.",
      ),
      T(
        "Danke. Haben Sie noch Fragen?",
        "谢谢。您还有问题吗？",
        "问：课在哪个教室？",
        [/\braum\b|zimmer|\bwo\b/],
        "Ja, in welchem Raum ist der Kurs?",
      ),
    ],
    achieve: "solveVhs",
  },
  {
    id: "e2-konto",
    region: 2,
    scene: "r2-e4",
    from: 18,
    who: "Frau Sommer（银行顾问）",
    title: "开一个银行账户",
    intro:
      "在德国，房租、工资、手机费都要走银行账户。银行门口贴着学生账户的告示：先看清要带什么，再填开户表，最后和顾问谈。",
    doc: {
      kind: "告示",
      title: "Girokonto für Studierende",
      de: [
        "Sparkasse am Markt",
        "Girokonto für Studierende: 0 Euro im Monat (bis 25 Jahre).",
        "Bitte mitbringen: Pass, Meldebescheinigung, Studienbescheinigung.",
        "Ohne Termin: Montag bis Freitag, 9–12 Uhr.",
      ],
      zh: [
        "集市储蓄银行",
        "学生活期账户：每月 0 欧（25 岁以下）。",
        "请带：护照、住址登记证明、在读证明。",
        "不用预约：周一到周五 9–12 点。",
      ],
    },
    qs: [
      {
        q: "学生账户每个月多少钱？",
        options: ["0 欧", "5 欧", "25 欧"],
        answer: "0 欧",
      },
      {
        q: "不预约的话什么时候能来？",
        options: ["周一到周五 9–12 点", "星期六上午", "每天下午"],
        answer: "周一到周五 9–12 点",
      },
    ],
    form: {
      title: "Kontoeröffnung",
      fields: [
        { de: "Familienname", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        {
          de: "Geburtsdatum",
          zh: "出生日期（日.月.年）",
          check: "date",
          ph: "TT.MM.JJJJ",
        },
        {
          de: "Staatsangehörigkeit",
          zh: "国籍（用形容词，比如 chinesisch）",
          check: "nation",
        },
        { de: "Straße und Hausnummer", zh: "街道和门牌号", check: "street" },
        {
          de: "PLZ / Ort",
          zh: "邮编和城市（比如 60311 Frankfurt）",
          check: "text",
          must: /^\d{5} [a-z]/,
          mustZh: "先写 5 位邮编，再写城市：60311 Frankfurt",
        },
        {
          de: "Beruf",
          zh: "职业（告示说学生账户免费）",
          check: "text",
          must: /student/,
          mustZh: "要开免费的学生账户，职业写 Student 或 Studentin",
        },
        { de: "E-Mail", zh: "电子邮箱", check: "email" },
      ],
    },
    talk: [
      T(
        "Guten Tag! Haben Sie einen Termin?",
        "您好！您有预约吗？",
        "回答：没有，我没有预约。",
        [/kein(en)? termin|\bnein\b|leider nicht|ohne termin|\bkeinen\b/],
        "Nein, ich habe keinen Termin.",
      ),
      T(
        "Kein Problem, jetzt geht es auch ohne. Haben Sie Ihren Pass dabei?",
        "没关系，现在不预约也行。您带护照了吗？",
        "回答：带了，这是我的护照。",
        [YES, /^(?!.*\b(nein|nicht)\b).*\b(pass|reisepass|hier)\b/],
        "Ja, hier ist mein Pass.",
      ),
      T(
        "Danke. Und die Meldebescheinigung und die Studienbescheinigung?",
        "谢谢。住址登记证明和在读证明呢？",
        "回答：都在这儿。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\bhier\b|bescheinigung|dabei|beide)/],
        "Hier sind beide.",
      ),
    ],
    achieve: "solveKonto",
  },
  {
    id: "e3-fahrgast",
    region: 3,
    scene: "r3-c4",
    from: 25,
    who: "Herr Yıldız（车站服务中心）",
    title: "火车晚点，要回车钱",
    intro:
      "你坐的 ICE 晚点了一个多小时。在德国，晚点超过 60 分钟可以要回一部分车钱。先看车站的说明，再填 Fahrgastrechte 表，最后去服务中心。",
    doc: {
      kind: "车站说明",
      title: "Information zu ICE 578",
      de: [
        "ICE 578 nach Hamburg hat heute 70 Minuten Verspätung.",
        "Wir bitten um Entschuldigung.",
        "Ab 60 Minuten Verspätung bekommen Sie 25 % vom Fahrpreis zurück.",
        "Das Formular „Fahrgastrechte“ gibt es im Reisezentrum.",
      ],
      zh: [
        "开往汉堡的 ICE 578 今天晚点 70 分钟。",
        "我们深表歉意。",
        "晚点 60 分钟以上，退还车票钱的 25%。",
        "「乘客权利」表在车站服务中心领取。",
      ],
    },
    qs: [
      {
        q: "火车晚点多久？",
        options: ["70 分钟", "60 分钟", "25 分钟"],
        answer: "70 分钟",
      },
      {
        q: "晚点多少分钟以上可以退钱？",
        options: ["60 分钟", "25 分钟", "70 分钟"],
        answer: "60 分钟",
      },
    ],
    form: {
      title: "Fahrgastrechte-Formular",
      fields: [
        { de: "Familienname", zh: "姓", check: "name" },
        { de: "Vorname", zh: "名", check: "name" },
        {
          de: "Reisedatum",
          zh: "乘车日期（日.月.年）",
          check: "date",
          ph: "TT.MM.JJJJ",
        },
        {
          de: "Zielbahnhof",
          zh: "目的地车站（说明里写着）",
          check: "text",
          must: /hamburg/,
          mustZh: "目的地照说明写：Hamburg",
        },
        {
          de: "Zugnummer",
          zh: "车次（说明里写着）",
          check: "text",
          must: /578/,
          mustZh: "车次照说明写：ICE 578",
        },
        {
          de: "Verspätung in Minuten",
          zh: "晚点几分钟",
          check: "number",
          must: /^70$/,
          mustZh: "照说明写晚点的分钟数：70",
        },
        {
          de: "Fahrpreis in Euro",
          zh: "车票价格（欧元，随便编一个）",
          check: "number",
        },
        {
          de: "IBAN",
          zh: "银行账号 IBAN（DE 加 20 位数字，游戏里随便编）",
          check: "iban",
          ph: "DE00 0000 0000 0000 0000 00",
        },
      ],
    },
    talk: [
      T(
        "Guten Tag, was kann ich für Sie tun?",
        "您好，有什么可以帮您？",
        "回答：我的火车晚了 70 分钟。",
        [/verspaetung|\bspaet\w*|\b70\b/],
        "Mein Zug hatte siebzig Minuten Verspätung.",
        { best: [/\b70\b/] },
      ),
      T(
        "Das tut mir leid. Haben Sie das Formular dabei?",
        "很抱歉。您带表格了吗？",
        "回答：带了，给您。",
        [YES, /^(?!.*\b(nein|nicht)\b).*(\bhier\b|\bbitte\b|formular)/],
        "Ja, hier ist es.",
      ),
      T(
        "Danke. Sie bekommen 25 Prozent zurück. Bar oder auf Ihr Konto?",
        "谢谢。您可以拿回 25%。要现金还是打到账户？",
        "回答：打到我的账户上。",
        [/konto|ueberweis|\bbar\b/],
        "Auf mein Konto, bitte.",
      ),
    ],
    achieve: "solveFahrgast",
  },
];

/** The six local persuasion people of regions 1–3 on the map (ids from src/data/persuadeRegions.ts). */
const PILOT_SPOTS: PersuadeSpot[] = [
  {
    id: "r1-suppe",
    scene: "r1-camp",
    effect: { kind: "soup" },
    payZh: "给伙房一点钱，她每小时给你半碗汤",
  },
  {
    id: "r1-zelt",
    scene: "r1-camp",
    effect: { kind: "short", a: "r1-camp", b: "r1-c1" },
    payZh: "付钱请 Ben 带路，只开一个方向的近路",
  },
  {
    id: "r2-fahrrad",
    scene: "r2-b4",
    effect: { kind: "short", a: "r2-feuer", b: "r2-d1" },
    payZh: "照原价买下自行车，只开单程近路",
  },
  {
    id: "r2-pulli",
    scene: "r2-b2",
    effect: { kind: "discount", region: 2 },
    payZh: "付一笔手续费换货，以后本区商店 95 折",
  },
  {
    id: "r3-ticket",
    scene: "r3-a6",
    effect: { kind: "short", a: "r3-platz", b: "r3-e1" },
    payZh: "当场交罚款，只拿到单程的近路",
  },
  {
    id: "r3-anschluss",
    scene: "r3-a5",
    effect: { kind: "discount", region: 3 },
    payZh: "自己补差价，以后本区商店 95 折",
  },
];

// 铺到全部 16 区 (Lucas 2026-12-09): regions 4–20 are in solveMore.ts (type-only import back, so no cycle).
export const TROUBLES: Trouble[] = [...PILOT_TROUBLES, ...TROUBLES_MORE];
export const ERRANDS: Errand[] = [...PILOT_ERRANDS, ...ERRANDS_MORE];
export const PERSUADE_SPOTS: PersuadeSpot[] = [...PILOT_SPOTS, ...PERSUADE_SPOTS_MORE];
