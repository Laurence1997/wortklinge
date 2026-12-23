// 1.0.110: the past forms the game asks are the word list's own three forms (data/wortschatz/wortschatz.tsv, 动词三形).
import { describe, expect, it } from 'vitest';
import tsv from '../data/wortschatz/wortschatz.tsv?raw';
import { WORDS } from '../src/data/words';
import { CONJ, askable } from '../src/data/verbs';
import { pastOf, secondPast, weakPraet } from '../src/data/past';
import { PERFEKT } from '../src/data/perfekt';
import { STRONG_VERBS } from '../src/data/grammar/strongVerbs';
import { praetForms, praetFull, praetTask, strongOf } from '../src/core/gram/praet';
import { ablautTask, floorsOf } from '../src/core/gram/dungeons';
import { findUse } from '../src/core/journal';
import { sentenceShape } from '../src/core/aiPractice';
import { makeRng } from '../src/core/rng';
import { newGame } from '../src/core/state';

const rows = tsv.split('\n').map((l) => l.split('\t'));
const col = (name: string) => rows[0].indexOf(name);
/** infinitive → [er present, er Präteritum, 'hat/ist participle'] */
const LIST = new Map(rows.slice(1).filter((r) => r[col('动词三形')]).map((r) => [r[col('原形')], r[col('动词三形')].split(' · ')]));
const verbs = WORDS.filter((w) => w.pos === 'v');
const verb = (de: string) => verbs.find((w) => w.de === de)!;
const game = (level: number) => Object.assign(newGame('T', 'student'), { level });

describe('past forms = the word list', () => {
  it('has three forms for every verb, and the game asks exactly its Präteritum', () => {
    const off = verbs.filter((w) => praetFull(w.de, 'er') !== LIST.get(w.de)?.[1]).map((w) => `${w.de}: ${praetFull(w.de, 'er')} / ${LIST.get(w.de)?.[1]}`);
    expect(off).toEqual([]);
  });

  it('irregular verbs keep the list auxiliary and participle', () => {
    const off = verbs.filter((w) => {
      const p = pastOf(w.de);
      return p?.pp && `${p.aux!.join('/')} ${p.pp}` !== LIST.get(w.de)![2];
    });
    expect(off.map((w) => w.de)).toEqual([]);
  });

  it('the Perfekt sentences use an auxiliary and the participle the list gives', () => {
    const off = verbs.filter((w) => {
      const e = PERFEKT[w.de];
      const [aux, pp] = LIST.get(w.de)![2].split(' ');
      return e && !(aux.split('/').includes(e.aux === 'sein' ? 'ist' : 'hat') && (e.pp === pp || e.pp === secondPast(w.de)?.pp));
    });
    expect(off.map((w) => `${w.de} ${PERFEKT[w.de].aux} ${PERFEKT[w.de].pp}`)).toEqual([]);
  });

  it('the strong verb table agrees with the list (its two exceptions are regular in the list)', () => {
    const off = STRONG_VERBS.filter((v) => LIST.has(v.inf)).filter((v) => {
      const [, praet, perf] = LIST.get(v.inf)!;
      const aux = v.aux.split('/').map((a) => (a === 'haben' ? 'hat' : 'ist')).sort().join('/');
      return praet !== v.praet || perf.split(' ')[1] !== v.pp || perf.split(' ')[0].split('/').sort().join('/') !== aux;
    });
    expect(off.map((v) => v.inf).sort()).toEqual(['erschrecken', 'senden']);
  });

  it('regular -ete only where it cannot be said otherwise', () => {
    expect(['stimmen', 'trennen', 'lernen', 'filmen', 'wohnen', 'sammeln', 'feiern'].map(weakPraet)).toEqual(['stimmte', 'trennte', 'lernte', 'filmte', 'wohnte', 'sammelte', 'feierte']);
    expect(['arbeiten', 'reden', 'rechnen', 'zeichnen', 'öffnen', 'atmen', 'regnen', 'trocknen'].map(weakPraet)).toEqual(['arbeitete', 'redete', 'rechnete', 'zeichnete', 'öffnete', 'atmete', 'regnete', 'trocknete']);
  });

  it('look-alikes are not strong', () => {
    for (const de of ['vorbereiten', 'bereiten', 'verhängen', 'heiraten', 'begleiten', 'beantragen', 'schalten', 'veranstalten', 'kriechen', 'schreiten', 'erschrecken']) expect(strongOf(de), de).toBeNull();
    expect(strongOf('verstehen')?.v.inf).toBe('stehen');
    expect(strongOf('missverstehen')?.v.inf).toBe('stehen');
    expect(praetFull('aufhängen', 'er')).toBe('hängte auf');
    expect(praetFull('wiederherstellen', 'er')).toBe('stellte wieder her');
  });
});

describe('questions about the past', () => {
  it('counts the second right form', () => {
    expect(praetForms('senden', 'er')).toEqual(['sendete', 'sandte']);
    expect(praetForms('anwenden', 'er')).toEqual(['wendete an', 'wandte an']);
    expect(praetForms('finden', 'du')).toEqual(['fandst', 'fandest']);
    expect(praetForms('lesen', 'du')).toEqual(['last', 'lasest']);
    expect(praetForms('machen', 'du')).toEqual(['machtest']);
  });

  it('the note names the verb itself, not a rule that does not fit', () => {
    const rule = (de: string) => praetTask(verb(de), makeRng(1))!.rule;
    expect(rule('aufstehen')).toContain('stand auf');
    expect(rule('aufstehen')).toContain('跟 stehen 一样变');
    expect(rule('verstehen')).toContain('verstand');
    expect(rule('bringen')).toContain('混合变化');
    expect(rule('öffnen')).toContain('öffnete');
  });

  it('变音秘境 asks a prefixed verb with its own participle and auxiliary', () => {
    const s = game(60);
    const pp = (de: string) => [0, 1, 2].map((i) => ablautTask(s, verb(de), strongOf(de)!.v.group, makeRng(1), i)!).find((t) => /完成时/.test(t.prompt))!;
    expect(pp('verstehen').answer).toBe('hat verstanden');
    expect(pp('bekommen').answer).toBe('hat bekommen');
    expect(pp('entstehen').answer).toBe('ist entstanden');
    expect(pp('verbrennen').alts).toEqual(['ist verbrannt']);
    expect(pp('gelingen').focus).toBe('es ___ (gelingen)');
  });

  it('every question on the dungeon floors gives the list forms', () => {
    const s = game(100);
    for (const f of floorsOf('ablaut', s)) {
      for (const id of f.words) {
        const w = verbs.find((x) => x.id === id)!;
        const [er, praet, perf] = LIST.get(w.de)!;
        for (let i = 0; i < 3; i++) {
          const t = ablautTask(s, w, f.id, makeRng(i), i)!;
          const all = [t.answer, ...(t.alts ?? [])];
          if (/完成时/.test(t.prompt)) expect(all.sort(), w.de).toEqual(perf.split(' ')[0].split('/').map((a) => `${a} ${perf.split(' ')[1]}`).sort());
          else if (/的现在时/.test(t.prompt) && /^(er|es) /.test(t.focus)) expect(all, w.de).toContain(er);
          else if (f.id === 'praet' && /^(ich|er|es) /.test(t.focus)) expect(all, w.de).toContain(praet);
        }
      }
    }
  });

  it('never asks ich regne, du geschiehst', () => {
    expect(askable('regnen', ['ich', 'du', 'er', 'wir'])).toEqual(['er']);
    expect(askable('geschehen', ['ich', 'du', 'er', 'wir', 'sie'])).toEqual(['er', 'sie']);
    expect(askable('machen', ['ich', 'du'])).toEqual(['ich', 'du']);
    for (let i = 0; i < 30; i++) expect(praetTask(verb('passieren'), makeRng(i))!.focus).toMatch(/^(es|sie) ___/);
    for (const w of verbs) for (const p of askable(w.de, ['ich', 'du'])) if (p === 'er') expect(CONJ[w.de], w.de).toBeTruthy();
  });
});

describe('a verb used in free writing is found in its past', () => {
  it.each([
    ['rechnen', 'Er rechnete damit.'], ['öffnen', 'Sie öffnete die Tür.'], ['verstehen', 'Ich verstand nichts.'], ['aufhängen', 'Er hängte das Bild auf.'],
    ['anhängen', 'Er hängte die Datei an.'], ['senden', 'Sie sandte mir einen Brief.'], ['wiederherstellen', 'Die Polizei hat die Ruhe wiederhergestellt.'],
    ['schreiten', 'Sie schritt langsam durch den Saal.'], ['reißen', 'Das Seil riss plötzlich.'], ['ernten', 'Wir haben Äpfel geerntet.'],
  ])('%s: %s', (de, text) => expect(findUse(text, verb(de))).not.toBeNull());

  it('does not take a look-alike', () => {
    expect(findUse('Er ritt nach Hause.', verb('bereiten'))).toBeNull();
    expect(findUse('Das Bild hing an der Wand.', verb('aufhängen'))).toBeNull();
  });

  it('a sentence whose only verb is such a past form is a sentence', () => {
    for (const t of ['Der Lehrer verstand meine Frage.', 'Das Seil riss am Abend.', 'Der Zug fuhr langsam ab.']) expect(sentenceShape(t, 3), t).toBeNull();
  });
});
