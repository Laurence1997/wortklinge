#!/usr/bin/env python3
"""Write the repo's word list back into the spreadsheet (the counterpart of wortschatz_import.py).

Usage:  python3 scripts/wortschatz_export.py 德语常用词-8000.xlsx [out.xlsx]
Rewrites the sheets 前6000（游戏用）, 6001-8000（备用） from data/wortschatz/wortschatz.tsv and 全部例句 from
data/wortschatz/beispiele-6000.tsv (排名 = the lemma's rank); other sheets (已删除, 说明和来源) stay as they are.
Run it after every change to these TSV files, so that a later re-import of the spreadsheet doesn't undo the change.
Needs:  pip install openpyxl
"""
import csv
import os
import sys
from openpyxl import load_workbook
from openpyxl.styles import Font

DATA = os.path.join(os.path.dirname(__file__), '..', 'data', 'wortschatz')


def tsv(name):
    with open(os.path.join(DATA, name), newline='', encoding='utf-8') as f:
        r = csv.DictReader(f, delimiter='\t')
        return r.fieldnames, list(r)


def fill(ws, head, rows):
    ws.delete_rows(1, ws.max_row)
    ws.append(head)
    for c in ws[1]:
        c.font = Font(bold=True)
    for r in rows:
        ws.append([int(v) if k in ('排名', '序号') and v.isdigit() else (v if v != '' else None) for k, v in zip(head, r)])
    ws.freeze_panes = 'A2'


def main(src, dst):
    wb = load_workbook(src)
    head, words = tsv('wortschatz.tsv')
    names = wb.sheetnames
    fill(wb[names[0]], head, [[w[k] for k in head] for w in words if int(w['排名']) <= 6000])
    fill(wb[names[1]], head, [[w[k] for k in head] for w in words if int(w['排名']) > 6000])
    rank = {}
    for w in words:
        rank.setdefault(w['原形'].strip(), w['排名'])
    bh, ex = tsv('beispiele-6000.tsv')
    fill(wb['全部例句'], ['排名'] + bh, [[rank.get(r['原形'].strip(), '')] + [r[k] for k in bh] for r in ex])
    wb.save(dst)
    print(f'{len(words)} words, {len(ex)} sentences → {dst}')


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[-1])
