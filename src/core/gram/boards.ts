// 规则怪谈看板 (语法教学统一框架, Lucas 2026-11-25): when a grammar system unlocks, the first question of that kind
// comes with a board — one rule in 30 seconds, and two sentences the player has already met (例句初印象 first, rule
// second). Seen boards are kept on the save (optional field) and can be read again in the wordbook.

import { EXAMPLES, parse } from '../cloze';
import type { GameState } from '../state';
import type { GramSys } from './task';
import type { BookSave } from './bookStat';
import type { RwKind } from '../../data/grammar/rewrites';

export interface Board {
  title: string;
  /** The rule, 2–4 short lines in Chinese. */
  lines: string[];
  /** Picks the player's own sentences that show it (whole German sentence). */
  shows?: RegExp;
  /** Sentences `shows` finds that are something else (das ist der Nachbar is no -bar, Er war geschlossen no 过去的过去). */
  not?: RegExp;
}

export const BOARDS: Partial<Record<GramSys, Board>> = {
  kein: { title: '规则怪谈 · 「没有」要说 kein', lines: ['名词前是 ein / eine / einen 时，否定不用 nicht，用 kein。', 'kein 的词尾跟 ein 一样：kein / keine / keinen / keinem。', '不带冠词的名词、复数也用 kein：Ich habe keine Zeit. Ich habe keine Kinder.'], shows: /\bkein(e|en|em|er)?\b/i },
  nicht: { title: '规则怪谈 · kein 还是 nicht', lines: ['ein + 名词、不带冠词的名词：用 kein。', 'der / die / das、mein / dein + 名词、动词、形容词：用 nicht。', '否定整句时 nicht 常放句末，但放在形容词、地点和句末动词前：Ich sehe den Bus nicht. Ich kann nicht kommen.'], shows: /\bnicht\b/i },
  mein: { title: '规则怪谈 · 我的、你的', lines: ['mein（我的）、dein（你的）放在名词前，词尾和 ein 一模一样。', 'mein Bruder / meine Mutter / meinen Schlüssel / mit meinem Freund。'], shows: /\b(mein|dein)(e|en|em|er)?\b/i },
  timePrep: { title: '规则怪谈 · am、um、im', lines: ['星期、早上晚上、周末：am（am Montag, am Abend）。', '钟点：um（um acht Uhr）。月份、季节：im（im Mai, im Winter）。', '夜里例外：in der Nacht。年份前不加介词：2024 war ich in Berlin.'], shows: /\b(am|um|im) (Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Wochenende|Morgen|Abend|Mittag|\w+ Uhr|Januar|Mai|Juli|Sommer|Winter)\b/ },
  modal: { title: '规则怪谈 · 情态动词把动词赶到句尾', lines: ['muss、kann、möchte、will 变位，放第二位。', '真正要做的那个动词用原形，放到句子最后。', 'Ich muss heute Brot kaufen.'], shows: /\b(muss|kann|möchte|will|darf|soll)\b.*\b\w+en[.?!]$/i },
  sep: { title: '规则怪谈 · 可分动词会裂开', lines: ['aufstehen、einkaufen、anrufen：现在时前缀掉到句末。', 'Ich stehe um sieben Uhr auf.', '和情态动词一起用时不裂开：Ich muss früh aufstehen.'] },
  imp: { title: '规则怪谈 · 叫人做事：du、ihr、Sie', lines: ['Sie：原形放句首 + Sie：Kommen Sie bitte!', 'du：去掉 -st，不说 du：Komm! Mach das Fenster auf!（e→i 换音的照换：Gib! Nimm! Lies!；a→ä 不换：Fahr!）', 'ihr：就是 ihr 的现在时形式，不说 ihr：Kommt! Macht auf!  sein 例外：Sei / Seid / Seien Sie leise!'] },
  datPron: { title: '规则怪谈 · 有些动词要 mir / dir', lines: ['helfen、gefallen、schmecken、gehören、danken 后面的人用第三格。', 'ich → mir，du → dir，er / es → ihm，sie（她）→ ihr，wir → uns，ihr → euch，sie（他们）→ ihnen，Sie → Ihnen。', 'gefallen / schmecken / gehören 的主语是东西：Das gefällt mir. Die Suppe schmeckt mir. Ich helfe dir.'], shows: /\b(hilf|helfe|hilfst|hilft|helfen|gefällt|schmeckt|schmecken|gehört|gehören|danke|dankt|danken|passt) [^.!?,]*\b(mir|dir|ihm|uns|euch|ihnen|Ihnen)\b|\b(mir|dir|ihm|uns|euch|ihnen|Ihnen) [^.!?,]*\b(helfen|geholfen|gefällt|schmeckt|geschmeckt)\b/i },
  praetSein: { title: '规则怪谈 · 说过去：war 和 hatte', lines: ['说过去，sein 和 haben 一般用 war / hatte，比 ist gewesen / hat gehabt 常用得多。', 'Ich war krank. Ich hatte keine Zeit.', 'ich / er war，du warst，wir / sie waren；hatte 同样：du hattest，wir hatten。'], shows: /\b(war|waren|hatte|hatten)\b/, not: /\b(hatten?|waren?)\b[^.!?,]*\b[a-zäöüß]*(ge|be|ver|er|ent)[a-zäöüß]+(t|en)\b|(t|en) (hatten?|waren?)\b/ },
  praetModal: { title: '规则怪谈 · konnte、musste、wollte', lines: ['情态动词的过去多用过去式：去掉变音，加 -te。', 'können → konnte，müssen → musste，wollen → wollte。', 'ich / er konnte（没有词尾），du konntest，wir konnten。例外：mögen → mochte。'], shows: /\b(konnte|musste|wollte|durfte)\b/ },
  praet: { title: '规则怪谈 · 书面的过去式', lines: ['故事、报纸里说过去用过去式。', '规则动词：词干 + te（machte）；强变化动词换元音（kam, ging）。', 'ich 和 er 同形，不再加人称词尾：ich machte, er kam。词干以 -t / -d 结尾加 -ete：arbeitete。'] },
  adj: { title: '规则怪谈 · 形容词的尾巴', lines: ['形容词放在名词前要加词尾。', 'der 后面多半是 -e / -en；ein / mein 没词尾时，形容词替它露出性别：ein guter Tee, ein gutes Brot；其余多是 -en：einen guten Tee。', '没有冠词时形容词带 der 的词尾：heißer Tee, kalte Milch。sein 后面不加词尾：Der Tee ist heiß.'] },
  mirror: { title: '规则怪谈 · 镜子里的自己', lines: ['反身动词：动作回到自己身上，要配 mich / dich / sich。', 'Ich freue mich. Er wäscht sich.', 'ich → mich，du → dich，er / sie / es / Sie → sich，wir → uns，ihr → euch。'], shows: /\bsich\b|\bich\b[^.!?,]* mich\b|\bdu\b[^.!?,]* dich\b|^[A-ZÄÖÜ][a-zäöüß]+ dich\b/i, not: /^(Ich|Er|Sie|Wir|Wer|Das|Es) dich\b/ },
  prep: { title: '规则怪谈 · 动词锁着介词', lines: ['有些动词固定配一个介词：warten auf, denken an, sich freuen über。', '介词后面的格也是固定的，要一起记。', 'Ich warte auf den Bus. Ich denke an dich.'] },
  ablaut: { title: '规则怪谈 · 换元音的几族', lines: ['强变化动词 du / er 换元音，分成几族：e → i（geben → gibt），e → ie（sehen → sieht），a → ä（fahren → fährt）。', '同族的动词变法基本一样，学会一个，同族都会；个别例外照记（nehmen → nimmt）。'] },
  prepDat: { title: '规则怪谈 · 永远接第三格的介词', lines: ['mit、bei、von、zu、aus、nach、seit 后面永远用第三格。', '阳性、中性 dem，阴性 der，复数 den（名词加 -n）。', '常缩写：zum、zur、beim、vom：Ich fahre mit dem Bus zur Arbeit.'], shows: /\b(mit|bei|von|aus|nach|seit) (dem|der|einem|einer)\b|\b(zum|zur|beim|vom) [A-ZÄÖÜ]/ },
  prepAcc: { title: '规则怪谈 · 永远接第四格的介词', lines: ['für、ohne、gegen、durch、um 后面永远用第四格。', '只有阳性会变：der → den，ein → einen；阴性、中性、复数不变。', 'Das ist für den Chef. Ich gehe ohne meinen Schirm.'], shows: /\b(für|ohne|gegen|durch) (den|die|das|einen|eine|ein)\b/ },
  twoway: { title: '规则怪谈 · 在哪里，还是去哪里', lines: ['in、an、auf、über、unter、vor、hinter、neben、zwischen 是双向介词。', '在哪里（Wo?）用第三格：Das Buch liegt auf dem Tisch.', '去哪里、放到哪里（Wohin?）用第四格：Ich lege das Buch auf den Tisch.', '常缩写：in dem → im，in das → ins，an dem → am：Ich gehe ins Kino. Ich bin im Kino.'], shows: /\b(in|an|auf|unter|neben) (dem|den)\b/, not: /wart|denk|dacht|freu|erinner|stolz|acht|hoff|verzicht|antwort|konzentrier|gewöhn|teil|glaub|leid|schuld|verl[aie]+ss|angewiesen|vorbereit|pass(t|en)? auf|Auf den ersten|auf den ersten|in den letzten|in den nächsten|in dem Moment|arbeite/i },
  woher: { title: '规则怪谈 · zum、beim、vom', lines: ['去人或店那里：zum Arzt, zur Post。', '在那里：beim Arzt, bei der Post。从那里来：vom Arzt, von der Post。', '城市和国家：nach Berlin / in Berlin / aus Berlin；带冠词的国家用 in：in die Schweiz。回家 nach Hause，在家 zu Hause。'], shows: /\b(zum|beim|vom) (Arzt|Zahnarzt|Hausarzt|Bäcker|Friseur|Supermarkt|Bahnhof|Flughafen|Markt|Strand|Metzger|Augenarzt|Chef|Nachbarn|Sport|Training|Kiosk|Amt|Bürgeramt)\b|\bzur (Arbeit|Post|Bank|Schule|Apotheke|Ärztin|Uni|Universität|Haltestelle|Polizei|Toilette|Kasse|Party)\b/ },
  posVerb: { title: '规则怪谈 · 放下和放着', lines: ['stellen / legen / hängen：把东西放过去（动作），Wohin? + 第四格。', 'stehen / liegen / hängen：东西在那儿（状态），Wo? + 第三格。', 'Ich stelle die Vase auf den Tisch. → Die Vase steht auf dem Tisch.', 'stellen = 竖着放（die Flasche），legen = 平放（das Handy），setzen / sitzen 用于坐。'], shows: /\b(steht|liegt|stellt|legt|stehen|liegen)\b/ },
  dblObj: { title: '规则怪谈 · 两个宾语谁在前', lines: ['两个名词：第三格（人）在前，第四格（物）在后：Ich gebe dem Kind den Ball.', '代词比名词靠前：Ich gebe ihm den Ball.', '两个代词：第四格在前：Ich gebe es dir.'], shows: /\b(mir|dir|ihm|Ihnen) (den|die|das|einen|eine|ein) [A-ZÄÖÜ]/ },
  artSuffix: { title: '规则怪谈 · 看词尾猜冠词', lines: ['-ung、-heit、-keit、-schaft、-tion、-tät、-erei：一定是 die；-ik 多半是 die。', '-chen、-lein：一定是 das（das Mädchen 也是 das）；-ment、-um 多半是 das（例外 der Moment、der Konsum）。', '-ling、-ismus：der。词尾规律有例外，例外照旧记。'] },
  compare: { title: '规则怪谈 · 比一比', lines: ['比较级：形容词 + er + als：Berlin ist größer als Köln。单音节常变音：alt → älter。', '最高级：am + (e)sten：am schnellsten。不规则：gut – besser – am besten，viel – mehr – am meisten，gern – lieber – am liebsten。', '一样：so … wie：so groß wie。'], shows: /\b([a-zäöüß]+er als|am [a-zäöüß]+sten|so [a-zäöüß]+ wie)\b/, not: /\b(aber|immer|oder|wieder|über|unter|hinter|weiter|einer|dieser|jeder|keiner|seiner|ihrer) als\b|\bam (ersten|letzten|nächsten)\b/ },
  connAdv: { title: '规则怪谈 · deshalb 之后动词抢先', lines: ['deshalb、trotzdem、dann、sonst、danach 放在句首时，自己就占第一位。', '所以变位动词紧跟着它，主语退到动词后面。', 'Es regnet, deshalb bleibe ich zu Hause.', 'und、aber、oder、denn 不占位：…, aber ich bleibe zu Hause.'], shows: /\b(deshalb|trotzdem|sonst|danach) [a-zäöüß]+ (ich|du|er|sie|es|wir|man)\b/i },
  negAdv: { title: '规则怪谈 · 还没和不再', lines: ['noch nicht：还没有（以后可能会）：Der Bus ist noch nicht da.', 'nicht mehr：不再（以前是）：Ich rauche nicht mehr.', '名词前：noch kein Geld / kein Geld mehr。'], shows: /\b(noch nicht|nicht mehr)\b/ },
  k2: { title: '规则怪谈 · 如果、要是、劳驾', lines: ['第二虚拟式说愿望、假设和客气话。', 'haben → hätte，sein → wäre，können → könnte；其余多用 würde + 原形。', 'Ich hätte gern einen Kaffee. Wenn ich Zeit hätte, würde ich kommen.'], shows: /\b(hätte|wäre|könnte|würde)\b/ },
  future: { title: '规则怪谈 · werden 说以后和猜测', lines: ['werden 变位放第二位，动词原形放句末：Ich werde morgen anrufen.', '也用来猜测，常加 wohl：Er wird wohl krank sein.（他大概病了）', '日常说将来多用现在时加时间词，werden 更正式、更确定。'], shows: /\b(ich werde|werde ich|du wirst|wirst du|wir werden|werden wir|er wird|sie wird|es wird)\b[^.!?,]* [a-zäöüß]+en[.!?]/i, not: /\b[a-zäöüß]*(ge[a-zäöüß]+|(ver|be|er|ent|zer|über|unter)[a-zäöüß]*(oben|ossen|oren|unden|ommen|ochen|ungen|ieben|iesen|ogen|offen|oten|orfen|orben|assen|alten|angen))en?[.!?]/ },
  relative: { title: '规则怪谈 · 关系从句', lines: ['用 der / die / das 接着解释前面的名词，从句里动词放末尾。', '性和数跟前面的名词，格看它在从句里做什么：', 'der Mann, der hier wohnt / den ich kenne / dem ich helfe。', '复数第三格是 denen：die Kinder, denen ich helfe。'], shows: /[A-ZÄÖÜ][a-zäöüß]+, (der|die|das|den|dem) [a-zäöüß]/ },
  passive: { title: '规则怪谈 · 被动：werden + 分词', lines: ['重点在「被做了什么」，不在谁做：Das Haus wird gebaut.', 'werden 变位放第二位，第二分词放句末。', '谁做的用 von + 第三格：Der Brief wird von meiner Mutter geschrieben.'], shows: /\b(wird|werden)\b[^.!?]*\bge[a-zäöüß]+(t|en)[.!?]/ },
  zuInf: { title: '规则怪谈 · zu + 原形、um … zu', lines: ['Ich habe Lust / keine Zeit / vor … 后面的动作：zu + 原形放句末。', '为了：主语相同 um … zu（Ich lerne, um in Deutschland zu arbeiten.），不同用 damit。', '情态动词、werden、lassen 后面不加 zu：Ich muss arbeiten.', '可分动词 zu 夹在中间：Ich habe keine Zeit, dich anzurufen.'], shows: /, um [^,.]*\bzu [a-zäöüß]+en\b|\b(Zeit|Lust|versucht|versuche|vergiss|angefangen|vor)\b[^.!?,]*, [^,.]*\bzu [a-zäöüß]+en\b|, damit (ich|du|er|sie|es|wir|ihr|man)\b/, not: /\bzu [a-zäöüß]+, um\b/ },
  alsWenn: { title: '规则怪谈 · als 还是 wenn', lines: ['过去只发生一次（或人生的一段）：als：Als ich klein war, …', '反复发生、现在和将来：wenn：Wenn es regnet, bleibe ich zu Hause.', '两个都是从句，动词放末尾。'], shows: /(^|, )(Als|als|Wenn|wenn) (ich|du|er|sie|wir)\b/ },
  plq: { title: '规则怪谈 · 过去的过去', lines: ['两件过去的事，先发生的那件用过去完成时：hatte / war + 第二分词。', 'Als wir ankamen, war der Zug schon abgefahren.', '常和 nachdem 一起用。'], shows: /\bhatten? [^.!?,]*\b[a-zäöüß]*ge[a-zäöüß]+(t|en)[,.!?]|\bwar(en)? [^.!?,]*\b[a-zäöüß]*(gegangen|gefahren|gekommen|geworden|gestorben|geflogen|gelaufen|geblieben|gefallen|gereist|gestiegen|gesunken|gezogen)[,.!?]|\b[a-zäöüß]*ge[a-zäöüß]+(t|en) hatten?\b/, not: /\b(und|aber) (hat|habe|haben|hast|ist|bin|sind|bist)\b|\bist\b|(echt|total|sehr|völlig) (abgefahren|heruntergekommen)/ },
  nachdem: { title: '规则怪谈 · nachdem 和 bevor', lines: ['nachdem：在……之后；bevor：在……之前。', '都是从句，动词放末尾。', 'Nachdem ich gegessen hatte, ging ich spazieren. Bevor ich gehe, rufe ich dich an.', 'nachdem 从句比主句早一个时态：hatte gegessen → ging；habe gegessen → gehe。'], shows: /\b(nachdem|bevor)\b/i },
  indirect: { title: '规则怪谈 · 问别人「是不是」', lines: ['间接问句是从句：变位动词放末尾。', '有疑问词照用：Weißt du, wo der Bahnhof ist?', '没有疑问词（是不是）用 ob：Ich weiß nicht, ob er kommt.'], shows: /, (ob|wo|wann|wie|warum|wohin|woher) (ich|du|er|sie|es|wir|ihr|man|der|die|das|mein[a-z]*|dein[a-z]*|sein[a-z]*|unser[a-z]*) /, not: /\bso [a-zäöüß]+, wie\b|\b(sah|sahen|sehe|sehen|Zeuge|mag), wie\b|\bwo du willst\b/ },
  lassen: { title: '规则怪谈 · lassen：让别人做', lines: ['lassen + 原形 = 让别人做 / 让某事发生：Ich lasse mein Auto reparieren.', 'lassen 变位放第二位，原形放句末。du lässt, er lässt。', 'sich lassen = 能被……：Das lässt sich machen.'], shows: /\b([Ll]asse|[Ll]ässt|[Ll]ass|[Ll]asst|[Ll]assen) [^.!?,]*\b[a-zäöüß]{3,}en[.!?,]|\b[a-zäöüß]{3,}en lassen\b/, not: /\b(offen|keinen|meinen|deinen|seinen|ihren|unseren|allein(en)?)( lassen\b|[.!?,])/ },
  passPast: { title: '规则怪谈 · 被动过去式', lines: ['过去的被动：wurde / wurden + 第二分词。', 'Die Brücke wurde 1900 gebaut.', '报纸和书面语里很常见。'], shows: /\b(wurde|wurden)\b[^.!?]*\bge[a-zäöüß]+(t|en)\b/ },
  genitive: { title: '规则怪谈 · 属格：谁的', lines: ['阳性和中性：des / eines，名词加 -(e)s：das Auto des Vaters。', '阴性和复数：der：die Farbe der Tür。', '口语常用 von + 第三格代替：das Auto von meinem Vater。', '人名加 -s 放在前面，不加撇号：Annas Auto, Peters Bruder。'], shows: /\b(des|eines) [A-ZÄÖÜ][a-zäöüß]*e?s\b/ },
  genPrep: { title: '规则怪谈 · wegen、trotz、während', lines: ['wegen（因为）、trotz（尽管）、während（期间）、innerhalb（之内）后面用属格。', 'wegen des Regens, trotz der Kälte, während der Arbeit。'], shows: /\b(wegen|trotz|während|innerhalb) (des|der|eines|einer)\b/i },
  nDecl: { title: '规则怪谈 · n 变化名词', lines: ['一些阳性名词（多指人）除了第一格单数都加 -(e)n：', 'der Kunde → den / dem / des Kunden；der Herr → den Herrn。', '常见：Kollege, Kunde, Junge, Nachbar, Mensch, Student, Patient；Name 属格是 des Namens。'] },
  nomAdj: { title: '规则怪谈 · 形容词变名词', lines: ['形容词当名词用要大写，词尾照形容词变：der Deutsche, ein Deutscher。', 'etwas / nichts / viel + 形容词 + es：etwas Gutes, nichts Neues。'], shows: /\b(etwas|nichts) [A-ZÄÖÜ][a-zäöüß]+es\b/ },
  dblConj: { title: '规则怪谈 · 成对的连词', lines: ['entweder … oder（要么……要么）、weder … noch（既不……也不）', 'sowohl … als auch（既……又）、nicht nur … sondern auch（不但……而且）', 'je + 比较级 …, desto + 比较级（越……越）：Je früher, desto besser.'], shows: /\b(weder [^.!?]*\bnoch|entweder [^.!?]*\boder|sowohl [^.!?]*\bals auch|nicht nur [^.!?]*\bsondern|je [^.!?]*\b(desto|umso))\b/i },
  tempClause: { title: '规则怪谈 · während、seit、bis', lines: ['während：同时（Während ich koche, hört er Musik.）', 'seit(dem)：从过去一直到现在，德语用现在时（Seit ich hier wohne, …）', 'bis：直到（Warte, bis ich komme.）。都是从句，动词放末尾。'], shows: /(^|, )(Während|während|Seit|seit|Bis|bis) (ich|du|er|sie|wir)\b/ },
  k1: { title: '规则怪谈 · 他说他是……', lines: ['转述别人的话（书面、新闻）用第一虚拟式：er sei, er habe, er könne, er werde。', 'Er sagte, er sei krank. = 他说他病了（我只是转述）。', '第一虚拟式和直陈式一样时（wir haben）换成第二虚拟式（wir hätten）。'], shows: /, (er|sie|es|man) (sei|habe|könne|werde)\b/ },
  fvg: { title: '规则怪谈 · 名词定动词', lines: ['eine Entscheidung treffen（做决定）、Rücksicht nehmen（顾及）', 'zur Verfügung stellen（提供）、zum Ausdruck bringen（表达）、in Betracht ziehen（考虑）', '功能动词结构是固定搭配，整块记。'], shows: /\bEntscheidung(en)?\b[^.!?]* (treffen|trifft|triffst|traf|trafen|getroffen)\b|\b(treffen|trifft|triff|traf|trafen)\b[^.!?]* Entscheidung(en)?\b|\bRücksicht\b[^.!?]* (nehmen|nimmt|nimmst|nahm|genommen)\b|\b(nehmen|nimmt|nimm|nehme|nahm)\b[^.!?]* Rücksicht\b|\bzur Verfügung\b|\bin Betracht\b|\bzum Ausdruck\b/ },
  passAlt: { title: '规则怪谈 · 不用 werden 的被动', lines: ['sein + zu + 不定式 = 能被 / 必须被：Das ist leicht zu erklären.（haben + zu = 必须做：Ich habe viel zu tun.）', 'sich lassen + 不定式 = 能被：Das lässt sich reparieren.', '动词词干 + -bar = 能被……的：lesbar, bezahlbar, unvermeidbar。'], shows: /\b(ist|sind|war|waren) [^.!?,]*\b(leicht|schwer|kaum|nicht|nichts|kein[a-z]*|nur|einfach|gut|noch|nirgends|deutlich) ([a-zäöüß]+ )?zu [a-zäöüß]+en[.!?]|\b(lässt|lassen|ließ) sich\b[^.!?,]* [a-zäöüß]{3,}en[.!?,]|\b[a-zäöüß]{3,}bar(e|en|er|es|em)?\b/, not: /vereinbar|einfallen|ließ sich|wunderbar|offenbar|dankbar|furchtbar|kostbar|scheinbar|mittelbar|sonderbar|fruchtbar|lassen Sie|\bZeit\b/ },
  nomPrep: { title: '规则怪谈 · 书面介词', lines: ['aufgrund（由于）、infolge（由于……的结果）、angesichts（鉴于）', 'mithilfe（借助）、anhand（根据）、bezüglich / hinsichtlich（关于）', '后面跟属格：aufgrund des Wetters；没有冠词时用 von：aufgrund von Regen。'], shows: /\b(aufgrund|infolge|angesichts|mithilfe|anhand|bezüglich|hinsichtlich)\b/i },
  hinHer: { title: '规则怪谈 · hin 和 her', lines: ['her = 朝说话人这边来：Komm herein!（进来！）', 'hin = 从说话人那边去：Geh hinaus!（出去！）', '口语里不分方向，都缩成 rein（进）、raus（出）、rauf（上）、runter（下）：Komm rein! Geh raus!'], shows: /\b(herein|hinein|heraus|hinaus|herauf|hinauf|herunter|hinunter|herkommen|hingehen|rein|raus|rauf|runter)\b/i },
  k2Past: { title: '规则怪谈 · 本来会……', lines: ['过去没发生的事：hätte / wäre + 第二分词。', 'Ich hätte dich angerufen.（我本来会给你打电话。）Ich wäre gekommen.（我本来会来。）', '放进 wenn 从句里，hätte / wäre 到最后：Wenn ich das gewusst hätte!（我要是早知道就好了！）'], shows: /\b(hätte|wäre)\b[^.!?,]* ge[a-zäöüß]+(t|en)\b/ },
  b2Conj: { title: '规则怪谈 · sofern、indem、soweit', lines: ['sofern = 只要、如果；soweit = 就……而言（Soweit ich weiß …）', 'indem = 通过……的方式：Man lernt eine Sprache, indem man viel spricht.', 'wohingegen = 而（对比）。都是从句，动词放末尾。'], shows: /\b(sofern|indem|soweit|wohingegen)\b/i },
  concess: { title: '规则怪谈 · 虽然……但是', lines: ['zwar …, aber …：Die Wohnung ist zwar klein, aber gemütlich.', 'einerseits …, andererseits …（一方面……另一方面）', 'wenngleich = 尽管（从句，动词放末尾）。zwar 后面不用 sondern。'], shows: /\b(zwar|einerseits)\b/i },
  // 1.0.78 语法到 B2 (Lucas 2026-12-09 选 1 和 3)
  v2: { title: '规则怪谈 · 动词永远站第二位', lines: ['德语陈述句里，变位动词站第二位，谁站第一位都行。', '时间、地点放句首，主语就退到动词后面：Heute gehe ich ins Kino.', '不说 Heute ich gehe …（这是中文和英语的语序）。'], shows: /^(Heute|Morgen|Dann|Jetzt|Am [A-Z][a-z]+|Im [A-Z][a-z]+) [a-zäöüß]+ (ich|du|er|sie|es|wir|ihr|man)\b/ },
  klammer: { title: '规则怪谈 · 句框：动词夹住整句', lines: ['情态动词站第二位，真正要做的动词用原形，放到最后。', '中间的东西都夹在两个动词之间：Ich muss heute im Supermarkt Brot kaufen.', '完成时（habe … gekauft）、可分动词（stehe … auf）也是这样夹。'], shows: /^(Ich|Du|Er|Sie|Wir) (muss|kann|will|möchte|darf|soll|müssen|können|wollen|möchten) [^,]+ [a-zäöüß]{3,}en[.!?]$/ },
  subOrder: { title: '规则怪谈 · 从句的动词躲到最后', lines: ['weil、dass、wenn、ob、obwohl 引出从句，变位动词放从句最后。', '…, weil ich müde bin.（不说 weil ich bin müde）', '有情态动词时，情态动词放最后：…, dass ich morgen kommen kann.'], shows: /, (weil|dass|wenn|ob|obwohl) (ich|du|er|sie|es|wir) [^,.!?]+[.!?]/ },
  adjPrep: { title: '规则怪谈 · 形容词也锁着介词', lines: ['和动词一样，有些形容词和名词固定配介词。', 'stolz auf, zufrieden mit, interessiert an, abhängig von, verantwortlich für。', 'Angst vor, Lust auf, Interesse an：Ich habe Angst vor Hunden.'], shows: /\b(stolz auf|zufrieden mit|interessiert an|Angst vor|Lust auf|Interesse an)\b/ },
  sodass: { title: '规则怪谈 · 太……以至于', lines: ['so + 形容词 …, dass …：说结果。', 'Der Koffer ist so schwer, dass ich ihn kaum tragen kann.', '也可以连写：Es regnete stark, sodass wir zu Hause blieben。dass 引出从句，动词放最后。'], shows: /\bso [a-zäöüß]+, dass\b|\bsodass\b/ },
  ohneZu: { title: '规则怪谈 · ohne … zu、statt … zu', lines: ['ohne … zu：没做……就。Er ging, ohne zu zahlen.', 'statt … zu：不做……而是。Statt zu lernen, spielt er.', '和 um … zu 一样，zu + 原形放末尾；主语不同时用 ohne dass / statt dass。'], shows: /(^|, )([Oo]hne|[Ss]tatt|[Aa]nstatt) ([^,.!?]* )?zu [a-zäöüß]+en\b/ },
  relWas: { title: '规则怪谈 · alles, was …', lines: ['alles、etwas、nichts、vieles、das 后面的关系从句用 was。', 'Ich verstehe alles, was du sagst. Das ist das Beste, was ich je gegessen habe.', '指代前面整句话也用 was：Er kam zu spät, was mich ärgerte。'], shows: /\b(alles|etwas|nichts|das), was\b/i },
  irgend: { title: '规则怪谈 · irgend-：说不准是哪个', lines: ['irgend + 疑问词 = 某个、随便哪个。', 'irgendwo 某处，irgendwann 某时，irgendwie 不知怎么地，irgendwas 什么东西，irgendjemand 某个人。', 'Mein Handy muss irgendwo hier sein.'], shows: /\birgend(wo|wann|wie|was|jemand)\b/i },
  modalPerf: { title: '规则怪谈 · 本来应该……：hätte … sollen', lines: ['情态动词前面还有动词时，完成时用两个原形：Ich habe warten müssen.', 'Du hättest früher anrufen sollen.（你本来应该早点打电话）', '不说 gesollt / gemusst；从句里 hätte 放到两个原形前面：…, dass ich hätte anrufen sollen。'], shows: /\bhätte[a-z]* [^,.!?]*en (sollen|müssen|können)\b/ },
  nominal: { title: '规则怪谈 · 书面语爱用名词', lines: ['书面语常把从句压成「介词 + 名词」。', 'Weil es regnete → Wegen des Regens；Obwohl es kalt war → Trotz der Kälte。', 'Nachdem wir angekommen waren → Nach unserer Ankunft；Bevor … → Vor …。'] },
  // 1.0.50 语法体检 选 4
  man: { title: '规则怪谈 · man 和 es gibt', lines: ['man（人们、大家）当主语，动词跟 er 一样变：man kann, man muss, man spricht。', 'es gibt（有）后面的东西用第四格：Es gibt einen Park. Hier gibt es keinen Supermarkt.'], shows: /\b(man|es gibt|gibt es)\b/i },
  wissen: { title: '规则怪谈 · wissen 还是 kennen', lines: ['wissen = 知道一件事，后面常跟从句或 das / es：Ich weiß, wo er wohnt.', 'kennen = 认识、熟悉人、地方、东西：Ich kenne ihn. Kennst du Berlin?', 'wissen 现在时不规则：ich weiß, du weißt, er weiß。'], shows: /\b([Ii]ch|[Ee]r|[Ss]ie|[Mm]an|[Dd]u) (weiß|weißt) |\b[Ww]eißt? (ich|du|er|sie|man|jemand)\b|\b(kenne|kennst|kennt)\b/i },
  doch: { title: '规则怪谈 · ja、nein、doch', lines: ['肯定问句用 ja / nein 回答：Kommst du? — Ja. / Nein.', '否定问句（带 nicht / kein）：同意否定说 nein，反驳、其实是肯定的说 doch。', 'Hast du keinen Hunger? — Doch, ich habe Hunger!（不，我饿）'] },
  wfrage: { title: '规则怪谈 · wer、wen、wem', lines: ['问人也分格：主语 wer，第四格 wen，第三格 wem；问东西用 was。', 'Wer hilft dir? — Mein Bruder. Wen besuchst du? — Meine Oma. Wem hilfst du? — Meiner Mutter.', '看动词：helfen、gehören、gefallen 要第三格（wem），besuchen、sehen、fragen 要第四格（wen）。'] },
  dieser: { title: '规则怪谈 · dieser、welcher、jeder', lines: ['dieser（这个）、welcher（哪个）、jeder（每个）的词尾和 der / die / das 一样。', 'der → dieser，die → diese，das → dieses，den → diesen，dem → diesem。', 'Welchen Bus nimmst du? Jeden Tag. Dieses Jahr.'], shows: /\b(dies|welch|jed)(er|e|es|en|em)\b/i },
  daWo: { title: '规则怪谈 · darauf、worauf', lines: ['动词带介词（warten auf, denken an）时，指东西和事情不用 auf es，要说 da + 介词：Ich warte darauf.', '提问用 wo + 介词：Worauf wartest du? 介词以元音开头时中间加 r：darauf, daran, worüber。', '指人还是用介词 + 代词：Ich warte auf ihn. Auf wen wartest du?'], shows: /\b(da|wo)r?(auf|an|über|mit|für|von|zu)\b/i, not: /, damit\b|^Damit (ich|du|er|sie|es|wir|ihr|man|der|die|das)\b|\bdazu kommen\b/i },
  wordfam: { title: '规则怪谈 · 一个词根长出一家', lines: ['fahren → die Fahrt, der Fahrer, abfahren。', '认出词根，新词就不陌生。'] },
  // 语法补全 7 (Lucas 2026-12-10 选 7)
  gerade: { title: '规则怪谈 · 德语没有「正在」', lines: ['德语动词没有进行时：正在做 = 现在时 + gerade：Ich koche gerade.', '刚做完 = 完成时 + gerade：Ich habe gerade gekocht.', 'gleich 是「马上、一会儿」：Ich koche gleich.（还没开始）'], shows: /\bgerade\b/, not: /nicht gerade|gerade (Linie|Zahl|deshalb|deswegen|weil|dann|noch|mal)|sitz|\bgerade[.!?]/i },
  uhr: { title: '规则怪谈 · 钟点和数字', lines: ['21–99 先说个位：einundzwanzig、achtundsechzig。', 'halb acht = 七点半（往八点走了一半）；Viertel nach / vor acht = 八点一刻 / 差一刻八点。', 'Uhr 是几点钟（um acht Uhr），Stunde 是几个小时（zwei Stunden）。'], shows: /\b(halb|Viertel) (nach |vor )?(eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)\b/ },
  datum: { title: '规则怪谈 · 几月几号', lines: ['日期用序数词：der erste、der dritte、der siebte；1–19 加 -te，20 以上加 -ste（der zwanzigste）。', 'am + 序数词 -en：am dritten Mai；写作 am 3. Mai。', 'im Mai（月份）、am Montag（星期）、um acht Uhr（钟点）、2026（年份前不加 in）。'], shows: /\bam (\d+\.|[a-z]+ten) (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b/ },
  artUse: { title: '规则怪谈 · ein、der，还是不加', lines: ['第一次提到、说「一个」：ein；说过的、大家都知道是哪个：der。', '职业、国籍、语言前不加：Ich bin Lehrer. Ich spreche Deutsch.', '不可数的东西泛指不加：Ich trinke Kaffee. 复数泛指不加：Ich mag Hunde.'] },
  persAcc: { title: '规则怪谈 · mich、dich、ihn', lines: ['宾语用第四格：ich → mich，du → dich，er → ihn，sie → sie，es → es，wir → uns，ihr → euch，Sie → Sie。', 'sie、es、Sie 跟第一格一样，其余都变；第三人称里只有 er → ihn 变样。', 'Ich sehe ihn. Ich liebe dich. Kennst du sie?'], shows: /\b(ihn|mich|dich)\b/ },
  conjA: { title: '规则怪谈 · aber、sondern、denn、weil', lines: ['aber 但是；sondern 不是……而是（前面一定有否定）。', 'denn 和 weil 都是「因为」：denn 后面正常语序（denn ich bin müde），weil 后面动词放最后（weil ich müde bin）。', 'und、aber、oder、sondern、denn 不占位置，后面照常主语 + 动词。'], shows: /, (aber|sondern|denn|weil) / },
  demPron: { title: '规则怪谈 · Den nehme ich.', lines: ['der / die / das 可以单独当代词用，指刚说过的东西或人，比 er / sie / es 更强调。', '格照名词走：Der Mantel? Den nehme ich.（第四格）Die Frau? Der habe ich geholfen.（第三格）', '常放句首：Das weiß ich nicht. Den kenne ich.'], shows: /^(Den|Der|Die|Das|Dem) (nehme|kenne|finde|mag|habe|kaufe|weiß|will|kann|glaube) (ich|er|sie|wir|man)\b/ },
  // 考纲对照 第二版 (Lucas 2026-12-10)
  modalCombo: { title: '规则怪谈 · 必须被修、没能来', lines: ['情态动词 + 被动：Das muss repariert werden.（分词 + werden 放句尾）', '情态动词的完成时：haben + 两个原形：Ich habe arbeiten müssen.（不说 gemusst）', '从句里 haben 跑到两个原形前面：…, dass ich nicht habe kommen können.'] },
  passPerf: { title: '规则怪谈 · worden 还是 geworden', lines: ['被动的完成时：sein + 分词 + worden：Das Haus ist 1900 gebaut worden.', '「变成」的完成时才用 geworden：Er ist Arzt geworden.'], shows: /\b(ist|sind|bin|bist|seid|war|waren) [^.!?,]* [a-zäöüß]+(t|en) worden\b/ },
  partAdj: { title: '规则怪谈 · 正在睡的孩子、煮好的蛋', lines: ['原形 + d = 正在做的：das schlafende Kind。', '第二分词 = 做完的、被做的：das gekochte Ei。', '放在名词前照常加形容词词尾。'] },
  einer: { title: '规则怪谈 · Ich habe einen. / Das ist meins.', lines: ['名词省掉以后，ein / kein / mein 自己带上 der 的尾巴：einer、eine、eins；keiner；meiner、meine、meins。', '第四格阳性：einen、keinen、meinen。'] },
  esPlace: { title: '规则怪谈 · Es freut mich, dass …', lines: ['真正的主语是后面的从句或 zu 不定式时，句首放 es 占位：Es ist wichtig, pünktlich zu sein.', '从句放到句首，es 就去掉：Dass du kommst, freut mich.'] },
  mittelfeld: { title: '规则怪谈 · 中间怎么排', lines: ['代词最前：Ich gebe es dir.', '然后大致是 时间 – 原因 – 方式 – 地点：Ich fahre morgen mit dem Zug nach Berlin.', '否定整句的 nicht 往后放，在句尾动词和地点、方式前面。'] },
  particles: { title: '规则怪谈 · mal、doch、ja、denn', lines: ['mal 让请求变轻：Komm mal her!', 'doch 劝或「明明」：Komm doch mit! / Das weißt du doch!', 'ja 惊讶或「你也知道」：Das ist ja toll!；denn 问句里表示好奇：Was ist denn los?'] },
  quantDet: { title: '规则怪谈 · 有些、几个、很少', lines: ['manche 有些；ein paar 几个（paar 小写、不变）；wenige 很少几个；irgendwelche 随便哪些。', '后面的形容词：wenige 后面 -e（wenige neue Bücher）；manche 后面 -en 或 -e 都对，书里先教 -en（manche alten Häuser）。'], shows: /\b(manche|Manche|ein paar|irgendwelche)\b/ },
  // 考纲对照 第三版 (Lucas 2026-12-10「补」)
  timeSpan: { title: '规则怪谈 · 两年前、一周后', lines: ['往回数 vor（vor zwei Jahren），往后数 in（in einer Woche），都接第三格，复数加 -n。', '一直持续到现在 seit（seit drei Jahren）；打算多久 für（für zwei Wochen）；从……起 ab；某件事之后 nach。'], shows: /\b(vor|seit|in) (einem|einer|zwei|drei|vier|fünf|zehn) (Jahr|Jahren|Monat|Monaten|Woche|Wochen|Tag|Tagen|Minuten|Stunde)\b/ },
  werden3: { title: '规则怪谈 · werden 身兼三职', lines: ['+ 名词 / 形容词 = 变成：Es wird kalt.', '+ 原形 = 将来：Ich werde kommen.', '+ 分词 = 被动：Das Haus wird gebaut.（看句尾）'], shows: /\b(werde|wirst|wird|werden|werdet)\b/ },
  einander: { title: '规则怪谈 · 互相', lines: ['互相 = einander。', '配介词时连写：miteinander、aufeinander、voneinander、aneinander、füreinander。'], shows: /\b\w*einander\b/ },
  artSense: { title: '规则怪谈 · 换个冠词换个意思', lines: ['der See 湖 / die See 海；der Leiter 领导 / die Leiter 梯子。', 'das Steuer 方向盘 / die Steuer 税；der Teil 部分 / das Teil 零件；das Gehalt 工资。'], shows: /\b(See|Leiter|Steuer|Teil|Gehalt|Schild|Band)\b/ },
  // B2 只书没题补题 (Lucas 2026-12-10「完成B2 4条」)
  modalGuess: { title: '规则怪谈 · 肯定、大概、据说', lines: ['muss 肯定；dürfte 大概；könnte 可能；kann nicht 不可能。', 'soll 据说（别人说）；will 他自己声称。过去的事：Er muss es vergessen haben.'], shows: /\b(dürfte|müsste) [^.!?,]*\b(sein|haben)[.!?,]|\b[Ee]r soll [^.!?,]*\b(sein|haben)[.!?]|\bmuss [^.!?,]*\b[a-zäöüß]*ge[a-zäöüß]+(t|en) (sein|haben)\b|\bdas muss [^.!?,]*\bsein\b/i },
  fut2: { title: '规则怪谈 · 他大概已经走了', lines: ['werden + 分词 + haben / sein：Er wird den Zug verpasst haben.', '猜已经发生的事（常带 wohl），或到将来某时已经做完。'], shows: /\b(wird|werde|wirst|werden) [^.!?,]*\b[a-zäöüß]+(t|en) (haben|sein)[.!?]/, not: /zu [a-zäöüß]+en sein|(überrascht|zufrieden|bekannt|erfreut) sein/ },
  passK2: { title: '规则怪谈 · 本来会被……', lines: ['wäre + 分词 + worden：Das Spiel wäre abgesagt worden.', '带情态动词：hätte … werden müssen。被动永远是 worden。'], shows: /\b(wäre|wären|wärst)\b[^.]*\bworden\b/ },
  longAttr: { title: '规则怪谈 · der von ihm geschriebene Brief', lines: ['冠词 – 补充成分 – 分词（加词尾）– 名词。', '正在做：die am Bahnhof wartenden Leute；做完的：das gestern reparierte Auto。'], shows: /\b(der|die|das|den|dem) (von|vom|im|am|gestern|ständig)\b[^.,]* \w+(te|ten|nde|nden) [A-ZÄÖÜ]\w+/ },
  measure: { title: '规则怪谈 · 一杯水、两公斤苹果', lines: ['单位直接放在东西前面，不加 von：eine Tasse Kaffee, ein Glas Wasser。', '阴性单位词要变复数：zwei Flaschen, drei Tassen。', 'Kilo、Gramm、Liter 跟数字时不变：zwei Kilo Äpfel, 200 Gramm Käse。'], shows: /\b(Tasse|Tassen|Flasche|Flaschen|Glas|Kilo|Gramm|Liter|Packung|Dose|Scheibe|Scheiben) [A-ZÄÖÜ][a-zäöüß]+\b/ },
  subConj: { title: '规则怪谈 · 既然、万一、一……就', lines: ['da 既然、因为；falls 万一；sobald 一……就；solange 只要还……；auch wenn 即使。', '都是从属连词，从句里变位动词放最后：Falls es regnet, bleiben wir zu Hause.'], shows: /(^|, )(Da|da) (ich|er|sie|es|wir|ihr|man|der|die|das|mein[a-z]*|dein[a-z]*|unser[a-z]*|kein[a-z]*|heute|morgen|so) |(^|, )([Ff]alls|[Ss]obald|[Ss]olange|[Aa]uch wenn) [a-zäöüß]/, not: /\bda (es|der|die|das) (ist|war|sind|gibt)\b/ },
  condV1: { title: '规则怪谈 · 省掉 wenn 的条件句', lines: ['条件句可以不说 wenn，把变位动词放到句首：Hätte ich Zeit, würde ich kommen.', '信件里常说 Sollten Sie Fragen haben, …（万一您有问题）', '后面的主句照样动词紧跟在逗号后。'], shows: /^(Hätte|Hätten|Hättest|Wäre|Wären|Wärst|Sollte|Sollten|Solltest|Käme|Könnte) [^,?]+, [^?]+[.!]$/ },
  brauchenZu: { title: '规则怪谈 · 「不必」不是 nicht dürfen', lines: ['不必 = nicht brauchen + zu + 原形（= nicht müssen）：Du brauchst nicht zu kommen.', 'nicht dürfen 是「不许」：Du darfst hier nicht rauchen.', 'scheinen（好像）后面也要 zu：Er scheint krank zu sein.'], shows: /\bbrauch[a-z]* [^.!?,]*\b(nicht|nur|nichts|kein[a-z]*) ([^.!?,]* )?zu [a-zäöüß]+en\b|\bschein(e|st|t|en) [^.!?,]*\bzu [a-zäöüß]+en?\b/ },
  postPrep: { title: '规则怪谈 · 跟在名词后面的介词', lines: ['meiner Meinung nach（依我看）、dem Bericht zufolge（据报道）', 'den Fluss entlang（沿着河，第四格）、dem Bahnhof gegenüber（在火车站对面，第三格）'], shows: /\b(Meinung nach|zufolge|entlang|gegenüber)\b/ },
  perceive: { title: '规则怪谈 · 看见他来，听见他唱', lines: ['sehen、hören、fühlen、spüren + 第四格 + 原形，不加 zu。', 'Ich höre ihn singen. Ich sehe die Kinder spielen.', '和 lassen、情态动词一样：后面直接跟原形。'] },
  quantAdj: { title: '规则怪谈 · alle 还是 viele', lines: ['alle 像 die 一样，后面的形容词用 -en：alle neuen Bücher。', 'viele、einige、wenige 不算冠词，形容词自己带词尾：viele neue Bücher。'], shows: /\b([Aa]lle|[Vv]iele|[Ee]inige|[Ww]enige|[Mm]ehrere) (?!mein|dein|sein|ihr|unser|eur|dies|solch|and|starrten)[a-zäöüß]+en? [A-ZÄÖÜ][a-zäöüß]+/ },
  passImp: { title: '规则怪谈 · 没有主语的被动', lines: ['只说发生了什么，不管谁做：Hier wird nicht geraucht. Auf der Party wurde getanzt.', '没有主语，werden 一律用单数 wird / wurde。', '第三格照样保留：Hier wird dir geholfen.（不说 Hier wirst du geholfen）'] },
  k2Strong: { title: '规则怪谈 · käme、gäbe、wüsste', lines: ['强变化动词的第二虚拟式 = 过去式 + 变音 + e：kam → käme，gab → gäbe，wusste → wüsste。', 'Wenn er jetzt käme, … Es gäbe keine Probleme. Wenn ich das wüsste!', '口语也可以说 würde + 原形，但 gäbe、wüsste、ginge 很常见。'], shows: /\b(käme|gäbe|wüsste|ginge|bliebe|fände|täte|läge|sähe)\b/ },
  zuPerf: { title: '规则怪谈 · 已经做了、被做', lines: ['先发生的事：gefunden zu haben、angekommen zu sein。', '被做的事：eingeladen zu werden。', 'Ich freue mich, Sie kennengelernt zu haben. Er hofft, eingeladen zu werden.'], shows: /\b[a-zäöüß]*(ge|be|ver|er|ent|ab|an|auf)[a-zäöüß]+(t|en) (zu (haben|werden)|worden zu sein)\b|\b[a-zäöüß]*(gekommen|gegangen|gefahren|geworden|gewesen) zu sein\b/ },
  partPhrase: { title: '规则怪谈 · 正在做的、做完的、要做的', lines: ['-end = 正在做的：das weinende Kind。', '第二分词 = 做完的、被做的：das reparierte Fahrrad。', 'zu + -end = 要做的：die zu erledigende Arbeit。'], shows: /\b(der|die|das|den|dem) zu [a-zäöüß]+end(e|en) [A-ZÄÖÜ]|\b(der|die|das|den|dem|ein|eine|einen|einem|einer) (schlafend|weinend|lachend|spielend|wartend|kochend|brennend|fahrend|singend|bellend|schreiend|steigend|sinkend|wachsend|leuchtend|tanzend|stehend|liegend|sterbend|gekocht|gebraten|repariert|gefunden|gestohlen|gebraucht|verletzt|verloren|zerbrochen|gebrochen|geöffnet|geschlossen)(e|en|er|es|em) [A-ZÄÖÜ]/ },
  // 语法书补全 (1.0.114, Lucas 2026-12-24「12345全做」)
  timeAdv: { title: '规则怪谈 · 每天早上、今晚、第一次', lines: ['morgens、abends、montags（小写）= 每到那时候都；heute Abend、morgen früh = 这一次。', 'jeden Tag、letzte Woche、nächsten Monat 直接用第四格，前面不加 am、in。', '第一次 = zum ersten Mal；每周两次 = zweimal pro Woche；每十分钟 = alle zehn Minuten。'], shows: /\b(jeden (Tag|Abend|Morgen|Monat)|jede Woche|jedes Jahr|letzte Woche|letztes Jahr|letzten Monat|nächste Woche|nächstes Jahr|heute Abend|morgens|abends|zum ersten Mal)\b/ },
  degree: { title: '规则怪谈 · 很、太、够', lines: ['形容词前用 sehr（sehr kalt）；名词和比较级前用 viel（viel Zeit、viel besser），数得清的用 viele（viele Fragen）。', 'zu = 太，过头了：zu teuer、zu viel Salz、zu viele Leute。', 'genug 放在形容词后面、名词前面：groß genug、genug Zeit。'], shows: /\b(sehr [a-zäöüß]+|zu (viel|viele|teuer|spät|groß|laut|kalt)|genug)\b/ },
  negWord: { title: '规则怪谈 · 一句话只否定一次', lines: ['nichts 什么都没，niemand 没有人，nie 从不，nirgends 哪儿都没。', '用了这些词，就不再加 nicht、kein：Ich habe nichts gesagt.', 'gar nicht、überhaupt nicht = 一点也不；名词前是 gar kein：Ich habe gar keine Lust.'], shows: /\b(nichts|niemand|niemanden|nie|gar nicht|überhaupt nicht|gar kein[a-z]*)\b/i },
  alsOb: { title: '规则怪谈 · 好像……', lines: ['als ob + 从句，动词到最后，用第二虚拟式：Er tut so, als ob er nichts wüsste.', '省掉 ob，动词就紧跟在 als 后面：Er tut so, als wüsste er nichts.', '说以前的事用 hätte / wäre + 分词：Sie tut so, als hätte sie nichts gehört.'], shows: /\bals (ob|wenn|wäre|wären|hätte|hätten|würde|würden)\b/ },
  contrast: { title: '规则怪谈 · 他却……', lines: ['接从句用 während，动词到最后：Während ich Tee trinke, trinkt er Kaffee.', '另起一句用 dagegen、stattdessen，动词站第二位：Stattdessen fahre ich Rad.', '接名词用 im Gegensatz zu、im Vergleich zu + 第三格：im Gegensatz zu meinem Bruder。'], shows: /\b(hingegen|wohingegen|stattdessen|im Gegensatz zu[mr]?|im Vergleich zu[mr]?|ich dagegen bin)\b/i },
  condAlt: { title: '规则怪谈 · 不用 wenn 的「如果」', lines: ['bei + 名词 = 如果发生……：Bei Regen bleiben wir hier.', 'ansonsten、andernfalls = 否则，动词紧跟在后面；es sei denn = 除非。', 'je nach + 名词，je nachdem + ob / wie … 从句 = 看……：Je nachdem, ob ich Zeit habe.'], shows: /\b(andernfalls|je nach|je nachdem|vorausgesetzt, dass|es sei denn)\b/i },
  textLink: { title: '规则怪谈 · 一句扣着一句', lines: ['第一次提到用 ein，第二次用 der、dieser 或者代词。', '上一句说过的放句首，新内容放后面：Gestern war ich auf einer Party. Dort habe ich …', '指一整件事：das（这件事）、dadurch（因为这样）、dabei（做的时候）、danach（那以后）。'], shows: /^(Dabei|Dadurch|Danach|Dort) [a-zäöüß]+/ },
};

export interface ShownBoard extends Board {
  sys: GramSys;
  /** Two sentences from words the player has met (may be fewer for a brand-new player). */
  examples: string[];
}

/** The board for this system if the player hasn't seen it yet. */
export function boardDue(s: GameState, sys: GramSys): ShownBoard | null {
  const b = BOARDS[sys];
  if (!b || s.gram?.boards?.includes(sys)) return null;
  return { ...b, sys, examples: seenExamples(s, b) };
}

export function markBoard(s: GameState, sys: GramSys): void {
  s.gram ??= {};
  s.gram.boards ??= [];
  if (!s.gram.boards.includes(sys)) s.gram.boards.push(sys);
}

/** Two whole example sentences of words the player knows that match the board (例句初印象 → 规则). */
export function seenExamples(s: GameState, b: Pick<Board, 'shows' | 'not'>): string[] {
  if (!b.shows) return [];
  const out: string[] = [];
  for (const id of Object.keys(s.words)) {
    for (const line of EXAMPLES[id] ?? []) {
      const p = parse(line);
      if (!p) continue;
      const de = `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim();
      if (b.shows.test(de) && !b.not?.test(de) && !out.some((x) => x.startsWith(de))) out.push(`${de}（${p.zh}）`);
      if (out.length >= 2) return out;
    }
  }
  return out;
}

export interface GramSave extends BookSave {
  /** Boards already shown. */
  boards?: string[];
  /** 变音秘境: cleared floors (strong-verb group ids). */
  ablaut?: string[];
  /** 介词秘境: cleared floors. */
  prep?: string[];
  /** 词族秘境: cleared floors. */
  wordfam?: string[];
  /** 介词空 / 介词秘境: right and asked per preposition (p:auf) and kind (c:two). */
  prepStat?: Record<string, [number, number]>;
  /** 复习伙伴 (43): the 归名 word that fights along. */
  partner?: string;
  /** 按需出语法 (1.0.50): grammar questions answered so far, and per grammar [right, asked, seq of the last]. */
  seq?: number;
  stat?: Record<string, [number, number, number]>;
  /** 语法补考 at the bonfire (1.0.122): the day, and how many were asked then. */
  camp?: [string, number];
  /** 改写题 (1.0.122): per kind, how many grammar questions had been answered when it was last asked. */
  rw?: Partial<Record<RwKind, number>>;
}
