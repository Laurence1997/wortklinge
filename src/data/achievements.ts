// 成就 (0.5 节奏表, minimal version): shown in the codex, a gold toast when earned, a title only (no stats).
export interface Achievement {
  id: string;
  zh: string;
  title: string;
  how: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'weak5', zh: '五连弱点', title: '「辨相者」', how: '连续 5 次选对相，打中弱点' },
  { id: 'half1', zh: '第一个半名', title: '「叫得出口」', how: '第一个词进入「半名」：你认得它了' },
  { id: 'diary1', zh: '营地日记', title: '「邻居的读者」', how: '复原第 1 区全部日记残页' },
  { id: 'diary2', zh: '集市日记', title: '「集市的证人」', how: '复原第 2 区全部日记残页' },
  { id: 'diary3', zh: '铁轨日记', title: '「末班车乘客」', how: '复原第 3 区全部日记残页' },
  { id: 'order10', zh: '秩序会登记', title: '「守规矩的人」', how: '为秩序会填完 10 份登记表' },
  { id: 'ml1', zh: '主线 · 第 1 区', title: '「新邻居」', how: '做完学习主线第 1 区的 5 章' },
  { id: 'ml2', zh: '主线 · 第 2 区', title: '「集市常客」', how: '做完学习主线第 2 区的 5 章' },
  { id: 'ml3', zh: '主线 · 第 3 区', title: '「会坐车的人」', how: '做完学习主线第 3 区的 5 章' },
  { id: 'mlA1', zh: 'A1 结业', title: '「A1 结业」', how: '学习主线 A1 全部完成（含突破试炼）' },
  { id: 'solveVhs', zh: '办事 · 夜校报名', title: '「夜校新生」', how: '看懂告示、填好报名表，在窗口报上夜校德语课' },
  { id: 'solveKonto', zh: '办事 · 开户', title: '「有账户的人」', how: '看懂告示、填好开户表，在银行开了学生账户' },
  { id: 'solveFahrgast', zh: '办事 · 晚点退钱', title: '「会要回车钱的人」', how: '火车晚点后填好 Fahrgastrechte 表，要回了车钱' },
  { id: 'solveMiete', zh: '办事 · 租房', title: '「交了自述表的人」', how: '看懂房屋广告、填好租房自述表，在看房时跟房东说清楚' },
  { id: 'solveArzt', zh: '办事 · 看家庭医生', title: '「有家庭医生的人」', how: '看懂诊所说明、填好初诊登记表，在前台约上号' },
  { id: 'solveGepaeck', zh: '办事 · 行李报失', title: '「箱子会回来的人」', how: '看懂行李大厅告示、填好报失单，在柜台说清箱子的样子' },
  { id: 'solveDauerauftrag', zh: '办事 · 定期转账', title: '「房租不会忘的人」', how: '看懂付款说明、填好转账单，在银行设好定期转账' },
  { id: 'solveBewerbung', zh: '办事 · 投简历', title: '「被约去面谈的人」', how: '看懂招聘广告、填好网上申请，接人事电话约上面谈' },
  { id: 'solveStoerung', zh: '办事 · 报故障', title: '「网会修好的人」', how: '看懂故障说明、填好报修单，跟技术客服说清问题' },
  { id: 'solveEhrenamt', zh: '办事 · 当志愿者', title: '「送出时间的人」', how: '看懂招募告示、填好报名表，在说明会上报名探访老人' },
  { id: 'solveBriefwahl', zh: '办事 · 邮寄投票', title: '「不会错过选举的人」', how: '看懂选举通知、填好申请表，办好邮寄投票' },
  { id: 'solveStrom', zh: '办事 · 换电力公司', title: '「会比价的人」', how: '看懂价格对比、填好供电委托书，跟客服说清换约' },
  { id: 'solveDsh', zh: '办事 · 报名 DSH', title: '「要上大学的人」', how: '看懂国际处通知、填好报名表，报上 DSH 考试' },
  { id: 'solveArchiv', zh: '办事 · 查档案', title: '「翻开旧卷宗的人」', how: '看懂档案馆说明、填好使用申请，在阅览室说清来意' },
  { id: 'solveWiderspruch', zh: '办事 · 提异议', title: '「会说不的人」', how: '看懂杂费结算、写好异议书，在电话里坚持查看单据' },
  { id: 'solveEinbuergerung', zh: '办事 · 入籍', title: '「找到家的人」', how: '看懂入籍说明、填好申请表，在窗口回答为什么留下' },
  { id: 'card1', zh: '第一张短句卡', title: '「拾句人」', how: '打散一只接句怪或残句，收下第一张短句卡' },
];

/** Story notes (纸条), found as drops. */
export const NOTES: Array<{ id: string; zh: string; text: string }> = [
  {
    id: 'neighbour',
    zh: '邻居留下的纸条',
    text: '纸被火烤得发脆，字是德语，歪歪扭扭：「Bin gleich zurück.」马上回来。下面用中文补了一行，笔迹不一样：「别等了。它在门后数名字。」',
  },
];
