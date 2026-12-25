import { describe, expect, it } from 'vitest';
import { triedRecently, UPDATE } from '../src/net/updateCheck';
import { VERSION } from '../src/version';

describe('1.0.30 新版本自动刷新', () => {
  it('has a version for version.json: three numbers, and a fourth for a small follow-up', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+(\.\d+)?$/);
  });
  it('stops reloading by itself after a reload that came back old, for a while', () => {
    const m = new Map<string, string>();
    (globalThis as unknown as { sessionStorage: Pick<Storage, 'getItem' | 'setItem'> }).sessionStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
    const t = Date.now();
    sessionStorage.setItem('wk-update-tried', JSON.stringify({ v: '9.9.9', at: t }));
    expect(triedRecently('9.9.9', t + 1000)).toBe(true);
    expect(triedRecently('9.9.10', t + 1000)).toBe(false);
    expect(triedRecently('9.9.9', t + UPDATE.retryAfter + 1)).toBe(false);
  });
});
