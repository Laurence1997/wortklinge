// 0.7 + 0.8 · region bosses 4–12 (游戏设计 四 table; 六「首领：限时对话」).
// Same rules as regions 1–3: a timed conversation, one hit per right sentence, level and gear do not count. The
// pattern of each talk is fixed (the first questions come in order), the wording is drawn at random every time, and
// answers are tested on normalized text (lowercase, ae/oe/ue/ss, no punctuation). Questions with a picture or a
// clause on screen (`visual`) are made fresh each fight, so they can't be learned by heart.
//
// Written by Claude; needs a native-speaker check (they go through the same proofreading as the other data).
// Grammar per segment follows 游戏设计 十六「语法线」 (rev 341): wo/wohin (4), comparatives (5), Konjunktiv II (6),
// contract reading + passive (7), 蚀变① als/wenn + Plusquamperfekt/nachdem, indirect questions, lassen (8, its
// door is 铁轨镇's 末班站台), reasons with weil + relative clauses (9), listening (10), 蚀变② formal complaint with
// n-Deklination, nominalised adjectives, Partizip I (11, 驳回书 in 租屋城), reflexive + preposition (12). 枯林之母 is now the 蚀变③ boss (src/data/bossesB2.ts).

import type { BossQuestion } from './boss';
import { numDe } from './boss2';
import { orderSlips, verbFirst } from '../core/finite';
import { normalize } from '../core/grading';
import { pick, shuffle, type Rng } from '../core/rng';
import type { LaterRegionNo } from '../core/types';
import { xpToNext } from '../core/config';
import { B2_BOSSES } from './bossesB2';

export interface LaterBoss {
  region: LaterRegionNo;
  name: string;
  de: string;
  /** Can be challenged from this level (region N: 10N − 2, like 8 / 18 / 28). */
  level: number;
  hp: number;
  title: string;
  intro: string[];
  outro: string[];
  healLine: string;
  healZh: string;
  /** 驳回书: du or slang is stamped 「abgelehnt」 and heals it; Frau Weber helps once (src/core/boss.ts). */
  formal?: boolean;
  /** A fresh question queue: the fixed opening first, then the rest shuffled. */
  questions: (rng: Rng) => BossQuestion[];
}

/** A number as digits or as a word (normalized): 3 / drei, 1 / eins / ein / einen / eine. */
export function numRe(n: number): string {
  const w = normalize(numDe(n));
  return n === 1 ? '(?:1|eins|ein|einen|eine|einem|einer)' : `(?:${n}|${w})`;
}

const S = '[a-z]+';
/** Answer patterns may start with ja / nein / also and a filler. */
const lead = '^(?:(?:ja|nein|also|naja|hm|aeh|gut|okay|ok) )*';

/** `model`: one sentence that answers every variant of `ask`, or a list with one for each (BossQuestion.models). */
function q(id: string, ask: string[], zh: string, accept: Array<RegExp | string>, model: string | string[], extra: Partial<BossQuestion> = {}): BossQuestion {
  const models = typeof model === 'string' ? { model } : { model: model[0], models: model };
  return { id, ask, zh, accept: accept.map((a) => (typeof a === 'string' ? new RegExp(a) : a)), ...models, ...extra };
}

function talk(rng: Rng, first: BossQuestion[], rest: BossQuestion[]): BossQuestion[] {
  return [...first, ...shuffle(rng, rest)];
}

// ---- 4 · 租屋城 · 登记魔像 (Anmeldung; wo / wohin with furniture) -------------------------------------------------

const ROOMS: Array<{ thing: string; art: 'der' | 'die' | 'das'; zh: string; room: string; dat: string; acc: string; roomZh: string }> = [
  { thing: 'Bett', art: 'das', zh: '床', room: 'Schlafzimmer', dat: 'im', acc: 'ins', roomZh: '卧室' },
  { thing: 'Sofa', art: 'das', zh: '沙发', room: 'Wohnzimmer', dat: 'im', acc: 'ins', roomZh: '客厅' },
  { thing: 'Tisch', art: 'der', zh: '桌子', room: 'Küche', dat: 'in der', acc: 'in die', roomZh: '厨房' },
  { thing: 'Lampe', art: 'die', zh: '灯', room: 'Flur', dat: 'im', acc: 'in den', roomZh: '走廊' },
  { thing: 'Schrank', art: 'der', zh: '柜子', room: 'Schlafzimmer', dat: 'im', acc: 'ins', roomZh: '卧室' },
  { thing: 'Spiegel', art: 'der', zh: '镜子', room: 'Bad', dat: 'im', acc: 'ins', roomZh: '浴室' },
  { thing: 'Regal', art: 'das', zh: '书架', room: 'Arbeitszimmer', dat: 'im', acc: 'ins', roomZh: '书房' },
];

function roomQuestion(rng: Rng): BossQuestion {
  const r = pick(rng, ROOMS);
  const room = normalize(r.room);
  // im = in dem, ins = in das
  const dat = r.dat === 'im' ? '(?:im|in dem)' : normalize(r.dat);
  const acc4 = r.acc === 'ins' ? '(?:ins|in das)' : normalize(r.acc);
  const nom = { der: 'der', die: 'die', das: 'das' }[r.art];
  const acc = { der: 'den', die: 'die', das: 'das' }[r.art];
  // A lamp and a mirror hang (wo hängt / wohin hängen), the rest stands (wo steht / wohin stellen).
  const hangs = r.thing === 'Lampe' || r.thing === 'Spiegel';
  const be = hangs ? 'hängt' : 'steht';
  const put = hangs ? 'häng' : 'stell';
  if (rng() < 0.5)
    return q(
      'room-wo',
      [`Wo ${be} ${nom} ${r.thing}?`, `Und wo ist ${nom} ${r.thing}?`],
      `问${r.zh}在哪里（看平面图，答：在哪个房间，用第三格）`,
      [`(?:steht|haengt|ist|liegt) (?:${S} ){0,3}${dat} ${room}`, `^${dat} ${room}( |$)`],
      `${nom[0].toUpperCase() + nom.slice(1)} ${r.thing} ${be} ${r.dat} ${r.room}.`,
      {
        visual: `${r.zh} ${r.thing} → ${r.roomZh} ${r.room}`,
        traps: [[new RegExp(`${acc4} ${room}`), 'wo（在哪）用第三格：im / in der，不用 ins / in die。']],
      },
    );
  return q(
    'room-wohin',
    [`Wohin ${put}en Sie ${acc} ${r.thing}?`, `Wohin kommt ${nom} ${r.thing}?`],
    `问你把${r.zh}放到哪里（看平面图，答：放进哪个房间，用第四格）`,
    [`${acc4} ${room}`],
    `Ich ${put}e ${acc} ${r.thing} ${r.acc} ${r.room}.`,
    {
      visual: `${r.zh} ${r.thing} → ${r.roomZh} ${r.room}`,
      traps: [[new RegExp(`${dat} ${room}`), 'wohin（放到哪）用第四格：ins / in die / in den。']],
    },
  );
}

function rentQuestion(rng: Rng): BossQuestion {
  const rent = pick(rng, [350, 420, 480, 550, 600, 750]);
  const h = Math.floor(rent / 100);
  const rest = rent % 100;
  const word = `${h === 1 ? 'ein' : numDe(h)}hundert${rest ? numDe(rest) : ''}`;
  return q(
    'rent',
    ['Wie hoch ist die Miete?', 'Wie viel Miete zahlen Sie?', 'Was kostet die Wohnung im Monat?'],
    '问房租多少（看租约上的数字）',
    [`(?:^| )(?:${rent}|${normalize(word)}|${normalize(numDe(h))} ?hundert ?(?:und )?${rest ? normalize(numDe(rest)) : ''})(?: ?euro)?(?: |$)`],
    `Ich zahle ${rent} Euro im Monat.`,
    { visual: `Miete: ${rent} € / Monat` },
  );
}

const REG = (rng: Rng): BossQuestion[] => {
  const first = [
    q('greet', ['Guten Tag! Sie wünschen?', 'Der Nächste, bitte!', 'Guten Tag. Was kann ich für Sie tun?'], '打招呼，说你来做什么（登记住址）',
      [`(?:guten (?:tag|morgen)|hallo)`, `(?:anmelden|anmeldung|ummelden|wohnung|wohnsitz|registrieren)`], 'Guten Tag, ich möchte mich anmelden.'),
    q('name', ['Wie ist Ihr Name?', 'Ihr Vor- und Nachname, bitte.', 'Wie heißen Sie?'], '问你的姓名',
      [`^(?:ich heisse|ich bin|mein (?:vor|nach|familien)?name (?:ist|lautet)) \\S+`, `^(?!(?:ich|mein|meine|guten|hallo|ja|nein|mir|der|die|das|hier|es|wir) )${S} ${S}(?: ${S})?$`], 'Mein Name ist {name}.', { traps: [[new RegExp(`^${S}$`), '用完整的句子回答：Mein Name ist …']] }),
    q('address', ['Wo wohnen Sie jetzt?', 'Wie ist Ihre neue Adresse?', 'Und Ihre Adresse?'], '问你现在的地址',
      [`(?:(?:ich|wir) wohnen?|wohne ich|wohnen wir|adresse (?:ist|lautet)) .*(?:strasse|weg|platz|allee|gasse|ring|in|im|am|an|bei|auf)( |$)`, `^(?:${S} ){0,3}${S}(?:strasse|str|weg|platz|allee|gasse|ring|damm|ufer)( |$)`, `[a-z]{4,} \\d{1,4}(?: ?[a-z])?( |$)`],
      'Ich wohne in der Bahnhofstraße 12.'),
  ];
  const rest = [
    q('since', ['Seit wann wohnen Sie dort?', 'Wann sind Sie eingezogen?'], '问你从什么时候开始住那里',
      [`^(?:(?:ich|wir) wohnen? (?:${S} ){0,3})?(?:schon |erst )?seit `, `(?:bin|sind) .*(?:eingezogen|umgezogen)`, `^(?:am|im|letzte[ns]?|vor|diese[ns]?|anfang|mitte|ende|gestern)( |$)`], ['Ich wohne seit zwei Wochen dort.', 'Ich bin vor zwei Wochen eingezogen.'],
      { traps: [[/^(?:fuer|vor) \w+ wochen? wohne/, '「住了多久」用 seit：Ich wohne seit …']] }),
    q('rooms', ['Wie viele Zimmer hat die Wohnung?', 'Wie groß ist die Wohnung?'], '问房子几个房间、多大',
      [`(?:${numRe(1)}|\\d+|zwei|drei|vier|fuenf|sechs|sieben) (?:${S} )?zimmer`, `${S}zimmerwohnung`, `(?:\\d+|${S}) (?:quadratmeter|qm)`], ['Die Wohnung hat zwei Zimmer.', 'Sie ist 45 Quadratmeter groß.']),
    q('alone', ['Wohnen Sie allein?', 'Wer wohnt noch in der Wohnung?'], '问你是不是一个人住',
      [`(?:ich|wir) (?:wohnen?|leben?|bin|sind) (?:${S} ){0,3}(?:allein|alleine|mit|zusammen|zu (?:zweit|dritt|viert))( |$)`, `^(?:mit meine[mrn]? |mit ${S} )`, `${lead}(?:niemand|nur |mein |meine |noch |ganz allein|allein)`], ['Nein, ich wohne mit meiner Freundin zusammen.', 'Meine Freundin wohnt auch dort.']),
    q('landlord', ['Wer ist Ihr Vermieter?', 'Wie heißt Ihr Vermieter?'], '问房东是谁',
      [`(?:mein vermieter|meine vermieterin|der vermieter|die vermieterin) (?:heisst|ist)`, `^(?:das|er|sie) (?:ist|heisst) ${S}`, `ist mein(?:e)? vermieter(?:in)?$`, `^(?:herr|frau|eine|die) ${S}`], 'Mein Vermieter heißt Herr Schmidt.'),
    q('paper', ['Haben Sie die Wohnungsgeberbestätigung dabei?', 'Haben Sie den Mietvertrag dabei?'], '问你带没带房东确认书 / 租房合同',
      [`${lead}(?:ich habe|(?:die|den|das|ihn|sie) habe ich|habe ich|hier|bitte|natuerlich|selbstverstaendlich|klar|leider|noch nicht|moment|einen moment)( |$)`], ['Ja, hier ist sie.', 'Ja, hier ist er.']),
    roomQuestion(rng),
    roomQuestion(rng),
    rentQuestion(rng),
  ];
  return talk(rng, first, rest);
};

// ---- 5 · 泉疗镇 · 无痛医生 (symptoms; comparatives) --------------------------------------------------------------

/** `many`: the plural, where one says that both hurt (Mir tun die Ohren weh). */
const BODY: Array<{ de: string; art: 'der' | 'die' | 'das'; zh: string; pain?: string; many?: string }> = [
  { de: 'Kopf', art: 'der', zh: '头', pain: 'Kopfschmerzen' },
  { de: 'Bauch', art: 'der', zh: '肚子', pain: 'Bauchschmerzen' },
  { de: 'Hals', art: 'der', zh: '嗓子', pain: 'Halsschmerzen' },
  { de: 'Rücken', art: 'der', zh: '背', pain: 'Rückenschmerzen' },
  { de: 'Zahn', art: 'der', zh: '牙', pain: 'Zahnschmerzen', many: 'Zähne' },
  { de: 'Bein', art: 'das', zh: '腿', many: 'Beine' },
  { de: 'Knie', art: 'das', zh: '膝盖', many: 'Knie' },
  { de: 'Ohr', art: 'das', zh: '耳朵', pain: 'Ohrenschmerzen', many: 'Ohren' },
  { de: 'Hand', art: 'die', zh: '手', many: 'Hände' },
];

function painQuestion(rng: Rng): BossQuestion {
  const b = pick(rng, BODY);
  const d = normalize(b.de);
  const my = b.art === 'die' ? 'meine' : 'mein';
  const bit = `(?:(?:sehr|so|etwas|ein bisschen|ziemlich|ganz|schon|auch|heute|stark|seit ${S}(?: ${S})?) )*`;
  const acc = [
    `mir tut ${bit}(?:${b.art}|${my}) (?:(?:linke|rechte|linker|rechter|linkes|rechtes) )?${d} ${bit}weh`,
    `(?:${b.art}|${my}) ${d} (?:tut ${bit}(?:mir )?${bit}weh|schmerzt)`,
    // Ich habe Schmerzen im Bein / in der Hand / am Knie.
    `schmerzen (?:${b.art === 'die' ? 'in der|an der|in meiner|an meiner' : 'im|am|in meinem|an meinem'}) (?:(?:linken|rechten) )?${d}(?: |$)`,
    `(?:ich habe|habe ich) (?:${S} ){0,3}${normalize(b.pain ?? `${b.de}schmerzen`)}`,
  ];
  if (b.many) acc.push(`mir tun ${bit}(?:die|meine) ${normalize(b.many)} ${bit}weh`, `(?:die|meine) ${normalize(b.many)} tun ${bit}(?:mir )?${bit}weh`);
  if (/^(?:Kopf|Bauch|Hals|Zahn)$/.test(b.de)) acc.push(`ich habe (?:${S} ){0,2}${d}weh`);
  return q('pain', ['Was fehlt Ihnen?', 'Was tut Ihnen weh?', 'Wo haben Sie Schmerzen?'], `问你哪里不舒服（图上指着${b.zh}）`, acc,
    b.pain ? `Ich habe ${b.pain}. / Mir tut ${b.art} ${b.de} weh.` : `Mir tut ${b.art} ${b.de} weh.`, {
      visual: `✚ ${b.zh} ${b.de}`,
      traps: [[new RegExp(`ich tue ${d}|ich habe ${d} weh`), '说哪里疼：Mir tut der Kopf weh.（mir 是第三格）']],
    });
}

const DOC = (rng: Rng): BossQuestion[] => {
  const first = [
    q('greet', ['Guten Tag. Nehmen Sie Platz.', 'Der Nächste! Kommen Sie rein.', 'Guten Tag, was kann ich für Sie tun?'], '打招呼，说你来看病',
      [`(?:guten (?:tag|morgen)|hallo)`, `(?:termin|krank|schmerzen|weh|geht mir nicht gut|fuehle mich)`], 'Guten Tag, ich fühle mich nicht gut.'),
    painQuestion(rng),
    q('since', ['Seit wann haben Sie das?', 'Seit wann tut es weh?'], '问从什么时候开始',
      [`^(?:(?:ich|es|das|die|mir|mein|meine) (?:${S} ){0,4})?(?:schon |erst |etwa |ungefaehr )*seit `, `(?:gestern|vorgestern|heute|vor ${S} ${S}|am ${S}) (?:${S} )*angefangen`, `angefangen hat es`], 'Seit zwei Tagen.',
      { traps: [[/^(?:vor|fuer) \w+ (?:tagen?|wochen?)/, '问 seit wann 就用 seit 回答：Seit zwei Tagen.']] }),
  ];
  const rest = [
    painQuestion(rng),
    q('fever', ['Haben Sie Fieber?', 'Haben Sie auch Fieber?'], '问你有没有发烧',
      [`(?:ich habe|habe ich) (?!nicht )(?:[a-z0-9]+ ){0,4}fieber`, `${lead}(?:kein fieber|(?:leichtes|hohes|etwas|ein bisschen|\\d+) |ich habe keins|habe ich nicht|zum glueck nicht)`, `\\d+ grad`, `nicht dass ich wuesste`], 'Nein, ich habe kein Fieber.',
      { traps: [[/ich habe nicht fieber/, '否定名词用 kein：Ich habe kein Fieber.']] }),
    q('meds', ['Nehmen Sie Medikamente?', 'Nehmen Sie schon etwas?'], '问你在不在吃药',
      [`${lead}ich nehme ${S}`, `nehme ich ${S}`, `${lead}(?:keine|gar keine|nichts|noch nichts|nur |zurzeit |im moment )`, `(?:tabletten|ibuprofen|paracetamol|aspirin)$`], 'Nein, ich nehme keine Medikamente.'),
    q('smoke', ['Rauchen Sie?', 'Trinken Sie Alkohol?'], '问你抽不抽烟 / 喝不喝酒',
      [`${lead}ich (?:rauche|trinke)( |$)`, `(?:rauche|trinke) ich `, `${lead}(?:nie|niemals|gar nicht|ueberhaupt nicht|nicht mehr|manchmal|selten|kaum|nur|ab und zu|gelegentlich)( |$)`, `nichtraucher`], ['Nein, ich rauche nicht.', 'Nein, ich trinke keinen Alkohol.'],
      { traps: [[/ich (?:rauche|trinke) kein(?: |$)/, 'Alkohol 是阳性，做宾语：Ich trinke keinen Alkohol.']] }),
    q('better', ['Ist es heute besser oder schlechter als gestern?', 'Geht es Ihnen besser als gestern?'], '问比昨天好些还是差些（比较级）',
      [`^(?!.*mehr (?:besser|schlecht)).*(?:^| )(?:besser|schlechter|schlimmer|staerker|schwaecher)(?: |$)`, `(?:genauso|gleich|so wie gestern|unveraendert|nicht anders)`], ['Es ist besser als gestern.', 'Ja, heute geht es mir besser.'],
      { traps: [[/mehr gut|gueter|mehr schlecht/, 'gut 的比较级是 besser：Es geht mir besser.']] }),
    q('sleep', ['Wie schlafen Sie?', 'Schlafen Sie gut?'], '问你睡得怎么样',
      [`${lead}ich schlafe ${S}`, `schlafe ich ${S}`, `${lead}(?:(?:sehr|ganz|ziemlich|leider|im moment|zurzeit|nicht|so|zu|relativ|meistens|eigentlich) )*(?:gut|schlecht|wenig|kaum|okay)( |$)`, `ich kann (?:${S} ){0,3}(?:ein|durch)?schlafen`], ['Ich schlafe schlecht.', 'Nein, ich schlafe schlecht.']),
    q('allergy', ['Haben Sie Allergien?', 'Sind Sie allergisch gegen etwas?'], '问你有没有过敏',
      [`ich habe (?:${S} ){0,3}(?:${S})?allergien?( |$)`, `ich bin (?:${S} ){0,3}allergisch`, `${lead}(?:keine|gegen ) ?`, `nicht dass ich wuesste`, `vertrage (?:ich )?(?:${S} )*(?:kein|nicht)`], 'Nein, ich habe keine Allergien.'),
  ];
  return talk(rng, first, rest);
};

// ---- 6 · 雾港 · 雾中之船 (travel and weather; Konjunktiv II) -----------------------------------------------------

/** `is`: adjectives and verbs that say it by themselves (Heute ist es sonnig. Es regnet stark.); `noun`: the noun, which
 *  needs geben / haben or a word in front (Es gibt Regen. Wir haben starken Wind.), not «es ist Regen». */
const WEATHER: Array<{ zh: string; mark: string; is: string; noun: string; model: string; tomorrow: string }> = [
  { zh: '晴天', mark: '☀', is: 'sonnig|sonniges|heiter|schoen|schoenes|wolkenlos|scheint|scheinen', noun: 'sonne|sonnenschein', model: 'Die Sonne scheint.', tomorrow: 'Morgen scheint die Sonne.' },
  { zh: '下雨', mark: '☂', is: 'regnet|regnen|regnerisch|nass|nieselt|schuettet', noun: 'regen|schauer', model: 'Es regnet.', tomorrow: 'Morgen regnet es.' },
  { zh: '下雪', mark: '❄', is: 'schneit|schneien|verschneit', noun: 'schnee', model: 'Es schneit.', tomorrow: 'Morgen schneit es.' },
  { zh: '有风', mark: '≋', is: 'windig|stuermisch|stuermt|weht', noun: 'wind|sturm', model: 'Es ist windig.', tomorrow: 'Morgen wird es windig.' },
  { zh: '多云', mark: '☁', is: 'bewoelkt|wolkig|bedeckt|grau|trueb', noun: 'wolken', model: 'Es ist bewölkt.', tomorrow: 'Morgen ist es bewölkt.' },
  { zh: '有雾', mark: '▒', is: 'neblig|nebelig|trueb', noun: 'nebel', model: 'Es ist neblig.', tomorrow: 'Morgen wird es neblig.' },
];

function weatherQuestion(rng: Rng): BossQuestion {
  const w = pick(rng, WEATHER);
  return q('weather', ['Wie ist das Wetter heute?', 'Und das Wetter? Wie ist es draußen?', 'Wie wird das Wetter morgen?'], `问天气（看天气牌：${w.zh}）`,
    [`(?:^| )(?:${w.is})(?: |$)`, `(?:gibt|haben|kommt|viel|starker|starken|dichter|dichten|dicke|der|die|etwas|noch) (?:${S} ){0,3}(?:${w.noun})`], [w.model, w.model, w.tomorrow], {
      visual: `${w.mark} ${w.zh}`,
      traps: [[new RegExp(`(?:ist|wird) (?:${S} ){0,2}(?:${w.noun})(?: |$)`), `名词不这样接：${w.model}`]],
    });
}

const PLACES = '(?:deutschland|china|hamburg|berlin|muenchen|koeln|frankfurt|wien|spanien|italien|frankreich|oesterreich|europa|japan|england|polen)';
const RIDES = '(?:zug|auto|schiff|bus|flugzeug|bahn|fahrrad|rad|taxi|faehre|motorrad)(?: |$)';

const SHIP = (rng: Rng): BossQuestion[] => {
  const first = [
    q('where', ['Wohin wollen Sie reisen?', 'Wohin fahren Sie?', 'Wohin soll die Reise gehen?'], '问你要去哪里',
      [`^(?!.*(?:^| )zu ${PLACES})(?!.*nach (?:der|die|den|dem) )(?:.* )?(?:nach|in die|in den|in das|ins|ans|an die|an den|auf die|auf den|aufs|zu|zum|zur) ${S}`], 'Ich möchte nach Hamburg fahren.',
      { traps: [[new RegExp(`(?:^| )zu ${PLACES}`), '去城市和国家用 nach：nach Hamburg。'], [/nach (?:der|die|den) /, '带冠词的国家用 in：in die Türkei, in die Schweiz。']] }),
    q('how', ['Womit fahren Sie?', 'Wie reisen Sie?', 'Fahren Sie mit dem Zug?'], '问你坐什么去',
      [`mit (?:dem|der|einem|einer|meinem|meiner|unserem|den) ${S}`, `^(?!.*mit ${RIDES}).*(?:ich|wir) (?:fliegen?|fahren?|gehen?|laufen?|reisen?)( |$)`, `(?:ich nehme|wir nehmen|nehme ich) (?:den|das|die|ein|einen|eine) `, `zu fuss`], ['Ich fahre mit dem Schiff.', 'Ich fahre mit dem Schiff.', 'Nein, ich fahre mit dem Schiff.'],
      { traps: [[new RegExp(`mit ${RIDES}`), '交通工具前用 mit dem / mit der：mit dem Zug。']] }),
    weatherQuestion(rng),
  ];
  const rest = [
    weatherQuestion(rng),
    q('long', ['Wie lange bleiben Sie?', 'Wie lange dauert Ihr Urlaub?'], '问你待多久',
      [`(?:${numRe(1)}|\\d+|zwei|drei|vier|fuenf|sechs|sieben|acht|zehn|vierzehn|ein paar|einige) (?:tage?|tagen|wochen?|monate?|monaten|naechte?|nacht|jahre?)`, `(?:ein|eine|einen|das|uebers) (?:ganze |ganzen |ganzes )?(?:woche|monat|tag|wochenende|sommer)`, `(?:^| )(?:bis|nur|etwa|ungefaehr) `], ['Ich bleibe eine Woche.', 'Er dauert eine Woche.']),
    q('hotel', ['Haben Sie schon ein Zimmer reserviert?', 'Wo übernachten Sie?'], '问你订没订房 / 住哪里',
      [`(?:habe|haben) .*(?:reserviert|gebucht)`, `${lead}(?:noch nicht|habe ich|ich (?:uebernachte|schlafe|wohne|bleibe) |im |in |bei |auf )`], ['Ja, ich habe ein Zimmer im Hotel reserviert.', 'Ich übernachte in einem Hotel am Hafen.']),
    q('wish', ['Was hätten Sie gern?', 'Was möchten Sie trinken?', 'Was darf es sein?'], '点东西（客气地说：hätte gern / möchte）',
      [`(?:ich|wir) (?:haetten? (?:gern|bitte)|moechten?|nehmen?|wuerden? gern|bekommen?)`, `(?:haette|moechte|nehme) ich `, `^(?:erst mal |nur |fuer mich )?(?:einen|eine|ein|zwei|drei|nichts) `, `(?:koennte|kann|duerfte) ich .+ (?:haben|bekommen)`, `^(?:bringen|geben) sie mir `], 'Ich hätte gern einen Tee.',
      { traps: [[/^ich will /, '客气一点：Ich hätte gern … / Ich möchte …']] }),
    q('if', ['Was würden Sie machen, wenn Sie mehr Zeit hätten?', 'Was würden Sie tun, wenn das Schiff nicht käme?'], '用 würde 说你会做什么（第二虚拟式）',
      [`(?:ich|wir) (?:wuerden?|koennten?|haetten?|waeren?|muessten?|ginge|bliebe|naehme|fuehre) ${S}`, `(?:wuerde|wuerden|koennte|haette|waere|muesste|ginge|bliebe|naehme|fuehre) (?:ich|wir) ?`], ['Ich würde noch ein paar Tage hierbleiben.', 'Ich würde mit dem Zug fahren.'],
      { traps: [[/^ich (?:werde|mache|fahre) /, '这是假设，用 würde：Ich würde …']] }),
    q('like', ['Was machen Sie gern im Urlaub?', 'Was gefällt Ihnen hier?'], '问你度假喜欢做什么',
      [`(?:ich ${S}|${S} ich) (?:${S} ){0,3}gern`, `am liebsten`, `(?:gefaellt|gefallen) `, ` (?:gefaellt|gefallen) mir`, `(?:ich mag|ich liebe|mag ich|macht mir spass)`], ['Im Urlaub schwimme ich gern.', 'Mir gefällt das Meer.']),
    q('ticket', ['Haben Sie Ihre Fahrkarte?', 'Ihr Ticket, bitte.'], '要你的票',
      [`${lead}(?:hier|bitte|(?:die|das|sie|es) habe ich|habe ich|ich habe|einen moment|moment|natuerlich|klar|sofort|selbstverstaendlich)( |$)`], ['Ja, hier ist meine Fahrkarte.', 'Hier ist mein Ticket.']),
  ];
  return talk(rng, first, rest);
};

// ---- 7 · 印章城 · 小字条款 Das Kleingedruckte (read the contract; passive) ---------------------------------------

interface Contract {
  kind: string;
  zh: string;
  months: number;
  notice: number;
  price: number;
  start: string;
  pay: string;
  payZh: string;
}

function makeContract(rng: Rng): Contract {
  const kind = pick(rng, [
    { kind: 'Handyvertrag', zh: '手机合同' },
    { kind: 'Mietvertrag', zh: '租房合同' },
    { kind: 'Versicherung', zh: '保险合同' },
    { kind: 'Fitnessstudio', zh: '健身房合同' },
  ]);
  const pay = pick(rng, [
    { pay: 'am Monatsanfang', payZh: '每月月初' },
    { pay: 'am Monatsende', payZh: '每月月底' },
    { pay: 'am ersten Montag im Monat', payZh: '每月第一个周一' },
  ]);
  return {
    ...kind,
    months: pick(rng, [6, 12, 24]),
    notice: pick(rng, [1, 2, 3]),
    price: pick(rng, [15, 20, 25, 30, 40]),
    start: pick(rng, ['März', 'April', 'Mai', 'Oktober']),
    ...pay,
  };
}

function clause(c: Contract): string {
  return `§ ${c.kind}\nLaufzeit: ${c.months} Monate · ab 1. ${c.start}\nPreis: ${c.price} € pro Monat\nKündigungsfrist: ${c.notice} ${c.notice === 1 ? 'Monat' : 'Monate'}\nDie Rechnung wird ${c.pay} bezahlt.`;
}

const SMALLPRINT = (rng: Rng): BossQuestion[] => {
  const c = makeContract(rng);
  const v = clause(c);
  const notice = c.notice === 1 ? 'einen Monat' : `${numDe(c.notice)} Monate`;
  const first = [
    q('long', ['Wie lange läuft der Vertrag?', 'Wie lang ist die Laufzeit?'], '问合同期多长（读条款）',
      [`${numRe(c.months)} monat`, `(?:^| )${c.months === 24 ? '(?:2|zwei) jahre' : c.months === 12 ? '(?:1|ein|einem) jahr' : 'ein halbes jahr'}(?: |$)`], `Der Vertrag läuft ${numDe(c.months)} Monate.`, { visual: v }),
    q('price', ['Wie viel kostet das im Monat?', 'Was zahlen Sie pro Monat?'], '问每月多少钱（读条款）',
      [`(?:^| )${numRe(c.price)}(?: euro)?(?: |$)`], [`Es kostet ${numDe(c.price)} Euro im Monat.`, `Ich zahle ${numDe(c.price)} Euro im Monat.`], { visual: v }),
    q('notice', ['Wie lang ist die Kündigungsfrist?', 'Wann müssen Sie kündigen?'], '问解约要提前多久（读条款）',
      [`${numRe(c.notice)} monat`], [`Die Kündigungsfrist beträgt ${notice}.`, `Ich muss ${notice} vorher kündigen.`], { visual: v }),
  ];
  const rest = [
    q('start', ['Ab wann gilt der Vertrag?', 'Wann beginnt der Vertrag?'], '问合同从什么时候开始（读条款）',
      [`${normalize(c.start)}`], [`Ab dem ersten ${c.start}.`, `Am ersten ${c.start}.`], { visual: v }),
    q('pay', ['Wann wird die Rechnung bezahlt?', 'Wann wird das Geld abgebucht?'], '问账单什么时候付（被动语态：wird … bezahlt）',
      [normalize(c.pay).replace('am ', '(?:am |)'), c.pay.includes('Montag') ? 'montag' : c.pay.includes('anfang') ? 'anfang' : 'ende'],
      [`Die Rechnung wird ${c.pay} bezahlt.`, `Das Geld wird ${c.pay} abgebucht.`], { visual: v }),
    q('understood', ['Haben Sie alles verstanden?', 'Alles klar? Dann unterschreiben Sie hier.', 'Noch Fragen? Nein? Gut.'], '它想让你直接签字（先问清楚！）',
      [`(?:frage|erklaeren|nicht verstanden|verstehe .*nicht|noch ?mal|noch einmal|was (?:bedeutet|heisst|meinen|steht|ist|passiert)|moment|langsam|nicht (?:ganz|alles|so)|noch nicht|unklar|nicht klar|warum |wie |doch )`], ['Nein, ich habe noch eine Frage. Was bedeutet „Kündigungsfrist“?', 'Moment, ich habe noch eine Frage. Was bedeutet „Kündigungsfrist“?', 'Doch, ich habe noch eine Frage. Was bedeutet „Kündigungsfrist“?'],
      { traps: [[/^(?:ja|alles klar|klar|ok|okay)$/, '小字条款最怕你问。先别说懂了：Ich habe noch eine Frage.']] }),
    q('sign', ['Möchten Sie jetzt unterschreiben?', 'Unterschreiben Sie gleich hier?'], '它催你签字（先读再签）',
      [`(?:^nein|erst|zuerst|noch nicht|morgen|zu hause|in ruhe|lesen|durchlesen|ueberlegen|nachdenken|pruefen|spaeter|kopie|lieber nicht|auf keinen fall)`], 'Nein, ich möchte den Vertrag zuerst lesen.',
      { traps: [[/^ja/, '先别签：Ich möchte den Vertrag zuerst lesen.']] }),
    q('cancel', ['Wie kann man kündigen?', 'Wie kündigt man den Vertrag?'], '问怎么解约',
      [`(?:schriftlich|brief|e ?mail|online|per post|einschreiben|formular|internet|persoenlich|telefon|app|kuendigung|im laden)`], 'Man kann schriftlich kündigen.'),
    q('cost', ['Gibt es noch andere Kosten?', 'Kostet das noch etwas extra?'], '问还有没有别的费用',
      [`${lead}(?:es gibt|gibt es|keine|kein|ich weiss|ich glaube|ich (?:muss|moechte) (?:noch )?fragen|steht|nein|ja)`], 'Ich weiß nicht. Das möchte ich noch fragen.'),
  ];
  return talk(rng, first, rest);
};

// ---- 8 · 蚀变① · 停摆的钟 at 铁轨镇's 末班站台 (als / wenn, Perfekt and Präteritum mixed, nachdem, indirect questions, lassen) ------------------------------------------

/** «Als ich ein Kind war, wohnte ich …»: the side clause (`side`, up to and with its verb) in front and the main clause
 *  with its verb right behind it, or the main clause first and the side clause at the end. The traps name the rest. */
const withSide = (side: string): BossQuestion['grade'] => (input: string) => {
  const n = normalize(input).replace(/^(?:(?:ja|nein|also|naja|hm|gut|na|damals|immer|jedes mal|na gut) )+/, '');
  for (const m of n.matchAll(new RegExp(`${side}(?= |$)`, 'g'))) {
    if (m.index === 0 && verbFirst(n.slice(m[0].length).replace(/^ (?:da|dann|so) /, ' '))) return { ok: true, note: null };
    if (m.index! > 0 && m.index! + m[0].length === n.length && n.slice(0, m.index).trim().split(' ').length >= 2) return { ok: true, note: null };
  }
  return { ok: false, note: null };
};

const CLOCK = (rng: Rng): BossQuestion[] => {
  const first = [
    q('child', ['Wie war es, als Sie ein Kind waren?', 'Erzählen Sie: Als Sie klein waren …'], '讲你小时候（als ich … war, + 主句动词在前）',
      [], 'Als ich ein Kind war, wohnte ich in Shanghai.',
      { grade: withSide(`als (?:ich|wir) (?:noch )?(?:(?:ein|kleines|kleiner|kleine|junge|junges) )*${S} (?:war|waren)`), traps: [[/^wenn ich (?:ein kind|klein) war/, '小时候是一段过去的时间，只这一次：用 als。'], [/^als ich (?:ein kind|klein) war ich /, 'als 从句后面主句动词在前：Als ich klein war, wohnte ich …']] }),
    q('arrive', ['Was war, als Sie in Deutschland angekommen sind?', 'Und als Sie hier ankamen?'], '讲你刚到德国那次（一次性的过去：als）',
      [], ['Als ich in Deutschland angekommen bin, war alles neu.', 'Als ich hier ankam, war alles neu.'],
      { grade: withSide(`als (?:ich|wir) (?:${S} ){0,4}(?:(?:angekommen|gekommen|gezogen) (?:bin|sind)|ankam|ankamen|kam|kamen|zog)`), traps: [[/^wenn ich /, '只发生过一次的过去事用 als，不用 wenn。']] }),
    q('always', ['Was haben Sie immer gemacht, wenn Sie Zeit hatten?', 'Und wenn Sie freihatten?'], '讲每次有空时你做什么（每次都这样：wenn）',
      [], ['Wenn ich Zeit hatte, habe ich gelesen.', 'Wenn ich freihatte, habe ich Freunde getroffen.'],
      { grade: withSide(`wenn (?:ich|wir) (?:${S} ){0,3}(?:zeit|frei|ferien|urlaub) ?(?:hatte|hatten|gehabt habe)`), traps: [[/^als ich (?:zeit|frei)/, '每次都这样的过去习惯用 wenn。']] }),
  ];
  const rest = [
    q('rain', ['Und wenn es regnete?', 'Was haben Sie gemacht, wenn es geregnet hat?'], '每次下雨时你做什么（wenn）',
      [], ['Wenn es regnete, blieb ich zu Hause.', 'Wenn es geregnet hat, bin ich zu Hause geblieben.'],
      { grade: withSide(`wenn es (?:${S} ){0,2}(?:regnete|geregnet hat)`), traps: [[/^als es regnete/, '每次下雨都这样：用 wenn。']] }),
    q('yesterday', ['Was haben Sie gestern Abend gemacht?', 'Was haben Sie am Wochenende gemacht?'], '讲昨天晚上 / 周末做了什么（完成时）',
      [`(?:^| )(?:(?:habe|bin) ich|(?:haben|sind) wir|ich (?:habe|bin)|wir (?:haben|sind)) .+`], ['Gestern Abend habe ich gekocht.', 'Am Wochenende habe ich Freunde besucht.'],
      { tips: [[/(?:^| )(?:ich war|war ich|wir waren|waren wir) .+/, '对，war 本来就最常用。别的动词多用完成时：Ich habe … / Ich bin …']] }),
    q('before', ['Was konnten Sie früher nicht?', 'Was mussten Sie früher oft machen?'], '讲以前不会 / 必须做的事（情态动词过去式）',
      [`(?:^| )(?:(?:konnte|musste|wollte|durfte|sollte) (?:ich|man)|(?:konnten|mussten|wollten|durften) wir|ich (?:konnte|musste|wollte|durfte|sollte)|wir (?:konnten|mussten|wollten|durften)) `], ['Früher konnte ich nicht schwimmen.', 'Früher musste ich oft im Haushalt helfen.'],
      { traps: [[/^(?:frueher )?(?:kann ich|ich kann|muss ich|ich muss) /, '说过去用 konnte / musste。']] }),
    q('first', ['Wann haben Sie angefangen, Deutsch zu lernen?', 'Wann haben Sie Ihre erste Wohnung gefunden?'], '问你什么时候开始的（时间 + 完成时，或 als 从句）',
      [`^(?:erst |schon |ungefaehr |etwa )*(?:vor|im|am|letzte[ns]?|dieses|diesen|mit|als ich|in der|nach|gestern) `, `^(?:19|20)\\d\\d( |$)`, `(?:habe|bin) .*(?:angefangen|gefunden|begonnen)`], ['Vor zwei Jahren habe ich angefangen.', 'Vor einem Jahr habe ich meine erste Wohnung gefunden.']),
    q('hobby', ['Was machen Sie in Ihrer Freizeit?', 'Haben Sie ein Hobby?'], '问你的爱好',
      [`(?:mein(?:e)? (?:groesstes )?hobbys? (?:ist|sind)|(?:ich ${S}|${S} ich) (?:${S} ){0,3}(?:gern|viel|oft)|in meiner freizeit|am liebsten|^ich (?:spiele|lese|koche|backe|gehe|mache|hoere|treffe|male|singe|tanze|jogge|laufe|schwimme|reise|fotografiere|schaue|sehe|lerne|zeichne|wandere|fahre|bin gern|mag|liebe) )`], ['In meiner Freizeit spiele ich Fußball.', 'Ja, ich spiele gern Fußball.']),
    q('day', ['Wann stehen Sie normalerweise auf?', 'Wann gehen Sie ins Bett?'], '问你几点起床 / 睡觉（作息）',
      [`(?:ich stehe|stehe ich) .*auf`, `(?:ich gehe|gehe ich) .*(?:bett|schlafen)`, `(?:^| )(?:um|gegen|kurz vor|kurz nach|zwischen) (?:\\d+|halb|viertel|${S})( |$)`], ['Ich stehe um sieben Uhr auf.', 'Ich gehe um elf Uhr ins Bett.']),
    q('nachdem', ['Was haben Sie gemacht, nachdem Sie gegessen hatten?', 'Und was war, nachdem Sie angekommen waren?'], '讲「做完一件事以后」（nachdem + 过去完成时，主句动词在前）',
      [], ['Nachdem ich gegessen hatte, ging ich spazieren.', 'Nachdem ich angekommen war, habe ich meine Familie angerufen.'],
      { grade: withSide(`nachdem (?:ich|wir) .+? (?:hatte|war|hatten|waren)`), traps: [[/^nachdem ich .+ (?:habe|bin) /, 'nachdem 从句用过去完成时：nachdem ich gegessen hatte / angekommen war。']] }),
    q('indirect', ['Wissen Sie noch, wann das war?', 'Wissen Sie noch, wo Sie damals gewohnt haben?'], '它问你还记不记得（间接疑问句，动词放最后）',
      [`(?:ich weiss|weiss ich|erinnere mich|vergessen) (?:nicht |nicht mehr |mehr |noch |genau |leider )*(?:wann|wo|ob|wie|was) .+ (?:war|waren|wohnte|wohnten|habe|haben|hatte|hatten|bin|sind|ist|wurde|hiess|kam)$`], ['Ich weiß nicht mehr, wann das war.', 'Ich weiß nicht mehr genau, wo ich damals gewohnt habe.'],
      { tips: [[/^(?:das weiss ich|ich weiss (?:es|das)|keine ahnung|daran|ich erinnere mich|das war |ich habe .+ gewohnt|ich weiss (?:nicht|noch)$)/, '这样答也对。练一下间接疑问句：Ich weiß nicht mehr, wann das war.']], traps: [[/(?:wann|wo) (?:war|wohnte) (?:das|ich)$/, '间接疑问句里动词放最后：…, wann das war。']] }),
    q('lassen', ['Haben Sie Ihr Fahrrad selbst repariert?', 'Haben Sie sich die Haare selbst geschnitten?'], '不是自己做的，是让别人做的（lassen）',
      [`(?:lasse|liess|lassen)`], ['Nein, ich habe es reparieren lassen.', 'Nein, ich habe sie mir schneiden lassen.']),
  ];
  return talk(rng, first, rest);
};

// ---- 9 · 工坊城 · 面试官 (job interview; relative clauses) ---------------------------------------------------------

/** Why this job: a weil-clause with its verb at the end, or a plain reason (Mich interessiert …, Ihre Firma …). */
const whyGrade: BossQuestion['grade'] = (input: string) => {
  const n = normalize(input);
  if (/^(?:weil|da) /.test(n)) {
    const wrong = orderSlips(input).length > 0 || /^(?:weil|da) (?:ich|es|mir|mich|sie|ihre firma) (?:moechte|habe|hat|kann|will|bin|ist|finde|suche|mag|interessiert|gefaellt|passt) (?!(?:habe|moechte|kann|will)$)/.test(n);
    return wrong ? { ok: false, note: 'weil 从句里动词放最后：weil ich hier arbeiten möchte。' } : { ok: n.split(' ').length >= 4, note: null };
  }
  return { ok: /(?:^ich (?:moechte|will|interessiere mich|finde|habe|suche|mag|kenne|arbeite)|mich interessiert|mir gefaellt|gefaellt mir|interessiert mich|passt|ihre firma|ihr unternehmen|die (?:stelle|arbeit|firma)|wegen )/.test(n), note: null };
};

const INTERVIEW = (rng: Rng): BossQuestion[] => {
  const first = [
    q('intro', ['Stellen Sie sich bitte kurz vor.', 'Erzählen Sie etwas über sich.'], '自我介绍',
      [`^(?:ich heisse|mein name ist|ich bin) \\S+`], 'Ich heiße {name}, ich komme aus China und wohne seit zwei Jahren in Deutschland.'),
    q('why', ['Warum möchten Sie bei uns arbeiten?', 'Warum interessieren Sie sich für diese Stelle?'], '问你为什么想来这里工作（weil 从句，动词在句尾）',
      [], ['Weil mich die Arbeit interessiert.', 'Weil ich gern mit Menschen arbeite.'],
      { grade: whyGrade, traps: [[/^weil (?:ich moechte|ich habe|ich kann|es ist)/, 'weil 从句里动词放最后：weil ich … möchte。']] }),
    q('strength', ['Was sind Ihre Stärken?', 'Was können Sie besonders gut?'], '问你的长处',
      [`(?:meine (?:groesste )?staerken?|ich (?:bin|kann|arbeite|habe|spreche|lerne|verstehe|organisiere|kenne)|zu meinen staerken|besonders gut|kann ich|bin ich)( |$)`], ['Ich bin zuverlässig und arbeite gern im Team.', 'Ich kann gut mit Menschen umgehen.']),
  ];
  const rest = [
    q('exp', ['Haben Sie Berufserfahrung?', 'Wo haben Sie vorher gearbeitet?'], '问你的工作经验（完成时）',
      [`${lead}ich habe (?:schon |noch keine |keine )?(?:bei|in|als|erfahrung|${numRe(1)}|zwei|drei)`, `(?:habe|bin) .*(?:gearbeitet|gemacht|gejobbt|gesammelt|gewesen|taetig)`, `habe .*(?:erfahrung|praktikum)`, `(?:ich war|war ich) `, `${lead}(?:noch nicht|noch keine|leider|bei |in |als )`], ['Ja, ich habe zwei Jahre als Kellner gearbeitet.', 'Ich habe zwei Jahre in einem Restaurant gearbeitet.']),
    q('start', ['Wann können Sie anfangen?', 'Ab wann wären Sie verfügbar?'], '问你什么时候能开始',
      [`(?:^| )(?:ab|am|im|zum|sofort|gleich|jederzeit|naechste[nrs]?|naechstem|morgen|montag|in ${S} (?:wochen?|tagen|monaten?))( |$)`], ['Ich kann nächsten Monat anfangen.', 'Ich wäre ab nächstem Monat verfügbar.']),
    q('lang', ['Welche Sprachen sprechen Sie?', 'Wie gut ist Ihr Deutsch?'], '问你会什么语言',
      [`ich (?:spreche|kann|verstehe|lerne) `, `mein deutsch ist`, `(?:chinesisch|deutsch|englisch) (?:und|sehr|gut|ein bisschen)`, `(?:^| )(?:[abc][12]|niveau|fliessend|muttersprache|muttersprachler(?:in)?)( |$)`, `^(?:(?:ganz|sehr|ziemlich|schon|noch|nicht|so|relativ) )*(?:gut|schlecht|okay)( |$)`], ['Ich spreche Chinesisch, Englisch und ein bisschen Deutsch.', 'Ich verstehe schon viel, aber beim Sprechen mache ich noch Fehler.']),
    q('job', ['Was für eine Stelle suchen Sie?', 'Was für eine Arbeit wünschen Sie sich?'], '说你找什么样的工作（关系从句：eine Stelle, die / in der …）',
      [`(?:stelle|arbeit|job|firma|taetigkeit|beruf|position|arbeitsplatz|team|unternehmen|etwas) (?:(?:in|bei|mit|an|auf|fuer|zu) )?(?:die|der|das|dem|den|denen|wo|was|womit) `], ['Ich suche eine Stelle, die mir Spaß macht.', 'Ich wünsche mir eine Arbeit, die mir Spaß macht.'],
      { traps: [[/^(?:eine )?(?:gute|interessante) (?:stelle|arbeit)$/, '用一个关系从句说清楚：eine Stelle, die …']] }),
    q('weak', ['Was ist Ihre größte Schwäche?', 'Was möchten Sie noch verbessern?'], '问你的短处',
      [`(?:meine (?:groesste )?schwaeche|manchmal|mein deutsch|(?:^| )zu (?:${S})( |$)|nicht so gut|noch nicht|^ich (?:bin|kann|moechte|muss|will|habe|sollte|vergesse|arbeite|rede|spreche) )`], ['Manchmal bin ich zu ungeduldig.', 'Ich möchte mein Deutsch noch verbessern.']),
    q('ask', ['Haben Sie noch Fragen an uns?', 'Möchten Sie noch etwas wissen?'], '面试最后问问题',
      [`(?:^| )(?:wie|wann|was|gibt es|kann|darf|koennte|muss|wer|wo|welche[nrs]?|warum|haben sie|arbeitet man|ist die|ist das|sind die) `], 'Ja. Wie viele Stunden pro Woche arbeitet man hier?'),
  ];
  return talk(rng, first, rest);
};

// ---- 10 · 电波塔 · 播报者 (listen to the news, answer the question) ---------------------------------------------

const NEWS: Array<{ text: string; ask: string; acc: string[]; model: string; zh: string }> = [
  { text: 'In Hamburg regnet es morgen den ganzen Tag.', ask: 'Wie wird das Wetter morgen in Hamburg?', acc: ['regn', 'regen'], model: 'Es regnet den ganzen Tag.', zh: '汉堡明天天气' },
  { text: 'Der Zug nach Köln fällt heute wegen eines Streiks aus.', ask: 'Warum fährt der Zug nach Köln nicht?', acc: ['streik'], model: 'Wegen eines Streiks.', zh: '去科隆的车为什么不开' },
  { text: 'Die Stadtbibliothek ist ab Montag wieder geöffnet.', ask: 'Ab wann ist die Bibliothek wieder offen?', acc: ['montag'], model: 'Ab Montag.', zh: '图书馆哪天重开' },
  { text: 'Die Strompreise steigen im Januar um zehn Prozent.', ask: 'Was passiert im Januar mit den Strompreisen?', acc: ['steigen', 'teurer', 'hoeher', 'zehn prozent', '10 prozent'], model: 'Sie steigen um zehn Prozent.', zh: '一月电价怎么了' },
  { text: 'Am Samstag gibt es ein kostenloses Konzert im Stadtpark.', ask: 'Wo ist das Konzert am Samstag?', acc: ['park'], model: 'Im Stadtpark.', zh: '周六的音乐会在哪' },
  { text: 'Wegen eines Unfalls ist die Autobahn A7 bis zum Abend gesperrt.', ask: 'Warum ist die A7 gesperrt?', acc: ['unfall'], model: 'Wegen eines Unfalls.', zh: 'A7 高速为什么封了' },
  { text: 'Die neue App hilft beim Mülltrennen und ist kostenlos.', ask: 'Was kostet die neue App?', acc: ['kostenlos', 'nichts', 'gratis', 'umsonst', 'null'], model: 'Sie ist kostenlos.', zh: '新应用多少钱' },
  { text: 'Ab nächster Woche fahren die Busse in der Nacht alle dreißig Minuten.', ask: 'Wie oft fahren die Busse in der Nacht?', acc: ['dreissig minuten', '30 minuten', 'halbe stunde'], model: 'Alle dreißig Minuten.', zh: '夜班车多久一班' },
  { text: 'Im Rathaus kann man Termine jetzt auch online buchen.', ask: 'Wie kann man jetzt Termine im Rathaus buchen?', acc: ['online', 'im internet', 'internet'], model: 'Man kann sie online buchen.', zh: '市政厅预约有什么新办法' },
];

const BROADCAST = (rng: Rng): BossQuestion[] => {
  const items = shuffle(rng, NEWS);
  const first = [
    q('greet', ['Guten Abend, meine Damen und Herren. Hören Sie gut zu? Sagen Sie Hallo!', 'Hier sind die Nachrichten. Sind Sie bereit?'], '它问你准备好了没有',
      [`(?:hallo|guten abend|ja|bereit|ich hoere|los|gern)`], ['Guten Abend! Ja, ich höre gut zu.', 'Ja, ich bin bereit.']),
  ];
  const rest = items.map((n) => q(`news-${normalize(n.zh)}`, [`${n.text} – ${n.ask}`], `听新闻，答：${n.zh}`, n.acc, n.model));
  return [...first, ...rest];
};

// ---- 11 · 蚀变② · 驳回书 Der Ablehnungsbescheid in 租屋城's old hall (游戏设计 四 区表 row 11, Lucas 2026-11-25) ------
// A living rejection letter. Three parts in order: ① read the letter on screen and name the reason (and the deadline),
// ② write the Widerspruch: fill formal sentences with n-Deklination (dem Kunden), nominalised adjectives (der
// Verantwortliche) and Partizip I (die steigende Miete), ③ answer its three rebuttals (housing: deposit, doctor:
// sick note, contract: clause) with Sie and polite forms. `formal`: du or slang makes it stamp 「abgelehnt」 and heal
// (src/core/boss.ts); every right formal answer cracks a piece of the stamp. Frau Weber steps in once (half HP).

interface Letter {
  reason: { de: string; acc: string; model: string; zh: string };
}

const REASONS: Letter['reason'][] = [
  { de: 'weil die erforderlichen Unterlagen nicht vollständig vorliegen', acc: '(?:unterlagen|dokumente|papiere|nicht vollstaendig|fehlen)', model: 'Weil Unterlagen fehlen.', zh: '材料不全' },
  { de: 'weil Sie die Frist nicht eingehalten haben', acc: '(?:frist|zu spaet|nicht eingehalten|verpasst|versaeumt)', model: 'Weil ich die Frist nicht eingehalten habe.', zh: '错过期限' },
  { de: 'weil Ihr Einkommen über der zulässigen Grenze liegt', acc: '(?:einkommen|zu viel|verdiene|grenze|zu hoch)', model: 'Weil mein Einkommen zu hoch ist.', zh: '收入超标' },
  { de: 'weil die Wohnung für Ihren Haushalt zu groß ist', acc: '(?:wohnung|zu gross|groesse|quadratmeter|haushalt)', model: 'Weil die Wohnung zu groß ist.', zh: '房子太大' },
];

function makeLetter(rng: Rng): Letter {
  return { reason: pick(rng, REASONS) };
}

/** The deadline is the real one: one month after the notice (§ 70 VwGO). */
function letterText(l: Letter): string {
  return `Sehr geehrte/r Antragsteller/in,\nIhr Antrag auf Wohngeld wird abgelehnt, ${l.reason.de}.\nGegen diesen Bescheid können Sie innerhalb eines Monats Widerspruch einlegen.\nMit freundlichen Grüßen\nIhr Amt`;
}

/** ② Widerspruch: a formal sentence with a gap, the base form in brackets. */
const FILLS: Array<{ id: string; gap: string; base: string; acc: string; model: string; zh: string; trap: [RegExp, string] }> = [
  { id: 'kunde', gap: 'Ich habe bereits mit ___ gesprochen.', base: 'der Nachbar', acc: '(?:mit )?dem nachbarn', model: 'dem Nachbarn', zh: 'n 变化名词（第三格）', trap: [/dem nachbar$/, 'Nachbar 是 n 变化名词：dem Nachbarn。'] },
  { id: 'herr', gap: 'Ich habe ___ Müller schon zweimal geschrieben.', base: 'Herr', acc: '^herrn', model: 'Herrn', zh: 'n 变化名词（Herr → Herrn）', trap: [/^herr(?: |$)/, 'Herr 除了主格都是 Herrn。'] },
  { id: 'verantwortlich', gap: 'Bitte leiten Sie meinen Brief an ___ weiter.', base: 'verantwortlich, der …', acc: '(?:an )?den verantwortlichen', model: 'den Verantwortlichen', zh: '形容词名词化（第四格）', trap: [/den verantwortliche$/, '形容词当名词照形容词变：den Verantwortlichen。'] },
  { id: 'zustaendig', gap: '___ hat meinen Antrag nicht richtig gelesen.', base: 'zuständig, der …', acc: '^der zustaendige', model: 'Der Zuständige', zh: '形容词名词化（主格）', trap: [/^der zustaendigen/, '主格单数：der Zuständige。'] },
  { id: 'neues', gap: 'Seit meinem Antrag gibt es etwas ___.', base: 'neu', acc: '^(?:etwas )?neues$', model: 'Neues', zh: '形容词名词化（etwas + -es）', trap: [/^(?:etwas )?neu$/, 'etwas 后面的形容词名词化：etwas Neues。'] },
  { id: 'steigend', gap: 'Der Grund für meinen Antrag ist ___ Miete.', base: 'steigen', acc: '^die steigende(?: miete)?$', model: 'die steigende', zh: '第一分词作形容词', trap: [/steigend(?:en)?(?: miete)?$/, '第一分词 = 不定式 + d，再加形容词词尾：die steigende Miete。'] },
  { id: 'fehlend', gap: 'Anbei sende ich Ihnen ___ Unterlagen.', base: 'fehlen', acc: '^die fehlenden(?: unterlagen)?$', model: 'die fehlenden', zh: '第一分词作形容词（复数）', trap: [/fehlende(?: unterlagen)?$/, '复数 die 后面形容词词尾 -en：die fehlenden Unterlagen。'] },
];

const COMPLAINT = (rng: Rng): BossQuestion[] => {
  const l = makeLetter(rng);
  const v = letterText(l);
  const part1 = [
    q('reason', ['Haben Sie den Bescheid gelesen? Warum wurde Ihr Antrag abgelehnt?', 'Lesen Sie selbst. Warum lehnen wir ab?'], `①读驳回书：被拒的理由（${l.reason.zh}）`,
      [l.reason.acc], l.reason.model, { visual: v }),
    q('frist', ['Bis wann können Sie Widerspruch einlegen?', 'Wie viel Zeit haben Sie für einen Widerspruch?'], '①读驳回书：申诉期限',
      [`^(?!.*innerhalb (?:einem|einen|ein) monat).*(?:(?:^| )(?:1|ein|einen|einem|eines) monats?( |$)|(?:4|vier) wochen)`], ['Innerhalb eines Monats.', 'Ich habe einen Monat Zeit.'],
      { visual: v, traps: [[/innerhalb (?:einem|einen|ein) monat/, 'innerhalb 要第二格：innerhalb eines Monats。']] }),
  ];
  const part2 = shuffle(rng, FILLS).slice(0, 3).map((f) =>
    q(`fill-${f.id}`, [`Ihr Widerspruch, bitte. Ergänzen Sie: «${f.gap}»`, `Schreiben Sie weiter: «${f.gap}»`], `②写申诉：填空（${f.base}，${f.zh}）`,
      [f.acc], f.model, { visual: `Widerspruch\n${f.gap}\n（${f.base}）`, traps: [f.trap] }));
  const polite: [RegExp, string] = [/^(?:nein|stimmt nicht|falsch|quatsch)$/, '只说「不对」不够。用 Sie 礼貌地说明：Doch, ich habe … Hier ist …'];
  const part3 = shuffle(rng, [
    q('kaution', ['Sie haben die Kaution nie bezahlt.', 'Laut unseren Unterlagen fehlt Ihre Kaution.'], '③答辩住房：押金你交过（用 Sie，礼貌）',
      [`(?:ich habe die kaution|die kaution habe ich|ueberwiesen|bezahlt|beleg|quittung|nachweis|kontoauszug)`], ['Doch, ich habe die Kaution im März überwiesen. Hier ist der Beleg.', 'Das kann nicht sein. Ich habe die Kaution im März überwiesen. Hier ist der Beleg.'], { traps: [polite] }),
    q('attest', ['Sie haben sich nicht krankgemeldet.', 'Für die Zeit fehlt uns eine Krankmeldung.'], '③答辩看病：你交过病假条',
      [`(?:krankmeldung|krankschreibung|attest|bescheinigung|vom arzt|beim arzt|krankgemeldet|krankgeschrieben)`], ['Doch, ich habe die Krankmeldung vom Arzt rechtzeitig abgegeben.', 'Ich habe die Krankmeldung vom Arzt rechtzeitig abgegeben.'], { traps: [polite] }),
    q('klausel', ['Laut Vertrag haben Sie keinen Anspruch.', 'Im Vertrag steht nichts davon.'], '③答辩合同：引条款反驳',
      [`(?:laut|im vertrag steht|paragraf|paragraph|klausel|absatz|seite|steht mir|habe ich anspruch|unwirksam)`], ['Doch, laut Paragraf fünf habe ich Anspruch darauf.', 'Doch, das steht in Paragraf fünf.'], { traps: [polite] }),
  ]);
  return [...part1, ...part2, ...part3];
};

// ---- 12 · 心巷 · 冷漠 Gleichgültigkeit (feelings; reflexive verbs with a preposition) --------------------------

const COLD = (rng: Rng): BossQuestion[] => {
  const egal: [RegExp, string] = [/^(?:egal|das ist mir egal|mir egal|ist egal|keine ahnung)$/, '「egal」正是它想听的。说出一种感受。'];
  const first = [
    q('feel', ['Wie fühlst du dich?', 'Wie geht es dir wirklich?'], '问你真实的感受',
      [`(?:ich fuehle mich|fuehle ich mich|mir geht es|mir gehts|geht es mir|es geht mir|ich bin|bin ich) ${S}`, `^(?:(?:nicht|so|sehr|ganz|ziemlich|ein bisschen|etwas|eigentlich) )*(?:gut|schlecht|muede|traurig|gluecklich|einsam|froh|nervoes|besser|allein|leer|wuetend)( |$)`], 'Ich fühle mich müde, aber auch froh.', { traps: [egal] }),
    q('joy', ['Worüber freust du dich?', 'Worauf freust du dich?'], '问你为什么高兴 / 期待什么（sich freuen über / auf）',
      [`(?:ich freue mich|freue ich mich) (?:${S} ){0,3}(?:ueber|auf|darueber|darauf|dass|wenn|weil)( |$)`, `(?:ueber|auf|darueber|darauf) (?:.+ )?freue ich mich`, `^(?:ueber|auf|darueber|darauf) `], ['Ich freue mich über den Brief von meiner Mutter.', 'Ich freue mich auf das Wochenende.'],
      { traps: [egal, [/^ich freue (?:ueber|auf)/, '反身动词别漏 mich：Ich freue mich auf …']] }),
    q('fear', ['Wovor hast du Angst?', 'Was macht dir Angst?'], '问你害怕什么（Angst haben vor + 第三格）',
      [`angst (?:vor|davor|dass|wenn)( |$)`, `(?:vor|davor) (?:.+ )?(?:habe ich |hab ich )?(?:${S} ){0,2}angst`, `(?:macht|machen) mir (?:${S} ){0,2}angst`, `^mir (?:macht|machen) `, `^(?:vor|davor) `], ['Ich habe Angst vor der Einsamkeit.', 'Die Einsamkeit macht mir Angst.'],
      { traps: [egal, [/angst (?:auf|von|ueber|fuer) /, '害怕什么用 vor + 第三格：Angst vor der Einsamkeit。']] }),
  ];
  const rest = [
    q('miss', ['Wen vermisst du?', 'Wen hast du lange nicht gesehen?'], '问你想念谁',
      [`(?:ich (?:vermisse|habe)|vermisse ich|habe ich) ${S}`, `^(?:meine|meinen|mein|die|den|das|niemanden) ${S}`], ['Ich vermisse meine Eltern.', 'Meine Eltern habe ich lange nicht gesehen.'], { traps: [egal] }),
    q('anger', ['Worüber ärgerst du dich?', 'Was macht dich wütend?'], '问你为什么生气（sich ärgern über）',
      [`(?:ich aergere?|aergere? ich) mich (?:${S} ){0,3}(?:ueber|darueber|wenn|dass|weil)( |$)`, `(?:macht|machen|aergert|aergern|nervt|nerven) mich`, `mich (?:macht|machen|aergert|aergern|nervt|nerven)`, `(?:regt|regen) mich .*auf`, `^(?:ueber|darueber|wenn) `], ['Ich ärgere mich über Unpünktlichkeit.', 'Ungerechtigkeit macht mich wütend.'],
      { traps: [egal, [/^ich aerger(?:e)? (?:ueber|wenn)/, '反身动词别漏 mich：Ich ärgere mich über …']] }),
    q('important', ['Was ist dir wichtig?', 'Wer ist dir wichtig?'], '问你在乎什么 / 谁',
      [`(?:mir (?:ist|sind)|wichtig (?:ist|sind)|(?:ist|sind) mir)( |$)`, `^(?:meine|mein|die|der|das|dass) `, `^(?:gesundheit|familie|freundschaft|freunde|freiheit|ehrlichkeit|liebe|zeit)( |$)`], 'Meine Familie ist mir wichtig.', { traps: [egal] }),
    q('friend', ['Was machst du, wenn ein Freund traurig ist?', 'Wie hilfst du einem Freund?'], '问朋友难过时你怎么做',
      [`(?:^| )(?:ich|dann|wir) ${S} `, ` ich (?:ihn|ihm|sie|ihr|mit|zu|einfach|da)( |$)`], ['Dann rufe ich ihn an und höre ihm zu.', 'Ich höre ihm zu und bin für ihn da.'], { traps: [egal] }),
    q('sorry', ['Was sagst du, wenn du einen Fehler gemacht hast?', 'Wie entschuldigst du dich?'], '问你犯错时怎么道歉',
      [`(?:entschuldig|tut mir (?:sehr |wirklich |so )?leid|verzeih|mein fehler|sorry|meine schuld)`], 'Es tut mir leid. Das war mein Fehler.', { traps: [egal] }),
  ];
  return talk(rng, first, rest);
};

// ---------------------------------------------------------------------------------------------------------------

export const LATER_BOSSES: LaterBoss[] = [
  {
    region: 4, name: '登记魔像', de: 'Der Meldegolem', level: 38, hp: 9, title: '有住址的人',
    intro: ['登记大厅里只有一张桌子。桌后坐着一个用表格和印章堆成的巨人，它的脸是一张空白的登记表。', '「Der Nächste!」它敲了一下印章，整个大厅都在抖。', '系统：用完整的句子回答它的问题；看图回答家具放在哪里（wo 用第三格，wohin 用第四格）。'],
    outro: ['最后一个印章落下，登记表上终于填满了字。', '「… angemeldet.」魔像说完，散成一叠盖好章的纸。', '系统：租屋城的门铃一个接一个亮了。门上都有了名字。'],
    healLine: 'Ich brauche noch einen Stempel.', healZh: '我还需要一个章。（它要回血！下一题答对才能打断）',
    questions: REG,
  },
  {
    region: 5, name: '无痛医生', de: 'Der schmerzlose Arzt', level: 48, hp: 9, title: '说得出疼的人',
    intro: ['诊室里的医生没有脸，只有一个听诊器挂在空空的领口上。', '「Was fehlt Ihnen? Ihnen fehlt nichts. Niemand hat Schmerzen.」它自己回答了自己的问题。', '系统：看图说哪里疼，说清楚从什么时候开始、比昨天好还是差。'],
    outro: ['听诊器掉在地上，响了一声，像心跳。', '「… gute Besserung.」医生说完，变回了一件挂在门后的白大褂。', '系统：泉疗镇的人开始说自己哪里疼了。这是好事。'],
    healLine: 'Mir tut nichts weh.', healZh: '我哪儿都不疼。（它要回血！下一题答对才能打断）',
    questions: DOC,
  },
  {
    region: 6, name: '雾中之船', de: 'Das Schiff im Nebel', level: 58, hp: 10, title: '有方向的人',
    intro: ['泊位上停着一艘没有名字的船。船帆是雾做的，船长是一盏会说话的灯。', '「Wohin? Wohin? Niemand weiß, wohin.」灯光一明一灭。', '系统：说清楚你去哪里、怎么去、天气怎样，想做什么就用 würde / hätte gern。'],
    outro: ['雾一层层退下去，船头露出了名字：Hoffnung。', '「… gute Reise.」灯说完，就只是一盏普通的灯了。', '系统：雾港的船又有了方向。'],
    healLine: 'Der Nebel wird dichter.', healZh: '雾更浓了。（它要回血！下一题答对才能打断）',
    questions: SHIP,
  },
  {
    region: 7, name: '小字条款', de: 'Das Kleingedruckte', level: 68, hp: 10, title: '读到最后一行的人',
    intro: ['条款密室的墙上写满了字，越往下越小，最后一行小得像蚂蚁。那些蚂蚁在爬。', '「Unterschreiben Sie einfach hier. Das ist nur eine Formalität.」一支笔自己伸到你面前。', '系统：读屏幕上的条款回答问题。它催你签字时，先问清楚、先读完。'],
    outro: ['最后一行小字被你读出来以后，所有条款都变大了，变得能看清了。', '「… gekündigt.」它说完，合同上的字一行一行褪色。', '系统：印章城的章不再乱盖了。人们开始先读后签。'],
    healLine: 'Siehe Anhang B.', healZh: '见附件 B。（它要回血！下一题答对才能打断）',
    questions: SMALLPRINT,
  },
  {
    region: 8, name: '停摆的钟', de: 'Die stehende Uhr', level: 78, hp: 11, title: '讲得出往事的人',
    intro: ['末班站台上，一只巨大的钟面朝下躺在铁轨中间。指针停在一个不存在的时间。', '「Damals … immer … einmal … Ich weiß nicht mehr, wann.」它把过去的事搅成一团。', '系统：讲往事。只发生一次的用 als，每次都这样的用 wenn；从句后面主句动词在前。做完一件事以后用 nachdem 加过去完成时。'],
    outro: ['指针动了。先是一下，然后一格一格地走起来。', '「… es war einmal.」钟说完，铁轨镇所有的钟同时敲响。', '系统：营地、集市和铁轨镇的人开始讲昨天的事了。A2 的最后一扇门在考官那里。'],
    healLine: 'Die Zeit bleibt stehen.', healZh: '时间停住了。（它要回血！下一题答对才能打断）',
    questions: CLOCK,
  },
  {
    region: 9, name: '面试官', de: 'Der Personaler', level: 88, hp: 11, title: '被录用的人',
    intro: ['面试室里只有一把椅子和一张很长的桌子。桌子那头坐着一个西装，里面没有人。', '「Setzen Sie sich. Wir haben nicht viel Zeit.」西装翻开你的简历，简历是空白的。', '系统：这是一场面试。用完整的句子介绍自己，说理由用 weil（动词放最后），说想要的工作用关系从句。'],
    outro: ['西装站起来，伸出一只空空的袖子和你握手。', '「… Sie sind eingestellt.」它说完，挂回了衣帽架。', '系统：工坊城的机器旁边，工人们想起了自己的工作。'],
    healLine: 'Wir melden uns.', healZh: '我们会再联系您。（它要回血！下一题答对才能打断）',
    questions: INTERVIEW,
  },
  {
    region: 10, name: '播报者', de: 'Der Sprecher', level: 98, hp: 12, title: '听得懂新闻的人',
    intro: ['播音间的红灯亮着。一个只有嘴的影子坐在麦克风前，不停地念新闻。', '「Und nun die Nachrichten.」它念得很快，一条接一条。', '系统：听它念的新闻，再回答问题。可以点「再听」。'],
    outro: ['红灯灭了。影子最后念了一句：「Das waren die Nachrichten.」', '麦克风前空了。收音机里传来一首老歌。', '系统：电波塔又开始播完整的新闻了。'],
    healLine: 'Wir unterbrechen für eine Eilmeldung.', healZh: '插播一条快讯。（它要回血！下一题答对才能打断）',
    questions: BROADCAST,
  },
  {
    region: 11, name: '驳回书', de: 'Der Ablehnungsbescheid', level: 108, hp: 8, title: '据理力争的人', formal: true,
    intro: ['登记大厅蚀变了。窗口后面没有人，只有一封信坐在椅子上，信封上盖着红章：「Abgelehnt.」', '「Ihr Antrag wird abgelehnt. Der Nächste, bitte.」', '系统：三段。①读懂驳回书；②写申诉，往正式句子里填词；③答它的三条反驳。对它说 du 或者太口语，它就盖章回血；正式说法用对，印章裂开一块。'],
    outro: ['信封上的红章一点一点褪成了蓝色：「Stattgegeben.」', '「… Ihrem Widerspruch wird stattgegeben.」它把自己折好，塞进一个写着你名字的信封。', '系统：旧城里那些正式的说法回来了。最后一段在心巷。'],
    healLine: 'Ihr Antrag wird noch geprüft.', healZh: '您的申请还在审核。（它要回血！下一题答对才能打断）',
    questions: COMPLAINT,
  },
  {
    region: 12, name: '冷漠', de: 'Die Gleichgültigkeit', level: 118, hp: 12, title: '在乎的人',
    intro: ['最后那扇门后面什么都没有。没有颜色，没有声音，只有一个声音在说：「Das ist mir egal.」', '它不攻击你。它只是等着你也说「egal」。', '系统：说出你的感受、你在乎的人和事。说「egal」只会让它更强。'],
    outro: ['冷漠第一次皱了一下眉，然后，它哭了。', '「… es ist mir nicht egal.」这句话说完，它变成了一个普通的、会难过的人。', '系统：心巷的人开始互相打招呼了。B1 的最后一扇门在考官那里。'],
    healLine: 'Das ist mir egal.', healZh: '我无所谓。（它要回血！下一题答对才能打断）',
    questions: COLD,
  },
];

/** All bosses from region 4 on: 4–12 here, 13–20 (121–200 级, rev 488) in src/data/bossesB2.ts. */
export const LATER_BOSS: Partial<Record<number, LaterBoss>> = Object.fromEntries([...LATER_BOSSES, ...B2_BOSSES].map((b) => [b.region, b]));

/** First-kill XP ≈ 30% of the boss level's level-up XP (游戏设计 五, same ratio as 晚点之王's 1000 at Lv28). */
export function laterBossXp(level: number): number {
  return Math.round((xpToNext(level) * 0.3) / 10) * 10;
}

/** Gold grows with the level from 晚点之王's 350 at Lv28. */
export function laterBossGold(level: number): number {
  return Math.round((350 * level) / 28 / 10) * 10;
}
