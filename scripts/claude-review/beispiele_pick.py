#!/usr/bin/env python3
"""每词至少 3 句可用例句 (手机复习页教学评估 4b, Lucas 2026-12-10「都按照推荐上线」; 游戏设计 七).

For every word, Claude screens the example sentences the game already has (drops archaic, wrong-sense, unnatural ones
or ones with a wrong blank) and picks real sentences from the Tatoeba candidates (claude-review/beispiele/units.jsonl.gz,
made by scripts/beispiele/cands.py) until the word has 3 good ones, with a Simplified Chinese translation for each pick.
Claude writes no German. One-off; never in the game.

  python scripts/claude-review/beispiele_pick.py auto [limit]   # submit (first `limit` groups only), poll, collect
  python scripts/claude-review/beispiele_pick.py poll [seconds]
Needs ANTHROPIC_API_KEY. CR_AUTOCOMMIT=1 commits and pushes the state after every step (CI), so nothing is lost.
"""
import gzip
import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / 'claude-review' / 'beispiele'
STATE = DIR / 'state.json'
MODEL = os.environ.get('BSP_MODEL', 'claude-opus-5-5')
EFFORT = os.environ.get('BSP_EFFORT', 'low')
PER_REQ = int(os.environ.get('BSP_PER_REQ', '12'))
BUDGET = float(os.environ.get('BSP_BUDGET_USD', '5'))
PRICES = {'claude-opus-5-5': (2.0, 10.0)}  # batch price per million tokens (input, output)

WHY = ['archaic', 'sense', 'unnatural', 'blank', 'content', 'hard', 'duplicate', 'wrong']
SCHEMA = {
    'type': 'object',
    'properties': {'words': {'type': 'array', 'items': {
        'type': 'object',
        'properties': {
            'n': {'type': 'integer'},
            'drop': {'type': 'array', 'items': {'type': 'object', 'properties': {
                'k': {'type': 'string'}, 'why': {'type': 'string', 'enum': WHY}},
                'required': ['k', 'why'], 'additionalProperties': False}},
            'pick': {'type': 'array', 'items': {'type': 'object', 'properties': {
                'k': {'type': 'string'}, 'zh': {'type': 'string'}},
                'required': ['k', 'zh'], 'additionalProperties': False}},
        },
        'required': ['n', 'drop', 'pick'], 'additionalProperties': False}}},
    'required': ['words'], 'additionalProperties': False,
}

SYSTEM = """You are a German linguist and an experienced teacher of German to Chinese adults living in Germany. A
vocabulary game reviews each word with a sentence where the word is blanked out (the part in {braces}); the learner sees
the Chinese translation and types the word. It rotates through the word's sentences, so every word needs 3 good,
different sentences.

For each word you get: the word, its card (article/plural or verb forms), part of speech, the Chinese gloss on its card,
its CEFR band, how many sentences it should have in total, the sentences the game already has (keys e0, e1 …) and
candidate sentences written by people on Tatoeba (keys c0, c1 …, some with a Chinese translation from Tatoeba as a hint).

1. DROP an existing sentence (e…) only when it is clearly bad for this game:
   archaic   – old-fashioned, poetic, biblical, proverb-like or old spelling (daß, muß), or a quotation
   sense     – the word is used in a sense that does not match the card's Chinese gloss (e.g. a different verb with the
               same letters, or a rare sense), so the Chinese prompt would mislead
   unnatural – a German speaker would not say it this way (translated-sounding, odd, wrong)
   blank     – the {braces} do not hold the target word (e.g. another verb, or the particle belongs to another verb)
   content   – violent, sexual, cruel or otherwise unsuitable for a learning game
   wrong     – a grammar or spelling mistake
   Do not drop a sentence just because a candidate is nicer. Never drop all existing sentences of a word unless every
   one of them is bad.
2. PICK candidates (c…) so that kept existing + picked = the target count (fewer if not enough candidates are good;
   picking none is fine). A good pick: the word in {braces} is the target word in the sense of the Chinese gloss (for a
   word with several common senses, cover a sense the kept sentences don't have); everyday modern German a learner can
   use; short and clear, other words not much harder than the band; not archaic, not a proverb or quotation, no old
   spelling, no unsuitable content; together with the kept sentences it varies sentence type, person and situation; at
   most one sentence about Tom/Maria/Mary per word. Order picks best first.
3. For each pick write its Chinese translation: Simplified Chinese, natural, faithful to the German (no extra meaning,
   keep names as 汤姆、玛丽 etc.). Use the Tatoeba hint if it is right, but convert to Simplified and fix it if needed.
Return an entry for EVERY word (n = its number), with empty lists when nothing changes."""


def sh(*c):
    return subprocess.run(c, cwd=ROOT, capture_output=True, text=True)


def checkpoint(msg):
    if not os.environ.get('CR_AUTOCOMMIT'):
        return
    sh('git', 'add', 'claude-review/beispiele')
    if sh('git', 'commit', '-m', f'beispiele-pick: {msg}').returncode != 0:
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


def units():
    with gzip.open(DIR / 'units.jsonl.gz', 'rt', encoding='utf-8') as f:
        return [json.loads(l) for l in f if l.strip()]


def results():
    out = {}
    for f in sorted(DIR.glob('results-*.jsonl')):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                out[r['id']] = r
    return out


def spent(st):
    return sum(b.get('cost', b.get('est_cost', 0.0)) for b in st['batches'])


def show(i, u):
    lines = [f"## {i}. {u['de']}  [{u['card']}]  {u['pos']}  {u['band']}  zh: {u['zh']}  target: {u['target']}"]
    for s in u['existing']:
        lines.append(f"{s['k']}: {s['de']}" + (f"  | zh: {s['zh']}" if s.get('zh') else ''))
    for s in u['cands']:
        lines.append(f"{s['k']}: {s['de']}" + (f"  | hint: {s['zh']}" if s.get('zh') else ''))
    return '\n'.join(lines)


def cmd_submit(limit=None):
    st = load_state()
    done = set(results()) | {k for b in st['batches'] if not b.get('collected') for k in b['keys']}
    todo = [u for u in units() if u['id'] not in done]
    if not todo:
        print('nothing to submit')
        return
    groups = [todo[i:i + PER_REQ] for i in range(0, len(todo), PER_REQ)]
    if limit:
        groups = groups[:limit]
    for start in range(0, len(groups), 200):
        chunk = groups[start:start + 200]
        reqs, keymap = [], {}
        for gi, g in enumerate(chunk):
            cid = f'b{len(st["batches"]):02d}-{start + gi:05d}'
            keymap[cid] = [u['id'] for u in g]
            body = '\n\n'.join(show(i + 1, u) for i, u in enumerate(g))
            reqs.append({'custom_id': cid, 'params': {
                'model': MODEL, 'max_tokens': 12000, 'system': SYSTEM,
                'output_config': {'effort': EFFORT, 'format': {'type': 'json_schema', 'schema': SCHEMA}},
                'messages': [{'role': 'user', 'content': f'Screen and pick sentences for these {len(g)} words.\n\n{body}'}],
            }})
        est = len(reqs) * (4500 * PRICES[MODEL][0] + 2500 * PRICES[MODEL][1]) / 1e6
        if spent(st) + est > BUDGET:
            sys.exit(f'stop: {spent(st):.2f} + {est:.2f} USD would pass the budget {BUDGET} USD')
        b = client().messages.batches.create(requests=reqs)
        st['batches'].append({'id': b.id, 'n': len(reqs), 'keys': [k for ks in keymap.values() for k in ks], 'keymap': keymap,
                              'est_cost': round(est, 3), 'submitted': time.strftime('%Y-%m-%d %H:%M:%S'), 'collected': False})
        save_state(st, f'submitted {b.id} ({len(reqs)} requests)')
        print(f'submitted {b.id}: {len(reqs)} requests, est {est:.2f} USD', flush=True)


def collect(st, b):
    rows, cost, failed, tin, tout = [], 0.0, 0, 0, 0
    for r in client().messages.batches.results(b['id']):
        ids = b['keymap'].get(r.custom_id, [])
        if r.result.type != 'succeeded':
            failed += 1
            continue
        msg = r.result.message
        tin += msg.usage.input_tokens
        tout += msg.usage.output_tokens
        cost += (msg.usage.input_tokens * PRICES[MODEL][0] + msg.usage.output_tokens * PRICES[MODEL][1]) / 1e6
        try:
            data = json.loads(next(x.text for x in msg.content if x.type == 'text'))
        except (StopIteration, json.JSONDecodeError):
            failed += 1
            continue
        got = {w['n']: w for w in data['words'] if 1 <= w['n'] <= len(ids)}
        for i, wid in enumerate(ids):
            if i + 1 in got:
                rows.append({'id': wid, 'drop': got[i + 1]['drop'], 'pick': got[i + 1]['pick']})
    with open(DIR / f"results-{b['id'][-10:]}.jsonl", 'w') as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    b.update({'collected': True, 'cost': round(cost, 4), 'failed': failed, 'tokens': [tin, tout]})
    b.pop('keymap', None)
    save_state(st, f"collected {b['id']}")
    print(f"collected {b['id']}: {len(rows)} words, {failed} failed, {tin}/{tout} tokens, {cost:.2f} USD", flush=True)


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
    print(f'spent {spent(load_state()):.2f} USD, {len(results())} words done of {len(units())}')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'auto'
    if cmd == 'poll':
        cmd_poll(int(sys.argv[2]) if len(sys.argv) > 2 else 0)
    else:
        cmd_submit(int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] != '0' else None)
        cmd_poll(5 * 3600)
        checkpoint('collected')
