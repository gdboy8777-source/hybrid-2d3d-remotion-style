#!/usr/bin/env bash
# Prints the path of a FULL ffmpeg (needs select/tile/scene/ebur128 filters).  Use:  FF="$(bash scripts/ffmpeg-path.sh)"
# Order: $FFMPEG -> PATH -> node_modules/ffmpeg-static -> python imageio-ffmpeg.
# NOTE: the ffmpeg bundled inside Remotion (@remotion/compositor-*) is a stripped build (no select/tile/rawvideo) — it cannot be used here (audit v4 B9).
if [ -n "${FFMPEG:-}" ] && [ -x "$FFMPEG" ]; then echo "$FFMPEG"; exit 0; fi
if command -v ffmpeg >/dev/null 2>&1; then command -v ffmpeg; exit 0; fi
if [ -x node_modules/ffmpeg-static/ffmpeg ]; then echo node_modules/ffmpeg-static/ffmpeg; exit 0; fi
P="$(python3 -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())' 2>/dev/null || true)"
if [ -n "$P" ] && [ -x "$P" ]; then echo "$P"; exit 0; fi
echo "ffmpeg not found. Install one of: apt install ffmpeg | npm i -D ffmpeg-static | pip install imageio-ffmpeg" >&2; exit 1
