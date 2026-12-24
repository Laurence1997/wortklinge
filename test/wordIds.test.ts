// Every save keeps its words by id. An id comes from the 原形 in data/wortschatz/wortschatz.tsv, so renaming a word there
// would lose what a player has learned of it, unless KEEP_ID (scripts/build_lexicon.py) keeps the old id (1.0.111).
import { describe, expect, it } from 'vitest';
import ids from './fixtures/word-ids.txt?raw';
import { WORD_BY_ID } from '../src/data/words';

describe('word ids', () => {
  it('no word that a save may hold has lost its id', () => {
    const old = ids.trim().split(/\s+/);
    expect(old.length).toBe(8035);
    expect(old.filter((id) => !WORD_BY_ID[id])).toEqual([]);
  });

  it('keeps the old id of the words that were given their dictionary form', () => {
    const now = Object.fromEntries(['ander', 'letzt', 'naechst', 'meist', 'ober', 'innerer', 'link', 'jugendliche', 'angestellte', 'thai', 'nachhinein', 'asiate'].map((id) => [id, WORD_BY_ID[id].de]));
    expect(now).toEqual({
      ander: 'andere', letzt: 'letzte', naechst: 'nächste', meist: 'meiste', ober: 'obere', innerer: 'innere', link: 'linke',
      jugendliche: 'jugendlich', angestellte: 'angestellt', thai: 'thailändisch', nachhinein: 'im Nachhinein', asiate: 'Asiat',
    });
  });
});
