// 首领战标出考哪几条 (Lucas 2026-12-10 选 12, 游戏设计「语法掌握度到处算，加产出练习」): which 语法书 entry each boss question
// asks. Key = boss ('1'–'3' the early bosses, '4'–'20' the region bosses of bossesLater / bossesB2), then question id →
// entry id. A question id is looked up whole, then without its '-…' tail (price-wasser → price), then without trailing
// digits (rewrite2 → rewrite). Questions that ask no grammar (listening, synonyms, introducing yourself …) are left out.
// Lina, Frau Weber's form and the 鉴定 / 刻字 cloze are story fights: no entries.

export const BOSS_ENTRY: Record<string, Record<string, string>> = {
  1: { name: 'present', origin: 'present', home: 'present', lang: 'present', job: 'present', age: 'numbers', phone: 'numbers' },
  2: { name: 'present', price: 'numbers', total: 'numbers', count: 'plural' },
  3: { time: 'numbers', perfekt: 'perfekt' },
  4: { 'room-wo': 'p3', 'room-wohin': 'p3', since: 'timePrep' },
  5: { better: 'compare', since: 'timePrep' },
  6: { if: 'k2', wish: 'k2', how: 'p1' },
  7: { pay: 'passive' },
  8: { child: 'alsWenn', arrive: 'alsWenn', always: 'alsWenn', rain: 'alsWenn', indirect: 'indirect', yesterday: 'perfekt', first: 'perfekt', before: 'praetModal', lassen: 'lassen', nachdem: 'nachdem', day: 'sep' },
  9: { why: 'subClause', exp: 'perfekt', job: 'relative' },
  11: { 'fill-steigend': 'partAdj', 'fill-fehlend': 'partAdj', 'fill-herr': 'nDecl', 'fill-kunde': 'nDecl', 'fill-zustaendig': 'nomAdj', 'fill-verantwortlich': 'nomAdj', 'fill-neues': 'nomAdj' },
  12: { joy: 'p5', anger: 'p5', fear: 'adjPrep' },
  13: { report: 'k1', fvg: 'fvg', opinion: 'subClause' },
  14: { chart: 'p5', wenn: 'subClause', zwar: 'concess', bar: 'passAlt', zu: 'passAlt', gen: 'p6' },
  15: { rewrite: 'nominal', green: 'nominal', subj: 'modalSubj', hinher: 'hinHer' },
  16: { ki: 'k1', part: 'longAttr', nominal: 'nominal' },
  17: { kii: 'k2Past', alsob: 'alsOb', sofern: 'b2Conj', contrast: 'contrast', indem: 'b2Conj' },
  18: { charge: 'concess', sides: 'concess' },
  19: { nominal: 'nominal' },
  20: { concede: 'concess', appeal: 'imp' },
};
