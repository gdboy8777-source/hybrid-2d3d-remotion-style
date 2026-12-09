#!/usr/bin/env python3
"""Narration transcript = the master clock for the storyboard.
   pip install faster-whisper imageio-ffmpeg   (or have ffmpeg on PATH)
   python3 scripts/transcribe.py video.mp4  [model=base.en]   ->  docs/reference/transcript.local.json  (git-ignored: it is third-party text)
"""
import json, os, shutil, subprocess, sys, tempfile

video = sys.argv[1]
model = sys.argv[2] if len(sys.argv) > 2 else "base.en"
ff = shutil.which("ffmpeg")
if not ff:
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
wav = os.path.join(tempfile.gettempdir(), "narration16k.wav")
subprocess.run([ff, "-y", "-loglevel", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav], check=True)

from faster_whisper import WhisperModel
segs, _ = WhisperModel(model, device="cpu", compute_type="int8").transcribe(wav, vad_filter=True, beam_size=1)
out = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segs]
os.makedirs("docs/reference", exist_ok=True)
json.dump(out, open("docs/reference/transcript.local.json", "w"), indent=1, ensure_ascii=False)
print(f"{len(out)} segments, {sum(len(s['text'].split()) for s in out)} words -> docs/reference/transcript.local.json")
