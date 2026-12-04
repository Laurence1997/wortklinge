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
