// 规律书 text (Lucas 2026-12-04): 一句话 / 为什么 / 常见坑 for each entry of src/ui/rulesBook.ts, and the items of the
// entries that had no page before. Drafted with Claude (scripts/rulesbook/gen.py), checked by a second pass and by hand.
import type { Item } from '../ui/rulesBoard';

export interface BookText {
  intro?: string;
  /** 一句话: the rule in one sentence. */
  one?: string;
  /** 为什么: the reason behind the rule (Lucas: knowing why makes it stick). */
  why?: string;
  /** 形象地记: a picture or comparison that makes the rule stick (Lucas: 形象、深刻理解). */
  pic?: string;
  /** 常见坑: typical mistakes of Chinese learners, each with ✗ and the right form. */
  pit?: string[];
  items?: Item[];
}

export const BOOK_TEXT: Record<string, BookText> = {};
