// 语法书索引 (1.0.114, Lucas 2026-12-24「12345全做」, 游戏设计「语法书补全和搜索」): what people type when they look for an
// entry, like the index at the back of a grammar book. Read by the search (src/ui/bookSearch.ts); `de` and `zh` are also
// shown under an entry's title (「课本里叫……」).
//   · de: the names German course books use; zh: the names Chinese course books use;
//   · w: the small words and set phrases the entry teaches, their Chinese meaning (此外, 足够, 进来) and further names of
//     the thing (Verneinung, Bindewörter). Not shown. A query that is exactly one of these lands on the entry first, so
//     list a word only where it is really explained, not where it happens to occur.
// test/bookSearch.test.ts holds the queries that must find their entry among the first three.

export interface BookIndex {
  de?: string[];
  zh?: string[];
  w?: string[];
}

export const BOOK_INDEX: Record<string, BookIndex> = {
  // 一 名词、冠词和形容词
  signal: { de: ['Signalendungen', 'Deklination'], zh: ['信号词尾', '强变化词尾'] },
  g0: { de: ['Genus'], zh: ['名词的性', '词性', '阴阳中'], w: ['der die das', 'Geschlecht', 'Nomen', 'Substantiv', '名词'] },
  articleUse: { de: ['bestimmter und unbestimmter Artikel', 'Nullartikel'], zh: ['定冠词和不定冠词', '零冠词', '冠词的用法'], w: ['Artikel', 'der oder ein', 'ohne Artikel', 'so ein', 'solche', 'solch', 'Klavier spielen', '不用冠词', '省略冠词', '冠词省略', 'Länder', 'Ländernamen', 'Berufe', 'Nationalitäten', '国家名', '国家名称'] },
  g6: { de: ['Komposita', 'zusammengesetzte Nomen'], zh: ['复合词', '合成词'], w: ['Kompositum', '复合名词', '复合名词词性', 'Fugen-s', 'Fugenelement'] },
  g1: { de: ['feminine Nachsilben'], zh: ['阴性词尾'], w: ['ung', 'heit', 'keit', 'schaft', 'tion', 'sion', 'tät', 'ität', 'enz', 'ade', 'age', 'ette', 'erei', '阴性名词'] },
  g2: { zh: ['阴性词尾'], w: ['ie', 'ik', 'ur', 'anz', '阴性名词'] },
  g3: { de: ['neutrale Nachsilben', 'Diminutiv'], zh: ['中性词尾', '小称', '指小词'], w: ['chen', 'lein', 'um', 'ment', 'tum', 'nis', 'ett', 'Verkleinerungsform', '动名词', '中性名词'] },
  g4: { de: ['maskuline Nachsilben'], zh: ['阳性词尾'], w: ['ling', 'ismus', 'ist', 'ant', 'ent', 'eur', 'or', '阳性名词'] },
  g5: { zh: ['按意思猜词性'] },
  plural: { de: ['Plural', 'Pluralformen'], zh: ['名词复数', '单复数'], w: ['Mehrzahl', 'Singular', 'Pluralendungen', 'Umlaut', 'Einzahl'] },
  c1: { de: ['Artikeldeklination'], zh: ['冠词变格'], w: ['Artikel', 'Deklination', 'den', 'dem', 'des', 'einen', 'einem', 'einer', '变格', 'Artikel im Dativ', 'Artikel im Akkusativ', 'bestimmter Artikel', 'unbestimmter Artikel', '冠词变化表', '阳性四格'] },
  kein: { de: ['Negation mit kein', 'Negativartikel'], zh: ['否定冠词'], w: ['Negation', '否定', '否定词', 'keine', 'keinen', 'Verneinung'] },
  mein: { de: ['Possessivartikel', 'Possessivpronomen'], zh: ['物主冠词', '物主代词'], w: ['mein', 'dein', 'sein', 'ihr', 'unser', 'euer', 'Ihr', 'Besitz'] },
  numbers: { de: ['Zahlen', 'Uhrzeit'], zh: ['基数词', '钟点', '几点'], w: ['halb', 'Viertel', 'halb acht', 'Viertel vor', 'Viertel nach', 'Uhr', 'Kardinalzahlen', 'wie spät', 'wie viel Uhr', 'Grundzahlen', 'Zahlwort', 'Zahlwörter', '分钟', '一点半', '时间表达'] },
  ordinal: { de: ['Ordinalzahlen', 'Datum'], zh: ['序数词', '日期'], w: ['erste', 'zweite', 'dritte', 'erstens', 'Geburtstag', 'Jahreszahl', '年份', '年龄', '生日'] },
  measure: { de: ['Mengenangaben', 'Maßeinheiten'], zh: ['数量单位', '量词'], w: ['Kilo', 'Gramm', 'Liter', 'Flasche', 'Tasse', 'Stück', 'Packung', 'Scheibe', 'Dose', 'Prozent', 'Hälfte', 'Drittel', '百分之', '一半', '三分之一', '百分比', 'ungefähr', 'etwa', 'circa', 'ca', 'mindestens', 'höchstens', 'knapp', '大约', '大概', '左右', '至少', '最多', '将近', 'Bruchzahlen', '分数', '重量'] },
  dieser: { de: ['Demonstrativartikel', 'Frageartikel'], zh: ['指示冠词'], w: ['dieser', 'diese', 'dieses', 'jeder', 'jede', 'jedes', 'welcher', 'welche', 'jener', 'derselbe', 'dieselbe', 'dasselbe', '哪个', '这个', '那个', '每个', '每个人'] },
  adj: { de: ['Adjektivdeklination', 'Adjektivendungen'], zh: ['形容词变格', '形容词词尾'], w: ['hoher', 'teures', 'dunkle', 'rosa', 'lila', 'starke Deklination', 'schwache Deklination', 'gemischte Deklination', 'Eigenschaftswort', 'Adjektiv', '形容词', 'Adjektiv ohne Artikel', 'Adjektive ohne Artikel', 'Adjektiv nach bestimmtem Artikel', 'Adjektiv nach unbestimmtem Artikel', '混合变化'] },
  compare: { de: ['Komparativ und Superlativ', 'Vergleich'], zh: ['比较级', '最高级'], w: ['Komparativ', 'Superlativ', 'Steigerung', 'als', 'wie', 'so wie', 'besser', 'mehr', 'lieber', 'am liebsten', 'am besten', 'immer besser', 'anders als', 'doppelt so', 'einer der', '倍数', '宁可', '宁愿', '最好', '更好', '比', 'Steigerungsformen', 'Vergleichsformen', 'Vergleichssatz', 'Vergleichssätze', 'Komparativ vor Nomen', 'Superlativ vor Nomen', 'Superlativ mit am', '比较从句'] },
  g7: { de: ['Nomen mit zwei Artikeln'], zh: ['同形异义词'], w: ['der See', 'die See', 'der Leiter', 'die Leiter', 'die Steuer', 'der Band', 'das Gehalt', 'das Schild', 'der Teil', 'das Teil'] },
  partAdj: { de: ['Partizip I', 'Partizip als Adjektiv'], zh: ['第一分词', '现在分词', '分词作定语'], w: ['Partizip 1', 'Partizip Präsens', '分词', 'Partizip II als Adjektiv', 'Partizip I als Adjektiv'] },
  quantDet: { de: ['Indefinitartikel'], zh: ['不定数词'], w: ['manche', 'manch', 'ein paar', 'wenige', 'irgendwelche', '一些', '有些', '几个', 'Mengenwörter', 'die meisten', '大多数', '大部分', '多数'] },
  quantAdj: { de: ['Adjektive nach alle und viele'], w: ['alle', 'viele', 'viel', 'einige', 'mehrere', 'beide', 'die beiden', '所有', '许多', '两个都'] },
  nomAdj: { de: ['nominalisierte Adjektive'], zh: ['形容词名词化'], w: ['etwas Gutes', 'nichts Neues', 'der Deutsche', 'Bekannte', 'Verwandte', 'Erwachsene', 'etwas', 'nichts', 'substantivierte Adjektive', 'Adjektiv als Nomen', 'Großschreibung', 'Groß- und Kleinschreibung', '大写', '大小写', '字母大写', 'Beamte', 'Beamter'] },
  nDecl: { de: ['n-Deklination', 'schwache Nomen'], zh: ['弱变化名词', '阳性弱变化名词'], w: ['Herrn', 'Kunden', 'Namen', 'n变格', '弱名词', '弱变化'] },

  // 二 代词
  c2: { de: ['Personalpronomen'], zh: ['人称代词'], w: ['ich', 'mich', 'mir', 'dich', 'dir', 'ihn', 'ihm', 'ihnen', 'uns', 'euch', 'mir oder mich', 'mir mich', 'dich oder dir', 'Sie oder du', 'Höflichkeitsform', '我', '你', '他', '她', '它', '我们', '你们', '他们', 'Fürwort', 'Pronomen', '代词', 'Akkusativpronomen', 'Dativpronomen'] },
  demPron: { de: ['Demonstrativpronomen'], zh: ['指示代词'], w: ['Den nehme ich', 'den', 'das'] },
  einer: { de: ['Artikelwörter als Pronomen'], zh: ['代词单独用', '名词性物主代词'], w: ['einer', 'eins', 'eines', 'meins', 'meiner', 'keiner', 'keins', 'deins', 'welche'] },
  man: { de: ['Indefinitpronomen'], zh: ['不定代词', '泛指人称'], w: ['man', 'jemand', 'niemand', 'es gibt', 'gibt es', '有人', '人们', 'jemand anders', 'etwas anderes', 'nichts anderes', '别人', '别的', '其他人'] },
  mirror: { de: ['Reflexivpronomen', 'reflexive Verben'], zh: ['反身代词', '反身动词'], w: ['sich', 'mich', 'mir', 'mir oder mich', 'mir mich', 'sich freuen', 'sich waschen', 'sich merken', 'sich wünschen', 'sich leisten', 'reflexiv', 'Reflexivverben', 'Reflexivverb', '自己'] },
  daWo: { de: ['Pronominaladverbien', 'Präpositionaladverbien'], zh: ['代副词', '代介词'], w: ['darauf', 'worauf', 'damit', 'womit', 'dafür', 'wofür', 'daran', 'woran', 'darüber', 'worüber', 'davon', 'wovon', 'dazu', 'wozu', 'darum', 'worum', 'da', 'wo', 'dadurch', 'wodurch', 'darauf dass', 'daran dass'] },
  irgend: { de: ['Indefinitpronomen mit irgend-'], zh: ['不定代词'], w: ['irgend', 'irgendwo', 'irgendwann', 'irgendwie', 'irgendwas', 'irgendetwas', 'irgendjemand', 'irgendein', 'Indefinitpronomen'] },
  relative: { de: ['Relativsatz', 'Relativpronomen'], zh: ['定语从句', '关系从句', '关系代词'], w: ['Relativsätze', 'dessen', 'deren', 'denen', 'derjenige', 'mit dessen Hilfe'] },
  relWas: { de: ['Relativsatz mit was und wo'], w: ['alles was', 'das was', 'etwas was', 'nichts was', 'was', 'wo', 'alles', 'worauf', 'worüber', 'wer der', 'wen', 'wem', '关系从句'] },
  esPlace: { de: ['Platzhalter es', 'Korrelat'], zh: ['形式主语', '形式宾语'], w: ['es', 'es freut mich', 'es geht um', 'unpersönliche Verben', '无人称动词', 'es regnet'] },
  einander: { de: ['reziproke Pronomen'], zh: ['相互代词'], w: ['einander', 'miteinander', 'voneinander', 'aufeinander', 'füreinander', 'zueinander', 'nacheinander', 'durcheinander', '互相', 'reziproke Verben'] },

  // 三 动词
  tenses: { de: ['Tempus', 'Zeitformen'], zh: ['时态'], w: ['Tempora', 'Aktiv und Passiv', 'Indikativ', 'Vergangenheit', 'Zukunft', 'Gegenwart', 'Vergangenheitsformen', 'Zeiten', '时态总结', '过去时态'] },
  verbForms: { de: ['Stammformen'], zh: ['动词三形式', '动词词形'], w: ['Verbformen', 'regelmäßige Verben', '规则动词', '弱变化动词', '不规则动词表'] },
  present: { de: ['Präsens', 'Konjugation'], zh: ['现在时', '动词变位'], w: ['sein', 'haben', 'bin', 'bist', 'ist', 'sind', 'seid', '变位', 'konjugieren', 'Personalform', 'Personenendung', 'Personalendung', 'Verb', 'Verben', '动词', '动词变形', '人称词尾', '词干'] },
  gerade: { de: ['Verlaufsform'], zh: ['进行时', '正在进行'], w: ['gerade', 'gleich', 'am arbeiten', 'dabei sein', '刚才', '刚刚'] },
  wissen: { w: ['wissen', 'kennen', 'weiß', 'können oder kennen', 'kennenlernen'] },
  ablaut: { de: ['starke Verben', 'unregelmäßige Verben'], zh: ['强变化动词', '不规则动词'], w: ['Vokalwechsel', '换元音', 'fährt', 'nimmt', 'isst', 'läuft', 'Umlaut'] },
  modal: { de: ['Modalverben'], zh: ['情态动词'], w: ['Modalverb', 'können', 'müssen', 'dürfen', 'sollen', 'wollen', 'möchten', 'mögen', 'möchte', 'muss', 'kann', 'darf', 'will', 'soll', 'mag', '情态动词位置', '能', '必须', '应该', '想要', '可以', '允许', '许可', '禁止', '不许', 'Verbot', 'Erlaubnis', 'Notwendigkeit', 'Fähigkeit', 'Pflicht', '义务', '能力'] },
  sep: { de: ['trennbare Verben', 'untrennbare Verben'], zh: ['可分动词', '不可分动词'], w: ['trennbar', 'untrennbar', 'Partikelverben', 'Präfixverben', '分离动词'] },
  imp: { de: ['Imperativ', 'Aufforderung'], zh: ['命令式', '祈使句'], w: ['lass uns', 'gehen wir', 'bitte', '命令句', 'höfliche Bitte', '礼貌', 'Befehlsform', 'Befehl', 'Befehlssatz'] },
  perfekt: { de: ['Perfekt', 'Partizip II'], zh: ['现在完成时', '第二分词', '过去分词'], w: ['haben oder sein', 'Partizip 2', 'Partizip', 'Partizip Perfekt', '完成时', '分词', 'bin gegangen', 'habe gemacht', 'Hilfsverb', 'Hilfsverben', '助动词', 'Vergangenheit', 'Perfekt mit sein', 'Perfekt mit haben', '完成时语序'] },
  praetSein: { de: ['Präteritum von sein und haben'], zh: ['过去时'], w: ['Präteritum', 'war', 'hatte', 'waren', 'hatten'] },
  praetModal: { de: ['Modalverben im Präteritum'], zh: ['情态动词过去式'], w: ['konnte', 'musste', 'wollte', 'durfte', 'sollte', 'mochte'] },
  k2: { de: ['Konjunktiv II', 'irreale Konditionalsätze'], zh: ['第二虚拟式', '虚拟条件句'], w: ['Konjunktiv', 'Konjunktiv 2', 'Konditionalsatz', 'Bedingungssatz', 'hätte', 'wäre', 'würde', 'könnte', 'sollte', 'hätte gern', '条件句', '条件从句', '虚拟式', '客气', 'höfliche Bitte', 'Höflichkeitsform', 'Wunschsatz', 'irrealer Wunsch', '礼貌', '礼貌请求', '假如', '如果', '要是', '与事实相反', '假设', 'Ratschlag', 'Ratschläge', 'Empfehlung', 'Wunsch', 'Wünsche', '委婉', '劝告', '建议', 'müsste', 'dürfte', 'bräuchte'] },
  future: { de: ['Futur I'], zh: ['第一将来时', '将来时'], w: ['Futur', 'Futur 1', 'werden', 'wird', 'Zukunft', '打算', '计划'] },
  passive: { de: ['Passiv', 'Vorgangspassiv', 'Zustandspassiv'], zh: ['被动语态', '过程被动', '状态被动'], w: ['被动', '被动态', 'wird gemacht', 'wurde gemacht', 'worden', 'wurde', 'bekommen Passiv', 'geschenkt bekommen', 'von oder durch', 'Passiv Perfekt', 'Passiv Präteritum', '被', 'Leideform'] },
  werdenAll: { w: ['werden', 'wird', 'geworden', 'worden', 'wurde'] },
  passImp: { de: ['unpersönliches Passiv'], zh: ['无主语被动', '无人称被动'], w: ['es wird getanzt'] },
  zuInf: { de: ['Infinitiv mit zu', 'Finalsatz'], zh: ['带 zu 不定式', '目的从句'], w: ['Infinitiv', 'Infinitivsatz', 'Infinitivsätze', 'zu', 'um zu', 'damit', 'um zu oder damit', '不定式', '目的', 'Infinitiv ohne zu', 'Infinitivkonstruktion', 'Infinitivkonstruktionen', 'finale Konnektoren', '为了', 'Grundform', '动词原形', '原形', 'Infinitivgruppe', 'Zweck', 'Absicht'] },
  plq: { de: ['Plusquamperfekt'], zh: ['过去完成时'], w: ['hatte gemacht', 'war gegangen'] },
  lassen: { w: ['lassen', 'lässt', 'reparieren lassen', '让', '使役'] },
  perceive: { de: ['Verben der Wahrnehmung'], zh: ['感官动词', '感知动词'], w: ['sehen', 'hören', 'fühlen', 'spüren'] },
  praet: { de: ['Präteritum', 'Imperfekt'], zh: ['过去式', '过去时'], w: ['ging', 'kam', 'Erzählzeit', 'Vergangenheit', 'schwache Verben', 'regelmäßige Verben', '规则动词', '弱变化动词', 'Präteritum starke Verben', 'gemischte Verben', '混合动词'] },
  modalCombo: { de: ['Modalverben mit Passiv', 'Modalverben im Perfekt'], zh: ['情态动词加被动'], w: ['muss gemacht werden', 'kann gemacht werden', 'habe arbeiten müssen', 'Ersatzinfinitiv'] },
  brauchenZu: { zh: ['不必'], w: ['brauchen', 'nicht brauchen', 'brauchen zu', 'scheinen', 'scheint zu', 'scheinen zu', '好像', '似乎', '不需要', '不用'] },
  k1: { de: ['Konjunktiv I', 'indirekte Rede'], zh: ['第一虚拟式', '间接引语'], w: ['Konjunktiv 1', 'sei', 'habe', '转述', '引用', 'Redewiedergabe', 'Konjunktiv I Vergangenheit'] },
  modalSubj: { de: ['subjektive Modalverben', 'Vermutung'], zh: ['主观情态动词', '推测'], w: ['dürfte', 'muss sein', 'soll sein', 'will gewesen sein', 'Modalverben subjektiv', '可能性'] },
  k2Strong: { de: ['Konjunktiv II der starken Verben'], w: ['käme', 'gäbe', 'ginge', 'wüsste', 'bliebe', 'fände', 'täte', 'läge'] },
  alsOb: { de: ['irreale Vergleichssätze'], zh: ['非现实比较句'], w: ['als ob', 'als wenn', 'als hätte', 'als wäre', 'als würde', 'als wüsste', 'so tun als ob', '好像', '仿佛', '似乎', '假装', '看起来'] },
  fvg: { de: ['Nomen-Verb-Verbindungen', 'Funktionsverbgefüge'], zh: ['功能动词结构', '名词动词搭配'], w: ['Entscheidung treffen', 'Frage stellen', 'Antrag stellen', 'zur Verfügung stellen', 'in Frage kommen', 'Verb-Nomen-Verbindung', 'Verb-Nomen-Verbindungen', 'feste Ausdrücke'] },
  passAlt: { de: ['Passiversatz', 'Passiversatzformen'], zh: ['被动的替代形式'], w: ['sein zu', 'ist zu machen', 'sich lassen', 'lässt sich', 'bar'] },
  zuPerf: { de: ['Infinitiv Perfekt', 'Infinitiv Passiv'], zh: ['不定式的完成式和被动'], w: ['gemacht zu haben', 'gemacht zu werden'] },
  futur2: { de: ['Futur II'], zh: ['第二将来时', '将来完成时'], w: ['Futur 2', 'wird gemacht haben'] },
  modalPerf: { de: ['Modalverben im Konjunktiv II der Vergangenheit'], w: ['hätte sollen', 'hätte müssen', 'hätte können', 'hätte machen sollen', '本来应该', '早该', 'Konjunktiv II mit Modalverben'] },
  k2Past: { de: ['Konjunktiv II der Vergangenheit'], zh: ['虚拟式过去时'], w: ['hätte gemacht', 'wäre gekommen', 'wäre gewesen', '本来会', 'fast', 'beinahe', '本来', '本来想', '差点', '后悔'] },
  passK2: { de: ['Konjunktiv II im Passiv'], zh: ['被动虚拟式'], w: ['wäre worden', 'hätte werden müssen', 'worden wäre'] },

  // 四 构词
  g8: { de: ['Präfixe', 'Vorsilben'], zh: ['前缀'], w: ['Präfix', 'ver', 'be', 'ent', 'er', 'zer', 'miss', 'un', 'ge', 'ur', 'untrennbar', '否定前缀'] },
  suffix: { de: ['Suffixe', 'Nachsilben'], zh: ['后缀', '构词法'], w: ['Suffix', 'Wortbildung', 'bar', 'los', 'lich', 'isch', 'sam', 'haft', 'ig', '名词变形容词', '动词变形容词'] },
  wordfam: { de: ['Wortfamilien', 'Wortbildung'], zh: ['词族', '同根词'] },
  nominal: { de: ['Nominalisierung', 'Nominalstil'], zh: ['名词化', '名词性文体'], w: ['Verbalstil', '动名词', 'Großschreibung', '大写', '大小写', '动词变名词'] },

  // 五 副词和小词
  adverbs: { de: ['Adverbien'], zh: ['副词'], w: ['Adverb', 'gern', 'leider', 'hoffentlich', 'vielleicht', 'wahrscheinlich', 'hier', 'dort', 'drinnen', 'draußen', 'Lokaladverbien'] },
  timeAdv: {
    de: ['Temporaladverbien', 'Zeitangaben'],
    zh: ['时间副词', '频率副词'],
    w: ['Häufigkeit', 'morgens', 'abends', 'mittags', 'nachts', 'montags', 'heute Abend', 'heute Morgen', 'morgen früh', 'gestern Abend', 'übermorgen', 'vorgestern', 'jeden Tag', 'jede Woche', 'letzte Woche', 'nächste Woche', 'den ganzen Tag', 'zum ersten Mal', 'das letzte Mal', 'einmal', 'zweimal', 'dreimal', 'immer', 'meistens', 'oft', 'manchmal', 'selten', 'zuerst', 'dann', 'danach', 'schließlich', 'zum Schluss', 'inzwischen', 'bisher', 'vorher', 'früher', 'damals', 'bald', 'sofort', '次数', '第一次', '每天', '每周', 'Zeitadverbien', '首先', '其次', '立刻', '马上', '曾经', '目前', '很快', '偶尔', '终于', '当时', '去年', '最近', '总是', '经常', '有时', '从不', 'neulich', 'mittlerweile', '前几天', '不久前', 'Reihenfolge', 'Häufigkeitsadverbien', 'Tageszeiten', '时间表达'],
  },
  degree: {
    de: ['Gradpartikeln', 'Intensivierung'],
    zh: ['程度副词'],
    w: ['sehr', 'viel', 'zu', 'zu viel', 'viel zu', 'genug', 'ziemlich', 'ganz', 'fast', 'besonders', 'ein bisschen', 'etwas', 'total', 'echt', 'sehr oder viel', 'auch', 'sogar', 'vor allem', 'nur', 'Fokuspartikel', '太', '够', '程度', '足够', '甚至', '尤其', '差不多', '仅仅', '几乎', '非常', '特别', '相当', '不够', '有点', '有点儿', '一点儿'],
  },
  negAdv: { zh: ['还没', '不再'], w: ['noch nicht', 'nicht mehr', 'noch kein', 'kein mehr', 'noch', 'schon', 'erst', 'nur', 'schon noch', 'noch nie', 'nur oder erst', '再也不', '仍然', '还', '已经', '才', 'immer noch'] },
  negWord: {
    de: ['Negationswörter'],
    zh: ['否定词'],
    w: ['Negation', '否定', 'nichts', 'nie', 'niemals', 'niemand', 'nirgends', 'nirgendwo', 'gar nicht', 'gar kein', 'gar nichts', 'überhaupt nicht', 'überhaupt kein', 'kaum', 'nicht einmal', 'etwas', 'keineswegs', '根本不', '几乎不', '谁也不', '哪儿也不', '从来不', '没有人', 'Verneinung', 'Verneinungswort', '双重否定', 'auf keinen Fall', 'auf jeden Fall', '无论如何'],
  },
  particles: { de: ['Modalpartikeln', 'Abtönungspartikeln'], zh: ['语气词', '语气小品词'], w: ['Modalpartikel', 'doch', 'mal', 'ja', 'denn', 'eben', 'halt', 'schon', 'wohl', 'aber', 'eigentlich', 'ruhig', 'bloß', 'etwa', 'vielleicht', 'eh', 'sowieso', '情态小品词'] },
  hinHer: { de: ['Direktionaladverbien'], zh: ['方向副词'], w: ['hin', 'her', 'hin und her', 'hin her', 'rein', 'raus', 'rauf', 'runter', 'rüber', 'herein', 'hinaus', 'heraus', 'hinein', 'hierher', 'dorthin', 'dahin', 'hingehen', 'herkommen', '进来', '出去', '上来', '下去', '过来', '下来', '上去', '进去', '出来', '上楼', '下楼', 'Richtung'] },

  // 六 格由谁决定
  parts: { de: ['Satzglieder'], zh: ['句子成分'], w: ['Subjekt', 'Objekt', 'Dativobjekt', 'Akkusativobjekt', 'Adverbial', 'Prädikat', '主语', '宾语', '表语', '状语', '定语', '谓语', '主谓宾', 'Ergänzung', 'Ergänzungen', 'Dativergänzung', 'Akkusativergänzung', 'Valenz', 'Verbvalenz', '补足语', '说明语', '配价'] },
  caseSense: { de: ['Dativ und Akkusativ'], zh: ['三格四格的区别'], w: ['Dativ oder Akkusativ', 'Akkusativ oder Dativ', '三格还是四格', 'Verben mit Akkusativ', '四格动词', '及物动词'] },
  c0: { de: ['Kasus', 'die vier Fälle'], zh: ['四个格', '变格'], w: ['Nominativ', 'Akkusativ', 'Dativ', 'Genitiv', 'Deklination', 'Fall', '格', '第一格', '第二格', '第三格', '第四格', 'Wer-Fall', 'Wen-Fall', 'Wem-Fall', 'Wes-Fall', '格的用法'] },
  c3: { de: ['Verben mit Dativ'], zh: ['支配第三格的动词', '三格动词'], w: ['Dativ', 'Dativverben', 'helfen', 'gefallen', 'danken', 'gehören', 'schmecken', 'passen', 'antworten', 'glauben', 'gratulieren', 'folgen', 'fehlen', 'zuhören', 'mir ist kalt', '第三格', 'mir ist schlecht', 'es tut mir leid'] },
  c4: { de: ['Verben mit Dativ und Akkusativ'], zh: ['双宾语', '双宾动词'], w: ['geben', 'schenken', 'zeigen', 'bringen', 'schicken', 'erklären', 'empfehlen', 'leihen', '直接宾语', '间接宾语', 'Verben mit zwei Objekten', 'Reihenfolge der Objekte', 'Stellung der Objekte', 'Dativ vor Akkusativ', '宾语顺序', '三格四格顺序'] },
  genitive: { de: ['Genitiv'], zh: ['属格', '第二格', '所有格'], w: ['二格', '谁的', 'von oder Genitiv', '第二格词尾', 'Besitz'] },

  // 七 介词
  p4: { de: ['Orts- und Zeitangaben'], zh: ['时间介词', '地点介词'], w: ['am', 'um', 'im', 'zum', 'zur', 'beim', 'vom', 'am Montag', 'um 8 Uhr', 'im Mai', 'nach Hause', 'zu Hause', 'zum Arzt', 'beim Arzt', 'auf dem Markt', 'in der Nacht', 'nach oder zu', 'lokale Präpositionen', '介词和冠词合并', '合并', '缩写', '去哪里', 'im Januar', 'im Sommer', 'am Wochenende', 'bei oder zu', 'in oder nach', 'in oder auf', '去', '在家', '回家', '去上班', '去德国', '在德国', '去看医生', '去朋友家', 'Wochentage', 'Jahreszeiten', 'Monate', 'Tageszeiten', 'Verschmelzung', 'Ortsangaben', 'Ort', '月份', '季节', '星期', '星期几', '方向介词', '介词'] },
  timePrep: { de: ['temporale Präpositionen'], zh: ['时间介词'], w: ['vor', 'in', 'seit', 'ab', 'für', 'bis', 'von bis', 'vor einem Jahr', 'vor zwei Jahren', 'in einer Woche', 'seit wann', 'zwischen', 'gegen', 'über das Wochenende', 'an Weihnachten', 'seit oder vor', '以前', '以后', '几天前', '天前', '周前', '年前', '个月前', '小时前', '天后', '年后', 'Zeitpunkt', 'Dauer', '时间表达'] },
  p1: { de: ['Präpositionen mit Dativ'], zh: ['支配第三格的介词', '三格介词'], w: ['aus', 'bei', 'mit', 'nach', 'seit', 'von', 'zu', 'gegenüber', 'vor Freude', 'aus Angst', 'Präposition', 'Dativ', '介词', 'außer', '除了'] },
  p2: { de: ['Präpositionen mit Akkusativ'], zh: ['支配第四格的介词', '四格介词'], w: ['durch', 'für', 'gegen', 'ohne', 'um', 'bis', 'Präposition', 'Akkusativ', '介词'] },
  p3: { de: ['Wechselpräpositionen'], zh: ['静三动四', '双格介词'], w: ['双向介词', 'Präposition', 'an', 'auf', 'in', 'hinter', 'neben', 'über', 'unter', 'vor', 'zwischen', 'stehen stellen', 'stehen oder stellen', 'liegen legen', 'liegen oder legen', 'sitzen setzen', 'hängen', 'stellen', 'legen', 'setzen', 'in der Schule', 'in die Schule', 'wo oder wohin', 'Zweiwegepräpositionen', '方位介词', '方位词', '去哪里', '在哪里', 'Präpositionen mit Dativ und Akkusativ', '旁边', '放在', '坐在', '躺在', '挂在', '墙上', '桌子上', '介词', '三四格介词', '静态动态', '静态和动态'] },
  p5: { de: ['Verben mit Präpositionen'], zh: ['支配介词的动词', '介词宾语'], w: ['warten auf', 'denken an', 'sich freuen auf', 'sich freuen über', 'sich interessieren für', 'sich kümmern um', 'sprechen über', 'bitten um', 'teilnehmen an', 'träumen von', 'gehören zu'] },
  adjPrep: { de: ['Adjektive und Nomen mit Präpositionen'], zh: ['形容词的介词搭配'], w: ['stolz auf', 'zufrieden mit', 'verantwortlich für', 'abhängig von', 'interessiert an', 'Angst vor', 'Lust auf', 'Interesse an', 'verheiratet mit', 'Adjektive mit Präpositionen', 'Nomen mit Präpositionen'] },
  comboTable: { de: ['Verben, Adjektive und Nomen mit Präpositionen'], zh: ['固定搭配', '搭配总表'], w: ['feste Verbindungen', 'Rektion', 'Liste Verben mit Präpositionen', '介词搭配', '动词搭配', 'Kollokationen', 'feste Ausdrücke'] },
  p6: { de: ['Präpositionen mit Genitiv'], zh: ['支配第二格的介词', '二格介词'], w: ['wegen', 'trotz', 'während', 'statt', 'anstatt', 'innerhalb', 'innerhalb von', 'außerhalb', 'meinetwegen', 'deinetwegen', 'wegen mir', 'Genitiv'] },
  postPrep: { de: ['nachgestellte Präpositionen'], zh: ['后置介词'], w: ['entlang', 'gegenüber', 'zufolge', 'meiner Meinung nach', 'halber', '我认为', '在我看来', '依我看', '我的意见', '观点'] },
  nomPrep: { de: ['Präpositionen der Schriftsprache'], zh: ['书面介词'], w: ['aufgrund', 'infolge', 'angesichts', 'mithilfe', 'anhand', 'bezüglich', 'hinsichtlich', 'dank', 'laut', 'gemäß', 'anlässlich', 'anstelle', 'mittels', '关于', '由于', '多亏', '根据', 'einschließlich', 'inklusive', '包括'] },

  // 八 语序和从句
  sentMap: { de: ['Satzbau', 'Satzstellung'], zh: ['句子结构', '语序'], w: ['Wortstellung', 'Satzbau', 'Hauptsatz', 'Vorfeld', 'Nachfeld', 'Nebensatz oder Hauptsatz', '正语序', '反语序', '倒装'] },
  v2: { de: ['Hauptsatz', 'Verb an Position 2'], zh: ['正语序和反语序', '动词第二位'], w: ['Wortstellung', 'Aussagesatz', 'Fragesatz', 'Ja/Nein-Frage', 'Satzbau', '正语序', '反语序', '语序', '疑问句', '主句', '倒装', 'Verbzweit', 'Verbposition', '动词位置', '动词放哪', '动词放哪里', '动词放第二位', 'Satzarten', 'einfacher Satz', '简单句'] },
  questions: { de: ['W-Fragen', 'Fragewörter'], zh: ['特殊疑问句', '疑问词'], w: ['wer', 'wen', 'wem', 'wessen', 'was', 'wo', 'wohin', 'woher', 'wann', 'warum', 'wie', 'wie viel', 'wie viele', 'was für ein', 'welcher', 'Fragewort', 'W-Frage', 'Interrogativpronomen', '谁', '怎么问', 'Ausrufesatz', '感叹句', '感叹', '多长时间', '多久', '从哪里来', '从哪来', '去哪儿', '在哪儿', '哪儿', '哪里', '疑问代词', '疑问副词', 'W-Wörter'] },
  klammer: { de: ['Satzklammer', 'Verbklammer'], zh: ['框型结构', '框架结构'], w: ['Satzrahmen', '句框', '完成时语序', '框形结构'] },
  nicht: { de: ['Negation mit nicht'], zh: ['否定句'], w: ['Negation', '否定', '否定词', 'nicht', 'kein oder nicht', 'nicht oder kein', '否定位置', 'Verneinung', 'Stellung von nicht', 'Position von nicht'] },
  doch: { de: ['Antworten mit ja, nein, doch'], zh: ['否定问句的回答'], w: ['ja', 'nein', 'doch'] },
  conj: { de: ['Konjunktionen', 'Kausalsatz'], zh: ['连词', '原因从句'], w: ['Konjunktion', 'Konnektoren', 'und', 'aber', 'oder', 'sondern', 'denn', 'weil', 'dass', 'obwohl', 'denn oder weil', 'aber oder sondern', '因果', '关联词', '并列连词', '不是而是', 'kausale Konnektoren', '可是', '但是', '因为', 'Begründung', 'Grund', 'Bindewörter', 'Bindewort', 'Satzreihe', '并列句', '并列复合句'] },
  subClause: { de: ['Nebensatz', 'Subjunktionen'], zh: ['从句', '尾语序'], w: ['Nebensätze', 'Subjunktion', 'dass-Satz', 'dass', 'weil', 'ob', '副句', 'Komma', '逗号', 'Verb am Ende', 'Verbendstellung', 'Verbletztstellung', '从句语序', '从句动词位置', '主从句', 'dass oder das', '动词末位', '动词放最后', 'das oder dass', 'Kommaregeln', 'Kommasetzung', 'Zeichensetzung', '标点', 'Satzgefüge', '复合句', '主从复合句', 'Nebensatz mit dass', 'Nebensatz mit weil', 'Nebensatz mit wenn', 'Nebensatz mit ob', 'Wortstellung im Nebensatz', 'Satzstellung im Nebensatz'] },
  connAdv: { de: ['Konjunktionaladverbien', 'Konnektoren'], zh: ['连接副词'], w: ['deshalb', 'deswegen', 'darum', 'daher', 'also', 'trotzdem', 'sonst', 'außerdem', 'zudem', 'dann', 'danach', 'nämlich', 'allerdings', 'jedoch', '因果', '因此', '所以', '此外', '因而', '于是', '然而', '尽管如此'] },
  alsWenn: { de: ['Temporalsatz mit als und wenn'], w: ['als', 'wenn', 'immer wenn', 'als oder wenn', '时间从句', '时间状语从句', '每当', '当……时', '的时候'] },
  nachdem: { de: ['Temporalsatz mit nachdem und bevor'], w: ['nachdem', 'bevor', 'ehe', '先后', '之后', '之前', 'Zeitenfolge'] },
  indirect: { de: ['indirekte Fragesätze'], zh: ['间接疑问句'], w: ['indirekte Frage', 'ob', 'ob oder wenn', '宾语从句', 'Frage mit ob', '是否', 'indirekter Fragesatz'] },
  subConj: { de: ['Subjunktionen'], zh: ['从属连词'], w: ['Subjunktion', 'da', 'falls', 'sobald', 'solange', 'auch wenn', '一旦', '只要'] },
  sodass: { de: ['Konsekutivsatz'], zh: ['结果从句'], w: ['sodass', 'so dass', 'folglich', 'somit', 'infolgedessen', 'also', '太以至于', 'konsekutive Konnektoren', '以至于', '因此', 'Folge'] },
  ohneZu: { w: ['ohne zu', 'statt zu', 'anstatt zu', 'ohne dass', 'statt dass', 'anstatt dass', '没有就', '而不是', '与其'] },
  mittelfeld: { de: ['Mittelfeld', 'TeKaMoLo'], zh: ['状语的顺序', '中场'], w: ['状语', '时间原因方式地点', 'Reihenfolge der Objekte', 'Stellung der Objekte', '代词顺序'] },
  condV1: { de: ['Konditionalsatz ohne wenn'], zh: ['省略 wenn 的条件句'], w: ['Konditionalsatz', '条件句', '条件从句', 'sollten Sie'] },
  dblConj: { de: ['zweiteilige Konnektoren', 'Doppelkonnektoren'], zh: ['双连词', '成对连词'], w: ['Doppelkonjunktionen', 'entweder oder', 'weder noch', 'sowohl als auch', 'nicht nur sondern auch', 'je desto', 'je umso', '越来越', '越越', '既不也不', '不但而且', '要么要么', '又又', '不仅', '不仅而且', '要么', '既又'] },
  tempClause: { de: ['Temporalsatz'], zh: ['时间从句', '时间状语从句'], w: ['Temporalsätze', 'während', 'seit', 'seitdem', 'bis', 'temporale Konnektoren'] },
  longAttr: { de: ['erweitertes Partizipialattribut', 'Linksattribut'], zh: ['扩展定语', '长定语'], w: ['Partizipialattribut'] },
  partPhrase: { de: ['Partizipialsätze', 'Gerundiv'], zh: ['分词短语', '分词从句'], w: ['zu erledigende'] },
  b2Conj: { de: ['Modalsatz mit indem'], zh: ['方式从句'], w: ['sofern', 'indem', 'soweit', 'wohingegen', 'dadurch dass', '据我所知'] },
  contrast: { de: ['Adversativsatz'], zh: ['对比', '转折从句'], w: ['dagegen', 'hingegen', 'stattdessen', 'im Gegensatz zu', 'im Vergleich zu', 'wohingegen', 'während', 'anders als', 'im Unterschied zu', '相反', '相比', 'adversative Konnektoren', '反而', '而', '与此相反'] },
  condAlt: { de: ['Konditionale Angaben'], zh: ['条件的其他说法'], w: ['ansonsten', 'andernfalls', 'sonst', 'je nach', 'je nachdem', 'vorausgesetzt', 'es sei denn', 'im Falle', 'unter der Bedingung', 'bei', '条件', '前提', 'konditionale Konnektoren', '视情况而定', '看情况', '情况下', '除非', '否则', '取决于', 'nur wenn', '只有才'] },
  textLink: { de: ['Textkohärenz', 'Textzusammenhang'], zh: ['篇章衔接', '上下文指代'], w: ['dabei', 'dadurch', 'dies', 'dieser', '衔接', '指代', 'Schreiben', '写作', '作文', '此外', '例如', '比如', '总之', '也就是说', '换句话说', '综上所述', '总的来说'] },
  concess: { de: ['Konzessivsatz'], zh: ['让步从句'], w: ['Konzessivsätze', 'zwar', 'zwar aber', 'obwohl', 'dennoch', 'selbst wenn', 'einerseits andererseits', 'wenngleich', '让步', '虽然但是', 'konzessive Konnektoren', '可是', '不过', '哪怕', '即使', 'egal', 'egal ob', 'egal was', 'egal wie', '不管', '无论', 'Einschränkung'] },
  connTable: { de: ['Konnektoren'], zh: ['连接词总表', '关联词'], w: ['Konnektor', 'Konjunktion', 'Verbindungswörter', '因果', '连词', '书面语连接词', 'Satzverbindung', 'Satzverbindungen', 'Satzverknüpfung', 'Satzverknüpfungen', 'Bindewörter', '过渡'] },
};
