// 造句给情境和小要求 (游戏设计 三「手机复习页」教学评估第二版 ③, 手机复习页教学评估 7, Lucas 2026-12-10 按推荐): the
// phone's 造句 asks for a sentence in a concrete situation of the word's 生活情境 (a new place to use it, not the
// example just filled in), and from level 21 one small grammar requirement out of the entries already lit. Both go to
// the AI as the task (ai-tutor 'grade' looks at the task first). Situations and requirements turn with the word's
// answers, so the next review asks another one.

import type { Word } from './types';
import { ENTRY_DEFS } from '../data/rulesBookDefs';

/** 3–4 concrete situations for each 生活情境 of the word list (the 情境 column). */
const SCENES: Record<string, string[]> = {
  通用: ['周末和朋友约着出去，在微信上商量', '下课后和同学聊今天过得怎么样', '室友问你晚上有什么打算', '同事午休时跟你闲聊'],
  旅行天气自然: ['朋友问你假期去哪儿玩了', '你在火车上和邻座聊今天的天气', '你给家里人打电话，说说这边的天气', '你和朋友商量周末去郊外徒步'],
  社会政治辩论: ['课上讨论一条新闻，老师问你的看法', '你和德国同学聊一个社会话题', '讨论会上你说说你同意还是反对', '朋友问你怎么看最近的一项新规定'],
  讨论说理: ['你和室友讨论家务怎么分', '同学请你帮他出个主意', '你向老师解释你为什么这样做', '你和朋友意见不一样，你说说你的理由'],
  人际情感: ['你跟好朋友说说最近的心情', '你安慰一个心情不好的朋友', '你给很久没联系的朋友发消息', '你和恋人商量周末怎么过'],
  身体看病: ['你在诊所跟医生说哪里不舒服', '你打电话给诊所约看病的时间', '你跟老板请病假', '朋友问你感冒好点了没有'],
  文化艺术科学教育: ['你跟同学说说你在学的专业', '你推荐朋友去看一个展览', '你在课上介绍一本你读过的书', '你和朋友聊最近看的一部纪录片'],
  新闻社会: ['你跟同事聊今天看到的一条新闻', '你给家里人讲讲德国这边最近发生的事', '朋友问你最近在关注什么新闻'],
  住房家具: ['你刚搬进合租公寓，室友带你看厨房', '房东来看房子，你跟他说哪里有问题', '你在找房子，给房东发消息问情况', '朋友来你家，你带他看你的房间'],
  作息爱好: ['朋友问你周末一般做什么', '你跟新认识的人聊你的爱好', '你约朋友晚上一起去看电影', '你跟室友说说你每天的作息'],
  求职职场: ['面试时你介绍自己的经验', '你跟同事商量一项工作怎么分工', '你给老板写邮件说工作进度', '新同事问你公司里的规矩'],
  日常物品: ['你找不到东西，问室友有没有看见', '你跟朋友借一样东西', '你在店里描述你想要的东西', '你收拾行李，跟家人说要带什么'],
  经济金钱消费环境: ['你和朋友聊这边的东西涨价了多少', '你跟室友商量每个月怎么省钱', '课上谈环保和消费，你说说你的做法', '你跟家里人说说你每个月的开销'],
  媒体科技: ['你的手机出了问题，向朋友求助', '你推荐同学用一个好用的 App', '你跟朋友聊最近在网上看到的东西', '你给客服写消息说网络的问题'],
  办手续: ['你在市民服务中心办住址登记', '你在外管局问居留许可要什么材料', '你给政府部门写邮件问申请办到哪一步了', '你打电话约办事的时间'],
  吃喝: ['你在餐馆点菜', '朋友问你晚饭想吃什么', '你请朋友来家里吃饭', '你在超市给室友打电话问要买什么'],
  购物付钱: ['你在店里问价格和尺码', '你去店里退一件不合适的东西', '你在收银台付钱', '你跟朋友说说你今天买了什么'],
  银行保险合同: ['你在银行开账户', '你打电话问保险管哪些情况', '签手机合同前你问清楚条件', '你给房东写消息说押金的事'],
  方向和城里的地方: ['你在街上问路', '你告诉朋友怎么到你家', '你给刚来的同学介绍附近有什么', '你跟朋友约在城里见面'],
  交通: ['火车晚点了，你给朋友发消息', '你在车站问工作人员怎么换乘', '你跟同事说你每天怎么上班', '你骑车跟人轻轻撞了一下，跟对方说明情况'],
  问候和自我介绍: ['第一天上德语课，你介绍你自己', '你跟新邻居打招呼', '在聚会上认识新朋友', '你给新同事介绍你的家人'],
  时间日期: ['你和朋友约见面的时间', '你打电话给诊所改预约时间', '你告诉同事你哪天休假', '你跟室友说说你这周的安排'],
  数字: ['你在店里问东西多少钱', '你告诉别人你的电话号码和地址', '你跟朋友说要买多少东西', '你填表时说你多大、在这里住了多久'],
  文章群怪: ['你给老师写邮件，客气地提一个请求', '你跟房东商量一件事', '你在办公室请同事帮个忙', '你确认一下自己没听错对方的意思'],
};

export interface ComposeReq {
  /** From this level on (the entry's 点亮 level or later). */
  lv: number;
  /** Shown to the player: 「小要求：…」. */
  text: string;
  /** Told to the AI as part of the task. */
  ai: string;
  /** The 语法书 entry (src/data/rulesBookDefs.ts). */
  book: string;
}

/** Small requirements, in the order they open. From 21 on; the six opened last take turns. */
export const COMPOSE_REQS: ComposeReq[] = [
  { lv: 21, text: '用完成时（haben / sein + 分词）', ai: '用完成时（Perfekt）', book: 'perfekt' },
  { lv: 23, text: '用 weil 说一个原因', ai: '用 weil 从句说原因', book: 'subClause' },
  { lv: 23, text: '用一个 dass 从句', ai: '用 dass 从句', book: 'subClause' },
  { lv: 33, text: '用 konnte、musste 或 wollte 说过去的事', ai: '用情态动词的过去式（konnte / musste / wollte）', book: 'praetModal' },
  { lv: 39, text: '说一件你每天、每周或者第一次做的事', ai: '用 jeden Tag、jede Woche、zum ersten Mal 这类时间说法', book: 'timeAdv' },
  { lv: 45, text: '用 deshalb 或 trotzdem 把两件事连起来', ai: '用 deshalb 或 trotzdem', book: 'connAdv' },
  { lv: 47, text: '用 nichts、nie 或 niemand 说一句否定的话', ai: '用 nichts、nie 或 niemand', book: 'negWord' },
  { lv: 55, text: '用 würde、könnte 或 hätte 客气地说，或者说一个愿望', ai: '用第二虚拟式（würde / könnte / hätte）', book: 'k2' },
  { lv: 61, text: '用 werden 说以后的打算', ai: '用将来时（werden + 原形）', book: 'future' },
  { lv: 63, text: '用一个关系从句（der / die / das …）', ai: '用关系从句', book: 'relative' },
  { lv: 65, text: '用被动（werden + 分词）', ai: '用被动态', book: 'passive' },
  { lv: 67, text: '用 zu + 原形（比如 Ich habe vor, … zu …）', ai: '用 zu 不定式', book: 'zuInf' },
  { lv: 71, text: '用 nachdem 或 bevor', ai: '用 nachdem 或 bevor 从句', book: 'nachdem' },
  { lv: 73, text: '用间接疑问句（Weißt du, ob / wann …）', ai: '用间接疑问句', book: 'indirect' },
  { lv: 81, text: '用过去式（Präteritum）讲一件事', ai: '用过去式（Präteritum）', book: 'praet' },
  { lv: 91, text: '用 so … dass', ai: '用 so … dass', book: 'sodass' },
  { lv: 95, text: '用 ohne … zu 或 statt … zu', ai: '用 ohne … zu 或 statt … zu', book: 'ohneZu' },
  { lv: 111, text: '用成对的连词（nicht nur … sondern auch、entweder … oder）', ai: '用成对的连词（nicht nur … sondern auch 等）', book: 'dblConj' },
  { lv: 111, text: '用 während 或 seit 从句', ai: '用 während 或 seit 从句', book: 'tempClause' },
  { lv: 121, text: '用 müsste 或 dürfte 表示推测', ai: '用情态动词表示推测（müsste / dürfte）', book: 'modalSubj' },
  { lv: 126, text: '用 als ob 或 als hätte / als wäre 说「好像……」', ai: '用 als ob（或 als + 第二虚拟式）', book: 'alsOb' },
  { lv: 127, text: '用 während、dagegen 或 im Gegensatz zu 比较两样东西', ai: '用表示对比的词（während、dagegen、im Gegensatz zu 等）', book: 'contrast' },
  { lv: 129, text: '用 je nachdem、ansonsten 或 es sei denn 说一个条件', ai: '用 je nachdem、ansonsten 或 es sei denn', book: 'condAlt' },
  { lv: 131, text: '不用 werden 的被动（ist … zu …、lässt sich …）', ai: '用不带 werden 的被动（sein + zu / sich lassen）', book: 'passAlt' },
  { lv: 161, text: '用虚拟式过去时说一件没发生的事（hätte … / wäre …）', ai: '用第二虚拟式过去时', book: 'k2Past' },
  { lv: 171, text: '用 zwar … aber 先让一步，再说你的看法', ai: '用 zwar … aber', book: 'concess' },
];

const REQ_FROM = 21;
const REQ_WINDOW = 6;

export interface ComposeTask {
  /** 情境 (Chinese). */
  scene: string;
  req?: ComposeReq;
  /** The task line for the AI (ai-tutor clips it at 200 characters). */
  task: string;
}

/** A small stable number for the word, so words do not all start on the same situation. */
function seed(id: string): number {
  let x = 0;
  for (let i = 0; i < id.length; i++) x = (x * 31 + id.charCodeAt(i)) % 9973;
  return x;
}

/** The situation and requirement for writing a sentence with `w` at `level`; `turn` moves both on (the word's answers,
 *  plus one for each 「换个情境」). */
export function composeTask(w: Word, level: number, turn: number): ComposeTask {
  const list = SCENES[w.sit ?? ''] ?? SCENES['通用'];
  const k = seed(w.id) + Math.max(0, Math.floor(turn));
  const scene = list[k % list.length];
  const open = level >= REQ_FROM ? COMPOSE_REQS.filter((r) => r.lv <= level) : [];
  const recent = open.slice(-REQ_WINDOW);
  const req = recent.length ? recent[k % recent.length] : undefined;
  const name = w.art ? `${w.art} ${w.de}` : w.de;
  const task = `情境：${scene}。用 ${name}（${w.zh}）写一句你在这个情境里会说的话${req ? `，要求：${req.ai}` : ''}。`;
  return { scene, req, task: task.slice(0, 200) };
}

/** Every requirement's 语法书 entry exists (checked by the tests). */
export function composeReqBooksOk(): boolean {
  const ids = new Set(ENTRY_DEFS.map((d) => d.id));
  return COMPOSE_REQS.every((r) => ids.has(r.book) && (ENTRY_DEFS.find((d) => d.id === r.book)?.lv ?? 999) <= r.lv);
}
