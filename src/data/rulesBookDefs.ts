// 规律书骨架 (moved from src/ui/rulesBook.ts in 1.0.78 so core code can map questions to entries without importing UI).
// Two parts (词法 / 句法), eight chapters (语法补全 9 added 副词和小词 as the fifth), each entry easy → hard and tagged with its CEFR level and the game level
// from which battles ask it. See src/ui/rulesBook.ts for how the text is merged in.
import type { GramSys } from '../core/gram/task';

export type Cefr = 'A1' | 'A2' | 'B1' | 'B2';

export interface Chapter {
  n: number;
  part: '词法' | '句法';
  title: string;
  /** One line under the chapter title: where it sits in the whole of German. */
  sub: string;
}

export const CHAPTERS: Chapter[] = [
  { n: 1, part: '词法', title: '名词、冠词和形容词', sub: '名词有性和数，冠词和形容词跟着它变。' },
  { n: 2, part: '词法', title: '代词', sub: '代替名词的小词，也跟着格变。' },
  { n: 3, part: '词法', title: '动词', sub: '变位、时态、语态和虚拟式：德语句子的发动机。' },
  { n: 4, part: '词法', title: '构词', sub: '前缀、后缀和复合词：看懂一个词怎么拼出来。' },
  { n: 5, part: '词法', title: '副词和小词', sub: '不变形的小词：说时间、地点、方式，也说说话人的语气。' },
  { n: 6, part: '句法', title: '格由谁决定', sub: '同一个名词用哪一格，看它在句子里给谁当什么。' },
  { n: 7, part: '句法', title: '介词', sub: '介词定格，也定意思。' },
  { n: 8, part: '句法', title: '语序和从句', sub: '动词放哪里，是德语句子最硬的规矩。' },
];

export interface EntryDef {
  id: string;
  ch: number;
  /** Short label in the table of contents. */
  tab: string;
  /** Page title; old pages keep their own. */
  title?: string;
  cefr: Cefr;
  /** From this level the entry is 「点亮」 (battles ask it). Below it the entry is grey, still open. */
  lv: number;
  /** 规则怪谈 boards that belong here: shown folded, lit when seen, and a wrong answer of that kind jumps here. */
  boards?: GramSys[];
  /** Related entries (ids). */
  see?: string[];
}

/** The book, in reading order. Old page ids (g*, c*, p*) are kept so old links still land. */
export const ENTRY_DEFS: EntryDef[] = [
  // 一 名词、冠词和形容词
  // 考纲对照 6 (Lucas 2026-12-10): 体系页「里子」, first in their chapters
  { id: 'signal', ch: 1, tab: '一套信号词尾', title: '一套信号词尾：der / er、den / ihn、dem / ihm', cefr: 'A1', lv: 1, see: ['c1', 'c2', 'dieser', 'adj'] },
  { id: 'g0', ch: 1, tab: '名词有三种性', cefr: 'A1', lv: 1, see: ['g1', 'g6', 'plural'] },
  { id: 'articleUse', ch: 1, tab: 'der、ein 还是不用', title: '什么时候用 der，什么时候用 ein，什么时候不用冠词', cefr: 'A1', lv: 1, boards: ['artUse'], see: ['g0', 'kein', 'c1'] },
  { id: 'g6', ch: 1, tab: '复合词', cefr: 'A1', lv: 1, see: ['g0'] },
  { id: 'g1', ch: 1, tab: '一定是 die 的词尾', cefr: 'A1', lv: 1, boards: ['artSuffix'], see: ['g2', 'suffix'] },
  { id: 'g2', ch: 1, tab: '多半是 die 的词尾', cefr: 'A1', lv: 1, see: ['g1'] },
  { id: 'g3', ch: 1, tab: 'das 的词尾', cefr: 'A1', lv: 1, see: ['g4'] },
  { id: 'g4', ch: 1, tab: 'der 的词尾', cefr: 'A2', lv: 1, see: ['g3'] },
  { id: 'g5', ch: 1, tab: '按意思分', cefr: 'A1', lv: 1 },
  { id: 'plural', ch: 1, tab: '复数怎么变', title: '复数：五种词尾，冠词一律 die', cefr: 'A1', lv: 11, see: ['g0', 'c1'] },
  { id: 'c1', ch: 1, tab: '冠词变格表', cefr: 'A1', lv: 7, see: ['c0', 'kein', 'mein', 'adj'] },
  { id: 'kein', ch: 1, tab: 'kein：没有', title: 'kein：名词的否定', cefr: 'A1', lv: 5, boards: ['kein'], see: ['nicht', 'c1'] },
  { id: 'mein', ch: 1, tab: 'mein、dein：物主冠词', title: '物主冠词：mein、dein、sein、ihr', cefr: 'A1', lv: 6, boards: ['mein'], see: ['c1'] },
  { id: 'numbers', ch: 1, tab: '数字和钟点', title: '数字和钟点：个位在前，halb acht 是七点半', cefr: 'A1', lv: 10, boards: ['uhr'], see: ['ordinal', 'p4'] },
  { id: 'ordinal', ch: 1, tab: '数字、日期和年龄', title: '序数词、日期和年龄', cefr: 'A1', lv: 10, boards: ['datum'], see: ['p4'] },
  { id: 'measure', ch: 1, tab: '数量和单位', title: '数量和单位：zwei Kilo Äpfel、ein Glas Wasser', cefr: 'A1', lv: 12, boards: ['measure'], see: ['numbers', 'plural'] },
  { id: 'dieser', ch: 1, tab: 'dieser、welcher、jeder', title: 'dieser、welcher、jeder：跟 der 一样变', cefr: 'A2', lv: 31, boards: ['dieser'], see: ['c1', 'adj'] },
  { id: 'adj', ch: 1, tab: '形容词词尾', title: '形容词词尾：冠词露了，形容词就省事', cefr: 'A2', lv: 41, boards: ['adj'], see: ['c1', 'dieser'] },
  { id: 'compare', ch: 1, tab: '比较级和最高级', title: '比较级和最高级', cefr: 'A2', lv: 41, boards: ['compare'] },
  { id: 'g7', ch: 1, tab: '冠词不同意思不同', cefr: 'B1', lv: 81, boards: ['artSense'] },
  { id: 'partAdj', ch: 1, tab: '分词当形容词', title: '分词当形容词：die schlafende Stadt', cefr: 'B1', lv: 81, boards: ['partAdj'], see: ['adj', 'perfekt', 'longAttr'] },
  // 考纲对照 第二版 8 (Lucas 2026-12-10)
  { id: 'quantDet', ch: 1, tab: 'manche、ein paar', title: 'manche、ein paar、wenige、irgendwelche：说「有些、几个」', cefr: 'A2', lv: 41, boards: ['quantDet'], see: ['quantAdj', 'kein', 'irgend'] },
  { id: 'quantAdj', ch: 1, tab: 'alle、viele + 形容词', title: 'alle、viele 后面的形容词词尾', cefr: 'B1', lv: 83, boards: ['quantAdj'], see: ['adj', 'dieser'] },
  { id: 'nomAdj', ch: 1, tab: '形容词变名词', title: '形容词变名词：der Deutsche、etwas Gutes', cefr: 'B1', lv: 101, boards: ['nomAdj'], see: ['adj'] },
  { id: 'nDecl', ch: 1, tab: 'n 变化名词', title: 'n 变化名词：den Kunden、dem Herrn', cefr: 'B1', lv: 101, boards: ['nDecl'], see: ['c1'] },

  // 二 代词
  { id: 'c2', ch: 2, tab: '人称代词表', cefr: 'A1', lv: 7, boards: ['persAcc'], see: ['c3', 'mirror', 'demPron'] },
  // A1–B1 考纲对照 1 (Lucas 2026-12-10): der / die / das standing alone
  { id: 'demPron', ch: 2, tab: 'Den nehme ich.', title: '指示代词：der、die、das 单独用（Den nehme ich.）', cefr: 'A1', lv: 12, boards: ['demPron'], see: ['c2', 'c1', 'dieser', 'einer'] },
  { id: 'einer', ch: 2, tab: 'einer、eins、meins', title: 'einer、eins、meins：名词省掉以后', cefr: 'A2', lv: 31, boards: ['einer'], see: ['c2', 'mein', 'kein'] },
  { id: 'man', ch: 2, tab: 'man、jemand、es gibt', title: 'man、jemand、niemand 和 es gibt', cefr: 'A1', lv: 16, boards: ['man'], see: ['esPlace'] },
  { id: 'mirror', ch: 2, tab: '反身代词', title: '反身代词：mich、dich、sich', cefr: 'A2', lv: 35, boards: ['mirror'], see: ['c2'] },
  { id: 'daWo', ch: 2, tab: 'darauf、worauf', title: 'da- 和 wo- 加介词：darauf、worauf', cefr: 'A2', lv: 41, boards: ['daWo'], see: ['p5'] },
  { id: 'irgend', ch: 2, tab: 'irgendwo、irgendwann', title: 'irgend-：irgendwo、irgendwann、irgendjemand', cefr: 'A2', lv: 57, boards: ['irgend'], see: ['man'] },
  { id: 'relative', ch: 2, tab: '关系代词', title: '关系代词和关系从句', cefr: 'A2', lv: 63, boards: ['relative'], see: ['subClause', 'c1', 'relWas'] },
  { id: 'relWas', ch: 2, tab: 'alles, was', title: 'was 和 wo 引出的关系从句：alles, was …', cefr: 'B1', lv: 97, boards: ['relWas'], see: ['relative'] },
  { id: 'esPlace', ch: 2, tab: 'es 占位', title: 'es 占位：Es freut mich, dass …', cefr: 'B1', lv: 81, boards: ['esPlace'], see: ['man', 'subClause'] },
  { id: 'einander', ch: 2, tab: 'einander', title: 'einander：互相（miteinander、voneinander）', cefr: 'B1', lv: 81, boards: ['einander'], see: ['mirror'] },

  // 三 动词
  { id: 'tenses', ch: 3, tab: '时态总览', title: '时态、语式、语态总览', cefr: 'A1', lv: 1, see: ['present', 'perfekt', 'praet', 'k2', 'passive'] },
  { id: 'verbForms', ch: 3, tab: '动词的几个形式', title: '动词的几个形式：fahren – fährt – fuhr – gefahren – führe', cefr: 'A2', lv: 1, see: ['ablaut', 'praet', 'perfekt', 'k2'] },
  { id: 'present', ch: 3, tab: '现在时变位、sein、haben', title: '现在时变位，和 sein、haben', cefr: 'A1', lv: 1, see: ['ablaut', 'v2'] },
  { id: 'gerade', ch: 3, tab: '正在：gerade', title: '「正在」：gerade 和 am … sein', cefr: 'A1', lv: 6, boards: ['gerade'], see: ['present', 'perfekt'] },
  { id: 'wissen', ch: 3, tab: 'wissen 还是 kennen', title: 'wissen 还是 kennen：知道一件事，认识一个人', cefr: 'A1', lv: 18, boards: ['wissen'], see: ['present', 'subClause'] },
  { id: 'ablaut', ch: 3, tab: '强变化动词换元音', title: '强变化动词：du 和 er 换元音', cefr: 'A1', lv: 24, boards: ['ablaut'], see: ['present'] },
  { id: 'modal', ch: 3, tab: '情态动词', title: '情态动词：muss、kann、möchte', cefr: 'A1', lv: 8, boards: ['modal'], see: ['klammer'] },
  { id: 'sep', ch: 3, tab: '可分动词', title: '可分动词：前缀跑到句尾', cefr: 'A1', lv: 12, boards: ['sep'], see: ['g8', 'klammer'] },
  { id: 'imp', ch: 3, tab: '命令式', title: '命令式：请人做事', cefr: 'A1', lv: 14, boards: ['imp'] },
  { id: 'perfekt', ch: 3, tab: '完成时', title: '完成时：haben / sein + 过去分词', cefr: 'A1', lv: 21, see: ['ablaut', 'klammer', 'g8'] },
  { id: 'praetSein', ch: 3, tab: 'war、hatte', title: '说过去：war 和 hatte', cefr: 'A2', lv: 21, boards: ['praetSein'], see: ['perfekt'] },
  { id: 'praetModal', ch: 3, tab: 'konnte、musste', title: '情态动词过去式：konnte、musste', cefr: 'A2', lv: 33, boards: ['praetModal'] },
  { id: 'k2', ch: 3, tab: '第二虚拟式', title: '第二虚拟式：hätte、wäre、würde', cefr: 'A2', lv: 55, boards: ['k2'] },
  { id: 'future', ch: 3, tab: '将来时', title: '将来时 werden：以后和猜测', cefr: 'B1', lv: 61, boards: ['future'], see: ['futur2'] },
  { id: 'passive', ch: 3, tab: '被动', title: '被动：werden + 过去分词', cefr: 'B1', lv: 65, boards: ['passive', 'passPast', 'passPerf'], see: ['passAlt', 'modalCombo', 'werdenAll'] },
  { id: 'werdenAll', ch: 3, tab: 'werden 三种用法', title: 'werden 的三种用法：变成、将来、被动', cefr: 'B1', lv: 66, boards: ['werden3'], see: ['future', 'passive', 'k2'] },
  { id: 'passImp', ch: 3, tab: '没有主语的被动', title: '没有主语的被动：Hier wird nicht geraucht', cefr: 'B1', lv: 69, boards: ['passImp'], see: ['passive', 'man'] },
  { id: 'zuInf', ch: 3, tab: 'zu + 原形', title: 'zu + 原形、um … zu', cefr: 'B1', lv: 67, boards: ['zuInf'] },
  { id: 'plq', ch: 3, tab: '过去完成时', title: '过去完成时：过去的过去', cefr: 'B1', lv: 71, boards: ['plq'], see: ['nachdem'] },
  { id: 'lassen', ch: 3, tab: 'lassen', title: 'lassen：让别人做', cefr: 'B1', lv: 75, boards: ['lassen'] },
  { id: 'perceive', ch: 3, tab: 'sehen、hören + 原形', title: '感知动词 + 原形：Ich höre ihn singen', cefr: 'B1', lv: 77, boards: ['perceive'], see: ['lassen', 'modal'] },
  { id: 'praet', ch: 3, tab: '过去式（所有动词）', title: '书面的过去式', cefr: 'B1', lv: 81, boards: ['praet'], see: ['praetSein'] },
  { id: 'modalCombo', ch: 3, tab: '情态动词叠用', title: '情态动词和完成时、被动叠用', cefr: 'B1', lv: 81, boards: ['modalCombo'], see: ['modal', 'perfekt', 'passive'] },
  { id: 'brauchenZu', ch: 3, tab: 'brauchen nicht zu、scheinen zu', title: '「不必」和「好像」：nicht brauchen zu、scheinen zu', cefr: 'B1', lv: 88, boards: ['brauchenZu'], see: ['modal', 'zuInf'] },
  { id: 'k1', ch: 3, tab: '第一虚拟式', title: '第一虚拟式：转述别人的话', cefr: 'B2', lv: 121, boards: ['k1'] },
  { id: 'modalSubj', ch: 3, tab: '情态动词表推测', title: '情态动词表推测：Er muss krank sein', cefr: 'B2', lv: 121, boards: ['modalGuess'], see: ['modal', 'futur2'] },
  { id: 'k2Strong', ch: 3, tab: 'käme、gäbe、wüsste', title: '强变化动词的第二虚拟式：käme、gäbe、wüsste', cefr: 'B2', lv: 123, boards: ['k2Strong'], see: ['k2', 'k2Past', 'condV1', 'alsOb'] },
  // 1.0.114 语法书补全 (Lucas 2026-12-24): was one item each in k2Strong and k2Past
  { id: 'alsOb', ch: 3, tab: 'als ob、als hätte', title: '好像：als ob … / als hätte …', cefr: 'B2', lv: 126, boards: ['alsOb'], see: ['k2', 'k2Past', 'brauchenZu'] },
  { id: 'fvg', ch: 3, tab: '功能动词结构', title: '功能动词结构：名词定动词', cefr: 'B2', lv: 125, boards: ['fvg'], see: ['comboTable', 'nominal'] },
  { id: 'passAlt', ch: 3, tab: '不用 werden 的被动', title: '不用 werden 的被动', cefr: 'B2', lv: 131, boards: ['passAlt'], see: ['passive'] },
  { id: 'zuPerf', ch: 3, tab: 'zu 不定式完成、被动', title: 'zu 不定式的完成式和被动：gefunden zu haben、eingeladen zu werden', cefr: 'B2', lv: 133, boards: ['zuPerf'], see: ['zuInf', 'perfekt', 'passive'] },
  { id: 'futur2', ch: 3, tab: '将来完成时', title: '将来完成时：猜已经发生的事', cefr: 'B2', lv: 141, boards: ['fut2'], see: ['future', 'modalSubj'] },
  { id: 'modalPerf', ch: 3, tab: 'hätte … sollen', title: '情态动词的完成时：hätte … machen sollen', cefr: 'B2', lv: 151, boards: ['modalPerf'], see: ['modalCombo', 'k2Past'] },
  { id: 'k2Past', ch: 3, tab: '虚拟式过去时', title: '第二虚拟式过去时：本来会……', cefr: 'B1', lv: 101, boards: ['k2Past'], see: ['k2', 'passK2', 'alsOb'] },
  { id: 'passK2', ch: 3, tab: 'worden wäre', title: '被动的虚拟式：wäre … worden', cefr: 'B2', lv: 161, boards: ['passK2'], see: ['k2Past', 'passive'] },

  // 四 构词
  { id: 'g8', ch: 4, tab: '前缀', cefr: 'A2', lv: 12, see: ['sep', 'hinHer'] },
  { id: 'suffix', ch: 4, tab: '后缀的意思', title: '后缀：看词尾猜意思', cefr: 'A2', lv: 1, see: ['g1', 'g3', 'g4'] },
  { id: 'wordfam', ch: 4, tab: '词族', title: '词族：一个词根长出一家', cefr: 'A2', lv: 37, boards: ['wordfam'], see: ['g8', 'suffix'] },
  { id: 'nominal', ch: 4, tab: '名词化（书面语）', title: '名词化：Weil es regnete → Wegen des Regens', cefr: 'B2', lv: 145, boards: ['nominal'], see: ['nomPrep', 'fvg', 'suffix'] },

  // 五 副词和小词 (语法补全 9)
  { id: 'adverbs', ch: 5, tab: '副词总览', title: '副词：不变形的小词', cefr: 'A1', lv: 1, see: ['timeAdv', 'degree', 'negWord', 'negAdv', 'particles', 'hinHer', 'connAdv'] },
  // 1.0.114 语法书补全 (Lucas 2026-12-24): what is said every day and had no page
  { id: 'timeAdv', ch: 5, tab: '每天、下周、第一次', title: '时间和次数：morgens、heute Abend、zum ersten Mal', cefr: 'A2', lv: 39, boards: ['timeAdv'], see: ['p4', 'timePrep', 'ordinal'] },
  { id: 'degree', ch: 5, tab: 'sehr、viel、zu、genug', title: '程度：sehr、viel、zu、genug', cefr: 'A2', lv: 43, boards: ['degree'], see: ['compare', 'adverbs'] },
  { id: 'negAdv', ch: 5, tab: '还没和不再', title: 'noch nicht、nicht mehr、noch kein', cefr: 'A2', lv: 45, boards: ['negAdv'], see: ['nicht', 'negWord'] },
  { id: 'negWord', ch: 5, tab: 'nichts、nie、gar nicht', title: '否定词：nichts、nie、niemand、gar nicht', cefr: 'A2', lv: 47, boards: ['negWord'], see: ['kein', 'nicht', 'negAdv', 'man'] },
  { id: 'particles', ch: 5, tab: '语气词', title: '语气词：doch、mal、ja、denn', cefr: 'A2', lv: 45, boards: ['particles'] },
  { id: 'hinHer', ch: 5, tab: 'hin 和 her', title: 'hin 和 her：离开还是过来', cefr: 'A2', lv: 53, boards: ['hinHer'], see: ['g8', 'sep'] },

  // 六 格由谁决定
  { id: 'parts', ch: 6, tab: '句子成分', title: '句子成分：谁做、做什么、给谁', cefr: 'A1', lv: 1, see: ['c0', 'c3', 'c4', 'genitive'] },
  { id: 'caseSense', ch: 6, tab: '三格和四格的意思', title: '第三格和第四格到底是什么意思', cefr: 'A1', lv: 1, see: ['c0', 'c3', 'c4', 'p1', 'p2'] },
  { id: 'c0', ch: 6, tab: '四个格', cefr: 'A1', lv: 7, see: ['c1', 'c2', 'c3', 'c4', 'p1', 'p2', 'p3'] },
  { id: 'c3', ch: 6, tab: '要第三格的动词', cefr: 'A1', lv: 15, boards: ['datPron'], see: ['c2'] },
  { id: 'c4', ch: 6, tab: '给谁什么', cefr: 'A2', lv: 35, boards: ['dblObj'], see: ['mittelfeld'] },
  { id: 'genitive', ch: 6, tab: '第二格：谁的', title: '第二格：谁的', cefr: 'B1', lv: 81, boards: ['genitive'], see: ['p6', 'c1'] },

  // 七 介词
  { id: 'p4', ch: 7, tab: '时间和去处', cefr: 'A1', lv: 10, boards: ['timePrep', 'woher'], see: ['ordinal'] },
  { id: 'timePrep', ch: 7, tab: 'vor、in、seit、ab', title: '时间介词：vor 两年前，in 一周后', cefr: 'A1', lv: 10, boards: ['timeSpan'], see: ['p4', 'ordinal'] },
  { id: 'p1', ch: 7, tab: '三格介词', cefr: 'A1', lv: 15, boards: ['prepDat'], see: ['p2', 'p3'] },
  { id: 'p2', ch: 7, tab: '四格介词', cefr: 'A1', lv: 15, boards: ['prepAcc'], see: ['p1', 'p3'] },
  { id: 'p3', ch: 7, tab: '双向介词', cefr: 'A2', lv: 32, boards: ['twoway', 'posVerb'], see: ['p1', 'p2'] },
  { id: 'p5', ch: 7, tab: '动词配介词', cefr: 'A2', lv: 41, boards: ['prep'], see: ['daWo', 'adjPrep', 'comboTable'] },
  { id: 'adjPrep', ch: 7, tab: '形容词名词配介词', title: '形容词和名词配介词：stolz auf、Angst vor', cefr: 'B1', lv: 85, boards: ['adjPrep'], see: ['p5', 'daWo', 'comboTable'] },
  { id: 'comboTable', ch: 7, tab: '固定搭配总表', title: '固定搭配总表：动词、形容词、名词配哪个介词', cefr: 'B1', lv: 41, see: ['p5', 'adjPrep', 'fvg'] },
  { id: 'p6', ch: 7, tab: '二格介词', cefr: 'B1', lv: 91, boards: ['genPrep'], see: ['genitive', 'nomPrep'] },
  { id: 'postPrep', ch: 7, tab: '放在后面的介词', title: '放在后面的介词：meiner Meinung nach', cefr: 'B1', lv: 93, boards: ['postPrep'], see: ['p1', 'p6'] },
  { id: 'nomPrep', ch: 7, tab: '书面介词', title: '书面介词：aufgrund、infolge', cefr: 'B2', lv: 135, boards: ['nomPrep'], see: ['p6'] },

  // 八 语序和从句
  { id: 'sentMap', ch: 8, tab: '句子地图', title: '句子地图：动词站哪儿，其余排哪儿', cefr: 'A1', lv: 1, see: ['v2', 'klammer', 'nicht', 'mittelfeld', 'conj', 'subClause'] },
  { id: 'v2', ch: 8, tab: '动词第二位和疑问句', title: '动词放第二位，疑问句', cefr: 'A1', lv: 7, boards: ['v2'], see: ['klammer', 'subClause'] },
  { id: 'questions', ch: 8, tab: '疑问词', title: '疑问词：wer、wen、wem、welcher、was für ein', cefr: 'A1', lv: 22, boards: ['wfrage'], see: ['v2', 'indirect', 'daWo'] },
  { id: 'klammer', ch: 8, tab: '句框', title: '句框：另一半动词放句尾', cefr: 'A1', lv: 9, boards: ['klammer'], see: ['modal', 'sep', 'perfekt'] },
  { id: 'nicht', ch: 8, tab: 'nicht 放哪里', title: 'nicht 放哪里', cefr: 'A1', lv: 5, boards: ['nicht'], see: ['kein', 'doch'] },
  { id: 'doch', ch: 8, tab: 'ja、nein、doch', title: 'ja、nein、doch：回答否定问句', cefr: 'A1', lv: 19, boards: ['doch'], see: ['nicht'] },
  { id: 'conj', ch: 8, tab: '连词总表', title: '连词总表：动词放哪里分三类', cefr: 'A2', lv: 23, boards: ['conjA'], see: ['subClause', 'connAdv', 'dblConj', 'connTable'] },
  { id: 'subClause', ch: 8, tab: '从句动词放最后', title: '从句：变位动词放最后', cefr: 'A2', lv: 23, boards: ['subOrder'], see: ['conj', 'relative', 'indirect'] },
  { id: 'connAdv', ch: 8, tab: 'deshalb、trotzdem', title: 'deshalb、trotzdem：句首副词', cefr: 'A2', lv: 45, boards: ['connAdv'], see: ['conj', 'connTable'] },
  { id: 'alsWenn', ch: 8, tab: 'als 还是 wenn', title: 'als 还是 wenn', cefr: 'B1', lv: 71, boards: ['alsWenn'], see: ['conj'] },
  { id: 'nachdem', ch: 8, tab: 'nachdem、bevor', title: 'nachdem 和 bevor', cefr: 'B1', lv: 71, boards: ['nachdem'], see: ['plq'] },
  { id: 'indirect', ch: 8, tab: '间接疑问句', title: '间接疑问句：ob 和 w- 词', cefr: 'A2', lv: 73, boards: ['indirect'], see: ['subClause'] },
  { id: 'subConj', ch: 8, tab: 'da、falls、sobald', title: '更多从属连词：da、falls、sobald、solange、auch wenn', cefr: 'B1', lv: 87, boards: ['subConj'], see: ['conj', 'subClause', 'alsWenn'] },
  { id: 'sodass', ch: 8, tab: 'so … dass', title: '结果：so … dass、sodass', cefr: 'B1', lv: 91, boards: ['sodass'], see: ['conj', 'zuInf'] },
  { id: 'ohneZu', ch: 8, tab: 'ohne … zu、statt … zu', title: 'ohne … zu、statt … zu（和 um … zu 一家）', cefr: 'B1', lv: 95, boards: ['ohneZu'], see: ['zuInf'] },
  { id: 'mittelfeld', ch: 8, tab: '句子中间的顺序', title: '句子中间的顺序：时间、原因、方式、地点', cefr: 'B1', lv: 81, boards: ['mittelfeld'], see: ['c4', 'nicht'] },
  { id: 'condV1', ch: 8, tab: '省掉 wenn 的条件句', title: '不用 wenn 的条件句：Hätte ich Zeit, …', cefr: 'B2', lv: 105, boards: ['condV1'], see: ['k2', 'conj', 'k2Strong'] },
  { id: 'dblConj', ch: 8, tab: '成对的连词', title: '成对的连词：entweder … oder', cefr: 'B1', lv: 85, boards: ['dblConj'], see: ['conj'] },
  { id: 'tempClause', ch: 8, tab: 'während、seit、bis', title: '时间从句：während、seit、bis', cefr: 'B1', lv: 89, boards: ['tempClause'], see: ['nachdem', 'contrast'] },
  { id: 'concess', ch: 8, tab: '虽然……但是', title: '让步：zwar … aber、einerseits … andererseits', cefr: 'B1', lv: 105, boards: ['concess'], see: ['contrast', 'connTable'] },
  { id: 'longAttr', ch: 8, tab: '长分词定语', title: '长分词定语：der von ihm geschriebene Brief', cefr: 'B2', lv: 121, boards: ['longAttr'], see: ['partAdj', 'relative'] },
  { id: 'partPhrase', ch: 8, tab: '分词短语、zu + 分词', title: '分词短语和 zu + 分词：die zu erledigende Arbeit', cefr: 'B2', lv: 137, boards: ['partPhrase'], see: ['partAdj', 'longAttr'] },
  { id: 'b2Conj', ch: 8, tab: 'sofern、indem', title: 'sofern、indem、soweit', cefr: 'B2', lv: 165, boards: ['b2Conj'], see: ['connTable'] },
  // 1.0.114 语法书补全 (Lucas 2026-12-24): B2 the textbooks teach and the book had no page for; connTable is the map of them all
  { id: 'contrast', ch: 8, tab: '对比：dagegen', title: '对比：während、dagegen、stattdessen、im Gegensatz zu', cefr: 'B2', lv: 127, boards: ['contrast'], see: ['tempClause', 'concess', 'ohneZu', 'connTable'] },
  { id: 'condAlt', ch: 8, tab: '条件：je nachdem', title: '条件的其他说法：bei、ansonsten、je nachdem、vorausgesetzt', cefr: 'B2', lv: 129, boards: ['condAlt'], see: ['k2', 'condV1', 'subConj', 'connTable'] },
  { id: 'textLink', ch: 8, tab: '把句子连成文章', title: '把句子连成文章：dieser、dabei、dadurch', cefr: 'B2', lv: 139, boards: ['textLink'], see: ['daWo', 'connAdv', 'v2', 'connTable'] },
  { id: 'connTable', ch: 8, tab: '连接词：按意思查', title: '连接词总表：按意思查（原因、结果、对比……）', cefr: 'B2', lv: 121, see: ['conj', 'connAdv', 'sodass', 'concess', 'contrast', 'condAlt', 'b2Conj', 'tempClause'] },
];
