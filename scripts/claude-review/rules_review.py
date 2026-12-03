#!/usr/bin/env python3
"""Claude 批量复查 · part 2: review the grammar explanations (告示牌「格和介词」栏、词性/发音/词缀/前缀页、规则怪谈看板).
Report-only: writes claude-review/out/rules-<name>.json and rules-changes.tsv; never edits the game files.
Run: python scripts/claude-review/rules_review.py [name ...]   (needs ANTHROPIC_API_KEY)
"""
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'claude-review' / 'out'
MODEL = os.environ.get('RULES_MODEL', 'claude-opus-5-5')

JOBS = {
    'boards': ['src/core/gram/boards.ts'],
    'grammar': ['src/ui/rulesGrammar.ts'],
    'wordrules': ['src/ui/rulesBoard.ts', 'src/core/genderRules.ts'],
}
CONTEXT_FILES = ['src/core/gram/hook.ts', 'src/core/gram/prepBlank.ts']

SCHEMA = {
    'type': 'object',
    'properties': {
        'changes': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'file': {'type': 'string'},
                    'where': {'type': 'string', 'description': 'board key / page id + item head, so a person can find it'},
                    'kind': {'type': 'string', 'enum': ['错误', '不准确', '遗漏规则', '遗漏例外', '例句问题', '补充例句', '表述不清', '其他']},
                    'priority': {'type': 'string', 'enum': ['高', '中', '低']},
                    'current': {'type': 'string', 'description': 'the current text (empty for an addition)'},
                    'proposed': {'type': 'string', 'description': 'the new text, ready to paste, same style and length as its neighbours'},
                    'reason': {'type': 'string', 'description': 'one or two sentences in Simplified Chinese'},
                },
                'required': ['file', 'where', 'kind', 'priority', 'current', 'proposed', 'reason'],
                'additionalProperties': False,
            },
        },
        'summary': {'type': 'string', 'description': 'three to six sentences in Simplified Chinese: overall quality and the most important gaps'},
    },
    'required': ['changes', 'summary'],
    'additionalProperties': False,
}

SYSTEM = """You are a linguist specialised in German grammar and an experienced teacher of German to Chinese speakers. You
review the grammar explanations inside a German-learning game for Chinese learners. Game levels: A1 = 1-30, A2 = 31-80,
B1 = 81-120, B2 = 121-200. The explanations are written in Simplified Chinese with German examples ('German|中文').
The game shows them as short notice boards: a board (规则怪谈) is one rule in 2-4 short lines; a 告示牌 page has an intro
and items with a head, a body and examples. The level tags (lv, GRAM_LV, LINE_LV, PREP_LV) say from which level battles
ask the rule.

Review the content (not the TypeScript code style) and list concrete changes:
1. 错误 / 不准确: any rule, table cell, ending, form, case, exception or example that is wrong or misleading, including
   oversimplifications that will cause errors later (say how to word it so it stays short and becomes correct).
2. 遗漏规则 / 遗漏例外: common rules or exceptions that a Chinese learner at that level clearly needs on that page and that
   are missing. Only what is really common in everyday German; propose the exact text to add, in the page's style.
3. 例句问题 / 补充例句: examples that are wrong, unnatural or do not show the rule; places that need one more example.
   Examples must be short, natural, everyday German at the page's level, and use ordinary words.
4. 表述不清: Chinese wording that a learner would misunderstand.
Do not propose rewriting whole pages, adding new pages beyond a clear gap, or changing code. Keep proposals in the same
format as the surrounding text (for example 'Ich helfe dir.|我帮你。'). Write every reason in Simplified Chinese. If a
page is good, propose nothing for it. Finish with a short summary in Simplified Chinese."""


def main(names):
    import anthropic
    c = anthropic.Anthropic()
    OUT.mkdir(parents=True, exist_ok=True)
    ctx = '\n\n'.join(f'=== {f} (context only, do not review) ===\n' + (ROOT / f).read_text() for f in CONTEXT_FILES)
    for name in names:
        dest = OUT / f'rules-{name}.json'
        if dest.exists():
            print(f'{name}: already done ({dest.name}), skipped')
            continue
        body = '\n\n'.join(f'=== {f} ===\n' + (ROOT / f).read_text() for f in JOBS[name])
        for attempt in range(3):
            try:
                with c.messages.stream(
                    model=MODEL, max_tokens=64000,
                    output_config={'effort': 'high', 'format': {'type': 'json_schema', 'schema': SCHEMA}},
                    system=SYSTEM,
                    messages=[{'role': 'user', 'content': ctx + '\n\n' + body + '\n\nReview the files marked without "context only".'}],
                ) as s:
                    msg = s.get_final_message()
                break
            except anthropic.APIError as e:
                print(f'{name}: attempt {attempt + 1} failed: {e}', flush=True)
                time.sleep(30)
        else:
            continue
        if msg.stop_reason != 'end_turn':
            print(f'{name}: stop_reason {msg.stop_reason}')
            continue
        data = json.loads(next(b.text for b in msg.content if b.type == 'text'))
        u = msg.usage
        cost = (u.input_tokens * 4 + u.output_tokens * 20) / 1e6
        data['_usage'] = {'input': u.input_tokens, 'output': u.output_tokens, 'cost_usd': round(cost, 3)}
        dest.write_text(json.dumps(data, ensure_ascii=False, indent=1))
        print(f"{name}: {len(data['changes'])} changes, {cost:.2f} USD", flush=True)
        if os.environ.get('CR_AUTOCOMMIT'):
            import subprocess
            subprocess.run(['git', 'add', str(dest)], cwd=ROOT)
            subprocess.run(['git', 'commit', '-m', f'claude-review: rules {name}'], cwd=ROOT)
            subprocess.run(['git', 'pull', '--rebase', '--autostash'], cwd=ROOT)
            subprocess.run(['git', 'push'], cwd=ROOT)
    rows = []
    for f in sorted(OUT.glob('rules-*.json')):
        for ch in json.loads(f.read_text())['changes']:
            rows.append(ch)
    pr = {'高': 0, '中': 1, '低': 2}
    rows.sort(key=lambda r: (pr[r['priority']], r['file'], r['where']))
    cols = ['priority', 'kind', 'file', 'where', 'current', 'proposed', 'reason']
    clean = lambda s: str(s).replace('\t', ' ').replace('\n', ' ⏎ ')
    with open(OUT / 'rules-changes.tsv', 'w', encoding='utf-8') as f:
        f.write('\t'.join(cols) + '\n')
        for r in rows:
            f.write('\t'.join(clean(r[c]) for c in cols) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:] or list(JOBS))
