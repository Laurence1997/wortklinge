// 语法补全 (Lucas 2026-12-10 选 7、8、9, 游戏设计「语法补全」): written by hand in the shape of rulesBookText.ts.
//   · BOOK_TEXT_GAP: the twelve new entries (7) and the three overview pages (9: 副词总览, 时态总览, 句子成分);
//   · EXTRA_ITEMS_GAP / EXTRA_PIT: the small gaps merged into existing entries (8), as one more item and one more 常见坑.
import type { Item } from '../ui/rulesBoard';
import type { BookText } from './rulesBookText';

export const BOOK_TEXT_GAP: Record<string, BookText> = {
  // ---- 考纲对照 6 (Lucas 2026-12-10)：体系页「里子」 ------------------------------------------------------------
  signal: {
    intro: '冠词变格、人称代词、dieser、形容词词尾，书里分在四页讲，其实是同一套东西：五个信号字母 -r、-n、-m、-e、-s。学会这一张小表，四页就连成一页。',
    one: 'der / er、den / ihn、dem / ihm、die / sie、das / es：冠词和代词的尾巴是同一套字母。',
    why: '德语靠词尾告诉你一个名词在句子里干什么（谁做、做给谁、做什么）。这个信号只需要说一遍：冠词说了，形容词就不用再说；冠词没说（ein、没有冠词），形容词就替它说。所以 der Tee 后面是 heiße（弱尾巴），ein Tee 后面却是 heißer：ein 没露出 -r，heißer 替它露。dieser、jeder、welcher、kein 的复数，带的都是这套字母。代词也一样：er 对 der，ihn 对 den，ihm 对 dem，连字母都一样。',
    pic: '把 -r、-n、-m、-e、-s 想成五面小旗。一个名词短语里只要有一个词举起小旗就够了：冠词举了，形容词就放下；冠词没举，形容词就举起来。',
    pit: [
      '✗ ein heiße Tee → ✓ ein heißer Tee：ein 没有小旗，形容词要补上 der 的 -r。',
      '✗ der heißer Tee → ✓ der heiße Tee：der 已经举了 -r，形容词不用再举。',
      '✗ mit ihn → ✓ mit ihm：mit 要第三格，代词也跟着 dem 的 -m。',
    ],
    items: [
      {
        head: '同一套字母',
        table: [
          ['', '阳性', '中性', '阴性', '复数'],
          ['第一格', 'der · er · dieser · guter', 'das · es · dieses · gutes', 'die · sie · diese · gute', 'die · sie · diese · gute'],
          ['第四格', 'den · ihn · diesen · guten', 'das · es · dieses · gutes', 'die · sie · diese · gute', 'die · sie · diese · gute'],
          ['第三格', 'dem · ihm · diesem · gutem', 'dem · ihm · diesem · gutem', 'der · ihr · dieser · guter', 'den · ihnen · diesen · guten'],
        ],
      },
      {
        head: '小旗只举一次',
        body: '冠词露出信号（der、dieser），形容词用 -e / -en；冠词没露（ein、mein、kein 没词尾时，或者根本没冠词），形容词举起信号字母。',
        ex: ['der kalte Kaffee / ein kalter Kaffee / kalter Kaffee|冷咖啡：信号在 der 上、在 kalter 上、在 kalter 上。', 'das neue Auto / ein neues Auto|新车：das 举了 -s，ein 没举，neues 补上。'],
      },
    ],
  },
  caseSense: {
    intro: '三格动词、四格介词、双向介词、双宾语……书里有六七页在讲格，看起来是一堆互不相关的规定。其实背后只有一个意思：第四格是动作直接打到、或者朝着去的目标；第三格是位置、接受者、在旁边受影响的人。',
    one: '第四格 = 直接作用、方向、目标；第三格 = 位置、来源、接受的人、受影响的人。',
    why: '想象一个箭头。箭头直接打中的、箭头指向的，是第四格：Ich sehe den Hund（看直接落到狗上），Ich gehe in die Stadt（往城里去），durch den Park（穿过公园）。箭头不打的、只是待在那儿的、从那儿出发的、最后接手或受影响的，是第三格：Ich bin in der Stadt（在城里），mit dem Bus（和车在一起），aus dem Haus（从屋里出来），Ich gebe dem Kind den Ball（孩子接手，球被递）。helfen、gefallen 的人也是「受影响的一方」，不是被直接作用的，所以第三格。时间也一样：jeden Tag、den ganzen Tag（一整段时间被占满）用第四格。',
    pic: '一支箭：箭头打中和指着的是第四格，箭旁边站着的、箭的出发点、最后接住箭的人，是第三格。',
    pit: [
      '✗ Ich helfe dich. → ✓ Ich helfe dir.：帮忙不直接作用在人身上，人是受益的一方。',
      '✗ Ich gehe in der Stadt.（想说进城）→ ✓ in die Stadt：有方向用第四格。',
      '✗ zu den Arzt → ✓ zum (zu dem) Arzt：zu 是例外，虽然是「去」，还是第三格。',
    ],
    items: [
      {
        head: '一个意思，六个地方',
        table: [
          ['', '第四格：打到、朝着去', '第三格：位置、接受、受影响'],
          ['动词', 'sehen, kaufen, besuchen + den Mann', 'helfen, danken, gefallen + dem Mann'],
          ['双宾语', '递出去的东西：den Ball', '接手的人：dem Kind'],
          ['介词', 'durch, für, gegen, um（穿过、为了、冲着、绕着）', 'aus, bei, mit, von, seit（从、在、和）'],
          ['双向介词', 'Wohin? in die Stadt', 'Wo? in der Stadt'],
          ['时间', 'jeden Tag, den ganzen Abend', 'am Montag, im Mai（am / im = an dem / in dem）'],
        ],
      },
      {
        head: '例外记两个',
        body: 'zu 和 nach 是「去」，但跟第三格；ohne 不带方向，却跟第四格。其余大多能用箭头想明白。',
        ex: ['Ich fahre zum Bahnhof.|我去火车站。', 'Ich komme ohne meinen Bruder.|我不带我弟弟来。'],
      },
    ],
  },
  sentMap: {
    intro: '德语句子像一张地图，每样东西有固定的区：第一位、变位动词、中间、句尾、句框外。v2、句框、nicht、句子中间的顺序、连词、从句，书里六页讲的都是这张图的一部分。',
    one: '动词站哪儿决定句子种类；其余的东西按「已知在前、新的在后」排进中间。',
    why: '德语句子的骨架是两块动词：变位动词和句尾的另一部分（原形、分词、可分前缀）。它们像两片面包，把其余的东西夹在中间（句框）。陈述句里变位动词站第二位，第一位放什么都行（主语、时间、宾语），所以 Heute gehe ich … 主语就跑到动词后面去了。是非问句和命令句里变位动词站第一位；从句里变位动词被连词赶到最后。中间部分的规律是「短的、已知的在前，新的、重要的在后」：代词最前，然后大致是时间、原因、方式、地点；nicht 放在它否定的那块前面，否定整句时尽量靠后。',
    pic: '一节火车：车头（第一位）、司机（变位动词，永远在第二节车厢）、中间车厢装乘客、车尾挂着另一半动词。从句是另一列车，司机坐到了最后一节。',
    pit: [
      '✗ Heute ich gehe ins Kino. → ✓ Heute gehe ich ins Kino.：第一位只能放一样东西，动词永远第二。',
      '✗ Ich kann heute schwimmen gehen nicht. → ✓ Ich kann heute nicht schwimmen gehen.：句尾的动词块最后，nicht 在它前面。',
      '✗ …, weil ich bin müde. → ✓ …, weil ich müde bin.：从句里变位动词到最后。',
    ],
    items: [
      {
        head: '一张图',
        table: [
          ['第一位', '变位动词', '中间', '句尾', '句框外'],
          ['Heute', 'will', 'ich dir das Buch', 'zeigen', ''],
          ['Ich', 'habe', 'gestern nicht lange', 'gearbeitet', ''],
          ['', 'Kommst', 'du morgen', 'mit', '?'],
          ['Ich', 'bin', 'müde', '', ', weil ich wenig geschlafen habe.'],
        ],
      },
      {
        head: '三种骨架',
        body: '陈述句：动词第二位。是非问句、命令句：动词第一位。从句（weil、dass、ob、wenn、关系从句）：变位动词最后。',
        ex: ['Ich komme morgen.|我明天来。', 'Kommst du morgen?|你明天来吗？', '…, dass ich morgen komme.|……我明天来。'],
      },
      {
        head: '中间的顺序',
        body: '代词最前（mir, es, ihn）；然后大致是 时间 → 原因 → 方式 → 地点；新信息、重要的放后面。',
        ex: ['Ich gebe es dir morgen.|我明天给你。', 'Wir fahren morgen wegen des Wetters mit dem Zug nach Hamburg.|我们明天因为天气坐火车去汉堡。'],
      },
    ],
  },
  verbForms: {
    intro: '一个动词背一行：fahren – fährt – fuhr – ist gefahren – führe。现在时、过去式、完成时、第二虚拟式，全从这一行里来。',
    one: '原形 – er 形式 – 过去式 – 分词（带 haben / sein）– 第二虚拟式：五个形式一行背。',
    why: '德语的时态其实没有几十种「变法」，只是这几个形式的组合。现在时用原形和 er 形式（换不换元音看 er 形式）；过去式单独一个形式（fuhr、ging、machte）；完成时、过去完成时、被动都用分词，前面配 haben / sein / werden；第二虚拟式是从过去式变来的：kam → käme，hatte → hätte，war → wäre，ging → ginge，规则动词干脆用 würde + 原形。所以强变化动词要多背的也就是过去式和分词两格，背熟一行，后面所有时态都能拼出来。',
    pic: '一个动词像一副五张的扑克牌。时态就是不同的出牌组合：完成时 = haben / sein 牌 + 分词牌，虚拟式 = 过去式牌加个变音点。',
    pit: [
      '✗ ich kommte / ich komme（想说过去）→ ✓ ich kam：强变化动词的过去式要单独背。',
      '✗ ich würde haben → ✓ ich hätte：haben、sein 和情态动词的虚拟式直接从过去式变。',
      '✗ Ich habe gefahren.（自己开车去）→ ✓ Ich bin gefahren.：位置变化的分词配 sein。',
    ],
    items: [
      {
        head: '五个形式一行背',
        table: [
          ['原形', 'er 形式', '过去式', '分词', '第二虚拟式'],
          ['machen', 'macht', 'machte', 'hat gemacht', 'würde machen'],
          ['fahren', 'fährt', 'fuhr', 'ist gefahren', 'führe / würde fahren'],
          ['kommen', 'kommt', 'kam', 'ist gekommen', 'käme'],
          ['haben', 'hat', 'hatte', 'hat gehabt', 'hätte'],
          ['sein', 'ist', 'war', 'ist gewesen', 'wäre'],
          ['können', 'kann', 'konnte', 'hat gekonnt', 'könnte'],
        ],
      },
      {
        head: '时态 = 形式的组合',
        body: '现在时：er 形式。过去式：过去式。完成时：haben / sein 现在时 + 分词。过去完成时：hatte / war + 分词。被动：werden + 分词。第二虚拟式：过去式加变音，或者 würde + 原形。',
        ex: ['Er fährt nach Berlin. / Er fuhr nach Berlin. / Er ist nach Berlin gefahren.|他去柏林（现在 / 过去式 / 完成时）。', 'Wenn ich Zeit hätte, käme ich mit.|要是我有时间，我就一起去了。'],
      },
    ],
  },
  quantDet: {
    intro: '「有些人」「几个朋友」「很少有人」「随便什么问题」：德语用 manche、ein paar、wenige、irgendwelche。它们都站在复数名词前面，像冠词一样用。',
    one: 'manche 有些；ein paar 几个；wenige 很少几个；irgendwelche 随便哪些。',
    why: '这几个词回答的是「多少」：全部是 alle，一部分是 manche，少量是 ein paar（中性、口语）和 wenige（强调少），不确定是哪些用 irgendwelche。manche 和 irgendwelche 本身像 die 一样带词尾（an manchen Tagen、mit irgendwelchen Leuten）。后面的形容词加 -en 或者 -e，两种都对（manche alten Häuser、manche alte Häuser），书里先教 -en。ein paar 永远不变，wenige 后面的形容词自己带词尾（wenige neue Bücher），跟 viele 一样。',
    pic: '一盆苹果：alle 是整盆，manche 是挑出来的一部分，ein paar 是随手抓几个，wenige 是盆底剩下的几个，irgendwelche 是闭着眼随便拿。',
    pit: [
      '✗ ein Paar Freunde → ✓ ein paar Freunde：大写的 ein Paar 是「一双、一对」（ein Paar Schuhe）。',
      '✗ mit manche Leute → ✓ mit manchen Leuten：mit 要第三格，manche 跟着变成 manchen。',
      '✗ Hast du manche Fragen? → ✓ Hast du irgendwelche Fragen?：问「有没有什么」用 irgendwelche。',
    ],
    items: [
      {
        head: '五个词',
        table: [
          ['', '意思', '例子', '后面的形容词'],
          ['manche', '有些（一部分）', 'Manche Leute frühstücken nicht.', 'manche alten Häuser'],
          ['ein paar', '几个', 'Ich treffe ein paar Freunde.', 'ein paar neue Bücher'],
          ['wenige', '很少几个', 'Nur wenige Studenten sind gekommen.', 'wenige neue Bücher'],
          ['irgendwelche', '随便哪些、有没有什么', 'Hast du irgendwelche Fragen?', 'irgendwelche alten Sachen'],
          ['die meisten', '大多数', 'Die meisten Leute fahren mit dem Bus.', 'die meisten neuen Bücher'],
        ],
      },
      {
        head: '跟着介词变格',
        body: 'manche 和 irgendwelche 照 die 的复数变：第三格 manchen、irgendwelchen；ein paar 不变。',
        ex: ['An manchen Tagen bin ich sehr müde.|有些日子我很累。', 'In ein paar Tagen komme ich zurück.|几天后我回来。'],
      },
    ],
  },
  // ---- A1–B1 考纲对照 1 (Lucas 2026-12-10) -------------------------------------------------------------------
  demPron: {
    intro: '「这件大衣？我要它。」德语口语里最常说 Den nehme ich.：der / die / das 不带名词，单独站着，指刚说过的那个东西或人。',
    one: 'der / die / das 单独用 = 「这个、那个」，格跟着名词走，常放句首。',
    why: 'der 本来就是指示词：「冠词」der 是从「那个」弱化来的。名词说过一遍以后，第二次只留下冠词，它就重新变回「那个」的意思，所以比 er / sie / es 更有指向、更强调。它照样要变格，因为它替的是整个名词短语：den Mantel → den；dem Mann → dem。只有第二格（dessen、deren）和复数第三格（denen）跟冠词长得不一样，多出一截，好让人听出它是单独站着的。',
    pic: '把名词剪掉，冠词留在原地当代词：Ich nehme den Mantel → Den nehme ich.',
    pit: [
      '✗ Der Mantel? Der nehme ich. → ✓ Den nehme ich.：在句子里是宾语，要用第四格。',
      '✗ Die Kinder? Ich helfe den. → ✓ Ich helfe denen.：复数第三格是 denen，不是 den。',
      '✗ 当成太随便：Den kenne ich. 在口语里很自然；只是指人时略带距离感，对当面的人说 Sie / er 更礼貌。',
    ],
    items: [
      {
        head: '变格：和定冠词几乎一样',
        table: [
          ['', '阳性', '中性', '阴性', '复数'],
          ['第一格', 'der', 'das', 'die', 'die'],
          ['第四格', 'den', 'das', 'die', 'die'],
          ['第三格', 'dem', 'dem', 'der', 'denen'],
          ['第二格', 'dessen', 'dessen', 'deren', 'deren'],
        ],
      },
      {
        head: '放句首，指刚说过的东西',
        body: '最常见的用法：先提一个东西，接着用 der / die / das 开头回答。动词照常在第二位。',
        ex: ['Wie findest du den Rock? – Den finde ich schön.|这条裙子你觉得怎么样？——（这条）我觉得好看。', 'Kennst du Frau Weber? – Die kenne ich gut.|你认识韦伯女士吗？——（她）我很熟。', 'Und das Brot? – Das nehme ich auch.|那面包呢？——那个我也要。'],
      },
      {
        head: '指人：比 er / sie 更强调',
        body: '口语里说人也常用：Der ist nett. Die wohnt nebenan. 带一点「就是他 / 她」的意思。',
        ex: ['Der Typ da? Mit dem habe ich gestern gesprochen.|那边那个人？我昨天跟他聊过。', 'Meine Nachbarn? Denen helfe ich oft.|我的邻居？我常帮他们。'],
      },
      {
        head: 'das 指一整件事',
        body: 'das 可以指前面说的一整句话：Das weiß ich nicht.（这个我不知道）Das stimmt.（对）',
        ex: ['Er kommt morgen. – Das weiß ich schon.|他明天来。——这个我已经知道了。'],
      },
    ],
  },
  // ---- 7 新条目 -----------------------------------------------------------------------------------------------
  gerade: {
    intro: '德语动词没有进行时。「我正在做饭」不用把动词变成别的样子，加一个 gerade 就行。',
    one: '正在做 = 现在时 + gerade；刚做完 = 完成时 + gerade。',
    why: '英语用 be + -ing 表示「正在」，德语没有这个形式，现在时本身就能指「现在正在发生」。gerade 本来是「直的、正好」，放进句子里就是「正好这时候」：配现在时是「正在」，配完成时是「刚刚」。口语里还有一种 am + 大写的原形 + sein：Ich bin am Kochen，意思也是「正在」。',
    pic: 'gerade 像一根指着「现在」的指针：动词是现在时，就是正在做；动词已经做完（完成时），就是刚做完。',
    pit: [
      '✗ Ich bin kochen. / Ich bin kochend. → ✓ Ich koche gerade.：不要照英语 I am cooking 拼。',
      '✗ 用 gleich 说「正在」 → gleich 是「马上、一会儿」（还没开始）：Ich koche gleich.',
      '✗ Ich bin am kochen. → ✓ Ich bin am Kochen.：am 后面的原形当名词用，要大写。',
    ],
    items: [
      {
        head: '正在做和刚做完',
        table: [
          ['', '正在（现在时）', '刚做完（完成时）'],
          ['做饭', 'Ich koche gerade.', 'Ich habe gerade gekocht.'],
          ['吃饭', 'Wir essen gerade.', 'Wir haben gerade gegessen.'],
          ['火车到站', 'Der Zug kommt gerade an.', 'Der Zug ist gerade angekommen.'],
        ],
      },
      {
        head: '口语：am + 原形 + sein',
        body: '原形当名词用，要大写，多用于不带宾语的动作。带宾语时（Ich bin am Brot kaufen）只在口语里听到，写的时候用 gerade。',
        ex: ['Ich bin gerade am Kochen.|我正在做饭。', 'Er ist noch am Arbeiten.|他还在工作。'],
      },
      {
        head: 'gerade、gleich、eben',
        body: 'gleich = 马上、一会儿（还没做）；eben 和 gerade 一样能表示「刚刚」。',
        ex: ['Ich komme gleich.|我马上来。', 'Er ist eben gegangen.|他刚走。'],
      },
      {
        head: 'gerade 的另外两个意思',
        later: true,
        body: '形容词「直的」：eine gerade Linie。「偏偏、正好」：Warum gerade ich?（为什么偏偏是我？）',
        ex: ['eine gerade Linie|一条直线', 'Warum gerade heute?|为什么偏偏是今天？'],
      },
      {
        head: 'dabei sein：手头正忙着',
        later: true,
        body: '说手头正在忙一件事，也可以用 dabei sein，后面接 zu + 原形。',
        ex: ['Ich bin gerade dabei, die Küche aufzuräumen.|我正在收拾厨房。'],
      },
    ],
  },
  measure: {
    intro: '「一杯水」「两公斤苹果」：单位词直接放在东西前面，不加 von，也不加冠词。',
    one: '数字 + 单位 + 东西：eine Tasse Kaffee。阴性单位词变复数（zwei Flaschen），Kilo、Gramm、Liter 不变。',
    why: '中文说「一杯水」，德语也是这个顺序：ein Glas Wasser，单位和东西之间什么都不加。英语 a cup of coffee 里有 of，所以很多人想加 von，德语不需要。单位词本身是名词，有自己的性：die Flasche、die Tasse 是阴性，两个以上要变复数；Kilo、Gramm、Liter 这类量度单位跟在数字后面不变。',
    pic: '把单位当成一个盒子：盒子（Flasche）直接贴在东西（Wasser）前面，中间不留缝。',
    pit: [
      '✗ eine Tasse von Kaffee → ✓ eine Tasse Kaffee：不加 von。',
      '✗ zwei Flasche Wasser → ✓ zwei Flaschen Wasser：阴性单位词要变复数。',
      '✗ drei Kilos Äpfel → ✓ drei Kilo Äpfel：Kilo、Gramm、Liter 跟数字时不变。',
      '✗ ein Glas des Wassers → ✓ ein Glas Wasser：东西前面不加冠词，也不用第二格。',
    ],
    items: [
      {
        head: '常用的单位',
        table: [
          ['单位', '一个', '两个', '例子'],
          ['瓶', 'eine Flasche', 'zwei Flaschen', 'zwei Flaschen Wasser'],
          ['杯（带把）', 'eine Tasse', 'zwei Tassen', 'zwei Tassen Tee'],
          ['杯（玻璃）', 'ein Glas', 'zwei Glas', 'zwei Glas Bier'],
          ['包、盒', 'eine Packung', 'zwei Packungen', 'zwei Packungen Reis'],
          ['罐', 'eine Dose', 'zwei Dosen', 'zwei Dosen Tomaten'],
          ['片', 'eine Scheibe', 'zwei Scheiben', 'zwei Scheiben Brot'],
          ['块', 'ein Stück', 'zwei Stück', 'zwei Stück Kuchen'],
          ['公斤', 'ein Kilo', 'zwei Kilo', 'zwei Kilo Äpfel'],
          ['克', 'ein Gramm', '200 Gramm', '200 Gramm Käse'],
          ['升', 'ein Liter', 'zwei Liter', 'zwei Liter Milch'],
        ],
      },
      {
        head: '阳性、中性单位常常不变',
        body: 'Glas、Stück 跟在数字后面多用单数：zwei Glas Wasser、drei Stück Kuchen。说 zwei Gläser 也对，强调一个一个的杯子。阴性单位词一定变复数。',
      },
      {
        head: '动词跟单位走',
        body: '主语是「一公斤苹果」时，动词看单位：一个单位用单数，几个单位用复数。',
        ex: ['Ein Kilo Äpfel kostet drei Euro.|一公斤苹果三欧元。', 'Zwei Flaschen Wasser kosten einen Euro.|两瓶水一欧元。'],
      },
      {
        head: '变格只变单位',
        later: true,
        body: '介词后面只有冠词和单位跟着变，东西不变：mit einem Glas Wasser、aus einer Tasse Tee。',
        ex: ['Ich nehme die Tablette mit einem Glas Wasser.|我就着一杯水吃药。'],
      },
    ],
  },
  subConj: {
    intro: 'weil、wenn、obwohl 之外，还有几个常用的从属连词，意思分得更细。它们引出的从句也是动词放最后。',
    one: 'da 既然、因为；falls 万一；sobald 一……就；solange 只要还……；auch wenn 即使。',
    why: 'weil、wenn、obwohl 最常用，但意思比较宽。da 也说原因，多半是对方已经知道的原因，常放句首；falls 只说条件，不说时间，比 wenn 更像「万一」；sobald 强调「一……马上」；solange 强调「整段时间都」；auch wenn 是「就算真这样，也」。会了这几个，话就能说得更准。',
    pic: '五个开关：da 是「既然」，falls 是「万一」，sobald 是「一到就开」，solange 是「一直开着」，auch wenn 是「开了也照样」。',
    pit: [
      '✗ Da ich bin krank, … → ✓ Da ich krank bin, …：这些都是从属连词，动词放最后。',
      '✗ Falls es regnet, wir bleiben zu Hause. → ✓ Falls es regnet, bleiben wir zu Hause.：从句在前，主句动词紧跟在逗号后。',
      'sobald 和 solange 别混：sobald = 一……就（一个时间点），solange = 只要还……（一段时间）。',
      'auch wenn 是「就算」；已经发生的「虽然」更常用 obwohl：Obwohl es regnet, gehen wir raus.',
    ],
    items: [
      {
        head: '五个连词',
        table: [
          ['连词', '意思', '例子'],
          ['da', '既然、因为（已知的原因）', 'Da du schon hier bist, kannst du helfen.'],
          ['falls', '万一、如果……的话', 'Falls es regnet, bleiben wir zu Hause.'],
          ['sobald', '一……就', 'Sobald ich zu Hause bin, rufe ich an.'],
          ['solange', '只要还……、……期间一直', 'Solange du Fieber hast, bleibst du im Bett.'],
          ['auch wenn', '即使、就算', 'Auch wenn es regnet, gehen wir spazieren.'],
        ],
      },
      {
        head: 'da 和 weil',
        body: 'weil 回答「为什么」，原因是新信息，多放在后半句；da 的原因多半大家都知道，多放句首。回答 Warum? 只能用 weil。',
        ex: ['Warum kommst du nicht? – Weil ich krank bin.|你为什么不来？——因为我病了。', 'Da heute Sonntag ist, sind die Geschäfte zu.|今天是星期天，商店都关门。'],
      },
      {
        head: 'falls 和 wenn',
        body: 'wenn 既能说「如果」，也能说「每当、……的时候」；falls 只说「万一」，意思更清楚。',
        ex: ['Falls du Hilfe brauchst, ruf mich an.|万一需要帮忙，就给我打电话。'],
      },
      {
        head: 'solange + nicht',
        later: true,
        body: 'solange 加否定是「只要还没……就不」。',
        ex: ['Solange du nicht fertig bist, gehen wir nicht.|你没弄完，我们就不走。'],
      },
    ],
  },
  condV1: {
    intro: '书面语和正式的话里，条件句常常不说 wenn，而是把变位动词放到句首。',
    one: '省掉 wenn，变位动词放句首：Hätte ich Zeit, würde ich kommen. Sollten Sie Fragen haben, …',
    why: '疑问句是动词打头。条件句省掉 wenn 以后也是动词打头，听起来像先问一句「有时间吗？」再说结果。所以 Hätte ich Zeit, … 和 Wenn ich Zeit hätte, … 意思一样。Sollten Sie … 是信件和通知里的固定说法，意思是「万一您……」，比 wenn 更客气。',
    pic: '把 wenn 从句首拿走，动词马上补位，站到最前面。',
    pit: [
      '✗ Wenn hätte ich Zeit, … → ✓ Hätte ich Zeit, … / Wenn ich Zeit hätte, …：两种说法选一种，不要混。',
      '✗ Ich hätte Zeit, würde ich kommen. → ✓ Hätte ich Zeit, würde ich kommen.：前半句动词要在最前。',
      '✗ Sollten Sie Fragen haben, Sie können mich anrufen. → ✓ …, können Sie mich anrufen.：主句动词紧跟在逗号后。',
    ],
    items: [
      {
        head: '两种说法对照',
        table: [
          ['用 wenn', '不用 wenn'],
          ['Wenn ich Zeit hätte, würde ich kommen.', 'Hätte ich Zeit, würde ich kommen.'],
          ['Wenn Sie Fragen haben, rufen Sie an.', 'Sollten Sie Fragen haben, rufen Sie an.'],
          ['Wenn das Wetter schön ist, gehen wir raus.', 'Ist das Wetter schön, gehen wir raus.'],
        ],
      },
      {
        head: '信件和通知里常见',
        ex: ['Sollten Sie Fragen haben, stehe ich Ihnen gern zur Verfügung.|如有问题，我很乐意为您解答。', 'Sollte der Termin nicht passen, melden Sie sich bitte.|如果时间不合适，请联系我们。'],
      },
      {
        head: '主句常加 dann',
        later: true,
        body: '主句前面可以加 dann，更清楚。',
        ex: ['Hätte ich das gewusst, dann wäre ich früher gekommen.|要是我早知道，就早点来了。'],
      },
    ],
  },
  brauchenZu: {
    intro: '有两个动词后面要跟 zu + 原形，又特别常用：nicht brauchen zu（不必）和 scheinen zu（好像）。',
    one: 'nicht brauchen zu = 不必（不是「不许」）；scheinen + zu + 原形 = 好像。',
    why: '「不必」最容易错成 nicht dürfen，可 nicht dürfen 是「不许」，意思正好相反。德语说「不必」有两种：nicht müssen 和 nicht brauchen zu，意思一样。brauchen 后面带 zu 时，句子里一定有 nicht、kein 或 nur。scheinen 本来是「照耀、看起来」，后面接 zu + 原形就是「看起来像是」，相当于 Es scheint, dass …',
    pic: 'nicht dürfen 是红灯（不许走），nicht brauchen 是没装灯（走不走随你）。',
    pit: [
      '✗ Du darfst nicht kommen.（= 你不许来）→ 想说「你不必来」：Du brauchst nicht zu kommen. / Du musst nicht kommen.',
      '✗ Du brauchst zu kommen. → brauchen + zu 只和 nicht、kein、nur 一起用；肯定的「必须」用 müssen。',
      '✗ Er scheint krank sein. → ✓ Er scheint krank zu sein.：scheinen 后面要 zu。',
      '✗ Er scheint, dass er krank ist. → ✓ Es scheint, dass er krank ist.：用 dass 时主语是 es。',
    ],
    items: [
      {
        head: '「不必」「不许」「必须」',
        table: [
          ['说法', '意思', '例子'],
          ['nicht brauchen zu', '不必', 'Du brauchst nicht zu kommen.'],
          ['nicht müssen', '不必', 'Du musst nicht kommen.'],
          ['nicht dürfen', '不许', 'Du darfst hier nicht rauchen.'],
          ['müssen', '必须', 'Du musst morgen kommen.'],
        ],
      },
      { head: 'nur … zu：只要……就行', ex: ['Du brauchst nur anzurufen.|你只要打个电话就行。', 'Sie brauchen keinen Termin zu machen.|您不必预约。'] },
      { head: 'scheinen zu：好像', ex: ['Er scheint krank zu sein.|他好像病了。', 'Es scheint ein Problem zu geben.|好像有个问题。', 'Es scheint, dass er krank ist.|看起来他病了。'] },
      { head: '口语里的 brauchen', later: true, body: '口语里常听到不带 zu 的 Du brauchst nicht kommen。书面语和考试里要带 zu。' },
    ],
  },
  postPrep: {
    intro: '大部分介词放在名词前面，但有几个放在后面，或者前后都行。',
    one: 'meiner Meinung nach、dem Bericht zufolge、den Fluss entlang、dem Bahnhof gegenüber：介词放在名词后面。',
    why: '这几个介词有的是从副词变来的，所以位置比较自由。nach 表示「按照、依……看」时常放后面；zufolge 只放后面；entlang 放后面接第四格（den Fluss entlang），放前面接第二格（entlang des Flusses）；gegenüber 前后都行，接第三格，跟代词时只放后面（mir gegenüber）。',
    pic: '这几个介词是跟班，喜欢跟在名词后面走。',
    pit: [
      '✗ gegenüber mir → ✓ mir gegenüber：跟代词时 gegenüber 放后面。',
      '✗ zufolge dem Bericht → ✓ dem Bericht zufolge：zufolge 放名词后面。',
      'nach meiner Meinung 也能说，最常用的是 meiner Meinung nach。dem Bericht nach 和 dem Bericht zufolge 都对。',
    ],
    items: [
      {
        head: '四个常用的',
        table: [
          ['介词', '格', '意思', '例子'],
          ['nach', '第三格', '按照、依……看', 'meiner Meinung nach'],
          ['zufolge', '第三格', '据……说', 'dem Bericht zufolge'],
          ['entlang', '第四格（放后面）', '沿着', 'den Fluss entlang'],
          ['gegenüber', '第三格', '在……对面、对……', 'dem Bahnhof gegenüber'],
        ],
      },
      { head: 'gegenüber 说态度', body: 'gegenüber 也能说对某人的态度。', ex: ['Er ist mir gegenüber sehr freundlich.|他对我很友好。'] },
      { head: '书面语里的 halber', later: true, body: 'halber 只放后面：der Ordnung halber（为了规矩起见）。wegen 偶尔也放后面：der Kinder wegen。', ex: ['Der Ordnung halber frage ich noch einmal.|按规矩我再问一遍。'] },
    ],
  },
  perceive: {
    intro: '「我听见他在唱歌」「我看见孩子们在玩」：德语用 sehen、hören + 人 + 原形，不加 zu。',
    one: 'sehen / hören / fühlen / spüren + 第四格 + 原形（不加 zu）：Ich sehe die Kinder spielen.',
    why: 'sehen、hören 这类动词和情态动词、lassen 一样，后面直接跟原形，不用 zu。被看见、被听见的人是 sehen、hören 的宾语，所以用第四格：Ich höre ihn（他）singen。中文「我听见他在唱歌」也是这个顺序，只是德语把原形放到最后。',
    pic: '和 lassen 是一家：都直接拉着一个原形，不要 zu 这个中间人。',
    pit: [
      '✗ Ich höre ihn zu singen. → ✓ Ich höre ihn singen.：不加 zu。',
      '✗ Ich höre ihm singen. → ✓ Ich höre ihn singen.：被听见的人用第四格。',
      '也可以用从句说：Ich höre, wie er singt.（意思一样）',
    ],
    items: [
      {
        head: '常见的几个',
        ex: ['Ich höre den Hund bellen.|我听见狗在叫。', 'Wir sehen die Kinder im Garten spielen.|我们看见孩子们在花园里玩。', 'Ich spüre mein Herz schlagen.|我感觉到心在跳。', 'Sie sah ein Auto vor dem Haus halten.|她看见一辆车停在房子前面。'],
      },
      {
        head: '完成时用两个原形',
        later: true,
        body: '完成时 sehen 常用原形代替分词：Ich habe ihn kommen sehen。hören 两种都行：Ich habe ihn singen hören / singen gehört。',
        ex: ['Ich habe ihn kommen sehen.|我看见他来了。'],
      },
    ],
  },
  quantAdj: {
    intro: 'alle neuen Bücher 还是 alle neue Bücher？viele neue 还是 viele neuen？关键看前面这个词算不算冠词。',
    one: 'alle 像 die：alle neuen Bücher；viele、einige、wenige、mehrere 不算冠词：viele neue Bücher。',
    why: '形容词词尾的总规律是：冠词露了格和数，形容词就用省事的 -en；冠词没露，形容词自己露。alle 和 die 一样露出了「复数」，所以后面用 -en（alle neuen Bücher，跟 die neuen Bücher 一样）。viele、einige、wenige 只说数量，不算冠词，形容词要自己带上复数词尾 -e（viele neue Bücher，跟不带冠词的 neue Bücher 一样）。',
    pic: 'alle 是带头的大哥，替后面露了词尾，形容词就省事；viele 只是报数的，形容词得自己出面。',
    pit: [
      '✗ alle neue Bücher → ✓ alle neuen Bücher',
      '✗ viele neuen Bücher → ✓ viele neue Bücher',
      'beide 两种都有人用：die beiden jungen Leute（最常见）、beide jungen Leute、beide junge Leute。',
      '第三格不管前面是谁都是 -en：mit allen neuen Büchern、mit vielen neuen Büchern。',
    ],
    items: [
      {
        head: '对照（第一格、第四格复数）',
        table: [
          ['前面的词', '形容词词尾', '例子'],
          ['die、diese、alle、keine、meine', '-en', 'alle neuen Bücher'],
          ['viele、einige、wenige、mehrere、数字', '-e', 'viele neue Bücher'],
          ['不带冠词', '-e', 'neue Bücher'],
        ],
      },
      { head: '例句', ex: ['Alle neuen Kollegen sind nett.|所有新同事都很友好。', 'Wir haben viele schöne Tage am Meer verbracht.|我们在海边过了很多美好的日子。', 'Ich habe noch einige wichtige Fragen.|我还有几个重要的问题。'] },
      { head: '第二格', later: true, body: 'viele、einige 后面第二格用 -er：die Meinung vieler junger Leute。alle 后面还是 -en：die Meinung aller jungen Leute。' },
    ],
  },
  passImp: {
    intro: '「这里禁止吸烟」「晚会上大家跳舞」：只想说发生了什么，不管谁做，德语用没有主语的被动。',
    one: '没有主语时 werden 一律用单数：Hier wird nicht geraucht. Auf der Party wurde getanzt.',
    why: '被动句一般把宾语变成主语（Man baut das Haus → Das Haus wird gebaut）。可 rauchen、tanzen、arbeiten 这些动词没有第四格宾语，变成被动以后就没有主语了。没有主语，werden 就用最普通的形式：第三人称单数 wird / wurde。句首没有别的词时，用 es 占住第一位：Es wird getanzt。第三格宾语保持不变：Hier wird dir geholfen。',
    pic: '舞台上只有动作（跳舞、吸烟），没有演员，动词就按「它」来变。',
    pit: [
      '✗ Hier werden nicht geraucht. → ✓ Hier wird nicht geraucht.：没有主语，动词用单数。',
      '✗ Hier wirst du geholfen. → ✓ Hier wird dir geholfen.：helfen 要第三格，变成被动后还是 dir。',
      'es 只用来占句首：Es wird getanzt. 句首有别的词就不要 es：✗ Hier wird es nicht geraucht. → ✓ Hier wird nicht geraucht.',
    ],
    items: [
      { head: '常见的说法', ex: ['Hier wird nicht geraucht.|这里禁止吸烟。', 'Am Sonntag wird nicht gearbeitet.|星期天不工作。', 'Auf der Party wurde viel getanzt.|晚会上跳了很多舞。', 'Jetzt wird gegessen!|现在开饭！'] },
      { head: '用来下命令', body: '对孩子或一群人说，语气很强。', ex: ['Jetzt wird geschlafen!|现在睡觉！'] },
    ],
  },
  k2Strong: {
    intro: '虚拟式大多用 würde + 原形。但几个强变化动词的虚拟式非常常用，书面语里尤其多：käme、gäbe、ginge、wüsste、bliebe。',
    one: '过去式 + 变音 + e：kam → käme，gab → gäbe，ging → ginge，wusste → wüsste。',
    why: '第二虚拟式是从过去式来的：先找到过去式（kam），能变音的变音（a → ä，o → ö，u → ü），再加 e（käme）。hätte、wäre、könnte 也是这么来的（hatte → hätte）。不能变音的（ging、blieb）只加 e，和过去式很像，要靠 wenn、würde 这些上下文认。复数（gingen、blieben）跟过去式一模一样，所以复数常改用 würde。',
    pic: '过去式戴上两个点（变音），再拖一条小尾巴 e，就从「过去」变成了「假如」。',
    pit: [
      '✗ Wenn er jetzt kam, … → ✓ Wenn er jetzt käme, …：说假设用虚拟式，不用过去式。',
      '✗ Wenn es keine Probleme gibt, wäre ich froh. → ✓ Wenn es keine Probleme gäbe, wäre ich froh.：前后都要虚拟式。',
      'wüsste 别和 wusste 混：Wenn ich das nur wüsste!（我要是知道就好了）/ Ich wusste das nicht.（我当时不知道）',
    ],
    items: [
      {
        head: '最常用的',
        table: [
          ['原形', '过去式', '第二虚拟式', '例子'],
          ['kommen', 'kam', 'käme', 'Wenn er doch käme!'],
          ['geben', 'gab', 'gäbe', 'Es gäbe kein Problem.'],
          ['gehen', 'ging', 'ginge', 'Das ginge auch.'],
          ['wissen', 'wusste', 'wüsste', 'Wenn ich das wüsste!'],
          ['bleiben', 'blieb', 'bliebe', 'Ich bliebe gern noch.'],
          ['finden', 'fand', 'fände', 'Ich fände das gut.'],
          ['tun', 'tat', 'täte', 'Das täte mir leid.'],
          ['liegen', 'lag', 'läge', 'Das läge an dir.'],
        ],
      },
      { head: '口语里多用 würde', later: true, body: '口语里 würde kommen 比 käme 常用，两个都对。gäbe、wüsste、ginge 口语里也很常见：Das ginge auch.（这样也行）' },
    ],
  },
  zuPerf: {
    intro: 'zu + 原形（Ich hoffe, dich zu sehen）说的是同时或以后的事。先发生的事和被做的事要换一个形式。',
    one: '先发生的：gefunden zu haben、angekommen zu sein；被做的：eingeladen zu werden。',
    why: 'zu 不定式本身不带时态，默认是「同时或以后」。那件事已经先发生了，就像完成时那样用「第二分词 + haben / sein」，只是 zu 放在 haben / sein 前面：gefunden zu haben。如果是被做，就像被动那样用「第二分词 + werden」：eingeladen zu werden。haben 还是 sein，和完成时一样：angekommen zu sein，gesehen zu haben。',
    pic: '把完成时、被动句的动词部分整块搬过来，在最后一个动词前面插一个 zu。',
    pit: [
      '✗ Er behauptet, das Geld gestern zu finden. → ✓ …, das Geld gestern gefunden zu haben.：已经发生的事用完成式。',
      '✗ Ich bin froh, angekommen zu haben. → ✓ …, angekommen zu sein.：haben 还是 sein 跟完成时一样。',
      '✗ Sie hofft, zur Party einzuladen. → ✓ Sie hofft, zur Party eingeladen zu werden.：被邀请用被动。',
    ],
    items: [
      {
        head: '四种形式',
        table: [
          ['', '主动', '被动'],
          ['同时、以后', 'einzuladen', 'eingeladen zu werden'],
          ['先发生', 'eingeladen zu haben', 'eingeladen worden zu sein'],
        ],
      },
      { head: '例句', ex: ['Ich freue mich, Sie kennengelernt zu haben.|很高兴认识了您。', 'Er hasst es, kritisiert zu werden.|他讨厌被批评。', 'Es tut mir leid, deinen Geburtstag vergessen zu haben.|对不起，我忘了你的生日。'] },
      { head: '被动的完成式', later: true, body: 'eingeladen worden zu sein（已经被邀请过）很少用，看得懂就行。' },
    ],
  },
  partPhrase: {
    intro: '书面语爱用分词把话压短：「到了柏林以后，她……」可以说 In Berlin angekommen, …；「要做的工作」可以说 die zu erledigende Arbeit。',
    one: '-end 正在做的；第二分词 做完的、被做的；zu + -end 要做的。',
    why: '第一分词（lesend）描写正在做的动作，名词自己在做；第二分词（gelesen）说做完了或者被做了；zu + 第一分词来自 sein + zu（Das Buch ist zu lesen = 这本书要读），表示「要做的、必须做的」。三种放在名词前都要加形容词词尾：das zu lesende Buch。放在句首、后面加逗号，就是分词短语，代替一个从句：In Berlin angekommen, rief sie an = Als sie in Berlin angekommen war, rief sie an。',
    pic: '-end 是正在播放的视频，第二分词是拍好的照片，zu + -end 是写在待办清单上的事。',
    pit: [
      'das gelesene Buch（读过的书）和 das zu lesende Buch（要读的书）意思不一样，别混。',
      '✗ das zu gelesene Buch → ✓ das zu lesende Buch：zu 后面接第一分词（-end）。',
      '分词前面也要形容词词尾：✗ ein schnell fahrend Auto → ✓ ein schnell fahrendes Auto。',
    ],
    items: [
      {
        head: '三种分词对照',
        table: [
          ['形式', '意思', '例子'],
          ['第一分词 -end', '正在做的', 'der lesende Mann'],
          ['第二分词', '做完的、被做的', 'das gelesene Buch'],
          ['zu + 第一分词', '要做的、必须做的', 'das zu lesende Buch'],
        ],
      },
      {
        head: '分词短语放句首',
        body: '分词短语省掉了主语和连词，主语就是后面主句的主语。',
        ex: ['In Berlin angekommen, rief sie ihre Mutter an.|到了柏林以后，她给妈妈打了电话。', 'Pfeifend ging er nach Hause.|他吹着口哨走回家。', 'Von der Nachricht geschockt, konnte er nichts sagen.|他被这个消息吓坏了，说不出话。'],
      },
      { head: '公文里的 zu + 分词', later: true, body: 'die zu erledigenden Aufgaben（要办的事）、der zu zahlende Betrag（应付金额）、ein nicht zu unterschätzendes Problem（不可小看的问题）。' },
    ],
  },

  // ---- 9 结构：三个总览页（只讲不考） -------------------------------------------------------------------------
  adverbs: {
    intro: '副词说「什么时候、在哪里、怎么样、为什么」，还有一类语气词专门表达说话人的态度。它们都不变形，没有词尾。',
    one: '副词不变形：heute、hier、gern、leider。放在哪里比怎么变更重要。',
    why: '名词、形容词、动词都要变，副词不变，这是好消息。难点有两处：一是位置（放句首时动词要紧跟在后面），二是意思很细的小词（doch、mal、ja、schon），一个词就能改变整句的语气。这一章把这些小词放在一起；deshalb、trotzdem 这类会改变语序的副词在第八章「语序和从句」，darauf、worauf 在第二章「代词」。',
    pic: '副词是句子里的调料：菜本身不变（不变形），放哪儿、放多少，味道完全不同。',
    pit: [
      '✗ Heute ich gehe ins Kino. → ✓ Heute gehe ich ins Kino.：副词放句首占第一位，动词紧跟。',
      '✗ Ich gern trinke Kaffee. → ✓ Ich trinke gern Kaffee.：gern 放在动词后面。',
      '✗ ein gerner Film → gern 是副词，不能放在名词前加词尾。',
    ],
    items: [
      {
        head: '按意思分',
        table: [
          ['问什么', '常见的副词'],
          ['什么时候', 'heute、morgen、jetzt、bald、immer、oft、manchmal、nie'],
          ['在哪里、去哪里', 'hier、dort、oben、unten、drinnen、draußen、hin、her'],
          ['怎么样', 'gern、gut、schnell、zusammen、allein'],
          ['为什么、所以', 'deshalb、trotzdem、darum'],
          ['说话人的态度', 'leider、hoffentlich、vielleicht、wahrscheinlich'],
        ],
      },
      { head: 'gern、lieber、am liebsten', body: '「喜欢做」用 gern，放在动词后面。比较级是 lieber，最高级是 am liebsten。', ex: ['Ich trinke gern Tee, aber lieber Kaffee.|我喜欢喝茶，但更喜欢咖啡。', 'Am liebsten schlafe ich lange.|我最喜欢睡懒觉。'] },
    ],
  },
  tenses: {
    intro: '一个动词能变出很多形式。这一页用 machen 和 kommen 把它们排在一张表里：几级学、口语还是书面，一眼看清。点表格左边的名字，跳到那一条。',
    one: '日常说话靠三样：现在时、完成时、würde / hätte / wäre；其余多是书面语。',
    why: '德语时态表看着长，常用的其实很少：现在时还能说将来（Ich komme morgen）；说过去，口语用完成时，书面才用过去式。剩下的过去完成时、将来时、虚拟式、被动，都是在这几样上面加一个助动词。按游戏里的顺序学：先现在时，再完成时和 war / hatte，然后虚拟式、被动。',
    pic: '把动词想成一棵树：现在时是树干，完成时和过去式是两根大枝，虚拟式和被动是枝上长出来的小枝。',
    pit: [
      '✗ 说过去全用过去式 → 口语里多用完成时（Ich habe gegessen）；sein、haben、情态动词才多用过去式（war、hatte、konnte）。',
      '✗ 说将来一定用 werden → 有时间词时用现在时就行：Ich komme morgen.',
    ],
    items: [
      {
        head: '一张表（ich 的形式）',
        table: [
          ['形式', 'machen', 'kommen', '几级 · 用在哪'],
          ['现在时', 'ich mache', 'ich komme', '1 级 · 到处都用'],
          ['完成时', 'ich habe gemacht', 'ich bin gekommen', '21 级 · 口语说过去'],
          ['过去式', 'ich machte', 'ich kam', '81 级 · 书面说过去（war、hatte 21 级）'],
          ['过去完成时', 'ich hatte gemacht', 'ich war gekommen', '71 级 · 过去的过去'],
          ['将来时', 'ich werde machen', 'ich werde kommen', '61 级 · 以后、猜测'],
          ['命令式', 'mach!', 'komm!', '14 级 · 请人做事'],
          ['第二虚拟式', 'ich würde machen', 'ich käme', '55 级 · 假设、客气'],
          ['第一虚拟式', 'er mache', 'er komme', '121 级 · 新闻里转述'],
          ['被动', 'es wird gemacht', '（没有）', '65 级 · 被做'],
        ],
        go: ['present', 'perfekt', 'praet', 'plq', 'future', 'imp', 'k2', 'k1', 'passive'],
      },
      { head: '口语和书面', body: '口语：现在时、完成时、war / hatte、würde + 原形、hätte / wäre / könnte。书面（报纸、小说、公文）多了过去式、第一虚拟式、被动，和 käme、gäbe 这类虚拟式。' },
    ],
  },
  parts: {
    intro: '用哪一格，取决于这个名词在句子里当什么成分。先认出成分，格就跟着定了。',
    one: '主语第一格（wer），直接宾语第四格（wen），间接宾语第三格（wem），表语第一格。',
    why: '中文靠语序看谁是主语（「狗咬人」和「人咬狗」），德语靠格：Der Hund beißt den Mann 和 Den Mann beißt der Hund 都是狗咬人。所以先问清楚每个名词在干什么：做动作的是主语（第一格），被做的是宾语（多半第四格），接受东西的人是间接宾语（第三格）。sein、werden、bleiben 后面的名词是表语，也用第一格：Er ist ein guter Lehrer。',
    pic: '格是名词胸前的工牌：写着它在这句话里的职务，站在哪里都认得出来。',
    pit: [
      '✗ Er ist einen guten Lehrer. → ✓ Er ist ein guter Lehrer.：sein 后面是表语，用第一格。',
      '✗ 看位置定主语 → Den Mann beißt der Hund 里，主语是 der Hund（第一格），不是句首的 den Mann。',
    ],
    items: [
      {
        head: '成分和格',
        table: [
          ['成分', '怎么问', '格', '例子'],
          ['主语', 'Wer? Was?', '第一格', 'Der Hund bellt.'],
          ['直接宾语', 'Wen? Was?', '第四格', 'Ich sehe den Hund.'],
          ['间接宾语', 'Wem?', '第三格', 'Ich gebe dem Hund Wasser.'],
          ['介词宾语', 'Worauf? Auf wen?', '看介词', 'Ich warte auf den Bus.'],
          ['表语', 'Was ist er?', '第一格', 'Er ist ein guter Lehrer.'],
          ['状语', 'Wann? Wo? Wie? Warum?', '看介词', 'Morgen gehe ich ins Kino.'],
          ['定语', 'Welcher? Wessen?', '第二格或形容词', 'das Auto meines Vaters'],
        ],
      },
      { head: '同一句话，换个顺序', body: '格不变，意思就不变；换顺序只是换了强调的重点。', ex: ['Der Hund beißt den Mann.|狗咬了那个男人。', 'Den Mann beißt der Hund.|那个男人被狗咬了。'] },
    ],
  },
};

// ---- 8 小缺口：并进现有条目 ----------------------------------------------------------------------------------
export const EXTRA_ITEMS_GAP: Record<string, Item[]> = {
  // 考纲对照 第二版 8 (Lucas 2026-12-10): the passive perfect
  passive: [
    {
      head: '被动的完成时：ist … worden',
      body: '说「已经被做了」用 sein + 分词 + worden。注意是 worden（不是 geworden）：geworden 只用在 werden 当「变成」时。过去完成时把 ist 换成 war。',
      table: [
        ['', '主动', '被动'],
        ['现在时', 'Man baut das Haus.', 'Das Haus wird gebaut.'],
        ['过去式', 'Man baute das Haus.', 'Das Haus wurde gebaut.'],
        ['完成时', 'Man hat das Haus gebaut.', 'Das Haus ist gebaut worden.'],
        ['过去完成时', 'Man hatte das Haus gebaut.', 'Das Haus war gebaut worden.'],
      ],
      ex: ['Mein Fahrrad ist gestohlen worden.|我的自行车被偷了。', 'Die Rechnung ist schon bezahlt worden.|账单已经付了。', 'Er ist Arzt geworden.|他成了医生。（变成，不是被动）'],
    },
  ],
  connAdv: [
    {
      head: 'nämlich、allerdings、jedoch',
      body: 'nämlich（因为、原来是）补充原因，不能放句首，放在动词后面。jedoch、allerdings（不过、然而）放句首时像 deshalb 一样动词紧跟，也常放在句子中间。',
      ex: ['Ich bleibe zu Hause, ich bin nämlich krank.|我待在家里，因为我病了。', 'Das Hotel war schön, allerdings sehr teuer.|酒店很好，不过很贵。', 'Er hatte es versprochen, jedoch kam er nicht.|他答应过，可是没来。'],
    },
  ],
  dieser: [
    {
      head: 'jener 和 derselbe',
      body: 'jener（那个）跟 dieser 一样变，多见于书面。derselbe（同一个）两部分都变：derselbe Mann、dieselbe Frau、dasselbe Haus、mit demselben Zug；口语常说 im selben Haus。',
      ex: ['In jener Nacht konnte niemand schlafen.|那一夜谁也睡不着。', 'Er trägt jeden Tag dasselbe Hemd.|他每天穿同一件衬衫。', 'Wir wohnen im selben Haus.|我们住在同一栋楼里。'],
    },
  ],
  adj: [
    {
      head: 'hoch → hohe，teuer → teure',
      body: '有几个形容词加词尾时会变形：hoch 去掉 c（ein hoher Berg）；-el、-er 结尾的常去掉 e（dunkel → eine dunkle Nacht，teuer → ein teures Auto）。',
      ex: ['ein hoher Berg|一座高山', 'eine dunkle Straße|一条黑暗的街', 'ein teures Hotel|一家贵的酒店'],
    },
  ],
  compare: [
    {
      head: 'immer + 比较级：越来越',
      body: '「越来越……」用 immer + 比较级。',
      ex: ['Dein Deutsch wird immer besser.|你的德语越来越好了。', 'Immer mehr Leute fahren Fahrrad.|越来越多的人骑自行车。'],
    },
  ],
  particles: [
    {
      head: 'aber：惊叹；eigentlich：顺便问问、其实',
      body: 'aber 放在句子中间表示惊讶或感叹（不是「但是」）。eigentlich 在问句里换个话题、问到底；在陈述句里是「其实」。',
      ex: ['Das ist aber teuer!|这也太贵了！', 'Wie heißt du eigentlich?|话说你叫什么来着？', 'Eigentlich habe ich keine Zeit.|其实我没时间。'],
    },
  ],
  ordinal: [
    {
      head: 'erstens、zweitens：列理由',
      body: '列举时序数词加 -ens：erstens、zweitens、drittens。「第一次」是 zum ersten Mal。',
      ex: ['Erstens ist es zu teuer, zweitens habe ich keine Zeit.|第一太贵，第二我没时间。', 'Ich bin zum ersten Mal in Berlin.|我第一次来柏林。'],
    },
  ],
  p3: [
    {
      head: '不用介词也分：oben / nach oben',
      body: '副词也分「在哪里」和「去哪里」：在上面 oben，往上去 nach oben。',
      table: [
        ['在哪里（Wo?）', '去哪里（Wohin?）'],
        ['oben', 'nach oben'],
        ['unten', 'nach unten'],
        ['draußen', 'nach draußen'],
        ['drinnen', 'nach drinnen'],
        ['hier', 'hierher'],
      ],
      ex: ['Ich bin oben.|我在楼上。', 'Ich gehe nach oben.|我上楼去。'],
    },
  ],
  p1: [
    {
      head: 'außer：除了',
      body: '也跟第三格。「除了……都」和「除了……还」都用它，说「还」的时候后面加 auch 或 noch。',
      ex: ['Außer mir war niemand da.|除了我，没人在。', 'Außer Deutsch spricht sie auch Spanisch.|除了德语，她还会说西班牙语。'],
    },
    {
      later: true,
      head: 'vor Freude、aus Angst：情绪当原因',
      body: 'vor 说身体忍不住的反应：vor Freude weinen（高兴得哭了）、vor Kälte zittern（冷得发抖）。aus 说一个人为什么主动去做一件事：aus Angst lügen（因为害怕而撒谎）、aus Liebe helfen（因为爱而帮忙）。两个后面都是第三格，名词不带冠词。',
      ex: ['Sie weinte vor Freude.|她高兴得哭了。', 'Er zitterte vor Kälte.|他冷得发抖。', 'Aus Angst vor der Prüfung lernte er die ganze Nacht.|因为怕考试，他学了一整夜。'],
    },
  ],
  c0: [
    {
      head: '同位语：格跟前面一样',
      body: '用逗号补充说明一个名词时，补充的部分和前面同格。',
      ex: ['Ich spreche mit Herrn Müller, meinem Nachbarn.|我在和邻居米勒先生说话。', 'Kennst du Anna, die neue Kollegin?|你认识新同事安娜吗？'],
    },
  ],
  esPlace: [
    {
      head: 'es geht um：说的是……',
      body: '「讲的是什么、关系到什么」用 es geht um + 第四格。主语永远是 es，书、电影放在 in 后面。',
      ex: ['Worum geht es?|是关于什么的？', 'In dem Buch geht es um eine Familie.|这本书讲的是一个家庭。', 'Es geht um viel Geld.|涉及很多钱。'],
    },
  ],
  c2: [
    {
      head: 'du 还是 Sie',
      body: '对家人、朋友、孩子、同学说 du；对不熟的成年人、在办公室和政府部门说 Sie。Sie 永远大写，动词用复数形式。对方说 Wollen wir uns duzen? 以后就可以用 du。拿不准时先用 Sie。',
      ex: ['Können Sie mir helfen?|您能帮我一下吗？', 'Kannst du mir helfen?|你能帮我一下吗？', 'Wollen wir uns duzen?|我们用 du 称呼吧？'],
    },
  ],
};

export const EXTRA_PIT: Record<string, string[]> = {
  connAdv: ['✗ Nämlich bin ich krank. → ✓ Ich bin nämlich krank.：nämlich 不放句首。'],
  dieser: ['der gleiche（一样的）和 derselbe（同一个）：Wir haben das gleiche Auto（同款）/ Wir fahren dasselbe Auto（同一辆）。口语里常混用。'],
  adj: ['✗ ein hocher Turm → ✓ ein hoher Turm；✗ eine dunkele Ecke → ✓ eine dunkle Ecke。'],
  compare: ['✗ besser und besser → ✓ immer besser：不照英语 better and better 说。'],
  particles: ['语气词 aber 不是「但是」：Das ist aber schön!（真漂亮！）'],
  ordinal: ['✗ Erstens ich habe keine Zeit. → ✓ Erstens habe ich keine Zeit.：erstens 放句首也占第一位，动词紧跟。'],
  p3: ['✗ Ich gehe oben. → ✓ Ich gehe nach oben.：去哪里要 nach oben。'],
  p1: ['✗ Er weinte wegen Freude. → ✓ Er weinte vor Freude.：不由自主的反应用 vor。'],
  c0: ['✗ mit Herrn Müller, mein Nachbar → ✓ mit Herrn Müller, meinem Nachbarn：同位语和前面同格。'],
  esPlace: ['✗ Der Film geht um Liebe. → ✓ In dem Film geht es um Liebe. / Der Film handelt von Liebe.'],
  c2: ['✗ Können sie mir helfen?（= 他们能帮我吗）→ ✓ Können Sie mir helfen?：「您」要大写。'],
};
