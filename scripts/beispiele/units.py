#!/usr/bin/env python3
"""Review units for scripts/claude-review/beispiele_pick.py: per word its sentences and Tatoeba candidates. See cands.py."""
import json, gzip, re, sys
words = json.load(open(sys.argv[1]))
ex = json.load(open(sys.argv[2]))
cands = json.load(open(sys.argv[3]))
band = lambda l: 'A1' if l <= 30 else 'A2' if l <= 80 else 'B1' if l <= 120 else 'B2'
POS = {'n': 'noun', 'v': 'verb', 'adj': 'adjective', 'phr': 'adverb/phrase/small word', 'name': 'name', 'num': 'number', 'q': 'question word'}
out = []
seen = set()
for w in words:
    if w['id'] in seen: continue
    seen.add(w['id'])
    have = ex.get(w['id'], [])
    cs = cands.get(w['id'], [])
    if not have and not cs: continue
    card = ', '.join(x for x in [((w.get('art') or '') + ' ' + w['de']).strip() if w['pos'] == 'n' else w['de'], ('Pl. ' + w['pl']) if w.get('pl') else '', w.get('three') or '', w.get('comp') or ''] if x)
    n_c = 4 if len(have) >= 3 else 8
    out.append({'id': w['id'], 'de': w['de'], 'card': card, 'pos': POS.get(w['pos'], w['pos']), 'zh': w['zh'], 'band': band(w['lvl']), 'target': 3,
                'existing': [{'k': f'e{i}', 'de': l.split('|')[0], 'zh': l.split('|')[1] if '|' in l else ''} for i, l in enumerate(have)],
                'cands': [{'k': f'c{i}', 'de': c['de'], 'zh': c['zh'], 'tid': c['tid'], 'user': c['user'], 'lic': c['lic']} for i, c in enumerate(cs[:n_c])]})
p = sys.argv[4]
with gzip.open(p, 'wt', encoding='utf-8') as f:
    for u in out:
        f.write(json.dumps(u, ensure_ascii=False) + '\n')
print(len(out), sum(len(u['existing']) for u in out), sum(len(u['cands']) for u in out))
