#!/usr/bin/env bash
# No-root sandbox bootstrap (verified in v4): Chrome libs + python deps + video download. Usage: scripts/setup-sandbox.sh [drive_file_id]
set -e
pip install --break-system-packages -q pillow numpy imageio-ffmpeg gdown opencv-python-headless || pip install -q pillow numpy imageio-ffmpeg gdown opencv-python-headless
mkdir -p .sandbox/ex && cd .sandbox/ex
for u in http://deb.debian.org/debian/pool/main/n/nss/libnss3_3.87.1-1+deb12u2_amd64.deb http://deb.debian.org/debian/pool/main/n/nspr/libnspr4_4.35-1_amd64.deb; do curl -sfLO "$u"; done
for d in *.deb; do dpkg -x "$d" .; done
cd ../..
echo "export LD_LIBRARY_PATH=$PWD/.sandbox/ex/usr/lib/x86_64-linux-gnu"
if [ -n "$1" ]; then python3 -m gdown "$1" -O .sandbox/source.mp4; fi   # gdown>=6 has no --fuzzy: pass the bare file id
