#!/usr/bin/env python3
"""Claude 批量复查 · step 2: send review units to the Claude Message Batches API, collect issues, second-pass verify,
write the review tables. Report-only: it never edits game data.

Commands (all resumable; state lives in claude-review/state.json and claude-review/results/):
  run.py submit <part> [--limit N] [--offset N]   review units of claude-review/work/units-<part>.jsonl
  run.py verify [--part P]                          second pass over collected issues that are not verified yet
  run.py poll [--wait SECONDS]                      wait for open batches, then collect every ended one
  run.py report                                     write claude-review/out/*.tsv and cost summary
  run.py auto                                       do what claude-review/request.json asks (used by the Action)
  run.py recheck                                    third pass: check every line apply.py changed (out/apply-done.tsv)

Needs ANTHROPIC_API_KEY in the environment (GitHub secret in CI). The key is never written anywhere.
"""
import json
import os
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CR = ROOT / 'claude-review'
WORK, RES, OUT = CR / 'work', CR / 'results', CR / 'out'
STATE = CR / 'state.json'
MODEL = os.environ.get('REVIEW_MODEL', 'claude-opus-5-5')
VERIFY_MODEL = os.environ.get('VERIFY_MODEL', MODEL)
BUDGET = float(os.environ.get('REVIEW_BUDGET_USD', '85'))
# Batch prices per million tokens (half of list price). Cache writes 1.25x input, cache reads 0.1x input.
PRICES = {'claude-opus-5-5': (2.0, 10.0), 'claude-sonnet-5-5': (1.0, 5.0), 'claude-haiku-5-5': (0.05, 0.25)}

ISSUE_TYPES = ['德语语法', '拼写', '用词不当', '不自然', '中文翻译错', '中文不通顺', '挖空错', '词卡字段错', '中文释义错', '德语释义错',
               '题目答案错', '注释错', '其他']

SCHEMA = {
    'type': 'object',
    'properties': {
        'issues': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'ref': {'type': 'string', 'description': 'the [ref] of the item, without brackets, plus the field tag if any (e.g. article:b2-13-001 p3)'},
                    'type': {'type': 'string', 'enum': ISSUE_TYPES},
                    'severity': {'type': 'string', 'enum': ['高', '中', '低']},
                    'original': {'type': 'string', 'description': 'the exact wrong text, copied'},
                    'fix': {'type': 'string', 'description': 'the full corrected text of that field, same markup ({} [] kept)'},
                    'reason': {'type': 'string', 'description': 'one short sentence in Simplified Chinese'},
                },
                'required': ['ref', 'type', 'severity', 'original', 'fix', 'reason'],
                'additionalProperties': False,
            },
        }
    },
    'required': ['issues'],
    'additionalProperties': False,
}

VERDICT_SCHEMA = {
    'type': 'object',
    'properties': {
        'verdicts': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'n': {'type': 'integer'},
                    'verdict': {'type': 'string', 'enum': ['采纳', '改后采纳', '不采纳']},
                    'final_fix': {'type': 'string', 'description': 'the text to use if adopted (empty if rejected)'},
                    'confidence': {'type': 'integer', 'description': '1 (unsure) to 5 (certain)'},
                    'note': {'type': 'string', 'description': 'one short sentence in Simplified Chinese'},
                },
                'required': ['n', 'verdict', 'final_fix', 'confidence', 'note'],
                'additionalProperties': False,
            },
        }
    },
    'required': ['verdicts'],
    'additionalProperties': False,
}

COMMON = """You are a native German editor and an experienced teacher of German to Chinese speakers. You proofread the
content of a German-learning game for Chinese learners (levels A1 to C1). Every item starts with a reference in square
brackets, e.g. [ex:zimmer:2]. German and its Chinese translation are separated by " | ".

Report only real problems, the ones a careful native editor would correct before publishing:
- German grammar or spelling errors (case, gender, agreement, word order, verb forms, separable verbs, comma rules that
  are mandatory).
- German that is grammatical but that a native speaker would not say in that situation (wrong collocation, wrong
  preposition, wrong register, translated Chinese thinking). Say so only if you are sure.
- Chinese translation that is wrong, misses or adds meaning, or would mislead a learner; Chinese that is clearly not
  natural Mandarin.
Do NOT report: matters of taste, a second equally good wording, Swiss/Austrian/regional variants that are standard
somewhere (e.g. "ist gesessen"), optional commas, Chinese punctuation style, the "A:"/"B:" speaker labels, simple
vocabulary chosen on purpose for learners, or that a sentence is short or plain. If an item is fine, say nothing.
For every problem give the full corrected text of that field (keep the markup) and a one-sentence reason in
Simplified Chinese. Severity: 高 = wrong German or wrong meaning (teaches the learner something wrong);
中 = unnatural, misleading or incomplete; 低 = small slip that does not teach anything wrong.
Most items are correct. Return an empty list when you find nothing."""

PART_RULES = {
    'cards': """Each block is one word card: [card:id] the dictionary form, then 词性 (n/v/adj/...), 复数, 中文 (the Chinese
gloss shown on the monster), sometimes 德语释义 (a German learner definition), present-tense forms, Perfekt auxiliary +
participle, and the example sentences.
Also check the card itself: article and plural of nouns; the six present-tense forms; haben/sein and participle; whether
中文 gives the word's common meaning(s) correctly (flag a wrong or seriously incomplete gloss, not a missing rare sense);
whether 德语释义 is correct and understandable.
In example sentences the part in {curly braces} is the blank the player has to type: it must be exactly the card word in
the form the sentence needs (for nouns with its article/determiner and adjectives inside, e.g. {meinem Zimmer}). In
Perfekt lines {} holds the auxiliary and [] the participle. Flag a blank that holds the wrong words or a wrong form
(type 挖空错). Flag an example that uses the word in a sense that does not fit the card's 中文 at all only when that would
confuse a learner. Refs: use [card:id] for card fields (name the field in "original"), [ex:..] / [perf:..] for sentences.""",
    'misc': """These are single lines from many parts of the game: diary pages, monster lines, boss conversations, sentence
patterns ({} marks the fixed pattern words), verb+preposition examples, grammar examples and German shown in game code.
The text in round brackets after the ref is only the file name. Some boss lines are what the player is supposed to say;
the Chinese after them is a task description, not a translation - do not flag it for not being a translation.""",
    'passages': """Each block is a listening passage: a short dialogue or announcement, its Chinese translation (中文), a German
question with its Chinese (问), the correct answer (答) and two wrong options (错项). Also check: the answer must follow
from the text; neither wrong option may also be correct; the question must be answerable from the text alone (type
题目答案错).""",
    'articles': """Each block is a reading text: paragraphs [p1] [p2] ... with their Chinese [p1中] ... ; glosses [g1] ... (a
word outside the word list, its German explanation and Chinese); questions [q1] ... with answer and two wrong options.
Texts marked as coming from Wikipedia/Wikinews are shortened native texts: flag only errors that the shortening created,
plain mistakes, or outdated/false statements of fact that would embarrass the game. For texts marked AI 原创 also flag
unnatural German. Check that each Chinese paragraph translates its German paragraph, that glosses are right, and that
each question has exactly one correct option that follows from the text. Ref format: "article:<id> p3", "article:<id> p3中",
"article:<id> g2", "article:<id> q1".""",
    'letters': """Each block is an in-game letter (story), paragraphs [p1] ... with Chinese [p1中] ... and a short grammar note.
Check German, the Chinese translation and whether the grammar note is correct. Ref format: "letter:<id> p2" etc.""",
}

VERIFY_SYSTEM = """You are a second, independent native German editor and teacher of German to Chinese speakers. A first
editor proposed corrections to content of a German-learning game for Chinese learners (A1 to C1). For each numbered
proposal you see the item in its context, the text the first editor called wrong, the proposed fix and the reason.
Decide for each one:
- 采纳: the original really is wrong or clearly worse, and the fix is right and does not introduce new problems.
- 改后采纳: the original has a real problem but the fix is not quite right; give your own final_fix.
- 不采纳: the original is acceptable (a matter of taste, a correct variant, or the first editor misread it), or the fix
  is worse. Be strict: a change should only be made when a native teacher would insist on it.
In final_fix give the full corrected text of that field with the same markup ({} and [] kept). Confidence 5 = certain.
Write the note in Simplified Chinese, one short sentence."""


def client():
    import anthropic
    return anthropic.Anthropic()


def load_state():
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {'batches': [], 'requests_done': []}


def save_state(st, msg=None):
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1))
    if msg:
        checkpoint(msg)


def checkpoint(msg):
    """In CI: commit and push state + results right away, so nothing is lost if the job dies later."""
    if not os.environ.get('CR_AUTOCOMMIT'):
        return
    import subprocess
    sh = lambda *c: subprocess.run(c, cwd=ROOT, capture_output=True, text=True)
    sh('git', 'add', 'claude-review/state.json', 'claude-review/results')
    r = sh('git', 'commit', '-m', f'claude-review: {msg}')
    if r.returncode != 0:
        if 'nothing to commit' not in r.stdout + r.stderr:
            print('warning: checkpoint commit failed:', (r.stdout + r.stderr)[-300:], flush=True)
        return
    for _ in range(4):
        if sh('git', 'pull', '--rebase', '--autostash').returncode == 0 and sh('git', 'push').returncode == 0:
            return
        time.sleep(5)
    print('warning: checkpoint push failed', flush=True)


def read_units(part):
    return [json.loads(l) for l in (WORK / f'units-{part}.jsonl').read_text().splitlines() if l.strip()]


def est_tokens(text):
    cjk = len(re.findall(r'[　-鿿＀-￯]', text))
    return (len(text) - cjk) / 3.0 + cjk * 1.4


def spent(st):
    tot = 0.0
    for b in st['batches']:
        tot += b.get('cost', 0.0) if b.get('collected') else b.get('est_cost', 0.0)
    return tot + rules_cost()


def cost_of(usage, model):
    pin, pout = PRICES.get(model, PRICES['claude-opus-5-5'])
    inp = usage.get('input_tokens', 0) + 1.25 * usage.get('cache_creation_input_tokens', 0) + 0.1 * usage.get('cache_read_input_tokens', 0)
    return (inp * pin + usage.get('output_tokens', 0) * pout) / 1e6


def reviewed_units():
    done = set()
    for f in RES.glob('review-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                if r.get('ok'):
                    done.add(r['unit'])
    return done


def submit_batch(st, kind, part, reqs, est_in, effort):
    pin, pout = PRICES.get(MODEL, PRICES['claude-opus-5-5'])
    est_cost = (est_in * pin + len(reqs) * 3500 * pout) / 1e6  # ~3.5k output tokens (thinking + answer) per request
    if spent(st) + est_cost > BUDGET:
        sys.exit(f'stop: spent/est {spent(st):.2f} + this batch {est_cost:.2f} USD would pass the budget {BUDGET} USD')
    b = client().messages.batches.create(requests=reqs)
    st['batches'].append({'id': b.id, 'kind': kind, 'part': part, 'n': len(reqs), 'effort': effort, 'model': MODEL if kind == 'review' else VERIFY_MODEL,
                          'est_cost': round(est_cost, 3), 'submitted': time.strftime('%Y-%m-%d %H:%M:%S'), 'collected': False})
    save_state(st)
    print(f'submitted {kind} batch {b.id}: {part}, {len(reqs)} requests, est {est_cost:.2f} USD (total so far ~{spent(st):.2f})')


def cmd_submit(part, limit=None, offset=0, effort='medium'):
    st = load_state()
    done = reviewed_units()
    pending = {cid for b in st['batches'] if not b['collected'] for cid in b.get('ids', [])}
    units = [u for u in read_units(part) if u['id'] not in done and u['id'] not in pending][offset:]
    if limit:
        units = units[:limit]
    if not units:
        print(f'{part}: nothing left to submit')
        return
    system = COMMON + '\n\n' + PART_RULES[part]
    reqs, est_in = [], 0.0
    for u in units:
        reqs.append({'custom_id': u['id'], 'params': {
            'model': MODEL, 'max_tokens': 32000,
            'output_config': {'effort': effort, 'format': {'type': 'json_schema', 'schema': SCHEMA}},
            'system': system,
            'messages': [{'role': 'user', 'content': u['text']}],
        }})
        est_in += est_tokens(system + u['text'])
    for i in range(0, len(reqs), 2000):
        chunk = reqs[i:i + 2000]
        submit_batch(st, 'review', part, chunk, est_in * len(chunk) / len(reqs), effort)
        st = load_state()
        st['batches'][-1]['ids'] = [r['custom_id'] for r in chunk]
        save_state(st, f"submitted {part} batch {st['batches'][-1]['id']}")


def unit_index():
    idx = {}
    for f in WORK.glob('units-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                u = json.loads(l)
                idx[u['id']] = u
    return idx


def context_for(unit_text, ref):
    """The block of the unit that holds the ref (whole card / passage), or the paragraph lines for long texts."""
    base = ref.split(' ')[0]
    blocks = unit_text.split('\n\n')
    key = '[' + base.split(':')[0] + ':' + ':'.join(base.split(':')[1:2])
    block = next((b for b in blocks if f'[{base}]' in b), None) or next((b for b in blocks if b.startswith(key)), None) or unit_text[:2500]
    if len(block) <= 3000:
        return block
    field = ref.split(' ')[1] if ' ' in ref else ''
    tag = re.sub(r'中$', '', field)
    lines = block.split('\n')
    keep = [lines[0]] + [l for l in lines if tag and (l.strip().startswith(f'[{tag}]') or l.strip().startswith(f'[{tag}中]'))]
    return '\n'.join(keep)[:3000]


def all_issues():
    out = []
    for f in sorted(RES.glob('review-*.jsonl')):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                for i, iss in enumerate(r.get('issues', [])):
                    out.append({**iss, 'unit': r['unit'], 'part': r['part'], 'key': f"{r['unit']}#{i}"})
    return out


def verified_keys():
    done = set()
    for f in RES.glob('verify-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                done.add(json.loads(l)['key'])
    return done


def cmd_verify(part=None, effort='high'):
    st = load_state()
    done = verified_keys()
    pending = {k for b in st['batches'] if not b['collected'] and b['kind'] == 'verify' for k in b.get('keys', [])}
    issues = [x for x in all_issues() if x['key'] not in done and x['key'] not in pending and (not part or x['part'] == part)]
    if not issues:
        print('verify: nothing new')
        return
    idx = unit_index()
    groups, cur, clen = [], [], 0
    for x in issues:
        ctx = context_for(idx[x['unit']]['text'], x['ref'])
        block = f"### {len(cur) + 1}\n上下文:\n{ctx}\n位置: {x['ref']}\n问题类型: {x['type']}\n原文: {x['original']}\n建议改为: {x['fix']}\n理由: {x['reason']}"
        if cur and (len(cur) >= 15 or clen + len(block) > 12000):
            groups.append(cur)
            cur, clen = [], 0
            block = re.sub(r'^### \d+', '### 1', block)
        cur.append((x, block))
        clen += len(block)
    if cur:
        groups.append(cur)
    reqs, est_in, keymap = [], 0.0, {}
    n0 = sum(1 for b in st['batches'] if b['kind'] == 'verify')
    for gi, g in enumerate(groups):
        cid = f'v{n0:02d}-{gi:05d}'
        keymap[cid] = [x['key'] for x, _ in g]
        text = '\n\n'.join(b for _, b in g)
        reqs.append({'custom_id': cid, 'params': {
            'model': VERIFY_MODEL, 'max_tokens': 32000,
            'output_config': {'effort': effort, 'format': {'type': 'json_schema', 'schema': VERDICT_SCHEMA}},
            'system': VERIFY_SYSTEM,
            'messages': [{'role': 'user', 'content': text}],
        }})
        est_in += est_tokens(VERIFY_SYSTEM + text)
    global MODEL
    keep = MODEL
    MODEL = VERIFY_MODEL
    submit_batch(st, 'verify', part or 'all', reqs, est_in, effort)
    MODEL = keep
    st = load_state()
    st['batches'][-1]['keymap'] = keymap
    st['batches'][-1]['keys'] = [k for ks in keymap.values() for k in ks]
    save_state(st, f"submitted verify batch {st['batches'][-1]['id']}")


RECHECK_SCHEMA = {
    'type': 'object',
    'properties': {
        'checks': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'n': {'type': 'integer'},
                    'ok': {'type': 'boolean', 'description': 'true if the line is now correct and natural'},
                    'problem': {'type': 'string', 'description': 'empty if ok; else one short sentence in Simplified Chinese'},
                    'fix': {'type': 'string', 'description': 'empty if ok; else the corrected text of the wrong part only (one sentence, gloss or field), with {} kept'},
                    'confidence': {'type': 'integer', 'description': '1 (unsure) to 5 (certain)'},
                },
                'required': ['n', 'ok', 'problem', 'fix', 'confidence'],
                'additionalProperties': False,
            },
        }
    },
    'required': ['checks'],
    'additionalProperties': False,
}

RECHECK_SYSTEM = """You are a native German editor and teacher of German to Chinese speakers. An automatic pipeline has
just applied corrections to the content of a German-learning game for Chinese learners (levels A1 to C1). For each
numbered item you see what was changed (before -> after) and the whole line as it now stands in the data file
(TSV rows are shown as column=value). Check the line as it now stands:
- Is the German correct and natural? Does each Chinese gloss/translation match its German? Is the {} blank on the right
  word (the card's word or the grammar point)? Did the edit break something (a sentence cut off, a translation that now
  belongs to another sentence, doubled words, a wrong article)?
- Mark ok=true when a native teacher would accept it. Do not report matters of taste or correct variants.
- Mark ok=false only for a real error; give the corrected text of the wrong part in fix.
Write problem in Simplified Chinese, one short sentence. Confidence 5 = certain."""

RECHECK_FILES = ['data/wortschatz/*.tsv', 'src/data/examples*.ts', 'src/data/grammar/*.ts', 'src/data/letters.ts']


def _recheck_index():
    lines = []
    for g in RECHECK_FILES:
        for p in sorted(ROOT.glob(g)):
            rel = str(p.relative_to(ROOT))
            txt = p.read_text(encoding='utf-8').split('\n')
            header = txt[0].split('\t') if rel.endswith('.tsv') else None
            for i, l in enumerate(txt):
                if i == 0 and header:
                    continue
                lines.append((rel, i + 1, l, re.sub(r'[{}]', '', l), header))
    return lines


def _render_line(l, header, needle=''):
    """A TSV row as column=value; an article/letter row (paragraphs joined by ｜) only at the changed paragraph."""
    if header:
        parts = l.split('\t')
        k = None
        if any('｜' in v for v in parts):
            for v in parts:
                for j, para in enumerate(v.split('｜')):
                    if needle and needle in re.sub(r'[{}]', '', para):
                        k = j
                        break
                if k is not None:
                    break
        out = []
        for i, v in enumerate(parts):
            if not v.strip():
                continue
            if k is not None and '｜' in v:
                paras = v.split('｜')
                v = f'[第 {k + 1} 段] ' + (paras[k] if k < len(paras) else '')
            elif k is not None:
                v = v[:200]
            out.append(f'{header[i] if i < len(header) else i}={v[:1500]}')
        return '\n'.join(out), k
    l = l.strip()
    return (l if len(l) <= 1200 else l[:1200] + ' …'), None


def recheck_items():
    import csv
    rows = list(csv.DictReader((OUT / 'apply-done.tsv').open(encoding='utf-8'), delimiter='\t'))
    idx = _recheck_index()
    items = {}
    for x in rows:
        final = x['定稿'].replace(' ⏎ ', '\n')
        de = final.split(' | ')[0]
        de = re.sub(r'^\[[^\]]*\]\s*', '', de)
        needle = re.sub(r'[{}]', '', de).strip()
        hit = None
        for n in (needle[:80], needle[:40]):
            if len(n) < 4:
                continue
            m = [t for t in idx if n in t[3]]
            if len(m) >= 1:
                hit = m[0] if len(m) == 1 else next((t for t in m if x['位置'].split(':')[-1].split()[0] in t[2]), m[0])
                break
        if hit:
            line, k = _render_line(hit[2], hit[4], n)
            key = f'{hit[0]}:{hit[1]}' + (f'#p{k + 1}' if k is not None else '')
        else:
            line, key = final[:1500], f"nf:{x['key']}"
        it = items.setdefault(key, {'key': key, 'where': [], 'changes': [], 'line': line})
        it['where'].append(x['位置'])
        it['changes'].append(f"{x['原文'][:300]}  →  {final[:300]}")
    return list(items.values())


def recheck_done():
    done = set()
    for f in RES.glob('recheck-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                done.add(json.loads(l)['key'])
    return done


def cmd_recheck(effort='high', limit=None):
    st = load_state()
    done = recheck_done()
    pending = {k for b in st['batches'] if not b['collected'] and b['kind'] == 'recheck' for k in b.get('keys', [])}
    items = [i for i in recheck_items() if i['key'] not in done and i['key'] not in pending]
    if limit:
        items = items[:int(limit)]
    if not items:
        print('recheck: nothing new')
        return
    groups, cur, clen = [], [], 0
    for it in items:
        block = f"### {len(cur) + 1}\n位置: {', '.join(it['where'][:4])}\n改动: " + '\n      '.join(it['changes'][:4]) + f"\n现在这一行:\n{it['line']}"
        if cur and (len(cur) >= 15 or clen + len(block) > 14000):
            groups.append(cur)
            cur, clen = [], 0
            block = re.sub(r'^### \d+', '### 1', block)
        cur.append((it, block))
        clen += len(block)
    if cur:
        groups.append(cur)
    reqs, est_in, keymap = [], 0.0, {}
    n0 = sum(1 for b in st['batches'] if b['kind'] == 'recheck')
    for gi, g in enumerate(groups):
        cid = f'r{n0:02d}-{gi:05d}'
        keymap[cid] = [it['key'] for it, _ in g]
        text = '\n\n'.join(b for _, b in g)
        reqs.append({'custom_id': cid, 'params': {
            'model': VERIFY_MODEL, 'max_tokens': 32000,
            'output_config': {'effort': effort, 'format': {'type': 'json_schema', 'schema': RECHECK_SCHEMA}},
            'system': RECHECK_SYSTEM,
            'messages': [{'role': 'user', 'content': text}],
        }})
        est_in += est_tokens(RECHECK_SYSTEM + text)
    RES.mkdir(parents=True, exist_ok=True)
    ip = RES / 'recheck-items.json'
    known = json.loads(ip.read_text()) if ip.exists() else {}
    known.update({it['key']: it for g in groups for it, _ in g})
    ip.write_text(json.dumps(known, ensure_ascii=False, indent=0))
    submit_batch(st, 'recheck', 'all', reqs, est_in, effort)
    st = load_state()
    st['batches'][-1]['keymap'] = keymap
    st['batches'][-1]['keys'] = [k for ks in keymap.values() for k in ks]
    save_state(st, f"submitted recheck batch {st['batches'][-1]['id']} ({len(items)} lines)")


def recheck_report():
    p = RES / 'recheck-items.json'
    if not p.exists():
        return
    items = json.loads(p.read_text())
    rows = []
    for f in RES.glob('recheck-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                v = json.loads(l)
                it = items.get(v['key'], {})
                rows.append([('通过' if v['ok'] else '有问题'), str(v['confidence']), v['key'], ', '.join(it.get('where', [])),
                             it.get('line', ''), v['problem'], v['fix']])
    rows.sort(key=lambda r: (r[0] != '有问题', -int(r[1] or 0)))
    clean = lambda s: str(s).replace('\t', ' ').replace('\n', ' ⏎ ')
    with open(OUT / 'recheck.tsv', 'w', encoding='utf-8') as f:
        f.write('结果\t把握\t文件:行\t位置\t现在这一行\t问题\t建议\n')
        for r in rows:
            f.write('\t'.join(clean(c) for c in r) + '\n')
    print(f"recheck: {len(rows)} lines, {sum(1 for r in rows if r[0] == '有问题')} with problems")


DECIDE_SYSTEM = """You are the final judge, a native German editor and experienced teacher of German to Chinese speakers.
Two earlier editors looked at content of a German-learning game for Chinese learners (A1 to C1): the first called a text
wrong and proposed a fix, the second agreed but was unsure (low confidence). You see the item in its context, the text
called wrong, the second editor's final fix, both reasons. Decide for each one:
- 采纳: the original is really wrong or clearly worse for a learner, and the fix is right.
- 改后采纳: the original has a real problem but the fix is not right; give your own final_fix.
- 不采纳: the original is acceptable (a correct variant, a matter of taste, or the editors misread it).
Be strict and practical: change only what a native teacher would insist on. final_fix is the full corrected text of
that field with the same markup ({} and [] kept), empty when rejected. Confidence 5 = certain. Note in Simplified
Chinese, one short sentence."""


def decide_done():
    done = set()
    for f in RES.glob('decide-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                done.add(json.loads(l)['key'])
    return done


def cmd_decide(effort='high'):
    """Final say on the issues the verify pass adopted with confidence 1-3 (Lucas: 「你来决定」)."""
    import csv
    st = load_state()
    low = {r['key']: r for r in csv.DictReader((OUT / 'review-all.tsv').open(encoding='utf-8'), delimiter='\t')
           if r['复核'] in ('采纳', '改后采纳') and r['把握'] in ('1', '2', '3')}
    done = decide_done()
    pending = {k for b in st['batches'] if not b['collected'] and b['kind'] == 'decide' for k in b.get('keys', [])}
    issues = [x for x in all_issues() if x['key'] in low and x['key'] not in done and x['key'] not in pending]
    if not issues:
        print('decide: nothing new')
        return
    idx = unit_index()
    groups, cur, clen = [], [], 0
    for x in issues:
        v = low[x['key']]
        ctx = context_for(idx[x['unit']]['text'], x['ref'])
        block = (f"### {len(cur) + 1}\n上下文:\n{ctx}\n位置: {x['ref']}\n问题类型: {x['type']}\n原文: {x['original']}\n"
                 f"第一位建议: {x['fix']}\n第一位理由: {x['reason']}\n第二位定稿: {v['复核后定稿'].replace(' ⏎ ', chr(10))}\n第二位说明: {v['复核说明']}")
        if cur and (len(cur) >= 12 or clen + len(block) > 12000):
            groups.append(cur)
            cur, clen = [], 0
            block = re.sub(r'^### \d+', '### 1', block)
        cur.append((x, block))
        clen += len(block)
    if cur:
        groups.append(cur)
    reqs, est_in, keymap = [], 0.0, {}
    n0 = sum(1 for b in st['batches'] if b['kind'] == 'decide')
    for gi, g in enumerate(groups):
        cid = f'd{n0:02d}-{gi:05d}'
        keymap[cid] = [x['key'] for x, _ in g]
        text = '\n\n'.join(b for _, b in g)
        reqs.append({'custom_id': cid, 'params': {
            'model': VERIFY_MODEL, 'max_tokens': 32000,
            'output_config': {'effort': effort, 'format': {'type': 'json_schema', 'schema': VERDICT_SCHEMA}},
            'system': DECIDE_SYSTEM,
            'messages': [{'role': 'user', 'content': text}],
        }})
        est_in += est_tokens(DECIDE_SYSTEM + text)
    submit_batch(st, 'decide', 'all', reqs, est_in, effort)
    st = load_state()
    st['batches'][-1]['keymap'] = keymap
    st['batches'][-1]['keys'] = [k for ks in keymap.values() for k in ks]
    save_state(st, f"submitted decide batch {st['batches'][-1]['id']} ({len(issues)} issues)")


LEFTOVER_SCHEMA = {
    'type': 'object', 'additionalProperties': False, 'required': ['items'],
    'properties': {'items': {'type': 'array', 'items': {
        'type': 'object', 'additionalProperties': False,
        'required': ['n', 'status', 'note_zh', 'edits', 'question_zh', 'options_zh', 'recommend_zh'],
        'properties': {
            'n': {'type': 'integer'},
            'status': {'type': 'string', 'enum': ['already_fixed', 'fix', 'keep', 'ask']},
            'note_zh': {'type': 'string'},
            'edits': {'type': 'array', 'items': {'type': 'object', 'additionalProperties': False,
                                                 'required': ['file', 'line', 'old', 'new'],
                                                 'properties': {'file': {'type': 'string'}, 'line': {'type': 'integer'},
                                                                'old': {'type': 'string'}, 'new': {'type': 'string'}}}},
            'question_zh': {'type': 'string'},
            'options_zh': {'type': 'array', 'items': {'type': 'string'}},
            'recommend_zh': {'type': 'string'}}}}}}

LEFTOVER_SYSTEM = """You are the final editor, a native German speaker and experienced teacher of German to Chinese speakers, for
a German-learning web game for Chinese learners (A1-C1). Earlier review passes found the issues below, but an automatic
patcher could not apply them. Since then the data has changed and some issues were fixed by hand. For each issue you get
what the reviewers said and the CURRENT source lines it is most likely about (file:line, raw text; long lines are cut to
a window marked with …). Decide each one:
- already_fixed: the current text no longer has the problem (or the quoted original is gone and the place now reads fine).
- fix: the problem is real in the current text. Give exact edits: `old` must be copied character for character from ONE
  shown line (keep {braces}, [brackets], ｜, quotes, tabs as they are; never span two lines; make `old` long enough to be
  unique in that line), `new` is its replacement. Keep the change minimal. In TSV rows never add or remove a tab. In .ts
  files never add or remove quote characters. When a German sentence changes, fix its Chinese translation in the same row
  too if needed. {word} marks the cloze blank: keep exactly one blank around the word form being taught.
- keep: the current text is correct German / correct Chinese and the suggestion is a matter of taste, or wrong.
- ask: ONLY when the answer depends on the game owner's product or design choice (e.g. deleting a sentence or question,
  changing which word or sense a card teaches, a generated sentence pattern that would need a code change), never for
  plain German correctness, which you decide yourself. The owner is a B1 learner: write question_zh in plain Chinese,
  2-3 short options_zh, and recommend_zh = the option you recommend and why, in one sentence.
Game conventions: 词性 value "phr" is the game's internal label for adverbs, particles and fixed phrases: changing it is
not needed, answer keep. Headword (原形) and 卡片 fields follow the game's own format; only fix them if clearly wrong.
Regional and colloquial forms are fine when the line is marked as spoken. If no shown line contains the problem and you
cannot tell, answer already_fixed when the quoted original is absent, else keep, and say so in note_zh.
note_zh: one short Chinese sentence on your decision. edits empty unless status is fix; question/options/recommend
empty unless status is ask. Answer every numbered issue."""


def cmd_leftover(effort='high'):
    """Final pass on the issues the patcher skipped (2026-12-09): see scripts/claude-review/leftover.py."""
    st = load_state()
    items = json.loads((CR / 'leftover-items.json').read_text(encoding='utf-8'))
    done = set()
    for p in RES.glob('leftover-*.jsonl'):
        done |= {json.loads(l)['key'] for l in p.open(encoding='utf-8')}
    pending = {k for b in st['batches'] if not b['collected'] and b['kind'] == 'leftover' for k in b.get('keys', [])}
    items = [x for x in items if x['key'] not in done and x['key'] not in pending]
    if not items:
        print('leftover: nothing new')
        return
    groups, cur, clen = [], [], 0
    for x in items:
        lines = '\n'.join(f"  {l['file']}:{l['line']}\n  {l['text']}" for l in x['lines']) or '  (没有找到对应的现行行)'
        block = (f"### {len(cur) + 1}\n位置: {x['where']}\n问题类型: {x['type']}\n原文: {x['original']}\n建议: {x['fix']}\n"
                 f"理由: {x['reason']} {x['note']}\n现行行:\n{lines}")
        if cur and (len(cur) >= 10 or clen + len(block) > 14000):
            groups.append(cur)
            cur, clen = [], 0
            block = re.sub(r'^### \d+', '### 1', block)
        cur.append((x, block))
        clen += len(block)
    if cur:
        groups.append(cur)
    reqs, est_in, keymap = [], 0.0, {}
    n0 = sum(1 for b in st['batches'] if b['kind'] == 'leftover')
    for gi, g in enumerate(groups):
        cid = f'l{n0:02d}-{gi:05d}'
        keymap[cid] = [x['key'] for x, _ in g]
        text = '\n\n'.join(b for _, b in g)
        reqs.append({'custom_id': cid, 'params': {
            'model': VERIFY_MODEL, 'max_tokens': 32000,
            'output_config': {'effort': effort, 'format': {'type': 'json_schema', 'schema': LEFTOVER_SCHEMA}},
            'system': LEFTOVER_SYSTEM,
            'messages': [{'role': 'user', 'content': text}],
        }})
        est_in += est_tokens(LEFTOVER_SYSTEM + text)
    submit_batch(st, 'leftover', 'all', reqs, est_in, effort)
    st = load_state()
    st['batches'][-1]['keymap'] = keymap
    st['batches'][-1]['keys'] = [k for ks in keymap.values() for k in ks]
    save_state(st, f"submitted leftover batch {st['batches'][-1]['id']} ({len(items)} issues)")


def text_of(msg):
    return next((b.text for b in msg.content if b.type == 'text'), '')


def collect(st, b):
    c = client()
    RES.mkdir(parents=True, exist_ok=True)
    rows, cost, usage_tot = [], 0.0, {}
    for r in c.messages.batches.results(b['id']):
        res = r.result
        if res.type != 'succeeded':
            rows.append({'cid': r.custom_id, 'ok': False, 'why': res.type})
            continue
        msg = res.message
        u = msg.usage.model_dump() if hasattr(msg.usage, 'model_dump') else dict(msg.usage)
        u = {k: v for k, v in u.items() if isinstance(v, int)}
        for k, v in u.items():
            usage_tot[k] = usage_tot.get(k, 0) + v
        cost += cost_of(u, b['model'])
        if msg.stop_reason != 'end_turn':
            rows.append({'cid': r.custom_id, 'ok': False, 'why': msg.stop_reason})
            continue
        try:
            rows.append({'cid': r.custom_id, 'ok': True, 'data': json.loads(text_of(msg))})
        except json.JSONDecodeError:
            rows.append({'cid': r.custom_id, 'ok': False, 'why': 'bad json'})
    if b['kind'] == 'review':
        with open(RES / f"review-{b['part']}-{b['id'][-8:]}.jsonl", 'w') as f:
            for r in rows:
                f.write(json.dumps({'unit': r['cid'], 'part': b['part'], 'ok': r['ok'], 'why': r.get('why'),
                                    'issues': r['data']['issues'] if r['ok'] else []}, ensure_ascii=False) + '\n')
    elif b['kind'] == 'decide':
        with open(RES / f"decide-{b['id'][-8:]}.jsonl", 'w') as f:
            for r in rows:
                keys = b['keymap'].get(r['cid'], [])
                if not r['ok']:
                    continue
                for v in r['data']['verdicts']:
                    if 1 <= v['n'] <= len(keys):
                        f.write(json.dumps({'key': keys[v['n'] - 1], **v}, ensure_ascii=False) + '\n')
    elif b['kind'] == 'leftover':
        with open(RES / f"leftover-{b['id'][-8:]}.jsonl", 'w') as f:
            for r in rows:
                keys = b['keymap'].get(r['cid'], [])
                if not r['ok']:
                    continue
                for v in r['data']['items']:
                    if 1 <= v['n'] <= len(keys):
                        f.write(json.dumps({'key': keys[v['n'] - 1], **v}, ensure_ascii=False) + '\n')
    elif b['kind'] == 'recheck':
        with open(RES / f"recheck-{b['id'][-8:]}.jsonl", 'w') as f:
            for r in rows:
                keys = b['keymap'].get(r['cid'], [])
                if not r['ok']:
                    continue
                for v in r['data']['checks']:
                    if 1 <= v['n'] <= len(keys):
                        f.write(json.dumps({'key': keys[v['n'] - 1], **v}, ensure_ascii=False) + '\n')
    else:
        with open(RES / f"verify-{b['id'][-8:]}.jsonl", 'w') as f:
            for r in rows:
                keys = b['keymap'].get(r['cid'], [])
                if not r['ok']:
                    continue
                for v in r['data']['verdicts']:
                    if 1 <= v['n'] <= len(keys):
                        f.write(json.dumps({'key': keys[v['n'] - 1], **v}, ensure_ascii=False) + '\n')
    b.update({'collected': True, 'cost': round(cost, 4), 'usage': usage_tot,
              'failed': sum(1 for r in rows if not r['ok'])})
    save_state(st, f"collected {b['kind']} {b['id']}")
    print(f"collected {b['kind']} {b['id']}: {len(rows)} results, {b['failed']} failed, cost {cost:.3f} USD, usage {usage_tot}")


def cmd_poll(wait=0):
    st = load_state()
    c = client()
    t0 = time.time()
    while True:
        open_ = [b for b in st['batches'] if not b['collected']]
        if not open_:
            break
        for b in open_:
            s = c.messages.batches.retrieve(b['id'])
            if s.processing_status == 'ended':
                collect(st, b)
            else:
                print(f"{b['id']} ({b['kind']} {b['part']}): {s.processing_status} {s.request_counts}")
        if not [b for b in st['batches'] if not b['collected']] or time.time() - t0 > wait:
            break
        time.sleep(60)
    print(f'total cost so far ~{spent(load_state()):.2f} USD')


SOURCE_GLOBS = ['data/wortschatz/*.tsv', 'src/data/*.ts', 'src/data/grammar/*.ts', 'src/core/*.ts']


def source_of(text):
    """Where to edit: the first hand-made file (TSV first, generated *-gen.ts last) that holds the text."""
    t = re.sub(r'[{}\[\]]', '', text).strip()
    if len(t) < 6:
        return ''
    files = []
    for g in SOURCE_GLOBS:
        files += sorted(ROOT.glob(g))
    files.sort(key=lambda p: (p.name.endswith('-gen.ts') or p.name == 'lexicon.ts', p.suffix != '.tsv'))
    for p in files:
        try:
            s = _cache.setdefault(p, p.read_text(encoding='utf-8'))
        except Exception:
            continue
        flat = re.sub(r'[{}\[\]]', '', s)
        i = flat.find(t)
        if i >= 0:
            return f'{p.relative_to(ROOT)}:{flat.count(chr(10), 0, i) + 1}'
    return ''


_cache = {}


def cmd_report():
    OUT.mkdir(parents=True, exist_ok=True)
    st = load_state()
    verdicts = {}
    for f in RES.glob('verify-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                v = json.loads(l)
                verdicts[v['key']] = v
    sev = {'高': 0, '中': 1, '低': 2}
    rows = []
    for x in all_issues():
        v = verdicts.get(x['key'], {})
        final = v.get('final_fix') or (x['fix'] if v.get('verdict') == '采纳' else '')
        rows.append({
            '复核': v.get('verdict', '未复核'), '把握': str(v.get('confidence', '')), '严重度': x['severity'], '类型': x['type'],
            '部分': x['part'], '位置': x['ref'], '原文': x['original'], '建议': x['fix'], '复核后定稿': final,
            '理由': x['reason'], '复核说明': v.get('note', ''), '源文件': source_of(x['original']), 'key': x['key'],
        })
    order = {'采纳': 0, '改后采纳': 1, '未复核': 2, '不采纳': 3}
    rows.sort(key=lambda r: (order.get(r['复核'], 9), sev.get(r['严重度'], 9), -int(r['把握'] or 0), r['部分'], r['位置']))
    cols = ['复核', '把握', '严重度', '类型', '部分', '位置', '原文', '建议', '复核后定稿', '理由', '复核说明', '源文件', 'key']
    clean = lambda s: str(s).replace('\t', ' ').replace('\n', ' ⏎ ')
    with open(OUT / 'review-all.tsv', 'w', encoding='utf-8') as f:
        f.write('\t'.join(cols) + '\n')
        for r in rows:
            f.write('\t'.join(clean(r[c]) for c in cols) + '\n')
    fails = []
    for f in RES.glob('review-*.jsonl'):
        for l in f.read_text().splitlines():
            if l.strip():
                r = json.loads(l)
                if not r['ok']:
                    fails.append(f"{r['unit']}\t{r.get('why')}")
    (OUT / 'failed-units.txt').write_text('\n'.join(fails) + '\n')
    from collections import Counter
    summ = {
        'cost_usd': round(spent(st), 2),
        'batches': [{k: b.get(k) for k in ('id', 'kind', 'part', 'n', 'effort', 'cost', 'est_cost', 'failed', 'collected', 'usage')} for b in st['batches']],
        'issues': len(rows),
        'by_verdict': Counter(r['复核'] for r in rows),
        'by_part_type': Counter(f"{r['部分']}/{r['类型']}" for r in rows),
        'reviewed_units': {p: len([1 for u in reviewed_units() if u.startswith(p)]) for p in ('cards', 'misc', 'passages', 'articles', 'letters')},
    }
    (OUT / 'summary.json').write_text(json.dumps(summ, ensure_ascii=False, indent=1))
    recheck_report()
    print(json.dumps({k: v for k, v in summ.items() if k != 'batches'}, ensure_ascii=False, indent=1))


def cmd_recover():
    """Add batches that exist at Anthropic but are missing from state.json (e.g. the job died before saving)."""
    st = load_state()
    known = {b['id'] for b in st['batches']}
    for b in client().messages.batches.list(limit=100):
        if b.id not in known:
            print('found unknown batch', b.id, b.processing_status, b.request_counts)
            st['batches'].append({'id': b.id, 'kind': 'unknown', 'part': '?', 'n': 0, 'collected': True, 'cost': 0.0,
                                  'note': 'not in state; inspect by hand'})
    save_state(st, 'recover')


def cmd_rules(*names):
    sys.path.insert(0, str(Path(__file__).parent))
    import rules_review
    rules_review.main(list(names) or list(rules_review.JOBS))


def rules_cost():
    return sum(json.loads(f.read_text()).get('_usage', {}).get('cost_usd', 0) for f in OUT.glob('rules-*.json')) if OUT.exists() else 0.0


def cmd_auto():
    """claude-review/request.json: {"steps": [["submit", "cards", {"limit": 20}], ["verify"], ["poll", {"wait": 18000}], ["report"]]}"""
    req = json.loads((CR / 'request.json').read_text())
    for step in req['steps']:
        name, args = step[0], step[1:]
        kw = args[-1] if args and isinstance(args[-1], dict) else {}
        pos = [a for a in args if not isinstance(a, dict)]
        print(f'== {name} {pos} {kw}', flush=True)
        {'submit': cmd_submit, 'verify': cmd_verify, 'poll': cmd_poll, 'report': cmd_report, 'recover': cmd_recover, 'rules': cmd_rules, 'recheck': cmd_recheck, 'decide': cmd_decide, 'leftover': cmd_leftover}[name](*pos, **kw)


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    kw = {}
    pos = []
    i = 1
    while i < len(a):
        if a[i].startswith('--'):
            k = a[i][2:]
            kw[k] = int(a[i + 1]) if a[i + 1].isdigit() else a[i + 1]
            i += 2
        else:
            pos.append(a[i])
            i += 1
    {'submit': cmd_submit, 'verify': cmd_verify, 'poll': cmd_poll, 'report': cmd_report, 'auto': cmd_auto, 'recover': cmd_recover, 'rules': cmd_rules, 'recheck': cmd_recheck, 'decide': cmd_decide, 'leftover': cmd_leftover}[a[0]](*pos, **kw)
