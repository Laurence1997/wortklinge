// 1.0.109: the ink storm (墨水风暴) and the case chain teach the right case forms. Before: mit der USA, den Student, den Herr,
// and «sich freuen» judged wrong for the verb the game itself writes «sich freuen».
import { describe, expect, it } from 'vitest';
import { datPlural, gradeStorm, stormForms } from '../src/core/storm';
import { chainForms } from '../src/core/combat';
import { genderOf, objForms, posTag, WORDS } from '../src/data/words';
import type { Word } from '../src/core/types';

const word = (de: string, art?: Word['art']) => {
  const w = WORDS.find((x) => x.de === de && (!art || x.art === art));
  if (!w) throw new Error(`not a word of the game: ${de}`);
  return w;
};
const forms = (level: number, de: string) => stormForms(level, word(de), true).map((f) => f.answer);

describe('只有复数的词', () => {
  it('die USA, die Alpen, die Philippinen, die Spaghetti: plural, so mit den …', () => {
    for (const de of ['USA', 'Alpen', 'Philippinen', 'Spaghetti']) {
      expect(genderOf(word(de)), de).toBe('pl');
      expect(forms(60, de).slice(0, 2), de).toEqual([`die ${de}`, `den ${de}`]);
      expect(chainForms(word(de)), de).toBeNull();
    }
  });

  it('no place is asked with kein (Ich habe keine Schweiz)', () => {
    for (const w of WORDS.filter((x) => x.pos === 'name' && x.art))
      for (const lv of [10, 21, 60, 150]) expect(stormForms(lv, w, true).some((f) => /^kein/.test(f.answer)), w.de).toBe(false);
  });

  it('the dative -n comes after -e, -el, -er only', () => {
    expect(['Leute', 'Kinder', 'Vögel', 'Eltern', 'Autos', 'USA', 'Spaghetti'].map(datPlural)).toEqual(['Leuten', 'Kindern', 'Vögeln', 'Eltern', 'Autos', 'USA', 'Spaghetti']);
  });
});

describe('会变的阳性名词 (den Studenten)', () => {
  it('the storm asks for the changed noun and says so in the label', () => {
    for (const [de, want] of [['Student', 'den Studenten'], ['Name', 'den Namen'], ['Herr', 'den Herrn'], ['Junge', 'den Jungen'], ['Mensch', 'den Menschen'], ['Bekannte', 'den Bekannten'], ['Glaube', 'den Glauben']]) {
      const w = word(de, 'der'), fs = stormForms(60, w, true), i = fs.findIndex((f) => f.label.startsWith('Ich suche'));
      expect(fs[i].answer).toBe(want);
      expect(fs[i].label).toBe('Ich suche ___（第四格，名词也变）');
      const input = (x: string) => fs.map((f, j) => (j === i ? x : f.answer)).join('|');
      expect(gradeStorm(w, fs, input(want)).all, de).toBe(true);
      expect(gradeStorm(w, fs, input(`den ${de}`)).all, de).toBe(false);
    }
    expect(forms(60, 'Glaube')).toContain('dem Glauben');
  });

  it('strong nouns with the same kind of plural stay', () => {
    for (const de of ['Motor', 'See', 'Schmerz', 'Staat', 'Professor', 'Doktor', 'Muskel', 'Vetter']) expect(objForms(word(de, 'der')), de).toEqual([de]);
    for (const w of WORDS.filter((x) => x.art === 'der' && /(or|el)$/.test(x.de))) expect(objForms(w), w.de).toEqual([w.de]);
    const label = stormForms(60, word('Motor'), true).find((f) => f.label.startsWith('Ich suche'))!.label;
    expect(label).toBe('Ich suche ___（第四格）');
  });

  it('where German has both, both count', () => {
    const w = word('Spatz'), fs = stormForms(60, w, true);
    for (const x of ['den Spatz', 'den Spatzen']) expect(gradeStorm(w, fs, `der Spatz|die Spatzen|${x}`).all, x).toBe(true);
  });

  it('no form the storm asks for is a bare weak noun behind den / dem / keinen', () => {
    for (const w of WORDS.filter((x) => x.art === 'der' && !objForms(x).includes(x.de)))
      for (const lv of [10, 21, 60]) for (const f of stormForms(lv, w, true)) expect(['den', 'dem', 'keinen'].map((a) => `${a} ${w.de}`), w.de).not.toContain(f.answer);
  });

  it('格位连锁 leaves out every noun that changes itself', () => {
    for (const de of ['Kollege', 'Herr', 'Mensch', 'Bär', 'Herz', 'Vorsitzende']) expect(chainForms(word(de)), de).toBeNull();
    expect(chainForms(word('Staat'))?.dat).toBe('dem Staat');
  });
});

describe('带 sich 的动词', () => {
  it('counts with and without sich, and shows what the word card shows', () => {
    const w = word('aufregen'), fs = stormForms(60, w, true);
    expect(fs.map((f) => f.answer)).toEqual(['sich aufregen', 'regt sich auf', 'hat sich aufgeregt']);
    expect(gradeStorm(w, fs, 'sich aufregen|regt sich auf|hat sich aufgeregt').all).toBe(true);
    expect(gradeStorm(w, fs, 'aufregen|regt auf|hat aufgeregt').all).toBe(true);
    expect(gradeStorm(w, fs, 'aufregen|aufregt sich|hat aufgeregt').n).toBe(1);
    const t = word('treffen');
    expect(stormForms(60, t, true).map((f) => f.answer)).toEqual(['treffen', 'trifft', 'hat getroffen']);
    expect(gradeStorm(t, stormForms(60, t, true), 'sich treffen|trifft sich|hat sich getroffen').all).toBe(true);
  });

  it('every answer the storm shows counts as right', () => {
    for (const w of WORDS) for (const lv of [10, 60]) { const fs = stormForms(lv, w, true); expect(gradeStorm(w, fs, fs.map((f) => f.answer).join('|')).all, w.de).toBe(true); }
  });
});

describe('名字的词性标签', () => {
  it('Jura and Aids are not called places', () => {
    expect(['Jura', 'Aids', 'Franken', 'Berlin', 'Schweiz', 'Latein'].map((de) => posTag(word(de)))).toEqual(['名词·不带冠词', '名词·不带冠词', '地名·不带冠词', '地名·不带冠词', '地名·带冠词', '语言名·不带冠词']);
  });
});
