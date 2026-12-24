// 1.0.110: the case of a slot is read from the whole sentence (das Ende der Geschichte is no dative, von den Bäumen no
// accusative), and the star trials ask the battle's proofread questions.
import { describe, expect, it } from 'vitest';
import { WORDS, genderOf, objForms } from '../src/data/words';
import { CONJ } from '../src/data/verbs';
import { EXAMPLES, GEN_PREPS, caseClozes, clozeWhy, genitiveSlot, parse, pluralSlot, slotArticle, slotCase } from '../src/core/cloze';
import { nounHint } from '../src/core/reviewCloze';
import { allLineTasks } from '../src/core/gram/lines';
import { gradeGram } from '../src/core/gram/task';
import { STAR_IDS, STAR_TRIAL, starPool, starTrial } from '../src/core/stars';
import { makeRng } from '../src/core/rng';
import { newGame } from '../src/core/state';
import type { Word } from '../src/core/types';

const noun = (de: string): Word => WORDS.find((w) => w.pos === 'n' && w.de === de)!;
const at = (line: string) => parse(`${line}|x`)!;
const caseAt = (de: string, line: string) => slotCase(noun(de), at(line));

describe('the case of a slot', () => {
  it('tells the genitive from the dative in front of a feminine noun', () => {
    expect(caseAt('Geschichte', 'Ich kenne das Ende {der Geschichte} nicht.')).toBe('gen');
    expect(caseAt('Krankheit', 'Wegen {einer Krankheit} konnte sie nicht studieren.')).toBe('gen');
    expect(caseAt('Bestechung', 'Sie wurde {der Bestechung} angeklagt.')).toBe('gen');
    expect(caseAt('Küche', 'Mama kocht in {der Küche}.')).toBe('dat');
    expect(caseAt('Party', 'Auf {der Party} treffen wir viele Freunde.')).toBe('dat');
    expect(caseAt('Propaganda', 'Glaubt {der Propaganda} nicht!')).toBe('dat');
    expect(caseAt('Rezeption', 'Wir gaben den Schlüssel {der Rezeption} zurück.')).toBe('dat');
    expect(genitiveSlot('Ich möchte dieses Lied ', ' widmen.')).toBe(false);
    expect(genitiveSlot('Ich möchte das Ende ', ' sehen.')).toBe(true);
  });

  it('knows den before a plural is a dative, not the accusative', () => {
    expect(caseAt('Baum', 'Im Herbst fallen die Blätter von {den Bäumen}.')).toBe('dat');
    expect(caseAt('Löwe', 'Die Kinder standen vor dem Käfig mit {den Löwen}.')).toBe('dat');
    expect(caseAt('Student', 'Ich kenne {den Studenten} gut.')).toBe('acc');
    expect(caseAt('Verbraucher', 'Die Mehrheit {der Verbraucher} ist dagegen.')).toBe('gen');
    expect(caseAt('Verbraucher', 'Heute zahlt {der Verbraucher} mehr.')).toBe('nom');
  });

  it('tells one from many where the letters are the same (1.0.111)', () => {
    const many = (de: string, line: string) => pluralSlot(noun(de), at(line));
    const one: Array<[string, string]> = [
      ['Kollege', 'Ich frage {meinen Kollegen}.'],
      ['Kunde', 'Das Paket ist beim {Kunden}.'],
      ['Kunde', 'Ich habe {dem Kunden} geschrieben.'],
      ['Mensch', 'Ich bin zu {einem besseren Menschen} geworden.'],
      ['Wille', 'Ich kann mich beim besten {Willen} nicht erinnern.'],
      ['Heide', 'Er bezeichnet sich selbst als {Heiden}.'],
      ['Koffer', 'Sie half mir, {meinen Koffer} zu packen.'],
      ['Lehrer', '{Der Lehrer} ist krank.'],
      ['Verletzte', 'Bitte helfen Sie {dem Verletzten}!'],
      ['Verletzte', 'Bitte helfen Sie {der Verletzten}!'],
      ['Vorsitzende', 'Sie wurde zur {Vorsitzenden} ernannt.'],
      ['Vorsitzende', '{Die Vorsitzende} spricht.'],
      ['Vorgesetzte', 'Ich spreche mit {meinem Vorgesetzten}.'],
      ['Streik', 'Die Geschäfte waren wegen {des Streiks} geschlossen.'],
      ['Team', 'Ich bin der Leiter {dieses Teams}.'],
    ];
    const more: Array<[string, string]> = [
      ['Kollege', 'Viele {Kollegen} sind krank.'],
      ['Kollege', '{Die Kollegen} sind krank.'],
      ['Kollege', 'Wie verstehst du dich mit {deinen Kollegen}?'],
      ['Student', 'Einer {der Studenten} ist nicht gekommen.'],
      ['Terrorist', 'Ich fürchte mich nicht vor {den Terroristen}.'],
      ['Kamerad', 'Er wollte {seinen Kameraden} nie helfen.'],
      ['Lehrer', '{Die Lehrer} streiken.'],
      ['Teller', 'Es sind {keine sauberen Teller} da.'],
      ['Verletzte', 'Es gab {viele Verletzte}.'],
      ['Verletzte', 'Es gab Tote und {Verletzte}.'],
      ['Angehörige', 'Sie suchten nach {ihren vermissten Angehörigen}.'],
      ['Polizeibeamte', 'Vor der Tür stehen {zwei Polizeibeamte}.'],
      ['Risiko', 'Ich kenne {die Risikos}.'],
    ];
    for (const [de, line] of one) expect(many(de, line), line).toBe(false);
    for (const [de, line] of more) expect(many(de, line), line).toBe(true);
    // The hint under a review gap says so.
    expect(nounHint(noun('Kollege'), 'einen Kollegen', 'Ich frage ___.')).not.toContain('复数');
    expect(nounHint(noun('Kollege'), 'deinen Kollegen', 'Wie verstehst du dich mit ___?')).toContain('复数');
  });

  it('gives the battle no stance from a genitive or a plural slot it would name wrongly', () => {
    for (const w of WORDS) {
      if (!w.art || w.plOnly) continue;
      const ps = (EXAMPLES[w.id] ?? []).map(parse).filter((p) => !!p);
      ps.forEach((p, i) => {
        const a = slotArticle(w, i);
        if (!a) return;
        const c = slotCase(w, p!);
        expect(c, `${w.de}: ${p!.before}{${p!.blank}}${p!.after}`).not.toBe('gen');
        if (/^k?(ein)?en$|^den$/.test(a)) expect([w.de, ...objForms(w)], `${w.de}: ${p!.blank}`).toContain(p!.blank.split(' ').pop());
      });
    }
  });

  it('never asks a genitive as a dative', () => {
    const bad = WORDS.flatMap((w) => caseClozes(w, 'dat')).filter((c) => genitiveSlot(c.shown.split('___')[0], c.shown.split('___')[1]) && /^(der|einer|keiner)$/i.test(c.answer));
    expect(bad).toEqual([]);
    const prep = WORDS.flatMap((w) => caseClozes(w, 'dat')).filter((c) => GEN_PREPS.has(c.shown.split('___')[0].trim().split(/\s+/).pop()!.toLowerCase()) && /er$/i.test(c.answer));
    expect(prep).toEqual([]);
  });

  it('names the reason the sentence gives', () => {
    const why = (de: string, line: string, input: string) => {
      const p = at(line);
      return clozeWhy(p.blank, noun(de), input, `${p.before}___${p.after}`)[0];
    };
    expect(why('Techniker', 'Wir warten auf {den Techniker}.', 'dem Techniker')).toContain('auf 后面');
    expect(why('Tisch', 'Wir haben {einen Tisch} für vier Personen.', 'ein Tisch')).toContain('直接宾语');
    expect(why('Geschichte', 'Ich kenne das Ende {der Geschichte} nicht.', 'die Geschichte')).toContain('第二格');
    expect(why('Krise', 'Während {der Krise} war alles zu.', 'die Krise')).toContain('während 后面用第二格');
    expect(why('Film', 'Was für {einen Film} möchtest du sehen?', 'ein Film')).toContain('直接宾语');
  });

  it('every example slot has an article of its own noun (no «einen Virus», no «der Vegetarier ist»)', () => {
    const ok = { m: /^(der|den|dem|des|(k|m|d|s)?ein(en|em|es)?|(ihr|unser|euer|eur)(en|em|es)?)$/, f: /^(die|der|(k|m|d|s)?ein(e|er)|(ihr|unser|eur)(e|er))$/, n: /^(das|dem|des|(k|m|d|s)?ein(em|es)?|(ihr|unser|euer|eur)(em|es)?)$/ };
    const off: string[] = [];
    for (const w of WORDS) {
      const g = genderOf(w);
      if (!g || g === 'pl' || w.pl === w.de) continue;
      for (const p of (EXAMPLES[w.id] ?? []).map(parse)) {
        const t = p?.blank.split(' ') ?? [];
        if (!p || t.length < 2 || t[t.length - 1] !== w.de || t.includes('bisschen') || !/^(d(er|ie|as|en|em|es)|([kmds]?ein|ihr|unser|eur|euer)(e|en|em|er|es)?)$/i.test(t[0])) continue;
        if (!ok[g].test(t[0].toLowerCase())) off.push(`${w.art} ${w.de}: ${p.blank}`);
      }
    }
    expect(off).toEqual([]);
  });
});

describe('answers that are just as right', () => {
  const task = (sys: 'twoway' | 'relative' | 'genitive', full: RegExp) => WORDS.flatMap((w) => allLineTasks(w, sys)).find((t) => full.test(t.full!))!;
  it('counts the other article of the same case, and says which one the sentence has', () => {
    const t = task('twoway', /^Das Essen steht auf dem Tisch\.$/);
    expect(gradeGram(t, 'einem')).toMatchObject({ ok: true, notes: [t.full, '格对了。这句原来用的是 dem。'] });
    expect(gradeGram(t, 'dem').notes).toEqual([t.full]);
    expect(gradeGram(t, 'den').ok).toBe(false);
  });
  it('not where it would be no German (in den Bergen, in der Nähe, in der Schweiz)', () => {
    for (const re of [/in den Bergen/, /in der Nähe/, /in der Schweiz/]) expect(task('twoway', re).alts).toBeUndefined();
  });
  it('welcher counts for the relative der', () => {
    const t = WORDS.flatMap((w) => allLineTasks(w, 'relative')).find((x) => x.answer === 'der')!;
    expect(gradeGram(t, 'welcher').ok).toBe(true);
    expect(gradeGram(t, 'welche').ok).toBe(false);
  });
});

describe('star trials', () => {
  const s = Object.assign(newGame('T', 'student'), { level: 150 });
  for (const w of WORDS) s.words[w.id] = { stage: 3 } as never;

  it.each(STAR_IDS)('%s has enough questions, and its own answer is right', (id) => {
    const rng = makeRng(5);
    const pool = starPool(s, id, rng);
    expect(pool.length).toBeGreaterThanOrEqual(STAR_TRIAL.n);
    for (const t of pool) {
      expect(gradeGram(t, t.answer).ok, `${t.focus} ${t.answer}`).toBe(true);
      expect(t.answer.trim(), t.focus).not.toMatch(/^-?$/);
    }
    expect(starTrial(s, id, rng)).toHaveLength(STAR_TRIAL.n);
  });

  it('asks no plural of a word that has none, and no ich / du of a verb only things do', () => {
    const rng = makeRng(6);
    const pl = starPool(s, 'plural', rng);
    expect(pl.filter((t) => !t.answer || t.answer === '-')).toEqual([]);
    const conj = [...starPool(s, 'present', rng), ...starPool(s, 'irregular', rng)];
    expect(conj.filter((t) => /ich|du/.test(t.prompt.split('：')[1]) && /（(regnen|schneien|geschehen|passieren|gelingen)）/.test(t.prompt))).toEqual([]);
    expect(conj.every((t) => !!CONJ[/（([^）]+)）/.exec(t.prompt)![1]])).toBe(true);
  });
});
