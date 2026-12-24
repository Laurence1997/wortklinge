import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../public/m/sw.js?raw';
import { AHEAD, notArrived, sendQueue, type Pending } from '../src/net/phoneQueue';

// 手机复习页 with a signal but no internet (1.0.113, Lucas 2026-12-24「修手机」): the page opens on what the phone has, and
// an answer whose reply got lost isn't sent twice. The page as a whole is tried in a real browser (上线检查脚本/mback.cjs).

const SITE = 'https://game.example';
const html = (...files: string[]) => `<head>${files.map((f) => (f.endsWith('.css') ? `<link rel="stylesheet" crossorigin href="/assets/${f}">` : `<script type="module" crossorigin src="/assets/${f}"></script>`)).join('')}</head>`;

/** public/m/sw.js with a fake network and a fake cache. */
function phone(network: (path: string) => Promise<Response>, cached: Record<string, string> = {}) {
  const on: Record<string, (e: unknown) => void> = {};
  const self = { location: { href: `${SITE}/m/sw.js`, origin: SITE }, addEventListener: (t: string, f: (e: unknown) => void) => void (on[t] = f), skipWaiting() {}, clients: { claim() {} } };
  const box = new Map(Object.entries(cached).map(([k, v]) => [SITE + k, v]));
  const url = (k: string | { url: string }) => (typeof k === 'string' ? k : k.url);
  const asked: string[] = [];
  const get = (k: string | { url: string }) => {
    const u = new URL(url(k));
    asked.push(u.pathname + u.search);
    return network(u.pathname + u.search);
  };
  const cache = {
    match: async (k: string | { url: string }) => (box.has(url(k)) ? new Response(box.get(url(k))) : undefined),
    put: async (k: string | { url: string }, r: Response) => void box.set(url(k), await r.text()),
    add: async (k: string) => {
      const r = await get(k);
      if (!r.ok) throw new TypeError('bad response');
      box.set(k, await r.text());
    },
    delete: async (k: { url: string }) => box.delete(k.url),
    keys: async () => [...box.keys()].map((u) => ({ url: u })),
  };
  new Function('self', 'caches', 'fetch', worker)(self, { open: async () => cache, match: cache.match }, get);
  return {
    asked,
    kept: () => [...box.keys()].map((u) => u.slice(SITE.length)).sort(),
    body: (path: string) => box.get(SITE + path),
    /** What the browser gets for this address and after how long; 'browser' = the worker leaves it alone. */
    async open(path: string, mode = 'navigate') {
      const t0 = Date.now();
      let answer: Promise<Response> | null = null;
      on.fetch({ request: { method: 'GET', mode, url: SITE + path }, respondWith: (p: Promise<Response>) => (answer = p) });
      if (!answer) return 'browser';
      let got: { body: string; ms: number } | null = null;
      (answer as Promise<Response>).then(
        async (r) => (got = { ms: Date.now() - t0, body: await r.text() }),
        () => (got = { ms: Date.now() - t0, body: 'error' }),
      );
      for (let i = 0; i < 300 && !got; i++) await vi.advanceTimersByTimeAsync(100);
      return got as { body: string; ms: number } | null;
    },
    /** The page runs and says which files it loaded. */
    async runs(...loaded: string[]) {
      let work: Promise<unknown> = Promise.resolve();
      on.message({ data: { cache: [`${SITE}/m/`, ...loaded.map((f) => `${SITE}/assets/${f}`), 'https://elsewhere.example/assets/x.js'] }, waitUntil: (p: Promise<unknown>) => (work = p) });
      let done = false;
      void work.then(() => (done = true));
      for (let i = 0; i < 300 && !done; i++) await vi.advanceTimersByTimeAsync(100);
      return done;
    },
  };
}
const never = () => new Promise<Response>(() => {});
const site = (files: Record<string, string>, ms = 0) => (path: string) =>
  new Promise<Response>((r) => setTimeout(() => r(path.split('?')[0] in files ? new Response(files[path.split('?')[0]]) : new Response('', { status: 404 })), ms));
const OLD = { '/m/': html('m-old.js', 'm-old.css'), '/assets/m-old.js': 'old', '/assets/m-old.css': 'old' };
const NEW = { '/m/': html('m-new.js', 'm-old.css'), '/assets/m-new.js': 'new', '/assets/m-old.css': 'old' };

describe('手机复习页: the page itself', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('comes from the phone when the network says nothing for 1 s', async () => {
    const p = phone(never, OLD);
    expect(await p.open('/m/')).toEqual({ body: OLD['/m/'], ms: 1000 });
    expect(await p.open('/assets/m-old.js', 'cors')).toEqual({ body: 'old', ms: 0 });
  });
  it('comes from the network when that answers in time', async () => {
    expect(await phone(site(NEW, 600), OLD).open('/m/')).toMatchObject({ body: NEW['/m/'] });
  });
  it('a reload for a release waits 6 s, or it would come back as the old page', async () => {
    expect(await phone(site(NEW, 3000), OLD).open('/m/?v=1.0.200')).toMatchObject({ body: NEW['/m/'] });
    expect(await phone(never, OLD).open('/m/?v=1.0.200')).toEqual({ body: OLD['/m/'], ms: 6000 });
  });
  it('with nothing kept yet a slow network is waited for', async () => {
    expect(await phone(site(NEW, 9000)).open('/m/')).toMatchObject({ body: NEW['/m/'] });
  });
  it('a code file that never comes is given up after 15 s', async () => {
    expect(await phone(never, OLD).open('/assets/book.js', 'cors')).toEqual({ body: 'error', ms: 15000 });
  });
  it('never touches the version check: a kept answer could name a release this phone can\'t get', async () => {
    const p = phone(site({ '/version.json': '{}' }));
    expect(await p.open('/version.json?t=1', 'cors')).toBe('browser');
  });
});

describe('手机复习页: what the phone keeps', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('the first visit: the page and every file it names', async () => {
    const p = phone(site(OLD));
    await p.open('/m/');
    expect(p.kept()).toEqual([]); // not before its files are there
    await p.runs('m-old.js', 'm-old.css');
    expect(p.kept()).toEqual(['/assets/m-old.css', '/assets/m-old.js', '/m/']);
  });
  it('a release: the new page replaces the old one, the old files go, the grammar book stays', async () => {
    const p = phone(site(NEW), { ...OLD, '/assets/book-old.js': 'book' });
    await p.runs('m-new.js', 'm-old.css');
    expect(p.kept()).toEqual(['/assets/book-old.js', '/assets/m-new.js', '/assets/m-old.css', '/m/']);
    expect(p.body('/m/')).toBe(NEW['/m/']);
  });
  it('a release whose files don\'t all arrive: the old page stays, with its files', async () => {
    const { ['/assets/m-new.js']: _gone, ...half } = NEW;
    const p = phone(site(half), OLD);
    await p.runs('m-old.js', 'm-old.css');
    expect(p.body('/m/')).toBe(OLD['/m/']);
    expect(p.kept()).toEqual(['/assets/m-old.css', '/assets/m-old.js', '/m/']);
  });
  it('opened on the kept page while the server has a newer one: both sets of files stay until the next time', async () => {
    const p = phone(site(NEW), OLD);
    await p.runs('m-old.js', 'm-old.css');
    expect(p.body('/m/')).toBe(NEW['/m/']);
    expect(p.kept()).toEqual(['/assets/m-new.js', '/assets/m-old.css', '/assets/m-old.js', '/m/']);
  });
  it('a file the open page used is gone from the server: the new page is kept all the same', async () => {
    const p = phone(site(NEW), { '/m/': OLD['/m/'] });
    await p.runs('m-old.js');
    expect(p.body('/m/')).toBe(NEW['/m/']);
    expect(p.kept()).toEqual(['/assets/m-new.js', '/assets/m-old.css', '/m/']);
  });
  it('something else in place of the page (an error, a notice) is not kept', async () => {
    const p = phone(site({ '/m/': '<h1>Wartungsarbeiten</h1>' }), OLD);
    await p.runs('m-old.js');
    expect(p.body('/m/')).toBe(OLD['/m/']);
  });
  it('a dead network: nothing changes, and it doesn\'t wait forever', async () => {
    const p = phone(never, OLD);
    expect(await p.runs('m-old.js')).toBe(true);
    expect(p.kept()).toEqual(['/assets/m-old.css', '/assets/m-old.js', '/m/']);
  });
});

// The real net/cloud.ts and net/reviewLog.ts; only fetch and localStorage are fakes.
describe('手机复习页: the login and the answers', () => {
  const A = '00000000-0000-4000-8000-00000000000a';
  const B = '00000000-0000-4000-8000-00000000000b';
  const TOKEN = 'sb-xmttluclhrjhgokemnso-auth-token';
  const store = new Map<string, string>();
  const srv = { how: 'ok' as 'ok' | 'silent' | 'refused', turnsDown: false, who: A, rows: [] as Array<{ id: number; user_id: string; word: string; result: string; at: string }>, loseReply: 0, behind: 0 };
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
  const server = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const u = new URL(String(input));
    const lost = () => new Promise<Response>((_, no) => init?.signal?.addEventListener('abort', () => no(new DOMException('aborted', 'AbortError'))));
    if (srv.how === 'silent') return lost();
    if (srv.how === 'refused') throw new TypeError('Failed to fetch');
    if (srv.turnsDown) store.delete(TOKEN); // the library drops the login; without a browser it keeps its own copy elsewhere
    if (u.pathname.endsWith('/token')) return srv.turnsDown ? json({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }, 400) : json(login(srv.who, 3600));
    if (u.pathname.endsWith('/profiles')) return json([{ nickname: 'Anna', level: 1, cls: null, named: 0 }]);
    if (u.pathname.endsWith('/review_log')) {
      if ((init?.method ?? 'GET') === 'GET') {
        const from = Date.parse(u.searchParams.get('at')?.replace('gte.', '') ?? '1970-01-01');
        const after = Number(u.searchParams.get('id')?.replace('gt.', '') ?? 0);
        return json(srv.rows.filter((r) => r.user_id === A && r.id > after && Date.parse(r.at) >= from));
      }
      const b = JSON.parse(String(init!.body)) as { user_id: string; word: string; result: string; at: string };
      const id = srv.rows.length + 1;
      // written down at the server's own time when it is from the future (SQL 0015)
      srv.rows.push({ ...b, id, at: new Date(Math.min(Date.parse(b.at), Date.now() - srv.behind)).toISOString().replace('Z', '+00:00') });
      return srv.loseReply-- > 0 ? lost() : json({ id }, 201);
    }
    return json({});
  };
  const login = (id: string, left: number) => {
    const exp = Math.floor(Date.now() / 1000) + left;
    return { access_token: `x.${btoa(JSON.stringify({ sub: id, exp }))}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id, email: 'p@example.com', user_metadata: { pw_changed: true } } };
  };
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } });
    vi.stubGlobal('fetch', server);
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('AbortSignal', {}); // its own clock can't be faked: the time limits run on setTimeout, as on iOS 15
    vi.stubGlobal('window', { dispatchEvent: () => true, setTimeout, setInterval: () => 0 });
  });
  beforeEach(() => {
    store.clear();
    Object.assign(srv, { how: 'ok', turnsDown: false, who: A, rows: [], loseReply: 0, behind: 0 });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  });
  afterEach(() => void vi.useRealTimers());
  /** The page opened by somebody who logged in on this phone before; `old` = the login has run out since. */
  const page = async (old: boolean, id = A) => {
    vi.resetModules();
    Object.assign(srv, { how: 'ok', who: id });
    const cloud = await import('../src/net/cloud');
    expect((await timed(cloud.signIn('p@example.com', 'x'))).got).toBeNull();
    store.set(TOKEN, JSON.stringify({ user: { id } }));
    if (old) vi.setSystemTime(Date.now() + 2 * 3600_000);
    cloud.cloud.session = null; // a page that has just opened
    return { cloud, log: await import('../src/net/reviewLog') };
  };
  const timed = async <T>(p: Promise<T>): Promise<{ got: T; ms: number }> => {
    const t0 = Date.now();
    let ms = -1;
    const done = () => void (ms = Date.now() - t0);
    p.then(done, done);
    for (let i = 0; i < 400 && ms < 0; i++) await vi.advanceTimersByTimeAsync(100);
    return { got: await p, ms };
  };

  it('no answer at all: 2 s with a copy on the phone, 6 s without', async () => {
    const open = async (copy: boolean) => {
      const { cloud } = await page(true);
      srv.how = 'silent';
      return timed(cloud.initCloud(true, copy));
    };
    expect((await open(true)).ms).toBeLessThan(2300);
    const { ms } = await open(false);
    expect(ms).toBeGreaterThan(4900);
    expect(ms).toBeLessThan(6500);
  });

  it('the login once the server answers: in, turned down, somebody else, still nothing', async () => {
    const start = async (id = A) => {
      const { cloud } = await page(true, id);
      srv.how = 'silent';
      await timed(cloud.initCloud(true, true));
      expect(cloud.cloud.session).toBeNull();
      srv.how = 'ok';
      return cloud;
    };
    /** The page asks again and again: the renewal sent into the dead network has to be given up first. */
    const back = async (c: Awaited<ReturnType<typeof start>>) => {
      let got = 'later';
      for (let i = 0; i < 3 && got === 'later'; i++) got = (await timed(c.loginBack(A))).got;
      return got;
    };
    const mine = await start();
    expect(await back(mine)).toBe('in');
    expect(mine.cloud.session?.user.id).toBe(A);
    expect(mine.cloud.profile?.nickname).toBe('Anna');
    const other = await start(B);
    srv.who = B;
    expect(await back(other)).toBe('out');
    srv.who = A;
    const out = await start();
    srv.turnsDown = true;
    expect(await back(out)).toBe('out');
    expect(out.storedUid()).toBeNull();
    srv.turnsDown = false;
    const none = await start();
    srv.how = 'silent';
    expect(await back(none)).toBe('later');
  });

  it('an answer whose reply got lost is found on the server, also after the computer has folded it', async () => {
    srv.behind = 700; // the phone's clock runs a little ahead
    const { cloud, log } = await page(false);
    await timed(cloud.initCloud(true, true));
    const t = Date.now();
    let queue: Pending[] = [1, 2].map((n) => ({ word: `w${n}`, result: 'clean', at: t - 5 + n }));
    const box = { read: () => queue, write: (q: Pending[]) => void (queue = q) };
    srv.loseReply = 1;
    const first = await timed(sendQueue(box, (p) => log.addReview(p.word, p.result, p.at)));
    expect(first).toMatchObject({ got: 0 });
    expect(first.ms).toBeLessThan(15_300); // given up, not left hanging
    expect(queue.length).toBe(2);
    expect(srv.rows.length).toBe(1);
    // the computer's mark is past it by now, so the rows after the mark don't show it
    expect(await log.reviewsSince(1)).toEqual([]);
    const there = (await log.answersFrom(queue[0].at - AHEAD))!;
    expect(there[0].at).toBeLessThan(queue[0].at);
    expect(there.map((r) => r.word)).toEqual(['w1']);
    queue = notArrived(queue, there);
    await timed(sendQueue(box, (p) => log.addReview(p.word, p.result, p.at)));
    expect(queue).toEqual([]);
    expect(srv.rows.map((r) => r.word)).toEqual(['w1', 'w2']);
  });

  it('the same word answered twice stays two answers; without the server nothing is taken off', async () => {
    const twice: Pending[] = [{ word: 'w1', result: 'wrong', at: 1000 }, { word: 'w1', result: 'clean', at: 2000 }];
    expect(notArrived(twice, [{ word: 'w1', result: 'wrong', at: 1000 }])).toEqual([twice[1]]);
    expect(notArrived(twice, [])).toEqual(twice);
    const later: Pending = { word: 'w1', result: 'wrong', at: 1000 + AHEAD };
    expect(notArrived([later], [twice[0]])).toEqual([later]);
    const { cloud, log } = await page(false);
    await timed(cloud.initCloud(true, true));
    srv.how = 'refused';
    expect((await timed(log.answersFrom(0))).got).toBeNull();
  });
});
