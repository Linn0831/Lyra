#!/usr/bin/env python3
"""Cuts the settings window's faces (src/fonts/*.woff2) from their sources, keeping only the characters the window shows.

    python3 tools/window-fonts.py FOLDER      (needs: pip install fonttools brotli; and node)

FOLDER holds the source files, from https://github.com/google/fonts (all SIL Open Font License 1.1, texts in src/fonts/):
    ofl/huninn/Huninn-Regular.ttf                      -> huninn.ttf
    ofl/chirongoroundtc/ChironGoRoundTC[wght].ttf      -> chirongoroundtc.ttf
    ofl/notoseriftc/NotoSerifTC[wght].ttf              -> notoseriftc.ttf
    ofl/notoserifsc/NotoSerifSC[wght].ttf              -> notoserifsc.ttf
    ofl/cormorantgaramond/CormorantGaramond[wght].ttf  -> cormorantgaramond.ttf
Writes the .woff2 files and fonts.json, which tools/build.mjs puts into the page. The cut faces carry names of their own, as the licence asks of changed fonts."""
import json, os, subprocess, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'fonts')
# file, source, the name in the page, weight cut (None: the source has one), the language whose characters it needs
FACES = [('lyra-round.woff2', 'huninn.ttf', 'Lyra Round', None, 'zh-Hant'), ('lyra-round-sc.woff2', 'chirongoroundtc.ttf', 'Lyra Round SC', 450, 'zh-Hans'),
         ('lyra-serif.woff2', 'notoseriftc.ttf', 'Lyra Serif', 500, 'zh-Hant'), ('lyra-serif-sc.woff2', 'notoserifsc.ttf', 'Lyra Serif SC', 500, 'zh-Hans'),
         ('lyra-garamond.woff2', 'cormorantgaramond.ttf', 'Lyra Garamond', 600, 'en')]

def main(folder):
    chars = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'window-chars.mjs')]))
    listed = []
    for name, src, family, weight, lang in FACES:
        font = TTFont(os.path.join(folder, src))
        if weight and 'fvar' in font:
            font = instantiateVariableFont(font, {a.axisTag: (weight if a.axisTag == 'wght' else a.defaultValue) for a in font['fvar'].axes})
        have = font.getBestCmap()
        want = ''.join(c for c in chars[lang] if ord(c) in have)
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'lnum', 'tnum']; o.hinting = False; o.name_IDs = [0, 1, 2, 4, 6, 13, 14]; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(text=want); s.subset(font)
        for r in font['name'].names:
            if r.nameID in (1, 4): r.string = family
            if r.nameID == 6: r.string = family.replace(' ', '')
        font.flavor = 'woff2'; font.save(os.path.join(OUT, name))
        listed.append({'file': name, 'family': family, 'weight': '100 900', 'lang': lang, 'chars': want})
        print(name, len(want), 'characters,', os.path.getsize(os.path.join(OUT, name)), 'bytes; not in the source:', ''.join(c for c in chars[lang] if ord(c) not in have) or '-')
    with open(os.path.join(OUT, 'fonts.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(listed, f, ensure_ascii=False, indent=1); f.write('\n')

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
