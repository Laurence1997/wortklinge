#!/usr/bin/env python3
"""形容词词尾挑词 (1.0.50, Lucas 2026-12-04「形容词」): for every noun slot of the 形容词词尾 questions
(claude-review/adj/slots.jsonl from adj_export.ts) Claude picks an adjective from src/core/gram/adjList.ts that fits
the sentence, or '-' when none fits or the ending the game would expect is wrong there. One-off; never in the game.

  python scripts/claude-review/adj_pick.py auto    # submit, poll until done, write src/data/grammar/adjPick.ts
  python scripts/claude-review/adj_pick.py apply   # rewrite adjPick.ts from the results
Needs ANTHROPIC_API_KEY. CR_AUTOCOMMIT=1 commits and pushes the state after every step (CI), so nothing is lost.
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / 'claude-review' / 'adj'
STATE = DIR / 'state.json'
MODEL = os.environ.get('GRAM_MODEL', 'claude-opus-5-5')
EFFORT = os.environ.get('GRAM_EFFORT', 'low')
PER_REQ = 50
BUDGET = float(os.environ.get('GRAM_BUDGET_USD', '5'))
PRICES = {'claude-opus-5-5': (2.0, 10.0)}

ADJS = re.findall(r"(?:^|[\s{,])([a-zäöüß]+): '", (ROOT / 'src/core/gram/adjList.ts').read_text())
assert len(ADJS) > 50, ADJS

SCHEMA = {
    'type': 'object',
    'properties': {'picks': {'type': 'array', 'items': {
        'type': 'object',
        'properties': {'n': {'type': 'integer'}, 'adj': {'type': 'string', 'enum': ADJS + ['-']}},
        'required': ['n', 'adj'], 'additionalProperties': False}}},
    'required': ['picks'], 'additionalProperties': False,
}

SYSTEM = f"""You are a German linguist and an experienced teacher of German to Chinese learners (A2 level). A game drills
adjective endings: it takes an example sentence, puts an adjective before the noun, and the learner types the adjective
with the right ending. Each item shows the sentence with [ADJ] + the ending the game expects (e.g. "Ich räume das [ADJ]e
Zimmer auf." → with «klein» the learner types «kleine»), and the Chinese meaning of the original sentence (which has no
adjective).

For each item choose ONE adjective from this list (lemma form, exactly as written) so that the sentence with the
adjective + the shown ending is natural, makes sense, and fits the Chinese meaning as closely as possible (it may add a
little detail, but must not contradict the sentence or make it odd):
{', '.join(ADJS)}

Answer '-' instead when:
- the shown ending is grammatically wrong in this sentence (wrong case or gender for this article and noun), or
- no adjective from the list fits naturally (an idiom or fixed phrase, a proper name, a noun that can't take an
  adjective here, or every choice would sound odd or change the meaning).
Prefer common, concrete adjectives; vary them across items when several fit equally. Return a pick for EVERY item."""


def sh(*c):
    return subprocess.run(c, cwd=ROOT, capture_output=True, text=True)


def checkpoint(msg):
    if not os.environ.get('CR_AUTOCOMMIT'):
        return
    sh('git', 'add', 'claude-review/adj', 'src/data/grammar/adjPick.ts')
    if sh('git', 'commit', '-m', f'adj-pick: {msg}').returncode != 0:
        return
    for _ in range(4):
        if sh('git', 'pull', '--rebase', '--autostash').returncode == 0 and sh('git', 'push').returncode == 0:
            return
        time.sleep(5)


def load_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {'batches': []}


def save_state(st, msg=None):
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1))
    if msg:
        checkpoint(msg)


def client():
    import anthropic
    return anthropic.Anthropic()


def slots():
    return [json.loads(l) for l in (DIR / 'slots.jsonl').read_text().splitlines() if l.strip()]


def results():
    out = {}
    for f in DIR.glob('results-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                out[r['key']] = r['adj']
    return out


def spent(st):
    return sum(b.get('cost', b.get('est_cost', 0.0)) for b in st['batches'])


def cmd_submit():
    st = load_state()
    done = set(results()) | {k for b in st['batches'] if not b.get('collected') for k in b['keys']}
    todo = sorted([s for s in slots() if s['key'] not in done], key=lambda s: (s['word'], s['key']))
    if not todo:
        print('nothing to submit')
        return
    groups = [todo[i:i + PER_REQ] for i in range(0, len(todo), PER_REQ)]
    for start in range(0, len(groups), 100):
        chunk = groups[start:start + 100]
        reqs, keymap = [], {}
        for gi, g in enumerate(chunk):
            body = '\n'.join(f"{i + 1}. {s['tpl']} | zh: {s['zh']}" for i, s in enumerate(g))
            cid = f'a{start + gi:05d}'
            keymap[cid] = [s['key'] for s in g]
            reqs.append({'custom_id': cid, 'params': {
                'model': MODEL, 'max_tokens': 8000, 'system': SYSTEM,
                'output_config': {'effort': EFFORT, 'format': {'type': 'json_schema', 'schema': SCHEMA}},
                'messages': [{'role': 'user', 'content': f'Pick an adjective (or -) for each of these {len(g)} sentences.\n\n{body}'}],
            }})
        est = len(reqs) * (3500 * PRICES[MODEL][0] + 1200 * PRICES[MODEL][1]) / 1e6
        if spent(st) + est > BUDGET:
            sys.exit(f'stop: {spent(st):.2f} + {est:.2f} USD would pass the budget {BUDGET} USD')
        b = client().messages.batches.create(requests=reqs)
        st['batches'].append({'id': b.id, 'n': len(reqs), 'keys': [k for ks in keymap.values() for k in ks], 'keymap': keymap,
                              'est_cost': round(est, 3), 'submitted': time.strftime('%Y-%m-%d %H:%M:%S'), 'collected': False})
        save_state(st, f'submitted {b.id} ({len(reqs)} requests)')
        print(f'submitted {b.id}: {len(reqs)} requests, est {est:.2f} USD', flush=True)


def collect(st, b):
    rows, cost, failed = [], 0.0, 0
    for r in client().messages.batches.results(b['id']):
        keys = b['keymap'].get(r.custom_id, [])
        if r.result.type != 'succeeded':
            failed += 1
            continue
        msg = r.result.message
        cost += (msg.usage.input_tokens * PRICES[MODEL][0] + msg.usage.output_tokens * PRICES[MODEL][1]) / 1e6
        try:
            data = json.loads(next(x.text for x in msg.content if x.type == 'text'))
        except (StopIteration, json.JSONDecodeError):
            failed += 1
            continue
        got = {p['n']: p['adj'] for p in data['picks'] if 1 <= p['n'] <= len(keys)}
        for i, k in enumerate(keys):
            if i + 1 in got:
                rows.append({'key': k, 'adj': '' if got[i + 1] == '-' else got[i + 1]})
    with open(DIR / f"results-{b['id'][-10:]}.jsonl", 'w') as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    b.update({'collected': True, 'cost': round(cost, 4), 'failed': failed})
    b.pop('keymap', None)
    save_state(st, f"collected {b['id']}")
    print(f"collected {b['id']}: {len(rows)} picks, {failed} failed, {cost:.2f} USD", flush=True)


def cmd_poll(wait=0):
    st = load_state()
    t0 = time.time()
    while True:
        for b in [b for b in st['batches'] if not b['collected']]:
            s = client().messages.batches.retrieve(b['id'])
            if s.processing_status == 'ended':
                collect(st, b)
            else:
                print(f"{b['id']}: {s.processing_status} {s.request_counts}", flush=True)
        if not [b for b in st['batches'] if not b['collected']] or time.time() - t0 > wait:
            break
        time.sleep(60)


def cmd_apply():
    res = results()
    keys = sorted(res)
    body = ''.join(f"  '{k}': '{res[k]}',\n" for k in keys)
    (ROOT / 'src/data/grammar/adjPick.ts').write_text(
        '// Generated by scripts/claude-review/adj_pick.py (1.0.50). Do not edit by hand: adjSlotKey() of a noun slot →\n'
        "// the adjective Claude picked for that sentence ('' = none fits, the slot is not asked).\n"
        f'export const ADJ_PICK: Readonly<Record<string, string>> = {{\n{body}}};\n')
    from collections import Counter
    c = Counter(res.values())
    summary = {'slots': len(slots()), 'picked': len(res), 'none': c.get('', 0), 'cost_usd': round(spent(load_state()), 2),
               'top': c.most_common(25)}
    (DIR / 'summary.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1))
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'auto'
    if cmd == 'apply':
        cmd_apply()
    elif cmd == 'poll':
        cmd_poll(int(sys.argv[2]) if len(sys.argv) > 2 else 0)
    else:
        cmd_submit()
        cmd_poll(4 * 3600)
        cmd_apply()
        checkpoint('picks applied')
