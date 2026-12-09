#!/usr/bin/env python3
"""Measure the reference's pacing from a video (v6). usage: python3 scripts/reference-cuts.py source.mp4 [transcript.json] > cuts.json
Needs ffmpeg on PATH (or imageio-ffmpeg). Scene threshold 0.22 on a 320 px downscale: 254 cuts in the 13:44 reference
(v2/v5 reported ~160 with a coarser detector -> shots are SHORTER than v5 believed: mean 3.2 s, median 2.4 s)."""
import re, sys, json, subprocess, statistics as st
try:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF = 'ffmpeg'
src = sys.argv[1]
log = subprocess.run([FF, '-hide_banner', '-i', src, '-an', '-vf', 'scale=320:-2,select=gt(scene\\,0.22),showinfo', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log)
dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
cuts = [0.0] + [float(m.group(1)) for m in re.finditer(r'pts_time:([0-9.]+)', log)]
shots = [b - a for a, b in zip(cuts, cuts[1:] + [dur])]
out = dict(duration=round(dur, 2), cuts=len(cuts) - 1, mean_shot=round(st.mean(shots), 2), median_shot=round(st.median(shots), 2), cut_times=[round(c, 2) for c in cuts[1:]])
if len(sys.argv) > 2:
    tr = json.load(open(sys.argv[2])); bounds = [x['s'] for x in tr] + [x['e'] for x in tr]
    near = lambda c, tol: min(abs(c - b) for b in bounds) <= tol
    out['cuts_within_0.2s_of_phrase_pct'] = round(100 * sum(near(c, .2) for c in cuts[1:]) / (len(cuts) - 1))
print(json.dumps(out))
