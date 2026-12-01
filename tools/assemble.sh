#!/usr/bin/env bash
# Final mux: frames + audio -> MP4 (H.264/AAC), with and without burned-in subtitles.
set -e
cd "$(dirname "$0")/.."
OUT=dist; mkdir -p $OUT
N=$(ls build/frames2/f*.jpg | wc -l); [ "$N" -eq 2340 ] || { echo "frames: $N/2340"; exit 1; }
# loudness-normalised master audio (-14 LUFS, -1.5 dBTP) for social platforms
ffmpeg -y -v error -i audio/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 build/mix_norm.wav
ffmpeg -y -v error -framerate 30 -i build/frames2/f%04d.jpg -i build/mix_norm.wav \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -level 4.2 -r 30 \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 78 $OUT/Zharkent_Mosque_3D_No_Subtitles.mp4
# burn subtitles: overlay each cue PNG with a 0.12 s alpha fade
python3 - <<'PY' > build/subfilter.txt
import json
cues = json.load(open('build/cues.json'))
parts = []; last = '0:v'
for i, c in enumerate(cues):
    a, b = c['start'], c['end']
    parts.append(f"[{i+2}:v]format=rgba,fade=t=in:st={a}:d=0.12:alpha=1,fade=t=out:st={b-0.12}:d=0.12:alpha=1[s{i}]")
    parts.append(f"[{last}][s{i}]overlay=0:0:enable='between(t,{a},{b})'[v{i}]"); last = f'v{i}'
print(';'.join(parts))
print(last, end='')
PY
FILTER=$(head -n 1 build/subfilter.txt); LAST=$(tail -n 1 build/subfilter.txt)
INPUTS=""; for f in build/subs/c*.png; do INPUTS="$INPUTS -loop 1 -framerate 30 -t 78 -i $f"; done
ffmpeg -y -v error -framerate 30 -i build/frames2/f%04d.jpg -i build/mix_norm.wav $INPUTS \
  -filter_complex "$FILTER" -map "[$LAST]" -map 1:a \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -level 4.2 -r 30 \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 78 $OUT/Zharkent_Mosque_3D_78sec.mp4
cp audio/voice_60s.wav $OUT/Zharkent_Mosque_Voiceover_KZ.wav
cp build/Zharkent_Mosque_KZ.srt build/Zharkent_Mosque_Cover.png $OUT/
ls -la $OUT

# GitHub 100 MB шегі үшін: 2-pass 9 Mbps (~88 MB for 78 s) қайта кодтау
for f in Zharkent_Mosque_3D_78sec Zharkent_Mosque_3D_No_Subtitles; do
  mv dist/$f.mp4 build/$f.hq.mp4
  ffmpeg -v error -y -i build/$f.hq.mp4 -c:v libx264 -preset slow -b:v 9M -maxrate 14M -bufsize 22M \
    -profile:v high -pix_fmt yuv420p -pass 1 -passlogfile build/x264 -an -f mp4 /dev/null
  ffmpeg -v error -y -i build/$f.hq.mp4 -c:v libx264 -preset slow -b:v 9M -maxrate 14M -bufsize 22M \
    -profile:v high -pix_fmt yuv420p -pass 2 -passlogfile build/x264 -c:a copy -movflags +faststart dist/$f.mp4
done
