import { describe, it, expect } from 'vitest';
import { contextBook } from '../src/core/formSlip';
describe('contextBook (三角度体检 9)', () => {
  it('picks the entry by the sentence', () => {
    expect(contextBook('Darf ich mich ___ ?', 'vorstellen')).toBe('modal');
    expect(contextBook('Ich muss morgen früh ___ .', 'aufstehen')).toBe('modal');
    expect(contextBook('Er hat sich gestern ___ .', 'vorgestellt')).toBe('perfekt');
    expect(contextBook('Wir sind nach Berlin ___ .', 'gefahren')).toBe('perfekt');
    expect(contextBook('Das Haus wurde 1900 ___ .', 'gebaut')).toBe('passive');
    expect(contextBook('Morgen wird es ___ .', 'regnen')).toBe('future');
    expect(contextBook('Ich würde gern ___ .', 'kommen')).toBe('k2');
    expect(contextBook('Ich habe keine Lust, ___ .', 'aufzuräumen')).toBe('zuInf');
    expect(contextBook('Es ist schwer, das zu ___ .', 'verstehen')).toBe('zuInf');
    expect(contextBook('Er ___ jeden Tag.', 'arbeitet')).toBeNull();
    expect(contextBook('Kannst du, wenn er ___ , anrufen?', 'kommt')).toBeNull();
  });
});
