// 语法书补全 (1.0.114, Lucas 2026-12-24「12345全做」, 游戏设计「语法书补全和搜索」): nine new entries, written by hand in the
// shape of rulesBookText.ts.
//   · 天天用的: timeAdv, degree, negWord (第五章);
//   · B2: alsOb (第三章, was one item each in k2Strong and k2Past), contrast, condAlt, textLink (第八章);
//   · 总表 (只在书里讲): connTable, and comboTable, whose rows come from data/comboList.ts.
import type { Item } from '../ui/rulesBoard';
import { COMBO_ITEMS } from './comboList';
import type { BookText } from './rulesBookText';

export const BOOK_TEXT_MORE: Record<string, BookText> = {
  // ---- 五 副词和小词 ----------------------------------------------------------------------------------------------
  timeAdv: {
    intro: '「每天早上、今天晚上、第一次、每周两次」，这些说法前面不用介词，或者有固定的写法。带介词的（am Montag、um acht Uhr、vor zwei Jahren）在介词那一章。',
    one: 'morgens、montags 是「每到这时候都」；heute Abend、jeden Tag、letzte Woche 前面不加介词。',
    why: '德语说时间有三种办法。① 介词短语：am Montag、im Mai。② 第四格，不加介词：jeden Tag、letzte Woche、den ganzen Abend，说的是哪一次、多长。③ 一个不变的小词：heute、bald、morgens。词尾 -s 加在时段或星期后面就成了小词，小写，意思是每到那时候都这样：montags = jeden Montag。',
    pic: 'am Montag 是日历上的一个格子，montags 是日历上的一整列。',
    pit: [
      '✗ Ich lerne am jeden Tag Deutsch. → ✓ Ich lerne jeden Tag Deutsch.：有 jeden、letzte、nächste，直接说，不加 am、in。',
      '✗ letzte Monat → ✓ letzten Monat：der Monat 的第四格是 letzten；die Woche 是 letzte，das Jahr 是 letztes。',
      '✗ heute abend → ✓ heute Abend：时段是名词，要大写；morgens、abends 是副词，小写。',
      '✗ Zuerst ich dusche. → ✓ Zuerst dusche ich.：这些词放在句首，动词紧跟在后面。',
    ],
    items: [
      {
        head: '这一次，还是每次都',
        table: [
          ['', '这一次', '每次都'],
          ['早上', 'heute Morgen', 'morgens · jeden Morgen'],
          ['中午', 'heute Mittag', 'mittags · jeden Mittag'],
          ['晚上', 'heute Abend', 'abends · jeden Abend'],
          ['夜里', 'heute Nacht', 'nachts · jede Nacht'],
          ['星期一', 'am Montag', 'montags · jeden Montag'],
          ['周末', 'dieses Wochenende', 'jedes Wochenende'],
        ],
        ex: ['Morgens trinke ich nur Kaffee.|早上我只喝咖啡。', 'Heute Abend gehe ich ins Kino.|今晚我去看电影。', 'Montags ist das Museum geschlossen.|博物馆每周一不开门。'],
        exc: '报钟点时也用 morgens、abends，这时说的是哪个八点：um acht Uhr abends（晚上八点）。heute Nacht 可以是刚过去的这一夜，也可以是今天夜里，看动词的时态。',
      },
      {
        head: '从前天到后天',
        body: 'gestern、heute、morgen 后面直接加时段：gestern Abend、morgen Nachmittag。「明天早上」说 morgen früh。',
        table: [
          ['中文', '德语'],
          ['前天', 'vorgestern'],
          ['昨天晚上', 'gestern Abend'],
          ['今天早上', 'heute Morgen'],
          ['明天早上', 'morgen früh'],
          ['后天', 'übermorgen'],
        ],
      },
      {
        head: '上周、这个月、明年：直接用第四格',
        table: [
          ['', 'der Monat', 'die Woche', 'das Jahr'],
          ['上', 'letzten Monat', 'letzte Woche', 'letztes Jahr'],
          ['这', 'diesen Monat', 'diese Woche', 'dieses Jahr'],
          ['下', 'nächsten Monat', 'nächste Woche', 'nächstes Jahr'],
          ['每', 'jeden Monat', 'jede Woche', 'jedes Jahr'],
          ['整整一', 'den ganzen Monat', 'die ganze Woche', 'das ganze Jahr'],
        ],
        ex: ['Letzte Woche war ich krank.|上周我病了。', 'Ich habe den ganzen Tag gearbeitet.|我干了一整天活。'],
        exc: '也可以加介词，这时用第三格：in der letzten Woche、im nächsten Jahr。口语里多半直接说第四格。',
      },
      {
        head: '多久一次',
        table: [
          ['中文', '德语'],
          ['总是', 'immer'],
          ['多半', 'meistens'],
          ['经常', 'oft · häufig'],
          ['有时候', 'manchmal · ab und zu'],
          ['很少', 'selten'],
          ['从不', 'nie'],
          ['一天三次', 'dreimal am Tag'],
          ['每周两次', 'zweimal pro Woche · zweimal in der Woche'],
          ['每十分钟', 'alle zehn Minuten'],
          ['每隔一天', 'jeden zweiten Tag'],
        ],
        ex: ['Ich gehe zweimal pro Woche schwimmen.|我每周游泳两次。', 'Der Bus fährt alle zehn Minuten.|公交车每十分钟一班。', 'Ich bin selten krank.|我很少生病。'],
      },
      {
        head: '第一次、下次、最后一次',
        body: '「第一次」说 zum ersten Mal，「最后一次」说 zum letzten Mal，Mal 大写。「下次」是 nächstes Mal 或者 das nächste Mal，「这次」是 diesmal 或者 dieses Mal。',
        ex: ['Ich bin zum ersten Mal in Hamburg.|我第一次来汉堡。', 'Nächstes Mal nehme ich den Zug.|下次我坐火车。', 'Diesmal hat es geklappt.|这次成了。'],
      },
      {
        head: '先……然后……最后',
        body: '讲一件事的经过，就靠 zuerst、dann、danach、zum Schluss。每个词都能放句首，动词紧跟在后面。',
        ex: ['Zuerst dusche ich, dann frühstücke ich.|我先洗澡，然后吃早饭。', 'Danach fahre ich zur Arbeit.|之后我去上班。', 'Zum Schluss haben wir noch ein Foto gemacht.|最后我们还拍了一张照片。'],
        exc: '「终于」是 endlich，等了很久才用：Endlich ist Wochenende!（终于到周末了！）',
      },
      {
        later: true,
        head: '以前、那时候、到现在、已经',
        table: [
          ['词', '意思', '例子'],
          ['früher', '以前（现在不是了）', 'Früher habe ich in Köln gewohnt.'],
          ['damals', '那时候', 'Damals gab es noch kein Internet.'],
          ['bisher', '到现在为止', 'Bisher hat alles gut geklappt.'],
          ['inzwischen', '过了一阵，现在已经', 'Inzwischen spricht sie gut Deutsch.'],
          ['vorher', '在这之前', 'Ruf mich bitte vorher an.'],
          ['nachher', '等一会儿', 'Bis nachher!'],
          ['bald', '不久', 'Wir sehen uns bald.'],
          ['sofort', '马上', 'Ich komme sofort.'],
        ],
      },
    ],
  },
  degree: {
    intro: '「很、太、够、差不多、特别」天天都要说。中文一个「很」到处能用，德语要看后面跟的是什么词。',
    one: '形容词前用 sehr，名词和比较级前用 viel；zu 是「太」；genug 放在形容词后面。',
    why: 'sehr 说的是程度深，所以配形容词（sehr kalt）、副词（sehr gern）和表示感觉的动词（Ich freue mich sehr.）。viel 说的是量多，所以配名词（viel Zeit）和表示做了多少的动词（Er arbeitet viel.）。比较级说的是差多少，差距也是一个量，所以是 viel besser。zu 说的是超过了合适的程度，听起来不满意：Das ist zu teuer 等于「贵得不想买」。只想说「很贵」，用 sehr teuer。',
    pic: 'sehr 是把音量拧大，viel 是往篮子里多装，zu 是水从杯子里漫了出来。',
    pit: [
      '✗ Das ist sehr besser. → ✓ Das ist viel besser.：比较级前用 viel。',
      '✗ Ich mag dich viel. → ✓ Ich mag dich sehr.：mögen、lieben、sich freuen 这些表示感觉的动词配 sehr。',
      '✗ Der Kaffee ist genug heiß. → ✓ Der Kaffee ist heiß genug.：genug 在形容词后面。',
      '✗ Das Essen ist zu gut!（想夸好吃）→ ✓ Das Essen ist sehr gut!：zu 是「过头了」，夸东西好用 sehr。',
    ],
    items: [
      {
        head: 'sehr 还是 viel',
        table: [
          ['后面跟什么', '用哪个', '例子'],
          ['形容词、副词', 'sehr', 'sehr müde · sehr gern · sehr oft'],
          ['表示感觉的动词', 'sehr', 'Das freut mich sehr.'],
          ['名词', 'viel · viele', 'viel Zeit · viele Fragen'],
          ['表示做了多少的动词', 'viel', 'Er arbeitet viel.'],
          ['比较级', 'viel', 'viel besser · viel teurer'],
        ],
        ex: ['Mir ist sehr kalt.|我很冷。', 'Heute geht es mir viel besser.|今天我好多了。', 'Wir haben sehr viel zu tun.|我们有很多很多事要做。'],
        exc: '数不清的用 viel（viel Geld、viel Zeit），数得清的用 viele（viele Fragen、viele Leute）。',
      },
      {
        head: 'zu：太……了',
        body: 'zu 直接放在形容词前面。「太多」是 zu viel、zu viele，「太少」是 zu wenig。「实在太……了」前面再加 viel：viel zu teuer。',
        ex: ['Die Jacke ist mir zu groß.|这件夹克我穿太大了。', 'Das ist viel zu teuer.|这也太贵了。', 'Hier sind zu viele Leute.|这儿人太多了。', 'Ich habe zu wenig geschlafen.|我睡得太少了。'],
        exc: '「太……所以没法……」用 zu …, um … zu：Ich bin zu müde, um noch zu kochen.（我太累了，不想再做饭。）书面语里两边主语不同时用 zu …, als dass 加第二虚拟式：Es ist zu laut, als dass man arbeiten könnte.（太吵了，没法工作。）',
      },
      {
        head: 'genug：够',
        body: '放在形容词后面，放在名词前面。',
        ex: ['Das Zimmer ist groß genug.|房间够大了。', 'Wir haben genug Zeit.|我们时间够。', 'Danke, das ist genug.|谢谢，够了。'],
      },
      {
        head: '从弱到强',
        table: [
          ['中文', '德语', '例子'],
          ['一点儿', 'ein bisschen · etwas', 'Ich bin ein bisschen müde.'],
          ['不太', 'nicht so · nicht sehr', 'Das ist nicht so schlimm.'],
          ['还算', 'ganz', 'Der Film war ganz gut.'],
          ['相当', 'ziemlich', 'Die Straße ist ziemlich laut.'],
          ['很', 'sehr · echt · total', 'Das ist echt nett von dir.'],
          ['特别', 'besonders', 'Das ist besonders wichtig.'],
          ['几乎', 'fast', 'Ich bin fast fertig.'],
        ],
        exc: 'ganz 有两个意思：轻轻带过是「还行」（Der Film war ganz gut.），重读是「完全」（Ich bin ganz sicher. 我完全确定）。echt、total 是口语。',
      },
      {
        head: 'nur、auch、sogar、vor allem：强调哪一个',
        body: '它们放在被强调的词前面，换个位置意思就变：Nur ich trinke Kaffee.（只有我喝咖啡）；Ich trinke nur Kaffee.（我只喝咖啡）。它和后面的词合起来占一个位置，所以动词还是第二位。',
        ex: ['Auch meine Eltern kommen mit.|我父母也一起来。', 'Sogar mein Chef war da.|连我老板都来了。', 'Ich esse gern Obst, vor allem Äpfel.|我爱吃水果，尤其是苹果。'],
      },
    ],
  },
  negWord: {
    intro: '「什么都没有、从来不、没有人」，德语各有一个专门的词，不用再加 nicht。',
    one: 'etwas 的反面是 nichts，immer 的反面是 nie，jemand 的反面是 niemand；一句话只放一个否定词。',
    why: '中文「我什么都没吃」里，「什么」和「没」分开说，德语把两样合成一个词：不 + 某物 = nichts，不 + 某人 = niemand，不 + 某个时候 = nie，不 + 某个地方 = nirgends，不 + 一个 = kein。词里已经有「不」了，再加 nicht 就成了双重否定，意思会反过来。',
    pic: '否定是一个开关，一句话只装一个。',
    pit: [
      '✗ Ich habe nicht etwas gegessen. → ✓ Ich habe nichts gegessen.：「什么都没」是 nichts。',
      '✗ Ich habe nie nicht geraucht. → ✓ Ich habe nie geraucht.：nie 里已经有「不」。',
      '✗ Alle sind nicht gekommen. → ✓ Niemand ist gekommen.：「大家都没来」说 niemand 或者 keiner。',
      '✗ Niemand haben angerufen. → ✓ Niemand hat angerufen.：niemand 是单数，动词用 er 的形式。',
    ],
    items: [
      {
        head: '一正一反',
        table: [
          ['肯定', '否定', '例子'],
          ['etwas · alles', 'nichts', 'Ich sehe nichts.'],
          ['jemand · alle', 'niemand · keiner', 'Niemand ist zu Hause.'],
          ['immer · oft', 'nie · niemals', 'Er kommt nie zu spät.'],
          ['irgendwo · überall', 'nirgends · nirgendwo', 'Ich finde ihn nirgends.'],
          ['ein Auto', 'kein Auto', 'Ich habe kein Auto.'],
          ['schon', 'noch nicht', 'Ich bin noch nicht fertig.'],
          ['noch', 'nicht mehr', 'Sie wohnt nicht mehr hier.'],
        ],
        exc: '人的第四格是 niemanden，第三格是 niemandem：Ich kenne hier niemanden.（我在这儿谁也不认识。）',
      },
      {
        head: 'gar nicht、überhaupt nicht：一点也不',
        body: '加在 nicht、kein、nichts 前面，口气更重。两个意思一样，gar 更口语。',
        ex: ['Das ist gar nicht schlimm.|这一点也不要紧。', 'Ich habe gar keine Lust.|我一点也不想。', 'Das habe ich überhaupt nicht verstanden.|这个我完全没听懂。', 'Er hat gar nichts gesagt.|他什么都没说。'],
        exc: 'gar nicht 总是分开写成两个词。',
      },
      {
        head: '我也不：auch nicht、auch kein',
        body: '中文说「也不」，德语说 auch nicht；名词前面是 auch kein。附和别人的否定句，说 Ich auch nicht.',
        ex: ['Ich komme nicht mit. – Ich auch nicht.|我不去。——我也不去。', 'Ich habe auch keine Ahnung.|我也不知道。'],
      },
      {
        head: 'kaum、nicht einmal',
        body: 'kaum 是「几乎不」，自己带着否定，后面不再加 nicht。nicht einmal 是「连……都不」，放在被强调的词前面，口语常说 nicht mal。',
        ex: ['Ich habe kaum geschlafen.|我几乎没睡。', 'Er hat nicht einmal Danke gesagt.|他连谢谢都没说。', 'Ich habe nicht einmal zehn Euro dabei.|我身上连十欧元都没有。'],
      },
      {
        later: true,
        head: '绝不：auf keinen Fall、keineswegs',
        body: 'auf keinen Fall 是「无论如何都不」，keineswegs 是书面语的「一点也不」。',
        ex: ['Das mache ich auf keinen Fall.|这个我绝对不做。', 'Das ist keineswegs sicher.|这一点也不确定。'],
      },
    ],
  },

  // ---- 三 动词 ----------------------------------------------------------------------------------------------------
  alsOb: {
    intro: '「装作没看见」「听起来像要取消了」「感觉好像一夜没睡」：说的事不是真的，或者你没有把握，就用 als ob 加第二虚拟式。',
    one: 'als ob …，动词到最后；省掉 ob，动词就顶上来：als hätte er keine Zeit。',
    why: '说「好像」的时候，说的多半不是真的，所以动词用第二虚拟式。als ob 是连词，后面是从句，变位动词到最后。口语和书面都常把 ob 省掉，这时变位动词补到 ob 的位置，紧跟在 als 后面。省掉 wenn 的条件句（Hätte ich Zeit, …）用的是同一个办法：连词走了，动词来占它的位子。',
    pic: 'ob 一让座，动词马上坐下：als ob er alles wüsste，als wüsste er alles。',
    pit: [
      '✗ Er tut so, als ob er hätte keine Zeit. → ✓ Er tut so, als ob er keine Zeit hätte.：有 ob 就是从句，动词到最后。',
      '✗ Er tut so, als er keine Zeit hätte. → ✓ Er tut so, als hätte er keine Zeit.：省掉 ob，动词紧跟在 als 后面。',
      '✗ Er sieht aus, als ob krank. → ✓ Er sieht krank aus.：后面只有一个形容词，不用 als ob。',
    ],
    items: [
      {
        head: '有 ob，动词最后；没有 ob，动词紧跟 als',
        ex: ['Er tut so, als ob er mich nicht sehen würde.|他装作没看见我。', 'Er tut so, als würde er mich nicht sehen.|他装作没看见我。', 'Sie redet, als ob sie alles wüsste.|她说得好像什么都知道。', 'Sie redet, als wüsste sie alles.|她说得好像什么都知道。'],
        exc: '也有人说 als wenn，和 als ob 一样用。口语里动词有时用普通的现在时：Er tut so, als ob er schläft. 写作文用虚拟式。',
      },
      {
        head: '前面常见这些动词',
        body: 'so tun（装作）、aussehen（看起来）、klingen（听起来）、sich fühlen（感觉）、sich benehmen（表现得）。主句里常有一个 so。',
        ex: ['Es sieht aus, als würde es gleich regnen.|看样子马上要下雨了。', 'Es klingt, als ob du müde wärst.|听起来你好像累了。', 'Ich fühle mich, als hätte ich gar nicht geschlafen.|我感觉好像一夜没睡。'],
      },
      {
        head: '好像现在这样，还是好像以前那样',
        body: '说现在：wäre、hätte、wüsste、würde + 原形。说以前：hätte / wäre + 过去分词。',
        ex: ['Er tut so, als wäre er krank.|他装病。（现在）', 'Er tut so, als wäre er krank gewesen.|他装作病过。（以前）', 'Sie tut so, als hätte sie nichts gehört.|她装作什么都没听见。'],
      },
      {
        head: '「好像」不一定都是 als ob',
        body: '① 和一个东西比，用 wie：Er schläft wie ein Baby.（他睡得像个婴儿。）② 只是猜，觉得多半是真的，用 scheinen … zu 或 wohl：Er scheint krank zu sein.（他好像病了。）③ als ob 多半带着「其实不是」：Er tut so, als ob er krank wäre.（他装病。）',
      },
    ],
  },

  // ---- 八 语序和从句 ------------------------------------------------------------------------------------------------
  contrast: {
    intro: '「我喜欢茶，他却喜欢咖啡」「和去年相比」：写作文、看图表、讨论利弊，都要把两样东西放在一起比。',
    one: '接从句用 während；另起一句用 dagegen、stattdessen；接名词用 im Gegensatz zu、im Vergleich zu + 第三格。',
    why: '同一个「比」，德语有三种零件，选哪种看后面接什么。接一个从句，用连词 während，动词到最后；两句话各自独立，用副词 dagegen、stattdessen，它放句首时自己占第一位，动词紧跟；后面只有一个名词，用 im Gegensatz zu、im Vergleich zu。换了零件，动词的位置跟着换。',
    pic: '三种插头配三个插座：从句、主句、名词，插错了就不通电。',
    pit: [
      '✗ Stattdessen ich fahre Rad. → ✓ Stattdessen fahre ich Rad.：副词占了第一位，动词紧跟在后面。',
      '✗ Im Gegensatz zu mein Bruder koche ich gern. → ✓ Im Gegensatz zu meinem Bruder koche ich gern.：zu 要第三格。',
      '✗ Ich trinke Tee, dagegen er Kaffee trinkt. → ✓ Ich trinke Tee, er dagegen trinkt Kaffee.：dagegen 是副词，不引从句。',
    ],
    items: [
      {
        head: '三种零件',
        table: [
          ['后面接什么', '用哪些词', '例子'],
          ['从句', 'während · wohingegen', 'Während ich Tee trinke, trinkt er Kaffee.'],
          ['主句', 'dagegen · hingegen · stattdessen', 'Ich trinke Tee. Er dagegen trinkt Kaffee.'],
          ['名词', 'im Gegensatz zu · im Vergleich zu', 'Im Gegensatz zu mir trinkt er Kaffee.'],
        ],
        exc: 'während 有两个意思：「在……的时候」和「而」。把两个人、两样东西放在一起比，就是「而」。',
      },
      {
        head: 'dagegen、hingegen：却',
        body: '可以放句首，更常见的是跟在被比的那个词后面，和它一起占第一位，动词还是第二位。hingegen 是书面语。',
        ex: ['Im Süden scheint die Sonne. Im Norden dagegen regnet es.|南方出太阳，北方却在下雨。', 'Meine Schwester ist ordentlich, ich hingegen suche ständig meine Schlüssel.|我姐姐很整洁，我却总在找钥匙。'],
        exc: 'dagegen sein 是另一个意思，「反对」：Ich bin dagegen.（我反对。）',
      },
      {
        head: 'stattdessen：没做这个，做了那个',
        body: '前一句说什么没有发生，后一句用 stattdessen 说换成了什么。接名词用 statt + 第二格，接动词用 statt … zu。',
        ex: ['Er lernt nicht. Stattdessen spielt er am Computer.|他不学习，反而在玩电脑。', 'Wir fahren dieses Jahr nicht weg. Stattdessen renovieren wir die Wohnung.|我们今年不出门，改成翻新房子。'],
      },
      {
        head: 'im Gegensatz zu、im Vergleich zu、anders als',
        body: '前两个后面用第三格。im Gegensatz zu 说两边相反，im Vergleich zu 只是放在一起比。anders als 说「和……不一样」。im Unterschied zu 和 im Gegensatz zu 用法一样。',
        ex: ['Im Gegensatz zu meinem Bruder koche ich gern.|和我哥哥相反，我喜欢做饭。', 'Im Vergleich zum letzten Jahr sind die Mieten gestiegen.|和去年相比，房租涨了。', 'Anders als in China gibt man hier Trinkgeld.|和中国不一样，这儿要给小费。'],
      },
      {
        head: '写作文能直接套的句子',
        ex: ['Während früher viele Leute Briefe schrieben, schickt man heute Nachrichten.|以前很多人写信，而现在大家发消息。', 'Auf der einen Seite ist die Stadt teuer, auf der anderen Seite gibt es dort mehr Arbeit.|一方面城里贵，另一方面那儿工作多。'],
      },
    ],
  },
  condAlt: {
    intro: '「如果」不只有 wenn 和 falls。告示、合同、通知里还有另外几种说法，看得懂很重要，写的时候也能换着用。',
    one: 'bei + 名词 = 如果发生；ansonsten = 否则；je nachdem, ob … = 看……；vorausgesetzt, dass … = 前提是。',
    why: '和「对比」一样，条件也有三种零件：从句（wenn、falls、vorausgesetzt, dass）、副词（sonst、ansonsten、andernfalls）、介词加名词（bei Regen、je nach Wetter）。书面语爱用名词，所以通知上写 Bei Krankheit，不写 Wenn man krank ist。看懂这类句子的办法是倒着拆：把 bei + 名词还原成「如果……」。',
    pic: 'je nachdem 像岔路口的牌子，后面一定跟着一个问题：ob …、wie …、wer …。',
    pit: [
      '✗ Je nachdem das Wetter essen wir drinnen oder draußen. → ✓ Je nach Wetter essen wir drinnen oder draußen.：接名词用 je nach，接问句才用 je nachdem。',
      '✗ Beeil dich, ansonsten wir verpassen den Zug. → ✓ Beeil dich, ansonsten verpassen wir den Zug.：ansonsten 占第一位，动词紧跟。',
      '✗ Wir gehen raus, es sei denn, es regnet nicht. → ✓ Wir gehen raus, es sei denn, es regnet.：es sei denn 已经是「除非」，不再加 nicht。',
    ],
    items: [
      {
        head: '三种零件',
        table: [
          ['后面接什么', '用哪些词', '例子'],
          ['从句', 'wenn · falls · sofern · vorausgesetzt, dass', 'Falls es regnet, bleiben wir hier.'],
          ['主句', 'sonst · ansonsten · andernfalls', 'Beeil dich, sonst kommen wir zu spät.'],
          ['名词', 'bei · je nach', 'Bei Regen bleiben wir hier.'],
        ],
      },
      {
        head: 'bei + 名词：如果发生……',
        body: 'bei 后面的名词是一件事：下雨、有问题、生病。用第三格。',
        ex: ['Bei Fragen rufen Sie uns bitte an.|有问题请给我们打电话。', 'Bei schlechtem Wetter findet das Fest in der Halle statt.|天气不好的话，活动在大厅里办。', 'Bei Krankheit muss man sich sofort melden.|生病的话必须马上报告。'],
        exc: 'bei 加一个动作也常是「在……的时候」：beim Kochen（做饭时）。两个意思看上下文分。公文里还有 im Falle + 第二格：im Falle eines Unfalls（万一出事故）。',
      },
      {
        head: 'ansonsten、andernfalls：否则',
        body: '和 sonst 一样是副词，放句首时动词紧跟。sonst 是口语，ansonsten 稍正式，andernfalls 是公文里的词。',
        ex: ['Bitte sagen Sie rechtzeitig ab, ansonsten müssen Sie den Termin bezahlen.|请及时取消，否则预约要付费。', 'Zahlen Sie bis Freitag, andernfalls kommt eine Gebühr dazu.|请在周五前付款，否则要加收费用。'],
        exc: 'ansonsten 还有「除此以外」的意思：Ansonsten ist alles in Ordnung.（别的都没问题。）',
      },
      {
        head: 'je nach + 名词，je nachdem + 问句',
        body: 'je nach 后面用第三格。je nachdem 后面是 ob 或 w- 词引出的从句，动词到最后。单说一句 Je nachdem. 就是「看情况」。',
        ex: ['Je nach Größe kostet ein Zimmer 400 bis 600 Euro.|看大小，一个房间 400 到 600 欧元。', 'Je nachdem, wie lange es dauert, bin ich um sechs oder um sieben zu Hause.|看要多久，我六点或者七点到家。', 'Kommst du mit? – Je nachdem, ob ich Zeit habe.|你一起去吗？——看我有没有时间。'],
      },
      {
        head: 'vorausgesetzt、unter der Bedingung：前提是',
        body: '后面跟 dass 从句，动词到最后。',
        ex: ['Wir fahren am Samstag, vorausgesetzt, dass alle gesund sind.|我们周六出发，前提是大家都没生病。', 'Ich helfe dir unter der Bedingung, dass du pünktlich bist.|我帮你，条件是你要准时。'],
      },
      {
        head: 'es sei denn：除非',
        body: '后面跟一个普通句子，动词第二位。',
        ex: ['Ich bin um acht da, es sei denn, der Zug hat Verspätung.|我八点到，除非火车晚点。'],
      },
    ],
  },
  textLink: {
    intro: '每一句单看都对，放在一起却像清单。德语的句子靠三样东西连起来：往回指的词，da- 开头的词，还有把说过的内容放在句首。',
    one: '第一次提到用 ein，第二次用 der 或 dieser；上一句说过的放句首，新内容放后面。',
    why: '读的人每读一句都会想：这和刚才那句有什么关系？德语把答案放在句首：Dieser Vorschlag …、Dadurch …、Dort …。陈述句的第一位能放任何成分，动词照样在第二位，好处就在这里：可以把上一句说过的东西先摆出来，再说新的。中文作文常常句句用「我」开头，直接搬过来就是一串 Ich … Ich … Ich …，语法没错，但不像一篇文章。',
    pic: '句首是一颗扣子，扣在上一句的扣眼里。',
    pit: [
      '✗ Ich habe einen Film gesehen. Ein Film war lang. → ✓ Ich habe einen Film gesehen. Der Film war lang.：第二次提到就用 der。',
      '✗ Ich stehe auf. Ich dusche. Ich fahre zur Arbeit. → ✓ Ich stehe auf und dusche. Dann fahre ich zur Arbeit.：别每句都用 Ich 开头。',
      '✗ Der Zug fiel aus. Dadurch ich kam zu spät. → ✓ Dadurch kam ich zu spät.：dadurch 占第一位，动词紧跟。',
    ],
    items: [
      {
        head: '往回指，用什么词',
        table: [
          ['指什么', '用什么', '例子'],
          ['刚说的那个东西', 'der · dieser · er', 'Das ist mein neuer Kollege. Er kommt aus Wien.'],
          ['刚说的那一整句', 'das · dies', 'Viele fahren mit dem Rad. Das ist gut für die Luft.'],
          ['那件事带来的结果', 'dadurch', 'Der Zug fiel aus. Dadurch kam ich zu spät.'],
          ['做那件事的时候', 'dabei', 'Ich koche gern. Dabei höre ich Musik.'],
          ['用那个东西', 'damit', 'Ich habe ein neues Rad. Damit fahre ich zur Arbeit.'],
          ['那个地方', 'dort · da', 'Ich war in Wien. Dort hat es geregnet.'],
          ['那个时候、那以后', 'damals · danach', 'Wir haben gegessen. Danach sind wir spazieren gegangen.'],
        ],
        exc: '指上一整句话用 das，书面语用 dies，一般不用 es。',
      },
      {
        head: '说过的放前面，新的放后面',
        body: '下面三句，每一句的开头都接住上一句。',
        ex: ['Gestern war ich auf einer Party.|昨天我去了一个聚会。', 'Dort habe ich einen alten Freund getroffen.|在那儿我碰到了一个老朋友。', 'Er wohnt jetzt in Berlin.|他现在住在柏林。'],
      },
      {
        head: 'dabei 和 damit 各有两个意思',
        body: 'dabei：① 做那件事的时候；② 明明、可是。damit：① 用它（动词紧跟）；② 当连词是「为了」，动词到最后。',
        ex: ['Er ist gestürzt. Dabei hat er sich verletzt.|他摔倒了，摔的时候受了伤。', 'Sie ist müde, dabei hat sie zehn Stunden geschlafen.|她很困，可她明明睡了十个小时。', 'Ich spreche langsam, damit du mich verstehst.|我说慢一点，好让你听懂。'],
      },
      {
        head: '同一个名词别连着说',
        body: '第二次用代词，两个东西用 beide、der eine … der andere。',
        ex: ['Mein Bruder und meine Schwester studieren. Beide wohnen noch zu Hause.|我弟弟和妹妹在上大学，两个人都还住在家里。', 'Es gibt zwei Wege. Der eine ist kurz, der andere ist schön.|有两条路，一条近，一条风景好。'],
      },
      {
        head: '文章里的路标',
        table: [
          ['要做什么', '用什么'],
          ['开头', 'zunächst · zuerst · erstens'],
          ['再说一点', 'außerdem · darüber hinaus · zudem'],
          ['举例子', 'zum Beispiel · beispielsweise'],
          ['换一面说', 'allerdings · andererseits · dagegen'],
          ['说自己的看法', 'meiner Meinung nach · ich finde, dass'],
          ['总结', 'insgesamt · kurz gesagt · alles in allem'],
        ],
        ex: ['Meiner Meinung nach ist das eine gute Idee. Allerdings kostet sie viel Geld.|我觉得这是个好主意，不过要花很多钱。'],
      },
    ],
  },
  connTable: {
    intro: '想说「因为、所以、虽然」，先找意思那一行，再看后面要接什么：一个从句，一个主句，还是一个名词。',
    one: '从句的连词：动词到最后；副词：动词紧跟在后面；介词：后面只接名词。',
    why: '德语把同一个意思做成三种零件。obwohl、trotzdem、trotz 都是「虽然」一家的，差别只在后面接什么。一行一起记，比一个一个背省力；写作时换着用，句子也不单调。',
    pic: '横着看是同一个意思，竖着看是动词站的位置。',
    pit: [
      '✗ Obwohl es regnet, aber gehe ich raus. → ✓ Obwohl es regnet, gehe ich raus.：中文「虽然……但是」成对，德语只用一个。',
      '✗ Weil ich krank war, deshalb blieb ich zu Hause. → ✓ Weil ich krank war, blieb ich zu Hause.：「因为……所以」也只用一个。',
      '✗ Trotz es regnet, gehe ich raus. → ✓ Trotz des Regens gehe ich raus.：介词后面只能接名词。',
    ],
    items: [
      {
        head: '按意思查',
        table: [
          ['意思', '从句（动词最后）', '副词（动词紧跟）', '介词（接名词）'],
          ['原因', 'weil · da', 'nämlich（不放句首）', 'wegen · aufgrund'],
          ['结果', 'sodass · so …, dass', 'deshalb · darum · daher · also · folglich', 'infolge'],
          ['让步：虽然', 'obwohl · auch wenn · selbst wenn', 'trotzdem · dennoch', 'trotz'],
          ['条件：如果', 'wenn · falls · sofern', 'sonst · ansonsten', 'bei · je nach'],
          ['对比：而', 'während · wohingegen', 'dagegen · hingegen', 'im Gegensatz zu'],
          ['换成别的', 'statt … zu · statt dass', 'stattdessen', 'statt · anstelle'],
          ['目的：为了', 'damit · um … zu', 'dafür', 'für · zu'],
          ['怎么做到', 'indem', 'so · dadurch', 'durch · mit'],
          ['没有做', 'ohne … zu · ohne dass', '—', 'ohne'],
          ['同时', 'während · solange', 'gleichzeitig', 'während · bei'],
          ['先后', 'bevor · nachdem · sobald', 'vorher · danach · dann', 'vor · nach'],
          ['从……起、到……止', 'seit · bis', 'seitdem · bis dahin', 'seit · ab · bis'],
          ['再加一点', '—', 'außerdem · zudem', 'neben'],
        ],
        go: ['conj', 'sodass', 'concess', 'condAlt', 'contrast', 'ohneZu', 'zuInf', 'b2Conj', 'ohneZu', 'tempClause', 'nachdem', 'timePrep', 'connAdv'],
        exc: 'um … zu、statt … zu、ohne … zu 后面是 zu + 原形，要前后主语相同。und、aber、oder、denn、sondern 不在表里：它们不占位置，后面句子的语序不变。infolge 后面放的是起因：infolge des Sturms（因为暴风雨）。',
      },
      {
        head: '同一句话，三种说法',
        ex: ['Weil es regnet, bleiben wir zu Hause.|因为下雨，我们待在家里。', 'Es regnet. Deshalb bleiben wir zu Hause.|下雨了，所以我们待在家里。', 'Wegen des Regens bleiben wir zu Hause.|因为下雨，我们待在家里。', 'Obwohl es regnet, gehen wir raus.|虽然下雨，我们还是出门。', 'Es regnet. Trotzdem gehen wir raus.|下雨了，我们还是出门。', 'Trotz des Regens gehen wir raus.|虽然下雨，我们还是出门。'],
      },
      {
        head: '成对用的',
        table: [
          ['说法', '意思'],
          ['entweder … oder', '要么……要么'],
          ['nicht nur … sondern auch', '不但……而且'],
          ['sowohl … als auch', '既……又'],
          ['weder … noch', '既不……也不'],
          ['je … desto', '越……越'],
          ['zwar … aber', '虽然……但是'],
          ['einerseits … andererseits', '一方面……另一方面'],
        ],
        go: ['dblConj', 'dblConj', 'dblConj', 'dblConj', 'dblConj', 'concess', 'concess'],
      },
    ],
  },

  // ---- 七 介词 ----------------------------------------------------------------------------------------------------
  comboTable: {
    intro: '哪个词配哪个介词，多半没有道理可讲，只能连着背。这里按介词排，点开一组看。想查某个词，直接在搜索框里打那个词。',
    one: 'A = 第四格，D = 第三格，G = 第二格；背的时候连介词带格一起背。',
    why: '有几条线索能省一点力气。mit、von、nach、zu、bei、aus 永远是第三格，für、um、gegen、durch 永远是第四格，这两类只要记介词。要连格一起记的是 an、auf、in、über、vor：配动词时，auf 和 über 几乎都是第四格（例外 bestehen auf、basieren auf），vor 总是第三格，an 和 in 两种都有。',
    pit: [
      '✗ Ich warte für den Bus. → ✓ Ich warte auf den Bus.：别照英语 wait for 选介词。',
      '✗ Ich bestehe auf meine Meinung. → ✓ Ich bestehe auf meiner Meinung.：auf 配动词几乎都是第四格，bestehen 是例外。',
    ],
    items: COMBO_ITEMS,
  },
};

/** 语法书补全 4: items for entries that were too thin, added after the entry's own. */
export const EXTRA_ITEMS_MORE: Record<string, Item[]> = {};
