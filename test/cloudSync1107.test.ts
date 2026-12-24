import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../src/core/state';

// 1.0.107 (代码检查 2026-12-23): uploads, account changes, imports and the nickname step, against a small stand-in for
// the server. The real net/cloud.ts, net/keptSaves.ts and net/reviewLog.ts run; only fetch and localStorage are fakes.

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const KEY = 'wortklinge.save.v1';

/** The server: one saves row and one profile per account, and the phone's rows. */
const srv = {
  saves: new Map<string, { data: GameState; updated_at: string }>(),
  profiles: new Map<string, { nickname: string }>(),
  rows: [] as Array<{ id: number; user_id: string; word: string; result: string; at: string }>,
  uploads: 0,
  active: 0,
  most: 0,
  /** How long an upload takes, and whether its row lands before or after that wait. */
  slow: 0,
  profileStatus: 200,
  headStatus: 200,
  who: A,
};
const json = (x: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function server(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const u = new URL(String(input instanceof Request ? input.url : input));
  const method = init?.method ?? 'GET';
  if (u.pathname.endsWith('/token')) return json({ access_token: `x.${btoa(JSON.stringify({ sub: srv.who, exp: 4e9 }))}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user: { id: srv.who, email: 'p@example.com', user_metadata: { pw_changed: true } } });
  const eq = (k: string) => u.searchParams.get(k)?.replace(/^(eq|gt)\./, '') ?? '';
  if (u.pathname.endsWith('/saves')) {
    if (method === 'GET') {
      if (srv.headStatus !== 200) return json({ message: 'x' }, srv.headStatus);
      const row = srv.saves.get(eq('user_id'));
      if (!row) return json([]);
      const sel = u.searchParams.get('select') ?? '';
      return json([/saved:/.test(sel) ? { saved: row.data.savedAt } : sel === 'updated_at' ? { updated_at: row.updated_at } : row]);
    }
    srv.uploads++;
    srv.most = Math.max(srv.most, ++srv.active);
    const body = JSON.parse(String(init?.body));
    await wait(srv.slow);
    srv.saves.set(body.user_id, { data: body.data, updated_at: body.updated_at.replace('Z', '+00:00') });
    await wait(srv.slow);
    srv.active--;
    return json(null, 201);
  }
  if (u.pathname.endsWith('/profiles')) {
    if (method !== 'GET') return json(null, 204);
    if (srv.profileStatus !== 200) return json({ message: 'x' }, srv.profileStatus);
    const p = srv.profiles.get(eq('id'));
    return json(p ? [{ level: 1, cls: null, named: 0, ...p }] : []);
  }
  if (u.pathname.endsWith('/review_log')) {
    const from = Number(eq('id'));
    return json(srv.rows.filter((r) => r.user_id === eq('user_id') && r.id > from).slice(0, Number(u.searchParams.get('limit'))));
  }
  return json({});
}

const store = new Map<string, string>();
let full = false; // the browser is out of room
const conflicts: string[] = [];

beforeAll(() => {
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full) throw new Error('QuotaExceededError');
      store.set(k, v);
    },
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  });
  vi.stubGlobal('fetch', server);
});

/** A fresh page: every module starts over, what is in localStorage stays (like a reload). */
async function page(who = A) {
  vi.resetModules();
  srv.who = who;
  const cloud = await import('../src/net/cloud');
  const state = await import('../src/core/state');
  const kept = await import('../src/net/keptSaves');
  const log = await import('../src/net/reviewLog');
  const err = await cloud.signIn('p@example.com', 'x');
  if (err) throw new Error(err);
  /** What main.ts does at the start: read the slot, compare with the cloud, adopt the newer one. */
  const start = async () => {
    const local = await kept.takeLocal(who);
    const got = await cloud.syncOnBoot(local);
    if (got && got !== local && !cloud.bootConflict) state.saveRaw(got);
    return got;
  };
  return { cloud, state, kept, log, start };
}
function character(state: typeof import('../src/core/state'), name: string, owner: string, level: number, savedAt: number): GameState {
  const s = state.newGame(name, 'student', savedAt - 86_400_000);
  Object.assign(s, { owner, level, savedAt });
  return s;
}
const slot = () => JSON.parse(store.get(KEY) ?? 'null') as GameState | null;
const row = (s: GameState) => ({ data: JSON.parse(JSON.stringify(s)) as GameState, updated_at: new Date(s.savedAt!).toISOString() });

beforeEach(() => {
  store.clear();
  full = false;
  conflicts.length = 0;
  Object.assign(srv, { uploads: 0, active: 0, most: 0, slow: 0, profileStatus: 200, headStatus: 200, rows: [] });
  srv.saves.clear();
  srv.profiles.clear();
  srv.profiles.set(A, { nickname: 'Anna' });
  srv.profiles.set(B, { nickname: 'Bert' });
  vi.stubGlobal('window', { dispatchEvent: (e: Event) => conflicts.push(e.type), setTimeout, setInterval: () => 0 });
});
afterEach(() => vi.useRealTimers());

describe('上传：一次一份', () => {
  const T = Date.now() - 600_000;
  const play = (s: GameState, at: number) => Object.assign(s, { savedAt: at, gold: s.gold + 1 });

  it('two uploads at once are no conflict: the second waits and sends the newest save', async () => {
    const p = await page();
    const s = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(s));
    p.state.saveRaw(s);
    const mine = (await p.start())!;
    srv.slow = 15;
    const first = p.cloud.push(play(mine, T + 1000));
    await wait(5);
    const second = p.cloud.push(play(mine, T + 2000));
    const third = p.cloud.push(play(mine, T + 3000));
    expect(await Promise.all([first, second, third])).toEqual([true, true, true]);
    expect(srv.most).toBe(1); // never two on their way
    expect(srv.uploads).toBeLessThanOrEqual(3); // the start may bring one of its own
    expect(srv.saves.get(A)!.data).toMatchObject({ savedAt: T + 3000, gold: mine.gold });
    expect(conflicts).toEqual([]);
    expect(p.cloud.cloudHeld()).toBe(false);
    expect(await p.cloud.push(play(mine, T + 4000))).toBe(true);
  });

  it('an upload that got no answer in time and lands later is our own, also after a newer one', async () => {
    const p = await page();
    const s = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(s));
    p.state.saveRaw(s);
    const mine = (await p.start())!;
    await p.cloud.push(mine);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    srv.slow = 40_000;
    const lost = p.cloud.push(play(mine, T + 1000));
    await vi.advanceTimersByTimeAsync(35_000);
    expect(await lost).toBe(false);
    srv.slow = 0;
    const next = p.cloud.push(play(mine, T + 2000));
    await vi.advanceTimersByTimeAsync(100);
    expect(await next).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000); // now the first one lands on top
    expect(srv.saves.get(A)!.data.savedAt).toBe(T + 1000);
    const after = p.cloud.push(play(mine, T + 3000));
    await vi.advanceTimersByTimeAsync(100);
    expect(await after).toBe(true);
    expect(srv.saves.get(A)!.data.savedAt).toBe(T + 3000);
    expect(conflicts).toEqual([]);
  });

  it('progress written by another computer still stops the uploads and says so', async () => {
    const p = await page();
    const s = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(s));
    p.state.saveRaw(s);
    const mine = (await p.start())!;
    await p.cloud.push(play(mine, T + 1000));
    srv.saves.set(A, row(character(p.state, 'Anna', A, 12, T + 5000)));
    expect(await p.cloud.push(play(mine, T + 6000))).toBe(false);
    expect(conflicts).toEqual(['wk-cloud-conflict']);
    expect(p.cloud.cloudHeld()).toBe(true);
    expect(await p.cloud.push(play(mine, T + 7000))).toBe(false);
    expect(srv.saves.get(A)!.data.level).toBe(12);
  });

  it('nothing is written when the cloud could not be read first, nor to another account', async () => {
    const p = await page();
    const s = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(s));
    p.state.saveRaw(s);
    const mine = (await p.start())!;
    await p.cloud.push(mine);
    const n = srv.uploads;
    srv.headStatus = 500;
    expect(await p.cloud.push(play(mine, T + 1000))).toBe(false);
    srv.headStatus = 200;
    expect(srv.uploads).toBe(n);
    expect(await p.cloud.push({ ...mine, owner: B })).toBe(false);
    expect(srv.uploads).toBe(n);
    expect(await p.cloud.push(mine)).toBe(true); // the next try goes through
  });
});

describe('换账号：前一个账号没上传的进度', () => {
  const T = Date.now() - 600_000;

  it('is put aside while another account plays here, and comes back with its owner', async () => {
    let p = await page(A);
    const a1 = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(a1));
    srv.saves.set(B, row(character(p.state, 'Bert', B, 4, T - 5000)));
    p.state.saveRaw((await p.start())!);
    // Anna plays on without network: level 10, never uploaded
    p.state.saveRaw({ ...slot()!, level: 10, savedAt: T + 1000 });

    p = await page(B);
    expect(await p.start()).toMatchObject({ name: 'Bert', level: 4 });
    expect(slot()).toMatchObject({ name: 'Bert' });
    p.state.saveRaw({ ...slot()!, level: 5, savedAt: T + 2000 }); // Bert's own progress, not uploaded either

    p = await page(A);
    expect(await p.start()).toMatchObject({ name: 'Anna', level: 10, savedAt: T + 1000 });
    expect(p.cloud.bootConflict).toBeNull();
    expect(slot()).toMatchObject({ name: 'Anna', level: 10 });
    await vi.waitFor(() => expect(srv.saves.get(A)!.data.level).toBe(10));

    p = await page(B);
    expect(await p.start()).toMatchObject({ name: 'Bert', level: 5 });
    await vi.waitFor(() => expect(srv.saves.get(B)!.data.level).toBe(5));
    expect([...store.keys()].filter((k) => k.startsWith('wortklinge.kept.'))).toEqual([]);
  });

  it('asks when the owner also played on another computer meanwhile', async () => {
    let p = await page(A);
    srv.saves.set(A, row(character(p.state, 'Anna', A, 9, T)));
    srv.saves.set(B, row(character(p.state, 'Bert', B, 4, T)));
    p.state.saveRaw((await p.start())!);
    p.state.saveRaw({ ...slot()!, level: 10, savedAt: T + 1000 });
    p = await page(B);
    await p.start();
    srv.saves.set(A, row(character(p.state, 'Anna', A, 14, T + 9000)));
    p = await page(A);
    await p.start();
    expect(p.cloud.bootConflict).toMatchObject({ local: { level: 10 }, remote: { level: 14 } });
  });

  it('is left out when the cloud already has it, and a new account starts without it', async () => {
    let p = await page(A);
    srv.saves.set(A, row(character(p.state, 'Anna', A, 9, T)));
    p.state.saveRaw((await p.start())!);
    p = await page(B);
    expect(await p.start()).toBeNull();
    expect([...store.keys()].some((k) => k.startsWith('wortklinge.kept.'))).toBe(false);
    // now with progress the cloud lacks: Bert starting a new character must not cost Anna hers
    p.state.saveRaw({ ...slot()!, level: 11, savedAt: T + 1000 });
    p = await page(B);
    expect(await p.start()).toBeNull();
    p.state.save(character(p.state, 'Bert', B, 1, T + 2000), true);
    p = await page(A);
    expect(await p.start()).toMatchObject({ name: 'Anna', level: 11 });
  });
});

describe('导入存档', () => {
  const T = Date.now() - 600_000;

  it('stays after the page has gone: the old progress is not written back over it', async () => {
    let p = await page(A);
    const old = character(p.state, 'Probe', A, 9, T);
    srv.saves.set(A, row(old));
    p.state.saveRaw((await p.start())!);
    const file = p.state.exportJson(character(p.state, 'Import', A, 33, T - 3 * 86_400_000));
    const r = p.state.checkImport(file);
    if (!r.ok) throw new Error(r.why);
    expect(p.state.replaceSave(r.s, A)).toBe(true);
    // on the way out the page saves and uploads what it was playing
    old.gold += 5;
    p.state.save(old);
    expect(await p.cloud.push(old)).toBe(false);
    expect(slot()).toMatchObject({ name: 'Import', level: 33 });
    p = await page(A);
    expect(await p.start()).toMatchObject({ name: 'Import', level: 33 });
    expect(p.cloud.bootConflict).toBeNull();
    await vi.waitFor(() => expect(srv.saves.get(A)!.data).toMatchObject({ name: 'Import', level: 33 }));
  });

  it("another account's file becomes this account's save, without the phone answers given before", async () => {
    let p = await page(B);
    srv.saves.set(B, row(character(p.state, 'Bert', B, 4, T)));
    await p.start();
    const r = p.state.checkImport(p.state.exportJson(character(p.state, 'Anna', A, 20, T)));
    if (!r.ok) throw new Error(r.why);
    const before = Date.now();
    p.state.replaceSave(r.s, B);
    expect(Number(slot()!.flags.phoneFrom)).toBeGreaterThanOrEqual(before);
    p = await page(B);
    expect(await p.start()).toMatchObject({ name: 'Anna', level: 20, owner: B });
  });

  it('no room in the browser: nothing changes and the game goes on saving', async () => {
    const p = await page(A);
    const s = character(p.state, 'Probe', A, 9, T);
    p.state.saveRaw(s);
    full = true;
    expect(p.state.replaceSave(character(p.state, 'Import', A, 33, T), A)).toBe(false);
    full = false;
    expect(p.state.savesBlocked()).toBe(false);
    expect(slot()).toMatchObject({ name: 'Probe' });
  });
});

describe('昵称那一步', () => {
  it('is only asked when the server says there is no nickname', async () => {
    srv.profileStatus = 500;
    let p = await page(A);
    expect(p.cloud.needsNickname()).toBe(false);
    // the next upload that gets through reads it again
    const s = character(p.state, 'Anna', A, 9, Date.now());
    p.state.saveRaw(s);
    const mine = (await p.start())!;
    srv.profileStatus = 200;
    expect(await p.cloud.push(mine)).toBe(true);
    expect(p.cloud.cloud.profile?.nickname).toBe('Anna');
    srv.profiles.delete(A);
    p = await page(A);
    expect(p.cloud.needsNickname()).toBe(true);
    expect(await p.cloud.setNickname(null, 'Neu')).toBeNull();
    expect(p.cloud.needsNickname()).toBe(false);
  });
});

describe('手机记录', () => {
  it('are read to the last row, also when there are more than one page', async () => {
    const p = await page(A);
    srv.rows = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, user_id: A, word: `w${i}`, result: 'clean', at: new Date().toISOString() }));
    expect((await p.log.reviewsSince(3, 10))!.map((r) => r.id)).toEqual(Array.from({ length: 22 }, (_, i) => i + 4));
    expect(await p.log.reviewsSince(25, 10)).toEqual([]);
  });
});

describe('没网时打开 (1.0.110)', () => {
  const T = Date.now() - 600_000;
  afterEach(() => {
    vi.stubGlobal('fetch', server);
    vi.stubGlobal('navigator', undefined);
  });

  it('plays the save of this computer at once instead of trying until the time limit', async () => {
    const p = await page();
    const mine = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(character(p.state, 'Anna', A, 12, T + 60_000)));
    let tries = 0;
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal('fetch', async () => {
      tries++;
      throw new TypeError('Failed to fetch');
    });
    const t0 = Date.now();
    const got = await p.cloud.syncOnBoot(mine);
    expect(got?.level).toBe(9);
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(tries).toBe(1);
    expect(p.cloud.cloudDown()).toBe(true); // nothing goes up until a start online has compared the two
    expect(await p.cloud.push(mine)).toBe(false);
  });

  it('a browser that only thinks it is offline still reads the cloud', async () => {
    const p = await page();
    const mine = character(p.state, 'Anna', A, 9, T);
    srv.saves.set(A, row(character(p.state, 'Anna', A, 12, T + 60_000)));
    vi.stubGlobal('navigator', { onLine: false });
    const got = await p.cloud.syncOnBoot(mine);
    expect(got?.level).toBe(12);
    expect(p.cloud.cloudDown()).toBe(false);
  });
});

// Wi-Fi without internet: the browser says it is online, and requests hang or fail. (Before 1.0.112: up to 17 s.)
describe('连着 Wi-Fi 但上不了网 (1.0.112)', () => {
  const T = Date.now() - 600_000;
  const TOKEN = 'sb-xmttluclhrjhgokemnso-auth-token';
  const RealSignal = AbortSignal;
  let asked: string[] = [];
  /** Every request from now on: never answered, refused at once, or answered after `ms`. */
  const network = (how: 'silent' | 'refused' | number) =>
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      asked.push(new URL(String(input)).pathname.split('/').pop()!);
      if (how === 'silent') return new Promise<Response>(() => {});
      if (how === 'refused') throw new TypeError('Failed to fetch');
      await wait(how);
      return server(input, init);
    });
  /** The start of the game up to the title page: the save it opens with, and how long that took. */
  const open = async (p: Awaited<ReturnType<typeof page>>) => {
    let ms: number | null = null;
    const t0 = Date.now();
    const got = (async () => {
      await p.cloud.initCloud(true);
      const s = await p.cloud.syncOnBoot(await p.kept.takeLocal(A));
      ms = Date.now() - t0;
      return s;
    })();
    for (let i = 0; i < 200 && ms === null; i++) await vi.advanceTimersByTimeAsync(100);
    return { save: await got, ms: ms! };
  };
  /** Anna, level 9, on this computer; `there` is what the cloud holds. */
  const anna = async (there: { level: number; at: number }, seen: number | null = T, pushing: number[] = []) => {
    const p = await page();
    store.set(TOKEN, JSON.stringify({ user: { id: A } }));
    p.state.saveRaw(character(p.state, 'Anna', A, 9, T));
    srv.saves.set(A, row(character(p.state, 'Anna', A, there.level, there.at)));
    if (seen !== null) p.cloud.writeSeen({ uid: A, saved: seen, pushing });
    asked = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    return p;
  };
  beforeEach(() => vi.stubGlobal('navigator', { onLine: true }));
  afterEach(() => {
    vi.stubGlobal('fetch', server);
    vi.stubGlobal('navigator', undefined);
  });

  it('no answer at all: the save of this computer after 2 s', async () => {
    const p = await anna({ level: 9, at: T });
    network('silent');
    const { save, ms } = await open(p);
    expect(save?.level).toBe(9);
    expect(ms).toBeGreaterThanOrEqual(2000);
    expect(ms).toBeLessThan(2300);
    expect(p.cloud.cloudDown()).toBe(true);
    expect(await p.cloud.push(save!)).toBe(false);
  });

  it('refused twice: at once, and nothing more is asked', async () => {
    const p = await anna({ level: 9, at: T });
    network('refused');
    const { save, ms } = await open(p);
    expect(save?.level).toBe(9);
    expect(ms).toBeLessThan(700);
    expect(asked).not.toContain('saves');
  });

  it('with nothing to play here it waits longer', async () => {
    const p = await anna({ level: 9, at: T });
    store.delete(KEY);
    network('silent');
    const { save, ms } = await open(p);
    expect(save).toBeNull();
    expect(ms).toBeGreaterThan(4900);
    expect(ms).toBeLessThan(6300);
  });

  it('a slow network that answers is waited for: the newer save in the cloud wins', async () => {
    const p = await anna({ level: 12, at: T + 60_000 });
    network(1500);
    const { save } = await open(p);
    expect(save?.level).toBe(12);
    expect(p.cloud.cloudDown()).toBe(false);
  });

  it('one refused request is no dead network', async () => {
    const p = await anna({ level: 12, at: T + 60_000 });
    let n = 0;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (++n <= 2) throw new TypeError('Failed to fetch'); // the question itself and the first read
      return server(input, init);
    });
    const { save } = await open(p);
    expect(save?.level).toBe(12);
  });

  /** The start without an answer, then the network works. */
  const back = async (p: Awaited<ReturnType<typeof page>>) => {
    network('silent');
    const { save } = await open(p);
    vi.stubGlobal('fetch', server);
    srv.uploads = 0;
    return save!;
  };

  it('the network was only slow: in step right here, and uploads go on from there', async () => {
    const p = await anna({ level: 9, at: T });
    const s = await back(p);
    s.level = 10; // played on meanwhile
    s.savedAt = T + 5000;
    expect(await p.cloud.catchUp(T)).toBe('synced');
    expect(p.cloud.cloudDown()).toBe(false);
    const sent = p.cloud.push(s);
    await vi.advanceTimersByTimeAsync(100);
    expect(await sent).toBe(true);
    expect(srv.saves.get(A)!.data.level).toBe(10);
    expect(conflicts).toEqual([]);
  });

  it('progress of this computer that never went up, over what the two last agreed on: in step', async () => {
    const p = await anna({ level: 8, at: T - 9000 }, T - 9000);
    await back(p);
    expect(await p.cloud.catchUp(T)).toBe('synced');
  });

  it('the cloud holds an upload of this browser whose answer got lost: in step', async () => {
    const p = await anna({ level: 8, at: T - 3000 }, T - 9000, [T - 3000]);
    await back(p);
    expect(await p.cloud.catchUp(T)).toBe('synced');
  });

  it('somebody played on another computer: nothing goes up, a fresh start compares the two', async () => {
    const p = await anna({ level: 12, at: T + 60_000 });
    const s = await back(p);
    s.savedAt = T + 90_000;
    expect(await p.cloud.catchUp(T)).toBe('moved');
    expect(p.cloud.cloudDown()).toBe(true);
    expect(await p.cloud.push(s)).toBe(false);
    expect(srv.uploads).toBe(0);
    expect(srv.saves.get(A)!.data.level).toBe(12);
  });

  it('older progress of another computer, never seen here, is not taken for our own either', async () => {
    const p = await anna({ level: 7, at: T - 5000 }, T - 9000);
    await back(p);
    expect(await p.cloud.catchUp(T)).toBe('moved');
  });

  it('still no answer: later; a newer tab playing here: hands off', async () => {
    const p = await anna({ level: 9, at: T });
    await back(p);
    srv.headStatus = 500;
    const r = p.cloud.catchUp(T);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await r).toBe('later');
    srv.headStatus = 200;
    p.state.blockSaves();
    expect(await p.cloud.catchUp(T)).toBe('later');
    expect(p.cloud.cloudDown()).toBe(true);
  });

  it('the renewal of a login gives up by itself: one left hanging would hold up the login once the network is back', async () => {
    const p = await anna({ level: 9, at: T });
    let limit: unknown;
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      if (/grant_type=refresh_token/.test(String(input))) limit = init?.signal;
      return new Promise<Response>(() => {});
    });
    vi.stubGlobal('AbortSignal', Object.assign(class {}, { timeout: undefined })); // a phone before iOS 16
    void p.cloud.sb.auth.refreshSession();
    await vi.advanceTimersByTimeAsync(100);
    vi.stubGlobal('AbortSignal', RealSignal);
    expect(limit).toBeInstanceOf(AbortSignal);
    expect((limit as AbortSignal).aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(10_000);
    expect((limit as AbortSignal).aborted).toBe(true);
  });

  it('AI is told at once that there is no network, and asked again when there is', async () => {
    const p = await anna({ level: 9, at: T });
    await back(p);
    network('refused');
    expect(await p.cloud.outOfReach()).toBe(true);
    vi.stubGlobal('fetch', server);
    expect(await p.cloud.outOfReach()).toBe(false);
  });
});
