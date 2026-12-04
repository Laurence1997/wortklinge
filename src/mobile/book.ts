// 手机看语法书 (1.0.48, Lucas 2026-12-04 选 6): the computer's grammar book (src/ui/rulesBook.ts, 7 chapters / 86 entries)
// and the pronunciation pages, read-only, laid out for a phone: contents → entry, with a search box. Same content as the
// 规律 panel; grey entries are not asked in battles yet but always open.
import { CHAPTERS, allEntries, boardsOf, entryById, isLit, type Entry } from '../ui/rulesBook';
import { SOUND_PAGES, type Item, type Page } from '../ui/rulesBoard';
import { clear, h } from '../ui/dom';

const CH_NUM = ['', '一', '二', '三', '四', '五', '六', '七'];

export interface BookCtx {
  app: HTMLElement;
  header: () => HTMLElement;
  /** Read German aloud (a tap always reads). */
  say: (text: string) => void;
  back: () => void;
  level: number;
  seen: readonly string[];
}

/** Where the reader is, kept while the page is open (so 返回 lands where they were). */
const at: { view: 'toc' | 'entry' | 'sound'; id?: string; open?: number; q: string } = { view: 'toc', q: '' };

function textOf(e: Entry): string {
  return [e.title, e.tab, e.intro, e.one, e.why, e.pic, ...(e.pit ?? []), ...e.items.flatMap((it) => [it.head, it.body, it.mean, it.exc, ...(it.ex ?? [])])].filter(Boolean).join(' ').toLowerCase();
}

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
  const lit = all.filter((e) => isLit(e, ctx.level, ctx.seen)).length;
  const list = h('div.m-book-list');
  const search = h('input.m-input', { type: 'search', placeholder: '搜：Dativ、weil、-ung、第三格……', value: at.q, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' }) as HTMLInputElement;
  const row = (e: Entry) => {
    const ch = all.filter((x) => x.ch === e.ch);
    return h(`button.m-book-it${isLit(e, ctx.level, ctx.seen) ? '' : '.off'}`, { onclick: () => entry(ctx, e.id) }, h('span', `${CH_NUM[e.ch]}·${ch.indexOf(e) + 1} ${e.tab}`), h('small', `${e.cefr} · ${e.lv <= 1 ? '一开始' : `${e.lv} 级`}`));
  };
  const draw = () => {
    at.q = search.value;
    const q = search.value.trim().toLowerCase();
    clear(list);
    if (q) {
      const hits = all.filter((e) => textOf(e).includes(q));
      list.append(hits.length ? h('div', ...hits.map(row)) : h('p.m-muted', '没找到。换个词试试，德语或中文都可以。'));
      return;
    }
    let part = '';
    for (const c of CHAPTERS) {
      if (c.part !== part) list.append(h('p.m-label', c.part === '词法' ? '上篇 · 词法' : '下篇 · 句法'));
      part = c.part;
      const es = all.filter((e) => e.ch === c.n);
      const n = es.filter((e) => isLit(e, ctx.level, ctx.seen)).length;
      const open = at.open === c.n;
      list.append(
        h(
          `button.m-btn.m-book-ch${open ? '.open' : ''}`,
          { onclick: () => ((at.open = open ? undefined : c.n), draw()) },
          h('span', `${CH_NUM[c.n]} ${c.title}`),
          h('small', `${n}/${es.length} ${open ? '▴' : '▾'}`),
        ),
      );
      if (open) list.append(h('p.m-muted', c.sub), h('div', ...es.map(row)));
    }
  };
  search.addEventListener('input', draw);
  draw();
  shell(
    ctx,
    h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => ctx.back() }, '← 回首页'), h('button.m-btn', { onclick: () => sound(ctx) }, '发音')),
    h('div.m-big', '语法书'),
    h('p.m-muted', `和电脑上的语法书同一份。已点亮 ${lit} / ${all.length} 条；灰色的是战斗里还没考到的，也能看。点德语听读音。`),
    search,
    list,
  );
}

function entry(ctx: BookCtx, id: string): void {
  const e = entryById(id);
  if (!e) return toc(ctx);
  at.view = 'entry';
  at.id = id;
  at.open = e.ch;
  const all = allEntries();
  const ch = CHAPTERS.find((c) => c.n === e.ch)!;
  const idx = all.filter((x) => x.ch === e.ch).indexOf(e) + 1;
  const kids: Array<HTMLElement | string> = [
    h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => toc(ctx) }, '← 目录'), h('button.m-btn.m-ghost', { onclick: () => ctx.back() }, '回首页')),
    h('p.m-muted', `${ch.part} › ${CH_NUM[ch.n]} ${ch.title} › ${idx}`),
    h('div.m-big', e.title),
    h('p.m-muted', `${e.cefr} · ${e.lv <= 1 ? '一开始就用' : `${e.lv} 级起战斗里会考`}${isLit(e, ctx.level, ctx.seen) ? '' : '（还没学到，也能看）'}`),
  ];
  if (e.intro) kids.push(h('p', e.intro));
  if (e.one) kids.push(h('div.m-card.m-ok', h('b', e.one)));
  if (e.why) kids.push(h('div.m-card', h('b', '为什么'), h('p', e.why)));
  if (e.pic) kids.push(h('div.m-card', h('b', '形象地记'), h('p', e.pic)));
  for (const it of e.items) if (!it.later) kids.push(itemEl(ctx, it));
  const later = e.items.filter((it) => it.later);
  if (later.length) kids.push(h('details.m-card', h('summary', `以后再看（${later.length} 条，少见一些或 B1 以后常见）`), ...later.map((it) => itemEl(ctx, it))));
  if (e.pit?.length) kids.push(h('div.m-card.m-no', h('b', '常见坑'), ...e.pit.map((p) => h('p', p))));
  for (const b of boardsOf(e)) kids.push(h('details.m-card', h('summary', `📜 规则怪谈：${b.title}${ctx.seen.includes(b.sys) ? '（战斗里见过）' : ''}`), ...b.lines.map((l) => h('p', l))));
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

function itemEl(ctx: BookCtx, it: Item): HTMLElement {
  const el = h('div.m-card.m-book-item', h('b', it.head));
  if (it.mean) el.append(h('p', h('span.m-tag', '意思'), it.mean));
  if (it.body) el.append(h('p', it.body));
  if (it.table) {
    const [head, ...body] = it.table;
    el.append(
      h(
        'div.m-table-wrap',
        h(
          'table.m-table',
          h('thead', h('tr', ...head.map((c) => h('th', c)))),
          h('tbody', ...body.map((r) => h('tr', ...r.map((c, k) => (k === 0 ? h('th', c) : h('td', { onclick: () => ctx.say(c.replace(/\(.*?\)/g, '')) }, c)))))),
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
