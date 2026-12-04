// 形容词词尾的形容词 (1.0.50, Lucas 12-04「形容词」): A1–A2 adjectives with regular endings (no teuer → teure,
// dunkel → dunkle, hoch → hohe, lila). Claude picked one per sentence from this list (scripts/claude-review/adj_pick.py
// → data/grammar/adjPick.ts), so the adjective fits the sentence; the old five (gut/neu/groß/klein/schön) were put
// into any sentence and about half read oddly (die große Schulter, ein schöner Clown).
export const ADJ_ZH: Record<string, string> = {
  gut: '好的', neu: '新的', alt: '旧的、老的', groß: '大的', klein: '小的', schön: '美的', lang: '长的', kurz: '短的',
  jung: '年轻的', warm: '暖和的', kalt: '冷的', heiß: '热的', billig: '便宜的', schnell: '快的', langsam: '慢的',
  laut: '吵的', ruhig: '安静的', frisch: '新鲜的', schwer: '重的、难的', leicht: '轻的、容易的', wichtig: '重要的',
  interessant: '有意思的', freundlich: '友好的', nett: '亲切的', lustig: '好笑的', spannend: '精彩的', voll: '满的',
  leer: '空的', stark: '强的', klar: '清楚的', richtig: '对的', falsch: '错的', ganz: '整个的', letzt: '上一个、最后的',
  nächst: '下一个', erst: '第一个', ander: '另一个', deutsch: '德国的', rot: '红色的', blau: '蓝色的', grün: '绿色的',
  weiß: '白色的', schwarz: '黑色的', hell: '明亮的', sauber: '干净的', schmutzig: '脏的', gesund: '健康的',
  krank: '生病的', müde: '累的', glücklich: '幸福的', traurig: '难过的', toll: '很棒的', lecker: '好吃的', süß: '甜的',
  scharf: '辣的、锋利的', gefährlich: '危险的', sicher: '安全的', kostenlos: '免费的', modern: '现代的',
  wunderbar: '美好的', eigen: '自己的', schwierig: '困难的', einfach: '简单的', bekannt: '有名的', beliebt: '受欢迎的',
  praktisch: '实用的', gemütlich: '舒适的', privat: '私人的', öffentlich: '公共的', offiziell: '官方的',
  persönlich: '个人的', ähnlich: '类似的', hart: '艰难的、硬的', weich: '软的', dick: '厚的、胖的', dünn: '薄的、瘦的',
  breit: '宽的', eng: '窄的', weit: '远的', nah: '近的', frei: '空着的、自由的', fremd: '陌生的', bunt: '彩色的',
  echt: '真正的', alltäglich: '日常的', ehrlich: '诚实的', höflich: '礼貌的', ernst: '严肃的', klug: '聪明的',
  lieb: '亲爱的', arm: '穷的', reich: '富有的', wild: '野生的', lokal: '本地的', international: '国际的',
};
