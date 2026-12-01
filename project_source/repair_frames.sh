#!/usr/bin/env bash
# Rebuilds render/video_30.mp4: extracts all frames, replaces the frames that were
# corrupted during parallel rendering with the ones re-rendered serially (render/fix/fNNNN.png).
set -e
cd "$(dirname "$0")/render"
mkdir -p frames
ffmpeg -v error -y -i video_30.mp4 -start_number 0 frames/f%04d.png
for f in fix/f*.png; do cp "$f" "frames/$(basename "$f")"; done
ffmpeg -v error -y -framerate 30 -start_number 0 -i frames/f%04d.png -c:v libx264 -crf 14 -pix_fmt yuv420p video_30_fixed.mp4
mv video_30.mp4 video_30_broken.mp4 && mv video_30_fixed.mp4 video_30.mp4
rm -rf frames
echo repaired
