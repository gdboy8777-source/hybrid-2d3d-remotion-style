#!/usr/bin/env bash
# Evidence collection for reverse-engineering a reference video.
#   bash scripts/extract-frames.sh ref.mp4                 -> 1 frame / 30 s contact sheets + scene cuts
#   bash scripts/extract-frames.sh ref.mp4 burst 125 8     -> 8 frames 0.5 s apart from t=125 s (parallax test)
set -euo pipefail
IN="$1"; MODE="${2:-sheet}"
FF="$(bash "$(dirname "$0")/ffmpeg-path.sh")"
mkdir -p ref
if [ "$MODE" = "burst" ]; then
  T="${3:-0}"; N="${4:-8}"
  $FF -v error -y -ss "$T" -i "$IN" -vf "fps=2,scale=640:-1" -frames:v "$N" "ref/burst_${T}_%02d.png"
  $FF -v error -y -framerate 2 -i "ref/burst_${T}_%02d.png" -vf "tile=4x2" -frames:v 1 "ref/burst_${T}_sheet.png"
  echo "wrote ref/burst_${T}_sheet.png"; exit 0
fi
$FF -v error -y -i "$IN" -vf "fps=1/30,scale=480:-1,tile=4x3" "ref/sheet_%02d.jpg"
# scene cuts -> real shot lengths
$FF -hide_banner -i "$IN" -vf "select='gt(scene,0.25)',showinfo" -an -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > ref/cuts.txt || true
echo "contact sheets in ref/, cut list in ref/cuts.txt ($(wc -l < ref/cuts.txt) cuts)"
