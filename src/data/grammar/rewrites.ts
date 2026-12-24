// 改写题 (Lucas 2026-12-10 选 14, 游戏设计「语法掌握度到处算，加产出练习」): give a sentence and what to change, the
// player types the whole new sentence. Graded by rule, no AI: case, punctuation and ae/oe/ue/ss never matter; the answer
// or one of its alts (other orders that are just as right, e.g. the time phrase first) passes.
// Hand-written on common A1–A2 words; each kind belongs to one 语法书 entry (answers count there). 名词式 (141) lists
// every phrase that fits (REWRITES below, 1.0.115).

export type RwKind = 'front' | 'modal' | 'perfekt' | 'weil' | 'passive' | 'relative' | 'nominal';

export interface RwItem {
  /** The sentence(s) to rewrite. */
  src: string;
  /** Chinese of the result. */
  zh: string;
  /** What to put in, when the kind needs it (the time phrase to move, the modal verb to add). */
  add?: string;
  ans: string;
  alts?: string[];
}

export interface RwBank {
  /** Level the 改写怪 starts asking this kind. */
  lv: number;
  /** 语法书 entry the answers count on. */
  entry: string;
  /** Short name (monster line, book). */
  zh: string;
  /** What to do; {add} is replaced by the item's add. */
  task: string;
  /** Shown after a wrong answer. */
  rule: string;
  /** Same words, wrong order: what to look at. */
  order: string;
  items: RwItem[];
}

export const RW_BANKS: Record<Exclude<RwKind, 'nominal'>, RwBank> = {
  front: {
    lv: 13,
    entry: 'v2',
    zh: '时间词放句首',
    task: '把「{add}」放到句首，整句打出来',
    rule: '句首换成时间词以后，变位动词还在第二位，主语挪到动词后面：Heute gehe ich ins Kino。可分动词的前缀照旧在句尾。',
    order: '看动词：时间词后面紧跟变位动词，然后才是主语。',
    items: [
      { src: 'Ich gehe heute ins Kino.', add: 'heute', ans: 'Heute gehe ich ins Kino.', zh: '我今天去看电影。' },
      { src: 'Wir essen am Abend Pizza.', add: 'am Abend', ans: 'Am Abend essen wir Pizza.', zh: '我们晚上吃比萨。' },
      { src: 'Er arbeitet morgen zu Hause.', add: 'morgen', ans: 'Morgen arbeitet er zu Hause.', zh: '他明天在家工作。' },
      { src: 'Ich trinke am Morgen einen Kaffee.', add: 'am Morgen', ans: 'Am Morgen trinke ich einen Kaffee.', zh: '我早上喝一杯咖啡。' },
      { src: 'Sie kommt um acht Uhr nach Hause.', add: 'um acht Uhr', ans: 'Um acht Uhr kommt sie nach Hause.', zh: '她八点回家。' },
      { src: 'Wir spielen am Samstag Fußball.', add: 'am Samstag', ans: 'Am Samstag spielen wir Fußball.', zh: '我们星期六踢足球。' },
      { src: 'Ich lerne jetzt Deutsch.', add: 'jetzt', ans: 'Jetzt lerne ich Deutsch.', zh: '我现在学德语。' },
      { src: 'Der Bus fährt in zehn Minuten ab.', add: 'in zehn Minuten', ans: 'In zehn Minuten fährt der Bus ab.', zh: '公交车十分钟后开。' },
      { src: 'Meine Mutter kocht am Sonntag Suppe.', add: 'am Sonntag', ans: 'Am Sonntag kocht meine Mutter Suppe.', zh: '我妈妈星期天煮汤。' },
      { src: 'Ich habe heute keine Zeit.', add: 'heute', ans: 'Heute habe ich keine Zeit.', zh: '我今天没时间。' },
      { src: 'Wir fahren nächste Woche nach Berlin.', add: 'nächste Woche', ans: 'Nächste Woche fahren wir nach Berlin.', zh: '我们下周去柏林。' },
      { src: 'Das Geschäft öffnet um neun Uhr.', add: 'um neun Uhr', ans: 'Um neun Uhr öffnet das Geschäft.', zh: '商店九点开门。' },
      { src: 'Ich stehe jeden Tag um sieben Uhr auf.', add: 'jeden Tag', ans: 'Jeden Tag stehe ich um sieben Uhr auf.', zh: '我每天七点起床。' },
    ],
  },
  modal: {
    lv: 17,
    entry: 'modal',
    zh: '加情态动词',
    task: '加上情态动词「{add}」（要变位），整句打出来',
    rule: '情态动词变位放第二位，原来的动词变回原形放到句尾：Ich kann gut schwimmen。可分动词在句尾合成一个词（anrufen）。',
    order: '看两个动词：情态动词在第二位，另一个动词的原形在最后。',
    items: [
      { src: 'Ich schwimme gut.', add: 'können', ans: 'Ich kann gut schwimmen.', zh: '我游泳游得好。' },
      { src: 'Du kommst morgen.', add: 'müssen', ans: 'Du musst morgen kommen.', zh: '你明天必须来。' },
      { src: 'Wir kaufen heute Brot.', add: 'wollen', ans: 'Wir wollen heute Brot kaufen.', zh: '我们今天想买面包。' },
      { src: 'Er spielt am Abend Gitarre.', add: 'möchten', ans: 'Er möchte am Abend Gitarre spielen.', zh: '他晚上想弹吉他。' },
      { src: 'Ihr lernt für den Test.', add: 'müssen', ans: 'Ihr müsst für den Test lernen.', zh: '你们得为考试学习。' },
      { src: 'Sie spricht gut Deutsch.', add: 'können', ans: 'Sie kann gut Deutsch sprechen.', zh: '她德语说得好。' },
      { src: 'Ich rufe meine Mutter an.', add: 'wollen', ans: 'Ich will meine Mutter anrufen.', zh: '我想给我妈妈打电话。' },
      { src: 'Wir fahren nach Hamburg.', add: 'möchten', ans: 'Wir möchten nach Hamburg fahren.', zh: '我们想去汉堡。' },
      { src: 'Du hilfst mir.', add: 'können', ans: 'Du kannst mir helfen.', zh: '你可以帮我。' },
      { src: 'Man raucht hier nicht.', add: 'dürfen', ans: 'Man darf hier nicht rauchen.', zh: '这里不许抽烟。' },
      { src: 'Ich gehe heute früh ins Bett.', add: 'müssen', ans: 'Ich muss heute früh ins Bett gehen.', zh: '我今天得早点睡。' },
      { src: 'Er bleibt zu Hause.', add: 'sollen', ans: 'Er soll zu Hause bleiben.', zh: '他应该待在家里。' },
    ],
  },
  perfekt: {
    lv: 32,
    entry: 'perfekt',
    zh: '改成完成时',
    task: '改成完成时，整句打出来',
    rule: '完成时 = haben / sein 变位放第二位 + 过去分词放句尾。表示移动和状态变化的（fahren、gehen、ankommen、aufstehen、bleiben）用 sein。',
    order: '看两个动词：haben / sein 在第二位，过去分词在最后。',
    items: [
      { src: 'Ich kaufe ein Brot.', ans: 'Ich habe ein Brot gekauft.', zh: '我买了一个面包。' },
      { src: 'Wir spielen Fußball.', ans: 'Wir haben Fußball gespielt.', zh: '我们踢了足球。' },
      { src: 'Er fährt nach Köln.', ans: 'Er ist nach Köln gefahren.', zh: '他去了科隆。' },
      { src: 'Sie trinkt einen Tee.', ans: 'Sie hat einen Tee getrunken.', zh: '她喝了一杯茶。' },
      { src: 'Ich gehe ins Kino.', ans: 'Ich bin ins Kino gegangen.', zh: '我去看了电影。' },
      { src: 'Du schreibst eine E-Mail.', ans: 'Du hast eine E-Mail geschrieben.', zh: '你写了一封邮件。' },
      { src: 'Wir essen im Restaurant.', ans: 'Wir haben im Restaurant gegessen.', zh: '我们在饭馆吃了饭。' },
      { src: 'Der Zug kommt pünktlich an.', ans: 'Der Zug ist pünktlich angekommen.', zh: '火车准时到了。' },
      { src: 'Ich stehe um sieben Uhr auf.', ans: 'Ich bin um sieben Uhr aufgestanden.', zh: '我七点起床了。' },
      { src: 'Ihr macht die Hausaufgaben.', ans: 'Ihr habt die Hausaufgaben gemacht.', zh: '你们做了作业。' },
      { src: 'Sie bleibt zu Hause.', ans: 'Sie ist zu Hause geblieben.', zh: '她待在家里了。' },
      { src: 'Er liest ein Buch.', ans: 'Er hat ein Buch gelesen.', zh: '他读了一本书。' },
      { src: 'Wir besuchen unsere Oma.', ans: 'Wir haben unsere Oma besucht.', zh: '我们看望了奶奶。' },
    ],
  },
  weil: {
    lv: 36,
    entry: 'subClause',
    zh: '用 weil 连成一句',
    task: '用 weil 把两句连成一句（第二句是原因），整句打出来',
    rule: 'weil 引出的从句里，变位动词放到最后：…, weil ich krank bin。从句前面加逗号；主语跟在 weil 后面。',
    order: '看从句：weil 后面先是主语，变位动词放在从句最后。',
    items: [
      { src: 'Ich bleibe zu Hause. Ich bin krank.', ans: 'Ich bleibe zu Hause, weil ich krank bin.', zh: '我待在家里，因为我病了。' },
      { src: 'Er lernt Deutsch. Er will in Berlin arbeiten.', ans: 'Er lernt Deutsch, weil er in Berlin arbeiten will.', zh: '他学德语，因为他想在柏林工作。' },
      { src: 'Wir nehmen ein Taxi. Es regnet.', ans: 'Wir nehmen ein Taxi, weil es regnet.', zh: '我们打车，因为下雨了。' },
      { src: 'Sie ist müde. Sie hat schlecht geschlafen.', ans: 'Sie ist müde, weil sie schlecht geschlafen hat.', zh: '她很累，因为她没睡好。' },
      { src: 'Ich esse jetzt. Ich habe Hunger.', ans: 'Ich esse jetzt, weil ich Hunger habe.', zh: '我现在吃饭，因为我饿了。' },
      { src: 'Der Laden ist zu. Heute ist Sonntag.', ans: 'Der Laden ist zu, weil heute Sonntag ist.', zh: '商店关着，因为今天是星期天。' },
      { src: 'Wir gehen nicht spazieren. Es ist zu kalt.', ans: 'Wir gehen nicht spazieren, weil es zu kalt ist.', zh: '我们不去散步，因为太冷了。' },
      { src: 'Ich rufe dich an. Ich brauche deine Hilfe.', ans: 'Ich rufe dich an, weil ich deine Hilfe brauche.', zh: '我给你打电话，因为我需要你帮忙。' },
      { src: 'Er kommt zu spät. Der Bus hatte Verspätung.', ans: 'Er kommt zu spät, weil der Bus Verspätung hatte.', zh: '他迟到了，因为公交车晚点了。' },
      { src: 'Sie kauft ein Geschenk. Ihre Freundin hat Geburtstag.', ans: 'Sie kauft ein Geschenk, weil ihre Freundin Geburtstag hat.', zh: '她买礼物，因为她朋友过生日。' },
      { src: 'Ich mache das Fenster auf. Mir ist warm.', ans: 'Ich mache das Fenster auf, weil mir warm ist.', zh: '我把窗户打开，因为我觉得热。' },
      { src: 'Wir fahren mit dem Zug. Das ist billiger.', ans: 'Wir fahren mit dem Zug, weil das billiger ist.', zh: '我们坐火车，因为这样更便宜。' },
    ],
  },
  passive: {
    lv: 82,
    entry: 'passive',
    zh: '改成被动',
    task: '改成被动（werden + 过去分词，不用说是谁做的），整句打出来',
    rule: '被动 = werden 变位 + 过去分词放句尾。原来的第四格宾语变成主语（第一格），werden 跟它的单复数走：Die Fenster werden geputzt。man 去掉。',
    order: '看两个动词：werden 在第二位，过去分词在最后。',
    items: [
      { src: 'Man repariert das Auto.', ans: 'Das Auto wird repariert.', zh: '车在修。' },
      { src: 'Man baut hier ein neues Haus.', ans: 'Hier wird ein neues Haus gebaut.', alts: ['Ein neues Haus wird hier gebaut.'], zh: '这里在盖一栋新房子。' },
      { src: 'Man öffnet die Tür um acht Uhr.', ans: 'Die Tür wird um acht Uhr geöffnet.', alts: ['Um acht Uhr wird die Tür geöffnet.'], zh: '门八点开。' },
      { src: 'Man spricht in Österreich Deutsch.', ans: 'In Österreich wird Deutsch gesprochen.', alts: ['Deutsch wird in Österreich gesprochen.'], zh: '奥地利说德语。' },
      { src: 'Man putzt die Fenster jede Woche.', ans: 'Die Fenster werden jede Woche geputzt.', alts: ['Jede Woche werden die Fenster geputzt.'], zh: '窗户每周擦一次。' },
      { src: 'Man bezahlt die Rechnung online.', ans: 'Die Rechnung wird online bezahlt.', zh: '账单在网上付。' },
      { src: 'Man schreibt diesen Brief auf Deutsch.', ans: 'Dieser Brief wird auf Deutsch geschrieben.', zh: '这封信用德语写。' },
      { src: 'Man trinkt in Bayern viel Bier.', ans: 'In Bayern wird viel Bier getrunken.', alts: ['Viel Bier wird in Bayern getrunken.'], zh: '巴伐利亚人喝很多啤酒。' },
      { src: 'Man holt die Kinder um vier Uhr ab.', ans: 'Die Kinder werden um vier Uhr abgeholt.', alts: ['Um vier Uhr werden die Kinder abgeholt.'], zh: '孩子们四点被接走。' },
      { src: 'Man wäscht die Wäsche am Montag.', ans: 'Die Wäsche wird am Montag gewaschen.', alts: ['Am Montag wird die Wäsche gewaschen.'], zh: '衣服星期一洗。' },
      { src: 'Man lädt alle Nachbarn ein.', ans: 'Alle Nachbarn werden eingeladen.', zh: '所有邻居都被邀请了。' },
      { src: 'Man erklärt die Regeln am Anfang.', ans: 'Die Regeln werden am Anfang erklärt.', alts: ['Am Anfang werden die Regeln erklärt.'], zh: '规则在开头讲。' },
    ],
  },
  relative: {
    lv: 86,
    entry: 'relative',
    zh: '并成关系从句',
    task: '把第二句变成关系从句，接在名词后面，整句打出来',
    rule: '关系代词跟前面名词的性和数走，格看它在从句里做什么（mit dem、in der 介词放在关系代词前面）；从句里变位动词放最后，前面加逗号。',
    order: '看从句：关系代词紧跟逗号，变位动词放在从句最后。',
    items: [
      { src: 'Das ist der Mann. Der Mann wohnt neben mir.', ans: 'Das ist der Mann, der neben mir wohnt.', zh: '这就是住在我隔壁的那个男人。' },
      { src: 'Ich habe eine Freundin. Die Freundin kommt aus Spanien.', ans: 'Ich habe eine Freundin, die aus Spanien kommt.', zh: '我有一个从西班牙来的朋友。' },
      { src: 'Wo ist das Buch? Ich habe das Buch gestern gekauft.', ans: 'Wo ist das Buch, das ich gestern gekauft habe?', zh: '我昨天买的那本书在哪儿？' },
      { src: 'Das ist der Kollege. Ich arbeite oft mit dem Kollegen.', ans: 'Das ist der Kollege, mit dem ich oft arbeite.', zh: '这就是我常一起工作的同事。' },
      { src: 'Kennst du die Frau? Die Frau steht dort.', ans: 'Kennst du die Frau, die dort steht?', zh: '你认识站在那边的那个女人吗？' },
      { src: 'Ich suche den Schlüssel. Ich habe den Schlüssel verloren.', ans: 'Ich suche den Schlüssel, den ich verloren habe.', zh: '我在找我弄丢的钥匙。' },
      { src: 'Das ist das Kind. Ich habe dem Kind geholfen.', ans: 'Das ist das Kind, dem ich geholfen habe.', zh: '这就是我帮过的那个孩子。' },
      { src: 'Wir essen in dem Restaurant. Das Restaurant ist neu.', ans: 'Wir essen in dem Restaurant, das neu ist.', zh: '我们在那家新开的饭馆吃饭。' },
      { src: 'Hier ist die Wohnung. Wir wohnen in der Wohnung.', ans: 'Hier ist die Wohnung, in der wir wohnen.', zh: '这就是我们住的公寓。' },
      { src: 'Ich kenne die Leute. Die Leute wohnen oben.', ans: 'Ich kenne die Leute, die oben wohnen.', zh: '我认识住在楼上的那些人。' },
      { src: 'Das ist der Film. Ich habe dir von dem Film erzählt.', ans: 'Das ist der Film, von dem ich dir erzählt habe.', zh: '这就是我跟你讲过的那部电影。' },
      { src: 'Er hat einen Hund. Der Hund ist sehr groß.', ans: 'Er hat einen Hund, der sehr groß ist.', zh: '他有一条很大的狗。' },
    ],
  },
};

// 名词式 (改写怪 since 141, Lucas 2026-11-26): A2 动词式 → B2 名词式. The rule checks the key words (doc: 「规则查关键词」);
// each key is a list of accepted spellings, normalized.
/** 名词式. b2: the model answer, the phrase in front. main: the main clause alone, subject first — the phrase may stand in
 *  front of it (then the verb follows) or inside. ok: every phrase that says it in the right case (1.0.115: the old check
 *  looked for two key words and let «Nach seine Ankunft er rief sofort an» pass). */
export interface Nominal {
  a2: string;
  b2: string;
  main: string;
  ok: string[];
  zh: string;
}

export const REWRITES: Nominal[] = [
  { a2: 'Weil es stark regnet, fällt das Konzert aus.', b2: 'Wegen des starken Regens fällt das Konzert aus.', main: 'Das Konzert fällt aus', ok: ['wegen des starken Regens', 'aufgrund des starken Regens', 'wegen starken Regens', 'aufgrund starken Regens', 'wegen starkem Regen', 'aufgrund von starkem Regen', 'infolge des starken Regens', 'infolge starken Regens', 'wegen des Starkregens', 'aufgrund des Starkregens'], zh: '因为下大雨，音乐会取消了。' },
  { a2: 'Nachdem er angekommen war, rief er sofort an.', b2: 'Nach seiner Ankunft rief er sofort an.', main: 'Er rief sofort an', ok: ['nach seiner Ankunft', 'nach der Ankunft'], zh: '他一到就打了电话。' },
  { a2: 'Bevor wir abfahren, packen wir die Koffer.', b2: 'Vor der Abfahrt packen wir die Koffer.', main: 'Wir packen die Koffer', ok: ['vor der Abfahrt', 'vor unserer Abfahrt'], zh: '出发前我们收拾行李。' },
  { a2: 'Während wir essen, sprechen wir nicht.', b2: 'Während des Essens sprechen wir nicht.', main: 'Wir sprechen nicht', ok: ['während des Essens', 'beim Essen'], zh: '吃饭的时候我们不说话。' },
  { a2: 'Obwohl er krank war, ging er zur Arbeit.', b2: 'Trotz seiner Krankheit ging er zur Arbeit.', main: 'Er ging zur Arbeit', ok: ['trotz seiner Krankheit', 'trotz Krankheit', 'trotz der Krankheit'], zh: '他虽然病了，还是去上班了。' },
  { a2: 'Wenn man das Gerät benutzt, muss man vorsichtig sein.', b2: 'Bei der Benutzung des Geräts muss man vorsichtig sein.', main: 'Man muss vorsichtig sein', ok: ['bei der Benutzung des Geräts', 'bei der Benutzung des Gerätes', 'bei Benutzung des Geräts', 'bei Benutzung des Gerätes', 'beim Benutzen des Geräts', 'beim Benutzen des Gerätes', 'beim Gebrauch des Geräts', 'beim Gebrauch des Gerätes', 'bei der Verwendung des Geräts', 'bei der Verwendung des Gerätes', 'bei der Nutzung des Geräts', 'bei der Nutzung des Gerätes'], zh: '使用这台机器时要小心。' },
  { a2: 'Als sie geboren wurde, wohnten ihre Eltern in Köln.', b2: 'Bei ihrer Geburt wohnten ihre Eltern in Köln.', main: 'Ihre Eltern wohnten in Köln', ok: ['bei ihrer Geburt', 'zur Zeit ihrer Geburt', 'zum Zeitpunkt ihrer Geburt'], zh: '她出生时父母住在科隆。' },
  { a2: 'Seit sie umgezogen ist, fährt sie mit dem Rad zur Arbeit.', b2: 'Seit ihrem Umzug fährt sie mit dem Rad zur Arbeit.', main: 'Sie fährt mit dem Rad zur Arbeit', ok: ['seit ihrem Umzug', 'seit dem Umzug'], zh: '搬家以后她骑车上班。' },
  { a2: 'Weil die Preise steigen, sparen viele Familien.', b2: 'Wegen der steigenden Preise sparen viele Familien.', main: 'Viele Familien sparen', ok: ['wegen der steigenden Preise', 'aufgrund der steigenden Preise', 'infolge der steigenden Preise', 'wegen steigender Preise', 'aufgrund steigender Preise', 'infolge steigender Preise', 'wegen des Preisanstiegs', 'aufgrund des Preisanstiegs', 'wegen des Anstiegs der Preise', 'aufgrund des Anstiegs der Preise', 'wegen der Preissteigerung', 'wegen der Preissteigerungen', 'aufgrund der Preissteigerung', 'aufgrund der Preissteigerungen'], zh: '因为物价上涨，很多家庭在省钱。' },
  { a2: 'Damit die Luft sauberer wird, fahren mehr Busse.', b2: 'Zur Verbesserung der Luft fahren mehr Busse.', main: 'Mehr Busse fahren', ok: ['zur Verbesserung der Luft', 'zur Verbesserung der Luftqualität', 'für die Verbesserung der Luft', 'für eine Verbesserung der Luft', 'für eine bessere Luft', 'für bessere Luft', 'für eine sauberere Luft', 'für sauberere Luft', 'für saubere Luft'], zh: '为了让空气更干净，增加了公交车。' },
  { a2: 'Bis das Haus renoviert ist, wohnen wir bei Freunden.', b2: 'Bis zum Ende der Renovierung wohnen wir bei Freunden.', main: 'Wir wohnen bei Freunden', ok: ['bis zum Ende der Renovierung', 'bis zum Ende der Renovierung des Hauses', 'bis zum Abschluss der Renovierung', 'bis zum Abschluss der Renovierung des Hauses', 'bis zum Ende der Hausrenovierung', 'bis zur Fertigstellung des Hauses', 'während der Renovierung', 'während der Renovierung des Hauses'], zh: '房子装修好之前，我们住在朋友家。' },
  { a2: 'Wenn du dich anmeldest, bekommst du einen Ausweis.', b2: 'Bei der Anmeldung bekommst du einen Ausweis.', main: 'Du bekommst einen Ausweis', ok: ['bei der Anmeldung', 'bei deiner Anmeldung', 'bei Anmeldung', 'mit der Anmeldung', 'mit deiner Anmeldung', 'nach der Anmeldung', 'nach deiner Anmeldung'], zh: '登记的时候你会拿到一张证件。' },
  { a2: 'Als der Film begann, wurde es still.', b2: 'Bei Beginn des Films wurde es still.', main: 'Es wurde still', ok: ['bei Beginn des Films', 'bei Beginn des Filmes', 'beim Beginn des Films', 'zu Beginn des Films', 'zu Beginn des Filmes', 'mit Beginn des Films', 'mit dem Beginn des Films', 'am Anfang des Films', 'bei Filmbeginn', 'zu Filmbeginn'], zh: '电影开始时，四周安静下来。' },
  { a2: 'Nachdem sie die Prüfung bestanden hatte, feierte sie.', b2: 'Nach dem Bestehen der Prüfung feierte sie.', main: 'Sie feierte', ok: ['nach dem Bestehen der Prüfung', 'nach dem Bestehen ihrer Prüfung', 'nach bestandener Prüfung', 'nach der bestandenen Prüfung', 'nach ihrer bestandenen Prüfung'], zh: '她通过考试以后庆祝了一番。' },
  { a2: 'Weil er sich verspätet hat, haben wir den Zug verpasst.', b2: 'Wegen seiner Verspätung haben wir den Zug verpasst.', main: 'Wir haben den Zug verpasst', ok: ['wegen seiner Verspätung', 'aufgrund seiner Verspätung', 'infolge seiner Verspätung', 'durch seine Verspätung'], zh: '因为他迟到，我们没赶上火车。' },
  { a2: 'Wenn es einen Notfall gibt, rufen Sie 112 an.', b2: 'Im Notfall rufen Sie 112 an.', main: 'Rufen Sie 112 an', ok: ['im Notfall', 'bei einem Notfall', 'in einem Notfall', 'in Notfällen', 'bei Notfällen'], zh: '紧急情况请打 112。' },
  { a2: 'Obwohl es kalt war, gingen wir schwimmen.', b2: 'Trotz der Kälte gingen wir schwimmen.', main: 'Wir gingen schwimmen', ok: ['trotz der Kälte', 'trotz Kälte', 'trotz des kalten Wetters'], zh: '虽然很冷，我们还是去游泳了。' },
  { a2: 'Weil sie uns geholfen hat, sind wir fertig geworden.', b2: 'Dank ihrer Hilfe sind wir fertig geworden.', main: 'Wir sind fertig geworden', ok: ['dank ihrer Hilfe', 'mit ihrer Hilfe', 'durch ihre Hilfe', 'wegen ihrer Hilfe', 'aufgrund ihrer Hilfe', 'dank ihrer Unterstützung', 'mit ihrer Unterstützung'], zh: '多亏她帮忙，我们做完了。' },
  { a2: 'Wenn man regelmäßig Sport treibt, bleibt man gesund.', b2: 'Durch regelmäßigen Sport bleibt man gesund.', main: 'Man bleibt gesund', ok: ['durch regelmäßigen Sport', 'mit regelmäßigem Sport', 'dank regelmäßigen Sports', 'dank regelmäßigem Sport', 'bei regelmäßigem Sport', 'durch regelmäßiges Sporttreiben'], zh: '经常运动能保持健康。' },
  { a2: 'Als der Krieg zu Ende war, kehrte er zurück.', b2: 'Nach dem Ende des Krieges kehrte er zurück.', main: 'Er kehrte zurück', ok: ['nach dem Ende des Krieges', 'nach dem Ende des Kriegs', 'nach Ende des Krieges', 'nach Ende des Kriegs', 'am Ende des Krieges', 'am Ende des Kriegs', 'nach Kriegsende', 'nach dem Kriegsende'], zh: '战争结束后他回来了。' },
];

/** 名词式 as a kind: level and entry. */
export const RW_NOMINAL = { lv: 141, entry: 'nominal', zh: '改成名词式' } as const;
