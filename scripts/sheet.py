#!/usr/bin/env python3
"""contact sheet of stills with labels: python3 scripts/sheet.py out.jpg cols img1 img2 ..."""
import sys
from PIL import Image, ImageDraw
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
W = 640
ims = []
for f in files:
    im = Image.open(f).convert('RGB'); h = int(im.height * W / im.width); im = im.resize((W, h))
    ImageDraw.Draw(im).text((6, 4), f.split('/')[-1], fill=(255, 255, 0)); ims.append(im)
rows = (len(ims) + cols - 1) // cols; H = max(i.height for i in ims)
s = Image.new('RGB', (cols * W, rows * H), (0, 0, 0))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * W, (k // cols) * H))
s.save(out, quality=88)
