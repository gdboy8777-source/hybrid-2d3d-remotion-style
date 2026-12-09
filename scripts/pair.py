#!/usr/bin/env python3
"""One command = same-moment source|ours pair + numeric gates (fixes the v3 workflow where nobody could run measure.py correctly).
   python3 scripts/pair.py <source.mp4> <source_seconds> <ours.png> [out.jpg]
 - extracts the source frame at full 1920x1080 WITH its letterbox (measure.py crops the 68 px bars itself - never pre-crop!)
 - scales ours to the same size, writes  source | ours  side by side (bars cropped for viewing), then runs measure.py
 - render ours with:  npx remotion still src/index.ts <ShotId> ours.png --frame=<N> --gl=swangle --scale=0.5
setup: pip install --break-system-packages pillow numpy imageio-ffmpeg   (ffmpeg binary comes from imageio-ffmpeg if not on PATH)"""
import subprocess, sys, shutil, os
from PIL import Image

def ffmpeg():
    if shutil.which('ffmpeg'): return 'ffmpeg'
    import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()

src, t, ours = sys.argv[1], sys.argv[2], sys.argv[3]
out = sys.argv[4] if len(sys.argv) > 4 else 'pair.jpg'
tmp = out.rsplit('.', 1)[0] + '.src.png'
subprocess.run([ffmpeg(), '-v', 'error', '-y', '-ss', t, '-i', src, '-frames:v', '1', '-vf', 'scale=1920:1080', tmp], check=True)
a = Image.open(tmp).convert('RGB'); b = Image.open(ours).convert('RGB').resize((1920, 1080), Image.BILINEAR)
b.save(out.rsplit('.', 1)[0] + '.ours.png')
v = lambda im: im.crop((0, 68, 1920, 1012)).resize((960, 472))
c = Image.new('RGB', (1920, 472)); c.paste(v(a), (0, 0)); c.paste(v(b), (960, 0)); c.save(out, quality=88)
print('pair ->', out)
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'measure.py'), tmp, out.rsplit('.', 1)[0] + '.ours.png'])
