#!/usr/bin/env python3
"""语法题复查 (1.0.50, Lucas 2026-12-04 语法体检 选 2): Claude reads every grammar question the game can make
(claude-review/gram/tasks.jsonl from gram_export.ts) and lists the ones that should not be asked. Report-only: writes
claude-review/gram/state.json, results-*.jsonl and bad.tsv; gram_apply.py turns the verdicts into the game's block list.

  python scripts/claude-review/gram_review.py submit   # submit batches for every question not reviewed yet
  python scripts/claude-review/gram_review.py poll [s]  # collect finished batches (wait up to s seconds)
  python scripts/claude-review/gram_review.py auto      # submit, then poll until done
  python scripts/claude-review/gram_review.py report    # bad.tsv + summary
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
DIR = ROOT / 'claude-review' / 'gram'
STATE = DIR / 'state.json'
MODEL = os.environ.get('GRAM_MODEL', 'claude-opus-5-5')
EFFORT = os.environ.get('GRAM_EFFORT', 'low')
PER_REQ = int(os.environ.get('GRAM_PER_REQ', '50'))
BUDGET = float(os.environ.get('GRAM_BUDGET_USD', '20'))
PRICES = {'claude-opus-5-5': (2.0, 10.0), 'claude-sonnet-5-5': (1.0, 5.0)}  # batch, per million tokens

KINDS = ['语法错误', '不自然', '意思荒唐', '中文不符', '答案不唯一', '考的不是这条语法', '提示误导']
SCHEMA = {
    'type': 'object',
    'properties': {
        'bad': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'n': {'type': 'integer', 'description': 'the item number'},
                    'kind': {'type': 'string', 'enum': KINDS},
                    'reason': {'type': 'string', 'description': 'at most 30 Chinese characters'},
                },
                'required': ['n', 'kind', 'reason'],
                'additionalProperties': False,
            },
        },
    },
    'required': ['bad'],
    'additionalProperties': False,
}

SYSTEM = """You are a German linguist and an experienced teacher of German to Chinese speakers. You check grammar
questions that a German-learning game for Chinese learners generates automatically from example sentences. Game levels:
A1 = 1-30, A2 = 31-80, B1 = 81-120, B2 = 121-200 (lv = the level from which the question is asked).

Each item shows: the grammar point (sys), the task line in Chinese (prompt), what the player sees (focus: the sentence
with ___ for the blank, sometimes a hint in （）), the expected answer, the choices (if any), the complete German sentence
(full) and the Chinese translation of the ORIGINAL example sentence (zh).
Two kinds of question deliberately change the original sentence, so their zh is the original's meaning:
- sys kein with "把这句改成否定": the German is the negated version; zh is the positive original.
- sys praetModal: the German is moved to the past (konnte, musste, wollte …); zh is the present original.
- sys mein: «mein» / «dein» is put in place of the original article; zh is the original without «my» / «your».
- sys adj: an adjective is inserted; zh doesn't have it.
- sys man covers both «man» as subject and «es gibt» + accusative.
For these, judge whether the changed German is natural and makes sense, not whether it matches zh word for word.

Flag an item ONLY if a careful teacher would not want a learner to see it:
- 语法错误: the complete German sentence (with the answer filled in) is ungrammatical.
- 不自然: no native speaker would say it this way (wrong word order, odd collocation, stilted combination).
- 意思荒唐: grammatical but the meaning is absurd or confusing (e.g. a possessive or negation that makes no sense).
- 中文不符: (only for the other kinds) the Chinese clearly does not match the German.
- 答案不唯一: given the focus, hint and choices, another answer would be equally correct, so a right answer could be
  graded wrong (e.g. both «als» and «wenn» fit, both «beim» and «vom» fit, both «mich» and «sich» fit).
- 考的不是这条语法: the blank does not actually show the grammar point named by sys / prompt (e.g. a «Wo? / Wohin?»
  question where the case is fixed by the verb, a «da- + preposition» blank where the word is just an adverb, a
  reflexive question where the pronoun is not reflexive, «am/um/im» where it is not a time).
- 提示误导: the hint in （） or the task line points to a wrong answer.
Do not flag: minor style preferences, informal but normal spoken German, a sentence that is fine but simple, or a hard
but correct question. Most items are fine: list only the bad ones. Write each reason in Simplified Chinese, at most 30
characters."""


def sh(*c):
    return subprocess.run(c, cwd=ROOT, capture_output=True, text=True)


def checkpoint(msg):
    if not os.environ.get('CR_AUTOCOMMIT'):
        return
    sh('git', 'add', 'claude-review/gram')
    r = sh('git', 'commit', '-m', f'gram-review: {msg}')
    if r.returncode != 0:
        return
    for _ in range(4):
        if sh('git', 'pull', '--rebase', '--autostash').returncode == 0 and sh('git', 'push').returncode == 0:
            return
        time.sleep(5)
    print('warning: checkpoint push failed', flush=True)


def load_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {'batches': []}


def save_state(st, msg=None):
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1))
    if msg:
        checkpoint(msg)


def client():
    import anthropic
    return anthropic.Anthropic()


def tasks():
    return [json.loads(l) for l in (DIR / 'tasks.jsonl').read_text().splitlines() if l.strip()]


def reviewed():
    done = set()
    for f in DIR.glob('results-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                if r.get('reviewed'):
                    done.add(r['key'])
    return done


def spent(st):
    return sum(b.get('cost', b.get('est_cost', 0.0)) for b in st['batches'])


def item_text(n, t):
    opts = f" | choices: {' / '.join(t['options'])}" if t.get('options') else ''
    return (f"{n}. sys={t['sys']} lv={t['lv']} | prompt: {t['prompt']} | focus: {t['focus']} | answer: {t['answer']}{opts}"
            f" | full: {t['full'] or ''} | zh: {t['zh'] or ''}")


def est_tokens(text):
    cjk = len(re.findall(r'[　-鿿＀-￯]', text))
    return (len(text) - cjk) / 3.2 + cjk * 1.4


def cmd_submit(limit=None):
    st = load_state()
    done = reviewed() | {k for b in st['batches'] if not b.get('collected') for k in b['keys']}
    todo = [t for t in tasks() if t['key'] not in done]
    # Same grammar together: the model sees the pattern and judges more consistently.
    todo.sort(key=lambda t: (t['sys'], t['key']))
    if limit:
        # A trial: an even spread over the grammars, not the first one alone.
        by = {}
        for t in todo:
            by.setdefault(t['sys'], []).append(t)
        pick, i = [], 0
        while len(pick) < limit and any(i < len(v) for v in by.values()):
            pick += [v[i] for v in by.values() if i < len(v)]
            i += 1
        todo = sorted(pick[:limit], key=lambda t: (t['sys'], t['key']))
    if not todo:
        print('nothing to submit')
        return
    pin, pout = PRICES[MODEL]
    sys_tok = est_tokens(SYSTEM)
    groups = [todo[i:i + PER_REQ] for i in range(0, len(todo), PER_REQ)]
    for start in range(0, len(groups), 100):
        chunk = groups[start:start + 100]
        reqs, keys, est_in = [], [], 0
        for gi, g in enumerate(chunk):
            body = '\n'.join(item_text(i + 1, t) for i, t in enumerate(g))
            est_in += sys_tok + est_tokens(body)
            cid = f'g{start + gi:05d}'
            keys.append([t['key'] for t in g])
            reqs.append({'custom_id': cid, 'params': {
                'model': MODEL, 'max_tokens': 16000, 'system': SYSTEM,
                'output_config': {'effort': EFFORT, 'format': {'type': 'json_schema', 'schema': SCHEMA}},
                'messages': [{'role': 'user', 'content': f'Check these {len(g)} questions and list only the bad ones by number.\n\n{body}'}],
            }})
        est_cost = (est_in * pin + len(reqs) * 1500 * pout) / 1e6
        if spent(st) + est_cost > BUDGET:
            sys.exit(f'stop: {spent(st):.2f} + {est_cost:.2f} USD would pass the budget {BUDGET} USD')
        b = client().messages.batches.create(requests=reqs)
        st['batches'].append({'id': b.id, 'n': len(reqs), 'keys': [k for ks in keys for k in ks], 'keymap': {r['custom_id']: k for r, k in zip(reqs, keys)},
                              'est_cost': round(est_cost, 3), 'submitted': time.strftime('%Y-%m-%d %H:%M:%S'), 'collected': False})
        save_state(st, f'submitted {b.id} ({len(reqs)} requests)')
        print(f'submitted {b.id}: {len(reqs)} requests, ~{sum(len(k) for k in keys)} questions, est {est_cost:.2f} USD', flush=True)


def collect(st, b):
    c = client()
    rows, cost, failed = [], 0.0, 0
    for r in c.messages.batches.results(b['id']):
        keys = b['keymap'].get(r.custom_id, [])
        res = r.result
        if res.type != 'succeeded':
            failed += 1
            continue
        msg = res.message
        u = msg.usage
        cost += (u.input_tokens * PRICES[MODEL][0] + u.output_tokens * PRICES[MODEL][1]) / 1e6
        if msg.stop_reason != 'end_turn':
            failed += 1
            continue
        try:
            data = json.loads(next(x.text for x in msg.content if x.type == 'text'))
        except (StopIteration, json.JSONDecodeError):
            failed += 1
            continue
        bad = {v['n']: v for v in data['bad'] if 1 <= v['n'] <= len(keys)}
        for i, k in enumerate(keys):
            v = bad.get(i + 1)
            rows.append({'key': k, 'reviewed': True, 'bad': bool(v), **({'kind': v['kind'], 'reason': v['reason']} if v else {})})
    with open(DIR / f"results-{b['id'][-10:]}.jsonl", 'w') as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    b.update({'collected': True, 'cost': round(cost, 4), 'failed': failed})
    b.pop('keymap', None)
    save_state(st, f"collected {b['id']}")
    print(f"collected {b['id']}: {len(rows)} questions, {sum(r['bad'] for r in rows)} bad, {failed} failed requests, {cost:.2f} USD", flush=True)


def cmd_poll(wait=0):
    st = load_state()
    c = client()
    t0 = time.time()
    while True:
        open_ = [b for b in st['batches'] if not b['collected']]
        for b in open_:
            s = c.messages.batches.retrieve(b['id'])
            if s.processing_status == 'ended':
                collect(st, b)
            else:
                print(f"{b['id']}: {s.processing_status} {s.request_counts}", flush=True)
        if not [b for b in st['batches'] if not b['collected']] or time.time() - t0 > wait:
            break
        time.sleep(60)
    print(f'total ~{spent(load_state()):.2f} USD')


def cmd_report():
    by = {t['key']: t for t in tasks()}
    bad, n = [], 0
    for f in sorted(DIR.glob('results-*.jsonl')):
        for l in f.read_text().splitlines():
            if not l.strip():
                continue
            r = json.loads(l)
            n += 1
            if r['bad'] and r['key'] in by:
                bad.append({**by[r['key']], 'kind': r['kind'], 'reason': r['reason']})
    bad.sort(key=lambda r: (r['sys'], r['kind']))
    clean = lambda s: str(s or '').replace('\t', ' ').replace('\n', ' ')
    cols = ['key', 'sys', 'kind', 'reason', 'full', 'focus', 'answer', 'zh', 'word']
    with open(DIR / 'bad.tsv', 'w', encoding='utf-8') as f:
        f.write('\t'.join(cols) + '\n')
        for r in bad:
            f.write('\t'.join(clean(r.get(c)) for c in cols) + '\n')
    per = {}
    for r in bad:
        per.setdefault(r['sys'], 0)
        per[r['sys']] += 1
    total = {}
    for t in by.values():
        total[t['sys']] = total.get(t['sys'], 0) + 1
    summary = {'reviewed': n, 'questions': len(by), 'bad': len(bad), 'cost_usd': round(spent(load_state()), 2),
               'per_sys': {k: f'{per.get(k, 0)}/{total[k]}' for k in sorted(total, key=lambda k: -per.get(k, 0) / total[k])}}
    (DIR / 'summary.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1))
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'auto'
    if cmd == 'submit':
        cmd_submit(int(sys.argv[2]) if len(sys.argv) > 2 else None)
    elif cmd == 'poll':
        cmd_poll(int(sys.argv[2]) if len(sys.argv) > 2 else 0)
    elif cmd == 'report':
        cmd_report()
    elif cmd == 'auto':
        limit = os.environ.get('GRAM_LIMIT')
        cmd_submit(int(limit) if limit else None)
        cmd_poll(4 * 3600)
        cmd_report()
        checkpoint('report')
