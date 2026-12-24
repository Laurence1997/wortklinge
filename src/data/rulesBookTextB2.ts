// 规律书 1.0.78「语法到 B2」(Lucas 2026-12-09 选 1): the entries the B2 check found missing, written by hand in the
// same shape as rulesBookText.ts (一句话 / 为什么 / 形象地记 / 常见坑 / items), plus four more 语气词 for the particles page.
import type { Item } from '../ui/rulesBoard';
import type { BookText } from './rulesBookText';

export const BOOK_TEXT_B2: Record<string, BookText> = {
  irgend: {
    intro: '想说「某个地方」「某个时候」「随便谁」，德语在疑问词前面加 irgend-。',
    one: 'irgend + 疑问词 = 说不准是哪个：irgendwo、irgendwann、irgendwie。',
    why: 'wo、wann、wie、was、wer 本来是问「哪里、什么时候」。前面加上 irgend-，就从提问变成「有这么一个，但说不准是哪个」，跟汉语的「某」很像：wo 哪儿 → irgendwo 某个地方。所以只要会疑问词，就会这一整套。',
    pic: 'irgend- 像在疑问词上打了个马赛克：知道有个地方，就是看不清是哪儿。',
    pit: [
      '✗ Mein Handy ist etwo. → ✓ Mein Handy ist irgendwo.：「某处」是 irgendwo，不是自己拼的词。',
      '✗ Ich habe irgendwas Hunger. → ✓ Ich habe ein bisschen Hunger.：irgendwas 是「某样东西」，不是「有点」。',
      '✗ Kommt jemand irgend? → ✓ Kommt irgendjemand?：irgend 不单独用，要和疑问词连写。',
    ],
    items: [
      {
        head: '常用的几个',
        table: [
          ['词', '意思', '例子'],
          ['irgendwo', '某个地方', 'Ist hier irgendwo eine Post?'],
          ['irgendwann', '某个时候，总有一天', 'Irgendwann fahre ich nach Japan.'],
          ['irgendwie', '不知怎么地，总得想办法', 'Irgendwie schaffen wir das.'],
          ['irgendwas / irgendetwas', '某样东西，随便什么', 'Möchtest du irgendwas trinken?'],
          ['irgendjemand', '某个人，随便谁', 'Hat irgendjemand meinen Schlüssel gesehen?'],
          ['irgendein / irgendeine', '随便哪一个（像 ein 一样变）', 'Gib mir irgendein Buch.'],
        ],
      },
      {
        head: '口语里常省成 was',
        body: '口语里 irgendwas 常常只说 was：Möchtest du was trinken? 意思一样。',
        ex: ['Hast du was gesagt?|你说什么了吗？', 'Ich habe was Komisches gehört.|我听到了点奇怪的声音。'],
      },
    ],
  },
  relWas: {
    intro: '关系从句一般用 der / die / das。但前面不是一个具体的名词时，要换成 was 或 wo。',
    one: 'alles、etwas、nichts、das 和最高级后面用 was；指地方可以用 wo。',
    why: 'der / die / das 要和前面的名词对上性和数。alles、etwas、nichts 不是有性别的名词，没东西可对，就用不分性别的 was。最高级 das Beste 也是这样，说的是「最好的那样东西」，不是具体哪个名词。指地方时，in der 常常可以直接换成 wo，口语里更常用。',
    pic: 'der / die / das 要拉住一个有名字的名词；alles、etwas 没有名字，只好用万能的 was 去接。',
    pit: [
      '✗ Ich verstehe alles, das du sagst. → ✓ …, alles, was du sagst.：alles 后面用 was。',
      '✗ Das ist das Beste, das ich je gegessen habe. → ✓ …, was ich je gegessen habe.：最高级当名词用，后面接 was。',
      '✗ Das ist die Stadt, was ich geboren bin. → ✓ …, wo ich geboren bin. / …, in der ich geboren bin.：指地方用 wo 或「介词 + 关系代词」。',
    ],
    items: [
      {
        head: '用 was 的几种情况',
        ex: [
          'Ich gebe dir alles, was du willst.|你要什么我都给你。',
          'Gibt es etwas, was ich tun kann?|有什么我能做的吗？',
          'Das ist nicht das, was ich suche.|这不是我要找的。',
          'Er kam zu spät, was mich sehr ärgerte.|他迟到了，这让我很生气。',
        ],
        exc: '指代前面整句话（最后一句）也用 was，前面要有逗号。',
      },
      {
        head: '指地方用 wo',
        body: '前面是地点名词时，in dem / in der 常可以换成 wo；城市、国家名后面只能用 wo。',
        ex: ['Das ist das Café, wo wir uns kennengelernt haben.|这是我们认识的那家咖啡馆。', 'Ich fahre nach Hamburg, wo meine Schwester wohnt.|我去汉堡，我姐姐住在那儿。'],
      },
      {
        head: 'wer …, der …：谁……谁就……',
        later: true,
        body: '泛指「凡是……的人」，用 wer 开头，后半句用 der。俗语里很多。',
        ex: ['Wer zu spät kommt, der muss draußen warten.|谁迟到谁就在外面等。', 'Wer A sagt, muss auch B sagen.|说了 A 就得说 B（做事要有始有终）。'],
      },
    ],
  },
  einander: {
    intro: '「互相」在德语里是 einander，而且几乎总是和介词连在一起写。',
    one: '互相 = einander；带介词时连写：miteinander、voneinander、aufeinander。',
    why: '德语说「互相」可以用反身代词 sich（Wir treffen uns.），也可以用 einander。动词要配介词时，sich 就不够用了，这时把介词和 einander 连成一个词：sprechen mit → miteinander sprechen，warten auf → aufeinander warten。介词跟着动词走，所以先想动词配什么介词。',
    pic: 'einander 像两个人中间的一座桥，桥头挂的牌子就是动词要的那个介词：mit-、auf-、von-。',
    pit: [
      '✗ Wir sprechen mit einander. → ✓ Wir sprechen miteinander.：介词和 einander 连写。',
      '✗ Wir warten miteinander.（想说「等对方」）→ ✓ Wir warten aufeinander.：介词跟着动词走，warten auf。',
      '✗ Sie helfen sich einander. → ✓ Sie helfen einander. / Sie helfen sich.：sich 和 einander 二选一，不重复。',
    ],
    items: [
      {
        head: '常见的组合',
        ex: [
          'Wir müssen mehr miteinander reden.|我们得多聊聊。',
          'Wir haben lange nichts voneinander gehört.|我们很久没有对方的消息了。',
          'Die Kinder passen aufeinander auf.|孩子们互相照看。',
          'Die Teile passen nicht zueinander.|这些零件对不上。',
          'Bitte nacheinander eintreten!|请依次进入。',
        ],
        exc: 'nacheinander（一个接一个）、durcheinander（乱七八糟）意思已经不是「互相」了，当普通副词记。',
      },
    ],
  },
  werdenAll: {
    intro: 'werden 一个词身兼三职，看后面跟什么就知道是哪一种。',
    one: 'werden + 名词/形容词 = 变成；+ 原形 = 将来、猜测；+ 过去分词 = 被动。',
    why: 'werden 本义是「变成」：Es wird kalt.（天变冷了）。「变成」引申出「将要」，就成了将来时：Ich werde kommen.。「变成被做的状态」就是被动：Das Haus wird gebaut.。所以判断 werden 是哪种用法，不看 werden 本身，看句尾那个词：原形是将来，分词是被动，名词形容词是变成。第二虚拟式 würde 也是从 werden 来的。',
    pic: '把 werden 想成一个转换插头，插上什么就变成什么电器：插原形是将来，插分词是被动，插形容词是「变成」。',
    pit: [
      '✗ Ich habe müde geworden.（想说「我变累了」）→ ✓ Ich bin müde geworden.：「变成」的完成时用 sein + geworden。',
      '✗ Das Haus ist gebaut geworden. → ✓ Das Haus ist gebaut worden.：被动的完成时用 worden，不是 geworden。',
      '✗ Morgen ich werde arbeiten. → ✓ Morgen werde ich arbeiten.：werden 变位也站第二位。',
    ],
    items: [
      {
        head: '看句尾判断用法',
        table: [
          ['句尾是', '用法', '例子', '完成时'],
          ['名词 / 形容词', '变成', 'Er wird Arzt. Es wird dunkel.', 'ist … geworden'],
          ['动词原形', '将来、猜测', 'Ich werde anrufen. Er wird krank sein.', '（将来完成时）'],
          ['过去分词', '被动', 'Das Paket wird geliefert.', 'ist … worden'],
          ['würde + 原形', '虚拟、客气', 'Ich würde gern kommen.', '—'],
        ],
      },
      {
        head: 'geworden 还是 worden',
        body: '「变成」的完成时用 geworden；被动的完成时用 worden（去掉 ge-）。过去式两种都是 wurde：Es wurde dunkel.（天黑了。）',
        ex: ['Sie ist Lehrerin geworden.|她当上了老师。', 'Der Brief ist gestern geschickt worden.|信昨天已经寄出了。'],
      },
    ],
  },
  modalPerf: {
    intro: '「本来应该」「当时不得不」这类话，情态动词的完成时有个特别的写法：两个原形连着放。',
    one: '情态动词前面还有动词时，完成时用两个原形：hätte … anrufen sollen。',
    why: '情态动词单独用时，完成时照常：Ich habe es gewollt.。但前面还有一个动词时，德语不说 gesollt / gemusst，而是用原形 sollen / müssen，这叫「替代不定式」，读起来是两个原形挨着。日常最常用的是 hätte … sollen / können / müssen，说的是「本来应该、本来可以」，带着后悔或批评。这比 Ich sollte anrufen 意思更清楚，所以 B2 写作里很常见。',
    pic: '句尾停着两辆车：真正的动作在前面，情态动词在最后，hätte 留在第二位当车站。',
    pit: [
      '✗ Du hättest früher anrufen gesollt. → ✓ Du hättest früher anrufen sollen.：前面有动词时用原形 sollen。',
      '✗ Ich habe arbeiten gemusst. → ✓ Ich habe arbeiten müssen.：同理用原形 müssen。',
      '✗ …, dass ich anrufen sollen hätte. → ✓ …, dass ich hätte anrufen sollen.：从句里 hätte 跑到两个原形前面，这是唯一的例外。',
    ],
    items: [
      {
        head: '常用的说法',
        ex: [
          'Du hättest auf mich hören sollen.|你本来应该听我的。',
          'Das hätte ich dir früher sagen können.|这我本来可以早点告诉你。',
          'Wir hätten nicht so lange warten müssen.|我们本来不用等那么久。',
          'Ich habe gestern lange arbeiten müssen.|我昨天不得不工作到很晚。',
        ],
      },
      {
        head: '从句里的特殊语序',
        body: '两个原形在句尾时，从句里的 haben / hätte 不放最后，而放到两个原形前面。',
        ex: ['Es tut mir leid, dass ich nicht habe kommen können.|很抱歉我没能来。', 'Er sagt, dass er früher hätte gehen sollen.|他说他本来该早点走。'],
        exc: '口语里很多人会回避这种语序，改成主句：Ich konnte leider nicht kommen.',
      },
    ],
  },
  passK2: {
    intro: '把第二虚拟式过去时和被动放在一起，就是「本来会被……」。',
    one: '被动的虚拟过去时：wäre + 过去分词 + worden。',
    why: '被动的完成时是 ist … gemacht worden；把 ist 换成虚拟式 wäre，就是「本来会被做」。报纸、正式信件、B2 写作里说假设的结果时会用到。拆开看只是两块已经学过的东西：被动的 worden，加上虚拟式的 wäre。',
    pic: '先搭好被动的骨架 ist … worden，再给 ist 戴上虚拟的帽子，变成 wäre。',
    pit: [
      '✗ Das Haus wäre gebaut geworden. → ✓ Das Haus wäre gebaut worden.：被动里用 worden。',
      '✗ Das Haus hätte gebaut worden. → ✓ Das Haus wäre gebaut worden.：被动的完成时助动词是 sein，所以用 wäre。',
      '✗ Wenn er gefragt würde, hätte er geantwortet.（想说过去）→ ✓ Wenn er gefragt worden wäre, …：过去的假设要用 worden wäre。',
    ],
    items: [
      {
        head: '例句',
        ex: [
          'Ohne den Regen wäre das Spiel nicht abgesagt worden.|要不是下雨，比赛本来不会被取消。',
          'Wenn ich gefragt worden wäre, hätte ich Nein gesagt.|要是当时有人问我，我会说不。',
          'Das Paket hätte gestern geliefert werden sollen.|包裹本来昨天就该送到。',
        ],
        exc: '最后一句是情态动词版：hätte … werden sollen，和「hätte … sollen」同一个道理。',
      },
    ],
  },
  nominal: {
    intro: '书面德语（报纸、公文、学术）很爱把整个从句压成一个「介词 + 名词」。读懂和会写这种说法，是 B2 写作的门槛。',
    one: '从句压成名词：weil → wegen，obwohl → trotz，nachdem → nach，bevor → vor。',
    why: '口语里说「因为下雨，……」用 weil 从句；书面语追求短、信息密，就把动词变成名词：regnen → der Regen，ankommen → die Ankunft，再配上意思对应的介词。介词定格：wegen、trotz、während 接第二格，nach、vor、seit、bei 接第三格。所以要会两件事：动词的名词形式（多半看后缀 -ung、-e 或者就是原形），和每个连词对应哪个介词。',
    pic: '名词化就像把一段话压缩成一个文件夹：外面贴的标签（介词）告诉你里面是原因、让步还是时间。',
    pit: [
      '✗ Wegen es regnet, … → ✓ Wegen des Regens, … / Weil es regnet, …：wegen 后面接名词，不接句子。',
      '✗ Trotz die Kälte … → ✓ Trotz der Kälte …：trotz 接第二格。',
      '✗ Nach wir angekommen sind, … → ✓ Nach unserer Ankunft … / Nachdem wir angekommen sind, …：nach 是介词，nachdem 才是连词。',
    ],
    items: [
      {
        head: '连词和介词对照',
        table: [
          ['从句（口语）', '名词（书面）', '格'],
          ['weil / da', 'wegen, aufgrund', '第二格'],
          ['obwohl', 'trotz', '第二格'],
          ['während', 'während', '第二格'],
          ['nachdem', 'nach', '第三格'],
          ['bevor', 'vor', '第三格'],
          ['seit(dem)', 'seit', '第三格'],
          ['wenn / als', 'bei', '第三格'],
          ['damit / um … zu', 'zu, für', '第三格 / 第四格'],
        ],
      },
      {
        head: '例子',
        ex: [
          'Wegen des starken Regens fiel das Spiel aus.|因为下大雨，比赛取消了。',
          'Nach unserer Ankunft riefen wir an.|我们到了以后打了电话。',
          'Trotz der Kälte gingen wir spazieren.|虽然很冷，我们还是去散步了。',
          'Beim Kochen höre ich Radio.|做饭的时候我听广播。',
          'Zur Verbesserung der Qualität wurden neue Regeln eingeführt.|为了提高质量，出台了新规定。',
        ],
        exc: '原形也能直接当中性名词：kochen → das Kochen，beim Kochen；essen → das Essen，nach dem Essen。',
      },
      {
        head: '反过来：读长名词句时拆回从句',
        later: true,
        body: '看到一长串名词读不懂时，把介词换回连词、名词换回动词，就好懂了：Nach Abschluss des Studiums → Nachdem er das Studium abgeschlossen hatte。',
        ex: ['Nach Abschluss des Studiums zog er nach Berlin.|大学毕业以后他搬到了柏林。'],
      },
    ],
  },
  adjPrep: {
    intro: '不只是动词，很多形容词和名词也固定配一个介词，意思要连着记。',
    one: 'stolz auf、zufrieden mit、Angst vor：形容词名词也锁着介词。',
    why: '形容词、名词常常就是从动词来的，介词也一起带了过来：sich interessieren für，但 interessiert an（这里换了！）；sich freuen auf → die Vorfreude auf。中文用「对……」「为……」一个词就够，德语每个词配的介词不一样，所以没有捷径，要连着记。好消息是格大多是固定的：auf、über 配第四格，mit、von、vor 配第三格。',
    pic: '把介词想成形容词的一条尾巴：stolz 长着 auf 的尾巴，Angst 长着 vor 的尾巴，背的时候连尾巴一起背。',
    pit: [
      '✗ Ich bin stolz von dir. → ✓ Ich bin stolz auf dich.：stolz 配 auf + 第四格。',
      '✗ Ich habe Angst von Hunden. → ✓ Ich habe Angst vor Hunden.：Angst 配 vor。',
      '✗ Ich bin interessiert für Kunst. → ✓ Ich interessiere mich für Kunst. / Ich bin an Kunst interessiert.：动词配 für，形容词配 an。',
    ],
    items: [
      {
        head: '最常用的形容词 + 介词',
        table: [
          ['形容词', '介词', '例子'],
          ['stolz', 'auf + 四格', 'Er ist stolz auf seine Tochter.'],
          ['zufrieden', 'mit + 三格', 'Ich bin mit dem Ergebnis zufrieden.'],
          ['interessiert', 'an + 三格', 'Sie ist an Politik interessiert.'],
          ['abhängig', 'von + 三格', 'Das ist abhängig vom Wetter.'],
          ['verantwortlich', 'für + 四格', 'Wer ist dafür verantwortlich?'],
          ['gespannt', 'auf + 四格', 'Ich bin gespannt auf das Ergebnis.'],
          ['sauer / wütend', 'auf + 四格（对人）', 'Sie ist sauer auf ihn.'],
          ['verliebt', 'in + 四格', 'Er ist in sie verliebt.'],
          ['verheiratet', 'mit + 三格', 'Sie ist mit einem Arzt verheiratet.'],
          ['gewöhnt', 'an + 四格', 'Ich bin an das Wetter gewöhnt.'],
          ['fertig', 'mit + 三格', 'Bist du mit der Arbeit fertig?'],
        ],
      },
      {
        head: '名词 + 介词',
        ex: [
          'Ich habe Angst vor der Prüfung.|我害怕考试。',
          'Hast du Lust auf Pizza?|你想吃披萨吗？',
          'Vielen Dank für Ihr Interesse an der Stelle.|感谢您对这个职位的兴趣。',
          'Wir haben die Hoffnung auf Frieden nicht aufgegeben.|我们没有放弃对和平的希望。',
        ],
        exc: '问「对什么」时也一样换成 wo- / da-：Worauf bist du stolz? – Darauf bin ich stolz.',
      },
    ],
  },
  sodass: {
    intro: '「太……以至于……」「所以结果是……」：德语用 so … dass 或者 sodass。',
    one: 'so + 形容词 …, dass … 说结果；也可以写成 …, sodass …。',
    why: 'dass 引出一个从句，说前面那件事造成了什么结果。so 放在形容词前面强调程度：so schwer, dass … = 重到……的程度。如果不想强调哪个形容词，就把 so 和 dass 连起来放在逗号后面：…, sodass …。damit 长得像，但它说的是目的（为了），不是结果。',
    pic: 'so 是把音量拧大，dass 后面是拧大以后的后果：箱子 so schwer，结果 dass 我拿不动。',
    pit: [
      '✗ Der Koffer ist so schwer, damit ich ihn nicht tragen kann. → ✓ …, dass ich ihn nicht tragen kann.：结果用 dass，damit 是目的。',
      '✗ …, sodass ich kann nicht schlafen. → ✓ …, sodass ich nicht schlafen kann.：sodass 是从句连词，动词放最后。',
      '✗ Ich war zu müde, dass ich einschlief. → ✓ Ich war so müde, dass ich einschlief.：zu 是「太……而不能」，后面接 um … zu。',
    ],
    items: [
      {
        head: '例子',
        ex: [
          'Die Miete ist so hoch, dass ich eine WG suche.|房租贵到我只好找合租。',
          'Der Bus war so voll, dass ich nicht einsteigen konnte.|公交挤得我上不去。',
          'Es regnete stark, sodass wir zu Hause blieben.|雨下得很大，所以我们待在家里。',
        ],
      },
      {
        head: 'so … dass、zu … um zu、damit 对比',
        table: [
          ['说法', '意思', '例子'],
          ['so … , dass …', '太……以至于（结果）', 'Er ist so krank, dass er nicht kommt.'],
          ['zu … , um … zu', '太……而不能', 'Er ist zu krank, um zu kommen.'],
          ['damit …', '为了（目的）', 'Er bleibt im Bett, damit er gesund wird.'],
        ],
      },
    ],
  },
  ohneZu: {
    intro: 'um … zu 学过以后，同一家还有两个：ohne … zu 和 statt … zu。',
    one: 'ohne … zu = 没做……就；statt … zu = 不做……而是；zu + 原形放末尾。',
    why: '这三个结构长得一样：介词开头，zu + 原形放最后，前后主语相同，所以不用再说一遍主语。区别只在意思：um 是目的，ohne 是「缺了这一步」，statt 是「换成另一件事」。前后主语不同时，换成从句：ohne dass …、statt dass …，动词放最后。',
    pic: '三兄弟穿同一套衣服（… zu + 原形），胸前的名牌不同：um 为了，ohne 没有，statt 代替。',
    pit: [
      '✗ Er ging ohne zahlen. → ✓ Er ging, ohne zu zahlen.：要有 zu，前面加逗号。',
      '✗ Statt lernen, spielt er. → ✓ Statt zu lernen, spielt er.：同样要 zu。',
      '✗ Er ging, ohne ich ihn sah. → ✓ Er ging, ohne dass ich ihn sah.：主语不同时用 ohne dass + 从句。',
    ],
    items: [
      {
        head: '例子',
        ex: [
          'Warum bist du gegangen, ohne zu zahlen?|你为什么没付钱就走了？',
          'Sie hat das Foto lange betrachtet, ohne etwas zu sagen.|她看了那张照片很久，什么都没说。',
          'Statt zu lernen, spielt er den ganzen Tag.|他不学习，整天玩。',
          'Er hat mir geholfen, ohne dass ich ihn gefragt habe.|我没开口他就帮了我。',
        ],
        exc: '可分动词 zu 夹在中间：ohne anzurufen、statt aufzuräumen。statt 也可以说成 anstatt，意思一样。',
      },
    ],
  },
};

/** Items added to existing entries (语气词 B2: eben、halt、schon、wohl). */
export const EXTRA_ITEMS: Record<string, Item[]> = {
  particles: [
    {
      head: 'eben / halt：就是这样，没办法',
      later: true,
      body: '表示事情就是这样，改变不了。halt 偏南德和口语，eben 全国通用。',
      ex: ['Das ist eben so.|事情就是这样。', 'Dann nehmen wir halt den nächsten Zug.|那我们就坐下一班车呗。'],
    },
    {
      head: 'schon：放心，会的',
      later: true,
      body: '不是「已经」，是安慰、打包票：会的、没问题。',
      ex: ['Das schaffst du schon.|你肯定行的。', 'Keine Sorge, das klappt schon.|别担心，会顺利的。'],
      exc: 'schon 放在时间说法旁边时仍是「已经」：Ich bin schon da.',
    },
    {
      head: 'wohl：大概、我猜',
      later: true,
      body: '表示推测，和 vielleicht、wahrscheinlich 差不多，常和 werden 一起用。',
      ex: ['Er ist wohl krank.|他大概是病了。', 'Das wird wohl stimmen.|这应该是对的。'],
    },
  ],
};
