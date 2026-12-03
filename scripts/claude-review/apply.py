#!/usr/bin/env python3
"""Claude 批量复查 · step 3: apply the verified corrections to the source data (Lucas 2026-12-03 «按推荐»: verdict 采纳 /
改后采纳 with confidence 4–5). Edits only hand-made sources (data/wortschatz/*.tsv, non-generated src/**/*.ts); the
generated files are rebuilt afterwards by the usual scripts. Everything it could not place goes to
claude-review/out/apply-skipped.tsv for a person; what it did goes to apply-done.tsv.

Run: python scripts/claude-review/apply.py   (idempotent only against a clean checkout: run it once)
"""
import csv
import os
import difflib
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
OUT = ROOT / 'claude-review' / 'out'
W = ROOT / 'data' / 'wortschatz'

FILES = {
    'cards': ['data/wortschatz/beispiele-6000.tsv', 'data/wortschatz/beispiele.tsv', 'data/wortschatz/wortschatz.tsv',
              'data/wortschatz/beispiele-nachtrag-2026-11-27.tsv', 'data/wortschatz/beispiele-grammatik-b2.tsv',
              'data/wortschatz/beispiele-praep-nachtrag.tsv', 'data/wortschatz/perfekt-v1.tsv',
              'src/data/examples1.ts', 'src/data/examples2.ts', 'src/data/examples3.ts', 'src/data/examples4.ts'],
    'passages': ['data/wortschatz/hoeren-6000.tsv', 'data/wortschatz/hoeren-b2.tsv'],
    'articles': ['data/wortschatz/artikel-b1.tsv', 'data/wortschatz/artikel-b2.tsv', 'data/wortschatz/artikel-b2-original.tsv',
                 'data/wortschatz/artikel-c1.tsv'],
    'letters': ['data/wortschatz/briefe-1.0.tsv'],
}
GENERATED = re.compile(r'(-gen\.ts|lexicon\.ts|letters\.ts|drawnArt\.ts|sceneArt\.ts|npcArt\.ts|bossArt\.ts)$')
misc = ['data/wortschatz/verben-praeposition.tsv', 'data/wortschatz/perfekt-v1.tsv', 'data/wortschatz/satzmuster-v1.tsv',
        'data/wortschatz/satzmuster-beispiele.tsv', 'data/wortschatz/b2-aushaenge.tsv', 'data/wortschatz/saetze-v1.tsv']
for g in ('src/data/*.ts', 'src/data/grammar/*.ts', 'src/core/*.ts', 'src/core/gram/*.ts'):
    misc += [str(p.relative_to(ROOT)) for p in sorted(ROOT.glob(g)) if not GENERATED.search(p.name)]
FILES['misc'] = misc

line_map = {}
olines = {}  # (path, original line) -> current line
orig = {}   # path -> original text (snapshot)
cur = {}    # path -> current text


def text(path):
    if path not in cur:
        cur[path] = orig[path] = (ROOT / path).read_text(encoding='utf-8')
    return cur[path]


strip = lambda s: re.sub(r'[{}\[\]]', '', s)
CJK = re.compile(r'[　-鿿＀-￯]')


def patches(old, new, ctx=12):
    """Small (old_context, new_context) edits that turn old into new."""
    sm = difflib.SequenceMatcher(None, old, new, autojunk=False)
    ops = [o for o in sm.get_opcodes() if o[0] != 'equal']
    out, groups = [], []
    for o in ops:
        if groups and o[1] - groups[-1][-1][2] < 2 * ctx:
            groups[-1].append(o)
        else:
            groups.append([o])
    for g in groups:
        i1, i2, j1, j2 = g[0][1], g[-1][2], g[0][3], g[-1][4]
        a, b = max(0, i1 - ctx), min(len(old), i2 + ctx)
        out.append((old[a:b], old[a:i1] + new[j1:j2] + old[i2:b]))
    return out


def lines_with(path, needle, source):
    return [ln for ln in source.split('\n') if needle in ln]


def apply_text(path, old, new, full_field, near=None):
    """Apply one correction inside the lines of `path` that hold `old`. Returns a reason string on failure, '' on success."""
    o_src = orig[path] if path in orig else text(path)
    text(path)
    if path not in olines:
        olines[path] = o_src.split('\n')
    hit = [ln for ln in olines[path] if old in ln and (not near or any(n in ln for n in near))]
    if not hit:
        return 'notfound'
    done = 0
    for ln in hit:
        target = old
        if full_field:
            segs = [s.strip('"') for s in re.split(r'\t|｜', ln) if old in s]
            if not segs:
                return 'noseg'
            target = segs[0]
            if difflib.SequenceMatcher(None, target, new, autojunk=False).ratio() < 0.5:
                return 'fullfield-mismatch'
        if path.endswith('.ts'):
            for q in ("'", '"', '`'):
                if new.count(q) != target.count(q):
                    return 'quote-change-in-ts'
        if target == new:
            return 'same'
        cur_ln = line_map.get((path, ln), ln)  # an earlier correction may have changed this line already
        new_ln = cur_ln
        for a, b in patches(target, new):
            if len(a) - len(b) > 60:
                return 'big-deletion'
            if new_ln.count(a) != 1:
                return 'ctx-not-unique'
            new_ln = new_ln.replace(a, b)
        if new_ln.count('"') != cur_ln.count('"') or new_ln.count('\t') != cur_ln.count('\t'):
            return 'quote-or-tab-change'
        if cur_ln not in cur[path]:
            return 'line-changed'
        cur[path] = cur[path].replace(cur_ln, new_ln, 1)
        line_map[(path, ln)] = new_ln
        done += 1
    return '' if done else 'notfound'


def set_cells(part, old, values, start_col=None):
    """Find TSV lines where `old` is a whole cell and overwrite that cell and the following ones with `values`."""
    ok = False
    for path in FILES[part]:
        if not path.endswith('.tsv'):
            continue
        t = text(path)
        if old not in orig[path]:
            continue
        lines = cur[path].split('\n')
        for i, ln in enumerate(lines):
            cells = ln.split('\t')
            ks = [j for j, c in enumerate(cells) if c == old] or [j for j, c in enumerate(cells) if old in c and not CJK.search(c)]
            if len(ks) == 1:
                k = ks[0]
                if start_col:
                    hdr = cur[path].split('\n', 1)[0].split('\t')
                    if start_col not in hdr:
                        continue
                    k = hdr.index(start_col)
                if k + len(values) > len(cells):
                    continue
                cells[k:k + len(values)] = values
                lines[i] = '\t'.join(cells)
                ok = True
        cur[path] = '\n'.join(lines)
    if not ok and len(values) == 2 and len(strip(old)) >= 12 and len(old.split()) >= 3:
        # hand-written example files: 'German with {blank}|中文' inside one string literal
        for path in FILES[part]:
            if not path.endswith('.ts'):
                continue
            t = text(path)
            m = list(re.finditer(r"'([^'|]*" + re.escape(old) + r"[^'|]*)\|([^']*)'", t))
            if len(m) == 1 and "'" not in values[0] + values[1] and '{' in values[0]:
                cur[path] = t[:m[0].start()] + "'" + values[0] + '|' + values[1] + "'" + t[m[0].end():]
                ok = True
    return ok


# ---- card fields -------------------------------------------------------------------------------------------------
from build_lexicon import slug  # noqa: E402

_wl = (W / 'wortschatz.tsv').read_text(encoding='utf-8').split('\n')
header = _wl[0].split('\t')
rows = [dict(zip(header, l.split('\t'))) for l in _wl[1:] if l.strip()]
assert all(len(l.split('\t')) == len(header) for l in _wl[1:] if l.strip()), 'wortschatz.tsv has quoted tabs'
by_id = defaultdict(list)
for r in rows:
    by_id[slug(r['原形'].strip())].append(r)
row_changed = set()
conj_fix = {}

LABEL = re.compile(r'^(中文|德语释义|复数|完成时|现在时(?: ich/du/er/wir/ihr/sie)?|词性)\s*[:：]?\s*')


def card_field(x, final):
    wid = x['位置'].split(':', 1)[1].split()[0]
    cands = by_id.get(wid, [])
    if len(cands) != 1:
        return 'card-row-ambiguous'
    r = cands[0]
    o = x['原文'].strip()
    m = LABEL.match(o)
    label = m.group(1) if m else ''
    ov, nv = LABEL.sub('', o).strip(), LABEL.sub('', final).strip()
    toks = nv.split()
    if label.startswith('现在时') or (len(toks) == 6 and not CJK.search(nv) and all(re.fullmatch(r"[a-zäöüß_]+", t) for t in toks)):
        if len(toks) != 6 or not all(re.fullmatch(r"[a-zäöüß_]+", t) for t in toks):
            return 'conj-format'
        conj_fix[r['原形'].strip()] = nv
        return ''
    if label == '中文' or (not label and CJK.search(ov) and ov == r['中文'].strip()):
        if not CJK.search(nv):
            return 'zh-format'
        r['中文'] = nv
        row_changed.add(r['排名'])
        return ''
    if label == '德语释义' or (not label and ov == r['德语释义'].strip() and ov):
        if CJK.search(nv) or not nv:
            return 'def-format'
        r['德语释义'] = nv
        row_changed.add(r['排名'])
        return ''
    if label == '复数':
        if re.fullmatch(r'(无复数|—|-|—（无复数）|kein Pl\.?)', nv) or '无复数' in nv:
            r['复数'] = ''
            if 'kein Pl' not in r['卡片']:
                r['卡片'] = re.sub(r', die .*$', '', r['卡片']) + ', kein Pl.'
        else:
            pl = re.sub(r'^die\s+', '', nv)
            if not re.fullmatch(r"[A-Za-zÄÖÜäöüß-]+", pl):
                return 'plural-format'
            r['复数'] = pl
            r['卡片'] = re.sub(r'(, die )[^,]*$', r'\g<1>' + pl, r['卡片']) if ', die ' in r['卡片'] else r['卡片'].replace(', kein Pl.', '') + ', die ' + pl
        row_changed.add(r['排名'])
        return ''
    if label == '完成时':
        mm = re.fullmatch(r'(haben|sein)\s*\+\s*([A-Za-zäöüß]+)', nv)
        if not mm:
            return 'perfekt-multi'
        aux = {'haben': 'hat', 'sein': 'ist'}[mm.group(1)]
        parts = [p.strip() for p in r['动词三形'].split('·')]
        if len(parts) != 3:
            return 'perfekt-format'
        parts[2] = f'{aux} {mm.group(2)}'
        r['动词三形'] = ' · '.join(parts)
        r['卡片'] = re.sub(r'(hat|ist) [A-Za-zäöüß]+\)$', f'{aux} {mm.group(2)})', r['卡片'])
        row_changed.add(r['排名'])
        return ''
    am = re.fullmatch(r'(der|die|das)\s+(\S+)', ov)
    bm = re.fullmatch(r'(der|die|das|der/die|der/das|die/das)\s+(\S+)', nv)
    if am and bm and am.group(2) == bm.group(2) and am.group(2) == r['原形'].strip():
        r['冠词'] = bm.group(1)
        r['卡片'] = re.sub(r'^(der|die|das)(/(der|die|das))?\b', bm.group(1), r['卡片'])
        row_changed.add(r['排名'])
        return ''
    return 'card-field-manual'


# ---- main ----------------------------------------------------------------------------------------------------------
INPUT = os.environ.get('CR_INPUT', 'review-all.tsv')  # decide pass: review-decide.tsv
TAG = os.environ.get('CR_TAG', '')
issues = [x for x in csv.DictReader((OUT / INPUT).open(encoding='utf-8'), delimiter='\t')
          if x['复核'] in ('采纳', '改后采纳') and x['把握'] in ('4', '5')]
issues = [{**x, '原文': x['原文'].replace(' ⏎ ', '\n'), '复核后定稿': x['复核后定稿'].replace(' ⏎ ', '\n'), '建议': x['建议'].replace(' ⏎ ', '\n')} for x in issues]
done, skipped = [], []
premarked = []  # (path, plain sentence, braced sentence) for blank-only fixes

for x in issues:
    final = (x['复核后定稿'] or x['建议']).strip()
    old = x['原文'].strip()
    why = ''
    sent = re.match(r'^\[(ex|perf):[^\]]+\]\s*(.*?)\s*\|\s*(.*)$', old)
    wid0 = re.sub(r'-2$', '', x['位置'].split(':')[1]) if ':' in x['位置'] else ''
    if x['部分'] == 'cards' and len(by_id.get(wid0, [])) > 1:
        skipped.append({**x, '定稿': final, '原因': 'homonym-card'})
        continue
    if x['位置'].startswith('card:') and not sent:
        why = card_field(x, final)
    else:
        if not sent and ' | ' in old:
            sent = re.match(r'^()(.*?)\s*\|\s*(.*)$', old)
        if not sent and ' | ' in final and not CJK.search(old) and ' | ' not in old:
            # German sentence replaced by a new sentence with its own Chinese: overwrite 例句 and 例句中文 together.
            de, zh = [t.strip() for t in final.split(' | ', 1)]
            okc = set_cells(x['部分'], strip(old), [strip(de), zh]) if len(strip(old)) >= 8 else False
            okc = okc or set_cells(x['部分'], old, [de, zh])
            (done if okc else skipped).append({**x, '定稿': final, '原因': '' if okc else 'pair-notfound'})
            continue
        if not sent and ' | ' in final and CJK.search(old):
            final = final.split(' | ', 1)[1].strip()
        if not sent and x['位置'].endswith('错项') and ' / ' in final and ' / ' not in old:
            okc = set_cells(x['部分'], old, [v.strip() for v in final.split(' / ')][:2], start_col='错项1')
            (done if okc else skipped).append({**x, '定稿': final, '原因': '' if okc else 'option-notfound'})
            continue
        if sent:  # whole card example line quoted: "[ex:..] German | 中文"
            fm = re.match(r'^(?:\[[^\]]+\]\s*)?(.*?)\s*\|\s*(.*)$', final)
            if not fm:
                why = 'exline-format'
            else:
                pairs = [(sent.group(2), fm.group(1)), (sent.group(3), fm.group(2))]
                near_de = [sent.group(2).strip(), strip(sent.group(2).strip())]
        else:
            pairs = [(old, final)]
        if not why:
            # Multi-line passages: compare line by line.
            if '\n' in old or '\n' in final:
                ol, nl = [l.strip() for l in old.split('\n')], [l.strip() for l in final.split('\n')]
                pairs = list(zip(ol, nl)) if len(ol) == len(nl) else [(old.replace('\n', '｜'), final.replace('\n', '｜'))]
            results = []
            if not sent:
                near_de = None
            for pi, (o, n) in enumerate(pairs):
                o, n = o.strip(), n.strip()
                if o == n:
                    continue
                full = len(n) > 1.6 * len(o) + 10
                blank_only = strip(o) == strip(n)
                res = 'notfound'
                for path in FILES[x['部分']]:
                    text(path)
                    for oo, nn in ((o, n), (strip(o), strip(n))):
                        if oo not in orig[path]:
                            continue
                        if blank_only and oo == strip(o):
                            if path.endswith('.tsv') and '例句' in orig[path].split('\n', 1)[0]:
                                premarked.append((path, oo, re.sub(r'[\[\]]', '', n)))
                                res = 'ok'
                            elif res != 'ok':
                                res = 'blank-only-no-tsv'
                            break
                        r = apply_text(path, oo, nn, full, near_de if (sent and pi == 1) else None)
                        if r == '':
                            res = 'ok'
                        elif res != 'ok':
                            res = r
                        break
                results.append(res)
                if sent and pi == 0 and res != 'ok' and not blank_only:
                    break  # German not placed: do not touch its Chinese either
            why = next((r for r in results if r != 'ok'), '') if results else 'same'
    (done if not why else skipped).append({**x, '定稿': final, '原因': why})

# Blank-only fixes: the sentence keeps its braces in the TSV; build_lexicon.mark() keeps a pre-marked blank.
for path, plain, braced in premarked:
    src = cur[path]
    cells = src.split('\n')
    for i, ln in enumerate(cells):
        parts = ln.split('\t')
        if plain in parts:
            parts[parts.index(plain)] = braced
            cells[i] = '\t'.join(parts)
    cur[path] = '\n'.join(cells)

for path, t in cur.items():
    if t != orig[path]:
        (ROOT / path).write_text(t, encoding='utf-8')

if row_changed:
    # wortschatz.tsv may also have been patched for example sentences above: change only the card fields of each row.
    lines = (W / 'wortschatz.tsv').read_text(encoding='utf-8').split('\n')
    upd = {r['排名']: r for r in rows if r['排名'] in row_changed}
    ri = header.index('排名')
    for i, ln in enumerate(lines[1:], 1):
        parts = ln.split('\t')
        if len(parts) == len(header) and parts[ri] in upd:
            for k in ('中文', '德语释义', '复数', '卡片', '冠词', '动词三形'):
                parts[header.index(k)] = upd[parts[ri]][k]
            lines[i] = '\t'.join(parts)
    (W / 'wortschatz.tsv').write_text('\n'.join(lines), encoding='utf-8')

if conj_fix:
    p = W / 'konjugation-korrektur.tsv'
    old_rows = dict(l.split('\t', 1) for l in p.read_text(encoding='utf-8').splitlines()[1:]) if p.exists() else {}
    old_rows.update(conj_fix)
    p.write_text('原形\t现在时\n' + ''.join(f'{k}\t{v}\n' for k, v in sorted(old_rows.items())), encoding='utf-8')

cols = ['部分', '类型', '位置', '原文', '定稿', '把握', '原因', 'key']
for name, lst in ((f'apply{TAG}-done.tsv', done), (f'apply{TAG}-skipped.tsv', skipped)):
    with (OUT / name).open('w', encoding='utf-8') as f:
        f.write('\t'.join(cols) + '\n')
        for x in lst:
            f.write('\t'.join(str(x.get(c, '')).replace('\t', ' ').replace('\n', ' ⏎ ') for c in cols) + '\n')
from collections import Counter
print(f'applied {len(done)}, skipped {len(skipped)}, card rows changed {len(row_changed)}, conj fixes {len(conj_fix)}, blank-only {len(premarked)}')
print(Counter(x['原因'] for x in skipped).most_common())
print(Counter(x['部分'] for x in done))
