"""Build Hush Mono: Geist Mono plus the masking rules in rules.py and patterns.py.

Usage: python build.py    (needs fonttools and brotli)
"""

import base64
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

from rules import KEEP_STATES, MASKS, PREFIX_CHARS, TAGGED, Rules, keep_name

ROOT = Path(__file__).parent
FAMILY = "Hush Mono"
WEIGHTS = {"Regular": 400, "Bold": 700}
VERSION = "1.001"

# Shown by Font Book instead of its default text. Keep the lines short and quote the
# password: if a secret wraps onto a second line, the rest of it shows.
SAMPLE_TEXT = """\
password="hunter2"
sk-1a2b3c4d5e6f7g8h
token = getToken()"""


def dot_glyph(cx, cy, r):
    pen = TTGlyphPen(None)
    pen.moveTo((cx, cy + r))
    pen.qCurveTo((cx + r, cy + r), (cx + r, cy))
    pen.qCurveTo((cx + r, cy - r), (cx, cy - r))
    pen.qCurveTo((cx - r, cy - r), (cx - r, cy))
    pen.qCurveTo((cx - r, cy + r), (cx, cy + r))
    pen.closePath()
    return pen.glyph()


def same_look(name):
    pen = TTGlyphPen({name: None})
    pen.addComponent(name, (1, 0, 0, 1, 0, 0))
    return pen.glyph()


def add_glyphs(font):
    prefix_glyphs = [font.getBestCmap()[ord(c)] for c in PREFIX_CHARS]
    width = font["hmtx"][font.getBestCmap()[ord("a")]][0]
    dot = (width // 2, font["OS/2"].sCapHeight // 2, round(width * 5 / 24))
    drawn = {**{name: dot_glyph(*dot) for name in MASKS},
             **{tag: same_look(font.getBestCmap()[ord(char)]) for char, tag in TAGGED},
             **{keep_name(g, state): same_look(g) for g in prefix_glyphs for state in (None, *KEEP_STATES)}}
    font.setGlyphOrder([*font.getGlyphOrder(), *drawn])
    font["glyf"].glyphOrder = font.getGlyphOrder()
    for name, glyph in drawn.items():
        font["glyf"][name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (width, glyph.xMin)
    font["maxp"].numGlyphs = len(font.getGlyphOrder())


def rename(font, family=FAMILY, style="Regular"):
    full = family if style == "Regular" else f"{family} {style}"
    file_name = f"{family.replace(' ', '')}-{style}"
    names = {1: family, 2: style, 3: f"{VERSION};{file_name}", 4: full, 5: f"Version {VERSION}", 6: file_name,
             19: SAMPLE_TEXT}
    font["head"].fontRevision = float(VERSION)
    table = font["name"]
    table.names = [n for n in table.names if n.nameID in (0, 13, 14)]
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)


def mark_bold(font):
    """Tell apps this is the bold of the family, so they do not thicken the regular."""
    font["OS/2"].usWeightClass = WEIGHTS["Bold"]
    font["OS/2"].fsSelection = font["OS/2"].fsSelection & ~(1 << 6) | (1 << 5)
    font["head"].macStyle |= 1


def build_font(style):
    variable = TTFont(ROOT / "source/GeistMono.woff2")
    font = instantiateVariableFont(variable, {"wght": WEIGHTS[style]})
    for tag in ("GSUB", "GPOS", "GDEF", "STAT"):
        if tag in font:
            del font[tag]
    add_glyphs(font)
    addOpenTypeFeaturesFromString(font, Rules(font.getBestCmap()).feature_code())
    rename(font, style=style)
    if style == "Bold":
        mark_bold(font)
    return font


def build_demo(woff2):
    html = (ROOT / "demo.src.html").read_text()
    return html.replace("__FONT__", base64.b64encode(woff2).decode())


def main():
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    (dist / "OFL.txt").write_bytes((ROOT / "source/OFL.txt").read_bytes())
    for style in WEIGHTS:
        name = "HushMono" if style == "Regular" else f"HushMono-{style}"
        font = build_font(style)
        font.flavor = None
        font.save(dist / f"{name}.ttf")
        font.flavor = "woff2"
        font.save(dist / f"{name}.woff2")
        print(f"{name}.woff2: {(dist / f'{name}.woff2').stat().st_size / 1024:.0f} KB")
    (dist / "demo.html").write_text(build_demo((dist / "HushMono.woff2").read_bytes()))


if __name__ == "__main__":
    main()
