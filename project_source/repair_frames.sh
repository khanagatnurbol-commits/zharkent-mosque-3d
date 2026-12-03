#!/usr/bin/env bash
# Rebuilds render/video_30.mp4 by replacing frames with re-rendered PNGs.
# Usage: repair_frames.sh [fixdir ...]   (default: fix) — dirs under render/, files named fNNNN.png
# Used for: (1) frames corrupted during parallel swangle rendering (render/fix),
#           (2) map-scene label fix 46–56.7 s (render/fix_map).
set -e
cd "$(dirname "$0")/render"
DIRS=("${@:-fix}")
mkdir -p frames
ffmpeg -v error -y -i video_30.mp4 -start_number 0 frames/f%04d.png
for d in "${DIRS[@]}"; do for f in "$d"/f*.png; do cp "$f" "frames/$(basename "$f")"; done; done
ffmpeg -v error -y -framerate 30 -start_number 0 -i frames/f%04d.png -c:v libx264 -crf 14 -pix_fmt yuv420p video_30_fixed.mp4
mv video_30_fixed.mp4 video_30.mp4
rm -rf frames
echo repaired
