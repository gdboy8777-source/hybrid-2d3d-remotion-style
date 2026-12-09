#!/usr/bin/env python3
"""Speech-to-text -> transcript.tsv (start<TAB>end<TAB>text) + transcript.srt  [+ words.tsv with --words]
   pip install faster-whisper      (CPU ok)
   python3 scripts/transcribe.py narration.mp3 analysis --lang bn            # Bangla narration (multilingual model)
   python3 scripts/transcribe.py ref.mp4 analysis --lang en                  # English reference film (default)
   options: --model small|medium|base.en  --words (word timestamps -> sub-phrase cuts)
v4: the old script hard-coded `base.en` (an ENGLISH-ONLY model: Bangla audio came out as garbage) and crashed with a raw ImportError when
faster-whisper was missing.  Bangla needs a multilingual model; `small` is the smallest that is usable, `medium` is much better.
The transcript is the SCRIPT of the edit: shots are cut on its phrase boundaries (see narration-law.py).
Do not commit copyrighted narration -- analysis/ is git-ignored."""
import sys, os, argparse
ap = argparse.ArgumentParser()
ap.add_argument('media'); ap.add_argument('out', nargs='?', default='analysis')
ap.add_argument('--lang', default='en'); ap.add_argument('--model', default=None); ap.add_argument('--words', action='store_true')
a = ap.parse_args()
try:
    from faster_whisper import WhisperModel
except ImportError:
    sys.exit('faster-whisper missing:  pip install faster-whisper   (needs ffmpeg libs; first run downloads the model)')
if not os.path.exists(a.media): sys.exit(f'no such file: {a.media}')
model = a.model or ('base.en' if a.lang == 'en' else 'small')
if model.endswith('.en') and a.lang != 'en': sys.exit(f'model {model} is English-only; use --model small|medium for --lang {a.lang}')
os.makedirs(a.out, exist_ok=True)
m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 2)
segs, info = m.transcribe(a.media, beam_size=5 if a.lang != 'en' else 1, language=a.lang, vad_filter=a.lang != 'en', word_timestamps=a.words)
def ts(x): return f"{int(x//3600):02d}:{int(x%3600//60):02d}:{x%60:06.3f}".replace('.', ',')
n = 0
with open(f'{a.out}/transcript.tsv', 'w', encoding='utf-8') as t, open(f'{a.out}/transcript.srt', 'w', encoding='utf-8') as s, \
     open(f'{a.out}/words.tsv', 'w', encoding='utf-8') if a.words else open(os.devnull, 'w') as w:
    for i, g in enumerate(segs, 1):
        n = i
        t.write(f"{g.start:.2f}\t{g.end:.2f}\t{g.text.strip()}\n"); t.flush()
        s.write(f"{i}\n{ts(g.start)} --> {ts(g.end)}\n{g.text.strip()}\n\n")
        for x in (g.words or []): w.write(f"{x.start:.2f}\t{x.end:.2f}\t{x.word.strip()}\n")
if n == 0: sys.exit('no speech detected — check the file / language (--lang)')
print(f'wrote {a.out}/transcript.tsv  ({n} phrases, language {a.lang}, model {model})')
