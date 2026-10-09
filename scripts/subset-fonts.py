#!/usr/bin/env python3
"""Subset self-hosted variable fonts to the scripts the site actually uses.
Source fonts (full) live in assets/fonts-src/; output goes to public/fonts/.
Keeps all OpenType layout features (Persian shaping) and the wght axis.
Run: python3 scripts/subset-fonts.py   (needs: pip install fonttools brotli)"""
import os
from fontTools.ttLib import TTFont
from fontTools import subset
SRC, DST = 'assets/fonts-src', 'public/fonts'
UNICODES = (
    list(range(0x20, 0x7F))            # Basic Latin (digits, URLs, brand names)
    + list(range(0xA0, 0x100))         # Latin-1 punctuation/symbols (« » × ·)
    + list(range(0x600, 0x700))        # Arabic block (Persian letters, digits, punctuation)
    + list(range(0x2000, 0x2070))      # General punctuation incl. ZWNJ/ZWJ, bidi marks, dashes
    + [0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2713, 0x2605, 0x25CC, 0xFDFC]
)
for name in sorted(os.listdir(SRC)):
    if not name.endswith('.woff2'): continue
    f = TTFont(os.path.join(SRC, name))
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']
    o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    s = subset.Subsetter(o); s.populate(unicodes=UNICODES); s.subset(f)
    out = os.path.join(DST, name); f.flavor = 'woff2'; f.save(out)
    print(f'{name}: {os.path.getsize(os.path.join(SRC, name)):,} -> {os.path.getsize(out):,} bytes')
