import { describe, expect, it } from 'vitest';
import { sendQueue, without, type Pending } from '../src/net/phoneQueue';

// 1.0.107: answers given while an earlier one was still uploading were dropped from the phone's list.
const p = (n: number): Pending => ({ word: `w${n}`, result: 'clean', at: 1000 + n });

/** The phone's list as the page keeps it (always read and written whole, like localStorage). */
function phone(start: Pending[] = []) {
  let raw = JSON.stringify(start);
  return { read: () => JSON.parse(raw) as Pending[], write: (q: Pending[]) => void (raw = JSON.stringify(q)) };
}

describe('手机待传队列', () => {
  it('answers given during a slow upload are all sent, once each and in order', async () => {
    const store = phone([p(1)]);
    const server: Pending[] = [];
    let next = 2;
    const sent = await sendQueue(store, async (x) => {
      await Promise.resolve();
      // the player goes on while this one is on its way: two more answers land in the list
      for (let i = 0; i < 2 && next <= 8; i++) store.write([...store.read(), p(next++)]);
      await Promise.resolve();
      return server.push(x);
    });
    expect(sent).toBe(8);
    expect(server.map((x) => x.word)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8']);
    expect(store.read()).toEqual([]);
  });

  it('no network: the answer and the ones given meanwhile stay for the next try', async () => {
    const store = phone([p(1), p(2)]);
    const sent = await sendQueue(store, async () => {
      store.write([...store.read(), p(3)]);
      return null;
    });
    expect(sent).toBe(0);
    expect(store.read()).toEqual([p(1), p(2), p(3)]);
  });

  it('a row the server refuses is dropped, so the ones behind it still go', async () => {
    const store = phone([p(1), p(2)]);
    const seen: string[] = [];
    await sendQueue(store, async (x) => (seen.push(x.word), x.word === 'w1' ? 'rejected' : 7));
    expect(seen).toEqual(['w1', 'w2']);
    expect(store.read()).toEqual([]);
  });

  it('two equal answers count as two; a list that cannot be written is not sent forever', async () => {
    expect(without([p(1), p(1), p(2)], p(1))).toEqual([p(1), p(2)]);
    expect(without([p(2)], p(1))).toEqual([p(2)]);
    let calls = 0;
    await sendQueue({ read: () => [p(1)], write: () => undefined }, async () => ++calls);
    expect(calls).toBe(1);
  });
});
