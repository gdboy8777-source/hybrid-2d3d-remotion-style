#!/usr/bin/env python3
"""Numeric look-gate: compare a SOURCE frame with OUR render (both letter-boxed 16:9 images).
   python3 scripts/measure.py source.png ours.png        (pip install pillow numpy)
Everything is normalised to 1920 px wide and the 68 px bars are cropped first. Prints a table + PASS/FAIL per metric.
Metrics (all measured on the real source, see docs/POSTMORTEM_v3.md):
  black   - 0.5-percentile luminance of the picture      (source ink/blacks ~ 0-6; v2 render was ~44 -> 'blue pencil')
  white   - 99.5-percentile luminance
  sat     - mean HSV saturation                           (source is muted, ~0.18-0.30)
  ink%    - fraction of pixels with luminance < 40        (source close-up ~ 3-9 %)
  line_px - median width of thin dark runs (3..90 px) along rows, @1920   (source hero ring ~ 20-25 px)
A gate is a *tripwire*, not a score: passing it does not mean the shot matches; failing means look at the pair.
"""
import sys
import numpy as np
from PIL import Image

def load(p):
    im = Image.open(p).convert('RGB')
    w, h = im.size
    bar = round(68 * h / 1080)
    im = im.crop((0, bar, w, h - bar)).resize((1920, 944), Image.BILINEAR)
    return np.asarray(im).astype(np.float32)

def metrics(a):
    L = a.mean(2)
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 8, (mx - mn) / np.maximum(mx, 1), 0).mean()
    dark = L < 60
    widths = []
    for y in range(0, 944, 4):
        row = dark[y].astype(np.int8)
        d = np.diff(np.concatenate([[0], row, [0]]))
        s, e = np.where(d == 1)[0], np.where(d == -1)[0]
        widths += [int(b - a_) for a_, b in zip(s, e) if 3 <= b - a_ <= 90]
    return {
        'black': float(np.percentile(L, 0.5)), 'white': float(np.percentile(L, 99.5)),
        'sat': float(sat), 'ink%': float((L < 40).mean() * 100),
        'line_px': float(np.median(widths)) if widths else 0.0,
    }

if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    s, o = metrics(load(sys.argv[1])), metrics(load(sys.argv[2]))
    tol = {'black': 12, 'white': 40, 'sat': 0.10, 'ink%': 5.0, 'line_px': 8}
    bad = 0
    print(f"{'metric':8} {'source':>9} {'ours':>9}  gate")
    for k in s:
        ok = abs(s[k] - o[k]) <= tol[k]; bad += not ok
        print(f"{k:8} {s[k]:9.2f} {o[k]:9.2f}  {'PASS' if ok else 'FAIL'} (tol ±{tol[k]})")
    sys.exit(1 if bad else 0)
