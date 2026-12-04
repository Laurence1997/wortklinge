#!/usr/bin/env python3
"""规律书 text with Claude (Lucas 2026-12-04, one-off, his time-limited API credit). Report-only: writes
rulesbook-gen/out/*.json; turning that into src/data/rulesBookText.ts is a separate, reviewed step (to_ts.ts).

  gen.py draft   one request per chapter: 一句话 / 为什么 / 常见坑 for every entry, full items for entries without a page
  gen.py check   second pass per chapter: German, rules, Chinese, level; returns the corrected chapter
  gen.py audit   the whole book once, as teacher + educator + psychologist: gaps, order, load, memorability
  gen.py fix     applies the audit findings chapter by chapter
  gen.py all     draft → check → audit → fix (skips steps whose output exists)

Needs ANTHROPIC_API_KEY (GitHub secret in CI). The key is never written anywhere.
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import anthropic

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / 'rulesbook-gen'
OUT = GEN / 'out'
MODEL = 'claude-opus-5-5'
PRICE_IN, PRICE_OUT = 4.0, 20.0  # per million tokens
client = anthropic.Anthropic(max_retries=4)
COST = {'in': 0, 'out': 0}

PERSONA = """你同时是三个人：一位教了二十年德语、专教中国学生的老师；一位教育学家（懂由浅入深、一次只讲一件事、先给最常用的 80%）；一位学习心理学家（懂记忆：讲清「为什么」比死记结论好记，例子要具体、贴生活，错误要正面对比）。
你在给一个德语学习游戏写「规律书」：玩家是在德国生活的中国人，大多 A2–B1，底子不牢。书按语法体系分章，每条规律一页，玩家在战斗里答错会跳到对应那页。"""

STYLE = """写作要求（很重要）：
- 简体中文，短句，像老师当面讲，不要书面腔和 AI 腔：不写「让我们」「值得注意的是」「掌握」「至关重要」「总之」「本质上」，不用感叹号堆砌。
- one（一句话）：这条规律最核心的一句，不超过 40 个汉字，能直接拿去用。
- why（为什么）：2–4 句，讲这条规律背后的道理：它从哪来、逻辑是什么、和汉语或英语比哪里一样哪里不同。词缀就讲意思，介词定格就讲「位置/方向」的逻辑，语序就讲「句框」的思路。不许编造词源或历史；真的没有道理可讲就直说「这是习惯，没有道理，记住例句就行」，再给一个好记的办法。
- pic（形象地记）：1–2 句，给一个让人「一看就懂、忘不掉」的画面或比喻，把抽象规则变成能想象的东西。比如句框：「变位动词和句尾动词像一对括号，中间夹着所有内容」；双向介词：「静止在盒子里 = 第三格，箭头飞进盒子 = 第四格」；第三格：「东西递过去，接手的那个人是第三格」。比喻要准确，不能为了好玩而误导；想不出贴切的就留空。
- pit（常见坑）：2–3 条中国学习者真会犯的错，每条格式「✗ 错误说法 → ✓ 正确说法：一句为什么错」。
- items（只给 hasPage=false 的条目写；hasPage=true 的条目 items 必须是空数组，原页内容不动）：2–5 块，由浅入深。每块：head 小标题；body 正文（可空）；ex 例句 2–4 个，格式「德语|中文」，德语部分会被朗读，不能夹中文和箭头；exc 例外（可空）；table 表格（可空，第一行是表头，每行列数相同，单元格里只放德语或很短的说明）。
- A1/A2 条目只用 A1/A2 常用词；例句要是在德国生活真会说的话，地道、自然，标准德语（德国用法），没有拼写和语法错误。
- 和同章已有页面（给你的 items）和规则怪谈（boards）不矛盾；规则怪谈原文会折叠显示在同一页，不用照抄。
- intro：可空；新条目可以写一句导语（不超过 50 字）。
- 不确定的规则宁可不写，不要写错。"""

ITEM = {
    'type': 'object',
    'properties': {
        'head': {'type': 'string'},
        'body': {'type': 'string'},
        'ex': {'type': 'array', 'items': {'type': 'string'}},
        'exc': {'type': 'string'},
        'table': {'type': 'array', 'items': {'type': 'array', 'items': {'type': 'string'}}},
    },
    'required': ['head', 'body', 'ex', 'exc', 'table'],
    'additionalProperties': False,
}
ENTRY = {
    'type': 'object',
    'properties': {
        'id': {'type': 'string'},
        'intro': {'type': 'string'},
        'one': {'type': 'string'},
        'why': {'type': 'string'},
        'pic': {'type': 'string'},
        'pit': {'type': 'array', 'items': {'type': 'string'}},
        'items': {'type': 'array', 'items': ITEM},
    },
    'required': ['id', 'intro', 'one', 'why', 'pic', 'pit', 'items'],
    'additionalProperties': False,
}
CHAPTER_SCHEMA = {
    'type': 'object',
    'properties': {
        'entries': {'type': 'array', 'items': ENTRY},
        'changes': {'type': 'array', 'items': {'type': 'string'}, 'description': '改了什么（中文，一条一句），draft 时留空'},
    },
    'required': ['entries', 'changes'],
    'additionalProperties': False,
}
AUDIT_SCHEMA = {
    'type': 'object',
    'properties': {
        'overall': {'type': 'string', 'description': '整体评价，中文 3–6 句'},
        'findings': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'chapter': {'type': 'integer'},
                    'id': {'type': 'string', 'description': '涉及的条目 id；建议新增条目时写 new:英文短 id'},
                    'kind': {'type': 'string', 'enum': ['错误', '缺漏', '顺序', '太难或太多', '不好记', '文风', '其他']},
                    'problem': {'type': 'string'},
                    'fix': {'type': 'string', 'description': '具体怎么改'},
                    'priority': {'type': 'string', 'enum': ['高', '中', '低']},
                },
                'required': ['chapter', 'id', 'kind', 'problem', 'fix', 'priority'],
                'additionalProperties': False,
            },
        },
    },
    'required': ['overall', 'findings'],
    'additionalProperties': False,
}


def ask(system, user, schema, effort='high', max_tokens=64000):
    with client.beta.messages.stream(
        model=MODEL,
        max_tokens=max_tokens,
        betas=['server-side-fallback-2026-07-01'],
        system=system,
        messages=[{'role': 'user', 'content': user}],
        output_config={'effort': effort, 'format': {'type': 'json_schema', 'schema': schema}},
        extra_body={'fallbacks': 'default'},
    ) as stream:
        msg = stream.get_final_message()
    COST['in'] += msg.usage.input_tokens
    COST['out'] += msg.usage.output_tokens
    if msg.stop_reason in ('refusal', 'max_tokens'):
        raise RuntimeError(f'stop_reason {msg.stop_reason}')
    text = ''.join(b.text for b in msg.content if b.type == 'text')
    return json.loads(text)


def spec():
    return json.loads((GEN / 'spec.json').read_text())


def save(name, data):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, indent=1))
    checkpoint(f'rulesbook-gen: {name}')


def checkpoint(msg):
    if os.environ.get('RB_AUTOCOMMIT') != '1':
        return
    cost = (COST['in'] * PRICE_IN + COST['out'] * PRICE_OUT) / 1e6
    (OUT / 'cost.json').write_text(json.dumps({**COST, 'usd_this_run': round(cost, 2)}))
    subprocess.run(['git', 'add', str(OUT)], cwd=ROOT)
    subprocess.run(['git', 'commit', '-q', '-m', msg], cwd=ROOT)
    for _ in range(3):
        if subprocess.run(['git', 'pull', '-q', '--rebase', '--autostash'], cwd=ROOT).returncode == 0 and subprocess.run(['git', 'push', '-q'], cwd=ROOT).returncode == 0:
            break


def chapter_brief(ch):
    return json.dumps(ch, ensure_ascii=False)


def toc():
    return '\n'.join(f"{c['chapter']['n']} {c['chapter']['title']}：" + '、'.join(f"{e['id']} {e['title']}（{e['cefr']}·{e['level']}级）" for e in c['entries']) for c in spec())


def draft_one(ch):
    n = ch['chapter']['n']
    if (OUT / f'ch{n}.draft.json').exists():
        return
    user = f"""全书目录（供你知道别的章讲什么，避免重复）：
{toc()}

下面是第 {n} 章「{ch['chapter']['title']}」的条目和现有内容（JSON）。请给每一个条目写 intro / one / why / pic / pit / items，id 照抄，顺序照抄，一个都不能少。changes 留空数组。

{chapter_brief(ch)}"""
    data = ask(PERSONA + '\n\n' + STYLE, user, CHAPTER_SCHEMA)
    save(f'ch{n}.draft.json', data)


def check_one(ch):
    n = ch['chapter']['n']
    if (OUT / f'ch{n}.check.json').exists():
        return
    draft = json.loads((OUT / f'ch{n}.draft.json').read_text())
    user = f"""你现在当审稿人。下面是第 {n} 章的现有内容（spec）和刚写好的稿子（draft）。逐条严查：
1. 德语：每个例句、表格、错句对照里的德语有没有拼写、语法、搭配错误，是不是地道（德国标准用法）；
2. 规律本身对不对、有没有说过头（「一定」「永远」要真的没有例外）；
3. 中文翻译准不准，「为什么」有没有编造；
4. 难度和条目级别是否相符（A1 条目里不能出现 B1 词）；
5. 文风：去掉 AI 腔、书面腔。
6. hasPage=true 的条目 items 必须是空数组。
把改好后的整章完整返回（同样的结构，所有条目都要在），changes 里一条一句写清改了什么；没问题的条目原样返回。

spec：
{chapter_brief(ch)}

draft：
{json.dumps(draft['entries'], ensure_ascii=False)}"""
    data = ask(PERSONA + '\n\n' + STYLE, user, CHAPTER_SCHEMA, effort='high')
    save(f'ch{n}.check.json', data)


def audit():
    if (OUT / 'audit.json').exists():
        return
    book = []
    for ch in spec():
        n = ch['chapter']['n']
        chk = json.loads((OUT / f'ch{n}.check.json').read_text())['entries']
        by = {e['id']: e for e in chk}
        book.append({'chapter': ch['chapter'], 'entries': [{**e, **by.get(e['id'], {}), 'items': e['items'] + by.get(e['id'], {}).get('items', [])} for e in ch['entries']]})
    user = f"""下面是整本「规律书」（不含发音）。请以老师、教育学家、心理学家三重身份从头审一遍，找出问题：
- 错误：规律或德语写错的地方；
- 缺漏：A1–B2 在德国生活要用、而书里没有的规律（目前已知书外还有发音一栏，不用管）；
- 顺序：章内是不是由浅入深、先常用后少用，条目放错章的；
- 太难或太多：一页塞了太多、超出该级别、术语没解释的；
- 不好记：「为什么」讲得空、没讲到点子上的，「形象地记」的比喻不贴切或误导的，例子不贴生活的；
- 文风：AI 腔、书面腔。
只列真正值得改的，按优先级排；不用夸。每条写清在哪、什么问题、具体怎么改。

{json.dumps(book, ensure_ascii=False)}"""
    data = ask(PERSONA, user, AUDIT_SCHEMA, effort='xhigh')
    save('audit.json', data)


def fix_one(ch, findings):
    n = ch['chapter']['n']
    if (OUT / f'ch{n}.json').exists():
        return
    cur = json.loads((OUT / f'ch{n}.check.json').read_text())
    mine = [f for f in findings if f['chapter'] == n and not f['id'].startswith('new:')]
    if not mine:
        save(f'ch{n}.json', {**cur, 'changes': []})
        return
    user = f"""审稿人对第 {n} 章提了下面这些意见。请据此修改，改好后把整章完整返回（所有条目都在，id 和顺序不变，不新增条目），changes 里一条一句写清改了什么；你认为不对的意见可以不改，但要在 changes 里写「未改：原因」。

意见：
{json.dumps(mine, ensure_ascii=False)}

spec：
{chapter_brief(ch)}

当前稿：
{json.dumps(cur['entries'], ensure_ascii=False)}"""
    data = ask(PERSONA + '\n\n' + STYLE, user, CHAPTER_SCHEMA)
    save(f'ch{n}.json', data)


EXTRA = ['articleUse', 'numbers', 'einer', 'wissen', 'suffix', 'timePrep', 'questions']


def extra():
    """Round 2 (after the audit): the entries the audit asked for, plus the suffix page rewritten. Draft + check."""
    full = json.loads((GEN / 'spec2.json').read_text())
    chs = [{'chapter': c['chapter'], 'entries': [e for e in c['entries'] if e['id'] in EXTRA]} for c in full]
    chs = [c for c in chs if c['entries']]
    audit = json.loads((OUT / 'audit.json').read_text())

    def one(ch):
        n = ch['chapter']['n']
        if not (OUT / f'x{n}.draft.json').exists():
            notes = [f for f in audit['findings'] if f['id'].startswith('new:') or f['id'] in ('suffix', 'p4')]
            user = f"""全书目录（第二版，供你知道别的章讲什么，避免重复）：
{toc2(full)}

审稿人（老师、教育学家、心理学家）审完全书后，要求补下面这些条目。这是审稿意见，照着写：
{json.dumps(notes, ensure_ascii=False)}

请给第 {n} 章的这些新条目写 intro / one / why / pic / pit / items（它们都是 hasPage=false，要写完整 items）。suffix 页重写：名词后缀压成一张表（后缀 | 意思 | 冠词），不要逐条长篇，词性细节只说「见第一章词尾几页」；重点写形容词后缀（-lich -ig -isch -los -voll -bar -sam -haft）和动词后缀 -ieren。changes 留空数组。

{chapter_brief(ch)}"""
            save(f'x{n}.draft.json', ask(PERSONA + '\n\n' + STYLE, user, CHAPTER_SCHEMA))
        if not (OUT / f'x{n}.check.json').exists():
            draft = json.loads((OUT / f'x{n}.draft.json').read_text())
            user = f"""你现在当审稿人，严查下面这些新条目：德语对不对、地道不地道；规律有没有说过头；中文和「为什么」有没有编造；「形象地记」准不准；难度和级别是否相符；文风去掉 AI 腔。把改好后的完整内容返回（同样结构，条目都在），changes 一条一句写改了什么。

spec：
{chapter_brief(ch)}

draft：
{json.dumps(draft['entries'], ensure_ascii=False)}"""
            save(f'x{n}.check.json', ask(PERSONA + '\n\n' + STYLE, user, CHAPTER_SCHEMA))

    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, chs))
    checkpoint('rulesbook-gen: extra done')
    print(json.dumps(COST))


def toc2(full):
    return '\n'.join(f"{c['chapter']['n']} {c['chapter']['title']}：" + '、'.join(f"{e['id']} {e['title']}（{e['cefr']}·{e['level']}级）" for e in c['entries']) for c in full)


def run_all():
    chs = spec()
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(draft_one, chs))
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(check_one, chs))
    audit()
    findings = json.loads((OUT / 'audit.json').read_text())['findings']
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda c: fix_one(c, findings), chs))
    checkpoint('rulesbook-gen: done')
    print(json.dumps(COST))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    {'all': run_all, 'audit': audit, 'extra': extra}[cmd]()
