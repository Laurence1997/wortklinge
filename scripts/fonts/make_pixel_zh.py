# Builds public/fonts/wk-pixel-zh-subset.woff2, the Chinese pixel face of the headings (--px-zh in src/ui/ui7.css: panel
# titles, banners, 传说). It is Fusion Pixel (TakWolf, SIL OFL 1.1) cut down to the characters those headings can show and
# renamed, as the OFL asks. A character it lacks falls back to the system font and stands out in the title.
# Kept: everything the file has now. Added: the Chinese in the texts of src/core, src/ui, src/game and src/main.ts, and in
# the names (zh, title, name, label, npc, head, who) of src/data. So run it again after adding a heading.
# Source: `npm pack @fontpkg/fusion-pixel@20220405.0.0`, fusion-pixel.ttf inside. Needs fonttools + brotli.
# Run: python3 scripts/fonts/make_pixel_zh.py path/to/fusion-pixel.ttf
#      python3 scripts/fonts/make_pixel_zh.py --check        (only lists what is missing)
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'public/fonts/wk-pixel-zh-subset.woff2'
NAME = 'WK Pixel ZH'
NOT_IN_SOURCE = set(map(ord, '囔砣诶赝颚'))
STRING = r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`"
FIELD = re.compile(r'\b(?:zh|title|name|label|npc|head|who)\s*:\s*(?:' + STRING + ')')


def texts(path: Path, pattern: re.Pattern) -> str:
    code = re.sub(r'/\*.*?\*/', '', path.read_text(encoding='utf-8'), flags=re.S)
    code = re.sub(r'(^|\s)//.*$', '', code, flags=re.M)
    return ''.join(a or b or c for a, b, c in pattern.findall(code))


def wanted() -> set[int]:
    src = ROOT / 'src'
    files = [src / 'main.ts', *(p for d in ('core', 'ui', 'game') for p in (src / d).rglob('*.ts'))]
    text = ''.join(texts(p, re.compile(STRING)) for p in files) + ''.join(texts(p, FIELD) for p in (src / 'data').rglob('*.ts'))
    return {ord(c) for c in text if '\u3000' <= c <= '\u9fff' or '\uff00' <= c <= '\uffef'}


def main() -> None:
    have = set(TTFont(FONT).getBestCmap())
    missing = sorted(wanted() - have - NOT_IN_SOURCE)
    print(f'{len(have)} characters in the font, {len(missing)} missing:', ''.join(map(chr, missing)))
    if '--check' in sys.argv:
        return
    font = TTFont(sys.argv[1])
    options = subset.Options(layout_features=[], hinting=False, name_IDs=[1, 2, 3, 4, 5, 6, 10, 11], notdef_outline=True)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=have | set(missing))
    cut.subset(font)
    for n in font['name'].names:
        if n.nameID in (1, 3, 4, 6):
            n.string = NAME.replace(' ', '') if n.nameID == 6 else NAME
    font.flavor = 'woff2'
    font.save(FONT)
    print(FONT.name, FONT.stat().st_size, 'bytes,', len(TTFont(FONT).getBestCmap()), 'characters')


main()
