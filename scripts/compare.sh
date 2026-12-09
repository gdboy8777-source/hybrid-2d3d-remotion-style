#!/usr/bin/env bash
# Side-by-side QA: reference frame at time T (s) | your render still.   bash scripts/compare.sh ref.mp4 T out/stills/f0070.png [out.jpg]
set -euo pipefail
REF="${1:?ref.mp4}"; T="${2:?seconds}"; MINE="${3:?still.png}"; OUT="${4:-compare_${T}.jpg}"
FF="$(bash "$(dirname "$0")/ffmpeg-path.sh")"
"$FF" -hide_banner -loglevel error -y -ss "$T" -i "$REF" -i "$MINE" -frames:v 1 \
  -filter_complex "[0:v]scale=960:-2[a];[1:v]scale=960:-2[b];[a][b]hstack" -q:v 3 "$OUT"
echo "wrote $OUT  (left = reference, right = yours). Judge: head size, outline weight, DOF, grade, framing asymmetry."
