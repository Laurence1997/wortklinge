// Mirrors 游戏设计 › 等级与功能开放 for Lv 1–10. That table is the single source of truth;
// if a level changes there, change it here.

export const UNLOCK = {
  articleAttack: 1,
  typing: 2,
  bonfireRest: 3,
  echo: 4,
  gear: 3,
  inscribe: 4,
  whisper: 4,
  shadowing: 5,
  chorus: 11,
  sentence: 5,
  /** 6 级: the element a right stance carries (player side only; monster attacks have no element since 0.6.x). */
  layerElement: 6,
  boss: 8,
  skills: 8,
  purple: 8,
  affinity: 9,
  /** 野外精英 (2026-11-23): 场景精英. */
  elite: 9,
  classes: 10,
  shop: 7,
  chests: 11,
  flee: 11,
  packs: 11,
  plural: 11,
  und: 13,
  conjugation: 6,
  conjStrong: 12,
  talents: 12,
  quests: 12,
  boss2: 18,
  boss3: 28,
  // 0.7 + 0.8: region bosses 4–12 (10N − 2, src/data/bossesLater.ts).
  boss4: 38,
  boss5: 48,
  boss6: 58,
  boss7: 68,
  boss8: 78,
  boss9: 88,
  boss10: 98,
  boss11: 108,
  boss12: 118,
  breakA2: 80,
  breakB1: 120,
  // 0.6 第 6 块 (21–30 级系统)
  waystation: 21,
  // 今日三件事 (1.0.59, Lucas 2026-12-09): from 5, was 每日委托 at 21.
  dailies: 5,
  order: 21,
  // A1 写作 (2026-11-22): 排句, 槽位造句, 连句 (und / oder / aber / denn, then weil / dass / wenn), 篝火日记.
  wordOrder: 7,
  slot: 9,
  link: 14,
  diaryWrite: 16,
  linkSub: 23,
  // 回音怪 (2026-11-23): minimal pairs, with 跟读 (both are 「说」).
  pron: 5,
  ultimate: 30,
  breakthrough: 30,
} as const;

export type Feature = keyof typeof UNLOCK;

export function has(level: number, f: Feature): boolean {
  return level >= UNLOCK[f];
}

/** The name part of an unlock line (up to the first ：or ，outside brackets), so 「小作文（AI 批改，要登录）：…」 keeps its
 *  closing bracket (试玩 97). */
export function unlockHead(text: string): string {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '（' || c === '(') depth++;
    else if ((c === '）' || c === ')') && depth > 0) depth--;
    else if (depth === 0 && '：:，,'.includes(c)) return text.slice(0, i);
  }
  return text;
}

/** What opened at a level, one short line each (the level card lists them; 界面减法版 7: at most about 40 characters). The
 *  part before the ： is the name, also used for 「到时开「…」」, so the one to look forward to comes first. */
export const UNLOCK_TEXT: Record<number, string[]> = {
  2: ['打字默写：用键盘写出单词，ä ö ü ß 也可以写成 ae oe ue ss'],
  3: ['篝火：休息回满血，该复习的词会变回怪物', '归名：一个词打赢 3 次，名字就叫回来了', '装备：笔、外套、护符、词典，打得越多档位越高'],
  4: [
    '铭刻 Q：下一题难一级，答对伤害 ×1.5',
    '提示 W：卡住时用一张提示纸条，这题不算会写',
    '言灵：选对冠词、写对题都会攒，最多 5 点',
    '连斩：休息后连着打赢，每场收获 +1%，最多 +20%',
    '回响：死了不丢学习进度，金币和经验留在打倒你的怪身上，打赢它就拿回来',
  ],
  5: ['终结技 F：言灵攒满就能放，照着关键词写一句短的德语', '跟读 S（可选）：答对后跟着读，读得像多给经验，读不好不扣', '回音怪：听它读，分清 schon 和 schön', '今日三件事：每天清晨 4 点换新，三件都做完给铁箱'],
  6: ['动词变位：规则动词要写 du lernst、er wohnt', '选错冠词开始受罚：护甲翻倍', '冠词带元素：der 冰、die 火、das 毒、复数雷'],
  7: ['商人 Mira：在营地篝火边摆了小摊，用德语买便宜一成', '冠词看第几格：按它那句话缺的位置选，Ich kaufe … 缺第四格，选 den Tisch。这一级选错不罚', '排句：把打乱的几块排成一句，动词放第二位'],
  8: ['首领「无名的邻居」：在营地东边的门后等你', '紫装：第一次打赢首领必得一件。紫色的笔、护符、词典带一条大词条，写对德语才起作用'],
  9: ['用德语回答它：它问「Was brauchst du?」，用学过的名词回答 Ich brauche einen Stift.', '精英 ◈：每打倒 10–15 只怪来一只，带 3 个词，分写、用、造句三段。打赢必掉精英宝箱，装备从此只在箱子里', '三选一：打倒精英，挑一个强化。只在这一趟有用，回篝火休息就清空', '偏爱的冠词：在角色页选一个，这个冠词的怪第一次选对多回 1 点言灵'],
  10: ['面包集市：雾散了，门通向第 2 区', '技能：墨水风暴和稳住，战斗里按 R / G'],
  11: ['群怪：附近的怪会一起扑上来，按 Tab 换目标', '齐鸣 E：一题打中所有同冠词的怪', '宝箱怪：喊着 Ich muss los!，这回合打不死就跑了', '复数怪：冠词都是 die，要写出复数', '精英新规则「变形者 ◈」：每题都要按句子变形', '商人 Mira：回到面包集市，营地的摊子照开'],
  12: ['天赋：第一个点到手，按 T 点，每 2 级 1 点', '不规则动词也要变位：du nimmst、er nimmt，经验 ×1.3', '任务：按 J 看'],
  13: ['und 一句打两只：Ich möchte einen Tee und eine Tasse.'],
  14: ['连句终结技：用给你的连词把两句连成一句'],
  16: ['篝火日记：用今天打过的 3 个词写两三句，写完给一点经验'],
  17: ['重铸石：精英宝箱里会出，写对一句德语，换掉武器的一条词条'],
  18: ['第 2 区首领「吞秤者」：考价格和数量'],
  21: [
    '现在完成时：动词怪说过去的事，选 haben 还是 sein（23 级前选错不罚）',
    '驿站：在篝火或主城，从大地图免费去走过的地方',
    '秩序会：在铁轨镇广场找 Frau Weber，用 Sie 填登记表',
    '精英新规则「回声 ◈」：只听不看，写出它的词',
  ],
  23: ['连句加 weil、dass、wenn：动词放到句末', '眼镜：第 5 件装备，答错时受伤更少', '鉴定：新得的紫色武器，要在 Mira 那里读懂一句德语，才看得到词条'],
  25: ['刻字孔：紫装和橙装带一个孔，在 Greta 那里填对一句话就刻上', '怪物诅咒：「遗忘」没有提示，「沉默」不能跟读；答对一道难题就破'],
  26: ['盲盒摊：Mira 每天 3 个，只写一句德语，读懂了再买'],
  27: ['锈名怪：过期很久的词，血更多'],
  28: ['零号站台：铁轨镇隐藏的站台，先读规则卡，守住规则奖励更多'],
  30: ['A1 突破试炼：找主城考官，听、读、写、语法各 8 题，对 5 题算过', '终极技能：每场第一次终结技写完整的句子，写对 ×3，有小错 ×1.5'],
  // 0.7 + 0.8 · region bosses and breakthrough trials (区域内容线程).
  38: ['第 4 区首领「登记魔像」：在租屋城登记大厅，问你住哪里、家具放哪里（wo / wohin）'],
  48: ['第 5 区首领「无痛医生」：在泉疗镇的空诊室，问你哪里疼、比昨天好还是差'],
  58: ['第 6 区首领「雾中之船」：在雾港的泊位，问你去哪里、天气怎样、想做什么（würde）'],
  68: ['第 7 区首领「小字条款」：读懂合同再签字'],
  78: ['蚀变①首领「停摆的钟」：在铁轨镇末班站台讲往事，一次的用 als，每次的用 wenn'],
  80: ['A2 突破试炼：找主城考官，过了才能升到 81 级'],
  88: ['第 9 区首领「面试官」：一场面试，理由用 weil'],
  97: ['终极技能最后一档：用提示词自己造句，或写两三句的小段落，写对 ×3，还横扫场上每只怪（要登录）'],
  98: ['第 10 区首领「播报者」：听新闻，回答问题'],
  101: ['主题套装：精英宝箱会出本区的套装件，穿齐 2 件、4 件各有奖励'],
  108: ['蚀变②首领「驳回书」：在租屋城登记大厅，正式投诉和申诉'],
  118: ['第 12 区首领「冷漠」：说出你的感受，说「egal」只会让它更强'],
  120: ['B1 突破试炼：找主城考官，听、读、写、语法四段'],
};

// 0.7–0.8 语法线和新系统 (游戏设计 十六): appended to the level-up banner of their level.
const GRAM_UNLOCK_TEXT: Record<number, string[]> = {
  5: ['否定 kein / nicht：把它的句子改成否定'],
  6: ['物主冠词 mein / dein：词尾和 ein 一样'],
  8: ['情态动词：muss / kann / möchte 放第二位，另一个动词放句尾'],
  10: [
    '时间介词：am Montag、um acht Uhr、im Mai',
    'AI 批改造句（要登录）：在篝火边用一个词写一句，写对算复习',
    'AI 对话（要登录）：找挂「AI」牌子的冒险者用德语聊天，用对的词算复习',
  ],
  20: ['小作文（AI 批改，要登录）：在篝火边写便条和短消息，批改后自己改一遍'],
  12: ['可分动词：Ich stehe um sieben Uhr auf.'],
  14: ['命令式：Geben Sie mir bitte …'],
  15: ['第三格代词 mir / dir：helfen、gefallen、schmecken、gehören', '告示怪、信件怪：身上贴着告示或信，读懂才打得中'],
  21: ['过去式 war / hatte：说过去的状态'],
  24: ['语法秘境：在营地，按元音变化练强变化动词'],
  31: ['介词秘境：先填介词，再选第几格（warten auf + 第四格）'],
  33: ['情态动词过去式：konnte、musste、wollte'],
  35: ['镜像怪：反身代词 mich / dich / sich'],
  37: ['词族秘境：一个词根长出一家（die Fahrt、der Fahrer）'],
  41: ['形容词词尾：ein guter Tee、das gute Brot'],
  43: ['复习伙伴：在营地选一个归名的词陪你，复习题由它来出'],
  81: ['过去式：所有动词都考（ging、nahm、schrieb）'],
  // B2–C1 (游戏设计 四「121–200 级」): grammar line and the new monster kinds.
  121: ['第一虚拟式：转述别人的话（Er sagte, er sei krank.）', '转述怪：用第一虚拟式转述它的话', '观点怪：它先说一个看法，你用德语表态，再说理由'],
  125: ['功能动词结构：eine Entscheidung treffen、Rücksicht nehmen'],
  131: ['不用 werden 的被动：sein + zu、sich lassen、-bar', '数字怪：读图表，说涨了多少（um）、涨到多少（auf）'],
  135: ['书面介词：aufgrund、infolge、angesichts、mithilfe'],
  141: ['hin 和 her：朝说话人来是 her，离开是 hin', '改写怪新题「改成名词式」：weil es regnet → wegen des Regens'],
  161: ['第二虚拟式过去时：Ich hätte dich angerufen. / als ob', '时间线怪：把打乱的记载按先后排好'],
  165: ['sofern、indem、soweit、wohingegen'],
  171: ['zwar … aber、einerseits … andererseits'],
  181: ['三语域怪：同一件事的口语、正式、书面说法'],
  191: ['回顾怪：从走过的路上捡回旧词和旧句式'],
};
// 介词空 (游戏设计 六, rev 707): the cloze sometimes blanks the preposition (+ article) of the word's own sentence.
GRAM_UNLOCK_TEXT[10] = [...(GRAM_UNLOCK_TEXT[10] ?? []), '介词空：填空题有时挖掉介词和冠词（___ Montag → Am）'];
GRAM_UNLOCK_TEXT[15] = [...(GRAM_UNLOCK_TEXT[15] ?? []), '介词空 · 固定格：mit / bei / von / zu / aus / nach / seit + 第三格，für / ohne / gegen / durch / um + 第四格'];
GRAM_UNLOCK_TEXT[32] = [...(GRAM_UNLOCK_TEXT[32] ?? []), '介词空 · 双向介词：在哪里（wo）第三格，去哪里（wohin）第四格'];
GRAM_UNLOCK_TEXT[41] = [...(GRAM_UNLOCK_TEXT[41] ?? []), '介词空 · 动介搭配：warte ___ Bus → auf den'];
GRAM_UNLOCK_TEXT[91] = [...(GRAM_UNLOCK_TEXT[91] ?? []), '介词空 · 第二格：wegen / trotz / während'];
// 技能池 (游戏设计 十): skills handed over by level, and the extra slots.
GRAM_UNLOCK_TEXT[15] = [...(GRAM_UNLOCK_TEXT[15] ?? []), '新技能「拆词」：把长词拆成两部分，破甲 3 下（按 T 换上）'];
GRAM_UNLOCK_TEXT[30] = [...(GRAM_UNLOCK_TEXT[30] ?? []), '技能格 +1（共 3 格）'];
GRAM_UNLOCK_TEXT[41] = [...(GRAM_UNLOCK_TEXT[41] ?? []), '新技能「搭配」：写出固定搭配（warten auf），伤害 ×1.6'];
GRAM_UNLOCK_TEXT[61] = [...(GRAM_UNLOCK_TEXT[61] ?? []), '新技能「格之封印」：按句子变格或变位，伤害 ×1.4，破甲 3 下', '技能格 +1（共 4 格）'];
GRAM_UNLOCK_TEXT[34] = [...(GRAM_UNLOCK_TEXT[34] ?? []), '开口作答 S（可选）：打字题可以按住说，听得懂就算对，算「认得」'];
GRAM_UNLOCK_TEXT[81] = [...(GRAM_UNLOCK_TEXT[81] ?? []), '新技能「听写」：听例句写出缺的词，伤害 ×1.3'];
GRAM_UNLOCK_TEXT[31] = [...(GRAM_UNLOCK_TEXT[31] ?? []), '快答：答得快有天赋加成，慢了不罚', '天赋点：每 3 级 1 点（121 级起每 2 级 1 点）'];
GRAM_UNLOCK_TEXT[81] = [...(GRAM_UNLOCK_TEXT[81] ?? []), '即时战：怪读条出手，约 6 秒一下，读条时答对就打不中你。不想赶时间，在设置里关掉'];
GRAM_UNLOCK_TEXT[81] = [...(GRAM_UNLOCK_TEXT[81] ?? []), '红名怪：看到你就扑上来，被追上直接开打'];
GRAM_UNLOCK_TEXT[141] = [...(GRAM_UNLOCK_TEXT[141] ?? []), '语法星位：在天赋页，过了一条语法的试炼就能点亮，这条的题伤害 +10%'];
GRAM_UNLOCK_TEXT[83] = [...(GRAM_UNLOCK_TEXT[83] ?? []), '发音怪：专考难发的音，r 和 l、ü 和 ö、ich 和 sch'];
// 短句 / 俚语 技能 (瘦身 2026-11-25: the 秘术栏 became two pool skills).
GRAM_UNLOCK_TEXT[3] = [...(GRAM_UNLOCK_TEXT[3] ?? []), '短句卡：打散残句怪就收一张，战斗里打出整句生效，每场一次'];
GRAM_UNLOCK_TEXT[33] = [...(GRAM_UNLOCK_TEXT[33] ?? []), '短句和俚语：喊了不再占回合'];
GRAM_UNLOCK_TEXT[50] = [...(GRAM_UNLOCK_TEXT[50] ?? []), '俚语：只对写明的场合管用，用错会反噬'];
GRAM_UNLOCK_TEXT[21] = [...(GRAM_UNLOCK_TEXT[21] ?? []), '说服（AI 对话，要登录）：用德语说服房东、书记员、室友'];
GRAM_UNLOCK_TEXT[34] = [...(GRAM_UNLOCK_TEXT[34] ?? []), '耳机：第 6 件装备，听力题伤害更高', '听段怪：写出它的词，它就放一段话，不给文字，听懂了回答问题'];
GRAM_UNLOCK_TEXT[91] = [...(GRAM_UNLOCK_TEXT[91] ?? []), '盲听：它说一句话不给文字，写出缺的词'];
GRAM_UNLOCK_TEXT[62] = [...(GRAM_UNLOCK_TEXT[62] ?? []), '言石：在篝火用碎片合成，每颗刻一条学过的语法，镶进紫装或橙装'];
// 小作文分文体 (1.0.115): the kinds of text grow with the level, see data/essayTasks.ts.
GRAM_UNLOCK_TEXT[31] = [...(GRAM_UNLOCK_TEXT[31] ?? []), '小作文新文体：邮件，约 40 词'];
GRAM_UNLOCK_TEXT[81] = [...(GRAM_UNLOCK_TEXT[81] ?? []), '小作文新文体：论坛发言，约 80 词，说看法和理由'];
GRAM_UNLOCK_TEXT[101] = [...(GRAM_UNLOCK_TEXT[101] ?? []), '小作文新文体：投诉信和正式信，约 100 词'];
GRAM_UNLOCK_TEXT[141] = [...(GRAM_UNLOCK_TEXT[141] ?? []), '小作文新文体：读者来信和讲话稿，约 150 词'];
// 改写题 (Lucas 2026-12-10 选 14): the 改写怪 from 13, one more kind at each of these levels.
GRAM_UNLOCK_TEXT[13] = [...(GRAM_UNLOCK_TEXT[13] ?? []), '改写怪：按要求改写它的话，整句写出来（Heute gehe ich …）'];
GRAM_UNLOCK_TEXT[17] = [...(GRAM_UNLOCK_TEXT[17] ?? []), '改写怪新题「加情态动词」：Ich schwimme gut. + können → Ich kann gut schwimmen.'];
GRAM_UNLOCK_TEXT[32] = [...(GRAM_UNLOCK_TEXT[32] ?? []), '改写怪新题「改成完成时」：Ich kaufe ein Brot. → Ich habe ein Brot gekauft.'];
GRAM_UNLOCK_TEXT[36] = [...(GRAM_UNLOCK_TEXT[36] ?? []), '改写怪新题「用 weil 连成一句」：动词放到从句最后'];
GRAM_UNLOCK_TEXT[82] = [...(GRAM_UNLOCK_TEXT[82] ?? []), '改写怪新题「改成被动」：Man repariert das Auto. → Das Auto wird repariert.'];
GRAM_UNLOCK_TEXT[86] = [...(GRAM_UNLOCK_TEXT[86] ?? []), '改写怪新题「并成关系从句」：Das ist der Mann, der neben mir wohnt.'];
for (const [lv, lines] of Object.entries(GRAM_UNLOCK_TEXT)) UNLOCK_TEXT[Number(lv)] = [...(UNLOCK_TEXT[Number(lv)] ?? []), ...lines];
