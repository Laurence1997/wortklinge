// 规律书 text (Lucas 2026-12-04): 一句话 / 为什么 / 常见坑 for each entry of src/ui/rulesBook.ts, and the items of the
// entries that had no page before. Drafted with Claude (scripts/rulesbook/gen.py), checked by a second pass and by hand.
import type { Item } from '../ui/rulesBoard';

export interface BookText {
  intro?: string;
  /** 一句话: the rule in one sentence. */
  one?: string;
  /** 为什么: the reason behind the rule (Lucas: knowing why makes it stick). */
  why?: string;
  /** 形象地记: a picture or comparison that makes the rule stick (Lucas: 形象、深刻理解). */
  pic?: string;
  /** 常见坑: typical mistakes of Chinese learners, each with ✗ and the right form. */
  pit?: string[];
  items?: Item[];
}

export const BOOK_TEXT: Record<string, BookText> = {
  "g0": {
    "intro": "der、die、das 大部分得跟着词一起记，但有不少规律能帮你猜，而且越到后面越准：B1、B2 的长词多半带后缀，或者是复合词，看词尾就能定。下面每条都标了「都是」还是「多半是」。",
    "one": "名词连冠词一起背；词尾、复合词、意思能帮你猜。",
    "why": "德语的词性大多是历史留下来的，跟东西本身是男是女关系不大，所以 der Löffel、die Gabel、das Messer 三样餐具三个词性。汉语没有词性，英语早就丢了，所以对我们是全新的东西。好消息是后缀和复合词有规律：词尾定词性，复合词看最后一个词。",
    "pic": "给三个冠词各配一种颜色：der 蓝、die 红、das 绿。背单词时把整个词想成那个颜色，比如一本绿色的 Buch、一盏红色的 Lampe。",
    "pit": [
      "✗ 只背 Tisch → ✓ 背 der Tisch, die Tische：不带冠词背，后面变格和形容词词尾都定不下来。",
      "✗ die Türschlüssel → ✓ der Türschlüssel：复合词跟最后一个词走，不跟第一个。",
      "✗ die Mädchen（指一个女孩）→ ✓ das Mädchen：词尾比自然性别优先，-chen 一定是 das。"
    ]
  },
  "plural": {
    "intro": "复数词尾要跟单词一起记，但有几条规律能帮你先猜个大概。",
    "one": "复数冠词一律 die；词尾有 -e、-er、-(e)n、-s、不加五种。",
    "why": "德语复数没有一条总规则，是好几种老的变法混在一起留下来的。英语几乎都加 -s，德语加 -s 反而是少数，多用在外来词上。但有两条很管用：阴性名词多加 -(e)n，-er、-el、-en 结尾的阳性和中性多半不加。冠词倒很省事，复数不分性别，一律 die。",
    "pic": "复数像所有人走进同一个大房间：进门以后不分男女，门牌上只写 die。",
    "pit": [
      "✗ die Tischs → ✓ die Tische：-s 主要给外来词，德语本族词很少加 -s。",
      "✗ das Kinder → ✓ die Kinder：单数是 das，复数照样用 die。",
      "✗ mit den Kinder → ✓ mit den Kindern：复数第三格，名词还要加 -n。"
    ],
    "items": [
      {
        "head": "复数冠词一律 die",
        "body": "单数是 der、die 还是 das，到了复数都变成 die。不定冠词 ein 没有复数，直接不用；否定用 keine。",
        "ex": [
          "Die Kinder spielen im Garten.|孩子们在花园里玩。",
          "Ich habe zwei Brüder.|我有两个兄弟。",
          "Wir haben keine Kinder.|我们没有孩子。"
        ],
        "table": [
          [
            "单数",
            "复数"
          ],
          [
            "der Tisch",
            "die Tische"
          ],
          [
            "die Lampe",
            "die Lampen"
          ],
          [
            "das Buch",
            "die Bücher"
          ]
        ]
      },
      {
        "head": "五种词尾",
        "body": "复数一共就这五种做法，有的还要把元音变音（a → ä，o → ö，u → ü）。",
        "ex": [
          "Ich brauche zwei Stühle.|我需要两把椅子。",
          "Die Bücher liegen auf dem Tisch.|书在桌子上。",
          "Wo sind die Autos?|车都在哪儿？"
        ],
        "table": [
          [
            "词尾",
            "单数",
            "复数"
          ],
          [
            "-e",
            "der Tag",
            "die Tage"
          ],
          [
            "-e + 变音",
            "der Stuhl",
            "die Stühle"
          ],
          [
            "-er + 变音",
            "das Buch",
            "die Bücher"
          ],
          [
            "-(e)n",
            "die Frau",
            "die Frauen"
          ],
          [
            "-s",
            "das Auto",
            "die Autos"
          ],
          [
            "不加",
            "der Lehrer",
            "die Lehrer"
          ],
          [
            "不加 + 变音",
            "der Apfel",
            "die Äpfel"
          ]
        ]
      },
      {
        "head": "先猜的几条",
        "body": "① 阴性名词多半加 -(e)n：die Wohnung – die Wohnungen，die Straße – die Straßen。② -er、-el、-en 结尾的阳性和中性多半不加：der Lehrer、das Zimmer、der Wagen。③ -chen、-lein 不加：das Mädchen – die Mädchen。④ 以 -a、-o、-i、-u、-y 结尾的词多加 -s：die Oma、das Kino、das Taxi、das Handy。⑤ 女性的 -in 变成 -innen：die Lehrerin – die Lehrerinnen。",
        "ex": [
          "Die Wohnungen hier sind teuer.|这里的房子很贵。",
          "Unsere Lehrerinnen sind sehr nett.|我们的女老师们人都很好。",
          "Wo sind die Mädchen?|女孩们在哪儿？"
        ],
        "exc": "die Mutter – die Mütter、die Tochter – die Töchter 是阴性，却只变音不加词尾；die Hand – die Hände、die Stadt – die Städte 是 -e 加变音；die Firma – die Firmen、das Thema – die Themen 不加 -s。"
      },
      {
        "head": "第三格复数再加 -n",
        "body": "复数第三格，冠词是 den，名词后面再加 -n。名词已经以 -n 或 -s 结尾的，就不再加。",
        "ex": [
          "Ich spiele mit den Kindern.|我和孩子们玩。",
          "Er hilft seinen Freunden.|他帮他的朋友们。",
          "Wir sprechen mit den Lehrerinnen.|我们和女老师们谈话。"
        ],
        "exc": "den Frauen、den Autos 不再加 -n。"
      },
      {
        "head": "有的词只有复数，有的没有复数",
        "body": "die Leute、die Eltern、die Ferien 只用复数。das Obst、die Milch、das Geld 这类东西一般不说复数。",
        "ex": [
          "Meine Eltern wohnen in China.|我父母住在中国。",
          "Die Leute hier sind freundlich.|这里的人很友好。",
          "Wann sind die Ferien?|假期是什么时候？"
        ]
      }
    ]
  },
  "g1": {
    "intro": "这一页最值得先记，几乎没有例外。先记 -ung、-heit/-keit、-schaft、-tion、-in 这几条，其余的 B1 以后再看。",
    "one": "-ung、-heit、-keit、-schaft、-tion 和指女性的 -in，都是 die。",
    "why": "德语里后缀决定词性，前面的词根原来是什么都不管。-ung、-heit、-keit 把动词、形容词变成抽象名词，这些后缀本身是阴性，所以整个词都是 die。-tion 和英语一样，看到 information 就想到 die Information。-in 把男的变成女的，女的自然是 die。",
    "pic": "后缀像词尾盖的一个章：盖上 -ung、-heit、-tion，整个词就归 die 管，前面是什么都不算数。",
    "pit": [
      "✗ das Wohnung → ✓ die Wohnung：-ung 结尾是 die。",
      "✗ das Information → ✓ die Information：-tion 结尾是 die，和英语 -tion 对得上。",
      "✗ die Termin → ✓ der Termin：只有指女性的 -in 是 die，Termin 的 -in 不是后缀。"
    ]
  },
  "g2": {
    "intro": "准确率低一些，但遇到没把握的词，先猜 die 很划算。",
    "one": "-e 结尾的名词先猜 die，大约八九成能对。",
    "why": "-e 结尾的名词很多是从动词、形容词变来的，这批词大多是阴性。-ie、-ik、-ur、-anz 多是外来词，对应英语的 -y、-ic、-ure、-ance，在德语里多是阴性。但这一页是「多半」不是「一定」，例外要一个个记。",
    "pic": "把 -e 想成一个红色小尾巴（die 的颜色）：看到它先举红牌，再想一想它是不是指男人或动物。",
    "pit": [
      "✗ die Junge → ✓ der Junge：指男人和某些动物的 -e 词是 der。",
      "✗ die Käse → ✓ der Käse：der Name、der Käse 这几个要单独记。",
      "✗ die Auge → ✓ das Auge：das Auge、das Ende 是最常见的 das。"
    ]
  },
  "g3": {
    "intro": "先记 -chen/-lein、动词原形当名词、-um、-ment 这四条，其余的 B1 以后再看。",
    "one": "-chen、-lein 和动词原形当名词都是 das；-um、-ment 多半是。",
    "why": "-chen、-lein 是把东西说小的后缀，带这两个后缀的词一律中性，所以连女孩都是 das Mädchen。-um 是拉丁语中性名词的词尾，到德语里还是中性。动词原形当名词，说的是「这件事」，有点像英语的 swimming、reading，德语一律给 das。",
    "pic": "-chen 像一面缩小镜：什么东西放进去变小，出来都是 das，连 Mädchen 也一样。",
    "pit": [
      "✗ der Essen → ✓ das Essen：动词原形当名词一律 das。",
      "✗ das Raum → ✓ der Raum：-aum 是本族词，不算 -um。",
      "✗ 喊女服务员 Fräulein! → ✓ Entschuldigung!：Fräulein 是旧说法，现在当面这么叫人不礼貌。"
    ]
  },
  "g4": {
    "intro": "先记做事的人 -er、-ling、-ist、-ismus 这几条，其余的 B1 以后再看。",
    "one": "做事的人 -er、-ling、-ist、-ismus 结尾的名词多半是 der。",
    "why": "这一页很多后缀是用来指人的：动词加 -er 就是「做这件事的人」，-ist 也是，和英语 teacher、tourist 对得上。后缀做出来的是阳性形式，指女性要再加 -in，变成 die。-ling、-ismus 的后缀本身就是阳性。",
    "pic": "把这些词尾想成职业胸牌：Lehrer、Fahrer、Polizist，戴上胸牌先是 der，换成女的就在胸牌后面再缝一个 -in。",
    "pit": [
      "✗ der Fenster → ✓ das Fenster：不是动词变来的 -er 没有规律，要单独记。",
      "✗ die Student（指女生）→ ✓ die Studentin：指女性要加 -in。",
      "✗ das Frühling → ✓ der Frühling：-ling 结尾是 der。"
    ]
  },
  "g5": {
    "intro": "这些不看词尾，看词是什么东西。",
    "one": "星期、月份、季节、天气、酒多是 der；金属、幼崽是 das。",
    "why": "有一部分能讲出道理：星期大多带 -tag，跟着 der Tag 走（der Mittwoch 不带 -tag，也是 der）；汽车跟 der Wagen；-stoff 结尾的元素跟 der Stoff。别的大多是习惯，没有道理可讲，按类记比一个个记省事。人按自然性别，但词尾优先，所以 das Mädchen。",
    "pic": "把意思当成抽屉：日历、天气、酒放进 der 的抽屉，金子、银子和小宝宝放进 das 的抽屉。",
    "pit": [
      "✗ der Bier → ✓ das Bier：酒多是 der，啤酒是最常见的例外。",
      "✗ Der Nacht war kalt. → ✓ Die Nacht war kalt.：一天里的时段只有 Nacht 是 die。",
      "✗ der Kind → ✓ das Kind：小孩和幼崽是 das。"
    ]
  },
  "c1": {
    "intro": "先看「四个格」那页，弄清第三格、第四格是干什么的。这页只需要盯住两行：第四格只有阳性变（den / einen）；第三格全变（dem / der / dem / den）。kein、mein、dein、unser 的词尾和 ein 一样。",
    "one": "第四格只有阳性变 den；第三格全变：dem、der、dem、den。",
    "why": "德语靠冠词告诉你谁做事、谁被做、给了谁，所以语序可以比较自由。汉语和英语主要靠语序，所以我们不习惯去看冠词。表看着大，其实很多格子跟第一格一样：阴性、中性、复数的第四格都不变，只有阳性 der 变 den。",
    "pic": "到了第四格，只有阳性换衣服（der 换成 den），其他人站着不动；到了第三格，所有人都换衣服。",
    "pit": [
      "✗ Ich sehe der Mann. → ✓ Ich sehe den Mann.：sehen 后面是第四格，阳性要变 den。",
      "✗ mit die Kinder → ✓ mit den Kindern：mit 接第三格，复数是 den，名词再加 -n。",
      "✗ mit ein Freund → ✓ mit einem Freund：第三格阳性 ein 要变 einem。"
    ]
  },
  "kein": {
    "intro": "「没有」怎么说：名词用 kein，别的用 nicht。",
    "one": "名词前是 ein 或没有冠词，否定用 kein，不用 nicht。",
    "why": "可以把 kein 看成 ein 前面加了个 k，意思是「一个都没有」，所以它的词尾和 ein 完全一样。英语里对应 no：I have no time = Ich habe keine Zeit。kein 只管前面是 ein 或没有冠词的名词；前面是 der、mein 这类的，还有动作和形容词，都用 nicht。",
    "pic": "ein 是一个，kein 是零个：在 ein 前面加个 k，数量清零，词尾原样不动。",
    "pit": [
      "✗ Ich habe nicht Zeit. → ✓ Ich habe keine Zeit.：不带冠词的名词也用 kein 否定。",
      "✗ Ich habe nicht ein Auto. → ✓ Ich habe kein Auto.：ein 加名词要否定，直接把 ein 换成 kein。",
      "✗ Ich habe kein Hunger. → ✓ Ich habe keinen Hunger.：Hunger 是阳性，第四格要 keinen。"
    ],
    "items": [
      {
        "head": "把 ein 换成 kein",
        "body": "句子里有 ein、eine、einen，否定时直接换成 kein、keine、keinen，词尾照抄。复数没有 ein，否定用 keine。",
        "ex": [
          "Ich habe ein Auto.|我有一辆车。",
          "Ich habe kein Auto.|我没有车。",
          "Hast du einen Termin? Nein, ich habe keinen Termin.|你有预约吗？没有，我没有预约。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "kein",
            "keine",
            "kein",
            "keine"
          ],
          [
            "第四格",
            "keinen",
            "keine",
            "kein",
            "keine"
          ],
          [
            "第三格",
            "keinem",
            "keiner",
            "keinem",
            "keinen"
          ]
        ]
      },
      {
        "head": "没有冠词的名词也用 kein",
        "body": "Zeit、Geld、Lust、Hunger 这类不数个数的东西，还有复数，前面本来就没有冠词，否定也用 kein。",
        "ex": [
          "Ich habe keine Zeit.|我没时间。",
          "Er hat kein Geld.|他没钱。",
          "Ich habe heute keine Lust.|我今天没心情。",
          "Wir haben keine Kinder.|我们没有孩子。"
        ],
        "exc": "说「不会某种语言」常说 Ich spreche kein Deutsch。"
      },
      {
        "head": "什么时候用 nicht",
        "body": "名词前是 der、die、das 或 mein 这类，或者否定的是动词、形容词，用 nicht。具体放哪里见「nicht 放哪里」那一页。",
        "ex": [
          "Das ist nicht mein Handy.|这不是我的手机。",
          "Ich finde den Schlüssel nicht.|我找不到钥匙。",
          "Das Essen ist nicht teuer.|这饭不贵。"
        ]
      },
      {
        "head": "后面不跟名词：keinen、keins",
        "body": "名词已经说过了，回答时可以只说 kein，但要带上词尾：阳性第四格 keinen，中性 keins，阴性和复数 keine。",
        "ex": [
          "Hast du einen Stift? Nein, ich habe keinen.|你有笔吗？没有。",
          "Ist noch Brot da? Nein, es ist keins mehr da.|还有面包吗？没有了。",
          "Brauchst du eine Tüte? Nein, ich brauche keine.|你要袋子吗？不要。"
        ]
      }
    ]
  },
  "mein": {
    "intro": "「谁的」放在名词前面，变法和 ein 一样。",
    "one": "词干看主人是谁，词尾看名词，变法和 ein 一模一样。",
    "why": "物主冠词站在冠词的位置上，所以词尾照 ein 走：ein Bruder → mein Bruder，einen Schlüssel → meinen Schlüssel。要分清两件事：词干看「谁的」（他的 sein，她的 ihr），词尾看后面名词的性和格。英语的 his、her 也看主人，但词尾不变；德语两头都要看。",
    "pic": "mein 像一根两头的插头：前半截插在主人身上（我、你、他），后半截插在名词身上（阳性还是阴性、第几格）。",
    "pit": [
      "✗ Er besucht ihre Mutter.（想说他自己的妈妈）→ ✓ Er besucht seine Mutter.：主人是男的就用 sein，不看后面名词是阴性。",
      "✗ Ich suche mein Schlüssel. → ✓ Ich suche meinen Schlüssel.：Schlüssel 是阳性第四格，要 meinen。",
      "✗ Wo ist deine Vater? → ✓ Wo ist dein Vater?：阳性第一格没有词尾，和 ein 一样。"
    ],
    "items": [
      {
        "head": "谁的：七个词干",
        "body": "先按主人选词干。Ihr 大写是「您的」。",
        "ex": [
          "Das ist mein Bruder.|这是我兄弟。",
          "Wie ist Ihr Name?|您叫什么名字？",
          "Wo wohnt eure Tochter?|你们的女儿住在哪儿？"
        ],
        "exc": "euer 加词尾时去掉中间的 e：eure、euren、eurem。",
        "table": [
          [
            "人称",
            "物主冠词",
            "例子"
          ],
          [
            "ich",
            "mein",
            "mein Bruder"
          ],
          [
            "du",
            "dein",
            "dein Handy"
          ],
          [
            "er / es",
            "sein",
            "sein Auto"
          ],
          [
            "sie（她）",
            "ihr",
            "ihr Mann"
          ],
          [
            "wir",
            "unser",
            "unser Sohn"
          ],
          [
            "ihr（你们）",
            "euer",
            "euer Lehrer"
          ],
          [
            "sie（他们）/ Sie",
            "ihr / Ihr",
            "Ihr Name"
          ]
        ]
      },
      {
        "head": "词尾跟 ein 一样",
        "body": "词尾看后面名词的性和格，跟主人是谁没关系。",
        "ex": [
          "Meine Mutter kommt morgen.|我妈妈明天来。",
          "Ich suche meinen Schlüssel.|我在找我的钥匙。",
          "Ich wohne bei meinem Onkel.|我住在我叔叔家。",
          "Er spielt mit seinen Kindern.|他和他的孩子们玩。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "mein",
            "meine",
            "mein",
            "meine"
          ],
          [
            "第四格",
            "meinen",
            "meine",
            "mein",
            "meine"
          ],
          [
            "第三格",
            "meinem",
            "meiner",
            "meinem",
            "meinen"
          ]
        ]
      },
      {
        "head": "sein 还是 ihr：看主人",
        "body": "「他的」用 sein，「她的」和「他们的」用 ihr，跟后面的名词是阴是阳没关系。",
        "ex": [
          "Peter und seine Frau|彼得和他太太",
          "Anna und ihr Mann|安娜和她丈夫",
          "Ist das Ihr Koffer?|这是您的箱子吗？"
        ]
      }
    ]
  },
  "dieser": {
    "intro": "会变 der，就会变 dieser、welcher、jeder。",
    "one": "dieser、welcher、jeder 的尾巴和 der、die、das 的尾巴一样。",
    "why": "把 der 的尾巴拆下来装到 dies- 上：der → dieser，die → diese，den → diesen，dem → diesem。只有 das 对应的是 -es：dieses。它们和 der 一样是「指定的那个」，所以变法也照 der。英语的 this、which、every 不变，德语要跟着名词变。",
    "pic": "dieser 就是给 der 换了个头 dies-，尾巴原样留着；只有 das 的尾巴要写成 -es。",
    "pit": [
      "✗ dieses Mann → ✓ dieser Mann：Mann 是阳性，对应 der，用 -er。",
      "✗ Welche Bus fährt zum Bahnhof? → ✓ Welcher Bus fährt zum Bahnhof?：Bus 是阳性第一格，要 -er。",
      "✗ jeder Tage → ✓ jeden Tag：jeder 只用单数，「每天」用第四格 jeden Tag。"
    ],
    "items": [
      {
        "head": "词尾对照 der",
        "body": "拿 der 那张表，把 d- 后面的尾巴换到 dies- 上。",
        "ex": [
          "Dieser Pullover ist zu teuer.|这件毛衣太贵了。",
          "Ich nehme diese Jacke.|我要这件外套。",
          "In diesem Haus wohnen viele Familien.|这栋楼里住着很多家庭。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "dieser",
            "diese",
            "dieses",
            "diese"
          ],
          [
            "第四格",
            "diesen",
            "diese",
            "dieses",
            "diese"
          ],
          [
            "第三格",
            "diesem",
            "dieser",
            "diesem",
            "diesen"
          ],
          [
            "第二格",
            "dieses",
            "dieser",
            "dieses",
            "dieser"
          ]
        ]
      },
      {
        "head": "welcher：问「哪一个」",
        "body": "词尾和 dieser 完全一样。",
        "ex": [
          "Welcher Bus fährt zum Bahnhof?|哪路车去火车站？",
          "Welche Größe haben Sie?|您穿多大号？",
          "Welches Kleid gefällt dir?|你喜欢哪条裙子？",
          "In welchem Stock wohnst du?|你住几楼？"
        ]
      },
      {
        "head": "jeder：每一个，只用单数",
        "body": "词尾也和 dieser 一样。想说「所有的」用复数 alle。",
        "ex": [
          "Ich gehe jeden Tag spazieren.|我每天去散步。",
          "Jedes Kind bekommt ein Geschenk.|每个孩子都有一份礼物。",
          "Alle Kinder bekommen ein Geschenk.|所有孩子都有礼物。"
        ],
        "exc": "jeder 没有复数。"
      },
      {
        "head": "后面的形容词",
        "body": "dieser、welcher、jeder 已经把尾巴露出来了，后面的形容词就只加 -e 或 -en，和 der 后面一样。",
        "ex": [
          "Dieser neue Laptop ist super.|这台新笔记本电脑很棒。",
          "Ich mag diesen kleinen Laden.|我喜欢这家小店。",
          "Welche roten Schuhe meinst du?|你说的是哪双红鞋？"
        ]
      }
    ]
  },
  "ordinal": {
    "intro": "几号、几楼、第几个，都要用序数词。",
    "one": "1 到 19 加 -te，20 以上加 -ste；日期、楼层用序数词。",
    "why": "序数词就是数词后面加个尾巴：小数字加 -t，大数字加 -st，和英语 fourth、twentieth 加 -th 一个思路。它们其实是形容词，所以前面有 der、am 时尾巴还要变：der dritte、am dritten。年龄不用序数词，和英语一样说「多少岁」。",
    "pic": "日期和楼层都是在排队：今天排在这个月第几位，你家排在第几层，排队的就用序数词。",
    "pit": [
      "✗ am drei Mai → ✓ am dritten Mai：日期用序数词，am 后面还要加 -en。",
      "✗ der dreite → ✓ der dritte：erste、dritte、siebte、achte 不规则。",
      "✗ in 2020 → ✓ 2020 / im Jahr 2020：年份前面不能只加 in。"
    ],
    "items": [
      {
        "head": "怎么变出序数词",
        "body": "1 到 19：数词加 -te；20 以上：数词加 -ste。写的时候数字后面加个点：3. 就是 dritte。",
        "ex": [
          "Das ist mein erstes Auto.|这是我的第一辆车。",
          "Nehmen Sie die zweite Straße links.|您走左边第二条街。",
          "Ich wohne im dritten Stock.|我住四楼。"
        ],
        "exc": "erste、dritte、siebte 要单独记，achte 只加一个 t。德国的 Erdgeschoss 是中国说的一楼，所以 im dritten Stock 是中国的四楼。",
        "table": [
          [
            "数字",
            "序数词"
          ],
          [
            "1.",
            "erste"
          ],
          [
            "2.",
            "zweite"
          ],
          [
            "3.",
            "dritte"
          ],
          [
            "4.",
            "vierte"
          ],
          [
            "7.",
            "siebte"
          ],
          [
            "8.",
            "achte"
          ],
          [
            "19.",
            "neunzehnte"
          ],
          [
            "20.",
            "zwanzigste"
          ],
          [
            "21.",
            "einundzwanzigste"
          ]
        ]
      },
      {
        "head": "日期",
        "body": "「今天是几号」用 der，「在几号」用 am，尾巴变成 -en。月份可以说名字，也可以说序数词。",
        "ex": [
          "Heute ist der dritte Oktober.|今天是十月三号。",
          "Ich habe am zwölften Mai Geburtstag.|我五月十二号过生日。",
          "Der Termin ist am ersten Juni.|预约在六月一号。"
        ],
        "table": [
          [
            "写法",
            "读法"
          ],
          [
            "der 3. Oktober",
            "der dritte Oktober"
          ],
          [
            "am 12.5.",
            "am zwölften Fünften"
          ],
          [
            "vom 1. bis 5. Juni",
            "vom ersten bis fünften Juni"
          ]
        ]
      },
      {
        "head": "年份",
        "body": "1100 到 1999 年按「几百」读：1990 读 neunzehnhundertneunzig。2000 年以后按普通数字读：2024 读 zweitausendvierundzwanzig。年份前面要么什么都不加，要么说 im Jahr。",
        "ex": [
          "Ich bin 1995 geboren.|我1995年出生。",
          "Ich bin 2015 nach Deutschland gekommen.|我2015年来的德国。",
          "Im Jahr 2020 war alles anders.|2020年什么都不一样。"
        ]
      },
      {
        "head": "年龄用普通数字",
        "body": "说岁数用普通数字，不用序数词。只有说「第几个生日」时才用序数词。",
        "ex": [
          "Ich bin 32 Jahre alt.|我三十二岁。",
          "Wie alt ist dein Sohn?|你儿子几岁？",
          "Er wird morgen fünf.|他明天满五岁。",
          "Zu meinem dreißigsten Geburtstag mache ich eine Party.|我三十岁生日要开个派对。"
        ]
      }
    ]
  },
  "adj": {
    "intro": "判断形容词词尾，先问一句：冠词有没有把性别露出来。",
    "one": "冠词露了性别，形容词加 -e/-en；没露，形容词替它露。",
    "why": "德语要在名词前面把性、数、格露出来一次。冠词已经露了（der、dem、einen），形容词就只用简单的 -e 或 -en；冠词没露（ein 在阳性第一格、中性第一四格没词尾，或者根本没冠词），形容词就要把 der、das 的尾巴补上：ein guter Wein，ein gutes Bier。汉语和英语的形容词都不变，所以这对我们是新东西。",
    "pic": "冠词和形容词两个人值班：冠词在岗（der、dem），形容词就歇着，只写 -e、-en；冠词缺岗（ein、没冠词），形容词就得顶上去，亮出 -er、-es。",
    "pit": [
      "✗ ein gut Wein → ✓ ein guter Wein：ein 没露出阳性，形容词要补 -er。",
      "✗ der guter Wein → ✓ der gute Wein：der 已经露了，形容词只加 -e。",
      "✗ Der Kaffee ist heißer. → ✓ Der Kaffee ist heiß.：sein 后面的形容词不加词尾，加 -er 就成了「更热」。"
    ],
    "items": [
      {
        "head": "sein 后面不加词尾",
        "body": "形容词放在 sein、werden、finden 这类动词后面，原样不动。只有放在名词前面才加词尾。",
        "ex": [
          "Die Wohnung ist groß.|这套房子很大。",
          "Ich finde den Film langweilig.|我觉得这部电影很无聊。",
          "Das ist eine große Wohnung.|这是一套大房子。"
        ]
      },
      {
        "head": "der、dieser 后面：-e 或 -en",
        "body": "第一格单数全是 -e，阴性和中性第四格也是 -e，其余都是 -en。",
        "ex": [
          "Der neue Kollege ist nett.|新同事人很好。",
          "Ich nehme die rote Jacke.|我要那件红外套。",
          "Mit dem neuen Handy bin ich zufrieden.|我对新手机很满意。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "der alte Mann",
            "die alte Frau",
            "das alte Haus",
            "die alten Leute"
          ],
          [
            "第四格",
            "den alten Mann",
            "die alte Frau",
            "das alte Haus",
            "die alten Leute"
          ],
          [
            "第三格",
            "dem alten Mann",
            "der alten Frau",
            "dem alten Haus",
            "den alten Leuten"
          ],
          [
            "第二格",
            "des alten Mannes",
            "der alten Frau",
            "des alten Hauses",
            "der alten Leute"
          ]
        ]
      },
      {
        "head": "ein、mein、kein 后面：没露的地方补上",
        "body": "阳性第一格 ein、中性第一四格 ein 没有词尾，形容词就补上 der、das 的尾巴：-er、-es。其余格子和 der 后面一样。",
        "ex": [
          "Das ist ein guter Tipp.|这是个好建议。",
          "Ich suche eine kleine Wohnung.|我在找一套小房子。",
          "Er hat ein neues Auto.|他有一辆新车。",
          "Ich habe keinen großen Hunger.|我不太饿。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "ein guter Wein",
            "eine gute Idee",
            "ein gutes Bier",
            "meine guten Freunde"
          ],
          [
            "第四格",
            "einen guten Wein",
            "eine gute Idee",
            "ein gutes Bier",
            "meine guten Freunde"
          ],
          [
            "第三格",
            "einem guten Wein",
            "einer guten Idee",
            "einem guten Bier",
            "meinen guten Freunden"
          ],
          [
            "第二格",
            "eines guten Weins",
            "einer guten Idee",
            "eines guten Biers",
            "meiner guten Freunde"
          ]
        ]
      },
      {
        "head": "没有冠词：形容词带 der 的尾巴",
        "body": "前面什么冠词都没有，形容词自己扛：阳性 -er，阴性 -e，中性 -es，复数 -e；第三格是 -em、-er、-em、-en。",
        "ex": [
          "Ich trinke gern heißen Tee.|我喜欢喝热茶。",
          "Frisches Brot schmeckt am besten.|新鲜面包最好吃。",
          "Mit freundlichen Grüßen|此致敬礼（信尾）"
        ],
        "exc": "第二格阳性和中性是 -en，不是 -es：trotz schlechten Wetters。",
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "heißer Tee",
            "kalte Milch",
            "frisches Brot",
            "alte Freunde"
          ],
          [
            "第四格",
            "heißen Tee",
            "kalte Milch",
            "frisches Brot",
            "alte Freunde"
          ],
          [
            "第三格",
            "heißem Tee",
            "kalter Milch",
            "frischem Brot",
            "alten Freunden"
          ],
          [
            "第二格",
            "heißen Tees",
            "kalter Milch",
            "frischen Brotes",
            "alter Freunde"
          ]
        ]
      }
    ]
  },
  "compare": {
    "intro": "比较级和英语很像，但德语长词也直接加 -er。",
    "one": "比较级加 -er，后面用 als；一样用 so … wie。",
    "why": "思路和英语一样：small – smaller – smallest，德语 klein – kleiner – am kleinsten。不同的是德语长形容词也直接加 -er（interessanter），不像英语说 more interesting。单音节词常常变音：alt – älter，groß – größer。",
    "pic": "als 是天平往一边倒，so … wie 是天平两边一样平。",
    "pit": [
      "✗ Er ist größer wie ich. → ✓ Er ist größer als ich.：比较级后面用 als，so … wie 才用 wie。",
      "✗ mehr interessant → ✓ interessanter：德语长形容词也直接加 -er。",
      "✗ am gutesten → ✓ am besten：gut 的变化不规则：gut – besser – am besten。"
    ],
    "items": [
      {
        "head": "比较级：-er + als",
        "body": "形容词后面加 -er，比的对象放在 als 后面。",
        "ex": [
          "Berlin ist größer als München.|柏林比慕尼黑大。",
          "Mein Bruder ist älter als ich.|我哥哥比我大。",
          "Der Zug ist schneller als der Bus.|火车比大巴快。",
          "Das Buch ist interessanter als der Film.|书比电影有意思。"
        ],
        "exc": "很多单音节词要变音：alt – älter，jung – jünger，groß – größer，warm – wärmer，kurz – kürzer。但也有不变的：klein – kleiner，schnell – schneller。"
      },
      {
        "head": "最高级：am …-sten",
        "body": "放在 sein 后面或者说动作时，用 am …-sten。单音节词以 -d、-t、-s、-ß、-z 结尾的，多加 -esten：am ältesten，am kürzesten。",
        "ex": [
          "Im Januar ist es am kältesten.|一月最冷。",
          "Wer läuft am schnellsten?|谁跑得最快？",
          "Mit dem Fahrrad bin ich am schnellsten.|骑自行车我最快。"
        ],
        "exc": "groß 只加 -ten：am größten。"
      },
      {
        "head": "不规则的几个",
        "body": "这几个最常用，要整组背。",
        "ex": [
          "Ich trinke lieber Tee als Kaffee.|比起咖啡，我更爱喝茶。",
          "Am liebsten esse ich Nudeln.|我最爱吃面条。",
          "Heute geht es mir besser.|我今天好多了。"
        ],
        "table": [
          [
            "原级",
            "比较级",
            "最高级"
          ],
          [
            "gut",
            "besser",
            "am besten"
          ],
          [
            "viel",
            "mehr",
            "am meisten"
          ],
          [
            "gern",
            "lieber",
            "am liebsten"
          ],
          [
            "groß",
            "größer",
            "am größten"
          ],
          [
            "hoch",
            "höher",
            "am höchsten"
          ],
          [
            "nah",
            "näher",
            "am nächsten"
          ]
        ]
      },
      {
        "head": "一样：so … wie",
        "body": "两边一样就用 so … wie，前面加 nicht 就是「没有那么……」。",
        "ex": [
          "Er ist so groß wie sein Vater.|他和他爸爸一样高。",
          "Es ist nicht so teuer, wie ich dachte.|没我想的那么贵。",
          "Komm so schnell wie möglich.|尽快来。"
        ]
      },
      {
        "head": "放在名词前：还要加形容词词尾",
        "body": "比较级、最高级放在名词前面，照样加形容词词尾，这时最高级不用 am。",
        "ex": [
          "Ich suche eine größere Wohnung.|我在找一套大一点的房子。",
          "Das ist das beste Restaurant hier.|这是这里最好的餐馆。",
          "Wir nehmen den nächsten Zug.|我们坐下一班火车。"
        ],
        "exc": "名词前不用 am：der schnellste Zug，不说 der am schnellsten Zug。"
      }
    ]
  },
  "g7": {
    "intro": "这几对要一起记，单独背其中一个容易混。先记 See、Leiter、Steuer、Teil、das Gehalt、das Schild、die Band，其余了解即可。",
    "one": "有些词换个冠词就换了意思，要成对记。",
    "why": "有的本来是两个不同的词，碰巧写成一样；有的是一个词分出两个意思，各自定了冠词。汉语靠上下文分「行（háng）」和「行（xíng）」，德语靠冠词来分。这里没有规律可讲，只能成对记，最好每一对配一幅画。",
    "pic": "把每一对编进一幅画：领导（der Leiter）爬梯子（die Leiter）；握着方向盘（das Steuer）开车去交税（die Steuer）。",
    "pit": [
      "✗ Wir fahren an den See.（想说去海边）→ ✓ Wir fahren ans Meer.：der See 是湖，海是 die See，日常多说 das Meer。",
      "✗ die Leiter der Abteilung（指部门领导）→ ✓ der Leiter der Abteilung：指人是 der，die Leiter 是梯子。",
      "✗ der Gehalt（指工资）→ ✓ das Gehalt：工资是 das，平时记这一个就够。"
    ]
  },
  "partAdj": {
    "intro": "动词也能当形容词用：正在做的，和已经做完的。",
    "one": "正在做用 -end 分词，已经做完用过去分词，放名词前加词尾。",
    "why": "分词本来是动词的形式，放到名词前面就当形容词用，所以要像形容词一样加词尾。第一分词是原形加 -d（schlafend），意思是「正在……的」，像英语 sleeping；第二分词就是完成时那个形式（gekocht），多表示「已经被……的」，像英语 cooked。汉语都只说「的」，德语要分正在进行还是已经完成。",
    "pic": "第一分词是视频，还在播放（das weinende Kind，孩子正在哭）；第二分词是照片，事情已经定格（das gekochte Ei，蛋已经煮好）。",
    "pit": [
      "✗ das kochende Ei（想说煮好的蛋）→ ✓ das gekochte Ei：已经煮好是完成，用第二分词。",
      "✗ die schlafen Stadt → ✓ die schlafende Stadt：第一分词是原形加 -d，再加词尾。",
      "✗ ein gebrauchte Auto → ✓ ein gebrauchtes Auto：分词当形容词，也按 ein 后面的规则加词尾。"
    ],
    "items": [
      {
        "head": "第一分词：原形 + d，正在进行",
        "body": "原形后面加 -d：schlafen → schlafend，steigen → steigend。表示名词自己正在做这件事。",
        "ex": [
          "Vorsicht, kochendes Wasser!|小心，开水！",
          "Das weinende Kind sucht seine Mutter.|那个在哭的孩子在找妈妈。",
          "Die steigenden Preise machen mir Sorgen.|物价一直涨，我很担心。"
        ]
      },
      {
        "head": "第二分词：已经做完或被做了",
        "body": "就是完成时用的过去分词。及物动词的第二分词多是被动的意思：das gekochte Ei 是「被煮好的蛋」。",
        "ex": [
          "Ich esse gern gekochte Eier.|我爱吃煮鸡蛋。",
          "Die reservierten Plätze sind dort.|订好的座位在那边。",
          "Ich kaufe ein gebrauchtes Fahrrad.|我买一辆二手自行车。"
        ]
      },
      {
        "head": "词尾和普通形容词一样",
        "body": "分词放在名词前，就按形容词词尾的规则走：看冠词露没露。",
        "ex": [
          "Wir suchen eine möblierte Wohnung.|我们在找一套带家具的房子。",
          "Er hat einen gut bezahlten Job.|他有一份收入不错的工作。",
          "Das ist ein spannender Film.|这是一部很紧张刺激的电影。"
        ],
        "table": [
          [
            "",
            "第一分词",
            "第二分词"
          ],
          [
            "der / die / das",
            "der lachende Mann",
            "das gekochte Ei"
          ],
          [
            "ein / eine",
            "ein lachender Mann",
            "ein gekochtes Ei"
          ],
          [
            "没有冠词",
            "lachende Kinder",
            "gekochte Eier"
          ]
        ]
      },
      {
        "head": "不在名词前时",
        "body": "放在 sein 后面不加词尾。第一分词还能直接放在动词旁边，说「……着做某事」。分词前面再带一长串的，见「长分词定语」那一页。",
        "ex": [
          "Die Wohnung ist möbliert.|这套房子带家具。",
          "Ich bin verheiratet.|我结婚了。",
          "Er kam lachend ins Zimmer.|他笑着走进房间。"
        ]
      }
    ]
  },
  "nomAdj": {
    "intro": "形容词后面的名词省掉了，形容词就自己当名词用。",
    "one": "形容词当名词要大写，词尾照形容词变：der Deutsche、ein Deutscher。",
    "why": "名词省掉了，形容词站到名词的位置上，但它还是按形容词的规则加词尾。所以 der Deutsche、ein Deutscher、die Deutschen 是同一个词的几种样子。英语也有 the rich（富人）这种说法，但英语不变词尾。",
    "pic": "形容词后面站着一个隐身的名词：der Deutsche (Mann)、die Kranke (Frau)、etwas Gutes (Ding)。名词隐身了，形容词照样按它加词尾。",
    "pit": [
      "✗ Er ist ein Deutsche. → ✓ Er ist ein Deutscher.：ein 没露出阳性，要补 -er，和 ein guter Mann 一样。",
      "✗ etwas gutes → ✓ etwas Gutes：当名词用要大写，还要加 -es。",
      "✗ die Deutsche（指很多德国人）→ ✓ die Deutschen：复数在 die 后面加 -en。"
    ],
    "items": [
      {
        "head": "指人：der Deutsche、ein Deutscher",
        "body": "常见的有：der Deutsche、der Bekannte（熟人）、der Verwandte（亲戚）、der Erwachsene（成年人）、der Angestellte（职员）、der Beamte（公务员，女的是 die Beamtin）、der Kranke（病人）、der Jugendliche（青少年）。",
        "ex": [
          "Mein Nachbar ist Deutscher.|我邻居是德国人。",
          "Viele Deutsche fahren im Sommer nach Italien.|很多德国人夏天去意大利。",
          "Ich habe einen Bekannten in Hamburg.|我在汉堡有个熟人。"
        ],
        "exc": "der Chinese 不属于这一类，它是 n 变化名词：ein Chinese，不说 ein Chineser。",
        "table": [
          [
            "",
            "男",
            "女",
            "复数"
          ],
          [
            "der / die",
            "der Deutsche",
            "die Deutsche",
            "die Deutschen"
          ],
          [
            "ein / eine",
            "ein Deutscher",
            "eine Deutsche",
            "Deutsche"
          ]
        ]
      },
      {
        "head": "第三格、第四格也照变",
        "body": "跟形容词放在名词前一模一样，只是名词不出现。",
        "ex": [
          "Ich wohne bei Verwandten.|我住在亲戚家。",
          "Das Ticket ist für Erwachsene.|这是成人票。",
          "Ich habe mit einem Angestellten gesprochen.|我跟一个工作人员谈过了。"
        ]
      },
      {
        "head": "etwas、nichts、viel + 形容词 + -es",
        "body": "说「有点……的东西」「没什么……的」，形容词大写，加 -es。",
        "ex": [
          "Gibt es etwas Neues?|有什么新鲜事吗？",
          "Heute gibt es nichts Interessantes im Fernsehen.|今天电视上没什么好看的。",
          "Ich möchte etwas Warmes trinken.|我想喝点热的。"
        ],
        "exc": "alles 后面是 -e：Alles Gute zum Geburtstag!"
      },
      {
        "head": "das Gute：「……的事」",
        "body": "das 加大写的形容词，说的是一件抽象的事。最高级也常这样用。",
        "ex": [
          "Das Gute ist, dass wir Zeit haben.|好在我们有时间。",
          "Das Wichtigste ist die Gesundheit.|最重要的是健康。",
          "Das Beste kommt noch.|最好的还在后头。"
        ]
      }
    ]
  },
  "nDecl": {
    "intro": "一小批阳性名词自己也要变，变法只有一个：加 -(e)n。",
    "one": "这批阳性名词除了第一格单数，全部加 -(e)n。",
    "why": "这是一批老阳性名词留下的变法，多半指人或动物：很多以 -e 结尾（der Kunde、der Junge、der Löwe），还有外来的 -ent、-ant、-ist（der Student、der Polizist）。说 den Kunde 别人也听得懂，但德国人听着就是错的，写信、考试都会扣分。好在规则很简单：只有第一格是原形，其余全带 -(e)n。",
    "pic": "第一格时 -n 尾巴藏起来，只要一离开主语的位置，尾巴就露出来：der Kunde，den Kunden，dem Kunden，des Kunden。",
    "pit": [
      "✗ Ich frage den Kunde. → ✓ Ich frage den Kunden.：Kunde 是 n 变化名词，第四格要加 -n。",
      "✗ mit dem Student → ✓ mit dem Studenten：-ent 结尾指人的阳性词也是这一类。",
      "✗ Ich spreche mit Herr Müller. → ✓ Ich spreche mit Herrn Müller.：Herr 除了第一格都要加 -n。"
    ],
    "items": [
      {
        "head": "怎么变",
        "body": "只有第一格单数是原形，其余格子全是 -(e)n，复数也是。",
        "ex": [
          "Der Kunde wartet schon.|顾客已经在等了。",
          "Kennst du den neuen Kollegen?|你认识那个新同事吗？",
          "Ich gebe dem Jungen ein Eis.|我给那个男孩一个冰淇淋。"
        ],
        "table": [
          [
            "",
            "单数",
            "复数"
          ],
          [
            "第一格",
            "der Kunde",
            "die Kunden"
          ],
          [
            "第四格",
            "den Kunden",
            "die Kunden"
          ],
          [
            "第三格",
            "dem Kunden",
            "den Kunden"
          ],
          [
            "第二格",
            "des Kunden",
            "der Kunden"
          ]
        ]
      },
      {
        "head": "哪些词属于这一类",
        "body": "① 指男人或雄性动物的 -e 词：der Junge、der Kunde、der Kollege、der Neffe、der Löwe、der Affe，还有国籍 der Chinese、der Franzose、der Türke。② 外来的 -ent、-ant、-ist 指人：der Student、der Patient、der Praktikant、der Polizist、der Tourist。③ 要单独记的几个：der Mensch、der Herr、der Nachbar。",
        "ex": [
          "Der Arzt untersucht den Patienten.|医生在给病人做检查。",
          "Wir haben einen netten Nachbarn.|我们有个很好的邻居。",
          "Frag doch mal einen Polizisten.|你去问问警察吧。"
        ],
        "exc": "不是所有 -e 结尾的阳性词都这样变：der Käse 就不变，是 den Käse。"
      },
      {
        "head": "Herr 和 Name 要特别记",
        "body": "Herr 单数加 -n（Herrn），复数加 -en（Herren）。der Name、der Gedanke、der Glaube 第二格还要再加 -s：des Namens。",
        "ex": [
          "Ich habe einen Termin bei Herrn Müller.|我约了米勒先生。",
          "Meine Damen und Herren|女士们，先生们",
          "Wie schreibt man den Namen?|这个名字怎么写？"
        ],
        "table": [
          [
            "",
            "Herr",
            "Name"
          ],
          [
            "第一格",
            "der Herr",
            "der Name"
          ],
          [
            "第四格",
            "den Herrn",
            "den Namen"
          ],
          [
            "第三格",
            "dem Herrn",
            "dem Namen"
          ],
          [
            "第二格",
            "des Herrn",
            "des Namens"
          ],
          [
            "复数",
            "die Herren",
            "die Namen"
          ]
        ]
      }
    ]
  },
  "c2": {
    "intro": "最常用的第三格就是代词。mir / dir 比 dem / der 出现得还多，整行记住。",
    "one": "动词或介词要第四格就用 mich / dich，要第三格就用 mir / dir。",
    "why": "德语名词的格主要靠冠词显示，代词没有冠词，只能自己变形。英语也有 I – me，但只有一个宾格。德语分成两个：第四格是动作直接碰到的人，第三格是接东西、得好处的人。汉语没有这种变化，所以要跟着动词和介词一起记。",
    "pic": "东西递过来，伸手接的那个人是 mir；被人直接看、直接叫的那个人是 mich。",
    "pit": [
      "✗ Kannst du mich helfen? → ✓ Kannst du mir helfen?：helfen 永远接第三格。",
      "✗ Ich rufe dir an. → ✓ Ich rufe dich an.：anrufen 接第四格，别被汉语「给你打电话」的「给」带跑。",
      "✗ Das gefällt mich. → ✓ Das gefällt mir.：gefallen 接第三格，觉得喜欢的那个人用 mir。"
    ]
  },
  "man": {
    "intro": "德国人很爱用 man：说规定、说习惯，都用它。",
    "one": "man 是「人们」，动词按 er 变；说「有」用 es gibt + 第四格。",
    "why": "man 不指具体哪个人，像汉语「这儿不让抽烟」里那个没说出来的人，也像英语泛指的 you。语法上它算一个人，动词用第三人称单数。es gibt 字面是「它给出」，被给出的东西是 geben 的宾语，所以用第四格。jemand 是「某人」，niemand 是「没人」，niemand 自己就带着否定。",
    "pic": "man 像一个没有脸的小人，代表所有人，又不是哪一个人。es gibt：世界递出一样东西，被递出来的那个是第四格。",
    "pit": [
      "✗ Man müssen hier warten. → ✓ Man muss hier warten.：man 是单数，动词跟 er 一样变。",
      "✗ Hier gibt es ein Supermarkt. → ✓ Hier gibt es einen Supermarkt.：es gibt 后面的东西用第四格。",
      "✗ Ich habe niemand nicht gesehen. → ✓ Ich habe niemanden gesehen.：niemand 已经是否定，不能再加 nicht。"
    ],
    "items": [
      {
        "head": "man：泛指的人",
        "body": "man 只能当主语，动词用第三人称单数。说规定、习惯、做法时最常用。一句话里用了 man，后面也要一直用 man，不能换成 er。",
        "ex": [
          "Hier darf man nicht rauchen.|这里不能抽烟。",
          "Wie sagt man das auf Deutsch?|这个用德语怎么说？",
          "Man muss den Müll trennen.|垃圾要分类。"
        ],
        "exc": "man 当宾语时要换成 einen（第四格）或 einem（第三格）：Das macht einen müde."
      },
      {
        "head": "jemand 和 niemand",
        "body": "jemand = 有人、某人；niemand = 没人。动词也按 er 变。niemand 自己就是否定，句子里不再加 nicht 或 kein。当宾语时可以说 jemanden / niemanden，口语里也常直接说 jemand / niemand。",
        "ex": [
          "Ist jemand da?|有人在吗？",
          "Niemand ist zu Hause.|家里没人。",
          "Hat jemand mein Handy gesehen?|有人看见我手机了吗？",
          "Ich kenne hier niemanden.|我在这儿谁都不认识。"
        ]
      },
      {
        "head": "es gibt + 第四格",
        "body": "表示「有、存在」。es 和 gibt 都不变，后面是一个还是很多，都说 es gibt。后面的东西用第四格，阳性要变成 einen / keinen。",
        "ex": [
          "Hier gibt es einen Supermarkt.|这儿有家超市。",
          "Gibt es noch Brötchen?|还有小面包吗？",
          "Hier gibt es keinen Parkplatz.|这儿没有停车位。",
          "Was gibt es heute zum Mittagessen?|今天午饭吃什么？"
        ],
        "exc": "说一个具体、已知的东西在哪儿，不用 es gibt，用 sein：Die Toilette ist dort hinten.",
        "table": [
          [
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "es gibt einen Park",
            "es gibt eine Bank",
            "es gibt ein Café",
            "es gibt viele Cafés"
          ]
        ]
      }
    ]
  },
  "mirror": {
    "intro": "中文说「我高兴」「请坐」，德语要说「我使自己高兴」「请您让自己坐下」。",
    "one": "动作回到主语自己身上，用反身代词；er、sie、es、Sie 一律用 sich。",
    "why": "很多德语动词后面必须有宾语。动作落回自己身上时，这个宾语位置就用反身代词填上。英语有 myself，但用得少；德语很多动词固定带 sich，比如 sich freuen、sich beeilen，中文翻译里看不出来，只能连 sich 一起背。ich、du、wir、ihr 的反身代词和普通宾语一样，只有第三人称和 Sie 有专门的 sich。",
    "pic": "动作像回旋镖，扔出去又飞回自己手里，接住它的就是 mich / dich / sich。",
    "pit": [
      "✗ Ich freue. → ✓ Ich freue mich.：freuen 要带反身代词，少了句子就不完整。",
      "✗ Er wäscht ihn.（想说他洗洗自己） → ✓ Er wäscht sich.：用 ihn 就成了他在给另一个男人洗。",
      "✗ Wir treffen sich morgen. → ✓ Wir treffen uns morgen.：sich 只给第三人称和 Sie，wir 用 uns。"
    ],
    "items": [
      {
        "head": "反身代词一览",
        "body": "只有第三人称和 Sie 用 sich，其他人称和普通代词的第四格一样。尊称 Sie 的 sich 小写。",
        "ex": [
          "Ich freue mich.|我很高兴。",
          "Setzen Sie sich bitte.|请坐。",
          "Wir treffen uns um acht.|我们八点见。"
        ],
        "table": [
          [
            "ich",
            "du",
            "er / sie / es",
            "wir",
            "ihr",
            "sie / Sie"
          ],
          [
            "mich",
            "dich",
            "sich",
            "uns",
            "euch",
            "sich"
          ]
        ]
      },
      {
        "head": "常用的反身动词",
        "body": "这些动词中文里没有「自己」，德语却一定要 sich。背的时候连 sich 一起背。",
        "ex": [
          "Beeil dich, der Bus kommt!|快点，公交来了！",
          "Ich fühle mich nicht gut.|我感觉不舒服。",
          "Er zieht sich schnell an.|他很快穿好衣服。",
          "Erinnerst du dich an ihn?|你还记得他吗？"
        ],
        "table": [
          [
            "动词",
            "意思"
          ],
          [
            "sich freuen",
            "高兴"
          ],
          [
            "sich beeilen",
            "赶紧"
          ],
          [
            "sich setzen",
            "坐下"
          ],
          [
            "sich waschen",
            "洗漱"
          ],
          [
            "sich anziehen",
            "穿衣服"
          ],
          [
            "sich fühlen",
            "感觉"
          ],
          [
            "sich erinnern an",
            "记得"
          ]
        ]
      },
      {
        "head": "还有别的宾语：mir / dir",
        "body": "句子里另外还有一个第四格的东西时，自己就退到第三格：mich 变 mir，dich 变 dir。其他人称不变，还是 sich、uns、euch。",
        "ex": [
          "Ich wasche mir die Hände.|我洗手。",
          "Putz dir die Zähne!|去刷牙！",
          "Ich kaufe mir neue Schuhe.|我给自己买双新鞋。",
          "Kannst du dir das vorstellen?|你能想象吗？"
        ],
        "table": [
          [
            "",
            "ich",
            "du",
            "er / sie / es"
          ],
          [
            "只有自己",
            "mich",
            "dich",
            "sich"
          ],
          [
            "还有别的宾语",
            "mir",
            "dir",
            "sich"
          ]
        ]
      },
      {
        "head": "复数：互相",
        "body": "主语是复数时，uns、euch、sich 也可以表示「互相」。",
        "ex": [
          "Wir kennen uns schon lange.|我们认识很久了。",
          "Wo trefft ihr euch?|你们在哪儿见面？",
          "Die beiden verstehen sich gut.|他们俩很合得来。"
        ]
      }
    ]
  },
  "daWo": {
    "intro": "动词带介词时，指东西不说 auf es，而是合成一个词：darauf。",
    "one": "介词后面是东西或事情，就合成 da- + 介词；问的时候用 wo- + 介词。",
    "why": "德语一般不说 auf es、mit es 这种组合。指刚才说过的东西或事情时，用 da 代替，和介词连成一个词：damit = 用它，darauf = 对那件事。问的时候同样把 was 换成 wo：womit = 用什么，worauf = 对什么。介词以元音开头时中间加 r，是为了好念。人不能这样合，人还是用介词加代词：auf ihn、auf wen。",
    "pic": "da- 像一根手指，指向刚才说过的那件东西；wo- 是贴在介词前面的一个问号。",
    "pit": [
      "✗ Ich freue mich auf es. → ✓ Ich freue mich darauf.：介词后面指东西或事情，要合成 da- 词。",
      "✗ Wartest du auf Anna? – Ja, ich warte darauf. → ✓ Ja, ich warte auf sie.：指人不能用 da- 词，要用介词加代词。",
      "✗ Woan denkst du? → ✓ Woran denkst du?：介词以元音开头，中间要加 r。"
    ],
    "items": [
      {
        "head": "指东西：da(r) + 介词",
        "body": "一件东西或一件事已经说过了，第二次提到时，不说介词加 es，合成一个 da- 词。",
        "ex": [
          "Ist das dein Fahrrad? – Ja, ich fahre jeden Tag damit.|这是你的自行车吗？——对，我每天骑它。",
          "Freust du dich auf den Urlaub? – Ja, ich freue mich sehr darauf.|你盼着假期吗？——对，特别盼着。",
          "Ich habe keine Zeit dafür.|我没时间干这个。"
        ]
      },
      {
        "head": "什么时候加 r",
        "body": "介词以元音开头（auf、an、über、um、in …），中间加 r：darauf、woran。辅音开头就直接连：damit、wofür。",
        "ex": [
          "Woran denkst du?|你在想什么？",
          "Worüber sprecht ihr?|你们在聊什么？",
          "Wofür brauchst du das?|你要这个干什么用？"
        ],
        "exc": "不是每个介词都能这样合，比如 ohne 和 seit 就不行。",
        "table": [
          [
            "介词",
            "da-",
            "wo-"
          ],
          [
            "mit",
            "damit",
            "womit"
          ],
          [
            "für",
            "dafür",
            "wofür"
          ],
          [
            "von",
            "davon",
            "wovon"
          ],
          [
            "zu",
            "dazu",
            "wozu"
          ],
          [
            "durch",
            "dadurch",
            "wodurch"
          ],
          [
            "auf",
            "darauf",
            "worauf"
          ],
          [
            "an",
            "daran",
            "woran"
          ],
          [
            "über",
            "darüber",
            "worüber"
          ],
          [
            "um",
            "darum",
            "worum"
          ]
        ]
      },
      {
        "head": "指人：介词 + 代词",
        "body": "人不能用 da- / wo-。陈述时用介词加人称代词，提问时用介词加 wen（第四格）或 wem（第三格）。",
        "ex": [
          "Ich warte auf meinen Bruder.|我在等我哥。",
          "Auf wen wartest du?|你在等谁？",
          "Mit wem gehst du ins Kino?|你跟谁去看电影？"
        ],
        "table": [
          [
            "",
            "东西",
            "人"
          ],
          [
            "陈述",
            "darauf",
            "auf ihn / auf sie"
          ],
          [
            "提问",
            "worauf",
            "auf wen"
          ]
        ]
      },
      {
        "head": "da- 词先占位，后面说内容",
        "body": "da- 词还可以先放在前面，具体内容放到后面的 dass 句、zu 句或问句里。",
        "ex": [
          "Denk daran, die Tür abzuschließen!|记得锁门！",
          "Ich freue mich darauf, dich zu sehen.|我盼着见到你。",
          "Es kommt darauf an, wie viel Zeit wir haben.|这要看我们有多少时间。"
        ]
      }
    ]
  },
  "relative": {
    "intro": "中文把「我认识的」放在「人」前面，德语放后面，用 der / die / das 接上。",
    "one": "关系代词的性和数看前面的名词，格看它在从句里做什么。",
    "why": "汉语把修饰语放在名词前面：「我认识的那个人」。德语和英语一样放在后面：der Mann, den ich kenne，像 the man whom I know。英语的 who / whom 已经很少区分，德语的关系代词还要按格变，因为它在从句里也是一个成分：可以是主语、宾语，也可以是第三格。它的形式几乎就是定冠词，只有第二格和复数第三格不一样。",
    "pic": "关系代词像一个两头看的人：脸朝前看名词，决定性和数；身子在从句里干活，决定格。",
    "pit": [
      "✗ der Mann, der ich kenne → ✓ der Mann, den ich kenne：从句的主语是 ich，男人是被认识的，要用第四格。",
      "✗ die Leute, die ich helfe → ✓ die Leute, denen ich helfe：helfen 接第三格，复数第三格是 denen。",
      "✗ Das ist die Frau, die wohnt hier. → ✓ Das ist die Frau, die hier wohnt.：关系从句是从句，变位动词放末尾。"
    ],
    "items": [
      {
        "head": "三步连起来",
        "body": "第一步，看前面的名词是阳性、阴性、中性还是复数。第二步，看它在从句里是主语（第一格）、宾语（第四格）还是第三格。第三步，用逗号隔开，从句的变位动词放最后。",
        "ex": [
          "Das ist der Kollege, der neben mir sitzt.|这是坐我旁边的同事。",
          "Das ist der Kollege, den ich gestern getroffen habe.|这是我昨天碰到的同事。",
          "Das ist der Kollege, dem ich oft helfe.|这是我常帮的同事。"
        ]
      },
      {
        "head": "变格表",
        "body": "和定冠词几乎一样。不一样的只有复数第三格 denen，还有第二格 dessen / deren。",
        "ex": [
          "Die Wohnung, die ich gefunden habe, ist sehr klein.|我找到的那套房子很小。",
          "Die Kinder, denen ich Deutsch beibringe, sind sehr nett.|我教德语的那些孩子很乖。",
          "Das ist die Nachbarin, deren Hund immer bellt.|这就是那个狗老叫的邻居。"
        ],
        "table": [
          [
            "",
            "阳性",
            "阴性",
            "中性",
            "复数"
          ],
          [
            "第一格",
            "der",
            "die",
            "das",
            "die"
          ],
          [
            "第四格",
            "den",
            "die",
            "das",
            "die"
          ],
          [
            "第三格",
            "dem",
            "der",
            "dem",
            "denen"
          ],
          [
            "第二格",
            "dessen",
            "deren",
            "dessen",
            "deren"
          ]
        ]
      },
      {
        "head": "介词 + 关系代词",
        "body": "从句里的动词要带介词时，介词放在关系代词前面，格由介词决定。",
        "ex": [
          "Das ist die Firma, bei der ich arbeite.|这是我工作的公司。",
          "Der Freund, mit dem ich zusammenwohne, kommt aus Spanien.|跟我合住的朋友是西班牙人。",
          "Das ist das Thema, über das wir gesprochen haben.|这就是我们聊过的话题。"
        ],
        "exc": "介词不能像英语那样放到句尾，不能说 die Firma, der ich bei arbeite。"
      },
      {
        "head": "用 was 和 wo 的时候",
        "body": "前面是 alles、etwas、nichts，或者指前面整句话时，用 was。指地点时可以用 wo。",
        "ex": [
          "Alles, was du sagst, stimmt.|你说的都对。",
          "Er hat die Prüfung bestanden, was mich sehr freut.|他考试过了，这让我很高兴。",
          "Das ist die Stadt, wo ich geboren bin.|这是我出生的城市。"
        ]
      }
    ]
  },
  "esPlace": {
    "intro": "中文说「你来了我很高兴」，德语前面要多一个 es：Es freut mich, dass du da bist。",
    "one": "真正的内容在后面的 dass 句或 zu 句里，前面先放 es 占位。",
    "why": "德语句子一般要有主语，不能像汉语那样空着。如果真正的主语是一整句话，放在前面太长，就先用 es 占住位置，后面再说内容。英语也一样：It is nice that you are here。汉语没有这个「它」，所以中国学生最容易漏掉。",
    "pic": "es 像先放在座位上占座的包：人还没到，座位先占住，真正的人（dass 句）随后就来。人一坐下来（从句放到句首），包就拿走了。",
    "pit": [
      "✗ Ist wichtig, pünktlich zu sein. → ✓ Es ist wichtig, pünktlich zu sein.：德语主语不能空着，要用 es 占位。",
      "✗ Heute es regnet. → ✓ Heute regnet es.：es 也是主语，句首有别的词时它跟在动词后面。",
      "✗ Dass du kommst, freut es mich. → ✓ Dass du kommst, freut mich.：从句已经放到句首了，就不再需要 es 占位。"
    ],
    "items": [
      {
        "head": "es 指后面的从句",
        "body": "最常见的句型：Es ist + 形容词, dass … / zu …；还有 Es freut mich、Es tut mir leid 加 dass 句。",
        "ex": [
          "Es ist wichtig, pünktlich zu sein.|准时很重要。",
          "Es freut mich, dass du gekommen bist.|你来了我很高兴。",
          "Es tut mir leid, dass ich zu spät bin.|对不起，我迟到了。",
          "Es ist schade, dass du nicht mitkommst.|你不一起来，真可惜。"
        ]
      },
      {
        "head": "es 也能占宾语的位置",
        "body": "finden、mögen 这类动词后面，真正的宾语是一整句话时，先放 es，再说内容。",
        "ex": [
          "Ich finde es gut, dass du Deutsch lernst.|你学德语，我觉得很好。",
          "Ich finde es schwer, hier eine Wohnung zu finden.|我觉得在这儿找房子很难。",
          "Ich mag es nicht, wenn man laut telefoniert.|我不喜欢别人大声打电话。"
        ]
      },
      {
        "head": "从句放前面，es 就走",
        "body": "把 dass 句或 zu 句放到句首，位置已经有人了，就不用 es。",
        "ex": [
          "Dass du gekommen bist, freut mich.|你来了，我很高兴。",
          "Pünktlich zu sein ist wichtig.|准时很重要。"
        ]
      },
      {
        "head": "本身没意思的 es",
        "body": "说天气、时间、近况时，es 没有具体指什么，但不能省，句首有别的词时它跟在动词后面。es gibt 也属于这一类。",
        "ex": [
          "Heute regnet es.|今天下雨。",
          "Wie geht es dir?|你好吗？",
          "Es ist schon spät.|已经很晚了。"
        ],
        "exc": "说人的感觉常用 Mir ist kalt、Mir ist schlecht，这里通常不加 es。"
      },
      {
        "head": "句首占位的 es",
        "body": "想把主语放到后面时，句首放一个 es。动词跟真正的主语变，主语是复数，动词就用复数。句首换成别的词，这个 es 就没了。",
        "ex": [
          "Es kommen heute viele Gäste.|今天来很多客人。",
          "Heute kommen viele Gäste.|今天来很多客人。",
          "Es war einmal ein König.|从前有个国王。"
        ]
      }
    ]
  },
  "present": {
    "intro": "德语动词跟着主语换词尾。先记 sein 和 haben，再记普通动词那一套词尾。",
    "one": "原形去掉 -en 是词干，按人称加 -e、-st、-t、-en、-t、-en。",
    "why": "汉语说「我去、你去、他去」，动词不变。德语靠词尾标出是谁在做。英语只剩第三人称单数加 -s，德语几乎每个人称都有自己的词尾。sein 和 haben 用得最多，用得最多的词往往最不规则，英语的 be 也是这样。",
    "pic": "动词像一件衣服，主语换了，就换一套词尾穿上。",
    "pit": [
      "✗ Er haben ein Auto. → ✓ Er hat ein Auto.：er / sie / es 要用 hat，不能用原形。",
      "✗ Du arbeitst zu viel. → ✓ Du arbeitest zu viel.：词干以 -t、-d 结尾，前面要多加一个 e，不然念不出来。",
      "✗ Wie heißst du? → ✓ Wie heißt du?：词干以 -s、-ß、-z 结尾，du 只加 -t。"
    ],
    "items": [
      {
        "head": "普通动词：词干 + 词尾",
        "body": "原形去掉 -en 就是词干：wohnen → wohn-。然后按人称加词尾。",
        "ex": [
          "Ich wohne in Berlin.|我住在柏林。",
          "Wohnst du auch hier?|你也住这儿吗？",
          "Wir lernen Deutsch.|我们学德语。"
        ],
        "exc": "有些动词 du 和 er 还要换元音，比如 fahren → du fährst，见「强变化动词」那页。",
        "table": [
          [
            "人称",
            "词尾",
            "wohnen"
          ],
          [
            "ich",
            "-e",
            "wohne"
          ],
          [
            "du",
            "-st",
            "wohnst"
          ],
          [
            "er / sie / es",
            "-t",
            "wohnt"
          ],
          [
            "wir",
            "-en",
            "wohnen"
          ],
          [
            "ihr",
            "-t",
            "wohnt"
          ],
          [
            "sie / Sie",
            "-en",
            "wohnen"
          ]
        ]
      },
      {
        "head": "sein 和 haben：最常用，也最不规则",
        "body": "这两个词天天用，整张表背下来。",
        "ex": [
          "Ich bin müde.|我累了。",
          "Hast du Zeit?|你有空吗？",
          "Sie hat zwei Kinder.|她有两个孩子。"
        ],
        "table": [
          [
            "",
            "sein",
            "haben"
          ],
          [
            "ich",
            "bin",
            "habe"
          ],
          [
            "du",
            "bist",
            "hast"
          ],
          [
            "er / sie / es",
            "ist",
            "hat"
          ],
          [
            "wir",
            "sind",
            "haben"
          ],
          [
            "ihr",
            "seid",
            "habt"
          ],
          [
            "sie / Sie",
            "sind",
            "haben"
          ]
        ]
      },
      {
        "head": "词干结尾不好念：加 e 或少个 s",
        "body": "词干以 -t、-d 结尾（arbeiten、finden），du、er、ihr 前面多加一个 e。词干以 -s、-ß、-z 结尾（heißen、tanzen），du 只加 -t。",
        "ex": [
          "Du arbeitest zu viel.|你工作太多了。",
          "Er findet den Schlüssel nicht.|他找不到钥匙。",
          "Wie heißt du?|你叫什么名字？"
        ]
      },
      {
        "head": "wir、sie、Sie：都和原形一样",
        "body": "wir、sie（他们）、Sie（您）三个都是原形，最好记。",
        "ex": [
          "Kommen Sie aus China?|您是从中国来的吗？",
          "Die Kinder spielen draußen.|孩子们在外面玩。"
        ]
      }
    ]
  },
  "modal": {
    "intro": "能、想、必须：情态动词放第二位，真正要做的事放句尾。",
    "one": "情态动词变位放第二位，另一个动词用原形放句尾。",
    "why": "情态动词只说态度：能、想、必须。真正做什么，要靠另一个动词。德语把这个动词的原形放到句尾，和情态动词一起把句子框起来，这就是句框。英语 I can swim 两个动词挨着，德语 Ich kann gut schwimmen 中间能插很多东西。",
    "pic": "情态动词和句尾的原形像一对括号，中间夹着时间、地点、宾语。",
    "pit": [
      "✗ Ich muss kaufe Brot. → ✓ Ich muss Brot kaufen.：第二个动词用原形，放句尾。",
      "✗ Er möchtet einen Kaffee. → ✓ Er möchte einen Kaffee.：情态动词的 er 和 ich 一样，不加 -t。",
      "✗ Hier muss man nicht rauchen.（想说「不准抽」） → ✓ Hier darf man nicht rauchen.：muss nicht 是「不必」，「不准」要用 darf nicht。"
    ],
    "items": [
      {
        "head": "六个情态动词各管什么",
        "ex": [
          "Ich kann gut kochen.|我很会做饭。",
          "Hier darf man nicht parken.|这里不许停车。",
          "Ich möchte einen Termin machen.|我想约个时间。"
        ],
        "exc": "möchten 其实是 mögen 的虚拟形式，但日常就当一个独立的词用。",
        "table": [
          [
            "动词",
            "意思"
          ],
          [
            "können",
            "能、会"
          ],
          [
            "müssen",
            "必须"
          ],
          [
            "dürfen",
            "可以、被允许"
          ],
          [
            "wollen",
            "想要（口气硬）"
          ],
          [
            "sollen",
            "应该（别人要求的）"
          ],
          [
            "möchten",
            "想要（客气）"
          ]
        ]
      },
      {
        "head": "变位：ich 和 er 一样",
        "body": "单数常换元音，复数回到原形的元音。ich 和 er 同形，er 不加 -t。",
        "ex": [
          "Kannst du mir helfen?|你能帮我一下吗？",
          "Er muss heute länger arbeiten.|他今天得加班。",
          "Darf ich das Fenster aufmachen?|我可以开窗吗？",
          "Soll ich dich abholen?|要我去接你吗？"
        ],
        "exc": "mögen 单用是「喜欢」：ich mag、du magst、er mag，比如 Ich mag Pizza.",
        "table": [
          [
            "",
            "können",
            "müssen",
            "dürfen",
            "sollen",
            "wollen",
            "möchten"
          ],
          [
            "ich",
            "kann",
            "muss",
            "darf",
            "soll",
            "will",
            "möchte"
          ],
          [
            "du",
            "kannst",
            "musst",
            "darfst",
            "sollst",
            "willst",
            "möchtest"
          ],
          [
            "er / sie / es",
            "kann",
            "muss",
            "darf",
            "soll",
            "will",
            "möchte"
          ],
          [
            "wir",
            "können",
            "müssen",
            "dürfen",
            "sollen",
            "wollen",
            "möchten"
          ],
          [
            "ihr",
            "könnt",
            "müsst",
            "dürft",
            "sollt",
            "wollt",
            "möchtet"
          ],
          [
            "sie / Sie",
            "können",
            "müssen",
            "dürfen",
            "sollen",
            "wollen",
            "möchten"
          ]
        ]
      },
      {
        "head": "句框：原形放最后",
        "body": "陈述句情态动词在第二位；问句情态动词放第一位。原形一般放在最后。",
        "ex": [
          "Ich muss morgen früh zum Arzt gehen.|我明天一早得去看医生。",
          "Wir wollen am Wochenende einen Ausflug machen.|我们周末想去郊游。",
          "Darf ich hier rauchen?|我可以在这儿抽烟吗？"
        ]
      },
      {
        "head": "muss nicht 和 darf nicht",
        "body": "müssen 加 nicht 是「不用」，dürfen 加 nicht 才是「不准」。",
        "ex": [
          "Du musst nicht kommen.|你不用来。",
          "Du darfst nicht kommen.|你不能来。",
          "Sie müssen heute nicht bezahlen.|您今天不用付钱。"
        ]
      },
      {
        "head": "客气地要东西、求人：Ich hätte gern … / Könnten Sie …?",
        "body": "在面包店、餐馆、打电话，这几句天天用。先整句记，不用管形式；hätte、könnte 是第二虚拟式，后面「第二虚拟式」那页再讲。",
        "ex": [
          "Ich hätte gern zwei Brötchen.|我要两个小面包。",
          "Ich möchte bitte zahlen.|我想结账。",
          "Könnten Sie das bitte wiederholen?|您能再说一遍吗？"
        ]
      }
    ]
  },
  "sep": {
    "intro": "aufstehen、einkaufen 这种动词，平时会裂成两半。",
    "one": "主句变位时前缀放句尾；从句里、情态动词后不分开。",
    "why": "可分前缀很多本来就是独立的小词，比如 auf（向上）、an（挨上去）、ein（进去）、mit（一起）。它们在句子里还像一个单独的词，所以主句里动词一变位，它就留在句尾，和动词组成句框。从句里变位动词本来就要放到句尾，正好和前缀碰上，就又连成一个词。英语的 get up、pick up 也是动词加小词才是一个意思，只是德语把小词推到最后。",
    "pic": "可分动词像一列火车：主句里车头（动词）开到第二位，最后一节车厢（前缀）甩在句尾；车头也停在句尾时，两节又挂在一起。",
    "pit": [
      "✗ Ich aufstehe um sieben. → ✓ Ich stehe um sieben auf.：主句里动词变位时，前缀要分开放句尾。",
      "✗ …, weil ich früh stehe auf. → ✓ …, weil ich früh aufstehe.：从句里变位动词放句尾，和前缀连在一起写。",
      "✗ Ich habe gestern geeinkauft. → ✓ Ich habe gestern eingekauft.：分词的 ge 夹在前缀和动词中间。"
    ],
    "items": [
      {
        "head": "现在时：前缀放句尾",
        "body": "动词变位放第二位，前缀留在句子最后。",
        "ex": [
          "Ich stehe jeden Tag um sechs Uhr auf.|我每天六点起床。",
          "Wann kommt der Zug an?|火车几点到？",
          "Wir kaufen am Samstag ein.|我们周六去买东西。"
        ]
      },
      {
        "head": "哪些前缀会分开",
        "body": "重读的前缀会分开。最常见的这些：",
        "ex": [
          "Ich rufe dich morgen an.|我明天给你打电话。",
          "Kommst du mit?|你一起来吗？"
        ],
        "exc": "前缀是 be-、ver-、er-、ent-、zer-、ge- 的动词永远不分开：Ich verstehe dich. Ich bezahle.",
        "table": [
          [
            "前缀",
            "例子",
            "意思"
          ],
          [
            "an-",
            "anrufen",
            "打电话"
          ],
          [
            "auf-",
            "aufstehen",
            "起床"
          ],
          [
            "aus-",
            "aussteigen",
            "下车"
          ],
          [
            "ein-",
            "einkaufen",
            "购物"
          ],
          [
            "mit-",
            "mitkommen",
            "一起来"
          ],
          [
            "zurück-",
            "zurückkommen",
            "回来"
          ],
          [
            "fern-",
            "fernsehen",
            "看电视"
          ]
        ]
      },
      {
        "head": "不分开的时候：情态动词后面、从句里",
        "body": "句尾要放原形时，前缀和动词连在一起。从句里变位动词跑到句尾，也和前缀连成一个词。",
        "ex": [
          "Ich muss morgen früh aufstehen.|我明天得早起。",
          "Kannst du mich abholen?|你能来接我吗？",
          "Ich weiß nicht, wann der Zug ankommt.|我不知道火车几点到。",
          "Ich bin müde, weil ich jeden Tag um fünf aufstehe.|我很累，因为我每天五点起床。"
        ]
      },
      {
        "head": "完成时：ge 夹在中间",
        "body": "过去分词把 ge 放在前缀和动词中间。",
        "ex": [
          "Ich habe dich gestern angerufen.|我昨天给你打电话了。",
          "Der Bus ist schon abgefahren.|公交车已经开走了。"
        ],
        "exc": "zu 也夹在中间：anzurufen，见「zu + 原形」那页。"
      }
    ]
  },
  "imp": {
    "intro": "请别人做事，看对象分三种说法：对 Sie、对 du、对 ihr。",
    "one": "Sie：动词放句首 + Sie；du：去掉 -st 和 du；ihr：去掉 ihr。",
    "why": "命令式把「你」省掉了，因为听话的人就在面前。只有 Sie 必须留着，不说 Sie 就听不出是在客气地称「您」。动词放最前面，一开口对方就知道要他做什么。光说动词很冲，加 bitte、mal 能软很多。",
    "pic": "动词抢到第一位，一张口就是要对方做的事。",
    "pit": [
      "✗ Du komm her! → ✓ Komm her!：对 du 的命令式不带 du。",
      "✗ Fähr langsam! → ✓ Fahr langsam!：a → ä 的变音在命令式里不要。",
      "✗ Gebe mir das Buch! → ✓ Gib mir das Buch!：e → i 的动词，命令式也要换。"
    ],
    "items": [
      {
        "head": "对 Sie：原形 + Sie",
        "body": "动词原形放句首，后面紧跟 Sie。",
        "ex": [
          "Kommen Sie bitte herein.|请进。",
          "Warten Sie bitte einen Moment.|请稍等一下。",
          "Rufen Sie mich morgen an.|您明天给我打电话。"
        ]
      },
      {
        "head": "对 du：du 的形式去掉 -st",
        "body": "du kommst 去掉 du 和 -st，就是 Komm!。du 本来只加 -t 的（du liest、du isst、du heißt），只去掉 -t：Lies!、Iss!。",
        "ex": [
          "Komm, wir gehen!|走，我们走吧。",
          "Gib mir mal das Salz.|把盐递给我。",
          "Iss doch noch etwas!|再吃点吧。"
        ],
        "exc": "a → ä 不变音：fahren → Fahr!，schlafen → Schlaf gut!。e → i / ie 照换：Nimm!、Lies!。sein → Sei ruhig!",
        "table": [
          [
            "原形",
            "du …",
            "命令式"
          ],
          [
            "kommen",
            "du kommst",
            "Komm!"
          ],
          [
            "machen",
            "du machst",
            "Mach!"
          ],
          [
            "arbeiten",
            "du arbeitest",
            "Arbeite!"
          ],
          [
            "geben",
            "du gibst",
            "Gib!"
          ],
          [
            "lesen",
            "du liest",
            "Lies!"
          ],
          [
            "essen",
            "du isst",
            "Iss!"
          ],
          [
            "fahren",
            "du fährst",
            "Fahr!"
          ]
        ]
      },
      {
        "head": "对 ihr：ihr 的形式去掉 ihr",
        "body": "ihr kommt → Kommt!",
        "ex": [
          "Kommt, das Essen ist fertig!|来吃饭了！",
          "Seid bitte leise!|请你们小声点。"
        ],
        "exc": "sein 三种：Seien Sie …、Sei …、Seid …"
      },
      {
        "head": "说得客气点：bitte、mal、doch",
        "body": "在德国日常请人做事，几乎都带 bitte 或 mal。",
        "ex": [
          "Mach bitte das Fenster zu.|请把窗户关上。",
          "Sag mal, hast du heute Zeit?|哎，你今天有空吗？",
          "Kommen Sie doch mit!|您也一起来吧。"
        ]
      },
      {
        "head": "「咱们……吧」：Lass uns …、Gehen wir!",
        "body": "叫对方一起做，说 Lass uns …，后面的原形放最后；对几个人说 Lasst uns …。也可以把动词放句首，后面跟 wir。",
        "ex": [
          "Lass uns was essen gehen!|咱们去吃点东西吧。",
          "Lass uns morgen weitermachen.|咱们明天接着做吧。",
          "Gehen wir!|走吧！"
        ]
      }
    ]
  },
  "perfekt": {
    "intro": "日常说过去，德国人最常用完成时。",
    "one": "haben 或 sein 变位放第二位，过去分词放句尾。",
    "why": "完成时由两块组成：haben / sein 管人称，过去分词管意思，两块分开放，又是句框。大多数动词用 haben；位置变了（走、来、去）或状态变了（起床、睡着、变成）的用 sein，说的是人到了一个新地方、新状态。英语 I have eaten 也用 have，但德语口语里完成时就是普通的过去，不一定有「已经」的意思。",
    "pic": "主语自己从 A 点挪到 B 点，能画一个箭头，就用 sein。",
    "pit": [
      "✗ Ich habe nach Berlin gefahren. → ✓ Ich bin nach Berlin gefahren.：位置变了，用 sein。",
      "✗ Ich habe gestern gekauft Brot. → ✓ Ich habe gestern Brot gekauft.：分词放句尾。",
      "✗ Ich habe in Shanghai gestudiert. → ✓ Ich habe in Shanghai studiert.：-ieren 结尾的动词，分词不加 ge-。"
    ],
    "items": [
      {
        "head": "结构：haben / sein + 分词",
        "ex": [
          "Ich habe gestern lange gearbeitet.|我昨天工作到很晚。",
          "Hast du schon gegessen?|你吃过饭了吗？",
          "Wir sind am Wochenende nach Hamburg gefahren.|我们周末去了汉堡。"
        ]
      },
      {
        "head": "规则动词：ge- … -t",
        "body": "ge + 词干 + t。词干以 -t、-d 结尾加 -et。",
        "ex": [
          "Was hast du am Wochenende gemacht?|你周末干什么了？",
          "Ich habe ein Fahrrad gekauft.|我买了辆自行车。"
        ],
        "table": [
          [
            "原形",
            "分词"
          ],
          [
            "machen",
            "gemacht"
          ],
          [
            "kaufen",
            "gekauft"
          ],
          [
            "wohnen",
            "gewohnt"
          ],
          [
            "arbeiten",
            "gearbeitet"
          ]
        ]
      },
      {
        "head": "强变化动词：ge- … -en，常换元音",
        "body": "这些没规律，和原形一起背。最常用的几十个，用多了就顺口了。",
        "ex": [
          "Ich habe den Brief nicht geschrieben.|我没写那封信。",
          "Hast du den Film gesehen?|你看过那部电影吗？"
        ],
        "table": [
          [
            "原形",
            "分词"
          ],
          [
            "essen",
            "gegessen"
          ],
          [
            "trinken",
            "getrunken"
          ],
          [
            "schreiben",
            "geschrieben"
          ],
          [
            "sehen",
            "gesehen"
          ],
          [
            "gehen",
            "gegangen"
          ],
          [
            "kommen",
            "gekommen"
          ]
        ]
      },
      {
        "head": "什么时候用 sein",
        "body": "用 sein 的主要两类：位置变了（gehen、fahren、kommen、fliegen），状态变了（aufstehen、einschlafen、werden）。另外 sein、bleiben、passieren 也用 sein。",
        "ex": [
          "Ich bin um sieben aufgestanden.|我七点起的床。",
          "Er ist zu Hause geblieben.|他待在家里了。",
          "Was ist passiert?|发生什么了？"
        ]
      },
      {
        "head": "不加 ge- 的分词",
        "body": "-ieren 结尾的动词，和前缀是 be-、ver-、er-、ent-、zer-、ge- 的动词，分词不加 ge-。可分动词 ge 夹在中间。",
        "ex": [
          "Das habe ich nicht verstanden.|这个我没听懂。",
          "Ich habe schon bezahlt.|我已经付过钱了。"
        ],
        "table": [
          [
            "原形",
            "分词"
          ],
          [
            "studieren",
            "studiert"
          ],
          [
            "bezahlen",
            "bezahlt"
          ],
          [
            "verstehen",
            "verstanden"
          ],
          [
            "einkaufen",
            "eingekauft"
          ]
        ]
      }
    ]
  },
  "praetSein": {
    "intro": "说过去，sein 和 haben 一般不用完成时，而用 war 和 hatte。",
    "one": "说过去用 ich war、ich hatte，比 bin gewesen、habe gehabt 常用。",
    "why": "完成时要两个词，ist gewesen、hat gehabt 又长又绕。sein 和 haben 太常用了，大家自然选短的 war、hatte。这是习惯，南德口语里也有人说 bin gewesen，但 war、hatte 在哪儿说都没错。",
    "pic": "war 和 hatte 是一步到位的近路，ist gewesen 是绕远路。",
    "pit": [
      "✗ Ich bin gestern krank. → ✓ Ich war gestern krank.：说的是昨天，动词就要用过去，不能用现在时。",
      "✗ Wir war im Kino. → ✓ Wir waren im Kino.：wir 和 sie 要加 -en。",
      "✗ Er hattet keine Zeit. → ✓ Er hatte keine Zeit.：ich 和 er 一样，都是 hatte。"
    ],
    "items": [
      {
        "head": "war 和 hatte 的变位",
        "body": "ich 和 er 一样，不加词尾。",
        "ex": [
          "Ich war letzte Woche krank.|我上周病了。",
          "Wo warst du gestern?|你昨天去哪儿了？"
        ],
        "table": [
          [
            "",
            "sein",
            "haben"
          ],
          [
            "ich",
            "war",
            "hatte"
          ],
          [
            "du",
            "warst",
            "hattest"
          ],
          [
            "er / sie / es",
            "war",
            "hatte"
          ],
          [
            "wir",
            "waren",
            "hatten"
          ],
          [
            "ihr",
            "wart",
            "hattet"
          ],
          [
            "sie / Sie",
            "waren",
            "hatten"
          ]
        ]
      },
      {
        "head": "最常说的几句",
        "ex": [
          "Wir hatten keine Zeit.|我们没时间。",
          "Das Essen war super.|饭很好吃。",
          "Ich hatte Glück.|我运气好。",
          "Wie war dein Urlaub?|你假期过得怎么样？"
        ]
      },
      {
        "head": "和其他动词的完成时混着用",
        "body": "一句话里，sein、haben 用 war、hatte，别的动词照样用完成时。",
        "ex": [
          "Ich war im Urlaub und habe viel gesehen.|我去度假了，看了很多东西。",
          "Er hatte Hunger und hat eine Pizza bestellt.|他饿了，点了个披萨。"
        ]
      }
    ]
  },
  "ablaut": {
    "intro": "有些动词在 du 和 er 这两个人称换元音，其他人称照常。",
    "one": "换元音的动词只在 du 和 er / sie / es 换，其他人称不变。",
    "why": "这些都是德语里最老、最常用的动词，换元音是很早以前留下来的。现在时只有 du 和 er 两个人称换，主要有三种换法：a → ä（fahren、schlafen、tragen；laufen 的 au → äu 也算这一种）、e → i（geben、nehmen、helfen）、e → ie（sehen、lesen）。从原形看不出换不换（gehen、kommen 就不换），要跟着词记，但有一条很有用的提醒：现在时换元音的动词，过去式和分词几乎都是强变化。看到 du fährst，就知道 fuhr、gefahren 也要单独记。例外很少，比如 backen：过去式现在一般说 backte。",
    "pic": "变位表里只有 du 和 er 两行涂了颜色，只有这两行换元音。",
    "pit": [
      "✗ Er fahrt nach Hause. → ✓ Er fährt nach Hause.：a → ä，er 要变音。",
      "✗ Ich gibe dir das. → ✓ Ich gebe dir das.：ich 不换元音，只有 du 和 er 换。",
      "✗ Er nehmt den Bus. → ✓ Er nimmt den Bus.：nehmen 不光换元音，辅音也变。"
    ],
    "items": [
      {
        "head": "三种换法",
        "ex": [
          "Was isst du gern?|你喜欢吃什么？",
          "Sie spricht gut Deutsch.|她德语说得很好。",
          "Siehst du das Schild?|你看见那个牌子了吗？"
        ],
        "table": [
          [
            "换法",
            "原形",
            "du",
            "er / sie / es"
          ],
          [
            "e → i",
            "geben",
            "gibst",
            "gibt"
          ],
          [
            "e → i",
            "essen",
            "isst",
            "isst"
          ],
          [
            "e → ie",
            "sehen",
            "siehst",
            "sieht"
          ],
          [
            "e → ie",
            "lesen",
            "liest",
            "liest"
          ],
          [
            "a → ä",
            "fahren",
            "fährst",
            "fährt"
          ],
          [
            "a → ä",
            "schlafen",
            "schläfst",
            "schläft"
          ]
        ]
      },
      {
        "head": "只换 du 和 er",
        "body": "ich、wir、ihr、sie 都用原形的元音。",
        "ex": [
          "Ich fahre mit dem Bus, aber er fährt mit dem Rad.|我坐公交，他骑自行车。",
          "Wir lesen viel, er liest nie.|我们读很多书，他从来不读。"
        ]
      },
      {
        "head": "先记最常用的这一批",
        "ex": [
          "Hilfst du mir?|你帮我一下好吗？",
          "Er läuft jeden Morgen.|他每天早上跑步。"
        ],
        "exc": "不规则的单独记：nehmen → du nimmst、er nimmt；wissen → ich weiß、du weißt、er weiß；werden → du wirst、er wird。",
        "table": [
          [
            "e → i",
            "e → ie",
            "a → ä，au → äu"
          ],
          [
            "geben, essen, sprechen, helfen, treffen, nehmen",
            "sehen, lesen, empfehlen",
            "fahren, schlafen, tragen, waschen, laufen"
          ]
        ]
      }
    ]
  },
  "praetModal": {
    "intro": "说过去「能、必须、想」，德国人多用 konnte、musste、wollte。",
    "one": "情态动词过去式：去掉变音点，加 -te，ich 和 er 一样。",
    "why": "和 war、hatte 一个道理：完成时要放三个动词（habe … arbeiten müssen），太绕，大家就用一个词的过去式。变音点去掉是规律：können → konnte，müssen → musste，dürfen → durfte。ich 和 er 都没有词尾，跟现在时的情态动词一样。",
    "pic": "变音点像两颗小扣子，一到过去就掉了：können → konnte。",
    "pit": [
      "✗ Ich könnte gestern nicht kommen. → ✓ Ich konnte gestern nicht kommen.：带点的 könnte 是「要是能」，过去式没有点。",
      "✗ Ich habe gestern arbeiten gemusst. → ✓ Ich musste gestern arbeiten.：带别的动词时完成时不用 gemusst；口语直接用 musste 最省事。",
      "✗ Ich möchtete dich anrufen. → ✓ Ich wollte dich anrufen.：möchte 没有过去式，过去用 wollte。"
    ],
    "items": [
      {
        "head": "构成：去点，加 -te",
        "ex": [
          "Ich konnte gestern nicht kommen.|我昨天没能来。",
          "Wir mussten eine Stunde warten.|我们等了一个小时。"
        ],
        "exc": "mögen 特别：mochte。möchte 没有过去式，说「当时想」用 wollte。",
        "table": [
          [
            "原形",
            "过去式（ich / er）"
          ],
          [
            "können",
            "konnte"
          ],
          [
            "müssen",
            "musste"
          ],
          [
            "dürfen",
            "durfte"
          ],
          [
            "wollen",
            "wollte"
          ],
          [
            "sollen",
            "sollte"
          ],
          [
            "mögen",
            "mochte"
          ]
        ]
      },
      {
        "head": "变位",
        "body": "ich 和 er 没有词尾，其他人称加 -st、-n、-t、-n。",
        "ex": [
          "Als Kind wollte ich Arzt werden.|小时候我想当医生。",
          "Im Krankenhaus durfte ich nichts essen.|在医院里我什么都不能吃。"
        ],
        "table": [
          [
            "",
            "können",
            "müssen"
          ],
          [
            "ich",
            "konnte",
            "musste"
          ],
          [
            "du",
            "konntest",
            "musstest"
          ],
          [
            "er / sie / es",
            "konnte",
            "musste"
          ],
          [
            "wir",
            "konnten",
            "mussten"
          ],
          [
            "ihr",
            "konntet",
            "musstet"
          ],
          [
            "sie / Sie",
            "konnten",
            "mussten"
          ]
        ]
      },
      {
        "head": "konnte 和 könnte 别搞混",
        "body": "没点的 konnte 是过去能；有点的 könnte 是虚拟式，用来客气或者说「也许」。",
        "ex": [
          "Ich konnte nicht schlafen.|我那时睡不着。",
          "Könnten Sie mir helfen?|您能帮我一下吗？"
        ]
      }
    ]
  },
  "k2": {
    "intro": "第二虚拟式说「不是真的」：愿望、假设，还有客气话。",
    "one": "hätte、wäre、könnte 直接用，其他动词用 würde + 原形。",
    "why": "直陈式说事实，虚拟式退一步，说「假如」「要是能」。退一步就不那么直接，所以请人帮忙时更客气，像汉语「能不能麻烦您」。英语也一样：I would like、could you。大部分动词自己的虚拟形式很少用，日常换成 würde + 原形；常用自己形式的主要是 sein、haben 和情态动词。",
    "pic": "直陈式站在现实里说话，虚拟式往后退一步，站在「假如」里说话。",
    "pit": [
      "✗ Wenn ich Zeit habe, würde ich kommen. → ✓ Wenn ich Zeit hätte, würde ich kommen.：假设的事不是真的，两半都要用虚拟式。",
      "✗ Wenn ich Geld hätte, ich würde ein Auto kaufen. → ✓ Wenn ich Geld hätte, würde ich ein Auto kaufen.：从句在前，主句动词紧跟逗号。",
      "✗ Ich würde mehr Zeit haben. → ✓ Ich hätte mehr Zeit.：haben、sein 一般直接用 hätte、wäre，würde haben 不地道。"
    ],
    "items": [
      {
        "head": "形式：常用的几个",
        "body": "差不多就是过去式加变音点：war → wäre，hatte → hätte，konnte → könnte，wurde → würde。sollte、wollte 不加点，和过去式同形。",
        "ex": [
          "Das wäre schön.|那就太好了。",
          "Ich hätte gern mehr Zeit.|我真希望有更多时间。"
        ],
        "exc": "另外几个也这样变：müssen → müsste，dürfen → dürfte，mögen → möchte。brauchen 口语里常说 bräuchte：Ich bräuchte mal deine Hilfe.（我想请你帮个忙。）",
        "table": [
          [
            "",
            "sein",
            "haben",
            "werden",
            "können"
          ],
          [
            "ich",
            "wäre",
            "hätte",
            "würde",
            "könnte"
          ],
          [
            "du",
            "wärst",
            "hättest",
            "würdest",
            "könntest"
          ],
          [
            "er / sie / es",
            "wäre",
            "hätte",
            "würde",
            "könnte"
          ],
          [
            "wir",
            "wären",
            "hätten",
            "würden",
            "könnten"
          ],
          [
            "ihr",
            "wärt",
            "hättet",
            "würdet",
            "könntet"
          ],
          [
            "sie / Sie",
            "wären",
            "hätten",
            "würden",
            "könnten"
          ]
        ]
      },
      {
        "head": "客气地请求",
        "body": "在面包店、在政府部门、给陌生人打电话，都用这几句。这些句子在情态动词那页已经整句见过，这里看它们为什么客气：退了一步，就软了。",
        "ex": [
          "Ich hätte gern ein Brötchen.|我想要个小面包。",
          "Könnten Sie mir bitte helfen?|您能帮我一下吗？",
          "Würden Sie bitte das Fenster schließen?|麻烦您把窗户关上好吗？"
        ]
      },
      {
        "head": "愿望和建议",
        "body": "sollte 表示「建议」，也很常用。",
        "ex": [
          "Ich wäre jetzt gern am Meer.|我真想现在在海边。",
          "Du solltest mal zum Arzt gehen.|你该去看看医生。",
          "An deiner Stelle würde ich das nicht machen.|我要是你，就不这么做。"
        ]
      },
      {
        "head": "假设：wenn … hätte / wäre",
        "body": "现实不是这样，wenn 从句和主句都用虚拟式。",
        "ex": [
          "Wenn ich mehr Zeit hätte, würde ich mehr Deutsch lernen.|要是时间多点，我会多学点德语。",
          "Wenn das Wetter schön wäre, könnten wir grillen.|要是天气好，我们就能烧烤了。"
        ],
        "exc": "过去没发生的事要用 hätte / wäre + 分词，见「第二虚拟式过去时」。"
      }
    ]
  },
  "future": {
    "intro": "werden + 原形能说以后的事，但德国人更常拿它来猜。",
    "one": "werden 放第二位，原形放句尾；平时说将来多用现在时。",
    "why": "德语现在时本来就能说将来，只要有 morgen、nächste Woche 这种时间词，和汉语「我明天去」一样。所以 werden 不是必须的，用了反而带上「一定会」「说定了」的口气。加 wohl、schon，就成了猜现在的事。",
    "pic": "werden 像一副望远镜：能看远处（以后），也能在看不清时眯着眼猜（大概）。",
    "pit": [
      "✗ Ich werde morgen gehe zum Arzt. → ✓ Ich werde morgen zum Arzt gehen.：werden 后面的动词用原形，放句尾。",
      "✗ Ich will morgen kommen.（想说「我会来」） → ✓ Ich komme morgen.：will 是「想要」，不是英语的 will。",
      "✗ Du wirdst sehen. → ✓ Du wirst sehen.：werden 的 du 和 er 不规则：wirst、wird。"
    ],
    "items": [
      {
        "head": "werden 的变位",
        "ex": [
          "Du wirst sehen.|你等着瞧吧。",
          "Ich werde dich anrufen.|我会给你打电话的。"
        ],
        "exc": "werden 单用是「变成」：Er wird Arzt.（他要当医生了）Es wird kalt.（天冷起来了）",
        "table": [
          [
            "",
            "werden"
          ],
          [
            "ich",
            "werde"
          ],
          [
            "du",
            "wirst"
          ],
          [
            "er / sie / es",
            "wird"
          ],
          [
            "wir",
            "werden"
          ],
          [
            "ihr",
            "werdet"
          ],
          [
            "sie / Sie",
            "werden"
          ]
        ]
      },
      {
        "head": "说以后：多用现在时",
        "body": "有时间词，现在时就够了。",
        "ex": [
          "Ich rufe dich morgen an.|我明天给你打电话。",
          "Nächste Woche fahren wir nach München.|下周我们去慕尼黑。"
        ]
      },
      {
        "head": "werden：承诺、计划、预报",
        "body": "想说得确定、正式一点，用 werden。",
        "ex": [
          "Ich werde dir helfen, versprochen.|我会帮你的，说话算数。",
          "Ab Januar werde ich in Köln arbeiten.|从一月起我会在科隆工作。",
          "Morgen wird es regnen.|明天会下雨。"
        ]
      },
      {
        "head": "werden + wohl：猜现在",
        "ex": [
          "Er wird wohl noch im Büro sein.|他大概还在办公室。",
          "Das wird schon stimmen.|应该没错。"
        ],
        "exc": "猜已经发生的事，用 werden + 分词 + haben / sein，见「将来完成时」。"
      }
    ]
  },
  "passive": {
    "intro": "不说谁做的，只说事情怎么了，就用被动。",
    "one": "werden 变位放第二位，过去分词放句尾；做事的人用 von。",
    "why": "主动句的主角是做事的人，被动句把被做的东西拿到前面当主角。通知、说明、新闻里特别多，因为做事的人不重要，或者不知道是谁。汉语常常不用「被」（「房子在盖」），德语这种被动得有 werden。",
    "pic": "主动句里做事的人站在台中央；被动句请他下台，或者让他站到 von 后面，被做的东西站到台中央。",
    "pit": [
      "✗ Das Haus ist gebaut.（想说「正在盖」） → ✓ Das Haus wird gebaut.：werden 是正在被做，sein 是已经做好的结果。",
      "✗ Der Brief wird von mein Vater geschrieben. → ✓ Der Brief wird von meinem Vater geschrieben.：von 后面用第三格。",
      "✗ Hier wird Deutsch gesprechen. → ✓ Hier wird Deutsch gesprochen.：被动用过去分词，强变化动词要换元音。"
    ],
    "items": [
      {
        "head": "现在时被动：werden + 分词",
        "ex": [
          "Das Paket wird morgen geliefert.|包裹明天送到。",
          "Hier wird nicht geraucht.|这里不准抽烟。",
          "Die Geschäfte werden um 20 Uhr geschlossen.|商店晚上八点关门。"
        ]
      },
      {
        "head": "sein + 分词：已经是这个状态",
        "body": "werden + 分词说的是动作：Die Geschäfte werden um 20 Uhr geschlossen（八点关门这个动作）。sein + 分词说的是动作做完以后的样子：Das Geschäft ist jetzt geschlossen（现在关着）。店门口、网站、官方信里天天看到。",
        "ex": [
          "Heute geschlossen.|今天不营业。",
          "Das Geschäft ist jetzt geschlossen.|商店现在关着门。",
          "Der Tisch ist reserviert.|这张桌子有人订了。",
          "Die Rechnung ist schon bezahlt.|账单已经付过了。",
          "Als ich kam, war das Geschäft schon geschlossen.|我到的时候，商店已经关门了。"
        ],
        "table": [
          [
            "werden + 分词（动作）",
            "sein + 分词（状态）"
          ],
          [
            "Die Tür wird geschlossen.",
            "Die Tür ist geschlossen."
          ],
          [
            "正在关",
            "关着"
          ]
        ]
      },
      {
        "head": "主动变被动",
        "body": "主动句的第四格宾语，变成被动句的主语（第一格）。做事的人不重要就不说；要说，用 von + 第三格。",
        "ex": [
          "Der Arzt untersucht den Patienten.|医生给病人检查。",
          "Der Patient wird vom Arzt untersucht.|病人由医生检查。"
        ]
      },
      {
        "head": "过去：wurde + 分词",
        "ex": [
          "Ich wurde 1990 in Shanghai geboren.|我1990年生于上海。",
          "Das Fahrrad wurde gestern gestohlen.|自行车昨天被偷了。"
        ],
        "table": [
          [
            "",
            "werden 过去式"
          ],
          [
            "ich",
            "wurde"
          ],
          [
            "du",
            "wurdest"
          ],
          [
            "er / sie / es",
            "wurde"
          ],
          [
            "wir",
            "wurden"
          ],
          [
            "ihr",
            "wurdet"
          ],
          [
            "sie / Sie",
            "wurden"
          ]
        ]
      }
    ]
  },
  "zuInf": {
    "intro": "句子里出现第二个动作，常用 zu + 原形，放到最后。",
    "one": "Lust、Zeit、vergessen、versuchen 后面的动作：zu + 原形放最后。",
    "why": "zu + 原形就像英语的 to do：I forgot to call 是 Ich habe vergessen anzurufen。不同的是，德语把 zu + 原形放在这一段的最后。情态动词后面不加 zu，和英语 I must go 一样。um … zu 是「为了」，专门说目的。",
    "pic": "zu + 原形是挂在句子后面的一节小车厢，用逗号连着。",
    "pit": [
      "✗ Ich muss zu arbeiten. → ✓ Ich muss arbeiten.：情态动词后面不加 zu。",
      "✗ Ich habe vergessen, dich zu anrufen. → ✓ Ich habe vergessen, dich anzurufen.：可分动词 zu 夹在中间，连成一个词。",
      "✗ Ich spare Geld, um mein Sohn studieren kann. → ✓ Ich spare Geld, damit mein Sohn studieren kann.：两边主语不同，不能用 um … zu，要用 damit。"
    ],
    "items": [
      {
        "head": "哪些词后面跟 zu",
        "body": "表示想法、计划、开始、停止、难易的词：",
        "ex": [
          "Ich habe keine Lust, heute zu kochen.|我今天不想做饭。",
          "Vergiss nicht, die Tür abzuschließen.|别忘了锁门。",
          "Es ist nicht leicht, eine Wohnung zu finden.|找房子不容易。"
        ],
        "table": [
          [
            "类型",
            "例子"
          ],
          [
            "名词",
            "Lust haben, Zeit haben, Angst haben"
          ],
          [
            "动词",
            "vergessen, versuchen, anfangen, aufhören, vorhaben"
          ],
          [
            "形容词",
            "Es ist schwer / wichtig / schön"
          ]
        ]
      },
      {
        "head": "可分动词：zu 夹在中间",
        "ex": [
          "Ich habe vergessen, dich anzurufen.|我忘了给你打电话。",
          "Er hat versprochen, mich abzuholen.|他答应来接我。"
        ]
      },
      {
        "head": "um … zu：为了",
        "body": "主语相同用 um … zu；不同用 damit + 从句。",
        "ex": [
          "Ich lerne Deutsch, um in Deutschland zu arbeiten.|我学德语是为了在德国工作。",
          "Ich gehe zur Bank, um Geld abzuheben.|我去银行取钱。",
          "Ich erkläre es noch mal, damit du es verstehst.|我再解释一遍，好让你明白。"
        ],
        "exc": "obwohl（虽然）和 zu + 原形没关系：它后面是从句，变位动词放最后，不用 zu。"
      },
      {
        "head": "不加 zu 的情况",
        "body": "情态动词、将来时的 werden、lassen 后面都不加 zu；gehen 加原形（去做某事）也不加。",
        "ex": [
          "Ich muss heute arbeiten.|我今天得上班。",
          "Wir gehen heute schwimmen.|我们今天去游泳。"
        ]
      }
    ]
  },
  "plq": {
    "intro": "讲过去的两件事，先发生的那件再往后退一步。",
    "one": "过去的过去：hatte / war + 过去分词。",
    "why": "完成时和过去式都说「过去」。要说在那之前还有一件事，就把助动词也换成过去：hat → hatte，ist → war。用 haben 还是 sein，跟完成时一样选。汉语靠「已经」「之前」表示先后，德语放在动词上，和英语 had done 一样。",
    "pic": "时间轴上两个点都在过去，离现在更远的那个点用 hatte / war。",
    "pit": [
      "✗ Nachdem ich gegessen habe, ging ich spazieren. → ✓ Nachdem ich gegessen hatte, ging ich spazieren.：讲过去时，先发生的那件用过去完成时。",
      "✗ Ich hatte nach Berlin gefahren. → ✓ Ich war nach Berlin gefahren.：haben 还是 sein，跟完成时一样选。",
      "✗ Gestern hatte ich Pizza gegessen. → ✓ Gestern habe ich Pizza gegessen.：只有一件事，没有「更早」，不用过去完成时。"
    ],
    "items": [
      {
        "head": "构成：把助动词换成过去",
        "ex": [
          "Wir hatten schon gegessen.|我们（那时）已经吃过了。",
          "Er war schon gegangen.|他（那时）已经走了。"
        ],
        "table": [
          [
            "完成时",
            "过去完成时"
          ],
          [
            "ich habe gegessen",
            "ich hatte gegessen"
          ],
          [
            "er ist gekommen",
            "er war gekommen"
          ],
          [
            "wir haben gewartet",
            "wir hatten gewartet"
          ]
        ]
      },
      {
        "head": "先发生的那件",
        "ex": [
          "Als wir am Bahnhof ankamen, war der Zug schon abgefahren.|我们到车站时，火车已经开走了。",
          "Ich hatte den Schlüssel vergessen und musste warten.|我忘了带钥匙，只好等着。",
          "Er war vorher noch nie in Deutschland gewesen.|他之前从没来过德国。"
        ]
      },
      {
        "head": "常和 nachdem 一起用",
        "body": "nachdem 从句里的事先发生，用过去完成时；主句用过去式。",
        "ex": [
          "Nachdem er gegessen hatte, ging er ins Bett.|他吃完饭就去睡了。",
          "Nachdem sie angekommen war, rief sie mich an.|她到了以后给我打了电话。"
        ]
      }
    ]
  },
  "lassen": {
    "intro": "lassen 是「让」：让别人替你做，或者允许别人做。",
    "one": "lassen 变位放第二位，另一个动词用原形放句尾，不加 zu。",
    "why": "lassen 像情态动词一样带一个原形，所以也是句框。它有两个意思：叫别人替我做（不是我亲手做），和允许、放任（让孩子玩）。汉语的「让」也有这两种意思。Lass das! 是「别动它、别弄了」。",
    "pic": "你坐着不动，手一指，别人去干活，这就是 lassen。",
    "pit": [
      "✗ Ich repariere mein Auto.（其实是修车厂修的） → ✓ Ich lasse mein Auto reparieren.：不是自己动手，要用 lassen。",
      "✗ Ich lasse mein Auto zu reparieren. → ✓ Ich lasse mein Auto reparieren.：lassen 后面不加 zu。",
      "✗ Er lasst mich nicht schlafen. → ✓ Er lässt mich nicht schlafen.：du、er 要变音：lässt。"
    ],
    "items": [
      {
        "head": "让别人替我做",
        "ex": [
          "Ich lasse mir die Haare schneiden.|我去剪头发。",
          "Wir lassen die Wohnung renovieren.|我们找人装修房子。",
          "Ich lasse mein Fahrrad reparieren.|我把自行车拿去修。"
        ]
      },
      {
        "head": "允许、让",
        "body": "Lass uns … 就是「我们……吧」。",
        "ex": [
          "Lass mich mal sehen!|让我看看。",
          "Meine Eltern lassen mich nicht allein reisen.|我爸妈不让我一个人旅行。",
          "Lass uns gehen!|我们走吧。"
        ]
      },
      {
        "head": "变位和完成时",
        "ex": [
          "Er lässt dich grüßen.|他让我向你问好。",
          "Ich habe mein Auto reparieren lassen.|我把车拿去修了。"
        ],
        "exc": "带原形时，完成时用 lassen，不用 gelassen：Ich habe mein Auto reparieren lassen.",
        "table": [
          [
            "",
            "lassen"
          ],
          [
            "ich",
            "lasse"
          ],
          [
            "du",
            "lässt"
          ],
          [
            "er / sie / es",
            "lässt"
          ],
          [
            "wir",
            "lassen"
          ],
          [
            "ihr",
            "lasst"
          ],
          [
            "sie / Sie",
            "lassen"
          ]
        ]
      },
      {
        "head": "sich lassen：能被……",
        "ex": [
          "Das lässt sich machen.|这能办到。",
          "Das Fenster lässt sich nicht öffnen.|这窗户打不开。"
        ]
      }
    ]
  },
  "praet": {
    "intro": "报纸、小说、童话讲过去，用过去式。",
    "one": "规则动词加 -te，强变化动词换元音；ich 和 er 都没词尾。",
    "why": "口语说过去多用完成时；写东西时，一个词的过去式更紧凑，读起来像在讲故事。规则动词的 -te 和英语的 -ed 是一个路子（spielen → spielte，play → played）。强变化动词英语也换元音（kommen → kam，come → came），很多能对上。",
    "pic": "过去式是讲故事的声音：童话一开头就是 Es war einmal（从前有……）。",
    "pit": [
      "✗ Er kommte nach Hause. → ✓ Er kam nach Hause.：强变化动词换元音，不加 -te。",
      "✗ Er gingt nach Hause. → ✓ Er ging nach Hause.：过去式的 ich 和 er 没有词尾。",
      "✗ Sie arbeitte viel. → ✓ Sie arbeitete viel.：词干以 -t、-d 结尾，加 -ete。"
    ],
    "items": [
      {
        "head": "规则动词：词干 + te",
        "ex": [
          "Sie machte die Tür auf.|她打开了门。",
          "Er arbeitete zehn Jahre bei Siemens.|他在西门子工作了十年。"
        ],
        "table": [
          [
            "",
            "machen",
            "arbeiten"
          ],
          [
            "ich",
            "machte",
            "arbeitete"
          ],
          [
            "du",
            "machtest",
            "arbeitetest"
          ],
          [
            "er / sie / es",
            "machte",
            "arbeitete"
          ],
          [
            "wir",
            "machten",
            "arbeiteten"
          ],
          [
            "ihr",
            "machtet",
            "arbeitetet"
          ],
          [
            "sie / Sie",
            "machten",
            "arbeiteten"
          ]
        ]
      },
      {
        "head": "强变化动词：换元音",
        "body": "ich 和 er 光秃秃，其他人称加 -st、-en、-t、-en：du kamst，wir kamen。",
        "ex": [
          "Er ging nach Hause.|他回家了。",
          "Wir fuhren nach Italien.|我们去了意大利。"
        ],
        "table": [
          [
            "原形",
            "过去式",
            "分词"
          ],
          [
            "kommen",
            "kam",
            "gekommen"
          ],
          [
            "gehen",
            "ging",
            "gegangen"
          ],
          [
            "sehen",
            "sah",
            "gesehen"
          ],
          [
            "geben",
            "gab",
            "gegeben"
          ],
          [
            "finden",
            "fand",
            "gefunden"
          ],
          [
            "sprechen",
            "sprach",
            "gesprochen"
          ],
          [
            "fahren",
            "fuhr",
            "gefahren"
          ]
        ]
      },
      {
        "head": "混合动词：换元音又加 -te",
        "body": "这几个两样都占，单独记。",
        "ex": [
          "Ich dachte, du kommst nicht.|我以为你不来了。",
          "Er brachte Blumen mit.|他带了花来。"
        ],
        "table": [
          [
            "原形",
            "过去式"
          ],
          [
            "denken",
            "dachte"
          ],
          [
            "bringen",
            "brachte"
          ],
          [
            "kennen",
            "kannte"
          ],
          [
            "wissen",
            "wusste"
          ]
        ]
      },
      {
        "head": "在哪儿会碰到",
        "ex": [
          "Es war einmal ein König.|从前有一个国王。",
          "Der Zug kam mit zwanzig Minuten Verspätung an.|火车晚点二十分钟到达。",
          "Sie öffnete die Tür und sah niemanden.|她打开门，一个人也没看见。"
        ],
        "exc": "口语里 war、hatte、情态动词和 es gab 也用过去式；其他动词口语一般说完成时。"
      }
    ]
  },
  "modalCombo": {
    "intro": "情态动词碰上被动或完成时，句尾会堆两三个动词。",
    "one": "情态动词放第二位，被动部分「分词 + werden」整块放句尾。",
    "why": "情态动词照旧在第二位变位，其余动词排到句尾。被动的「分词 + werden」原样搬到句尾，werden 用原形。情态动词带着别的动词时，完成时不用 gemusst、gekonnt，而用原形，句尾出现两个原形。口语里一般用过去式 musste、konnte，就避开了。",
    "pic": "句尾的动词像一串车厢，排在最后的那节：被动时是 werden，完成时是情态动词的原形。",
    "pit": [
      "✗ Das muss werden gemacht. → ✓ Das muss gemacht werden.：分词在前，werden 在最后。",
      "✗ Das Formular muss bis Freitag abgeben werden. → ✓ Das Formular muss bis Freitag abgegeben werden.：被动要用分词，不是原形。",
      "✗ Ich habe gestern arbeiten gemusst. → ✓ Ich habe gestern arbeiten müssen.：带别的动词时，情态动词完成时用原形；口语更常说 Ich musste gestern arbeiten."
    ],
    "items": [
      {
        "head": "情态动词 + 被动",
        "body": "情态动词放第二位，分词 + werden 放句尾。通知、规定里很常见。",
        "ex": [
          "Das Formular muss bis Freitag abgegeben werden.|表格必须在周五前交。",
          "Hier darf nicht geparkt werden.|这里不许停车。",
          "Kann das repariert werden?|这个能修吗？"
        ]
      },
      {
        "head": "过去：musste / konnte … werden",
        "body": "情态动词换成过去式，句尾不变。",
        "ex": [
          "Die Operation musste verschoben werden.|手术只好推迟了。",
          "Das Problem konnte schnell gelöst werden.|问题很快就解决了。"
        ]
      },
      {
        "head": "情态动词的完成时：两个原形",
        "body": "情态动词带着别的动词时，完成时用「haben + 原形 + 情态动词原形」。口语一般用过去式，更省事。",
        "ex": [
          "Wir haben lange warten müssen.|我们不得不等了很久。",
          "Er hat nicht kommen können.|他没能来。"
        ],
        "exc": "情态动词单独用、不带别的动词时，才用 gekonnt、gemusst：Das habe ich nicht gekonnt. 从句里 haben 放在两个原形前面：…, weil ich gestern habe arbeiten müssen.",
        "table": [
          [
            "过去式（常用）",
            "完成时"
          ],
          [
            "Ich musste arbeiten.",
            "Ich habe arbeiten müssen."
          ],
          [
            "Er konnte nicht kommen.",
            "Er hat nicht kommen können."
          ]
        ]
      }
    ]
  },
  "k1": {
    "intro": "新闻里转述别人的话，用第一虚拟式表示「这是他说的，不是我说的」。",
    "one": "转述用 er sei、er habe；和直陈式一样时，换成 hätte。",
    "why": "记者要和内容保持距离：我只报告某人说了什么，不担保是真的。第一虚拟式就是这个标记。汉语靠「据他说」「他称」，德语直接放在动词上。日常口语很少用，但读报纸、听新闻天天碰到。",
    "pic": "第一虚拟式像隔着一层玻璃传话：话传到了，但中间隔着说话人，我不担保。",
    "pit": [
      "✗ Der Minister sagte, er ist zufrieden.（新闻稿里） → ✓ Der Minister sagte, er sei zufrieden.：书面转述要用第一虚拟式。",
      "✗ Die Nachbarn sagen, sie haben nichts gehört.（想标出转述） → ✓ Die Nachbarn sagen, sie hätten nichts gehört.：sie haben 和直陈式一样，看不出是转述，换成第二虚拟式。",
      "✗ Er sagte, dass er sei krank. → ✓ Er sagte, dass er krank sei.：用 dass 时动词放最后；不用 dass 时放第二位：er sei krank。"
    ],
    "items": [
      {
        "head": "形式：词干 + e",
        "body": "最常见的是 er / sie / es 形式：词干加 -e，比如 komm- → komme，könn- → könne。sein 不规则。",
        "ex": [
          "Er sagt, er habe keine Zeit.|他说他没时间。",
          "Sie sagt, sie komme morgen.|她说她明天来。"
        ],
        "table": [
          [
            "原形",
            "er / sie / es"
          ],
          [
            "sein",
            "sei"
          ],
          [
            "haben",
            "habe"
          ],
          [
            "können",
            "könne"
          ],
          [
            "werden",
            "werde"
          ],
          [
            "kommen",
            "komme"
          ],
          [
            "wissen",
            "wisse"
          ]
        ]
      },
      {
        "head": "新闻里的用法",
        "ex": [
          "Der Minister sagte, er sei mit dem Ergebnis zufrieden.|部长说，他对结果满意。",
          "Die Polizei teilte mit, der Fahrer habe zu viel getrunken.|警方称，司机喝多了。",
          "Sie behauptet, sie könne nichts dafür.|她声称这不怪她。"
        ]
      },
      {
        "head": "看不出来就换第二虚拟式",
        "body": "ich、wir、sie 的第一虚拟式常和直陈式一样，读者看不出是转述，就换成第二虚拟式。",
        "ex": [
          "Die Nachbarn sagen, sie hätten nichts gehört.|邻居们说他们什么都没听到。"
        ],
        "table": [
          [
            "人称",
            "第一虚拟式",
            "换成"
          ],
          [
            "ich",
            "habe（= 直陈式）",
            "hätte"
          ],
          [
            "wir",
            "haben（= 直陈式）",
            "hätten"
          ],
          [
            "sie",
            "kommen（= 直陈式）",
            "kämen / würden kommen"
          ]
        ]
      },
      {
        "head": "转述过去：sei / habe + 分词",
        "ex": [
          "Er sagte, er habe den Brief nicht bekommen.|他说他没收到信。",
          "Sie erzählte, sie sei gestern in Berlin gewesen.|她说她昨天在柏林。"
        ],
        "exc": "转述将来用 werde：Sie sagte, sie werde kommen. 转述要求用 solle：Er sagt, ich solle warten."
      }
    ]
  },
  "modalSubj": {
    "intro": "muss、dürfte、könnte 不光说「必须、能」，还能说「我猜」。",
    "one": "muss 是肯定，dürfte 是很可能，könnte 是也许。",
    "why": "情态动词本来说义务和能力，换个角度，就成了说话人有多大把握。英语也一样：He must be sick 是猜，不是命令他生病。德语按把握从大到小：muss、dürfte、könnte；kann nicht 是不可能。soll 和 will 另有一层：soll 是「听说」，will 是「他自己说」。",
    "pic": "把握像一支温度计：muss 最高，dürfte 次之，könnte 在中间，kann nicht 是零。",
    "pit": [
      "✗ Er muss krank gewesen. → ✓ Er muss krank gewesen sein.：猜过去的事，句尾少不了 sein 或 haben。",
      "✗ Er hat krank sein müssen.（想说「他之前肯定病了」） → ✓ Er muss krank gewesen sein.：推测过去用「分词 + sein / haben」，不是情态动词的完成时。",
      "✗ Er will sehr reich sein.（想说「听说他很有钱」） → ✓ Er soll sehr reich sein.：soll 是「听说」，will 是「他自称」。"
    ],
    "items": [
      {
        "head": "把握有多大",
        "ex": [
          "Das muss ein Fehler sein.|这肯定是弄错了。",
          "Es dürfte gleich regnen.|估计马上要下雨。",
          "Das kann nicht sein.|这不可能。"
        ],
        "table": [
          [
            "说法",
            "把握",
            "意思"
          ],
          [
            "Er muss zu Hause sein.",
            "很大",
            "他肯定在家"
          ],
          [
            "Er dürfte zu Hause sein.",
            "较大",
            "他很可能在家"
          ],
          [
            "Er könnte zu Hause sein.",
            "一般",
            "他也许在家"
          ],
          [
            "Er kann nicht zu Hause sein.",
            "没有",
            "他不可能在家"
          ]
        ]
      },
      {
        "head": "猜过去：分词 + haben / sein",
        "body": "情态动词还在第二位，句尾是「分词 + haben / sein」。haben 还是 sein，跟完成时一样选。",
        "ex": [
          "Er muss den Bus verpasst haben.|他肯定是没赶上公交。",
          "Sie könnte schon gegangen sein.|她可能已经走了。",
          "Das kann er nicht gesagt haben.|这话他不可能说过。"
        ]
      },
      {
        "head": "soll 和 will：别人说的",
        "body": "soll：我听别人说的。will：本人这么说，我不太信。",
        "ex": [
          "Das Restaurant soll sehr gut sein.|听说这家餐厅很好。",
          "Er will das nicht gewusst haben.|他声称自己不知道这事。"
        ]
      }
    ]
  },
  "fvg": {
    "intro": "书面语里，很多意思不用一个动词，而用「名词 + 几乎没意思的动词」来说。",
    "one": "意思在名词里，动词只搭架子；整块记，别自己换动词。",
    "why": "treffen、nehmen、stellen、bringen 在这里几乎没有本来的意思，真正的意思在名词上。所以对得上的是汉语「做出决定」「提出问题」「加以考虑」这种说法。哪个名词配哪个动词是习惯，没有道理，只能整块记。很多都能换成一个简单动词：eine Entscheidung treffen 就是 entscheiden。",
    "pic": "名词是主菜，功能动词是盘子；盘子不能随便换，换了这道菜就不对了。",
    "pit": [
      "✗ eine Entscheidung machen → ✓ eine Entscheidung treffen：这是受英语 make a decision 影响，德语用 treffen。",
      "✗ eine Frage fragen → ✓ eine Frage stellen：「提问题」用 stellen。",
      "✗ Rücksicht haben auf die Nachbarn → ✓ auf die Nachbarn Rücksicht nehmen：「顾及」固定用 nehmen。"
    ],
    "items": [
      {
        "head": "最常见的一批",
        "ex": [
          "Ich muss bis morgen eine Entscheidung treffen.|我得在明天之前做决定。",
          "Darf ich eine Frage stellen?|我可以问个问题吗？",
          "Sie müssen beim Amt einen Antrag stellen.|您得去政府部门提交申请。"
        ],
        "table": [
          [
            "结构",
            "意思",
            "简单说法"
          ],
          [
            "eine Entscheidung treffen",
            "做决定",
            "entscheiden"
          ],
          [
            "eine Frage stellen",
            "提问",
            "fragen"
          ],
          [
            "einen Antrag stellen",
            "提交申请",
            "beantragen"
          ],
          [
            "Rücksicht nehmen auf",
            "顾及",
            "—"
          ],
          [
            "zur Verfügung stellen",
            "提供",
            "bereitstellen"
          ],
          [
            "zum Ausdruck bringen",
            "表达",
            "ausdrücken"
          ],
          [
            "in Betracht ziehen",
            "考虑",
            "erwägen"
          ]
        ]
      },
      {
        "head": "介词 + 名词 + 动词",
        "body": "很多是「介词 + 名词 + 动词」，介词也是固定的。",
        "ex": [
          "Wir stellen Ihnen ein Zimmer zur Verfügung.|我们给您提供一个房间。",
          "Das Gesetz tritt im Januar in Kraft.|这项法律一月生效。",
          "Er hat seine Meinung klar zum Ausdruck gebracht.|他清楚地表达了自己的看法。",
          "Das kommt nicht in Frage.|这根本不行。"
        ]
      },
      {
        "head": "换个动词，主动变被动",
        "body": "同一个名词，换个动词，就从「使别人」变成「自己处在」。",
        "ex": [
          "Der Chef setzt das Team unter Druck.|老板给团队施压。",
          "Das Team steht unter Druck.|团队压力很大。"
        ],
        "table": [
          [
            "使别人（主动）",
            "自己处在（被动）"
          ],
          [
            "unter Druck setzen",
            "unter Druck stehen"
          ],
          [
            "zur Diskussion stellen",
            "zur Diskussion stehen"
          ],
          [
            "in Bewegung setzen",
            "in Bewegung kommen"
          ]
        ]
      }
    ]
  },
  "passAlt": {
    "intro": "不用 werden，也能说「能被」「必须被」。",
    "one": "sein + zu 是能被或必须被；sich lassen 是能被；-bar 是能被……的。",
    "why": "werden 被动句子长，所以常有更短的说法。sein + zu 和英语 is to be done 一样，可以是「能」，也可以是「必须」，看上下文。lassen 本来是「让」，sich lassen 就是「让自己被……」，也就是「能被」。-bar 的用法和英语 -able 一样：trinkbar 就是 drinkable。",
    "pic": "-bar 就是德语的 -able：waschbar = washable，能洗的。",
    "pit": [
      "✗ Das Problem ist leicht lösen. → ✓ Das Problem ist leicht zu lösen.：sein 后面不能直接跟原形，要加 zu。",
      "✗ Das lässt sich nicht zu ändern. → ✓ Das lässt sich nicht ändern.：lassen 后面不加 zu。",
      "✗ Die Rechnung ist bis Montag zu bezahlt. → ✓ Die Rechnung ist bis Montag zu bezahlen.：zu 后面用原形，不是分词。"
    ],
    "items": [
      {
        "head": "sein + zu：能被 / 必须被",
        "body": "有 leicht、schwer、nicht 这类词，多半是「能」；通知、规定里，多半是「必须」。",
        "ex": [
          "Das ist leicht zu verstehen.|这很好懂。",
          "Die Miete ist bis zum dritten Werktag des Monats zu zahlen.|房租须在每月第三个工作日前付清。",
          "Der Fehler war nicht zu sehen.|这个错误看不出来。"
        ]
      },
      {
        "head": "haben + zu：必须做",
        "body": "这里主语是做事的人，不是被动，但常和 sein + zu 放一起记。",
        "ex": [
          "Ich habe heute viel zu tun.|我今天事很多。",
          "Sie haben den Antrag bis Freitag abzugeben.|您须在周五前交申请。"
        ]
      },
      {
        "head": "sich lassen：能被",
        "ex": [
          "Das lässt sich leicht reparieren.|这个很容易修。",
          "Die Tür lässt sich nicht öffnen.|门打不开。"
        ]
      },
      {
        "head": "-bar：能被……的",
        "body": "动词词干 + -bar，变成形容词。",
        "ex": [
          "Ich bin morgen telefonisch erreichbar.|我明天能打电话联系上。",
          "Das Wasser ist nicht trinkbar.|这水不能喝。"
        ],
        "exc": "前面加 un- 是「不能被……的」：unlesbar、unvermeidbar。",
        "table": [
          [
            "动词",
            "-bar",
            "意思"
          ],
          [
            "essen",
            "essbar",
            "能吃的"
          ],
          [
            "trinken",
            "trinkbar",
            "能喝的"
          ],
          [
            "lesen",
            "lesbar",
            "看得清的"
          ],
          [
            "erreichen",
            "erreichbar",
            "联系得上的"
          ],
          [
            "bezahlen",
            "bezahlbar",
            "付得起的"
          ]
        ]
      }
    ]
  },
  "futur2": {
    "intro": "werden + 分词 + haben / sein：日常多用来猜「已经发生了吧」。",
    "one": "werden + 过去分词 + haben / sein：猜已经发生的事。",
    "why": "werden 本身就能表示猜测：Er wird krank sein。把后面换成完成时的原形（verpasst haben），就是猜已经发生的事。也能说「到将来某个时候已经做完」，但口语一般用完成时加时间词：Bis Montag habe ich das erledigt。",
    "pic": "站在现在，回头眯着眼看：「他大概已经到了吧。」",
    "pit": [
      "✗ Er wird schon angekommen. → ✓ Er wird schon angekommen sein.：句尾少不了 sein 或 haben。",
      "✗ Er wird den Zug verpasst sein. → ✓ Er wird den Zug verpasst haben.：haben 还是 sein，跟完成时一样选。",
      "✗ Bis morgen werde ich das gemacht. → ✓ Bis morgen werde ich das gemacht haben.：句尾要有 haben；口语更常说 Bis morgen habe ich das gemacht."
    ],
    "items": [
      {
        "head": "构成：werden + 完成时原形",
        "body": "完成时的 hat / ist 换成 wird，haben / sein 用原形挪到最后。",
        "ex": [
          "Er wird den Bus verpasst haben.|他大概是没赶上公交。",
          "Sie wird schon gegangen sein.|她应该已经走了。"
        ],
        "table": [
          [
            "完成时",
            "将来完成时"
          ],
          [
            "Er hat den Bus verpasst.",
            "Er wird den Bus verpasst haben."
          ],
          [
            "Sie ist schon gegangen.",
            "Sie wird schon gegangen sein."
          ]
        ]
      },
      {
        "head": "猜已经发生的事",
        "body": "常加 wohl、schon，口气更像猜。",
        "ex": [
          "Er wird wohl den Zug verpasst haben.|他大概是没赶上火车。",
          "Sie wird schon nach Hause gegangen sein.|她应该已经回家了。",
          "Du wirst dich verhört haben.|你大概听错了。"
        ]
      },
      {
        "head": "将来某时已经完成",
        "body": "书面一点的说法；口语多用完成时：Bis morgen habe ich es erledigt.",
        "ex": [
          "In zwei Stunden werden wir angekommen sein.|两个小时后我们就到了。",
          "Bis Ende Juni werde ich die Prüfung bestanden haben.|到六月底我就考过了。"
        ]
      }
    ]
  },
  "k2Past": {
    "intro": "说过去没发生的事：本来会、要是当时、早知道。",
    "one": "hätte / wäre + 过去分词：过去本来会、但没发生的事。",
    "why": "第二虚拟式说「不是真的」，加上完成时，就是「过去不是真的」。haben 还是 sein，跟完成时一样选，只是换成 hätte / wäre。汉语靠「本来」「要是早」，德语全放在动词上。常用来后悔、怪别人，或者说「差一点」。",
    "pic": "过去有个岔路口，真走的是一条；hätte / wäre 说的是没走的那条。",
    "pit": [
      "✗ Wenn ich Zeit gehabt hätte, würde ich gekommen. → ✓ Wenn ich Zeit gehabt hätte, wäre ich gekommen.：过去的假设，主句也用 hätte / wäre + 分词。",
      "✗ Ich hätte gekommen. → ✓ Ich wäre gekommen.：kommen 的完成时用 sein，这里就用 wäre。",
      "✗ Du hättest mir das gesollt sagen. → ✓ Du hättest mir das sagen sollen.：情态动词用原形，放在最后。"
    ],
    "items": [
      {
        "head": "构成",
        "body": "完成时的 habe / bin 换成 hätte / wäre。",
        "ex": [
          "Ich hätte dich angerufen.|我本来会给你打电话的。",
          "Ich wäre gern gekommen.|我本来很想来的。"
        ],
        "table": [
          [
            "完成时",
            "第二虚拟式过去时"
          ],
          [
            "ich habe gemacht",
            "ich hätte gemacht"
          ],
          [
            "ich bin gekommen",
            "ich wäre gekommen"
          ]
        ]
      },
      {
        "head": "后悔、怪别人、差一点",
        "body": "带情态动词时，两个原形放最后：hätte … sagen sollen。说「差一点」，用 fast 或 beinahe 开头。",
        "ex": [
          "Ich hätte früher aufstehen sollen.|我本该早点起的。",
          "Das hättest du mir sagen müssen.|这事你早该告诉我。",
          "Fast wäre ich zu spät gekommen.|我差点迟到了。"
        ]
      },
      {
        "head": "过去的假设：wenn … hätte / wäre",
        "body": "wenn 从句和主句都用 hätte / wäre + 分词。",
        "ex": [
          "Wenn ich das gewusst hätte, wäre ich nicht gekommen.|早知道这样，我就不来了。",
          "Wenn der Bus pünktlich gewesen wäre, hätte ich den Zug noch bekommen.|要是公交准点，我就赶上火车了。",
          "Ohne deine Hilfe hätte ich das nicht geschafft.|没有你帮忙，我做不成这事。"
        ]
      }
    ]
  },
  "g8": {
    "intro": "后缀多半决定词性，前缀多半改变意思。认得前缀，一个动词能长出一串新词。前缀的意思只是大方向，不是每个词都对得上，当记忆钩子用。",
    "one": "前缀改动词的意思；重音在前缀上就可分，不在就不可分。",
    "why": "an、auf、aus、mit 这些可分前缀本身就是独立的小词，能单独用，重音也落在它们身上，所以能离开动词跑到句尾。be-、ver-、er- 这些单独不成词，只能粘在动词上，所以永远不分开。英语也有类似的：ring you up、get up，up 也跑到后面。不同的是德语跑得更远，一直到句尾。",
    "pic": "可分前缀像带磁铁的贴纸：主句里被拉到句尾，从句里又吸回动词身上。不可分前缀像焊死的零件，怎么都拆不下来。",
    "pit": [
      "✗ Ich habe schon gebezahlt. → ✓ Ich habe schon bezahlt.：be- 不可分，完成式不加 ge-。",
      "✗ Ich anrufe dich morgen. → ✓ Ich rufe dich morgen an.：an- 可分，主句里前缀放到句尾。",
      "✗ Ich habe den Text übergesetzt. → ✓ Ich habe den Text übersetzt.：「翻译」的 übersetzen 重音不在 über 上，不可分。"
    ]
  },
  "suffix": {
    "intro": "一个生词，先看词尾：常常能看出它是名词、形容词还是动词，意思也能猜个大概。",
    "one": "看词尾认词类：-ung 是名词，-lich、-ig 是形容词，-ieren 是动词。",
    "why": "德语造新词，很多时候是在词根后面加后缀。同一个词根，换个尾巴就换了词类：Freund（朋友）→ freundlich（友好的）→ die Freundschaft（友谊）。英语的 -ness、-ful、-less 是一个思路，汉语也有「-性」「-化」「-者」。有些后缀本身就有意思，-los 是「没有」，-bar 是「能被……的」，认识十来个，很多生词拆开就能看懂。",
    "pic": "词根是一块砖，后缀是贴在砖上的标签：贴 -ung 就是名词，贴 -lich 就是形容词，贴 -ieren 就是动词。",
    "pit": [
      "✗ Das Wetter ist Sonne. → ✓ Das Wetter ist sonnig.：Sonne 是名词，说天气怎么样要用形容词，加 -ig。",
      "✗ Ich bin Hunger. → ✓ Ich habe Hunger. / Ich bin hungrig.：Hunger 是名词，要么跟 haben 连用，要么换成形容词 hungrig。",
      "✗ Ich habe gestern getelefoniert. → ✓ Ich habe gestern telefoniert.：-ieren 结尾的动词，过去分词不加 ge-。"
    ],
    "items": [
      {
        "head": "名词后缀：一张表看完",
        "body": "这些后缀做出来的都是名词。-ung 常加在动词后面：wohnen → die Wohnung，ordnen → die Ordnung。冠词的规律和例外，见讲名词性别的那几页，这里只给个总览。",
        "ex": [
          "Danke für die Information.|谢谢你的信息。",
          "Ich suche eine Wohnung.|我在找房子。",
          "Meine Lehrerin kommt aus Polen.|我的女老师是波兰人。"
        ],
        "table": [
          [
            "后缀",
            "意思",
            "冠词",
            "例子"
          ],
          [
            "-ung",
            "动作或结果",
            "die",
            "die Wohnung"
          ],
          [
            "-heit / -keit",
            "性质、状态",
            "die",
            "die Möglichkeit"
          ],
          [
            "-schaft",
            "关系、集体",
            "die",
            "die Freundschaft"
          ],
          [
            "-ion",
            "（外来词）",
            "die",
            "die Information"
          ],
          [
            "-tät",
            "（外来词）",
            "die",
            "die Universität"
          ],
          [
            "-in",
            "女性",
            "die",
            "die Lehrerin"
          ],
          [
            "-chen / -lein",
            "小的",
            "das",
            "das Brötchen"
          ],
          [
            "-um",
            "（外来词）",
            "das",
            "das Zentrum"
          ],
          [
            "-er",
            "做事的人",
            "der",
            "der Lehrer"
          ],
          [
            "-ismus",
            "主义、现象",
            "der",
            "der Tourismus"
          ]
        ]
      },
      {
        "head": "-lich 和 -ig：名词变形容词",
        "body": "名词后面加 -lich 或 -ig，常常就成了形容词，意思是「有……特点的」。有时元音要变音：Tag → täglich，Gefahr → gefährlich。哪个词用 -lich、哪个用 -ig，没有规则，见一个记一个。",
        "ex": [
          "Das Wetter ist heute sonnig.|今天天气晴朗。",
          "Die Verkäuferin war sehr freundlich.|那个女售货员很友好。",
          "Unsere Straße ist sehr ruhig.|我们这条街很安静。",
          "Ich fahre täglich mit dem Bus.|我每天坐公交。"
        ],
        "exc": "-lich 加在颜色后面，意思是「有点」：rot → rötlich（发红的），blau → bläulich（发蓝的）。",
        "table": [
          [
            "名词",
            "形容词",
            "意思"
          ],
          [
            "der Freund",
            "freundlich",
            "友好的"
          ],
          [
            "der Tag",
            "täglich",
            "每天的"
          ],
          [
            "die Gefahr",
            "gefährlich",
            "危险的"
          ],
          [
            "die Sonne",
            "sonnig",
            "晴朗的"
          ],
          [
            "die Ruhe",
            "ruhig",
            "安静的"
          ],
          [
            "der Hunger",
            "hungrig",
            "饿的"
          ]
        ]
      },
      {
        "head": "-isch：国家和外来词",
        "body": "国家变形容词，大多用 -isch：China → chinesisch，Italien → italienisch。很多外来词也用 -isch：praktisch、typisch、politisch。语言名称就是把它大写：Chinesisch、Englisch。",
        "ex": [
          "Ich koche gern chinesisch.|我喜欢做中国菜。",
          "Das ist typisch deutsch.|这太德国了。",
          "Die Tasche ist sehr praktisch.|这个包很实用。",
          "Sprechen Sie Englisch?|您说英语吗？"
        ],
        "exc": "deutsch 没有 -isch。另外 -isch 有时带贬义：kindisch 是「幼稚的」，kindlich 是「孩子般的」，意思不一样。"
      },
      {
        "head": "-los、-voll、-bar：没有、充满、能被",
        "body": "这三个意思最清楚，几乎能直接拆开翻译。-los 和 -voll 有时是一对反义词：sinnlos（没意义）、sinnvoll（有意义）；但不是每个都有一对，kostenlos 就没有 kostenvoll。-bar 一般加在动词词干后面：trinken → trinkbar。",
        "ex": [
          "Der Eintritt ist kostenlos.|免费入场。",
          "Ich bin ab neun Uhr erreichbar.|我九点以后联系得上。",
          "Das ist nicht sinnvoll.|这样做没什么意义。",
          "Das Wasser ist nicht trinkbar.|这水不能喝。"
        ],
        "exc": "-sam 和 -haft 也做形容词，但意思不整齐，常用的就几个，整词记：langsam（慢）、einsam（孤独）、gemeinsam（一起）、sparsam（节省）、ernsthaft（认真）、dauerhaft（长期）。",
        "table": [
          [
            "后缀",
            "意思",
            "例子",
            "中文"
          ],
          [
            "-los",
            "没有",
            "kostenlos",
            "免费的"
          ],
          [
            "-los",
            "没有",
            "arbeitslos",
            "失业的"
          ],
          [
            "-voll",
            "充满",
            "wertvoll",
            "珍贵的"
          ],
          [
            "-voll",
            "充满",
            "sinnvoll",
            "有意义的"
          ],
          [
            "-bar",
            "能被……",
            "trinkbar",
            "能喝的"
          ],
          [
            "-bar",
            "能被……",
            "erreichbar",
            "联系得上的"
          ]
        ]
      },
      {
        "head": "-ieren：外来动词，分词不加 ge-",
        "body": "-ieren 结尾的动词大多是外来词，都是规则变化，很好用。只有一点要记：过去分词不加 ge-，直接把 -ieren 换成 -iert。原因是重音：ge- 只加在重音落在第一个音节的动词上，而 -ieren 动词的重音在 -ie- 上，比如 telefoNIEren。",
        "ex": [
          "Ich habe gestern mit meiner Mutter telefoniert.|我昨天跟我妈通了电话。",
          "Was ist passiert?|出什么事了？",
          "Die Heizung funktioniert nicht.|暖气坏了。",
          "Ich studiere Informatik.|我学计算机。"
        ],
        "exc": "passieren 完成时用 sein：Was ist passiert? 另外 frieren（冷）、verlieren（丢）只是碰巧以 -ieren 结尾，不算这一类，是不规则动词：hat gefroren，hat verloren。verloren 没有 ge- 是因为前缀 ver-，跟 -ieren 无关。",
        "table": [
          [
            "原形",
            "完成时"
          ],
          [
            "telefonieren",
            "hat telefoniert"
          ],
          [
            "reparieren",
            "hat repariert"
          ],
          [
            "studieren",
            "hat studiert"
          ],
          [
            "funktionieren",
            "hat funktioniert"
          ],
          [
            "passieren",
            "ist passiert"
          ]
        ]
      }
    ]
  },
  "g6": {
    "intro": "德语长词多半是几个词拼起来的。冠词只看最后一个词，前面的不管。这是全书最稳的一条规律。",
    "one": "复合词看最后一个词：冠词和基本意思都由它定。",
    "why": "德语把说明的词放前面，核心的词放最后，这一点和汉语一样：「火车站」是一种站，「手套」是一种套。英语常分开写（front door），德语拼成一个词（Haustür）。所以读长词要从后往前看，先找核心，再看前面说明的是什么。",
    "pic": "Haustür 是一扇门，不是一座房子；Handschuh 是「手上的鞋」，说到底还是鞋。最后那个词才是「本人」，冠词跟它走。",
    "pit": [
      "✗ das Haustür → ✓ die Haustür：只看最后的 die Tür，前面的 das Haus 不管用。",
      "✗ die Handschuh → ✓ der Handschuh：最后是 der Schuh，前面的 die Hand 不算。",
      "✗ der Geburttag → ✓ der Geburtstag：中间的连接音 -s- 不能丢。"
    ]
  },
  "wordfam": {
    "intro": "一个词根加前缀、加后缀、再拼别的词，就长出一整家。认得词根，新词能猜个大概。",
    "one": "先认词根：前缀调意思，后缀定词性，核心意思还在。",
    "why": "德语造新词主要靠拼：同一个词根加前缀、加后缀，或者和别的词连起来。汉语也类似，「开」能长出「开车、开门、开始」。有些词根在变成名词时会换元音，比如 fliegen → Flug，但辅音大多不变，所以还认得出来。",
    "pic": "词根像树干，前缀、后缀和拼上去的词是枝叶：叶子长得各不一样，都长在同一根干上。",
    "pit": [
      "✗ die Sprechung → ✓ die Sprache / das Gespräch：不是每个动词都能加 -ung，词族里有现成的词就用现成的。",
      "✗ Wie war dein Fliegen? → ✓ Wie war dein Flug?：「这趟航班」是 der Flug，das Fliegen 只是「飞这件事」。",
      "✗ der Fahrt → ✓ die Fahrt：同一家的词冠词各不相同，不能照着 der Fahrer 猜。"
    ],
    "items": [
      {
        "head": "一个词根，几种长法",
        "body": "拿 fahren 来看：加后缀变名词，加前缀改意思，再拼上别的词变成新东西。意思都绕着「开车、坐车走」转。",
        "ex": [
          "Der Zug fährt um acht Uhr ab.|火车八点发车。",
          "Die Abfahrt ist um acht Uhr.|发车时间是八点。",
          "Ich brauche noch eine Fahrkarte.|我还需要一张车票。",
          "Gute Fahrt!|一路顺风。"
        ],
        "table": [
          [
            "词",
            "怎么来的",
            "意思"
          ],
          [
            "fahren",
            "词根",
            "开车、坐车走"
          ],
          [
            "die Fahrt",
            "+ -t",
            "行程、车程"
          ],
          [
            "der Fahrer",
            "+ -er",
            "司机"
          ],
          [
            "abfahren",
            "ab- +",
            "出发"
          ],
          [
            "die Abfahrt",
            "ab- + -t",
            "出发、发车"
          ],
          [
            "die Fahrkarte",
            "+ Karte",
            "车票"
          ]
        ]
      },
      {
        "head": "元音会变，看辅音认亲戚",
        "body": "很多常用动词变成名词时会换元音。认的时候看辅音：fliegen 和 Flug 里都有 f-l-g，sprechen 和 Sprache 里都有 s-p-r-ch。",
        "ex": [
          "Wie war dein Flug?|你这趟飞得怎么样？",
          "Danke für deine Hilfe.|谢谢你帮忙。",
          "Was für Getränke haben Sie?|你们有什么饮料？"
        ],
        "table": [
          [
            "动词",
            "名词"
          ],
          [
            "fliegen",
            "der Flug"
          ],
          [
            "sprechen",
            "die Sprache, das Gespräch"
          ],
          [
            "trinken",
            "das Getränk"
          ],
          [
            "helfen",
            "die Hilfe"
          ]
        ]
      },
      {
        "head": "一家人，冠词各管各",
        "body": "词族只帮你猜意思，不帮你猜冠词。冠词要看后缀（见「后缀：看词尾猜意思」页），或者看最后一个词（见「复合词：看最后一个词」页），没有规律的就单独记。",
        "ex": [
          "Der Fahrer ist sehr nett.|司机人很好。",
          "Die Fahrt dauert zwei Stunden.|路上要两个小时。",
          "Mein Fahrrad ist kaputt.|我的自行车坏了。"
        ],
        "table": [
          [
            "词",
            "冠词",
            "怎么知道"
          ],
          [
            "Fahrer",
            "der",
            "-er 做事的人"
          ],
          [
            "Fahrkarte",
            "die",
            "看最后的 Karte"
          ],
          [
            "Fahrrad",
            "das",
            "看最后的 Rad"
          ],
          [
            "Fahrt",
            "die",
            "单独记"
          ]
        ]
      },
      {
        "head": "碰到长词：先拆，再猜",
        "body": "不认识的长词先拆开，找出认识的词根，再看前缀和后缀。Abfahrtszeit 拆开是 ab + fahr + t + s + Zeit，就是「发车时间」。Fahrkartenautomat 是 Fahrkarte + n + Automat，就是「售票机」。",
        "ex": [
          "Die Abfahrtszeiten stehen auf dem Fahrplan.|发车时间写在时刻表上。",
          "Wo ist der Fahrkartenautomat?|售票机在哪儿？"
        ],
        "exc": "词根只给大方向，有些词意思走远了：erfahren 是「得知、经历」，跟开车没关系。"
      }
    ]
  },
  "c0": {
    "intro": "德语的名词前面的冠词会跟着「格」变。格不用背定义，看它在句子里干什么：谁在做（第一格）、做给谁（第三格）、做什么（第四格）、谁的（第二格，口语少用）。决定格的主要看两样：动词，和名词前面的介词。",
    "one": "做事的人第一格，被做的第四格，接手的人第三格。",
    "why": "汉语靠语序分谁做谁：「狗看见人」和「人看见狗」不一样。德语靠冠词的词尾来分，所以位置能换：Den Mann sieht der Hund. 还是「狗看见那个男人」。英语只在代词里留了这一套：he / him，和德语的 er / ihn 一样。",
    "pic": "每个名词胸前挂一块号码牌，站在句子哪儿都行，看牌子就知道它是做事的、被做的，还是接手的。",
    "pit": [
      "✗ Ich sehe der Mann. → ✓ Ich sehe den Mann.：那个男人是被看的，阳性第四格要变成 den。",
      "✗ Das ist den Chef. → ✓ Das ist der Chef.：sein 后面不是宾语，两边都是第一格。",
      "✗ Ich arbeite jede Tag. → ✓ Ich arbeite jeden Tag.：不带介词的时间说法用第四格，Tag 是阳性，所以是 jeden。"
    ]
  },
  "c3": {
    "intro": "中文里「帮你」「谢谢你」「这个我喜欢」的「你」「我」，德语里是第三格。这批动词不多，常用的就下面这些。",
    "one": "helfen、danken、gefallen 这些动词，后面的人用 mir、dir。",
    "why": "这些动词里的人，多半是好处或感觉落到的那个人，跟「给谁」很像：帮忙是给人帮忙，道谢是向人道谢，好吃是对某人好吃。gefallen 和汉语「喜欢」方向相反，更像英语 It pleases me：东西是主语，人是接受这份好感的一方。folgen（跟在后面）和 begegnen（迎面遇上）也一样：动作没有直接落到人身上，人只是在旁边、受影响。一句话管住全部：第四格的人是被直接作用的（Ich sehe ihn.），第三格的人是受影响、在旁边的（Ich helfe ihm.）。",
    "pic": "把这些动词想成递东西：帮助、谢意、好味道递过去，伸手接的那个人就是第三格。",
    "pit": [
      "✗ Ich helfe dich. → ✓ Ich helfe dir.：helfen 后面的人用第三格，不是第四格。",
      "✗ Ich gefalle das Kleid. → ✓ Das Kleid gefällt mir.：gefallen 的主语是东西，人是第三格；Ich gefalle 是「我讨人喜欢」。",
      "✗ Ich bin kalt. → ✓ Mir ist kalt.：觉得冷要说 Mir ist kalt；Ich bin kalt 听起来像「我身体是凉的」或「我很冷漠」。"
    ]
  },
  "c4": {
    "intro": "geben、schenken、zeigen、bringen、schicken、erklären、sagen、empfehlen、leihen、kaufen：人用第三格，东西用第四格。",
    "one": "给东西：人用第三格，东西用第四格；两个名词时人在前。",
    "why": "一件东西从一个人手里到另一个人手里：被递过去的东西是第四格，接手的人是第三格。顺序背后是一条规律：短的、已经知道的在前，新的、重要的在后。两个名词时，人多半是已经知道的，东西是新信息，所以人在前（Ich gebe dem Kind den Ball.）；代词指的都是说过的东西，又短，所以往前挪（Ich gebe ihn dem Kind.）；两个代词时，es / ihn 比 mir / dir 更短、更「旧」，排在最前（Ich gebe es ihm.）。一条规律管住三种情况，不用死记。",
    "pic": "手里递出去的是第四格，伸手接的是第三格。",
    "pit": [
      "✗ Ich gebe den Mann das Buch. → ✓ Ich gebe dem Mann das Buch.：接手的人是第三格，阳性要用 dem。",
      "✗ Ich gebe dir es. → ✓ Ich gebe es dir.：两个都是代词时，第四格在前。",
      "✗ Ich schenke für meine Mutter Blumen. → ✓ Ich schenke meiner Mutter Blumen.：送给谁直接用第三格，不用 für。"
    ]
  },
  "genitive": {
    "intro": "说「谁的」有三种办法：人名加 -s、第二格、von + 第三格。口语里第二格少，常用 von。",
    "one": "阳性中性用 des，名词加 -(e)s；阴性和复数用 der。",
    "why": "第二格就是表示「谁的」的格，主人放在东西后面：das Auto des Vaters，跟汉语「父亲的车」顺序相反，像英语 the car of the father。人名加 -s 放前面，跟英语 Anna's car 一样，只是不加撇号。口语里第二格越来越少，用 von + 第三格就够；但信件、新闻、官方文件里常见，wegen、trotz 这些介词也要它。",
    "pic": "先指东西，再往后一指主人：das Auto … des Vaters，像汉语倒着说「车，父亲的」。",
    "pit": [
      "✗ Anna's Auto → ✓ Annas Auto：德语人名加 -s，一般不加撇号。",
      "✗ das Auto des Vater → ✓ das Auto des Vaters：阳性和中性的第二格，冠词变 des，名词本身也要加 -s。",
      "✗ die Farbe des Tür → ✓ die Farbe der Tür：阴性第二格用 der，名词不变。"
    ],
    "items": [
      {
        "head": "冠词：des 和 der",
        "body": "阳性、中性用 des，名词后面加 -s 或 -es；阴性和复数用 der，名词不变。mein、dein 这些也一样：meines、meiner。",
        "ex": [
          "das Auto meines Vaters|我父亲的车",
          "die Farbe der Tür|门的颜色",
          "der Name des Kindes|孩子的名字",
          "die Zimmer der Kinder|孩子们的房间"
        ],
        "table": [
          [
            "",
            "定冠词",
            "不定冠词",
            "例子"
          ],
          [
            "阳性",
            "des",
            "eines",
            "des Vaters"
          ],
          [
            "中性",
            "des",
            "eines",
            "des Kindes"
          ],
          [
            "阴性",
            "der",
            "einer",
            "der Mutter"
          ],
          [
            "复数",
            "der",
            "—",
            "der Kinder"
          ]
        ]
      },
      {
        "head": "加 -s 还是 -es",
        "body": "多音节的词一般加 -s：des Vaters、des Lehrers、des Autos。单音节的词常加 -es：des Mannes、des Tages。以 -s、-ß、-x、-z 结尾的基本都加 -es：des Hauses、des Fußes。",
        "ex": [
          "am Ende des Tages|一天结束的时候",
          "die Tür des Hauses|房子的门",
          "der Name des Lehrers|老师的名字"
        ],
        "exc": "有些阳性名词不加 -s，而是加 -(e)n：des Kunden、des Herrn（n 变化名词）。"
      },
      {
        "head": "人名：加 -s，放前面",
        "body": "人名直接加 -s，放在东西前面，不用冠词，也不加撇号。城市名、国家名也能这样用，但更常放后面：die Hauptstadt Deutschlands。",
        "ex": [
          "Annas Auto|安娜的车",
          "Peters Bruder|彼得的兄弟",
          "Deutschlands Hauptstadt|德国的首都"
        ],
        "exc": "名字以 -s、-x、-z 结尾时只加撇号：Klaus' Wohnung。口语更常说 die Wohnung von Klaus。"
      },
      {
        "head": "口语：von + 第三格",
        "body": "说话时第二格常显得太正式，用 von 加第三格就行。问「谁的」口语常说 Wem gehört …？",
        "ex": [
          "Das ist das Auto von meinem Vater.|这是我父亲的车。",
          "Kennst du die Freundin von Peter?|你认识彼得的女朋友吗？",
          "Wem gehört die Tasche?|这个包是谁的？"
        ]
      },
      {
        "head": "哪里会碰到第二格",
        "body": "信件、新闻、官方文件里常见；还有 wegen、trotz、während 这些介词后面，以及一些时间说法。",
        "ex": [
          "Wegen des Wetters bleiben wir zu Hause.|因为天气，我们待在家里。",
          "Anfang des Jahres ziehen wir um.|年初我们搬家。",
          "Ende des Monats bekomme ich mein Gehalt.|月底我领工资。"
        ],
        "exc": "口语里 wegen 后面也常听到第三格：wegen dem Wetter。写东西和考试还是用第二格。"
      }
    ]
  },
  "p4": {
    "one": "钟点用 um，日子用 am，月份季节用 im；去人那儿 zum，在 beim，从 vom。",
    "why": "am 是 an dem 的缩写，im 是 in dem 的缩写。一天是日历上的一格，时间贴在上面，用 an；一个月、一个季节是一大段，人在里面，用 in；钟点用 um，想成围着表盘上那个点。地点都分「去、在、从」三步，跟英语 to / at / from 的思路很像：人和店用 zu / bei / von，城市国家用 nach / in / aus，建筑和房间用 in / in / aus。还有两组本页没列：市场、聚会这类开阔的场合用 auf（auf den Markt / auf dem Markt / vom Markt），海边、湖边用 an（ans Meer / am Meer / vom Meer）。",
    "pic": "想象一本日历：哪一天是一个小格子，am 贴在格子上；一整个月是一大片，im 站在里面；钟点是表盘上的一个点，um 围着它转。",
    "pit": [
      "✗ in Montag → ✓ am Montag：星期、具体哪一天都用 am。",
      "✗ Ich fahre zu Berlin. → ✓ Ich fahre nach Berlin.：去城市、国家用 nach，zu 用在人和店。",
      "✗ Ich gehe heute in eine Party. → ✓ Ich gehe heute auf eine Party.：聚会、市场这类场合用 auf，不用 in。"
    ]
  },
  "p1": {
    "intro": "这七个后面不管什么情况都用第三格，最好整串背下来：aus – bei – mit – nach – seit – von – zu（再加 gegenüber 和 außer）。",
    "one": "aus bei mit nach seit von zu，后面永远第三格，跟动作方向无关。",
    "why": "第三格的基本意思是「在某处、跟着谁、从哪儿来」：静止的，或者从源头出发的。aus、von（从……来）、bei、mit（在……那里、和……一起）、seit（从那时起一直在）都是这个意思，所以一律第三格。zu 和 nach 虽然是「去」，但它们只指出终点、不说「进到里面去」，从古德语起就跟第三格，记成两个例外：zu 和 nach 是「去」，还是第三格。别拿双向介词「去哪里 = 第四格」那一套去套它们。顺口溜照样有用：aus-bei-mit-nach-seit-von-zu，念顺了就不会忘。",
    "pic": "把这七个想成一支小队，队服背后都印着大大的「3」。不管走到哪儿，衣服都不换。",
    "pit": [
      "✗ mit meinen Freund → ✓ mit meinem Freund：mit 后面是第三格，阳性要用 meinem。",
      "✗ Ich gehe zu die Arbeit. → ✓ Ich gehe zur Arbeit.：zu 接第三格，zu der 缩成 zur。",
      "✗ Ich wohne seit zwei Jahre hier. → ✓ Ich wohne seit zwei Jahren hier.：复数第三格名词要加 -n。"
    ]
  },
  "p2": {
    "intro": "五个：durch – für – gegen – ohne – um（再加 bis）。只有阳性看得出来：den / einen / meinen。",
    "one": "durch für gegen ohne um，后面永远第四格；阳性变 den、einen。",
    "why": "第四格的基本意思是「动作冲着它去、碰到它、穿过它」。durch（穿过）、um（绕着）、gegen（撞上、冲着）、für（冲着某人去：为了、给）都带着方向或目标，跟双向介词「去哪里用第四格」是同一个道理；bis（直到）也是一路走到终点。ohne 是例外，记住就行。这样三格介词、四格介词、双向介词其实是一条规律：第三格是位置和来源，第四格是方向和目标。英语也一样留着这一格：for me、without him，不说 for I。名词只有阳性会变，错了常听不出来，一碰到阳性名词或代词就露馅。",
    "pic": "按字母顺序念成一句口令：d-f-g-o-u，durch、für、gegen、ohne、um。第三格那串 aus-bei-mit-nach-seit-von-zu 也是按字母排的，两句口令一起背。",
    "pit": [
      "✗ für mir → ✓ für mich：für 接第四格，ich 的第四格是 mich。",
      "✗ ohne meinem Mann → ✓ ohne meinen Mann：ohne 永远第四格，阳性是 meinen。",
      "✗ Das ist für der Chef. → ✓ Das ist für den Chef.：阳性的 der 到了第四格要变 den。"
    ]
  },
  "p3": {
    "intro": "in、an、auf、über、unter、vor、hinter、neben、zwischen：问 Wo?（在哪里）用第三格，问 Wohin?（去哪里、放到哪里）用第四格。",
    "one": "待在一个地方用第三格，换到另一个地方用第四格。",
    "why": "第三格说「位置」，第四格说「方向、目标」。汉语靠换词：「在桌上」和「放到桌上」；英语也换词：in 和 into，on 和 onto。德语不换介词，换格。所以先问自己：东西有没有从一个地方到另一个地方去？有就是第四格。",
    "pic": "静止在盒子里 = 第三格；一支箭头飞进盒子 = 第四格。",
    "pit": [
      "✗ Ich gehe in der Küche. → ✓ Ich gehe in die Küche.：去厨房是换地方，用第四格。",
      "✗ Ich lege das Handy auf dem Tisch. → ✓ Ich lege das Handy auf den Tisch.：legen 是把东西放过去，是动作，用第四格。",
      "✗ Das Bild hängt an die Wand. → ✓ Das Bild hängt an der Wand.：这里的 hängen 是挂在那儿的状态，用第三格。"
    ]
  },
  "p5": {
    "intro": "这类搭配没有道理可讲，整块记。双向介词在这里大多跟第四格（auf、über 几乎都是）。更多在介词秘境里练。",
    "one": "动词、介词、格三样一起背：warten auf + 第四格。",
    "why": "这些搭配跟汉语、英语都对不上：汉语「等公交」不用介词，英语 wait for，德语却是 warten auf。但不全是乱的，有三条线索：① 介词常留着本义：Angst vor（东西挡在面前让人怕）、teilnehmen an（在场，第三格）、denken an、sich erinnern an（脑子朝它去，第四格）。② 搭配里 auf 和 über 几乎都接第四格；sich freuen auf 是盼着将来的事，sich freuen über 是为已经有的事高兴。③ 本来就是第三格的介词（mit、von、nach、zu、bei、aus）配动词也永远第三格，不用另记。剩下的整块记，背整句：Ich warte auf den Bus。",
    "pic": "动词和介词像拴在同一个钥匙圈上的两把钥匙，拿起一把，另一把就跟着出来。",
    "pit": [
      "✗ Ich warte für den Bus. → ✓ Ich warte auf den Bus.：这是英语 wait for 带来的错，德语用 auf。",
      "✗ Ich freue mich auf dem Wochenende. → ✓ Ich freue mich auf das Wochenende.：这类搭配里的 auf 接第四格。",
      "✗ Ich interessiere mich an Musik. → ✓ Ich interessiere mich für Musik.：sich interessieren 固定配 für。"
    ]
  },
  "p6": {
    "one": "wegen、trotz、während 后面用第二格：wegen des Regens。",
    "why": "这几个词多在书面语里出现，书面语爱用第二格；口语里 wegen 和 trotz 常换成第三格（wegen dem Regen），但写邮件、考试要用第二格。最好和连词成对记：wegen ↔ weil，trotz ↔ obwohl，während ↔ während。后面是一个名词就用介词，是一整句话就用连词。阳性和中性名词在第二格还要加 -s 或 -es。",
    "pic": "画两列：左边「介词 + 名词」wegen des Regens、trotz der Kälte、während der Arbeit；右边「连词 + 句子」weil es regnet、obwohl es kalt ist、während ich arbeite。同一行意思一样，只是后面接的东西不同。",
    "pit": [
      "✗ wegen des Regen → ✓ wegen des Regens：阳性、中性名词第二格要加 -s。",
      "✗ Wegen ich krank bin, komme ich nicht. → ✓ Weil ich krank bin, komme ich nicht.：wegen 是介词，后面接名词；接句子要用 weil。",
      "✗ Trotz es regnet, gehen wir raus. → ✓ Obwohl es regnet, gehen wir raus.：trotz 后面只能接名词，接句子用 obwohl。"
    ]
  },
  "nomPrep": {
    "intro": "报纸、公文、学术文章里常见的介词，大多接第二格。日常口语里很少用。",
    "one": "aufgrund、infolge 这类书面介词接第二格；没冠词时改用 von。",
    "why": "这些词很多是「介词 + 名词」长在一起的：auf + Grund 成了 aufgrund，mit + Hilfe 成了 mithilfe，in + Folge 成了 infolge，an + Hand 成了 anhand。里面藏着一个名词，后面跟的就是「谁的」，所以用第二格。在德国，Jobcenter、银行、德铁的通知里常能看到它们。",
    "pic": "把每个词拆开，里面都藏着一个名词：aufgrund 里有 Grund（原因），mithilfe 里有 Hilfe（帮助）。名词后面跟着「谁的」，就是第二格。",
    "pit": [
      "✗ aufgrund dem Wetter → ✓ aufgrund des Wetters：书面介词接第二格，不接第三格。",
      "✗ mithilfe Freunde → ✓ mithilfe von Freunden：没有冠词时第二格看不出来，改用 von + 第三格。",
      "✗ Aufgrund ich krank war, … → ✓ Weil ich krank war, … / Aufgrund meiner Krankheit …：介词后面只接名词，接句子要用 weil。"
    ],
    "items": [
      {
        "head": "先拆开看：里面藏着名词",
        "body": "认出里面的名词，意思就好猜了。",
        "ex": [
          "aufgrund des Wetters|由于天气",
          "mithilfe eines Wörterbuchs|借助一本词典"
        ],
        "exc": "mithilfe 也可以分开写：mit Hilfe。",
        "table": [
          [
            "介词",
            "里面的名词",
            "意思"
          ],
          [
            "aufgrund",
            "Grund",
            "由于"
          ],
          [
            "infolge",
            "Folge",
            "由于……的结果"
          ],
          [
            "angesichts",
            "Angesicht",
            "鉴于"
          ],
          [
            "mithilfe",
            "Hilfe",
            "借助"
          ],
          [
            "anhand",
            "Hand",
            "根据"
          ]
        ]
      },
      {
        "head": "说原因：aufgrund、infolge、angesichts",
        "body": "aufgrund 就是书面的 wegen。infolge 强调「……造成的后果」，后面多接事件，比如罢工、暴风雨、事故。angesichts 是「面对……这种情况」。",
        "ex": [
          "Aufgrund des Streiks fallen heute viele Züge aus.|由于罢工，今天很多火车取消。",
          "Infolge des Sturms ist der Strom ausgefallen.|暴风雨导致停电了。",
          "Angesichts der hohen Preise kaufen viele Leute weniger.|面对高物价，很多人买得少了。"
        ]
      },
      {
        "head": "说方法和根据：mithilfe、anhand",
        "body": "mithilfe：靠什么、靠谁帮忙做成。anhand：拿着材料、例子来看、来判断。公文和说明书里还有 mittels，意思和 mithilfe 一样，也接第二格。",
        "ex": [
          "Mithilfe einer App habe ich die Wohnung gefunden.|借助一个应用，我找到了房子。",
          "Anhand der Unterlagen prüfen wir Ihren Antrag.|我们根据材料审核您的申请。"
        ]
      },
      {
        "head": "说「关于」：bezüglich、hinsichtlich",
        "body": "公函、邮件里很常见。自己说话时一般用 wegen 或 zu 就够了。",
        "ex": [
          "Bezüglich Ihrer Anfrage melden wir uns morgen bei Ihnen.|关于您的询问，我们明天回复您。",
          "Hinsichtlich der Kosten gibt es noch Fragen.|关于费用还有一些问题。"
        ]
      },
      {
        "head": "没有冠词：换成 von",
        "body": "名词前面没有冠词、也没有形容词时，第二格看不出来，就用 von + 第三格。",
        "ex": [
          "aufgrund von Bauarbeiten|由于施工",
          "mithilfe von Freunden|在朋友的帮助下",
          "anhand von Beispielen|根据例子"
        ],
        "exc": "有形容词时可以直接用第二格：aufgrund starken Regens。"
      }
    ]
  },
  "hinHer": {
    "intro": "hin 和 her 看方向：朝说话人来，还是离开。口语里天天听到的 rein、raus 就是它们变来的。",
    "one": "her 是朝说话人过来，hin 是从说话人这边过去。",
    "why": "德语说移动时喜欢标清方向，中心点就是说话的人。汉语其实也一样：「进来 / 进去」「上来 / 上去」，her 就是「来」，hin 就是「去」。英语没这么整齐，多靠 come 和 go 区分。woher（从哪来）和 wohin（去哪儿）也是这个道理。",
    "pic": "你站在中间：her 是箭头朝你飞来（来），hin 是箭头从你身边飞走（去）。",
    "pit": [
      "✗ Komm hier! → ✓ Komm her!：hier 是「在这儿」，没有方向；叫人过来要用 her。",
      "✗ Komm hinein!（你在屋里叫人进来） → ✓ Komm herein!：人朝你这边来，用 her。",
      "✗ Woher gehst du? → ✓ Wohin gehst du?：woher 问从哪来，问去哪儿要用 wohin。"
    ],
    "items": [
      {
        "head": "基本：her 来，hin 去",
        "body": "跟 wo 连在一起就是两个问句：woher 从哪来，wohin 去哪儿。口语里常拆开说，把 her 和 hin 放到句尾。",
        "ex": [
          "Komm her!|过来！",
          "Woher kommst du?|你从哪来？",
          "Wo kommst du her?|你从哪来？",
          "Wo willst du hin?|你想去哪儿？"
        ]
      },
      {
        "head": "口语最常听到：rein、raus、runter",
        "body": "日常说话里最常用的是 rein、raus、rauf、runter、rüber。它们是 herein / hinein、heraus / hinaus 这些长词的缩写，来和去说成了同一个词，这时靠动词分：kommen 是来，gehen 是去。",
        "ex": [
          "Komm rein!|进来！",
          "Ich gehe kurz raus.|我出去一下。",
          "Kannst du runterkommen?|你能下来吗？",
          "Wir gehen rauf.|我们上去。"
        ]
      },
      {
        "head": "完整写法：herein、hinaus",
        "body": "her 和 hin 后面加上 ein、aus、auf 这些方向，就成了「进来 / 出去 / 上来 / 下去」。正式场合和书面上用这些完整的词。",
        "ex": [
          "Kommen Sie herein!|请进！",
          "Ich gehe kurz hinaus.|我出去一下。",
          "Kannst du mal herunterkommen?|你能下来一下吗？"
        ],
        "table": [
          [
            "方向",
            "her-（来）",
            "hin-（去）",
            "口语"
          ],
          [
            "进",
            "herein",
            "hinein",
            "rein"
          ],
          [
            "出",
            "heraus",
            "hinaus",
            "raus"
          ],
          [
            "上",
            "herauf",
            "hinauf",
            "rauf"
          ],
          [
            "下",
            "herunter",
            "hinunter",
            "runter"
          ],
          [
            "过",
            "herüber",
            "hinüber",
            "rüber"
          ]
        ]
      },
      {
        "head": "hierher、dorthin 和 hingehen",
        "body": "hin 和 her 还能跟地点词连在一起：hierher 到这儿来，dorthin 或 dahin 到那儿去。也能当可分动词的前缀：hingehen 去那儿，herkommen 过来。",
        "ex": [
          "Wie komme ich dorthin?|我怎么去那儿？",
          "Komm mal hierher!|到这儿来一下！",
          "Die Party ist am Samstag. Gehst du hin?|派对在周六，你去吗？"
        ]
      }
    ]
  },
  "v2": {
    "intro": "德语句子先看动词站在哪儿，这是最硬的一条规矩。",
    "one": "陈述句里，变位动词放在第二位。",
    "why": "德语把变位动词当成句子的轴心。第一位可以放主语、时间、地点，放什么都行，但动词不挪窝。英语能说 Today I work，德语句首放了 Heute，动词就得紧跟，主语只能挪到动词后面。汉语没有这个规矩，所以中国学生常把主语塞在动词前面。",
    "pic": "第二位是一把固定的椅子，只有变位动词能坐；第一位谁坐都行，其他人都往后排。",
    "pit": [
      "✗ Heute ich arbeite. → ✓ Heute arbeite ich.：Heute 已经占了第一位，动词必须是第二个。",
      "✗ Am Wochenende wir fahren nach Berlin. → ✓ Am Wochenende fahren wir nach Berlin.：am Wochenende 是一个成分，算第一位。",
      "✗ Wo du wohnst? → ✓ Wo wohnst du?：疑问词占第一位，动词紧跟。"
    ],
    "items": [
      {
        "head": "第二位 = 第二个成分",
        "body": "数的是成分，不是单词。am Wochenende、mein Bruder 都只算一个位置。第一位放了别的东西，主语就站到动词后面。",
        "ex": [
          "Ich arbeite heute.|我今天上班。",
          "Heute arbeite ich.|今天我上班。",
          "Am Wochenende fahren wir nach Berlin.|周末我们去柏林。",
          "Mein Bruder wohnt in München.|我哥哥住在慕尼黑。"
        ],
        "table": [
          [
            "第一位",
            "第二位",
            "其余"
          ],
          [
            "Ich",
            "arbeite",
            "heute."
          ],
          [
            "Heute",
            "arbeite",
            "ich."
          ],
          [
            "Am Wochenende",
            "fahren",
            "wir nach Berlin."
          ]
        ]
      },
      {
        "head": "W-问句：疑问词在第一位",
        "body": "wo、was、wann、wie 这些疑问词坐第一位，动词照样第二，主语在后面。",
        "ex": [
          "Wo wohnst du?|你住哪儿？",
          "Was machst du heute?|你今天干什么？",
          "Wann kommt der Bus?|公交车什么时候来？",
          "Wie heißen Sie?|您叫什么名字？"
        ]
      },
      {
        "head": "是非问句：动词放最前面",
        "body": "只问「是不是」、没有疑问词的时候，变位动词直接放第一位。",
        "ex": [
          "Hast du Zeit?|你有时间吗？",
          "Kommst du mit?|你一起来吗？",
          "Sprechen Sie Englisch?|您说英语吗？",
          "Ist das Ihr Platz?|这是您的座位吗？"
        ],
        "exc": "口语里也能用陈述句语序加上扬的语调来问，比如 Du kommst morgen?，多半带着惊讶或确认的口气。一般的问句还是动词放前面。"
      }
    ]
  },
  "klammer": {
    "intro": "动词一分为二的时候，句子就像被一对括号包住。",
    "one": "动词分两半时，变位的放第二位，另一半放句尾。",
    "why": "德语先用变位动词交代人称和时态，真正的动作（原形、过去分词、可分前缀）留到最后才说。英语 I can swim well，两个动词挨在一起；德语是 Ich kann gut schwimmen，中间的内容全夹在两半之间。所以听德语要耐心听到最后，关键的意思常在句尾。",
    "pic": "变位动词和句尾动词像一对括号，中间夹着所有内容。",
    "pit": [
      "✗ Ich kann schwimmen gut. → ✓ Ich kann gut schwimmen.：原形要放到句尾。",
      "✗ Ich habe gegessen eine Pizza. → ✓ Ich habe eine Pizza gegessen.：过去分词放句尾。",
      "✗ Der Zug kommt an um 8 Uhr. → ✓ Der Zug kommt um 8 Uhr an.：可分前缀跑到句尾。"
    ],
    "items": [
      {
        "head": "三种最常见的句框",
        "body": "情态动词 + 原形、haben/sein + 过去分词、可分动词：变位的那半在第二位，另一半在最后。",
        "ex": [
          "Ich muss heute lange arbeiten.|我今天得工作很久。",
          "Wir haben gestern Pizza gegessen.|我们昨天吃了披萨。",
          "Ich rufe dich morgen an.|我明天给你打电话。"
        ],
        "table": [
          [
            "类型",
            "第二位",
            "句尾"
          ],
          [
            "情态动词",
            "kann",
            "schwimmen"
          ],
          [
            "完成时",
            "habe",
            "gegessen"
          ],
          [
            "可分动词",
            "rufe",
            "an"
          ]
        ]
      },
      {
        "head": "句首换了，括号不变",
        "body": "第一位换成时间或别的成分，变位动词还在第二位，另一半还在句尾，主语挪到变位动词后面。",
        "ex": [
          "Morgen kann ich nicht kommen.|明天我来不了。",
          "Gestern habe ich meine Mutter angerufen.|昨天我给我妈打了电话。",
          "Am Montag fängt der Kurs an.|周一开课。"
        ]
      },
      {
        "head": "问句里也有句框",
        "body": "问句里变位动词跑到最前面或疑问词后面，句尾那半照样待在句尾。",
        "ex": [
          "Kannst du mir helfen?|你能帮我吗？",
          "Hast du schon gegessen?|你吃过了吗？",
          "Wann fährt der Zug ab?|火车几点开？"
        ],
        "exc": "比较用的 als … 常放在句尾动词后面，也就是括号外面：Ich habe mehr gegessen als du."
      }
    ]
  },
  "nicht": {
    "intro": "nicht 的位置不固定，但有规律。",
    "one": "否定整句，nicht 往后放；只否定一个词，就放那个词前面。",
    "why": "nicht 有两种用法。否定整句时，它尽量往后靠，但不出句框：停在句尾动词、形容词、地点、带介词的宾语前面。只想否定某一个词，就把 nicht 放在这个词前面，后面常跟 sondern 说出对的。汉语的「不」总在动词前，德语的 nicht 却常跑到宾语后面。",
    "pic": "nicht 一路往句尾走，碰到句尾动词、形容词或地点，就停在它们前面。",
    "pit": [
      "✗ Ich nicht komme. → ✓ Ich komme nicht.：nicht 不能放在变位动词前面。",
      "✗ Ich kann kommen nicht. → ✓ Ich kann nicht kommen.：nicht 要站在句尾原形前面。",
      "✗ Ich habe nicht Zeit. → ✓ Ich habe keine Zeit.：不带冠词的名词用 kein 否定。"
    ],
    "items": [
      {
        "head": "否定整句：放到最后",
        "body": "句子里没有句尾动词、形容词、地点时，nicht 直接放句末，宾语也在它前面。",
        "ex": [
          "Ich komme nicht.|我不来。",
          "Das weiß ich nicht.|这个我不知道。",
          "Ich sehe den Bus nicht.|我没看见公交车。"
        ]
      },
      {
        "head": "碰到这些，停在前面",
        "body": "nicht 往后走，走到下面这些词前面就停下。",
        "ex": [
          "Ich habe ihn nicht gesehen.|我没看见他。",
          "Er ruft heute nicht an.|他今天不打电话来。",
          "Das Essen ist nicht scharf.|这菜不辣。",
          "Wir fahren heute nicht nach Hause.|我们今天不回家。",
          "Ich warte nicht auf den Bus.|我不是在等公交车。",
          "Er kommt nicht oft zu spät.|他不常迟到。"
        ],
        "exc": "heute、morgen 这类时间词在 nicht 前面：Ich komme heute nicht.",
        "table": [
          [
            "停在……前面",
            "例子"
          ],
          [
            "句尾动词",
            "Ich kann nicht kommen."
          ],
          [
            "可分前缀",
            "Er ruft nicht an."
          ],
          [
            "形容词",
            "Das ist nicht teuer."
          ],
          [
            "地点、方向",
            "Er wohnt nicht in Berlin."
          ],
          [
            "带介词的宾语",
            "Ich warte nicht auf den Bus."
          ],
          [
            "gern、oft、immer",
            "Ich tanze nicht gern."
          ]
        ]
      },
      {
        "head": "只否定一个词：nicht … sondern",
        "body": "把 nicht 放在要否定的那个词前面，再用 sondern 说出对的。",
        "ex": [
          "Nicht ich, sondern mein Mann hat angerufen.|不是我，是我丈夫打的电话。",
          "Ich komme nicht heute, sondern morgen.|我不是今天来，是明天来。",
          "Das ist nicht mein Handy, sondern deins.|这不是我的手机，是你的。"
        ]
      }
    ]
  },
  "doch": {
    "intro": "德语有三个回答词，中文只有「对」和「不对」。",
    "one": "回答否定问句：肯定的答案用 doch，否定的答案用 nein。",
    "why": "德语的 ja 和 nein 回答的是事情本身，不是附和对方的话。中文说「对，我不来」，是在附和问句；德语要说 Nein, ich komme nicht。想推翻对方的否定，德语专门有个 doch。英语也说 No, I'm not coming，跟德语的 nein 一样，但英语没有 doch 这个词。",
    "pic": "doch 像一个弹簧：对方把话往「不」压下去，你用 doch 把它弹回「是」。",
    "pit": [
      "✗ Hast du keinen Hunger? – Ja, ich habe Hunger. → ✓ Doch, ich habe Hunger.：推翻否定要用 doch。",
      "✗ Kommst du nicht? – Ja, ich komme nicht. → ✓ Nein, ich komme nicht.：同意否定用 nein，不能照中文说「对」。",
      "✗ Bist du müde? – Doch. → ✓ Ja.：普通问句不用 doch。"
    ],
    "items": [
      {
        "head": "普通问句：ja 或 nein",
        "body": "问句里没有 nicht、kein，就正常用 ja 和 nein。",
        "ex": [
          "Bist du müde? – Ja, sehr.|你累吗？——累，很累。",
          "Hast du Zeit? – Nein, leider nicht.|你有时间吗？——没有，可惜没有。"
        ]
      },
      {
        "head": "否定问句：doch 或 nein",
        "body": "看你的回答是肯定还是否定：肯定用 doch，否定用 nein。",
        "ex": [
          "Hast du keinen Hunger? – Doch, ich habe Hunger.|你不饿吗？——饿，我挺饿的。",
          "Kommst du nicht mit? – Doch, ich komme mit.|你不一起来吗？——来，我一起来。",
          "Hast du keine Zeit? – Nein, heute nicht.|你没时间吗？——没有，今天没空。"
        ],
        "table": [
          [
            "问题",
            "肯定回答",
            "否定回答"
          ],
          [
            "Kommst du nicht?",
            "Doch, ich komme.",
            "Nein, ich komme nicht."
          ],
          [
            "Hast du keine Zeit?",
            "Doch, ich habe Zeit.",
            "Nein, ich habe keine Zeit."
          ]
        ]
      },
      {
        "head": "反驳否定的说法",
        "body": "别人说了一句否定的话，你不同意，也用 doch。",
        "ex": [
          "Du hast nicht angerufen. – Doch, ich habe angerufen!|你没打电话。——打了，我打过了！",
          "Das stimmt nicht. – Doch, das stimmt.|这不对。——对的，就是这样。"
        ]
      }
    ]
  },
  "conj": {
    "intro": "看到连接词，先问一句：它把动词放哪儿？",
    "one": "连词分三类：不占位、占第一位、把动词赶到句尾。",
    "why": "德语判断一个连接词，就看它对动词有什么影响。und、aber、oder、denn、sondern 只是把两句话接起来，不算位置。deshalb、trotzdem 这类是副词，自己占第一位，动词马上跟上。weil、dass、wenn 这类引出从句，变位动词跑到最后。汉语的「因为」「所以」不管语序，德语全看属于哪一类。",
    "pic": "und、aber 站在门外不进屋；deshalb 进屋坐第一把椅子；weil 把动词一路推到最里面的墙角。",
    "pit": [
      "✗ Ich bleibe zu Hause, weil ich bin krank. → ✓ …, weil ich krank bin.：weil 引出从句，动词放最后。",
      "✗ Ich bin krank, deshalb ich bleibe zu Hause. → ✓ …, deshalb bleibe ich zu Hause.：deshalb 占第一位，动词紧跟。",
      "✗ Ich komme nicht, denn ich keine Zeit habe. → ✓ …, denn ich habe keine Zeit.：denn 不改语序。"
    ],
    "items": [
      {
        "head": "三类一览",
        "table": [
          [
            "类型",
            "常见的词",
            "变位动词"
          ],
          [
            "不占位",
            "und, aber, oder, denn, sondern",
            "正常第二位"
          ],
          [
            "副词，占第一位",
            "deshalb, trotzdem, dann, sonst",
            "紧跟在它后面"
          ],
          [
            "从句连词",
            "weil, dass, wenn, ob, als, obwohl",
            "放句尾"
          ]
        ]
      },
      {
        "head": "第一类：und、aber、oder、denn",
        "body": "它们后面的句子照常排：主语、动词，跟没有连词一样。",
        "ex": [
          "Ich bin müde, aber ich gehe noch einkaufen.|我累了，但还要去买东西。",
          "Ich nehme den Bus, denn es regnet.|我坐公交，因为下雨了。",
          "Wir gehen ins Kino, oder wir bleiben zu Hause.|我们去看电影，或者待在家里。"
        ]
      },
      {
        "head": "第二类：deshalb、trotzdem",
        "body": "它们自己占第一位，变位动词紧跟，主语退到动词后面。",
        "ex": [
          "Es regnet, deshalb nehme ich den Bus.|下雨了，所以我坐公交。",
          "Ich bin müde, trotzdem gehe ich noch einkaufen.|我累了，但还是去买东西。"
        ]
      },
      {
        "head": "第三类：weil、dass、wenn",
        "body": "它们后面是从句，变位动词放到最后。",
        "ex": [
          "Ich nehme den Bus, weil es regnet.|我坐公交，因为下雨了。",
          "Ich glaube, dass er recht hat.|我觉得他说得对。",
          "Wenn ich Zeit habe, rufe ich dich an.|我有空就给你打电话。"
        ],
        "exc": "weil 和 denn 都是「因为」：weil 动词放最后，denn 不改语序。口语里常听到 weil 后面动词不放最后，考试和写作别这么用。"
      }
    ]
  },
  "subClause": {
    "intro": "从句是句子的零件，德语用动词的位置把它标出来。",
    "one": "从句里变位动词放最后；从句在前，主句动词紧跟逗号。",
    "why": "主句里动词站第二位，从句里动词退到最后，一听就知道哪句是主干、哪句是附带的。从句放在前面时，整个从句算主句的第一位，所以主句马上接动词，出现「动词，动词」挨着的样子。英语和汉语都没有这种变化，所以要靠多读例句养成习惯。",
    "pic": "从句像一节车厢，连词是车头，变位动词是车尾；整节车厢挂在主句前面，只算一个座位。",
    "pit": [
      "✗ Ich weiß, dass er ist krank. → ✓ Ich weiß, dass er krank ist.：从句里变位动词放最后。",
      "✗ Weil ich krank bin, ich bleibe zu Hause. → ✓ Weil ich krank bin, bleibe ich zu Hause.：从句占了第一位，主句动词紧跟。",
      "✗ Er sagt, dass er kann nicht kommen. → ✓ …, dass er nicht kommen kann.：有两个动词时，变位的排在最末。"
    ],
    "items": [
      {
        "head": "变位动词放最后",
        "body": "连词后面先放主语，再放其他内容，变位动词收尾。主句和从句之间用逗号隔开。",
        "ex": [
          "Ich bleibe zu Hause, weil ich krank bin.|我待在家，因为我病了。",
          "Ich glaube, dass der Laden heute zu ist.|我觉得这家店今天关门。",
          "Sag mir Bescheid, wenn du fertig bist.|你好了跟我说一声。"
        ]
      },
      {
        "head": "两个动词：变位的排最后",
        "body": "原形和过去分词在前，变位动词在最后。可分动词在从句里合起来写。",
        "ex": [
          "Er sagt, dass er heute nicht kommen kann.|他说他今天来不了。",
          "Ich bin müde, weil ich lange gearbeitet habe.|我累了，因为我工作了很久。",
          "Ruf mich an, wenn du ankommst.|你到了给我打电话。"
        ],
        "table": [
          [
            "主句",
            "从句"
          ],
          [
            "Ich kann kommen.",
            "…, dass ich kommen kann."
          ],
          [
            "Ich habe gearbeitet.",
            "…, weil ich gearbeitet habe."
          ],
          [
            "Er ruft an.",
            "…, wenn er anruft."
          ]
        ]
      },
      {
        "head": "从句放前面",
        "body": "整个从句算第一位，主句的变位动词紧跟在逗号后面，主语在动词后面。",
        "ex": [
          "Wenn ich Zeit habe, komme ich.|我有空就来。",
          "Weil es regnet, nehme ich den Bus.|因为下雨，我坐公交。",
          "Dass du kommst, freut mich.|你能来，我很高兴。"
        ]
      }
    ]
  },
  "particles": {
    "intro": "德国人说话离不开这几个小词，它们管的是口气。",
    "one": "语气词不改意思，只改口气：mal 变客气，denn 带好奇。",
    "why": "语气词管的是口气。去掉它们意思不变，但听起来生硬，像命令或审问。汉语的「吧」「呢」「嘛」作用很像：Komm mal! 像「来一下嘛」，Wo bist du denn? 像「你在哪儿呢」。它们不放句首，一般放在句子中间、动词后面。",
    "pic": "语气词像说话时的表情：话还是那句话，脸色不一样了。",
    "pit": [
      "✗ Mal komm! → ✓ Komm mal!：语气词不能放句首。",
      "生硬 Gib mir das Salz! → 自然 Gib mir mal das Salz.：语法没错，但不加 mal 听起来像在下命令。",
      "✗ Ja, das ist teuer.（想说「这可真贵」）→ ✓ Das ist ja teuer!：语气词 ja 放句中，放句首就成了回答「是的」。"
    ],
    "items": [
      {
        "head": "mal：客气一点",
        "body": "请人做事时加 mal，口气轻松，像「一下」。",
        "ex": [
          "Komm mal her!|过来一下。",
          "Kannst du mir mal kurz helfen?|你能帮我一下吗？",
          "Guck mal!|你看。"
        ]
      },
      {
        "head": "denn：问得有兴趣",
        "body": "只用在问句里，让问题听起来自然、带点好奇，不像审问。",
        "ex": [
          "Was ist denn los?|怎么了？",
          "Wo warst du denn?|你去哪儿了呀？",
          "Wie spät ist es denn?|现在几点了？"
        ],
        "exc": "denn 放在两句话中间是连词「因为」，那是另一回事。"
      },
      {
        "head": "ja：惊讶，或者「你也知道」",
        "body": "在陈述句里表示惊讶，或者说的是双方都知道的事。",
        "ex": [
          "Das ist ja teuer!|这可真贵！",
          "Du bist ja schon da!|你已经到啦！",
          "Ich habe ja keine Zeit.|我没时间嘛，你知道的。"
        ]
      },
      {
        "head": "doch：劝一劝、提醒一下",
        "body": "在命令句里是劝人「……嘛」；在陈述句里是「你明明知道」。常和 mal 一起用。",
        "ex": [
          "Komm doch mit!|一起来嘛。",
          "Setz dich doch!|坐呀。",
          "Das weißt du doch.|这你不是知道嘛。",
          "Komm doch mal vorbei!|有空来坐坐嘛。"
        ]
      }
    ]
  },
  "connAdv": {
    "intro": "这些词意思像连词，用法却是副词。",
    "one": "deshalb、trotzdem 放句首时自己占第一位，动词马上跟上。",
    "why": "deshalb、trotzdem 不是连词，是副词，和 heute、dann 一样算句子的一个成分。成分放在句首就占了第一位，变位动词得接着站第二位，主语退后。und、aber 只负责连接，不占位，区别就在这里。它们也可以不放句首，放在动词后面也行。",
    "pic": "deshalb 像 heute 一样坐上第一把椅子，主语只好让到动词后面去。",
    "pit": [
      "✗ Es regnet, deshalb ich bleibe zu Hause. → ✓ …, deshalb bleibe ich zu Hause.：deshalb 占第一位，动词紧跟。",
      "✗ Ich bin krank, trotzdem ich gehe zur Arbeit. → ✓ …, trotzdem gehe ich zur Arbeit.：trotzdem 也占第一位。",
      "✗ Es regnet, deshalb ich zu Hause bleibe. → ✓ …, deshalb bleibe ich zu Hause.：deshalb 不是从句连词，动词不放最后。"
    ],
    "items": [
      {
        "head": "常用的几个",
        "table": [
          [
            "副词",
            "意思"
          ],
          [
            "deshalb / deswegen",
            "所以"
          ],
          [
            "trotzdem",
            "还是，照样"
          ],
          [
            "dann",
            "然后"
          ],
          [
            "danach",
            "之后"
          ],
          [
            "sonst",
            "不然"
          ],
          [
            "außerdem",
            "另外"
          ]
        ]
      },
      {
        "head": "放句首：动词第二",
        "ex": [
          "Ich habe Hunger, deshalb koche ich jetzt.|我饿了，所以现在做饭。",
          "Das Wetter ist schlecht, trotzdem gehen wir spazieren.|天气不好，我们还是去散步。",
          "Beeil dich, sonst verpassen wir den Zug.|快点，不然赶不上火车了。",
          "Zuerst kaufe ich ein, dann koche ich.|我先买东西，然后做饭。"
        ]
      },
      {
        "head": "也可以放句子中间",
        "body": "主语在前、动词第二，这些副词放在动词后面，句子正常排。",
        "ex": [
          "Ich bleibe deshalb zu Hause.|所以我待在家。",
          "Er war krank und ist trotzdem gekommen.|他病了，还是来了。"
        ]
      },
      {
        "head": "和 weil、obwohl 比一比",
        "body": "意思相近，语序不同：weil、obwohl 是从句连词，动词放最后。",
        "ex": [
          "Es regnet, deshalb nehme ich den Bus.|下雨了，所以我坐公交。",
          "Weil es regnet, nehme ich den Bus.|因为下雨，我坐公交。",
          "Obwohl ich müde bin, gehe ich mit.|虽然我累，还是一起去。"
        ]
      }
    ]
  },
  "negAdv": {
    "intro": "「还没」和「不再」，一个看将来，一个看过去。",
    "one": "还没 = noch nicht，不再 = nicht mehr；名词前换成 noch kein、kein … mehr。",
    "why": "关键是时间的方向：noch nicht 是事情还没开始，以后可能会有；nicht mehr 是以前有，现在停了。这一点汉语分得也很清楚，难的是名词：德语名词前不用 nicht，要换成 kein，而 mehr 要挪到名词后面。",
    "pic": "一条时间线：noch nicht 站在开始之前等着，nicht mehr 站在结束之后回头看。",
    "pit": [
      "✗ Ich habe nicht mehr Geld.（想说没钱了）→ ✓ Ich habe kein Geld mehr.：名词前用 kein，mehr 放名词后面。",
      "✗ Ich habe noch nicht Kinder. → ✓ Ich habe noch keine Kinder.：不带冠词的名词用 kein 否定。",
      "✗ Er ist nicht noch da. → ✓ Er ist noch nicht da.：顺序固定，noch 在前。"
    ],
    "items": [
      {
        "head": "动词、形容词：noch nicht / nicht mehr",
        "body": "「从来没有过」是 noch nie。",
        "ex": [
          "Der Bus ist noch nicht da.|公交车还没来。",
          "Ich habe noch nicht gegessen.|我还没吃饭。",
          "Ich rauche nicht mehr.|我不抽烟了。",
          "Er wohnt nicht mehr hier.|他不住这儿了。",
          "Ich war noch nie in Berlin.|我从来没去过柏林。"
        ]
      },
      {
        "head": "名词前：noch kein / kein … mehr",
        "body": "kein 照常变词尾，mehr 放在名词后面。",
        "ex": [
          "Ich habe noch keine Wohnung.|我还没有房子。",
          "Wir haben keine Milch mehr.|我们没牛奶了。",
          "Es gibt keine Tickets mehr.|票卖完了。"
        ],
        "table": [
          [
            "意思",
            "一般",
            "名词前"
          ],
          [
            "还没",
            "noch nicht",
            "noch kein + 名词"
          ],
          [
            "不再",
            "nicht mehr",
            "kein + 名词 + mehr"
          ]
        ]
      },
      {
        "head": "回答 schon 和 noch 的问题",
        "body": "schon 的反面是 noch nicht；noch 的反面是 nicht mehr。",
        "ex": [
          "Bist du schon fertig? – Nein, noch nicht.|你好了吗？——还没。",
          "Hast du noch Hunger? – Nein, nicht mehr.|你还饿吗？——不饿了。"
        ],
        "exc": "immer noch 就是 noch，口气更重：Es regnet immer noch.（还在下雨。）"
      },
      {
        "head": "schon、erst 和 nur",
        "body": "schon 是「已经」：比你想的早、多。erst 是「才」：比你想的晚、少，事情还在往下走。nur 是「只」：就这么多，不管以后。汉语的「已经」「才」「只」正好一一对上。",
        "ex": [
          "Der Bus ist schon da.|公交车已经到了。",
          "Der Bus kommt erst um neun.|公交车九点才来。",
          "Ich bin erst seit einer Woche hier.|我才来了一个星期。",
          "Ich habe nur fünf Euro dabei.|我身上只带了五欧元。"
        ],
        "exc": "erst … dann 里的 erst 是「先」：Erst essen wir, dann gehen wir. 放在时间、数字前面的 erst 才是「才」。",
        "table": [
          [
            "词",
            "意思",
            "例子"
          ],
          [
            "schon",
            "已经",
            "Es ist schon zehn Uhr."
          ],
          [
            "erst",
            "才",
            "Es ist erst acht Uhr."
          ],
          [
            "nur",
            "只",
            "Ich habe nur fünf Euro."
          ]
        ]
      }
    ]
  },
  "alsWenn": {
    "intro": "中文都说「什么时候」「……的时候」，德语要分成 wann、als、wenn 三个词。",
    "one": "问时间用 wann；过去发生一次用 als；其余用 wenn。",
    "why": "als 讲的是过去某个具体时刻或一段时期，像给照片标上日期；过去反复发生的事不算，要用 wenn，常加 immer。wenn 讲的是「每当」或者「如果」，事情可以一再发生，也可以在将来。wann 是疑问词，只用来问「什么时候」，不当「……的时候」用。汉语都带个「时候」，英语都用 when，所以这三个词容易混。",
    "pic": "als 是一张老照片，只拍了一次；wenn 是每天都响的闹钟；wann 是一个问号，只在提问时出现。",
    "pit": [
      "✗ Wenn ich klein war, wohnte ich in Shanghai. → ✓ Als ich klein war, …：童年是过去的一段，用 als。",
      "✗ Wenn fährt der Bus? → ✓ Wann fährt der Bus?：问时间用疑问词 wann，wenn 不能用来提问。",
      "✗ Als ich Zeit hatte, besuchte ich immer meine Oma. → ✓ Wenn ich Zeit hatte, …：过去反复发生的事用 wenn。"
    ],
    "items": [
      {
        "head": "als：过去的一次或一段",
        "body": "als 是从句连词，变位动词放最后。wenn 也一样。",
        "ex": [
          "Als ich in Deutschland ankam, sprach ich kaum Deutsch.|我刚到德国时，几乎不会说德语。",
          "Als ich klein war, hatte ich einen Hund.|我小时候养过一只狗。",
          "Als er anrief, war ich gerade beim Arzt.|他打电话来时，我正在看医生。"
        ]
      },
      {
        "head": "wenn：反复、现在、将来",
        "ex": [
          "Wenn es regnet, nehme ich den Bus.|下雨的时候我坐公交。",
          "Wenn ich in Rente bin, reise ich viel.|等我退休了，我要多旅行。",
          "Immer wenn ich ihn besuchte, kochte seine Mutter.|每次我去看他，他妈妈都做饭。"
        ],
        "exc": "wenn 还有「如果」的意思：Wenn du Zeit hast, komm vorbei."
      },
      {
        "head": "一张表分清",
        "table": [
          [
            "时间",
            "一次",
            "多次"
          ],
          [
            "过去",
            "als",
            "(immer) wenn"
          ],
          [
            "现在、将来",
            "wenn",
            "wenn"
          ]
        ]
      },
      {
        "head": "wann：只用来问",
        "body": "wann 是疑问词，只用来问时间：可以直接问，也可以放进 Ich weiß nicht …、Weißt du … 这样的间接问句。说「……的时候」从来不用 wann。",
        "ex": [
          "Wann fährt der Bus?|公交车几点开？",
          "Wann hast du Zeit?|你什么时候有空？",
          "Ich weiß nicht, wann er kommt.|我不知道他什么时候来。",
          "Weißt du, wann der Laden aufmacht?|你知道这家店几点开门吗？"
        ],
        "exc": "不问「什么时候」，只问「来不来」，用 ob：Ich weiß nicht, ob er kommt."
      }
    ]
  },
  "nachdem": {
    "intro": "一个说之后，一个说之前，nachdem 还要管时态。",
    "one": "nachdem = 在……之后，bevor = 在……之前；nachdem 从句早一个时态。",
    "why": "nachdem 从句里的事一定先做完，德语用时态差把「已经完成」标出来：主句是现在时，从句用完成时；主句是过去时，从句用过去完成时。bevor 没有这个要求，两边时态可以一样。汉语靠「……以后」「先……再」表达，时态不变，所以中国学生常忘了往前退一步。",
    "pic": "nachdem 从句是一扇已经关上的门，门关了，主句的事才开始，所以它的时态要往回退一步。",
    "pit": [
      "✗ Nachdem ich esse, gehe ich spazieren. → ✓ Nachdem ich gegessen habe, gehe ich spazieren.：nachdem 从句要早一个时态。",
      "✗ Nachdem ich gegessen habe, ging ich spazieren. → ✓ Nachdem ich gegessen hatte, ging ich spazieren.：主句是过去时，从句用过去完成时。",
      "✗ Nach ich gegessen habe, … → ✓ Nachdem ich gegessen habe, …：nach 是介词，只能接名词：nach dem Essen。"
    ],
    "items": [
      {
        "head": "bevor：在……之前",
        "body": "从句连词，动词放最后。两边时态可以一样。",
        "ex": [
          "Bevor ich gehe, rufe ich dich an.|我走之前给你打电话。",
          "Wasch dir die Hände, bevor du isst.|吃饭前洗手。",
          "Bevor wir umgezogen sind, haben wir in Köln gewohnt.|搬家之前我们住在科隆。"
        ]
      },
      {
        "head": "nachdem：时态往前退一步",
        "ex": [
          "Nachdem ich gegessen habe, gehe ich spazieren.|吃完饭我去散步。",
          "Nachdem er angekommen war, rief er mich an.|他到了以后给我打了电话。",
          "Nachdem wir die Wohnung gefunden hatten, unterschrieben wir sofort den Vertrag.|找到房子以后，我们马上签了合同。"
        ],
        "exc": "口语里不少德国人不严格守这个时态差，考试和写作要守。",
        "table": [
          [
            "主句",
            "nachdem 从句"
          ],
          [
            "现在时：gehe",
            "完成时：gegessen habe"
          ],
          [
            "过去时：ging",
            "过去完成时：gegessen hatte"
          ]
        ]
      },
      {
        "head": "更短的说法：vor、nach + 名词",
        "body": "后面只跟名词时，用介词 vor、nach，接第三格。",
        "ex": [
          "Vor dem Essen wasche ich mir die Hände.|饭前我洗手。",
          "Nach der Arbeit gehe ich einkaufen.|下班后我去买东西。"
        ]
      }
    ]
  },
  "indirect": {
    "intro": "把问题装进另一句话里，客气，也更常用。",
    "one": "间接问句是从句，动词放最后；没有疑问词就用 ob。",
    "why": "把一个问题放进 Weißt du …、Können Sie mir sagen … 这样的句子里，它就成了从句，变位动词按从句规矩放最后。W-词直接当连词用；只问「是不是」的问题没有现成的连词，德语就加一个 ob，意思是「是否」。英语用 if 或 whether，汉语用「……不……」或「是不是」。",
    "pic": "直接问句像一个举起来的问号；放进 Weißt du … 的口袋里，动词就沉到口袋底。",
    "pit": [
      "✗ Weißt du, wo ist der Bahnhof? → ✓ Weißt du, wo der Bahnhof ist?：间接问句是从句，动词放最后。",
      "✗ Ich weiß nicht, wenn er kommt. → ✓ Ich weiß nicht, ob er kommt.：「是不是」用 ob，wenn 是「如果」或「……的时候」。",
      "✗ Ich frage ihn, dass er Zeit hat. → ✓ Ich frage ihn, ob er Zeit hat.：问句不用 dass。"
    ],
    "items": [
      {
        "head": "有疑问词：照用，动词放最后",
        "ex": [
          "Können Sie mir sagen, wo die Toilette ist?|您能告诉我厕所在哪儿吗？",
          "Ich weiß nicht, wann der Termin ist.|我不知道预约是什么时候。",
          "Weißt du, wie viel das kostet?|你知道这个多少钱吗？"
        ],
        "table": [
          [
            "直接问",
            "间接问"
          ],
          [
            "Wo ist der Bahnhof?",
            "…, wo der Bahnhof ist."
          ],
          [
            "Wann kommt der Bus?",
            "…, wann der Bus kommt."
          ],
          [
            "Was kostet das?",
            "…, was das kostet."
          ]
        ]
      },
      {
        "head": "没有疑问词：用 ob",
        "ex": [
          "Ich weiß nicht, ob er heute kommt.|我不知道他今天来不来。",
          "Können Sie mir sagen, ob dieser Zug nach Hamburg fährt?|您能告诉我这趟车去不去汉堡吗？",
          "Ich frage mal, ob noch ein Tisch frei ist.|我去问问还有没有空桌。"
        ]
      },
      {
        "head": "动词多的时候",
        "body": "变位动词还是排在最后。",
        "ex": [
          "Weißt du, ob er schon angerufen hat?|你知道他打过电话没有？",
          "Ich weiß nicht, ob ich morgen kommen kann.|我不知道明天能不能来。"
        ],
        "exc": "主句是问句（Weißt du …?）句末用问号；主句是陈述句（Ich weiß nicht …）句末用句号。"
      }
    ]
  },
  "mittelfeld": {
    "intro": "句框中间东西多了，也有个大致的先后。",
    "one": "句子中间大致按「时间、原因、方式、地点」排，口诀 te-ka-mo-lo。",
    "why": "德语句框中间的成分常按 temporal、kausal、modal、lokal 排，就是什么时候、为什么、怎么样、在哪里。越靠后的越贴近动词，地点和方向常和动词连在一起，所以挨着句尾。汉语也说「我明天坐车去柏林」，时间在前，很像；英语是地点在前、时间在后，别照英语排。这是倾向，不是铁律。",
    "pic": "句子中间像排队上车：时间站在最前面，地点离车门（句尾动词）最近。",
    "pit": [
      "✗ Ich fahre nach Berlin morgen. → ✓ Ich fahre morgen nach Berlin.：时间在地点前，别照英语排。",
      "生硬 Ich bin mit dem Bus heute gekommen. → 自然 Ich bin heute mit dem Bus gekommen.：语法上能说（重音落在 heute 上），平常时间放在方式前面。",
      "✗ Ich gebe morgen es dir. → ✓ Ich gebe es dir morgen.：代词宾语紧跟动词，排在时间前面。"
    ],
    "items": [
      {
        "head": "te-ka-mo-lo",
        "ex": [
          "Ich fahre heute mit dem Bus zur Arbeit.|我今天坐公交上班。",
          "Wir sind am Samstag wegen des Wetters zu Hause geblieben.|周六因为天气我们待在家里。",
          "Er geht jeden Morgen zu Fuß zum Bäcker.|他每天早上走路去面包店。"
        ],
        "exc": "想强调的成分可以往后挪，越靠近句尾越显眼。",
        "table": [
          [
            "时间",
            "原因",
            "方式",
            "地点"
          ],
          [
            "heute",
            "wegen des Regens",
            "mit dem Bus",
            "zur Arbeit"
          ]
        ]
      },
      {
        "head": "代词排最前面",
        "body": "mich、dir、es 这些人称代词紧跟变位动词，排在时间等成分前面。",
        "ex": [
          "Ich rufe dich morgen an.|我明天给你打电话。",
          "Ich habe es ihm gestern gegeben.|我昨天把它给他了。",
          "Kannst du mich heute Abend abholen?|你今晚能来接我吗？"
        ]
      },
      {
        "head": "放到句首强调",
        "body": "想强调哪个成分，就放第一位，剩下的照样排。",
        "ex": [
          "Morgen fahre ich mit dem Zug nach Berlin.|明天我坐火车去柏林。",
          "Wegen der Baustelle komme ich heute später.|因为施工，我今天晚点到。"
        ]
      }
    ]
  },
  "dblConj": {
    "intro": "这些连词成对出现，前一半先打招呼，后一半收尾。",
    "one": "成对连词要原样配对，不能拆开乱拼。",
    "why": "这些连词把两样东西并排摆：要么这个要么那个、两个都不、两个都是。前一半先告诉听的人「后面还有一样」，像汉语的「既……又……」「越……越……」。大多数时候连的是两个词或短语，不碰语序。最要小心的是 je … desto：je 那半是从句，动词放最后；desto 那半后面紧跟动词。",
    "pic": "成对连词像一双筷子，一根配一根；拿 weder 配 oder，就夹不起来。",
    "pit": [
      "✗ Ich trinke weder Kaffee oder Tee. → ✓ Ich trinke weder Kaffee noch Tee.：weder 只能配 noch。",
      "✗ Je mehr ich lerne, desto ich verstehe besser. → ✓ Je mehr ich lerne, desto besser verstehe ich.：desto + 比较级后面紧跟动词。",
      "✗ Ich trinke weder Kaffee noch keinen Tee. → ✓ Ich trinke weder Kaffee noch Tee.：weder … noch 已经是否定，不再加 kein 或 nicht。"
    ],
    "items": [
      {
        "head": "四对常用的",
        "ex": [
          "Wir können entweder heute oder morgen kommen.|我们可以今天或者明天来。",
          "Ich trinke weder Kaffee noch Tee.|我既不喝咖啡也不喝茶。",
          "Sie spricht sowohl Deutsch als auch Englisch.|她德语英语都会说。",
          "Das ist nicht nur billig, sondern auch gut.|这不但便宜，而且好。"
        ],
        "table": [
          [
            "连词",
            "意思"
          ],
          [
            "entweder … oder",
            "要么……要么"
          ],
          [
            "weder … noch",
            "既不……也不"
          ],
          [
            "sowohl … als auch",
            "既……又"
          ],
          [
            "nicht nur … sondern auch",
            "不但……而且"
          ]
        ]
      },
      {
        "head": "连两个整句",
        "body": "entweder 放句首时可以不占位（Entweder du kommst …），也可以占第一位（Entweder kommst du …）。oder 不占位。",
        "ex": [
          "Entweder du kommst mit, oder du bleibst hier.|要么你一起来，要么你留在这儿。",
          "Er hat weder angerufen noch geschrieben.|他既没打电话，也没写信。"
        ]
      },
      {
        "head": "je … desto：越……越",
        "body": "je + 比较级开一个从句，动词放最后；desto + 比较级占第一位，动词紧跟。",
        "ex": [
          "Je früher, desto besser.|越早越好。",
          "Je mehr ich übe, desto besser spreche ich.|我练得越多，说得越好。",
          "Je älter er wird, desto ruhiger wird er.|他年纪越大越安静。"
        ],
        "exc": "desto 也可以换成 umso：Je mehr, umso besser.",
        "table": [
          [
            "前半句",
            "后半句"
          ],
          [
            "je + 比较级 … 动词",
            "desto + 比较级 + 动词 …"
          ]
        ]
      }
    ]
  },
  "tempClause": {
    "intro": "三个时间连词，都引出从句，动词放最后。",
    "one": "während 是同时，seit 是从过去到现在（用现在时），bis 是直到。",
    "why": "这三个词引出从句，变位动词放最后。最容易错的是 seit：德语觉得事情还在继续，就用现在时；英语要用完成时 I have lived，别照英语套。汉语说「我在德国住了三年了」，没有时态问题，但中国学生学过英语，常把完成时带进来。während、seit 和 bis 也能当介词，后面只接名词。",
    "pic": "一条时间轴：während 是两条并排的线，seit 是从过去某点拉到现在的箭头，bis 是一路走到终点线。",
    "pit": [
      "✗ Ich habe seit drei Jahren hier gewohnt. → ✓ Ich wohne seit drei Jahren hier.：事情还在继续，用现在时。",
      "✗ Während ich koche, er hört Musik. → ✓ Während ich koche, hört er Musik.：从句在前，主句动词紧跟。",
      "✗ Warte, bis ich bin fertig. → ✓ Warte, bis ich fertig bin.：bis 引出从句，动词放最后。"
    ],
    "items": [
      {
        "head": "三个词一览",
        "table": [
          [
            "连词",
            "意思",
            "时态"
          ],
          [
            "während",
            "……的时候（同时）",
            "两边一样"
          ],
          [
            "seit / seitdem",
            "自从……以来",
            "还在继续用现在时"
          ],
          [
            "bis",
            "直到……为止",
            "常用现在时"
          ]
        ]
      },
      {
        "head": "während：同时进行",
        "ex": [
          "Während ich koche, hört er Musik.|我做饭的时候，他在听音乐。",
          "Während du telefonierst, räume ich auf.|你打电话的时候，我来收拾。"
        ],
        "exc": "während 也是介词，接第二格：während des Urlaubs。"
      },
      {
        "head": "seit：一直到现在",
        "body": "从过去开始、现在还在的事，用现在时。seit 和 seitdem 当连词意思一样。",
        "ex": [
          "Seit ich in Berlin wohne, fahre ich viel Fahrrad.|自从住在柏林，我常骑自行车。",
          "Seit er den neuen Job hat, ist er viel ruhiger.|他换了新工作以后，安静多了。",
          "Ich lerne seit zwei Jahren Deutsch.|我学德语两年了。"
        ]
      },
      {
        "head": "bis：直到",
        "ex": [
          "Warte hier, bis ich zurück bin.|在这儿等我回来。",
          "Ich bleibe, bis der Film zu Ende ist.|我待到电影结束。",
          "Es dauert noch eine Woche, bis der Handwerker kommt.|还得等一个星期修理工才来。"
        ]
      }
    ]
  },
  "longAttr": {
    "intro": "冠词后面迟迟不出现名词？中间多半是一长串定语。",
    "one": "冠词和名词中间夹一长串，先找名词，再看紧挨它的分词。",
    "why": "德语可以把关系从句压缩成形容词，放在名词前面：der Brief, den er geschrieben hat 变成 der von ihm geschriebene Brief。汉语本来就这么说：「他写的信」，修饰语全放在名词前，所以中国人其实不难理解。现在分词（-end）表示主动、正在进行；过去分词表示被动或已经完成。",
    "pic": "像汉语的「他昨天在车站写的那封信」：一长串修饰堆在名词前面，最贴近名词的那个词最要紧。",
    "pit": [
      "✗ der geschriebene von ihm Brief → ✓ der von ihm geschriebene Brief：分词总是紧挨着名词。",
      "✗ der schlafend Hund → ✓ der schlafende Hund：分词当定语要加形容词词尾。",
      "✗ der lange gearbeitete Mann → ✓ der Mann, der lange gearbeitet hat：用 haben 的不及物动词，过去分词一般不能当定语。"
    ],
    "items": [
      {
        "head": "从关系从句压出来",
        "body": "去掉关系代词和变位动词，分词加上形容词词尾，挪到名词前面。",
        "ex": [
          "Der von ihm geschriebene Brief liegt auf dem Tisch.|他写的那封信在桌上。",
          "Die im Garten spielenden Kinder sind sehr laut.|在花园里玩的孩子们很吵。",
          "Der gerade angekommene Zug endet hier.|刚到站的这趟车终点就是这儿。"
        ],
        "table": [
          [
            "关系从句",
            "长定语"
          ],
          [
            "der Brief, den er geschrieben hat",
            "der von ihm geschriebene Brief"
          ],
          [
            "die Kinder, die im Garten spielen",
            "die im Garten spielenden Kinder"
          ],
          [
            "der Zug, der gerade angekommen ist",
            "der gerade angekommene Zug"
          ]
        ]
      },
      {
        "head": "怎么读",
        "body": "一，看到冠词；二，往后跳，找到名词；三，看紧挨名词的分词；四，再回头读中间的补充。",
        "ex": [
          "Die seit Jahren steigenden Mieten sind ein großes Problem.|多年来不断上涨的房租是个大问题。",
          "Bitte füllen Sie das beiliegende Formular aus.|请填写附上的表格。",
          "Das von der Stadt geplante Projekt kostet viel Geld.|市政府计划的这个项目花费很大。"
        ]
      },
      {
        "head": "-end 还是 ge-…-t",
        "ex": [
          "Die wartenden Kunden werden ungeduldig.|等着的顾客开始不耐烦了。",
          "Das reparierte Auto steht vor der Werkstatt.|修好的车停在修车厂门口。"
        ],
        "exc": "用 haben 构成完成时的不及物动词（arbeiten、schlafen）的过去分词一般不能当定语。",
        "table": [
          [
            "分词",
            "意思",
            "例子"
          ],
          [
            "现在分词 -end",
            "主动，正在",
            "die wartenden Kunden"
          ],
          [
            "过去分词",
            "被动或已完成",
            "das reparierte Auto"
          ]
        ]
      }
    ]
  },
  "b2Conj": {
    "intro": "几个书面里常见的从句连词，看懂了读信、读合同都轻松些。",
    "one": "sofern 是「只要」，soweit 是「就……而言」，indem 是「通过……」。",
    "why": "这几个都是从句连词，变位动词放最后。indem 回答「怎么做到的」，从句是方法，主句是结果，两边通常是同一个主语。sofern 比 wenn 正式，带「前提是」的意思，合同和通知里很常见。soweit 讲范围，最常见的是 Soweit ich weiß。",
    "pic": "indem 是一条通道：从句是你走的路，主句是走到的地方。",
    "pit": [
      "✗ Ich lerne Deutsch, indem ich spreche viel. → ✓ …, indem ich viel spreche.：indem 引出从句，动词放最后。",
      "✗ Ich lerne Deutsch, in dem ich viel spreche. → ✓ …, indem ich viel spreche.：连词 indem 连写；in dem 是「在那个……里」。",
      "✗ So weit ich weiß, … → ✓ Soweit ich weiß, …：当连词用时 soweit 连写。"
    ],
    "items": [
      {
        "head": "indem：用什么办法",
        "ex": [
          "Man lernt eine Sprache, indem man viel spricht.|多开口说，才能学会一门语言。",
          "Sie können Geld sparen, indem Sie online buchen.|您在网上预订可以省钱。",
          "Er hat das Problem gelöst, indem er den Vermieter angerufen hat.|他给房东打了个电话，把问题解决了。"
        ],
        "exc": "同样的意思也可以说 dadurch, dass …：Ich spare Geld dadurch, dass ich mit dem Rad fahre."
      },
      {
        "head": "sofern：前提是",
        "ex": [
          "Sofern nichts dazwischenkommt, sind wir um acht da.|只要没什么意外，我们八点到。",
          "Sie bekommen das Geld zurück, sofern Sie die Quittung haben.|只要您有收据，就能退钱。"
        ]
      },
      {
        "head": "soweit：就……而言",
        "ex": [
          "Soweit ich weiß, ist die Praxis heute geschlossen.|据我所知，诊所今天不开门。",
          "Soweit ich mich erinnere, war das im Mai.|我记得是在五月。"
        ]
      },
      {
        "head": "wohingegen：而（对比）",
        "body": "把两件相反的事摆在一起。口语里更常用 während 表示这种对比。",
        "ex": [
          "Mein Mann trinkt gern Kaffee, wohingegen ich lieber Tee trinke.|我丈夫爱喝咖啡，而我更喜欢喝茶。",
          "Er arbeitet gern im Büro, während sie lieber von zu Hause arbeitet.|他喜欢在办公室上班，而她更喜欢在家办公。"
        ]
      }
    ]
  },
  "concess": {
    "intro": "先承认一点，再说自己的重点，德语有几种搭法。",
    "one": "zwar 先承认，aber 再转折；zwar 后面不接 sondern。",
    "why": "让步就是「我承认……，但是……」。zwar 是副词，可以放句中，也可以放句首占第一位，后半句用 aber 接。einerseits … andererseits 把两面摆出来，两个都是副词，放句首时动词紧跟。这和汉语的「虽然……但是」一样要配对，不同的是 zwar 不把动词赶到句尾，它不是 obwohl 那样的从句连词。",
    "pic": "zwar … aber 像先退一步再往前走两步：先让对方一点，再说自己的重点。",
    "pit": [
      "✗ Die Wohnung ist zwar klein, sondern gemütlich. → ✓ …, aber gemütlich.：sondern 只用在前面有否定、要纠正的时候。",
      "✗ Zwar die Wohnung ist klein, … → ✓ Zwar ist die Wohnung klein, …：zwar 放句首占第一位，动词紧跟。",
      "✗ Einerseits ich verdiene gut, … → ✓ Einerseits verdiene ich gut, …：einerseits 也占第一位。"
    ],
    "items": [
      {
        "head": "zwar … aber",
        "body": "zwar 常放在动词后面；放句首时自己占第一位。aber 不占位。",
        "ex": [
          "Die Wohnung ist zwar klein, aber gemütlich.|房子虽然小，但很舒服。",
          "Zwar ist der Kurs teuer, aber er lohnt sich.|课虽然贵，但值得。",
          "Ich habe zwar wenig Zeit, aber ich helfe dir.|我虽然时间不多，但会帮你。"
        ]
      },
      {
        "head": "einerseits … andererseits",
        "body": "把一件事的两面摆出来比。",
        "ex": [
          "Einerseits verdiene ich hier gut, andererseits vermisse ich meine Familie.|一方面我在这儿挣得不错，另一方面我想家人。",
          "Einerseits ist die Stadt teuer, andererseits gibt es viele Jobs.|一方面这城市物价高，另一方面工作机会多。"
        ]
      },
      {
        "head": "和 obwohl、trotzdem、wenngleich 比一比",
        "body": "意思相近，语序不同。wenngleich 比 obwohl 书面。",
        "ex": [
          "Obwohl die Wohnung klein ist, fühlen wir uns wohl.|虽然房子小，我们住得很舒服。",
          "Die Wohnung ist klein, trotzdem fühlen wir uns wohl.|房子小，可我们住得很舒服。",
          "Wenngleich die Miete hoch ist, bleiben wir in der Wohnung.|尽管房租高，我们还是住在这套房子里。"
        ],
        "table": [
          [
            "词",
            "类型",
            "变位动词"
          ],
          [
            "zwar … aber",
            "副词 + 连词",
            "正常语序"
          ],
          [
            "trotzdem",
            "副词",
            "紧跟在它后面"
          ],
          [
            "obwohl",
            "从句连词",
            "放句尾"
          ],
          [
            "wenngleich",
            "从句连词（书面）",
            "放句尾"
          ]
        ]
      }
    ]
  },
  "articleUse": {
    "intro": "汉语没有冠词，所以中国学生最常问：这里要不要冠词，用哪个？先记下面五条最常用的。",
    "one": "第一次提到用 ein，双方都知道的用 der，职业和不可数的东西不用冠词。",
    "why": "ein 是「一个」，对方还不知道是哪个；der 是「就是那个」，说的人和听的人都知道指谁。英语的 a 和 the 也是这么分的，懂英语的可以直接借过来。说职业、国籍时，德语把这个词当成身份标签直接放，不加冠词，这点和英语不同（英语说 I am a teacher）。水、咖啡、时间这类东西没法一个一个数，所以也不用「一个」。",
    "pic": "ein 像把一样新东西第一次放上桌，der 像指着桌上大家都看见的那一个。",
    "pit": [
      "✗ Ich bin ein Student. → ✓ Ich bin Student.：说职业、身份，名词前面不加冠词。",
      "✗ Ich habe Auto. → ✓ Ich habe ein Auto.：能数的东西，单数时前面要有冠词。",
      "✗ Hast du eine Zeit? → ✓ Hast du Zeit?：时间不可数，不能说「一个时间」。"
    ],
    "items": [
      {
        "head": "第一次提到用 ein，再提到用 der",
        "body": "新东西刚出场，对方还不知道是哪个，用 ein。说过一次以后，对方知道了，再说就用 der、die、das。",
        "ex": [
          "Ich habe eine Wohnung. Die Wohnung ist klein.|我有一套房子。房子很小。",
          "Da ist ein Café. Das Café ist neu.|那儿有家咖啡馆。这家是新开的。",
          "Ich habe gestern einen Film gesehen. Der Film war gut.|我昨天看了一部电影。电影不错。"
        ],
        "table": [
          [
            "情况",
            "用什么",
            "例子"
          ],
          [
            "第一次提到",
            "ein",
            "eine Wohnung"
          ],
          [
            "已经知道是哪个",
            "der / die / das",
            "die Wohnung"
          ],
          [
            "职业、国籍",
            "不用",
            "Ich bin Lehrerin."
          ],
          [
            "不可数、泛指复数",
            "不用",
            "Kaffee, Zeit, Kinder"
          ]
        ]
      },
      {
        "head": "双方都知道是哪个，用 der",
        "body": "眼前的东西、只有一个的东西、大家都知道的那个地方，第一次说就用 der、die、das。",
        "ex": [
          "Mach bitte die Tür zu.|请把门关上。",
          "Wo ist der Bahnhof?|火车站在哪儿？",
          "Die Sonne scheint.|出太阳了。"
        ]
      },
      {
        "head": "职业、国籍、身份：不用冠词",
        "body": "在 sein、werden 后面，或者 als 后面，说「你是干什么的、哪国人」，名词直接放，前面什么都不加。",
        "ex": [
          "Ich bin Lehrerin.|我是老师。",
          "Er ist Chinese.|他是中国人。",
          "Sie wird Ärztin.|她要当医生了。",
          "Sie arbeitet als Verkäuferin.|她在当售货员。"
        ],
        "exc": "前面有形容词就要加 ein：Er ist ein guter Koch.（他是个好厨师。）"
      },
      {
        "head": "不可数的东西、泛指的复数：不用冠词",
        "body": "水、钱、时间、牛奶这类没法一个一个数的东西，还有泛指「一类东西」的复数，都不用冠词。要否定就用 kein。指具体的那一份，还是用 der：Der Kaffee ist kalt.（这咖啡凉了。）",
        "ex": [
          "Ich trinke Kaffee.|我喝咖啡。",
          "Hast du Zeit?|你有时间吗？",
          "Ich habe leider keine Zeit.|我可惜没时间。",
          "Kinder spielen gern.|小孩都爱玩。"
        ],
        "exc": "在咖啡馆点单时是「一杯」，可以数：Ich nehme einen Kaffee.（我要一杯咖啡。）"
      },
      {
        "head": "城市、国家：一般不用冠词",
        "body": "大多数城市和国家直接用名字。少数国家带冠词，比如 die Schweiz、die Türkei、die USA，这几个要连冠词一起记。",
        "ex": [
          "Ich wohne in Berlin.|我住在柏林。",
          "Ich komme aus China.|我从中国来。",
          "Er fährt in die Schweiz.|他去瑞士。",
          "Sie kommt aus der Türkei.|她是从土耳其来的。"
        ]
      }
    ]
  },
  "numbers": {
    "intro": "看价格、记电话、约时间都离不开数字。德语有两处和汉语想法不一样，这页专门讲。",
    "one": "21 到 99 先说个位：einundzwanzig；halb acht 是七点半。",
    "why": "德语的两位数先说个位，再用 und 连上十位：dreiundvierzig 就是「三和四十」。汉语和英语都是十位在前，所以听德语数字要在脑子里倒过来拼。halb acht 是「八点这个钟头已经走了一半」，所以是七点半；英式英语的 half eight 是八点半，正好相反，别混。车站、预约、通知里一般用 24 小时制，直接念数字，不容易出错。",
    "pic": "halb acht：时针正从 7 往 8 走，刚走到一半。读 43 像先看右边再看左边：先 drei，再 vierzig。",
    "pit": [
      "✗ 把 halb acht 当成 8:30 → ✓ halb acht = 7:30：halb 是「往八点走了一半」。",
      "✗ zwanzigeins → ✓ einundzwanzig：个位在前，中间加 und，连成一个词。",
      "✗ Ich habe zwei Uhr gewartet. → ✓ Ich habe zwei Stunden gewartet.：Uhr 是几点钟，Stunde 是多少个小时。"
    ],
    "items": [
      {
        "head": "0–20：先背熟",
        "body": "0 到 12 要单独背。13 到 19 是「个位 + zehn」。注意 sechzehn 去掉了 sechs 的 s，siebzehn 去掉了 sieben 的 en。",
        "ex": [
          "Ich habe zwei Kinder.|我有两个孩子。",
          "Der Bus kommt in zwölf Minuten.|公交车十二分钟后到。"
        ],
        "table": [
          [
            "数字",
            "德语",
            "数字",
            "德语"
          ],
          [
            "0",
            "null",
            "11",
            "elf"
          ],
          [
            "1",
            "eins",
            "12",
            "zwölf"
          ],
          [
            "2",
            "zwei",
            "13",
            "dreizehn"
          ],
          [
            "3",
            "drei",
            "14",
            "vierzehn"
          ],
          [
            "4",
            "vier",
            "15",
            "fünfzehn"
          ],
          [
            "5",
            "fünf",
            "16",
            "sechzehn"
          ],
          [
            "6",
            "sechs",
            "17",
            "siebzehn"
          ],
          [
            "7",
            "sieben",
            "18",
            "achtzehn"
          ],
          [
            "8",
            "acht",
            "19",
            "neunzehn"
          ],
          [
            "9",
            "neun",
            "20",
            "zwanzig"
          ],
          [
            "10",
            "zehn",
            "–",
            "–"
          ]
        ]
      },
      {
        "head": "21–99：个位在前，用 und 连",
        "body": "先说个位，加 und，再说十位，写成一个词。十位要记：zwanzig、dreißig（不是 dreizig）、vierzig、fünfzig、sechzig、siebzig、achtzig、neunzig。sechzig 和 siebzig 跟 16、17 一样少了字母。",
        "ex": [
          "Das kostet dreiundvierzig Euro.|这个四十三欧。",
          "Ich bin einunddreißig Jahre alt.|我三十一岁。",
          "Meine Hausnummer ist siebenundachtzig.|我的门牌号是八十七。"
        ],
        "exc": "21、31 这类数里的 1 说 ein，不说 eins：einundzwanzig。",
        "table": [
          [
            "数字",
            "德语"
          ],
          [
            "21",
            "einundzwanzig"
          ],
          [
            "30",
            "dreißig"
          ],
          [
            "43",
            "dreiundvierzig"
          ],
          [
            "67",
            "siebenundsechzig"
          ],
          [
            "99",
            "neunundneunzig"
          ]
        ]
      },
      {
        "head": "大数、价格和电话号码",
        "body": "100 是 hundert，1000 是 tausend。百位、千位照常先说，只有最后两位要倒过来。价格 3,50 € 读成 drei Euro fünfzig。电话号码常一位一位读，有人两位一读，这时也是个位在前。",
        "ex": [
          "Die Miete ist achthundertfünfzig Euro.|房租八百五十欧。",
          "Das macht drei Euro fünfzig.|一共三欧五十。",
          "Meine Nummer ist null eins sieben sechs, zweiundvierzig, achtzehn.|我的号码是 0176 42 18。"
        ],
        "exc": "年份另有读法：1999 读 neunzehnhundertneunundneunzig，2000 年以后读 zweitausend…，比如 2024 是 zweitausendvierundzwanzig。"
      },
      {
        "head": "官方钟点：24 小时制",
        "body": "车站、广播、预约、营业时间一般用 24 小时制：先说小时，加 Uhr，再说分钟。",
        "ex": [
          "Der Zug fährt um vierzehn Uhr dreißig ab.|火车十四点三十分开。",
          "Ihr Termin ist am Montag um neun Uhr fünfzehn.|您的预约在周一九点十五分。",
          "Wir haben bis achtzehn Uhr geöffnet.|我们营业到十八点。"
        ],
        "exc": "一点：有 Uhr 时说 ein Uhr，口语里不带 Uhr 就说 Es ist eins. 另外 Uhr 只表示几点钟，说「多少个小时」要用 Stunde：zwei Stunden。"
      },
      {
        "head": "口语钟点：Viertel 和 halb",
        "body": "平时说话用 12 小时制，以一刻钟和半点为准。halb 总是指向下一个钟点：halb vier 是 3:30。要分清早晚，就加 morgens、abends：um acht Uhr abends。",
        "ex": [
          "Wie spät ist es? – Es ist halb acht.|几点了？——七点半。",
          "Wir treffen uns um Viertel nach sechs.|我们六点一刻见。",
          "Der Kurs fängt um Viertel vor neun an.|课八点三刻开始。"
        ],
        "exc": "有些地区说 viertel vier 表示 3:15，dreiviertel vier 表示 3:45。听到别慌，自己说 Viertel nach、Viertel vor 就行。",
        "table": [
          [
            "时间",
            "口语"
          ],
          [
            "3:00",
            "drei"
          ],
          [
            "3:05",
            "fünf nach drei"
          ],
          [
            "3:15",
            "Viertel nach drei"
          ],
          [
            "3:25",
            "fünf vor halb vier"
          ],
          [
            "3:30",
            "halb vier"
          ],
          [
            "3:35",
            "fünf nach halb vier"
          ],
          [
            "3:45",
            "Viertel vor vier"
          ],
          [
            "3:50",
            "zehn vor vier"
          ]
        ]
      }
    ]
  },
  "einer": {
    "intro": "前面说过的名词，后面不用再说一遍。冠词留下来，自己当代词用。",
    "one": "名词省掉，冠词单独用：einer、eins、meins，词尾要补全。",
    "why": "德语和英语一样，不爱重复名词。英语说 I have one、It's mine，汉语说「我有一个」「是我的」，德语就说 einer、meins。阴阳性和格本来靠冠词和名词一起表示，名词省掉以后，冠词得自己把词尾带全。所以名词前面没词尾的三处（阳性第一格、中性第一格和第四格）要补上 der、das 的尾巴：kein → keiner，mein → meins。",
    "pic": "名词走了，冠词把 der、das 的尾巴借过来接在自己身上：kein Stift → keiner（der 的 -er），mein Handy → meins（das 的 -s）。",
    "pit": [
      "✗ Hast du einen Stift? – Ja, ich habe ein. → ✓ Ja, ich habe einen.：Stift 是阳性第四格，名词省掉了，-en 也不能丢。",
      "✗ Ist das dein Handy? – Ja, das ist mein. → ✓ Ja, das ist meins.：单独用的时候，中性要补上 -s。",
      "✗ Brauchst du Eier? – Nein, wir haben noch. → ✓ Nein, wir haben noch welche.：haben 后面不能空着，要用 welche 占住「一些」的位置。"
    ],
    "items": [
      {
        "head": "einer、eine、eins：「一个」",
        "body": "指前面说过的那种东西里的「一个」，不是特定的哪一个。词尾和 ein 加名词时一样，只有两处不同：阳性第一格说 einer，中性第一格和第四格说 eins。",
        "ex": [
          "Hast du einen Stift? – Ja, ich habe einen.|你有笔吗？——有，我有一支。",
          "Ich brauche eine Tüte. – Hier ist eine.|我需要一个袋子。——这儿有一个。",
          "Gibt es hier ein Café? – Ja, da vorne ist eins.|这附近有咖啡馆吗？——有，前面就有一家。",
          "Ich suche einen Parkplatz. – Da ist einer!|我在找停车位。——那儿有一个。"
        ],
        "exc": "中性书面也写 eines，口语几乎都说 eins。",
        "table": [
          [
            "",
            "第一格",
            "第四格",
            "第三格"
          ],
          [
            "阳性",
            "einer",
            "einen",
            "einem"
          ],
          [
            "阴性",
            "eine",
            "eine",
            "einer"
          ],
          [
            "中性",
            "eins",
            "eins",
            "einem"
          ],
          [
            "复数",
            "welche",
            "welche",
            "welchen"
          ]
        ]
      },
      {
        "head": "welche：「一些」",
        "body": "复数没有 ein，要说「一些」就用 welche。不可数的东西（牛奶、钱、时间）口语里也用 welche。",
        "ex": [
          "Brauchst du Eier? – Nein, wir haben noch welche.|要买鸡蛋吗？——不用，家里还有。",
          "Brauchen wir Milch? – Nein, im Kühlschrank ist noch welche.|我们要买牛奶吗？——不用，冰箱里还有。",
          "Ich habe keine Servietten mehr. Hast du welche?|我餐巾纸用完了。你有吗？"
        ],
        "exc": "不可数名词是阳性或中性时，welche 跟着变：Kaffee 是阳性，第四格说 Ich habe schon welchen；Brot 是中性，说 Da ist noch welches。"
      },
      {
        "head": "keiner、meiner：同一套词尾",
        "body": "kein 和 mein、dein、sein、ihr、unser、euer 单独用的时候，词尾和 einer 一样。跟名词前面比，只有三处不同：阳性第一格加 -er，中性第一格和第四格加 -s。其他地方都不变。",
        "ex": [
          "Ist hier noch ein Platz frei? – Nein, leider ist keiner mehr frei.|这儿还有空位吗？——没有了，一个都没了。",
          "Wem gehört der Schlüssel? – Das ist meiner.|这钥匙是谁的？——是我的。",
          "Ist das dein Handy? – Nein, das ist nicht meins.|这是你的手机吗？——不是，不是我的。",
          "Ist das deins oder meins?|这是你的还是我的？",
          "Ich habe keine Tasche dabei. Kannst du mir deine leihen?|我没带包。能把你的借我用一下吗？"
        ],
        "exc": "keiner 单独用也可以指「没人」：Es ist keiner da. = Es ist niemand da.",
        "table": [
          [
            "",
            "kein + 名词",
            "kein 单独用",
            "mein 单独用"
          ],
          [
            "阳性第一格",
            "kein Stift",
            "keiner",
            "meiner"
          ],
          [
            "阳性第四格",
            "keinen Stift",
            "keinen",
            "meinen"
          ],
          [
            "阴性",
            "keine Tasche",
            "keine",
            "meine"
          ],
          [
            "中性",
            "kein Handy",
            "keins",
            "meins"
          ],
          [
            "复数",
            "keine Eier",
            "keine",
            "meine"
          ]
        ]
      },
      {
        "head": "der、die、das 单独用：「他、她、它」",
        "body": "口语里，der、die、das 常单独用，指前面说过的人或东西，带一点「这个、那个」的指向感，常放在句首。形式大多和定冠词一样，阳性第四格是 den；只有复数第三格不同，说 denen。",
        "ex": [
          "Kennst du den Mann da? – Nein, den kenne ich nicht.|你认识那边那个男的吗？——不认识。",
          "Wie ist die neue Kollegin? – Die ist total nett.|新来的女同事怎么样？——她人特别好。",
          "Hast du den Film gesehen? – Ja, der war super.|你看那部电影了吗？——看了，特别好看。"
        ],
        "exc": "当着本人的面用 der、die 指他，听起来有点不客气，这时还是说 er、sie。"
      }
    ]
  },
  "wissen": {
    "intro": "汉语一个「知道」，德语要分成两个词。看后面跟的是人和东西，还是一件事。",
    "one": "kennen 后面跟人、地方、东西；wissen 后面跟一件事。",
    "why": "kennen 是「认识、熟悉、听说过」，你跟这个人、这座城、这本书打过交道，所以后面直接跟名词。wissen 是「脑子里有这条信息」，信息就是一件事，所以后面通常是一个从句，或者用 das、es 代替这件事。汉语的「认识」基本就是 kennen，但汉语也说「你知道那家店吗」，这时德语还是 kennen，这里最容易错。英语一个 know 全包了，帮不上忙。",
    "pic": "kennen 像一本相册，里面是照片：一个人、一座城、一本书。wissen 像一张便签，上面写着一句话：超市几点开门，他住在哪儿。",
    "pit": [
      "✗ Kennst du, wo der Bahnhof ist? → ✓ Weißt du, wo der Bahnhof ist?：后面是一句话（火车站在哪儿），要用 wissen。",
      "✗ Ich weiß Herrn Müller. → ✓ Ich kenne Herrn Müller.：后面是一个人，要用 kennen。",
      "✗ Er weißt das nicht. → ✓ Er weiß das nicht.：wissen 单数不规则，ich 和 er 都是 weiß，不加 -t。",
      "✗ Ich kenne schwimmen. → ✓ Ich kann schwimmen.：会做一件事，用 können。"
    ],
    "items": [
      {
        "head": "kennen：人、地方、东西",
        "body": "kennen 现在时完全规则，后面直接跟一个名词或代词（第四格）。意思是「认识、熟悉、听说过」。",
        "ex": [
          "Ich kenne ihn schon lange.|我认识他很久了。",
          "Kennst du Berlin?|你熟悉柏林吗？",
          "Kennen Sie das Restaurant am Markt?|您知道市场边上那家饭店吗？",
          "Das Buch kenne ich, aber ich habe es nicht gelesen.|这本书我知道，但我没读过。"
        ],
        "exc": "第一次认识一个人，说 kennenlernen：Wir haben uns im Deutschkurs kennengelernt.（我们是在德语课上认识的。）"
      },
      {
        "head": "wissen：一件事",
        "body": "wissen 后面跟一个从句（dass、ob、wo、wann、wie……），或者用 das、es、etwas、nichts、alles 代替整件事。注意从句里的动词要放到最后。",
        "ex": [
          "Ich weiß nicht, wo der Bahnhof ist.|我不知道火车站在哪儿。",
          "Weißt du, wann der Supermarkt aufmacht?|你知道超市几点开门吗？",
          "Ich weiß, dass du morgen arbeiten musst.|我知道你明天得上班。",
          "Das weiß ich nicht.|这个我不知道。"
        ]
      },
      {
        "head": "wissen 的变位",
        "body": "wissen 单数不规则：ich 和 er 一样，都是 weiß，没有词尾，跟情态动词 ich muss、er muss 是一个路子。复数又正常了。kennen 现在时完全规则。",
        "ex": [
          "Weißt du das schon?|这事你已经知道了吗？",
          "Sie weiß es auch nicht.|她也不知道。",
          "Wir wissen noch nicht, wann wir kommen.|我们还不知道什么时候来。"
        ],
        "table": [
          [
            "人称",
            "wissen",
            "kennen"
          ],
          [
            "ich",
            "weiß",
            "kenne"
          ],
          [
            "du",
            "weißt",
            "kennst"
          ],
          [
            "er / sie / es",
            "weiß",
            "kennt"
          ],
          [
            "wir",
            "wissen",
            "kennen"
          ],
          [
            "ihr",
            "wisst",
            "kennt"
          ],
          [
            "sie / Sie",
            "wissen",
            "kennen"
          ]
        ]
      },
      {
        "head": "同一个地方，两种问法",
        "body": "问这个地方本身（你听说过吗、去过吗），用 kennen。问它在哪儿、几点开门，这是一件事，用 wissen。",
        "ex": [
          "Kennst du die Bäckerei Schmidt?|你知道施密特面包店吗？",
          "Weißt du, wo die Bäckerei Schmidt ist?|你知道施密特面包店在哪儿吗？",
          "Kennst du meine Kollegin?|你认识我的同事吗？",
          "Weißt du, wie sie heißt?|你知道她叫什么吗？"
        ],
        "exc": "名字、地址、电话号码、答案这类词本身就是一条信息，也可以直接跟在 wissen 后面：Weißt du seine Adresse? Ich weiß die Antwort nicht."
      }
    ]
  },
  "timePrep": {
    "intro": "「我两年前来的德国」「一周后再来」，这种话天天要说。这页把最常用的时间介词放在一起。",
    "one": "两年前 vor zwei Jahren，一周后 in einer Woche，都接第三格。",
    "why": "表时间的介词大多是从表地点的介词借来的：vor 本来是「在……前面」，in 本来是「在……里面」。地点分「在哪儿」和「去哪儿」，时间只有「在哪个点上」，所以 in、an、vor 表时间都用第三格。汉语把「前」「后」放在数字后面（两年前），德语把 vor 放在前面（vor zwei Jahren）。in einer Woche 和英语 in a week 一样，但英语 ago 放在后面，德语 vor 放在前面。",
    "pic": "你站在「现在」这个点上：往过去数是 vor，往将来数是 in。seit 是一根从过去拉到你脚下、还在继续的线，für 是你往将来画出去的一段线。",
    "pit": [
      "✗ vor zwei Jahre → ✓ vor zwei Jahren：vor 接第三格，复数第三格要加 -n。",
      "✗ Ich komme nach einer Woche zurück.（从现在算）→ ✓ Ich komme in einer Woche zurück.：从现在往后数用 in，nach 是从某件事算起「过了……」。",
      "✗ Ich bin seit zwei Jahren nach Deutschland gekommen. → ✓ Ich bin vor zwei Jahren nach Deutschland gekommen.：「来」是一下子的事，用 vor；seit 只配一直在持续的事，比如 Ich wohne seit zwei Jahren hier."
    ],
    "items": [
      {
        "head": "以前和以后：vor 和 in",
        "body": "从现在往回数用 vor，往后数用 in。两个都接第三格，所以复数名词要加 -n：Jahren、Tagen、Monaten。",
        "ex": [
          "Ich bin vor zwei Jahren nach Deutschland gekommen.|我两年前来的德国。",
          "Der Bus ist vor fünf Minuten abgefahren.|公交车五分钟前开走了。",
          "Ich komme in einer Woche zurück.|我一周后回来。",
          "Das Essen ist in zehn Minuten fertig.|饭十分钟后就好。"
        ],
        "exc": "Wochen、Stunden、Minuten 的复数本来就以 -n 结尾，不用再加。",
        "table": [
          [
            "介词",
            "意思",
            "例子"
          ],
          [
            "vor",
            "……以前",
            "vor drei Tagen"
          ],
          [
            "in",
            "……以后（从现在算）",
            "in drei Tagen"
          ]
        ]
      },
      {
        "head": "某件事之前、之后：vor 和 nach",
        "body": "vor 和 nach 后面也可以跟一件事，都接第三格：vor dem Essen 饭前，nach dem Kurs 下课后。nach 加一段时间，意思是从某件事算起「过了……」，常用在讲过去的事里，不是从现在往后数。",
        "ex": [
          "Vor dem Essen wasche ich mir die Hände.|饭前我洗手。",
          "Nach dem Deutschkurs gehe ich einkaufen.|下了德语课我去买东西。",
          "Nach einer Woche hat er eine Wohnung gefunden.|过了一周，他找到了房子。"
        ]
      },
      {
        "head": "持续多久：seit 和 für",
        "body": "seit：从过去开始，到现在还在继续，动词用现在时。英语说 I have lived here for two years，德语要用 seit，不能用 für。für：打算持续多久，多用在计划里。seit 接第三格，für 接第四格。",
        "ex": [
          "Ich wohne seit zwei Jahren in Köln.|我在科隆住了两年了（现在还住）。",
          "Seit wann lernst du Deutsch?|你什么时候开始学德语的？",
          "Ich lerne seit März Deutsch.|我从三月开始学德语，一直学到现在。",
          "Ich fahre für drei Wochen nach China.|我回中国待三周。"
        ],
        "exc": "已经结束的一段时间，一般直接说，不加介词：Ich war drei Wochen in China.",
        "table": [
          [
            "介词",
            "意思",
            "例子"
          ],
          [
            "seit",
            "过去开始，现在还在",
            "seit einem Jahr"
          ],
          [
            "für",
            "打算持续多久",
            "für eine Woche"
          ]
        ]
      },
      {
        "head": "从……起，到……：ab 和 von … bis",
        "body": "ab 只说从什么时候开始；von … bis 把开始和结束都说出来。ab 和 bis 后面常常不加冠词：ab Montag、bis Freitag。要带冠词时，bis 后面先加 zu：bis zum Abend。",
        "ex": [
          "Ab Montag arbeite ich wieder.|从周一起我又上班了。",
          "Die Praxis ist von acht bis zwölf Uhr geöffnet.|诊所八点到十二点开门。",
          "Wir haben vom ersten bis zum fünften Mai Urlaub.|我们五月一号到五号休假。",
          "Bis morgen!|明天见。"
        ]
      },
      {
        "head": "表时间时，in、an、vor 用第三格",
        "body": "地点那页里，in、an、vor 有两种格：在哪里用第三格，去哪里用第四格。表时间时没有「去哪里」，只用第三格。am 就是 an dem。",
        "ex": [
          "In der Woche habe ich wenig Zeit.|工作日我没什么时间。",
          "Am Wochenende schlafe ich lange.|周末我睡懒觉。",
          "Kommen Sie bitte zehn Minuten vor dem Termin.|请提前十分钟到。"
        ],
        "table": [
          [
            "表时间（第三格）",
            "表方向（第四格）"
          ],
          [
            "vor dem Essen",
            "vor das Haus"
          ],
          [
            "in der Woche",
            "in die Stadt"
          ],
          [
            "am Montag",
            "an die Wand"
          ]
        ]
      }
    ]
  },
  "questions": {
    "intro": "想问问题，先选对疑问词。德语的疑问词也分格、分方向，这页列出最常用的。",
    "one": "疑问词放句首，动词第二；问人分 wer、wen、wem，问地方分 wo、wohin、woher。",
    "why": "德语的格在疑问词上也看得出来。wer 是第一格，wen 是第四格，wem 是第三格，词尾和 der、den、dem 一样，都是 -r、-n、-m。汉语的「谁」不变，英语也只剩 who 和 whom，所以中国学生最容易一律用 wer。问地方也一样：汉语靠「在、去、从」区分，「哪儿」本身不变；德语把方向直接放进疑问词里。",
    "pic": "wer、wen、wem 的尾巴和 der、den、dem 一模一样，疑问词跟着冠词变。wo 是地图上一个点，wohin 是箭头指向终点，woher 是箭头从起点出发。",
    "pit": [
      "✗ Wer hast du gestern gesehen? → ✓ Wen hast du gestern gesehen?：被看见的人是宾语，要用第四格 wen。",
      "✗ Wo fährst du am Wochenende? → ✓ Wohin fährst du am Wochenende?：问「去哪儿」要用 wohin，wo 只问「在哪儿」。",
      "✗ Was für ein Job suchst du? → ✓ Was für einen Job suchst du?：für 在这里不管格，ein 是 suchen 的宾语，要用第四格 einen。"
    ],
    "items": [
      {
        "head": "常用疑问词一览",
        "body": "疑问词放第一位，变位动词紧跟在第二位，主语一般在动词后面。疑问词本身就是主语时，比如 Wer kommt?，后面直接跟动词。",
        "ex": [
          "Wann fährt der nächste Zug?|下一班火车几点开？",
          "Wie viel kostet das?|这个多少钱？",
          "Warum kommst du so spät?|你怎么来得这么晚？",
          "Wie lange dauert der Kurs?|这个课上多久？"
        ],
        "exc": "问能数的复数用 wie viele：Wie viele Kinder haben Sie? 问不可数的、问价钱用 wie viel：Wie viel Zeit hast du?",
        "table": [
          [
            "疑问词",
            "问什么"
          ],
          [
            "was",
            "什么"
          ],
          [
            "wann",
            "什么时候"
          ],
          [
            "wie",
            "怎么样、怎么"
          ],
          [
            "warum",
            "为什么"
          ],
          [
            "wie viel / wie viele",
            "多少"
          ],
          [
            "wie lange",
            "多久"
          ],
          [
            "wie oft",
            "多久一次"
          ]
        ]
      },
      {
        "head": "问人：wer、wen、wem",
        "body": "判断用哪个，先用 er、ihn、ihm 回答一下：答案是 er，就问 wer；答案是 ihn，就问 wen；答案是 ihm，就问 wem。介词后面也一样，看介词要第几格。",
        "ex": [
          "Wer ist das?|这是谁？",
          "Wen besuchst du am Wochenende?|你周末去看谁？",
          "Wem gehört die Tasche?|这个包是谁的？",
          "Mit wem wohnst du zusammen?|你跟谁一起住？"
        ],
        "exc": "问东西用 was，第一格和第四格都是 was。问东西又带介词时，一般用 wo- 加介词：Worauf wartest du?（见 daWo 页）",
        "table": [
          [
            "格",
            "问人",
            "对照冠词"
          ],
          [
            "第一格",
            "wer",
            "der"
          ],
          [
            "第四格",
            "wen",
            "den"
          ],
          [
            "第三格",
            "wem",
            "dem"
          ],
          [
            "第二格（少用）",
            "wessen",
            "des"
          ]
        ]
      },
      {
        "head": "wo、wohin、woher：在、去、从",
        "body": "口语里常把 hin 和 her 拆开，放到句尾：Wo kommst du her? Wo gehst du hin? 意思不变。",
        "ex": [
          "Wo wohnst du?|你住在哪儿？",
          "Wohin fährst du im Sommer?|你夏天去哪儿？",
          "Woher kommen Sie?|您是从哪儿来的？",
          "Wo gehst du hin?|你去哪儿？"
        ],
        "table": [
          [
            "疑问词",
            "意思",
            "回答举例"
          ],
          [
            "wo",
            "在哪儿",
            "in Berlin, zu Hause"
          ],
          [
            "wohin",
            "去哪儿",
            "nach Berlin, nach Hause"
          ],
          [
            "woher",
            "从哪儿来",
            "aus China, von der Arbeit"
          ]
        ]
      },
      {
        "head": "welcher：从几个里挑一个",
        "body": "范围大致清楚，问「是哪一个」，就用 welcher。它的词尾和 der、die、das 一样变。",
        "ex": [
          "Welcher Bus fährt zum Bahnhof?|哪路公交车去火车站？",
          "Welche Größe haben Sie?|您穿多大号？",
          "Welches Zimmer ist frei?|哪个房间空着？",
          "In welcher Straße wohnst du?|你住哪条街？"
        ]
      },
      {
        "head": "was für ein：问是哪一种",
        "body": "问的是种类、样子。für 在这里不管格，ein 的格看它在句子里做什么。复数和不可数的东西没有 ein，只说 was für。",
        "ex": [
          "Was für ein Auto hast du?|你有一辆什么样的车？",
          "Was für einen Job suchst du?|你在找什么样的工作？",
          "In was für einer Wohnung wohnt ihr?|你们住什么样的房子？",
          "Was für Musik hörst du gern?|你喜欢听什么音乐？"
        ],
        "exc": "感叹也这样说：Was für ein schöner Tag!（今天天气真好！）",
        "table": [
          [
            "问法",
            "回答"
          ],
          [
            "Welchen Pullover nimmst du?",
            "Den blauen."
          ],
          [
            "Was für einen Pullover suchst du?",
            "Einen warmen."
          ]
        ]
      }
    ]
  }
};
