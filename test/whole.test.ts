// 终结技写句子 (1.0.115): which sentence is asked for, what is given with it, how it is read, and what a slip costs.
import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { cuesOf } from '../src/core/cues';
import { countKind, nextKinds, pickWhole, type WholeCtx, type WholeKind } from '../src/core/whole';
import { aiTask, byAi, byPlayer, isWritten, readAnswer, readNotes, synonymIn, type AiSays } from '../src/core/written';
import { gradeQuestion, hintOf, makeQuestion, resolveTurn, startBattle, type Question } from '../src/core/combat';
import { makeRng } from '../src/core/rng';
import { askLine, doneLine } from '../src/ui/battleLine';
import { WORDS } from '../src/data/words';

const word = (de: string) => WORDS.find((w) => w.de === de)!;
const met = { stage: 3, due: 9e15, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never;
const player = (level: number) => {
  const s = newGame('T', 'student');
  s.level = level;
  s.flags.b2Met = 'rewrite';
  s.flags.rwMet = 'front,modal';
  return s;
};

describe('关键词: a sentence as dictionary words', () => {
  const cues = (s: string) => cuesOf(s).cues.map((c) => c.de).join(' · ');
  it('nouns with their article, verbs in the infinitive and last', () => {
    expect(cues('Ich fahre jeden Tag mit dem Bus zur Arbeit.')).toBe('jeder · der Tag · mit · der Bus · zu · die Arbeit · fahren');
    expect(cues('Kannst du mich morgen anrufen?')).toBe('morgen · anrufen · können');
    expect(cues('Nimm bitte den Schlüssel mit!')).toBe('bitte · der Schlüssel · mitnehmen');
    expect(cues('Meine ältere Schwester wohnt in Berlin.')).toBe('alt · die Schwester · in · Berlin · wohnen');
    expect(cues('Er freut sich auf den Urlaub, weil er müde ist.')).toBe('auf · der Urlaub · sich freuen · weil · müde · sein');
    expect(cues('Hohe Preise stören mich.')).toBe('hoch · die Preise · stören');
    expect(cues('Qualitativ hochwertiges Obst ist teuer.')).toBe('qualitativ · hochwertig · das Obst · teuer · sein');
  });
  it('the tense the Chinese does not tell', () => {
    const zh = (de: string) => cuesOf(de).tenseZh;
    expect(zh('Ich habe gestern eine Pizza gegessen.')).toBe('用完成时');
    expect(zh('Die Kinder spielten im Garten.')).toBe('用过去式');
    expect(zh('In unserer Straße wird ein neues Haus gebaut.')).toBe('用被动');
    expect(zh('In unserer Straße wurde ein neues Haus gebaut.')).toBe('用被动的过去式');
    expect(zh('Ich spiele im Garten.')).toBeUndefined();
    // Two clauses, two tenses: which half is meant is said too, in words that hold when the player turns them round.
    expect(zh('Die Untersuchung ergab, dass der Mann an einem Herzinfarkt gestorben war.')).toBe('主句用过去式，从句用过去完成时');
    expect(zh('Nachdem wir gegessen hatten, gingen wir spazieren.')).toBe('主句用过去式，从句用过去完成时');
    expect(zh('Ich glaube, dass er schon gegangen ist.')).toBe('从句用完成时');
    expect(zh('Wir haben lange gewartet, aber der Bus ist nicht gekommen.')).toBe('用完成时');
    expect(zh('Ich habe angerufen, aber niemand geht ans Telefon.')).toBe('前半句用完成时');
    expect(zh('Der Film, den wir gestern gesehen haben, ist gut.')).toBe('从句用完成时');
  });
});

describe('the sentence that is picked', () => {
  const ctx = (level: number, met: boolean, seed = 1): WholeCtx => ({ level, met: () => met, seen: () => false, rng: makeRng(seed) });
  it('5–29: short, all its words at first, later only the new ones', () => {
    const a = pickWhole(word('Bus'), 'short', ctx(8, true))!;
    expect(a.answer.split(' ').length).toBeLessThanOrEqual(6);
    expect(a.cues).toEqual(a.all);
    expect(a.cues.length).toBeGreaterThan(0);
    expect(a.cues.join()).not.toContain('Bus'); // the word asked for is the player's to know
    expect(pickWhole(word('Bus'), 'short', ctx(20, true))!.cues).toEqual([]);
    expect(pickWhole(word('Bus'), 'short', ctx(20, false))!.cues.length).toBeGreaterThan(0);
  });
  it('with a connector: only one that is open, and the sentence turns on it', () => {
    const x = pickWhole(word('müde'), 'conj', ctx(45, true))!;
    expect(x.conj).toBe('weil');
    expect(x.answer).toContain(', weil ');
    expect(pickWhole(word('müde'), 'conj', ctx(20, true))?.conj).not.toBe('weil');
  });
  it('with an opening: the sentence starts with it, and it is not the subject', () => {
    const x = pickWhole(word('arbeiten'), 'front', ctx(45, true))!;
    expect(x.answer.startsWith(`${x.front} `)).toBe(true);
    expect(x.front).toBe('Heute');
  });
  it('not one this fight has shown', () => {
    const all = new Set(Array.from({ length: 12 }, (_, i) => pickWhole(word('Bus'), 'zh', ctx(90, true, i))!.answer));
    const [first] = all;
    for (let i = 0; i < 12; i++) expect(pickWhole(word('Bus'), 'zh', { ...ctx(90, true, i), seen: (a) => a === first })!.answer).not.toBe(first);
  });
  it('the kinds take turns: the one written least comes first', () => {
    let done = '';
    const seen: WholeKind[] = [];
    for (let i = 0; i < 6; i++) (seen.push(nextKinds(done)[0]), (done = countKind(done, nextKinds(done)[0])));
    expect([...seen].sort()).toEqual(['conj', 'conj', 'front', 'front', 'zh', 'zh']);
    expect(done).toBe('2|2|2');
    expect(nextKinds('4|0|1')).toEqual(['front', 'zh', 'conj']);
  });
});

describe('how an answer is read', () => {
  const q = (answer: string, zh: string, more: Partial<NonNullable<Question['whole']>> = {}): Question => ({ type: 'sentence', prompt: '', focus: zh, answer, whole: { kind: 'zh', zh, answer, cues: [], all: [], ...more } });
  const bus = q('Ich fahre mit dem Bus zur Arbeit.', '我坐公交车去上班。');
  it('a near-synonym keeps the question open', () => {
    const x = q('Der Film beginnt um acht.', '电影八点开始。');
    expect(synonymIn(x, word('beginnen'), 'Der Film fängt um acht an.')).toBe(true);
    expect(synonymIn(x, word('beginnen'), 'Der Film beginnt um acht.')).toBe(false);
  });
  it('the player settles an open one; what the rules are sure of stays a slip', () => {
    const open = readAnswer(bus, word('Bus'), 'Ich nehme den Bus zur Arbeit.');
    expect(open.read).toBe('ask');
    expect(byPlayer(open, true)).toMatchObject({ as: 'mine' });
    expect(byPlayer(open, false)).toMatchObject({ as: 'wrong' });
    expect(byPlayer({ read: 'ask', notes: ['ich 后面是 fahre'] }, true).as).toBe('near');
  });
  it('the AI settles it: fine, a slip put right, another meaning', () => {
    const open = { read: 'ask' as const, notes: [] };
    const say = (x: Partial<AiSays>) => byAi({ ok: false, errors: [], ...x }, open);
    expect(say({ ok: true })).toMatchObject({ as: 'right' });
    expect(say({ errors: [{ bad: 'den', fix: 'dem', why: '第三格' }], better: 'Ich komme mit dem Bus.' })).toMatchObject({ as: 'near', fix: 'Ich komme mit dem Bus.' });
    expect(say({ errors: [{ bad: '', fix: '', why: '意思不对，原句说的是公交车' }], better: 'x' }).as).toBe('wrong');
    expect(say({ errors: Array.from({ length: 3 }, () => ({ bad: 'a', fix: 'b', why: 'c' })), better: 'x' }).as).toBe('wrong');
  });
  it('tells the AI what counts, in the 200 letters it reads', () => {
    const long = q('Ich fahre jeden Morgen um halb acht mit dem vollen Bus zur Arbeit in die Innenstadt.', '我每天早上七点半坐挤满人的公交车去市中心上班。', { conj: 'weil' });
    expect(aiTask(long).length).toBeLessThanOrEqual(200);
    expect(aiTask(long)).toContain('要用 weil');
    expect(aiTask(bus)).toContain(bus.answer);
  });
  it('shows our sentence when the right one was another', () => {
    expect(readNotes({ as: 'right', notes: [] }, 'Ich fahre mit dem Bus zur Arbeit', bus.answer!)).toEqual([]);
    expect(readNotes({ as: 'mine', notes: [] }, 'Ich nehme den Bus zur Arbeit.', bus.answer!)).toEqual([`原句：${bus.answer}`]);
    expect(readNotes({ as: 'wrong', notes: [] }, 'x', bus.answer!)).toEqual([`正确答案：${bus.answer}`]);
  });
  it('on the paper: the words under the Chinese, and a slip marked in the sentence put right', () => {
    const x = q(bus.answer!, bus.focus!, { tense: '用完成时', cues: ['mit', 'die Arbeit'] });
    expect(askLine(x).under).toEqual(['用完成时　关键词：mit · die Arbeit']);
    const d = doneLine(x, askLine(x), false, ['Ich fahre mit den Bus zur Arbeit.'], x.answer!);
    expect(d.parts.filter((p) => p.k === 'fix').map((p) => p.s)).toEqual(['dem']);
    expect(d.mine.filter((p) => p.k === 'bad').map((p) => p.s)).toEqual(['den']);
  });
});

describe('in a fight', () => {
  it('every word has a sentence to write at every level, and the sentence itself is right', () => {
    const rng = makeRng(4);
    for (const level of [6, 18, 26, 40, 70, 96, 140])
      for (const w of WORDS.filter((x) => x.lvl <= level && !x.digit && x.family !== 'truhe').filter(() => rng() < 0.03).slice(0, 60)) {
        const s = player(level);
        s.words[w.id] = met;
        const b = startBattle(s, w, rng);
        b.directOffer = false;
        b.ultUsed = rng() < 0.5;
        const x = makeQuestion(s, b, 'sentence', rng);
        expect(isWritten(x) || !!x.write || !!x.gram, `${level} ${w.de}: ${x.type}`).toBe(true);
        if (!isWritten(x)) continue;
        expect(gradeQuestion(s, b, x, x.answer!), `${level} ${w.de}: ${x.answer}`).toMatchObject({ ok: true, read: { as: 'right' } });
        // Before 30 a short one with its words; from 30 on nothing is filled in any more.
        if (level < 30 && x.whole) expect(['short'], x.answer).toContain(x.whole.kind);
        if (level < 15 && x.whole && !x.pattern) expect(hintOf(b, x).whisper).toBeTruthy();
      }
  });

  it('a slip hits for half and does not count as written by heart', () => {
    const go = (as: 'right' | 'near' | 'mine') => {
      const s = player(40);
      s.words[word('Bus').id] = { ...(met as object), write: 0, read: 1, stage: 1 } as never;
      let b = startBattle(s, word('Bus'), makeRng(1));
      for (let seed = 2; b.letterMon || b.pluralMon; seed++) b = startBattle(s, word('Bus'), makeRng(seed)); // a plain one
      b.intent = { ...b.intent, kind: 'wait', hits: 0 };
      b.directOffer = false;
      b.monster.hp = b.monster.maxHp = 99999;
      b.monster.lvl = 40;
      b.ultUsed = true;
      b.phase = 'der';
      b.cfx.res = 5;
      const x = makeQuestion(s, b, 'sentence', makeRng(3));
      expect(x.whole).toBeTruthy();
      x.read = { as, notes: [], fix: as === 'near' ? x.answer : undefined };
      const r = resolveTurn(s, b, 'sentence', x, x.answer!, makeRng(2));
      expect(r.correct).toBe(true);
      return { dmg: b.monster.maxHp - b.monster.hp, wrote: b.writeOk ?? 0, flawed: !!b.flawed };
    };
    const right = go('right'), near = go('near'), mine = go('mine');
    expect(right.dmg / near.dmg).toBeCloseTo(2, 1);
    expect(mine.dmg).toBe(right.dmg);
    expect([near.flawed, mine.flawed, right.flawed]).toEqual([true, false, false]);
    expect(right.wrote).toBeGreaterThan(near.wrote);
    expect(mine.wrote).toBe(near.wrote);
  });
});
