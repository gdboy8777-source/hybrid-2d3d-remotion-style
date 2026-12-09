#!/usr/bin/env bash
# One-pass EVIDENCE REPORT for a reference video (whole film, not samples).
#   bash scripts/analyze-video.sh ref.mp4 [outdir=analysis]
#
# Produces in <outdir>/ :
#   cuts.csv            every detected cut: time_s, scene_score        (shot grammar, ground truth)
#   sheets/sheet_NN.jpg contact sheets, 1 tile / 4 s, 6x5 tiles = 120 s per sheet (sheet_NN starts at NN*120 s)
#   thumbs/             1 fps thumbnails (use for ad-hoc montage / colour sampling)
#   report.md           duration, shot-length stats @ several thresholds, mean colour (RGB/V/S) with p10/p90,
#                       letterbox bar size, loudness + silence count (is narration continuous?)
# Needs: ffmpeg (or `npm i -D ffmpeg-static` -> auto-detected), python3. No PIL/numpy required.
set -euo pipefail
VID="${1:?usage: analyze-video.sh video.mp4 [outdir]}"; OUT="${2:-analysis}"
FF="$(bash "$(dirname "$0")/ffmpeg-path.sh")"
mkdir -p "$OUT/thumbs" "$OUT/sheets"

echo "[1/4] decode once: scene scores + 1 fps thumbs (480 px wide)"
"$FF" -hide_banner -loglevel error -y -threads 2 -i "$VID" -filter_complex \
 "[0:v]scale=480:-2,split=2[a][b];[a]select='gt(scene,0.12)',metadata=print:file=$OUT/scenes.txt[o1];[b]fps=1[o2]" \
 -map "[o1]" -f null - -map "[o2]" -q:v 4 "$OUT/thumbs/t_%04d.jpg"

echo "[2/4] contact sheets (4 s per tile)"
N=$(ls "$OUT/thumbs" | wc -l); S=0
for start in $(seq 1 120 "$N"); do
  "$FF" -hide_banner -loglevel error -y -framerate 1 -start_number "$start" -i "$OUT/thumbs/t_%04d.jpg" \
    -vf "select='not(mod(n,4))',scale=320:-2,tile=6x5" -frames:v 1 -q:v 3 "$OUT/sheets/sheet_$(printf %02d $S).jpg" 2>/dev/null || true
  S=$((S+1))
done

echo "[3/4] audio"
"$FF" -hide_banner -i "$VID" -vn -af "silencedetect=n=-40dB:d=0.6,ebur128=peak=true" -f null - > "$OUT/audio.log" 2>&1 || true

echo "[4/4] stats"
FF="$FF" VID="$VID" OUT="$OUT" python3 - <<'PY'
import os,re,subprocess,glob,colorsys,statistics as S
FF,VID,OUT=[os.environ[k] for k in ('FF','VID','OUT')]
AUD=open(f'{OUT}/audio.log',errors='ignore').read()
dur=0
m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',subprocess.run([FF,'-hide_banner','-i',VID],capture_output=True,text=True).stderr)
if m: dur=int(m[1])*3600+int(m[2])*60+float(m[3])
t=open(f'{OUT}/scenes.txt').read()
pairs=[(float(a),float(b)) for a,b in re.findall(r'pts_time:([\d.]+)\s*\n.*?scene_score=([\d.]+)',t)]
open(f'{OUT}/cuts.csv','w').write('time_s,score\n'+'\n'.join(f'{a:.3f},{b:.3f}' for a,b in pairs))
L=[f'# Reference evidence report\n\nsource: `{os.path.basename(VID)}`  duration: **{dur:.1f}s**\n','## Shot grammar (scene-score thresholds)\n','| threshold | cuts | avg shot s | median s | p10 s | p90 s |','|---|---|---|---|---|---|']
for th in (0.18,0.3,0.4,0.5):
    ts=[a for a,b in pairs if b>=th]; d=[y-x for x,y in zip([0]+ts,ts+[dur])]
    if len(d)>1: L.append(f'| {th} | {len(ts)} | {dur/(len(ts)+1):.2f} | {S.median(d):.2f} | {sorted(d)[len(d)//10]:.2f} | {sorted(d)[len(d)*9//10]:.2f} |')
L.append('\n0.18 includes whip-pans/flash frames (over-counts); 0.4 only catches hard cuts (under-counts). Truth is in between: use both when planning shot count.\n')
def avg(p):
    r=subprocess.run([FF,'-v','error','-i',p,'-vf','crop=iw:ih*0.87:0:ih*0.065,scale=1:1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return tuple(r[:3])
th=sorted(glob.glob(f'{OUT}/thumbs/t_*.jpg'))[::3]
cs=[c for c in (avg(p) for p in th) if len(c)==3]
hv=[colorsys.rgb_to_hsv(*[x/255 for x in c]) for c in cs]
V=sorted(h[2] for h in hv); Sa=sorted(h[1] for h in hv)
mean=tuple(round(S.mean(c[i] for c in cs)) for i in range(3))
L+=['## Colour (picture area, every 3rd second)\n',f'* mean RGB **{mean}**',f'* brightness V mean **{S.mean(V):.3f}** (p10 {V[len(V)//10]:.3f}, p90 {V[len(V)*9//10]:.3f})',f'* saturation S mean **{S.mean(Sa):.3f}** (p10 {Sa[len(Sa)//10]:.3f}, p90 {Sa[len(Sa)*9//10]:.3f})','* check your own stills with `node scripts/palette.mjs out/stills/*.png` or compare with the same crop (cut 6.5 % bars) \n']
raw=subprocess.run([FF,'-v','error','-ss','30','-i',VID,'-frames:v','1','-vf','scale=1920:1080,crop=1:1080:960:0','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
if raw:
    top=next((i for i,v in enumerate(raw) if v>12),0); bot=next((i for i,v in enumerate(raw[::-1]) if v>12),0)
    L.append(f'## Letterbox\n\n* top {top}px / bottom {bot}px of 1080 -> **{top/10.8:.1f} %** each (`uBar` in Post.tsx)\n')
lufs=re.findall(r'I:\s+(-?[\d.]+) LUFS',AUD); lra=re.findall(r'LRA:\s+([\d.]+) LU',AUD)
L+=['## Audio\n',f'* integrated loudness {lufs[-1] if lufs else "?"} LUFS, LRA {lra[-1] if lra else "?"} LU',f'* silent gaps > 0.6 s (< -40 dB): **{AUD.count("silence_start")}**  (0 => continuous narration/music bed: build the edit around the audio, never leave dead air)\n']
open(f'{OUT}/report.md','w').write('\n'.join(L)); print('\n'.join(L))
PY
echo "done -> $OUT/report.md   (now LOOK at every sheet in $OUT/sheets before writing any analysis)"
