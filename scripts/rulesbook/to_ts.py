#!/usr/bin/env python3
"""rulesbook-gen/out/ch*.json (final, after fix) → src/data/rulesBookText.ts. Empty fields are dropped."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'rulesbook-gen' / 'out'
stage = sys.argv[1] if len(sys.argv) > 1 else ''  # '' = final ch{n}.json, or 'check' / 'draft'
spec = json.loads((ROOT / 'rulesbook-gen' / 'spec.json').read_text())
spec2 = json.loads((ROOT / 'rulesbook-gen' / 'spec2.json').read_text())
has_page = {e['id']: e['hasPage'] for c in spec2 for e in c['entries']}
files = [OUT / (f'ch{c["chapter"]["n"]}.{stage}.json' if stage else f'ch{c["chapter"]["n"]}.json') for c in spec]
files += sorted(OUT.glob('x*.check.json'))  # round 2 (after the audit) overrides round 1
text = {}
for f in files:
    for e in json.loads(f.read_text())['entries']:
        t = {}
        for k in ('intro', 'one', 'why', 'pic'):
            if e.get(k, '').strip():
                t[k] = e[k].strip()
        if e.get('pit'):
            t['pit'] = [p.strip() for p in e['pit'] if p.strip()]
        if e.get('items') and not has_page.get(e['id']):
            items = []
            for it in e['items']:
                x = {'head': it['head'].strip()}
                if it.get('body', '').strip():
                    x['body'] = it['body'].strip()
                if it.get('ex'):
                    x['ex'] = [s.strip() for s in it['ex'] if s.strip()]
                if it.get('exc', '').strip():
                    x['exc'] = it['exc'].strip()
                if it.get('table'):
                    x['table'] = it['table']
                items.append(x)
            t['items'] = items
        text[e['id']] = t
src = (ROOT / 'src/data/rulesBookText.ts').read_text()
head = src[: src.index('export const BOOK_TEXT')]
body = json.dumps(text, ensure_ascii=False, indent=2)
(ROOT / 'src/data/rulesBookText.ts').write_text(head + f'export const BOOK_TEXT: Record<string, BookText> = {body};\n')
print(len(text), 'entries')
