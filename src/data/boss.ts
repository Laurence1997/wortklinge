// Region 1 boss: 无名的邻居 · Der namenlose Nachbar.
// A timed conversation with the neighbour every new arrival meets: who are you, where are you from.
// Phrasings are drawn at random, so you can't memorise answers, only learn to answer.

export interface BossQuestion {
  id: string;
  /** Variants the boss may say. */
  ask: string[];
  zh: string;
  /** Accepted answers, tested on normalized text (lowercase, ae/oe/ue/ss, no punctuation). */
  accept: RegExp[];
  /** Model answer shown after a miss. */
  model: string;
  /** One model answer per variant of `ask`, where no single sentence answers them all («Worüber freust du dich?» and
   *  «Worauf freust du dich?» need different ones). `model` is then the first of them. */
  models?: string[];
  /** Region 2: the price tag or count shown on screen. */
  visual?: string;
  /** Region 3: a grader instead of patterns (Perfekt answers about yourself). */
  grade?: (input: string) => { ok: boolean; note: string | null };
  /** Mistakes worth naming: [pattern, note]. */
  traps?: Array<[RegExp, string]>;
  /** Answers that are right but less usual: accepted, with the note shown and no damage. */
  tips?: Array<[RegExp, string]>;
}

/** The model answer that fits the variant the boss just said. */
export const modelFor = (q: BossQuestion, asked: string): string => q.models?.[q.ask.indexOf(asked)] ?? q.model;

const WORD = "[a-z]+";
/** An age: digits, or the number as a word. */
const AGE = '(?:[0-9]{1,3}|[a-z]*(?:zehn|elf|zwoelf|zig|ssig))';
/** Words that may slip in between (Ich wohne jetzt schon lange in …). */
const NOW = '(?:(?:jetzt|zurzeit|im moment|momentan|gerade|aktuell|noch|auch|schon|hier|seit \\S+(?: \\S+)?) )*';

export const BOSS_QUESTIONS: BossQuestion[] = [
  {
    id: 'greet',
    ask: ['Guten Tag!', 'Hallo!', 'Guten Abend!'],
    zh: '打招呼',
    accept: [/^((einen )?(schoenen )?guten (tag|morgen|abend)|tag|hallo|hallihallo|hi|hey|moin|servus|gruezi|gruess (gott|dich|sie))( |$)/],
    model: 'Guten Tag!',
    models: ['Guten Tag!', 'Hallo!', 'Guten Abend!'],
  },
  {
    id: 'name',
    ask: ['Wie heißen Sie?', 'Wie heißt du?', 'Wie ist Ihr Name?', 'Und Sie? Wer sind Sie?'],
    zh: '问你叫什么',
    accept: [/^(ich heisse|ich bin|mein name ist|ich heiss) \S+/],
    model: 'Ich heiße {name}.',
    traps: [[new RegExp(`^${WORD}$`), '用完整的句子回答：Ich heiße …']],
  },
  {
    id: 'origin',
    ask: ['Woher kommen Sie?', 'Woher kommst du?', 'Und woher kommen Sie?'],
    zh: '问你从哪里来',
    accept: [new RegExp(`^(ich komme|urspruenglich komme ich) (urspruenglich |eigentlich |auch )?aus ${WORD}`), new RegExp(`^aus ${WORD}`)],
    model: 'Ich komme aus China.',
    traps: [[/^ich komme von /, '从某个国家来用 aus：Ich komme aus …']],
    tips: [[/^ich bin aus /, '也对，不过更常说：Ich komme aus …']],
  },
  {
    id: 'home',
    ask: ['Wo wohnen Sie?', 'Wo wohnst du?', 'Und wo wohnen Sie jetzt?'],
    zh: '问你住在哪里',
    accept: [new RegExp(`^(ich wohne|(jetzt|zurzeit|im moment|momentan) wohne ich) ${NOW}(in|hier|im|bei|am|an|auf|neben|gegenueber|da|dort)( |$)`), /^ich wohne .*\b(hier|da|dort|nebenan|gegenueber)$/, new RegExp(`^(in|im|hier in) ${WORD}`)],
    model: 'Ich wohne in Berlin.',
    tips: [[new RegExp(`^(ich lebe|(jetzt|zurzeit|im moment|momentan) lebe ich) ${NOW}(in|hier|im|bei|am|auf)( |$)`), 'leben 也对。别人用 wohnen 问，就常用 wohnen 答：Ich wohne in …']],
  },
  {
    id: 'lang',
    ask: ['Welche Sprachen sprechen Sie?', 'Sprechen Sie Deutsch?', 'Sprichst du Englisch?'],
    zh: '问你会说什么语言',
    accept: [
      new RegExp(`^(ja |nein )?ich (spreche|kann|verstehe|lerne) ${WORD}`),
      /^([a-z]+isch|deutsch)( |$)/,
      /^(ja|nein) \S+/  /* 1.0.57: a bare Ja. is not a sentence */,
      /^(ein bisschen|ein wenig)/,
    ],
    model: 'Ich spreche Chinesisch und ein bisschen Deutsch.',
    models: ['Ich spreche Chinesisch und ein bisschen Deutsch.', 'Ja, ich spreche ein bisschen Deutsch.', 'Ja, ich spreche Englisch.'],
    traps: [[/^ich sprechen /, 'ich 后面是 spreche：Ich spreche …'], [/^(ja|nein)$/, '说一整句：Ja, ich spreche ein bisschen Deutsch.']],
  },
  {
    id: 'job',
    ask: ['Was sind Sie von Beruf?', 'Was machen Sie beruflich?', 'Was machst du hier?'],
    zh: '问你的职业',
    accept: [
      new RegExp(`^ich bin ${WORD}`),
      new RegExp(`^ich arbeite (${WORD} ){0,2}(als|bei|in|im|an|am|auf|fuer)( |$)`),
      /^ich (studiere|lerne|suche|unterrichte|mache (gerade |zurzeit )?(eine|ein)|gehe (noch |auch )?(zur|in die) schule|habe (gerade |zurzeit |noch |im moment )*keine arbeit)/,
      new RegExp(`^(von beruf|zurzeit|im moment|noch) bin ich ${WORD}`),
    ],
    model: 'Ich bin Student. / Ich bin Studentin.',
    models: ['Ich bin Student. / Ich bin Studentin.', 'Ich bin Student. / Ich bin Studentin.', 'Ich lerne Deutsch.'],
    traps: [[/^ich bin ein (student|lehrer|arzt|koch|ingenieur)/, '说职业不加 ein：Ich bin Student.']],
  },
  {
    id: 'age',
    ask: ['Wie alt sind Sie?', 'Wie alt bist du?'],
    zh: '问你几岁',
    accept: [new RegExp(`^(ich bin )?(schon |erst |fast |jetzt |gerade |noch )*${AGE}( jahre?( alt| jung)?)?( geworden)?$`), new RegExp(`^ich werde (bald |dieses jahr |naechste woche |im \\S+ )*${AGE}`)],
    model: 'Ich bin 24 Jahre alt.',
    traps: [[/^ich habe /, '年龄用 sein：Ich bin … Jahre alt.']],
  },
  {
    id: 'phone',
    ask: ['Wie ist Ihre Telefonnummer?', 'Haben Sie eine Telefonnummer?'],
    zh: '问你的电话号码',
    // 1.0.11 试玩: any number of 3+ digits in the sentence counts (Meine Handynummer ist 0176 1234567.)
    accept: [/^(meine (telefon)?nummer ist |ja |die nummer ist )?[0-9 ]{3,}$/, /(^| )((null|eins|zwei|zwo|drei|vier|fuenf|sechs|sieben|acht|neun)( |$)){3,}/, /[0-9]{3,}/, /^ich habe (noch |leider |hier |im moment )+keine/, /^ich habe .*kein (handy|telefon)/],
    model: 'Meine Nummer ist 0176 123 456.',
  },
  {
    id: 'spell',
    ask: ['Wie schreibt man das?', 'Buchstabieren Sie bitte!'],
    zh: '让你拼写你的名字',
    // 1.0.57 (试玩 12-04): at least 3 single letters (T E S T A, T-E-S-T-A); 「Ja」 used to pass as two letters.
    accept: [/^[a-z]([ –—]+[a-z]){2,}$/],
    traps: [[/^(ja|nein)$/, '要一个字母一个字母地拼：T – E – S – T']],
    model: 'L – U – C – A – S（一个字母一个字母地写）',
  },
  {
    id: 'siblings',
    ask: ['Haben Sie Geschwister?', 'Hast du Geschwister?'],
    zh: '问你有没有兄弟姐妹',
    // 1.0.11 试玩: also Ich bin Einzelkind. / Ich habe zwei Geschwister. / Keine Geschwister.
    accept: [/^(ja|nein) \S+/  /* 1.0.57: a bare Ja. is not a sentence */, /^(ich habe )?(nur |auch |noch )*(einen|eine|zwei|drei|vier|fuenf|keine) ([a-z]+ )?(bruder|schwester|brueder|schwestern|geschwister|halb[a-z]+|zwillings[a-z]+)/, /^ich habe (einen|eine|zwei|drei|vier|keine) /, /einzelkind/, /^ich habe (?!kein geschwister).*geschwister/, /^keine geschwister/],
    model: 'Ja, ich habe einen Bruder. / Nein, ich habe keine Geschwister.',
    traps: [[/^ich habe kein geschwister/, 'Geschwister 是复数：keine Geschwister'], [/^(ja|nein)$/, '说一整句：Ja, ich habe einen Bruder. / Nein, ich habe keine Geschwister.']],
  },
  {
    id: 'mood',
    ask: ['Wie geht es Ihnen?', 'Wie geht’s?'],
    zh: '问你好不好',
    accept: [/(gut|super|toll|es geht|geht so|schlecht|muede|krank|okay|ok|prima|bestens|wunderbar|alles klar|kann nicht klagen|so lala|perfekt|zufrieden|besser)/],
    model: 'Gut, danke! Und Ihnen?',
    models: ['Gut, danke! Und Ihnen?', 'Gut, danke! Und dir?'],
  },
];

export const BOSS = {
  name: '无名的邻居',
  de: 'Der namenlose Nachbar',
  intro: [
    '门开了一条缝。门后的东西没有脸，只有一块空白的名牌。',
    '「Guten Tag …」它的声音像从很远的楼道里传来。「Ich kenne Sie nicht.」',
    '系统：它想知道你是谁。用完整的德语句子回答它，回答得越快越好。',
  ],
  healLine: 'Ich mache eine Pause.',
  healZh: '我休息一下。（它要回血！下一题答对才能抢在它回血前打倒它）',
  outro: [
    '名牌上慢慢浮出几个字母。',
    '「… Freut mich.」它第一次笑了。',
    '系统：你完成了来到这里以后的第一场德语对话。',
  ],
  /** 1.0.12 试玩 20: a replay has its own opening and ending (the first-kill story is told once). */
  introAgain: [
    '门又开了一条缝。名牌上的字又褪成了空白。',
    '「Guten Tag … Kennen wir uns?」',
    '系统：它又忘了你是谁。再告诉它一次，它这次换了问法。',
  ],
  outroAgain: [
    '名牌上的字母又浮了出来，比上一次快。',
    '「Ach, Sie sind das! Freut mich.」',
  ],
};
