// 命令式放进句子 (1.0.115, 游戏设计「母语老师检查后补的题」): the requests in the example sentences, the verb left out
// (___ bitte das Fenster zu! (du，zumachen) → Mach). «Geben Sie mir bitte …», most of the old questions, asked for the
// accusative of the noun, not for a form of the verb.

import { CONJ } from '../../data/verbs';
import { WORDS } from '../../data/words';
import type { Word } from '../types';
import { imperative, type Whom } from './imperative';
import { exampleLines } from './lines';
import type { GramTask } from './task';
import { formsOf } from './weil';

const WHOM: Whom[] = ['du', 'ihr', 'Sie'];
const REGION = new Map(WORDS.filter((w) => w.pos === 'v').map((w) => [w.de, w.region ?? 1]));

interface Hit {
  inf: string;
  whom: Whom;
  particle: string;
  forms: string[];
}
let IMP_OF: Map<string, Hit[]> | null = null;
/** An imperative without its prefix → the verbs and the person it can be (mach → machen, zumachen; du). */
function impVerbs(form: string): Hit[] {
  if (!IMP_OF) {
    IMP_OF = new Map();
    for (const inf of Object.keys(CONJ))
      for (const whom of WHOM) {
        const x = imperative(inf, whom);
        for (const f of x?.forms ?? []) IMP_OF.set(f, [...(IMP_OF.get(f) ?? []), { inf, whom, particle: x!.particle, forms: x!.forms }]);
      }
  }
  return IMP_OF.get(form) ?? [];
}

/** Not a request although it opens with such a form: Kommt drauf an. Macht nichts! Geht klar. Danke. Bin gleich da. */
const SUBJECT = /^(ich|du|er|es|wir|ihr|man|der|die|das|den|dem|ein|eine|einen)$/;
const NO_REQUEST = /^(Meine? |Einige |Liebe |Weich auf|Halt!|Macht nichts|Macht Spaß|Geht |Kommt (drauf|darauf|vor|nicht in Frage)|Scheint |Heißt |Passt |Stimmt |Klingt |Sieht |Schmeckt |Danke\b|Hört sich |Freut |Tut |Liegt )/;

/** Look like a finite verb and are none here (hier, weit, laut …). */
const NO_VERB = /^(bitte|laut|weit|fort|fest|wert|statt|recht|alt|satt|kaputt|bereit|breit|bekannt|heute|gut|acht|nicht|seit|mit|leicht|schlecht|sonst|selbst|sofort|dort|jetzt|erst|zuerst|bald|kurz|leid)$/;

/** The request a sentence opens with: its verb, whom it is said to, where it stands. */
export function requestIn(de: string, zh: string): (Hit & { form: string; at: number }) | null {
  const m = /^((?:Bitte|Komm,|Also,|Na,|So,|Los,|Und|Oh,|Kinder,|Leute,) )?([A-ZÄÖÜa-zäöüß]+)([ ,][^.!?;:]*)?[.!;:]/.exec(de);
  if (!m || /^(我|咱)/.test(zh) || NO_REQUEST.test(de)) return null;
  const at = (m[1] ?? '').length;
  if (m[1] ? !/^[a-zäöüß]/.test(m[2]) : !/^[A-ZÄÖÜ]/.test(m[2])) return null;
  const form = m[2].charAt(0).toLowerCase() + m[2].slice(1);
  if (form === 'bitte') return null;
  const clause = (m[3] ?? '').split(',')[0].trim();
  const after = clause.split(' ').filter(Boolean);
  const polite = after[0] === 'Sie';
  // Liebe auf den ersten Blick gibt es wirklich. Einige Stunden verstrichen.: the verb comes later, this is none.
  if (!/^(sei|seid|seien)$/.test(form) && after.some((t, i) => /^[a-zäöüß]/.test(t) && !NO_VERB.test(t) && !/^(und|oder)$/.test(after[i - 1] ?? '') && [...formsOf(t)].some((x) => /^(er|sie):/.test(x)) && !formsOf(t).has('inf'))) return null;
  // Steigen Sie an der nächsten Station aus und …: the prefix ends the first of two requests.
  const join = after.findIndex((t) => /^(und|oder)$/.test(t));
  const ends = [after[after.length - 1] ?? '', after[join - 1] ?? ''];
  const fits = impVerbs(form).filter((x) => {
    if (polite !== (x.whom === 'Sie')) return false;
    // Kommt! is ihr only if somebody says so (你们, Kinder, euch): it is also er kommt.
    if (x.whom === 'ihr' && !(/你们|大家|各位|孩子们|同学/.test(zh) || /\b(euch|eure[nmrs]?|euer|Kinder|Leute|alle)\b/.test(de))) return false;
    return x.particle ? ends.includes(x.particle.split(' ').pop()!) : true;
  });
  if (!polite && SUBJECT.test(after[0] ?? '') && fits.some((x) => x.whom === 'ihr')) return null;
  const whole = fits.filter((x) => x.particle);
  const pick = whole.length ? whole : fits;
  const infs = new Set(pick.map((x) => x.inf));
  return infs.size === 1 ? { ...pick[0], form, at } : null;
}

/** On a verb monster its own imperative, on the others that of a verb met by then. */
export function impAll(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const r = requestIn(de, zh);
    if (!r || (w.pos === 'v' ? r.inf !== w.de : !((REGION.get(r.inf) ?? 1) <= Math.max(w.region ?? 1, 3)))) continue;
    const as = (f: string) => (r.at === 0 ? f.charAt(0).toUpperCase() + f.slice(1) : f);
    const alts = r.forms.filter((f) => f !== r.form).map(as);
    out.push({
      sys: 'imp',
      prompt: `命令式：用括号里的人称和动词填空（${r.whom}，${r.inf}） · ${zh}`,
      focus: `${de.slice(0, r.at)}___${de.slice(r.at + r.form.length)}`,
      answer: as(r.form),
      alts: alts.length ? alts : undefined,
      tier: 1,
      rule: impRule(r),
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
}

/** One line on how this very form is made. */
function impRule(r: Hit): string {
  const f = r.forms[0];
  const shown = `${f.charAt(0).toUpperCase()}${f.slice(1)}${r.whom === 'Sie' ? ' Sie' : ''} …${r.particle ? ` ${r.particle}` : ''}!`;
  if (r.inf === 'sein') return 'sein 的命令式是特别的：Sei …!（du）、Seid …!（ihr）、Seien Sie …!（Sie）';
  if (r.whom === 'Sie') return `对 Sie 说：原形放句首，后面跟 Sie：${shown}`;
  if (r.whom === 'ihr') return `对 ihr 说：ihr 的变位去掉 ihr：${shown}`;
  const du = CONJ[r.inf].forms.du.split(' ')[0];
  const er = CONJ[r.inf].forms.er.split(' ')[0];
  if (!r.inf.slice(r.particle.replace(/ /g, '').length).startsWith(f.replace(/e$/, ''))) return `对 du 说：du ${du} 去掉 du 和 -st：${shown}（e 变 i 的动词照换，不加 -e）`;
  if (/[äöü]/.test(er) && !/[äöü]/.test(f)) return `对 du 说：用词干，${du} 里的变音不要：${shown}`;
  if (f.endsWith('e')) return `对 du 说：词干以 t、d 或不好念的辅音结尾，要加 -e：${shown}`;
  return `对 du 说：用词干，不要 -st，也不要 du：${shown}`;
}
