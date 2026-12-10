#!/usr/bin/env python3
"""Tatoeba candidates for 例句补充 (游戏设计 七「每词至少 3 句可用例句」, 12-10).

  LEX_DUMP=/tmp/words.json python3 scripts/build_lexicon.py
  npx vite-node scripts/beispiele/excount.ts /tmp/excount.json      # the sentences the game has per word id
  python3 scripts/beispiele/cands.py /tmp/words.json /tmp/excount.json <tatoeba dir> /tmp/cands.json
  python3 scripts/beispiele/units.py /tmp/words.json /tmp/excount.json /tmp/cands.json claude-review/beispiele/units.jsonl.gz

Tatoeba dir: deu_sentences_detailed.tsv, cmn_sentences.tsv, links.csv, sentences_CC0.csv, user_languages.csv
(https://downloads.tatoeba.org/exports/). Up to 10 candidates per word: the word form found by build_lexicon.mark(),
4–16 words, no old spelling, native authors and sentences with a Chinese translation first, Tom/Maria last.
"""
from pathlib import Path
import sys, json, re, csv, collections
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build_lexicon as bl
words = json.load(open(sys.argv[1]))
ex = json.load(open(sys.argv[2]))
T = sys.argv[3].rstrip('/') + '/'
native = {r[2] for r in csv.reader(open(T+'user_languages.csv'), delimiter='\t') if len(r) > 2 and r[0] == 'deu' and r[1] in ('5', '4')}
cc0 = set()
for l in open(T+'sentences_CC0.csv'):
    p = l.split('\t')
    if len(p) > 1 and p[1] == 'deu': cc0.add(p[0])
deu = {}
for l in open(T+'deu_sentences_detailed.tsv', encoding='utf-8'):
    p = l.rstrip('\n').split('\t')
    if len(p) < 4: continue
    deu[p[0]] = (p[2], p[3])
cmn = {}
for l in open(T+'cmn_sentences.tsv', encoding='utf-8'):
    p = l.rstrip('\n').split('\t')
    cmn[p[0]] = p[2]
zh_of = collections.defaultdict(list)
for l in open(T+'links.csv'):
    a, b = l.rstrip('\n').split('\t')
    if a in deu and b in cmn: zh_of[a].append(cmn[b])
print('deu', len(deu), 'with zh', len(zh_of), 'native authors', len(native), file=sys.stderr)
# rank of word forms for difficulty
rank_of = {}
for w in words:
    for f in [w['de'], w['de'].lower()]:
        rank_of.setdefault(f, w['rank'] or 9000)
TOK = re.compile(r"[A-Za-zÄÖÜäöüß]+")
OLD = re.compile(r'\b(daß|muß|mußt|mußte|mußten|läßt|laß|ißt|bißchen|wußte|wußten|gewußt|Fluß|Schluß|Kuß|Paß|Schloß|Haß|naß|faßt|Faß|mißt|vergißt|küßt|heute abend|gestern abend)\b')
NAMES = {'Tom','Maria','Mary','John','Ken','Jim','Mike','Bill','Jane','Mayuko','Taro','Jack','Bob'}
def difficulty(s):
    toks = TOK.findall(s)
    rs = []
    for t in toks:
        if t in NAMES: continue
        r = rank_of.get(t) or rank_of.get(t.lower())
        if r is None:
            # inflected: strip endings
            for suf in ('en','er','es','em','e','n','s','t','st'):
                if t.lower().endswith(suf) and t.lower()[:-len(suf)] in rank_of: r = rank_of[t.lower()[:-len(suf)]]; break
        rs.append(r if r else 12000)
    rs.sort()
    return rs[-2] if len(rs) > 1 else (rs[-1] if rs else 0)
def ok_shape(s):
    n = len(TOK.findall(s))
    if n < 4 or n > 16: return False
    if re.search(r'[«»"„“”‚‘()\[\]{}|;:/…]|\d|\.\.\.', s): return False
    if not re.match(r'^[A-ZÄÖÜ]', s) or not s.endswith(('.', '!', '?')): return False
    return True
# index by token for speed
by_tok = collections.defaultdict(set)
ids_ok = [i for i, (s, u) in deu.items() if ok_shape(s)]
for i in ids_ok:
    for t in set(TOK.findall(deu[i][0])): by_tok[t.lower()].add(i)
print('shape-ok', len(ids_ok), file=sys.stderr)
out = {}
need_stats = collections.Counter()
for w in words:
    have = ex.get(w['id'], [])
    if w['pos'] in ('phr',) and ' ' in w['de']: pass
    existing = {re.sub(r'[{}]', '', l.split('|')[0]).strip() for l in have}
    # candidate token keys
    keys = set()
    if w['pos'] == 'n': keys = {f.lower() for f in bl.noun_forms(w['de'], w.get('pl'))}
    elif w['pos'] == 'v': keys = {f.lower() for f in bl.verb_forms(w['de'], w.get('three', ''))}
    elif w['pos'] == 'adj': keys = {f.lower() for f in bl.adj_forms(w['de'], w.get('comp', ''))}
    else: keys = {w['de'].split()[0].lower()}
    er = (w.get('three') or '').split('·')[0].split()
    if w['pos'] == 'v' and len(er) == 2: keys.add(er[1].lower())
    pool = set()
    for k in keys: pool |= by_tok.get(k, set())
    cands = []
    for i in pool:
        s, u = deu[i]
        if s in existing: continue
        m = bl.mark(s, w)
        if not m: continue
        if OLD.search(s): continue
        if w['pos'] == 'v' and len(er) == 2:
            blank = re.search(r'\{([^}]*)\}', m).group(1)
            if not blank.lower().startswith(er[1].lower()) and er[1].lower() not in blank.lower() and not re.search(r'\b' + er[1] + r'[.,!?]', s): continue
        d = difficulty(re.sub(r'\{[^}]*\}', '', m))
        score = 0
        score += 3 if u in native else 0
        score += 2 if zh_of.get(i) else 0
        score -= 1.0 if u in ('Esperantostern',) else 0
        score -= 1.5 if re.search(r'\b(Tom|Maria|Mary)\b', s) else 0
        lvl_rank = max(w['rank'] or 3000, 1500)
        score -= 2 if d > lvl_rank * 1.5 + 1000 else 0
        score -= abs(len(TOK.findall(s)) - 8) * 0.15
        cands.append((score, i, m, u, zh_of.get(i, [''])[0], 'CC0' if i in cc0 else 'CC BY 2.0 FR'))
    cands.sort(key=lambda c: -c[0])
    seen_norm = set(); top = []
    for c in cands:
        key = re.sub(r'\W', '', c[2].lower().replace('tom','x').replace('maria','x'))[:30]
        if key in seen_norm: continue
        seen_norm.add(key); top.append(c)
        if len(top) >= 10: break
    out[w['id']] = [{'tid': c[1], 'de': c[2], 'user': c[3], 'zh': c[4], 'lic': c[5], 'score': round(c[0], 2)} for c in top]
    need = max(0, 3 - len(have))
    need_stats[(need, min(len(top), 3))] += 1
json.dump(out, open(sys.argv[4], 'w'), ensure_ascii=False)
for k, v in sorted(need_stats.items()): print(k, v)
