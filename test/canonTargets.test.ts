import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { canonTargets } from '../src/net/aiTutor';

// 1.0.17 (Lucas 11-28): AI 对话里写 gepaeck 没算用上。ae/oe/ue/ss 和大小写不算错。
const find = (de: string) => WORDS.find((w) => w.de === de)!;

describe('canonTargets', () => {
  it('turns ae/oe/ue/ss and case of a target back into its spelling', () => {
    const g = find('Gepäck');
    expect(g).toBeTruthy();
    expect(canonTargets('Wo ist mein gepaeck?', [g])).toBe('Wo ist mein Gepäck?');
    expect(canonTargets('GEPÄCK fehlt.', [g])).toBe('Gepäck fehlt.');
    expect(canonTargets('Die Farbe des gepaecks', [g])).toBe('Die Farbe des Gepäcks');
  });
  it('leaves other words and verbs alone, keeps a capital at the start', () => {
    const g = find('Gepäck');
    expect(canonTargets('Ich gehe nach Hause.', [g])).toBe('Ich gehe nach Hause.');
    const v = WORDS.find((w) => w.pos === 'v' && w.de === 'fahren')!;
    expect(canonTargets('Faehrst du morgen?', [v])).toBe('Fährst du morgen?');
    expect(canonTargets('du faehrst', [v])).toBe('du fährst');
  });
  it('does not make a verb out of a noun target', () => {
    const e = find('Ende');
    if (e) expect(canonTargets('Der Film endet bald.', [e])).toBe('Der Film endet bald.');
  });
});
