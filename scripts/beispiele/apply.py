#!/usr/bin/env python3
"""Apply the 例句补充筛选 results (claude-review/beispiele/results-*.jsonl) to the data (游戏设计 七「每词至少 3 句可用例句」).

  python3 scripts/beispiele/apply.py [--dry]

- Picked Tatoeba sentences go into data/wortschatz/beispiele-6000.tsv (= the xlsx sheet 全部例句), right after the
  lemma's last row (B2 lemmas without rows are appended in rank order), 例句出处 = «Tatoeba #id · author».
- Dropped sentences are deleted from the file they come from (beispiele-6000 / beispiele / Nachträge / src/data/examples1–4.ts).
  A dropped card sentence (wortschatz.tsv 例句) is replaced by the word's first remaining sentence.
- A word never ends with fewer sentences than 1 because of drops: if every sentence would go, the drops are skipped.
- Writes the change list to claude-review/beispiele/changes.tsv (word, action, sentence, zh, reason, source).
"""
import csv
import gzip
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'data' / 'wortschatz'
DIR = ROOT / 'claude-review' / 'beispiele'
DRY = '--dry' in sys.argv
WHY_ZH = {'archaic': '古旧/谚语/旧正写法', 'sense': '义项和卡片不符', 'unnatural': '不自然', 'blank': '空里不是这个词',
          'content': '内容不合适', 'hard': '太难', 'duplicate': '重复', 'wrong': '语法或拼写错'}
FILES = ['beispiele-6000.tsv', 'beispiele.tsv', 'beispiele-nachtrag-2026-11-27.tsv', 'beispiele-grammatik-b2.tsv', 'beispiele-praep-nachtrag.tsv']
EX_TS = [ROOT / 'src' / 'data' / f'examples{i}.ts' for i in range(1, 5)]


def plain(s):
    return re.sub(r'\s+', ' ', re.sub(r'[{}]', '', s)).strip()


def read(name):
    with open(DATA / name, newline='', encoding='utf-8') as f:
        r = csv.DictReader(f, delimiter='\t')
        return r.fieldnames, list(r)


def write(name, fields, rows):
    if DRY:
        return
    with open(DATA / name, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields, delimiter='\t', lineterminator='\n')
        w.writeheader()
        w.writerows(rows)


def main():
    units = {}
    with gzip.open(DIR / 'units.jsonl.gz', 'rt', encoding='utf-8') as f:
        for l in f:
            u = json.loads(l)
            units[u['id']] = u
    res = {}
    for p in sorted(DIR.glob('results-*.jsonl')):
        for l in p.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                res[r['id']] = r
    print(f'{len(res)} words with results of {len(units)}')

    files = {n: read(n) for n in FILES}
    wfields, wrows = read('wortschatz.tsv')
    rank_of = {}
    for r in wrows:
        rank_of.setdefault(r['原形'].strip(), int(r['排名']))
    ex_ts = {p: p.read_text(encoding='utf-8') for p in EX_TS}

    changes = []
    drop_plain = defaultdict(set)   # lemma → sentences to delete
    card_fix = {}                    # lemma → (de, zh, src)
    adds = defaultdict(list)         # lemma → rows to add
    skipped_all = 0
    for wid, r in res.items():
        u = units.get(wid)
        if not u:
            continue
        lemma = u['de']
        ex = {s['k']: s for s in u['existing']}
        cs = {s['k']: s for s in u['cands']}
        drops = [d for d in r['drop'] if d['k'] in ex]
        picks = [p for p in r['pick'] if p['k'] in cs and p['zh'].strip()]
        kept = [s for k, s in ex.items() if k not in {d['k'] for d in drops}]
        if drops and not kept and not picks:
            skipped_all += 1
            drops = []
            kept = list(ex.values())
        for d in drops:
            s = ex[d['k']]
            drop_plain[lemma].add(plain(s['de']))
            changes.append([lemma, '删', plain(s['de']), s.get('zh', ''), WHY_ZH.get(d['why'], d['why']), ''])
        seen = {plain(s['de']) for s in kept}
        for p in picks:
            c = cs[p['k']]
            de = plain(c['de'])
            if de in seen:
                continue
            seen.add(de)
            src = f"Tatoeba #{c['tid']} · {c['user']}"
            adds[lemma].append({'原形': lemma, '例句': de, '例句中文': p['zh'].strip(), '例句出处': src, '义项': '', '搭配': ''})
            changes.append([lemma, '加', de, p['zh'].strip(), '', src + ('' if c['lic'] == 'CC BY 2.0 FR' else f" ({c['lic']})")])
        if drops:
            first = (adds[lemma][0] if adds[lemma] else None)
            if first:
                card_fix[lemma] = (first['例句'], first['例句中文'], first['例句出处'])
            elif kept:
                card_fix[lemma] = (plain(kept[0]['de']), kept[0].get('zh', ''), '')

    # Deletions in the TSV sources.
    found = defaultdict(set)
    for n, (fields, rows) in files.items():
        keep = []
        for row in rows:
            lem = row['原形'].strip()
            if lem in drop_plain and plain(row['例句']) in drop_plain[lem]:
                found[lem].add(plain(row['例句']))
                continue
            keep.append(row)
        files[n] = (fields, keep)
    # Deletions in examples1–4.ts (hand-written sentences of the old 640 words; key = word id, lemma = unit de).
    lemma_ids = defaultdict(set)
    for wid, u in units.items():
        lemma_ids[u['de']].add(wid)
    for p, txt in ex_ts.items():
        for lem, sents in drop_plain.items():
            for wid in lemma_ids[lem]:
                m = re.search(r"\n  (?:'%s'|%s): \[(.*)\],?\n" % (re.escape(wid), re.escape(wid)), txt)
                if not m:
                    continue
                items = re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(1))
                left = [it for it in items if plain(it.split('|')[0]) not in sents]
                if len(left) == len(items):
                    continue
                if not left:
                    continue
                for it in items:
                    if it not in left:
                        found[lem].add(plain(it.split('|')[0]))
                new = m.group(0).replace(m.group(1), ', '.join(f"'{it}'" for it in left))
                txt = txt.replace(m.group(0), new)
        ex_ts[p] = txt
    # Card sentences.
    card_changed = 0
    for row in wrows:
        lem = row['原形'].strip()
        if lem in drop_plain and plain(row['例句']) in drop_plain[lem]:
            found[lem].add(plain(row['例句']))
            if lem in card_fix:
                row['例句'], row['例句中文'], src = card_fix[lem]
                row['例句出处'] = src or row['例句出处']
                card_changed += 1
    missing = [(lem, s) for lem, ss in drop_plain.items() for s in ss if s not in found[lem]]

    # Additions to beispiele-6000.tsv.
    fields, rows = files['beispiele-6000.tsv']
    last = {}
    maxn = defaultdict(int)
    for i, row in enumerate(rows):
        lem = row['原形'].strip()
        last[lem] = i
        maxn[lem] = max(maxn[lem], int(row['序号'] or 0))
    inserts = defaultdict(list)
    tail = []
    for lem, new in adds.items():
        for row in new:
            maxn[lem] += 1
            row['序号'] = str(maxn[lem])
        if lem in last:
            inserts[last[lem]].extend(new)
        else:
            tail.append((rank_of.get(lem, 99999), lem, new))
    out = []
    for i, row in enumerate(rows):
        out.append(row)
        out.extend(inserts.get(i, []))
    for _, _, new in sorted(tail, key=lambda t: (t[0], t[1])):
        out.extend(new)
    files['beispiele-6000.tsv'] = (fields, out)

    for n, (fields, rows) in files.items():
        write(n, fields, rows)
    write('wortschatz.tsv', wfields, wrows)
    if not DRY:
        for p, txt in ex_ts.items():
            p.write_text(txt, encoding='utf-8')
        with open(DIR / 'changes.tsv', 'w', newline='', encoding='utf-8') as f:
            w = csv.writer(f, delimiter='\t', lineterminator='\n')
            w.writerow(['原形', '改动', '例句', '例句中文', '删除原因', '出处'])
            w.writerows(changes)
    n_add = sum(len(v) for v in adds.values())
    n_drop = sum(len(v) for v in drop_plain.values())
    print(f'added {n_add}, dropped {n_drop} (not found in any source: {len(missing)}), card sentences replaced {card_changed}, words where every sentence was dropped (skipped) {skipped_all}')
    for lem, s in missing[:30]:
        print('  not found:', lem, '|', s)


if __name__ == '__main__':
    main()
