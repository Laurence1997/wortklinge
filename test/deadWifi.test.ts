import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import worker from '../public/sw.js?raw';
import { SUPABASE_URL } from '../src/net/cloud';

// 连着 Wi-Fi 但上不了网 (1.0.112): requests hang instead of failing. The page itself comes from the offline pack after
// 1 s; the login and the save are in cloudSync1107.test.ts.

/** public/sw.js with a fake network and one cached page. `ask(url, mode)` = what the browser gets, and when. */
function browser(network: (url: string) => Promise<string>, cached: Record<string, string>) {
  let onFetch: (e: unknown) => void = () => {};
  const self = {
    location: { href: 'https://game.example/sw.js', origin: 'https://game.example' },
    addEventListener: (type: string, f: (e: unknown) => void) => void (type === 'fetch' && (onFetch = f)),
  };
  const caches = { open: async () => ({ match: async (key: string) => cached[key] }) };
  new Function('self', 'caches', 'fetch', worker)(self, caches, (r: { url: string }) => network(r.url));
  return async (path: string, mode = 'navigate') => {
    const t0 = Date.now();
    let answer: Promise<string> | null = null;
    onFetch({ request: { method: 'GET', mode, url: `https://game.example${path}` }, respondWith: (p: Promise<string>) => (answer = p) });
    let got: { body: string; ms: number } | null = null;
    void answer!.then((body) => (got = { body, ms: Date.now() - t0 }));
    for (let i = 0; i < 100 && !got; i++) await vi.advanceTimersByTimeAsync(100);
    return got as { body: string; ms: number } | null;
  };
}
const never = () => new Promise<string>(() => {});
const after = (ms: number) => () => new Promise<string>((r) => setTimeout(() => r('new'), ms));
const PACK = { 'https://game.example/': 'cached', 'https://game.example/version.json': 'cached' };

describe('the page itself', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('comes from the offline pack when the network says nothing for 1 s', async () => {
    expect(await browser(never, PACK)('/')).toEqual({ body: 'cached', ms: 1000 });
  });
  it('comes from the network when that answers', async () => {
    expect(await browser(after(300), PACK)('/')).toMatchObject({ body: 'new' });
  });
  it('a reload for a new version waits longer, or it would come back as the old one', async () => {
    expect(await browser(after(3000), PACK)('/?v=1.0.200')).toMatchObject({ body: 'new' });
    expect(await browser(never, PACK)('/?v=1.0.200')).toEqual({ body: 'cached', ms: 6000 });
  });
  it('without an offline pack a slow network is waited for', async () => {
    expect(await browser(after(4000), {})('/')).toMatchObject({ body: 'new' });
  });
  it('the version check keeps its 6 s', async () => {
    expect(await browser(after(3000), PACK)('/version.json', 'cors')).toMatchObject({ body: 'new' });
  });
});

it('the page connects early to the server the game really uses', () => {
  expect(page).toContain(`<link rel="preconnect" href="${SUPABASE_URL}" crossorigin />`);
});
