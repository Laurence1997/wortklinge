// Nothing on a question's page may be its answer (1.0.120). The fights are held against that in askOrder.test.ts; here it is
// the word list and the names of the grammar entries.
import { describe, expect, it } from 'vitest';
import { flat } from '../src/core/askOrder';
import { EXAMPLES, parse } from '../src/core/cloze';
import { gramQuestion, typedArticle } from '../src/core/combat';
import { defDe } from '../src/core/dedef';
import { GRAM_SYSTEMS } from '../src/core/gram/hook';
import { allLineTasks } from '../src/core/gram/lines';
import { CONJ } from '../src/data/verbs';
import { fullForm, hasArticleQuestion, WORDS } from '../src/data/words';
import { gramMark } from '../src/ui/gramMark';

const ART = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)$/;

describe('题面上没有答案', () => {
  it('德语释义里没有这个词会被问到的形式', () => {
    const bad: string[] = [];
    for (const w of WORDS) {
      const def = defDe(w);
      if (!def) continue;
      const said = new Set(flat(def).split(/[^a-z0-9]+/));
      const asked = [w.de, w.pl ?? '', ...(EXAMPLES[w.id] ?? []).map((x) => parse(x)?.blank ?? ''), ...Object.values(CONJ[w.de]?.forms ?? {})];
      const hit = asked.map((x) => flat(x).split(' ').filter((y) => y && !ART.test(y))).find((xs) => xs.length > 0 && xs.every((y) => said.has(y)));
      if (hit) bad.push(`${w.de}（${hit.join(' ')}）：${def}`);
    }
    expect(bad).toEqual([]);
  });

  it('中文意思里没有德语原词（sich 用「sich ~」）', () => {
    const same = new Set(['dvd', 'suv']); // the Chinese for them is the same letters
    const bad = WORDS.filter((w) => w.pos !== 'phr' && !same.has(w.id) && (w.zh.match(/[A-Za-zÄÖÜäöüß-]{2,}/g) ?? []).some((x) => flat(x) === flat(w.de)));
    expect(bad.map((w) => `${w.de}：${w.zh}`)).toEqual([]);
  });

  it('名词的空带着它的冠词，不把冠词留在空的前面', () => {
    const before = /(^|[\s„"(])(der|die|das|den|dem|des|k?ein|k?eine[nmrs]?|(mein|dein|sein|unser)(e[nmrs]?)?)\s$/i;
    const bad: string[] = [];
    for (const w of WORDS)
      for (const x of hasArticleQuestion(w) ? EXAMPLES[w.id] ?? [] : []) {
        const p = parse(x);
        // The gap starts with the noun itself, and the article right in front of it is outside. (Not in meine Berliner
        // Freunde, nor after the relative pronoun of einen Freund, der Feuerwehrmann ist.)
        const other = p && (/^ [A-ZÄÖÜ]/.test(p.after) || /, der $/.test(p.before));
        if (p && !other && before.test(p.before) && (flat(p.blank) === flat(w.de) || flat(p.blank) === flat(w.pl))) bad.push(x);
      }
    expect(bad).toEqual([]);
  });

  it('语法小标记在没答之前不写出答案', () => {
    const bad: string[] = [];
    for (const sys of GRAM_SYSTEMS)
      for (const w of WORDS)
        for (const t of allLineTasks(w, sys).slice(0, 1)) {
          const m = gramMark(gramQuestion(t), w);
          const said = new Set(flat(m?.zh).split(/[^a-z]+/));
          const shown = new Set(flat(`${t.prompt} ${t.focus}`).split(/[^a-z]+/));
          const words = flat(t.answer).split(/[^a-z]+/).filter((x) => x.length > 2 && !shown.has(x));
          if (words.some((x) => said.has(x))) bad.push(`${sys} · ${m!.zh}：${t.focus} → ${t.answer}`);
        }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('带连字符的名词也认得出冠词', () => {
    for (const w of WORDS.filter((x) => hasArticleQuestion(x) && x.de.includes('-') && !x.plOnly)) expect([w.de, typedArticle(fullForm(w), w)]).toEqual([w.de, w.art]);
  });
});
