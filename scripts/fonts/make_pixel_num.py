# Builds public/fonts/wk-pixel-num.woff2: a tiny hand-drawn 5x7 pixel face for the digits 0-9 only (1.0.91).
# Pixelify Sans digits are hard to read (3 looks like 8, 5 like S), so ui2.css puts this face in front of it via unicode-range.
# Run: python3 scripts/fonts/make_pixel_num.py public/fonts/wk-pixel-num.woff2   (needs fonttools + brotli)
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
G={
'0':[".###.","#...#","#...#","#...#","#...#","#...#",".###."],
'1':[".#...","##...",".#...",".#...",".#...",".#...","###.."],
'2':[".###.","#...#","....#","...#.","..#..",".#...","#####"],
'3':["####.","....#","....#",".###.","....#","....#","####."],
'4':["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
'5':["#####","#....","####.","....#","....#","#...#",".###."],
'6':["..##.",".#...","#....","####.","#...#","#...#",".###."],
'7':["#####","....#","...#.","..#..",".#...",".#...",".#..."],
'8':[".###.","#...#","#...#",".###.","#...#","#...#",".###."],
'9':[".###.","#...#","#...#",".####","....#","...#.",".##.."],
}
U=100; ADV=6*U
out=sys.argv[1]
names=['.notdef','space']+['d'+k for k in G]
fb=FontBuilder(900,isTTF=True); fb.setupGlyphOrder(names)
cmap={32:'space'}; cmap.update({ord(k):'d'+k for k in G}); fb.setupCharacterMap(cmap)
glyphs={}
for n in ['.notdef','space']:
    glyphs[n]=TTGlyphPen(None).glyph()
for k,rows in G.items():
    p=TTGlyphPen(None)
    for r,row in enumerate(rows):
        y0=(6-r)*U
        c=0
        while c<5:
            if row[c]=='#':
                e=c
                while e+1<5 and row[e+1]=='#': e+=1
                x0=(c+0.35)*U; x1=(e+1.65)*U  # a little wider than one pixel so the strokes match the bold HUD weight
                ya=y0-0.15*U; yb=y0+1.15*U
                p.moveTo((x0,ya));p.lineTo((x0,yb));p.lineTo((x1,yb));p.lineTo((x1,ya));p.closePath()
                c=e+1
            else: c+=1
    glyphs['d'+k]=p.glyph()
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n:((4*U if n=='d1' else ADV),0) for n in names})
fb.setupHorizontalHeader(ascent=800,descent=-200)
fb.setupNameTable({'familyName':'WK Pixel Num','styleName':'Regular'})
fb.setupOS2(sTypoAscender=800,sTypoDescender=-200,usWinAscent=800,usWinDescent=200)
fb.setupPost()
fb.font.flavor='woff2'; fb.save(out)
