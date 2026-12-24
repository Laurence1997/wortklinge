// 手机看语法书 (1.0.48, Lucas 2026-12-04 选 6): the computer's grammar book (src/ui/rulesBook.ts) and the pronunciation
// pages, read-only, laid out for a phone: contents → entry, with the computer's search (src/ui/bookSearch.ts). Same
// content as the 规律 panel; grey entries are not asked in battles yet but always open.
import { CHAPTERS, allEntries, boardsOf, entryById, lvLabel, type Entry } from '../ui/rulesBook';
import { TEACH_MAX, bookNames, formNote, isAbout, markHits, searchAll, type BookHit } from '../ui/bookSearch';
import { STATE_MARK, STATE_ZH, bookCounts, bookState, homeGroups } from '../core/gram/bookStat';
import { PRACTICE_N, canPractice, practiceTasks as bookTasks } from '../core/gram/bookPractice';
import { SOUND_PAGES, cellGerman, type Item, type Page } from '../ui/rulesBoard';
import { clear, h, umlautButtons } from '../ui/dom';
import { gradeGram } from '../core/gram/task';
import type { GameState } from '../core/state';

const CH_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八'];

export interface BookCtx {
  app: HTMLElement;
  header: () => HTMLElement;
  /** Read German aloud (a tap always reads). */
  say: (text: string) => void;
  back: () => void;
  level: number;
  seen: readonly string[];
  state: GameState;
}

/** Where the reader is, kept while the page is open (so 返回 lands where they were). */
const at: { view: 'toc' | 'entry' | 'sound'; id?: string; open?: number; q: string } = { view: 'toc', q: '' };


export function openBook(ctx: BookCtx): void {
  if (at.view === 'entry' && entryById(at.id)) return entry(ctx, at.id!);
  if (at.view === 'sound') return sound(ctx, at.id);
  toc(ctx);
}

function shell(ctx: BookCtx, ...kids: Array<HTMLElement | string>): void {
  clear(ctx.app).append(ctx.header(), h('main.m-main.m-book', ...kids));
  window.scrollTo(0, 0);
}

function toc(ctx: BookCtx): void {
  at.view = 'toc';
  const all = allEntries();
  const c = bookCounts(ctx.state);
  const list = h('div.m-book-list');
  const search = h('input.m-input', { type: 'search', placeholder: '搜：Dativ、weil、-ung、第三格……', value: at.q, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' }) as HTMLInputElement;
  const row = (e: Entry, hit?: BookHit) => {
    const ch = all.filter((x) => x.ch === e.ch);
    const st = bookState(e, ctx.state);
    return h(
      `button.m-book-it${st === 'todo' ? '.off' : ''}`,
      { onclick: () => entry(ctx, e.id, hit ? at.q : '') },
      h('span', `${STATE_MARK[st]} ${CH_NUM[e.ch]}·${ch.indexOf(e) + 1} ${e.tab}`, hit?.where && hit.where !== e.tab ? h('small.m-where', hit.where) : ''),
      h('small', `${e.cefr} · ${e.lv <= 1 ? '一开始' : `${e.lv} 级`}`),
    );
  };
  const groups = h(
    'div.m-book-groups',
    ...homeGroups(ctx.state).map((g) =>
      h(
        'div.m-card',
        h('b', `★ ${g.head}`),
        h('p.m-muted', g.sub),
        ...g.rows.map((r) => {
          const x = entryById(r.id);
          return x ? h('button.m-book-it', { onclick: () => entry(ctx, x.id) }, h('span', `${STATE_MARK[bookState(x, ctx.state)]} ${x.tab}`), h('small', r.note)) : '';
        }),
      ),
    ),
  );
  const draw = () => {
    at.q = search.value;
    const searching = !!at.q.trim();
    groups.hidden = searching;
    clear(list);
    if (searching) {
      // 1.0.114 (语法书补全和搜索): the pages that teach the word first, the ones that only use it folded below.
      const { teach, rest, sounds, soundFirst } = searchAll(at.q, SOUND_PAGES);
      const rows = (xs: BookHit[]) => xs.map((x) => row(x.e, x));
      const soundRows = sounds.map((p) => h('button.m-book-it', { onclick: () => sound(ctx, p.id) }, h('span', `发音 · ${p.title}`), h('small', '发音')));
      if (!teach.length && !rest.length && !sounds.length) list.append(h('p.m-muted', '语法书里没有。这里只搜语法，查单词请用首页的「查词」。'));
      if (soundFirst) list.append(...soundRows);
      list.append(...rows(teach.slice(0, TEACH_MAX)));
      if (teach.length > TEACH_MAX) list.append(h('details.m-book-more', h('summary', `还有 ${teach.length - TEACH_MAX} 条也讲到`), ...rows(teach.slice(TEACH_MAX))));
      if (rest.length) list.append(h('details.m-book-more', { open: !teach.length }, h('summary', `只在例句或说明里出现（${rest.length} 条）`), ...rows(rest)));
      if (!soundFirst) list.append(...soundRows);
      return;
    }
    let part = '';
    for (const c of CHAPTERS) {
      if (c.part !== part) list.append(h('p.m-label', c.part === '词法' ? '上篇 · 词法' : '下篇 · 句法'));
      part = c.part;
      const es = all.filter((e) => e.ch === c.n);
      const n = es.filter((e) => bookState(e, ctx.state) === 'master').length;
      const open = at.open === c.n;
      list.append(
        h(
          `button.m-btn.m-book-ch${open ? '.open' : ''}`,
          { onclick: () => ((at.open = open ? undefined : c.n), draw()) },
          h('span', `${CH_NUM[c.n]} ${c.title}`),
          h('small', `${n}/${es.length} ${open ? '▴' : '▾'}`),
        ),
      );
      if (open) list.append(h('p.m-muted', c.sub), h('div', ...es.map((e) => row(e))));
    }
  };
  search.addEventListener('input', draw);
  // 搜索 on the phone's keyboard puts it away, so the results are in view.
  search.addEventListener('keydown', (ev) => ev.key === 'Enter' && search.blur());
  draw();
  shell(
    ctx,
    h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => ctx.back() }, '← 回首页'), h('button.m-btn', { onclick: () => sound(ctx) }, '发音')),
    h('div.m-big', '语法书'),
    h('p.m-muted', `和电脑上的语法书同一份。● 掌握 ${c.master} · ◐ 在练 ${c.practice} · ○ 还没考 ${c.todo}；灰色的也能看。点德语听读音。章名旁是「掌握 / 共几条」。`),
    search,
    groups,
    list,
  );
}

/** An entry's text: title, level, the one-liner, why, the items, the pitfalls and the 规则怪谈 boards. */
function entryBody(ctx: BookCtx, e: Entry): Array<HTMLElement | string> {
  const all = allEntries();
  const ch = CHAPTERS.find((c) => c.n === e.ch)!;
  const idx = all.filter((x) => x.ch === e.ch).indexOf(e) + 1;
  const kids: Array<HTMLElement | string> = [
    h('p.m-muted', `${ch.part} › ${CH_NUM[ch.n]} ${ch.title} › ${idx}`),
    h('div.m-big', e.title),
    h('p.m-muted', `${e.cefr} · ${lvLabel(e)} · ${STATE_MARK[bookState(e, ctx.state)]} ${STATE_ZH[bookState(e, ctx.state)]}${bookState(e, ctx.state) === 'todo' ? '（还没学到，也能看）' : ''}`),
  ];
  const names = bookNames(e);
  if (names.length) kids.push(h('p.m-muted', `课本里叫：${names.join('、')}`));
  if (e.intro) kids.push(h('p', e.intro));
  if (e.one) kids.push(h('div.m-card.m-ok', h('b', e.one)));
  if (e.why) kids.push(h('div.m-card', h('b', '为什么'), h('p', e.why)));
  if (e.pic) kids.push(h('div.m-card', h('b', '形象地记'), h('p', e.pic)));
  for (const it of e.items) if (!it.later) kids.push(itemEl(ctx, it));
  const later = e.items.filter((it) => it.later);
  if (later.length) kids.push(h('details.m-card', h('summary', `以后再看（${later.length} 条，少见一些或 B1 以后常见）`), ...later.map((it) => itemEl(ctx, it))));
  if (e.pit?.length) kids.push(h('div.m-card.m-no', h('b', '常见坑'), ...e.pit.map((p) => h('p', p))));
  for (const b of boardsOf(e)) kids.push(h('details.m-card', h('summary', `📜 规则怪谈：${b.title}${b.lv !== undefined && b.lv !== e.lv ? ` · ${b.lv} 级起考` : ''}${ctx.seen.includes(b.sys) ? '（战斗里见过）' : ''}`), ...b.lines.map((l) => h('p', l))));
  return kids;
}

/** `found` = the query it was opened from: its words are marked and the page opens at the best line. */
function entry(ctx: BookCtx, id: string, found = ''): void {
  const e = entryById(id);
  if (!e) return toc(ctx);
  at.view = 'entry';
  at.id = id;
  at.open = e.ch;
  const all = allEntries();
  const kids: Array<HTMLElement | string> = [h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => toc(ctx) }, '← 目录'), h('button.m-btn.m-ghost', { onclick: () => ctx.back() }, '回首页')), ...entryBody(ctx, e)];
  if (canPractice(e) && bookTasks(ctx.state, e, 1).length) kids.push(h('button.m-btn.m-primary', { onclick: () => practice(ctx, e) }, '✎ 做几道这条的练习（只练习，不计分）'));
  const see = (e.see ?? []).map((x) => entryById(x)).filter((x): x is Entry => !!x);
  if (see.length) kids.push(h('p.m-label', '相关'), h('div', ...see.map((x) => h('button.m-book-it', { onclick: () => entry(ctx, x.id) }, h('span', `→ ${x.tab}`), h('small', `${CH_NUM[x.ch]}·${all.filter((y) => y.ch === x.ch).indexOf(x) + 1}`)))));
  const i = all.indexOf(e);
  kids.push(
    h(
      'div.m-row',
      i > 0 ? h('button.m-btn.m-ghost', { onclick: () => entry(ctx, all[i - 1].id) }, `← ${all[i - 1].tab}`) : '',
      i < all.length - 1 ? h('button.m-btn', { onclick: () => entry(ctx, all[i + 1].id) }, `${all[i + 1].tab} →`) : '',
    ),
  );
  shell(ctx, ...kids);
  const book = ctx.app.querySelector<HTMLElement>('.m-book')!;
  const line = found ? markHits(book, found) : null;
  const form = found ? formNote(found, e.id) : '';
  if (form) book.querySelector('.m-row')?.after(h('p.m-book-form', form));
  else if (line && !isAbout(e, found)) line.scrollIntoView({ block: 'center' });
}

/** One entry laid over a review question (三档判分, 手机复习页教学评估 1): its text with 「回到题目」 at the top and
 *  the bottom; the question underneath stays as it was. Null when the entry does not exist. */
export function entrySheet(ctx: BookCtx, id: string, close: () => void): HTMLElement | null {
  const e = entryById(id);
  if (!e) return null;
  const back = () => h('button.m-btn.m-primary', { onclick: close }, '← 回到题目');
  return h('div.m-sheet', { role: 'dialog' }, h('div.m-sheet-in.m-book', back(), ...entryBody(ctx, e), back()));
}

function sound(ctx: BookCtx, id?: string): void {
  at.view = 'sound';
  const page: Page = SOUND_PAGES.find((p) => p.id === id) ?? SOUND_PAGES[0];
  at.id = page.id;
  const i = SOUND_PAGES.indexOf(page);
  shell(
    ctx,
    h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => toc(ctx) }, '← 语法书'), h('button.m-btn.m-ghost', { onclick: () => ctx.back() }, '回首页')),
    h('div.m-big', '发音'),
    h('div.m-chips', ...SOUND_PAGES.map((p, k) => h(`button.m-chip${p.id === page.id ? '.on' : ''}`, { onclick: () => sound(ctx, p.id) }, `${k + 1} ${p.tab}`))),
    h('div.m-big', page.title),
    page.intro ? h('p', page.intro) : '',
    ...page.items.map((it) => itemEl(ctx, it)),
    h(
      'div.m-row',
      i > 0 ? h('button.m-btn.m-ghost', { onclick: () => sound(ctx, SOUND_PAGES[i - 1].id) }, `← ${SOUND_PAGES[i - 1].tab}`) : '',
      i < SOUND_PAGES.length - 1 ? h('button.m-btn', { onclick: () => sound(ctx, SOUND_PAGES[i + 1].id) }, `${SOUND_PAGES[i + 1].tab} →`) : '',
    ),
  );
}

/** A table cell: a tap reads its German; a cell that is only Chinese is plain text. A sentence may take several lines. */
function cellEl(ctx: BookCtx, c: string, tag = 'td'): HTMLElement {
  const said = cellGerman(c);
  return h(c.length > 24 ? `${tag}.m-td-long` : tag, said ? { onclick: () => ctx.say(said) } : {}, c);
}

function itemEl(ctx: BookCtx, it: Item): HTMLElement {
  const el = it.fold ? h('details.m-card.m-book-item', h('summary', it.head)) : h('div.m-card.m-book-item', h('b', it.head));
  // 时态总览 (语法补全 9): a linked row's first cell opens that entry. In a folded list (固定搭配总表) it is read aloud.
  const rowHead = (c: string, id?: string) => (id && entryById(id) ? h('th', { onclick: () => entry(ctx, id) }, `${c} →`) : it.fold ? cellEl(ctx, c, 'th') : h('th', c));
  if (it.mean) el.append(h('p', h('span.m-tag', '意思'), it.mean));
  if (it.body) el.append(h('p', it.body));
  if (it.table) {
    const [head, ...body] = it.table;
    el.append(
      h(
        'div.m-table-wrap',
        h(
          `table.m-table${it.fold ? '.m-stack' : ''}`,
          h('thead', h('tr', ...head.map((c) => h('th', c)))),
          h('tbody', ...body.map((r, j) => h('tr', ...r.map((c, k) => (k === 0 ? rowHead(c, it.go?.[j]) : cellEl(ctx, c)))))),
        ),
      ),
    );
  }
  if (it.ex?.length)
    el.append(
      h(
        'div.m-ex',
        ...it.ex.map((x) => {
          const [de, zh] = x.split('|');
          const said = de.replace(/[←→=+]/g, ',').replace(/（.*?）/g, '');
          return h('button.m-ex-w', { type: 'button', onclick: () => ctx.say(said) }, h('span', de), zh ? h('small', zh) : '');
        }),
      ),
    );
  if (it.exc) el.append(h('p.m-hint', h('span.m-tag', '例外'), it.exc));
  return el;
}

// ---- 语法书练习题 (1.0.49, Lucas 2026-12-04 选 12): a few tasks of the entry's grammar, made by the game's own generators
// on words you have met (then any word) and graded by the game's rules. Practice only (规则 ①): no 答对, no review_log,
// no 语法榜 / 语法秘境 progress, nothing in the save.
function practice(ctx: BookCtx, e: Entry): void {
  const tasks = bookTasks(ctx.state, e, PRACTICE_N);
  let i = 0;
  let right = 0;
  const step = (): void => {
    if (i >= tasks.length)
      return shell(
        ctx,
        h('div.m-card.m-ok', h('b', `练完了：对 ${right} / ${tasks.length}`), h('p.m-muted', '只是练习，不改进度、不算答对。')),
        h('div.m-row', h('button.m-btn.m-primary', { onclick: () => practice(ctx, e) }, '再来几道'), h('button.m-btn', { onclick: () => entry(ctx, e.id) }, '回到这一条')),
      );
    const t = tasks[i];
    const fb = h('div');
    let done = false;
    const go = (text: string) => {
      if (done) return;
      done = true;
      const v = gradeGram(t, text);
      if (v.ok) right++;
      if (t.full) ctx.say(t.full);
      clear(fb).append(
        h(`div.m-card.${v.ok ? 'm-ok' : 'm-no'}`, h('b', v.ok ? '✓ 对了' : `✗ 正确：${t.answer}`), !v.ok && text ? h('p', `你写的：${text}`) : '', t.full ? h('p', t.full) : '', t.zh ? h('p.m-muted', t.zh) : '', !v.ok && t.rule ? h('p.m-hint', t.rule) : ''),
        h('div.m-row', h('button.m-btn.m-primary', { onclick: () => ((i += 1), step()) }, i + 1 < tasks.length ? '下一题' : '做完了')),
      );
      fb.querySelector('button')?.focus();
    };
    const kids: Array<HTMLElement | string> = [
      h('p.m-muted', `${e.tab} · 练习 ${i + 1} / ${tasks.length} · 只练习，不计分`),
      h('p.m-prompt', t.prompt),
      t.passage ? h('div.m-card', t.passage) : '',
      h('div.m-focus', t.focus),
    ];
    if (t.options) kids.push(h('div.m-row', ...t.options.map((o) => h('button.m-btn', { onclick: () => go(o) }, o))));
    else {
      const input = h('input.m-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: '打出答案' }) as HTMLInputElement;
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && input.value.trim()) {
          ev.preventDefault();
          go(input.value);
        }
      });
      kids.push(input, h('div.m-keys', umlautButtons(input, ['ä', 'ö', 'ü', 'ß']), h('small.m-muted', 'ae / oe / ue / ss 也算对')), h('div.m-row', h('button.m-btn.m-primary', { onclick: () => input.value.trim() && go(input.value) }, '写'), h('button.m-btn', { onclick: () => go('') }, '不会')));
      window.setTimeout(() => input.focus(), 0);
    }
    kids.push(fb, h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => entry(ctx, e.id) }, '← 回到这一条')));
    shell(ctx, ...kids);
  };
  if (!tasks.length) return entry(ctx, e.id);
  step();
}
