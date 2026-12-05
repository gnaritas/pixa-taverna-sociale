#!/usr/bin/env python3
"""make_og.py — Pixa Taverna Sociale 1200x630 OG card.
No photography: type + palette + hours band only (identity-clean, photos live in the gallery).
Palette: cream paper, alley ink, tavern brick, brass."""
from PIL import Image, ImageDraw, ImageFont
import os

W, H = 1200, 630
CREAM = (244, 236, 219)
INK = (27, 21, 16)
BRICK = (147, 49, 42)
BRASS = (192, 138, 62)
OLIVE = (95, 107, 79)

SERIF_CANDIDATES = [
    "/System/Library/Fonts/Supplemental/Iowan Old Style.ttc",
    "/System/Library/Fonts/Supplemental/Palatino.ttc",
    "/System/Library/Fonts/Supplemental/Georgia.ttf",
    "/Library/Fonts/Georgia.ttf",
]
SANS_CANDIDATES = [
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/Supplemental/Helvetica.ttc",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/Library/Fonts/Arial.ttf",
]

def pick(cands, size):
    for c in cands:
        if os.path.exists(c):
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                pass
    return ImageFont.load_default()

img = Image.new("RGB", (W, H), CREAM)
d = ImageDraw.Draw(img)

# alley band: ink slab across the bottom third with brass rule
d.rectangle([0, 420, W, H], fill=INK)
d.rectangle([0, 420, W, 426], fill=BRASS)

# top rule + kicker
d.rectangle([80, 64, 200, 70], fill=BRICK)
kicker = pick(SANS_CANDIDATES, 26)
d.text((80, 88), "LOGAN SQUARE  ·  CHICAGO  ·  NOW OPEN", font=kicker, fill=OLIVE)

# brand: Pixa big serif, taverna sociale beneath
brand = pick(SERIF_CANDIDATES, 128)
d.text((78, 120), "Pixa", font=brand, fill=INK)
sub = pick(SANS_CANDIDATES, 34)
d.text((82, 268), "TAVERNA  SOCIALE", font=sub, fill=BRICK)

# poster line: the shop's own trio, letterspaced
fam = pick(SANS_CANDIDATES, 26)
d.text((82, 328), "PIZZERIA   ·   PASTA   ·   COCKTAILS", font=fam, fill=OLIVE)

# quote line
quote = pick(SERIF_CANDIDATES, 34)
d.text((80, 372), "a taverna for sharing — 2715 N. Milwaukee Ave", font=quote, fill=INK)

# hours band on the ink slab
hours = pick(SANS_CANDIDATES, 27)
line = "MON–THU 4–11PM   FRI 4PM–12   SAT 11–12   SUN 11–4"
d.text((80, 470), line, font=hours, fill=CREAM)
tel = pick(SANS_CANDIDATES, 24)
d.text((80, 520), "(773) 289-4274   ·   info@oneofakindhospitality.com", font=tel, fill=BRASS)

# right side: diamond motif, brass
for i, (x, y, s) in enumerate([(1020, 150, 26), (1090, 210, 16), (960, 240, 12)]):
    d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], outline=BRICK)

# bottom-right address
addr = pick(SANS_CANDIDATES, 22)
d.text((W - 470, 560), "2715 N. MILWAUKEE AVE, CHICAGO IL", font=addr, fill=(169, 152, 120))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "og.png")
img.save(out, optimize=True)
print(out, os.path.getsize(out))