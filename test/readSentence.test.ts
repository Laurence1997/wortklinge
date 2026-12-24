import { describe, expect, it } from 'vitest';
import { EXAMPLES, parse } from '../src/core/cloze';
import { readSentence, type Task } from '../src/core/readSentence';
import { sameSay } from '../src/core/sameSay';
import { imperative } from '../src/core/gram/imperative';
import { makeRng } from '../src/core/rng';
import { ppOf } from '../src/data/past';
import { WORDS } from '../src/data/words';

const word = (de: string) => WORDS.find((w) => w.de === de)!;

/** The sentence a list of answers belongs to, then: what comes out, what was written, and a piece of the note. */
type Try = [read: 'right' | 'near' | 'ask' | 'wrong', input: string, note?: string];
const read = (de: string, answer: string, zh: string, tries: Try[], extra: Partial<Task> = {}) =>
  it(answer, () => {
    for (const [want, input, note] of tries) {
      const r = readSentence(input, { answer, zh, w: word(de), ...extra });
      expect(r.read, `${input} ${r.notes.join()}`).toBe(want);
      if (note) expect(r.notes.join(), input).toContain(note);
      // A slip is put right, and what stands there then has none left.
      if (want === 'near') expect(readSentence(r.fix!, { answer, zh, w: word(de), ...extra }).read, r.fix).toBe('right');
    }
  });

describe('写整句 is read word by word (母语老师检查 2026-12-24, 第 1 项)', () => {
  read('Bus', 'Ich fahre mit dem Bus zur Arbeit.', '我坐公交车去上班。', [
    ['right', 'Ich fahre mit dem Bus zur Arbeit.'],
    ['right', 'ich fahre mit dem bus zu der arbeit'],
    ['right', 'Mit dem Bus fahre ich zur Arbeit.'],
    ['near', 'Ich fahre mit den Bus zur Arbeit.', 'mit dem Bus'],
    ['near', 'Ich fahren mit dem Bus zur Arbeit.', 'ich 后面是 fahre'],
    ['near', 'ich fare mit dem bus zur arbeit', '拼写：fahre'],
    ['near', 'Ich fahre mit Bus zur Arbeit.', '要有冠词'],
    ['ask', 'Ich nehme den Bus zur Arbeit.'],
    ['wrong', 'Ich fahre mit dem Auto zur Arbeit.', 'der Bus'],
    ['wrong', 'Bus Arbeit gut'],
    ['wrong', 'Ich fahren mit den Buss zu das Arbeit.'],
  ]);
  read('Buch', 'Ich lese ein Buch.', '我在看书。', [
    ['right', 'Ich lese das Buch.'],
    ['near', 'Ich lese Buch.', '要有冠词'],
    ['near', 'Ich lese einen Buch.', 'ein Buch'],
    ['near', 'Ich lese den Buch.', 'das Buch'],
  ]);
  read('Pizza', 'Ich habe gestern eine Pizza gegessen.', '我昨天吃了一个披萨。', [
    ['right', 'Gestern habe ich eine Pizza gegessen.'],
    ['right', 'Ich aß gestern eine Pizza.'],
    ['near', 'Ich habe gestern eine Pizza essen.', 'gegessen'],
    ['near', 'Ich gestern eine Pizza gegessen.', 'habe'],
    ['near', 'Gestern ich habe eine Pizza gegessen.', '第二位'],
  ]);
  read('krank', 'Ich bleibe zu Hause, weil ich krank bin.', '我待在家里，因为我病了。', [
    ['right', 'Weil ich krank bin, bleibe ich zu Hause.'],
    ['near', 'Ich bleibe zu Hause, weil ich bin krank.', '最后'],
    ['near', 'Weil ich krank bin, ich bleibe zu Hause.', '先说动词'],
    ['ask', 'Ich bleibe zu Hause, denn ich bin krank.', 'weil'],
  ], { conj: 'weil' });
  read('besuchen', 'Am Wochenende besuche ich meine Eltern.', '周末我去看父母。', [
    ['near', 'Am Wochenende ich besuche meine Eltern.', '第二位'],
    ['near', 'Ich besuche am Wochenende meine Eltern.', 'Am Wochenende'],
  ], { front: 'Am Wochenende' });
  read('groß', 'Er hat einen großen Hund.', '他有一条大狗。', [
    ['near', 'Er hat einen große Hund.', 'großen'],
    ['near', 'Er hat ein großer Hund.', 'einen großen Hund'],
  ]);
  read('anrufen', 'Ich rufe dich morgen an.', '我明天给你打电话。', [
    ['right', 'Morgen rufe ich dich an.'],
    ['near', 'Ich rufe dich morgen.', '句末'],
    ['near', 'Ich anrufe dich morgen.', 'rufe … an'],
    ['near', 'Ich rufe dir morgen an.', 'dich'],
  ]);
  read('helfen', 'Kannst du mir helfen?', '你能帮我吗？', [
    ['right', 'Kannst du mir bitte helfen?'],
    ['near', 'Kannst du mich helfen?', 'mir'],
    ['ask', 'Können Sie mir helfen?'],
  ]);
  read('Kind', 'Die Kinder spielen im Garten.', '孩子们在花园里玩。', [
    ['near', 'Die Kinder spielen in den Garten.', 'im Garten'],
    ['near', 'Die Kind spielen im Garten.', 'Kinder'],
    ['near', 'Die Kinder spielt im Garten.', 'spielen'],
  ]);
  read('warten', 'Wir warten auf den Zug.', '我们在等火车。', [
    ['near', 'Wir warten auf dem Zug.', 'auf den Zug'],
    ['ask', 'Wir warten für den Zug.'],
  ]);
  read('Name', 'Ich habe deinen Namen vergessen.', '我忘了你的名字。', [['near', 'Ich habe deinen Name vergessen.', 'Namen']]);
  read('Arzt', 'Er ist Arzt.', '他是医生。', [['near', 'Er ist ein Arzt.', '不用冠词']]);
  read('Tisch', 'Der Tisch ist zu klein.', '桌子太小了。', [['near', 'Das Tisch ist zu klein.', 'der Tisch']]);
  read('freuen', 'Ich freue mich auf den Urlaub.', '我盼着度假。', [['near', 'Ich freue auf den Urlaub.', 'mich']]);
  read('schwimmen', 'Ich kann nicht schwimmen.', '我不会游泳。', [
    ['near', 'Ich kann nicht zu schwimmen.', '不带 zu'],
    ['near', 'Ich nicht kann schwimmen.', '第二位'],
  ]);
  read('Apfel', 'Ich esse jeden Tag einen Apfel.', '我每天吃一个苹果。', [
    ['right', 'Jeden Tag esse ich einen Apfel.'],
    ['near', 'Ich esse jeden Tag ein Apfel.', 'einen Apfel'],
  ]);

  it('takes the other ways of saying it that mean the same', () => {
    const ok = (de: string, answer: string, zh: string, input: string) => expect(readSentence(input, { answer, zh, w: word(de) }).read, input).toBe('right');
    ok('bedienen', 'Der Kellner bediente uns freundlich.', '服务员热情地招待了我们。', 'Der Kellner hat uns freundlich bedient.');
    ok('lesen', 'Lies bitte den Satz.', '请读这个句子。', 'Lesen Sie bitte diesen Satz.');
    ok('unterstützen', 'Mein Vater wird mich finanziell unterstützen.', '我父亲会在经济上支持我。', 'Mein Vater unterstützt mich finanziell.');
  });

  it('every example of the list is right as it stands', () => {
    const rng = makeRng(11);
    let n = 0;
    for (const w of WORDS)
      for (const l of EXAMPLES[w.id] ?? []) {
        if (rng() > 0.04) continue;
        const p = parse(l);
        const answer = p ? (p.before + p.blank + p.after).replace(/\s+/g, ' ').trim() : '';
        if (!p?.zh) continue;
        n++;
        expect(readSentence(answer, { answer, zh: p.zh }).read, answer).toBe('right');
      }
    expect(n).toBeGreaterThan(500);
  });
});

describe('the same thing said another way', () => {
  it('Präteritum and Perfekt, the future and the present, du / ihr / Sie in a request', () => {
    expect(sameSay('Er sah sich die Daten an.', '他查看了这些数据。')).toContain('Er hat sich die Daten angesehen.');
    expect(sameSay('Wir sind gestern nach Köln gefahren.', '')).toContain('Wir fuhren gestern nach Köln.');
    expect(sameSay('Ich werde mich bald bei dir melden.', '')).toContain('Ich melde mich bald bei dir.');
    expect(sameSay('Füllen Sie bitte das Formular aus.', '请填写这张表格。')).toEqual(expect.arrayContaining(['Füll bitte das Formular aus.', 'Füllt bitte das Formular aus.']));
  });
  it('not a state, and not what no request is', () => {
    expect(sameSay('Das Geschäft ist geschlossen.', '')).toEqual([]);
    expect(sameSay('Ich habe Hunger.', '')).toEqual([]);
  });
});

describe('the imperative', () => {
  const say = (v: string, whom: 'du' | 'ihr' | 'Sie') => {
    const i = imperative(v, whom);
    return i && [i.forms[0], i.particle].filter(Boolean).join(' … ');
  };
  it('du', () => {
    for (const [v, f] of [['machen', 'mach'], ['kommen', 'komm'], ['geben', 'gib'], ['lesen', 'lies'], ['nehmen', 'nimm'], ['essen', 'iss'], ['fahren', 'fahr'], ['laufen', 'lauf'], ['warten', 'warte'], ['öffnen', 'öffne'], ['lernen', 'lern'], ['anrufen', 'ruf … an'], ['einladen', 'lade … ein'], ['sein', 'sei'], ['haben', 'hab'], ['treten', 'tritt'], ['entschuldigen', 'entschuldige'], ['zeigen', 'zeig']])
      expect(say(v, 'du'), v).toBe(f);
    expect(imperative('bringen', 'du')!.forms).toEqual(['bring', 'bringe']);
    expect(imperative('können', 'du')).toBeNull();
  });
  it('ihr and Sie', () => {
    expect(say('lesen', 'ihr')).toBe('lest');
    expect(say('aufstehen', 'ihr')).toBe('steht … auf');
    expect(say('ausfüllen', 'Sie')).toBe('füllen … aus');
    expect(say('sein', 'Sie')).toBe('seien');
  });
});

describe('the participle of every verb', () => {
  it('regular ones by their stem, the others from the list', () => {
    for (const [v, f] of [['machen', 'gemacht'], ['einkaufen', 'eingekauft'], ['arbeiten', 'gearbeitet'], ['bestellen', 'bestellt'], ['reparieren', 'repariert'], ['anrufen', 'angerufen'], ['verstehen', 'verstanden'], ['umziehen', 'umgezogen']]) expect(ppOf(v), v).toBe(f);
  });
});
