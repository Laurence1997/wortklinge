import { describe, expect, it } from 'vitest';
import { isConflict } from '../src/net/cloud';

// 电脑版离线 (1.0.100): when both this computer and the cloud moved on since they last agreed, the player picks.
describe('isConflict', () => {
  const seen = { uid: 'u', saved: 100, pushing: [150] };
  it('no note (old browser): old rule', () => expect(isConflict(null, 300, 200)).toBe(false));
  it('only this computer moved (offline play): upload', () => expect(isConflict(seen, 300, 100)).toBe(false));
  it('only the cloud moved (played elsewhere): take the cloud', () => expect(isConflict(seen, 100, 200)).toBe(false));
  it('both moved: ask', () => {
    expect(isConflict(seen, 300, 200)).toBe(true);
    expect(isConflict(seen, 200, 300)).toBe(true);
  });
  it('an upload whose answer was lost is ours, not a conflict', () => expect(isConflict(seen, 300, 150)).toBe(false));
  it('same save on both sides', () => expect(isConflict(seen, 300, 300)).toBe(false));
});
