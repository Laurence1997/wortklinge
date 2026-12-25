// Nothing on a question's page may be its answer (1.0.122). The fights are held against that in askOrder.test.ts; here it is
// the word list and the names of the grammar entries.
import { describe, expect, it } from 'vitest';
import { flat } from '../src/core/askOrder';
import { EXAMPLES, parse } from '../src/core/cloze';
import { gramQuestion, typedArticle } from '../src/core/combat';
import { defDe } from '../src/core/dedef';
import { GRAM_SYSTEMS, gramTaskOf } from '../src/core/gram/hook';
import { allLineTasks } from '../src/core/gram/lines';
import { makeRng } from '../src/core/rng';
import { newGame } from '../src/core/state';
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

  // 「虽然 obwohl / 因为 weil」 next to the sentence's Chinese (…，因为房东要自住) picks the answer for the player.
  it('语法题的题目不翻译选项，也不写出要填的词', () => {
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const L = '(?<![A-Za-zÄÖÜäöüß])';
    const R = '(?![A-Za-zÄÖÜäöüß])';
    /** The words around the options of a prompt that say nothing about their meaning. */
    const PLAIN = /(选|填|用|还是|或|和|从句|介词|连接词|回答|疑问词|说法|后面的|连词|被动|比较|时间|选择|不用|分词|完成时|过去时|虚拟式|的变位|互相|对比|程度)$/;
    /** Prompts that name the verb or the word the whole entry is about. */
    const NAMED = new Set(['werden3', 'einander']);
    const s = newGame('L', 'student');
    s.level = 200;
    s.region = 16;
    const rng = makeRng(11);
    const bad = new Set<string>();
    for (const sys of GRAM_SYSTEMS) {
      let left = 60;
      for (const w of WORDS) {
        if (left <= 0) break;
        const t = gramTaskOf(s, sys, w, rng);
        if (!t?.options) continue;
        left--;
        const p = t.prompt.replace(t.zh ?? '', '');
        const named = t.options.filter((o) => o.length > 1 && new RegExp(`${L}${esc(o)}${R}`, 'i').test(p));
        const gloss = named.filter((o) => {
          const x = new RegExp(`([\\u4e00-\\u9fff]{2,}) ?${esc(o)}${R}`, 'i').exec(p);
          return new RegExp(`${L}${esc(o)}[ …]*(zu)? ?（[^）]*[\\u4e00-\\u9fff]`, 'i').test(p) || (!!x && !PLAIN.test(x[1]));
        });
        const listed = (o: string) => new RegExp(`[、/] ?${esc(o)}${R}|${L}${esc(o)} ?[、/]`, 'i').test(p);
        if (gloss.length || (named.length === 1 && named[0] === t.answer && !listed(named[0]) && !NAMED.has(sys))) bad.add(`${sys}：${p}`);
      }
    }
    expect([...bad].slice(0, 20)).toEqual([]);
  });

  // 「填 zu + 不定式（essen）」 was zu essen, only to be copied. Two forms to choose from (mein / meine) are a question.
  it('自己写的语法空，题目里不写着要写的词', () => {
    const letters = (x: string) => flat(x).split(/[^a-z]+/).filter(Boolean);
    const s = newGame('L', 'student');
    s.level = 200;
    s.region = 16;
    const rng = makeRng(12);
    const bad = new Set<string>();
    let seen = 0;
    const look = (t: { options?: string[]; prompt: string; zh?: string; focus: string; answer: string; sys: string } | null) => {
      if (!t || t.options || !t.focus.includes('___')) return;
      seen++;
      const p = t.prompt.replace(t.zh ?? '', '');
      const said = p.replace(/（[^）]*）/g, ' ');
      if (/[a-zäöüß…]+ ?(?:[、/]|还是|或) ?[a-zäöüß…]+/i.test(said)) return;
      const given = letters([...(p.match(/（[^）]*）/g) ?? []), ...(t.focus.match(/（[^）]*）/g) ?? [])].join(' '));
      const has = letters(said);
      if (letters(t.answer).some((x) => !given.includes(x) && has.includes(x))) bad.add(`${t.sys}：${p} | ${t.focus} → ${t.answer}`);
    };
    for (const sys of GRAM_SYSTEMS) {
      let left = 80;
      for (const w of WORDS) {
        for (const t of allLineTasks(w, sys)) look(t);
        if (left-- > 0) look(gramTaskOf(s, sys, w, rng));
      }
    }
    expect(seen).toBeGreaterThan(3000);
    expect([...bad].slice(0, 20)).toEqual([]);
  });

  it('带连字符的名词也认得出冠词', () => {
    for (const w of WORDS.filter((x) => hasArticleQuestion(x) && x.de.includes('-') && !x.plOnly)) expect([w.de, typedArticle(fullForm(w), w)]).toEqual([w.de, w.art]);
  });
});
