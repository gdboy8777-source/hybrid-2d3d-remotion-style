#!/usr/bin/env python3
"""source | ours pairs stacked: python3 scripts/pairs.py out.jpg ref1 ours1 ref2 ours2 ..."""
import sys
from PIL import Image, ImageDraw
out, fs = sys.argv[1], sys.argv[2:]; W = 800; rows = []
for a, b in zip(fs[::2], fs[1::2]):
    ia, ib = [Image.open(x).convert('RGB') for x in (a, b)]
    ia = ia.resize((W, int(ia.height * W / ia.width))); ib = ib.resize((W, int(ib.height * W / ib.width)))
    r = Image.new('RGB', (2 * W + 6, max(ia.height, ib.height)), (255, 255, 255)); r.paste(ia, (0, 0)); r.paste(ib, (W + 6, 0))
    d = ImageDraw.Draw(r); d.text((8, 6), 'SOURCE ' + a.split('/')[-1], fill=(255, 255, 0)); d.text((W + 14, 6), 'OURS v7 ' + b.split('/')[-1], fill=(0, 255, 255)); rows.append(r)
s = Image.new('RGB', (rows[0].width, sum(r.height for r in rows)), (0, 0, 0)); y = 0
for r in rows: s.paste(r, (0, y)); y += r.height
s.save(out, quality=86)
