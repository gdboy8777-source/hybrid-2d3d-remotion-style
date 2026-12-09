#!/usr/bin/env python3
"""Italian script -> narration mp3 + contiguous storyboard (cuts land EXACTLY on phrase boundaries).
usage: python3 scripts/it-narration.py episodes/it-script.json episodes/it-demo.json public/audio/it-narration.mp3 [--voice it-IT-ElsaNeural] [--rate=-4%]
needs: pip install edge-tts imageio-ffmpeg ; network access to Edge TTS.
Each script beat = one phrase = one shot (narration law). Pad after each phrase (default 0.28 s) = the breath between shots.
"""
import asyncio, json, os, subprocess, sys, tempfile, re
import edge_tts
try:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF = 'ffmpeg'
args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{k}=')), d)
src, out_json, out_mp3 = args[:3]
voice, rate, pad = opt('voice', 'it-IT-DiegoNeural'), opt('rate', '-6%'), float(opt('pad', '0.28'))
script = json.load(open(src))
tmp = tempfile.mkdtemp()

def dur(p):
    r = subprocess.run([FF, '-hide_banner', '-i', p], capture_output=True, text=True).stderr
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r); return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])

async def synth(i, text):
    p = f'{tmp}/b{i:03d}.mp3'
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(p); return p
        except Exception as e:
            print('retry', i, e); await asyncio.sleep(1.5)
    raise SystemExit(f'TTS failed for beat {i}')

async def main():
    files = [await synth(i, b['text']) for i, b in enumerate(script['beats'])]
    # normalise every clip: 48k mono, + `pad` seconds of silence so durations are exact
    wavs, t, beats = [], 0.0, []
    for i, (f, b) in enumerate(zip(files, script['beats'])):
        w = f'{tmp}/b{i:03d}.wav'
        subprocess.run([FF, '-y', '-loglevel', 'error', '-i', f, '-af', f'apad=pad_dur={pad}', '-ar', '48000', '-ac', '1', w], check=True)
        d = dur(w); d = round(d, 3)
        nb = {k: v for k, v in b.items()}
        nb['start'], nb['end'] = round(t, 3), round(t + d, 3)
        nb['caption'] = b['text']
        beats.append(nb); t += d; wavs.append(w)
    lst = f'{tmp}/list.txt'; open(lst, 'w').write(''.join(f"file '{w}'\n" for w in wavs))
    os.makedirs(os.path.dirname(out_mp3) or '.', exist_ok=True)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-b:a', '96k', out_mp3], check=True)
    sb = {k: v for k, v in script.items() if k != 'beats'}
    sb['audio'] = 'audio/' + os.path.basename(out_mp3); sb['beats'] = beats
    json.dump(sb, open(out_json, 'w'), indent=1, ensure_ascii=False)
    words = sum(len(b['text'].split()) for b in beats)
    print(f'{len(beats)} beats, {t:.1f} s, {words} words, {words / t * 60:.0f} wpm, median beat {sorted(b["end"] - b["start"] for b in beats)[len(beats) // 2]:.2f} s')
asyncio.run(main())
