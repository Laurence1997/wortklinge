#!/usr/bin/env python3
"""Claude 复查 · leftovers (2026-12-09, Lucas picked «把待人看的条目整理出来»).

Collects every review issue the earlier passes could not place automatically (out/apply-skipped.tsv,
out/apply-decide-skipped.tsv, out/recheck-skipped.tsv), finds the lines in the CURRENT data that each one is about,
and writes claude-review/leftover-items.json for `run.py leftover` (one more Batch pass that judges each item
against today's text). `python leftover.py apply` then applies the verdicts with status "fix" as exact, unique
substring edits and writes out/leftover-*.tsv (applied / skipped / for Lucas).
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_lexicon import slug  # noqa: E402
OUT = ROOT / 'claude-review' / 'out'
RES = ROOT / 'claude-review' / 'results'
ITEMS = ROOT / 'claude-review' / 'leftover-items.json'
GLOBS = ['data/wortschatz/*.tsv', 'src/data/*.ts', 'src/data/grammar/*.ts', 'src/core/*.ts', 'src/core/gram/*.ts']
GENERATED = re.compile(r'(-gen\.ts|lexicon\.ts|letters\.ts|drawnArt\.ts|sceneArt\.ts|npcArt\.ts|bossArt\.ts)$')
strip = lambda s: re.sub(r'[{}\[\]]', '', s)


def tsv(name):
    p = OUT / name
    return list(csv.DictReader(p.open(encoding='utf-8'), delimiter='\t')) if p.exists() else []


def files():
    out = []
    for g in GLOBS:
        out += [p for p in sorted(ROOT.glob(g)) if not GENERATED.search(p.name)]
    return out


def needles(s):
    """Searchable pieces of an issue text: whole text, its ' | ' halves, its lines, without the [ex:..] tag."""
    s = re.sub(r'^\[[^\]]+\]\s*', '', s.replace(' ⏎ ', '\n')).strip()
    pieces = [s] + [p for p in re.split(r'\s*\|\s*|\n', s)]
    pieces = [p.strip() for p in pieces if len(p.strip()) >= 6]
    out = []
    for p in pieces:
        for q in (p, strip(p)):
            if q not in out:
                out.append(q)
    return out


def window(line, needle, width=700):
    if len(line) <= 2 * width:
        return line
    i = max(0, line.find(needle))
    a, b = max(0, i - width), min(len(line), i + len(needle) + width)
    return ('…' if a else '') + line[a:b] + ('…' if b < len(line) else '')


def build():
    review = {r['key']: r for r in tsv('review-all.tsv')}
    review.update({r['key']: r for r in tsv('review-decide.tsv')})
    src = {str(p.relative_to(ROOT)): p.read_text(encoding='utf-8').split('\n') for p in files()}
    wl = src['data/wortschatz/wortschatz.tsv']
    head = wl[0].split('\t')
    items = []

    def find(texts, extra=()):
        hits = []
        for path, lines in src.items():
            for i, ln in enumerate(lines):
                for nd in texts:
                    if nd and nd in ln:
                        hits.append((path, i + 1, window(ln, nd), nd))
                        break
            if len(hits) > 6:
                break
        return hits[:4]

    def by_location(where, fix):
        segs = re.split(r'[: ]', where)
        tok = segs[2] if segs[0] == 'boss' and len(segs) > 2 else (segs[1] if len(segs) > 1 else '')
        if not tok:
            return []
        if segs[0] == 'passage' and re.fullmatch(r'h\d+', tok):
            lines = src['data/wortschatz/hoeren-6000.tsv']
            n = int(tok[1:])
            return [('data/wortschatz/hoeren-6000.tsv', n + 1, lines[n], '')] if n < len(lines) else []
        if segs[0] in ('pattern', 'boss'):
            word = segs[1] if segs[0] == 'pattern' else tok.split('-', 1)[-1]
            return [(path, i + 1, ln[:600], '') for path in ('src/data/sentenceTags.ts', 'src/data/boss2.ts')
                    for i, ln in enumerate(src[path]) if re.search(r'\b' + re.escape(word) + r'\b', ln)][:6]
        lemma = re.split(r'\s*=\s*|\s', re.sub(r'^\[[^\]]+\]\s*', '', fix).strip())[0] if fix else ''
        hits = []
        for path, lines in src.items():
            for i, ln in enumerate(lines):
                if ln.startswith(tok + '\t'):
                    nd = lemma if lemma and lemma in ln else ''
                    hits.append((path, i + 1, window(ln, nd, 900) if nd else ln[:1800], nd))
                elif path.endswith('.ts') and re.search(r"['\"]" + re.escape(tok) + r"['\"]", ln):
                    for j in range(i, min(len(lines), i + 8)):
                        hits.append((path, j + 1, lines[j][:600], ''))
                if len(hits) >= 8:
                    return hits
        return hits

    for name, kind in (('apply-skipped.tsv', 'A'), ('apply-decide-skipped.tsv', 'D')):
        for x in tsv(name):
            r = review.get(x['key'], {})
            orig, final = x['原文'], x['定稿']
            hits = find(needles(orig))
            fixed_hint = bool(find(needles(final)[:2])) if final else False
            if not hits:
                hits = by_location(x['位置'], final or orig)
            if x['位置'].startswith('card:'):
                wid = x['位置'].split(':', 1)[1].split()[0]
                for i, ln in enumerate(wl[1:], 2):
                    c = ln.split('\t')
                    if len(c) > 2 and slug(c[2].strip()) in (wid, re.sub(r'-\d$', '', wid)):
                        hits.insert(0, ('data/wortschatz/wortschatz.tsv', i, ln, ''))
                hits = hits[:8]
            items.append({'key': f"{kind}:{x['key']}", 'part': x['部分'], 'type': x['类型'], 'where': x['位置'],
                          'original': orig.replace(' ⏎ ', '\n'), 'fix': final.replace(' ⏎ ', '\n'),
                          'reason': r.get('理由', ''), 'note': r.get('复核说明', ''), 'skip': x['原因'],
                          'fixed_hint': fixed_hint, 'lines': [{'file': h[0], 'line': h[1], 'text': h[2]} for h in hits]})
    for x in tsv('recheck-skipped.tsv'):
        path, _, n = x['位置'].rpartition(':')
        lines = src.get(path, [])
        hits = [{'file': path, 'line': int(n), 'text': window(lines[int(n) - 1], '')}] if n.isdigit() and int(n) <= len(lines) else []
        items.append({'key': f"R:{x['位置']}", 'part': '', 'type': '第三遍存疑', 'where': x['位置'], 'original': '',
                      'fix': x['建议'], 'reason': x['问题'], 'note': '', 'skip': x['原因'], 'fixed_hint': False,
                      'lines': hits})
    ITEMS.write_text(json.dumps(items, ensure_ascii=False, indent=0), encoding='utf-8')
    print(f'{len(items)} items, {sum(1 for i in items if not i["lines"])} without any current line,'
          f' {sum(1 for i in items if i["fixed_hint"])} whose fix text already exists somewhere')


def apply():
    items = {i['key']: i for i in json.loads(ITEMS.read_text(encoding='utf-8'))}
    verdicts = {}
    for p in sorted(RES.glob('leftover-*.jsonl')):
        for l in p.open(encoding='utf-8'):
            v = json.loads(l)
            verdicts[v['key']] = v
    cache = {}
    applied, skipped, ask, rest = [], [], [], []
    for k, it in items.items():
        v = verdicts.get(k)
        if not v:
            skipped.append((it, {'status': 'no-verdict'}, 'no verdict'))
            continue
        if v['status'] == 'ask':
            ask.append((it, v))
            continue
        if v['status'] != 'fix':
            rest.append((it, v))
            continue
        ok_all, why = True, ''
        for e in v.get('edits', []):
            path = e['file']
            if path not in cache:
                fp = ROOT / path
                if not fp.exists() or GENERATED.search(fp.name):
                    ok_all, why = False, f'bad file {path}'
                    break
                cache[path] = fp.read_text(encoding='utf-8').split('\n')
            lines = cache[path]
            n = e['line'] - 1
            if not (0 <= n < len(lines)):
                ok_all, why = False, 'bad line'
                break
            ln = lines[n]
            if e['old'] not in ln:  # the line may have moved after an earlier edit: look nearby
                near = [j for j in range(max(0, n - 3), min(len(lines), n + 4)) if lines[j].count(e['old']) == 1]
                if len(near) != 1:
                    ok_all, why = False, 'old not in line'
                    break
                n, ln = near[0], lines[near[0]]
            if ln.count(e['old']) != 1:
                ok_all, why = False, 'old not unique in line'
                break
            new_ln = ln.replace(e['old'], e['new'])
            if new_ln.count('\t') != ln.count('\t') or (path.endswith('.ts') and any(new_ln.count(q) != ln.count(q) for q in "'`")):
                ok_all, why = False, 'tab/quote count changed'
                break
            lines[n] = new_ln
        (applied if ok_all and v.get('edits') else skipped).append((it, v, why or ('' if v.get('edits') else 'no edits')))
    # Only write files whose every edit applied cleanly: re-run from disk for the applied items alone.
    cache = {}
    for it, v, _ in applied:
        for e in v['edits']:
            p = e['file']
            cache.setdefault(p, (ROOT / p).read_text(encoding='utf-8').split('\n'))
            lines = cache[p]
            n = e['line'] - 1
            if e['old'] not in lines[n]:
                n = next(j for j in range(max(0, n - 3), min(len(lines), n + 4)) if lines[j].count(e['old']) == 1)
            lines[n] = lines[n].replace(e['old'], e['new'])
    for p, lines in cache.items():
        (ROOT / p).write_text('\n'.join(lines), encoding='utf-8')

    def w(name, rows, cols):
        with (OUT / name).open('w', encoding='utf-8') as f:
            f.write('\t'.join(cols) + '\n')
            for r in rows:
                f.write('\t'.join(str(r.get(c, '')).replace('\t', ' ').replace('\n', ' ⏎ ') for c in cols) + '\n')
    flat = lambda it, v, extra=None: {'key': it['key'], '位置': it['where'], '类型': it['type'], '原文': it['original'],
                                      '建议': it['fix'], '判定': v.get('status', ''), '说明': v.get('note_zh', ''),
                                      '改动': ' ‖ '.join(f"{e['file']}:{e['line']} {e['old']} → {e['new']}" for e in v.get('edits', [])),
                                      '问题': v.get('question_zh', ''), '选项': ' / '.join(v.get('options_zh', [])),
                                      '推荐': v.get('recommend_zh', ''), '原因': extra or ''}
    cols = ['key', '位置', '类型', '原文', '建议', '判定', '说明', '改动', '问题', '选项', '推荐', '原因']
    w('leftover-applied.tsv', [flat(i, v) for i, v, _ in applied], cols)
    w('leftover-skipped.tsv', [flat(i, v, why) for i, v, why in skipped], cols)
    w('leftover-ask.tsv', [flat(i, v) for i, v in ask], cols)
    w('leftover-rest.tsv', [flat(i, v) for i, v in rest], cols)
    from collections import Counter
    print('applied', len(applied), 'skipped', len(skipped), 'ask', len(ask), Counter(v['status'] for _, v in rest))
    print(Counter(why for _, _, why in skipped))


if __name__ == '__main__':
    {'build': build, 'apply': apply}[sys.argv[1] if len(sys.argv) > 1 else 'build']()
