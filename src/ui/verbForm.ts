// 语法书搜索 (1.0.114): a verb form typed as it was read or heard (trank, gekommen, hilft, wurde operiert). The book's
// tables show the usual verbs only; this knows every verb of the game and names the page that explains the form.
import { praetForms, praetFull } from '../core/gram/praet';
import { pastOf } from '../data/past';
import { PERFEKT } from '../data/perfekt';
import { CONJ, PERSONS } from '../data/verbs';

export interface VerbForm {
  /** The entry that explains the form. */
  page: string;
  /** 「trank：trinken 的过去式（trinken · trank · getrunken）」 */
  note: string;
}
interface Row {
  inf: string;
  name: '过去式' | '过去分词' | '现在时' | '可分动词' | '三个形式';
  /** The Partizip II goes with sein. */
  sein: boolean;
}

const PAGE: Record<Row['name'], string> = { 过去式: 'praet', 过去分词: 'perfekt', 现在时: 'ablaut', 可分动词: 'sep', 三个形式: 'verbForms' };
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
/** The listed participle only: never guessed (data/past.ts). */
const ppOf = (inf: string) => PERFEKT[inf]?.pp ?? pastOf(inf)?.pp;

let FORMS: Map<string, Row[]> | null = null;
function forms(): Map<string, Row[]> {
  if (FORMS) return FORMS;
  FORMS = new Map();
  const add = (form: string, row: Row) => {
    const k = key(form);
    const rows = FORMS!.get(k) ?? [];
    if (!rows.some((r) => r.inf === row.inf && r.name === row.name)) FORMS!.set(k, [...rows, row]);
  };
  for (const [inf, c] of Object.entries(CONJ)) {
    const past = pastOf(inf);
    const pp = ppOf(inf);
    const sein = PERFEKT[inf]?.aux === 'sein' || past?.aux?.[0] === 'ist';
    if (past) for (const p of PERSONS) for (const f of praetForms(inf, p)) add(f, { inf, name: '过去式', sein });
    if (pp) add(pp, { inf, name: '过去分词', sein });
    if (c.forms.er.includes(' ') && !inf.includes(' ')) for (const p of PERSONS) add(c.forms[p], { inf, name: '可分动词', sein });
    else if (c.strong) for (const p of ['du', 'er'] as const) add(c.forms[p], { inf, name: '现在时', sein });
    // An irregular infinitive: its three forms.
    if (past?.pp) add(inf, { inf, name: '三个形式', sein });
  }
  return FORMS;
}

/** hat / ist gekommen, war gegangen, wurde operiert: the helping verb says which page. */
const HELPERS: Array<[words: RegExp, name: string, page: string]> = [
  [/^(?:habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)$/, '完成时', 'perfekt'],
  [/^(?:hatte|hattest|hatten|hattet|war|warst|waren|wart)$/, '过去完成时', 'plq'],
  [/^(?:werde|wirst|wird|werden|werdet|wurde|wurdest|wurden|wurdet)$/, '被动', 'passive'],
];

/** The forms the query may be, one per page; [] when it is no verb form of the game. A pronoun in it is left out (er hat
 *  getrunken). */
export function verbForms(query: string[]): VerbForm[] {
  const words = query.length > 1 ? query.filter((x) => !/^(?:ich|du|er|sie|es|wir|ihr|man)$/.test(x)) : query;
  const said = words.join(' ');
  if (key(said).length < 2) return [];
  const list = (rows: Row[]) => [...new Set(rows.map((r) => r.inf))];
  const out = new Map<string, VerbForm>();
  const helper = words.length === 2 ? HELPERS.find(([re]) => re.test(words[0])) : undefined;
  const pps = helper ? (forms().get(key(words[1])) ?? []).filter((r) => r.name === '过去分词') : [];
  if (helper && pps.length) {
    // ist geschlossen: a verb with haben, so not the Perfekt but the state (Zustandspassiv).
    const state = /^(?:bin|bist|ist|sind|seid|war)/.test(words[0]) && !pps.some((r) => r.sein);
    const [, name, page] = state ? ['', '状态被动', 'passive'] : helper;
    return [{ page, note: `${said}：${list(pps).slice(0, 3).join('、')} 的${name}` }];
  }
  for (const name of Object.keys(PAGE) as Row['name'][]) {
    const infs = list((forms().get(key(said)) ?? []).filter((r) => r.name === name));
    if (!infs.length) continue;
    const three = `${infs[0]} · ${praetFull(infs[0], 'er')}${ppOf(infs[0]) ? ` · ${ppOf(infs[0])}` : ''}`;
    const verbs = infs.slice(0, 3).join('、');
    const what = name === '可分动词' ? `可分动词 ${verbs}` : `${verbs} 的${name}`;
    out.set(PAGE[name], { page: PAGE[name], note: name === '三个形式' ? three : `${said}：${what}${infs.length === 1 ? `（${three}）` : ''}` });
  }
  return [...out.values()];
}
