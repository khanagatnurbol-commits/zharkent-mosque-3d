#!/bin/bash
# Final audio mix + mux: narration (-16 LUFS), music ducked under voice, SFX; H.264 + AAC, faststart.
set -e
cd "$(dirname "$0")"
OUT=../deliverables; mkdir -p $OUT
A=audio
ffmpeg -v error -y -i $A/narration_kk.wav -i $A/music.wav -i $A/sfx.wav -filter_complex "\
[0:a]aformat=channel_layouts=stereo,asplit=2[v][sc];\
[1:a]volume=0.32[m];[m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=400[md];\
[2:a]volume=0.55[s];\
[v][md][s]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=9,atrim=0:60[out]" -map "[out]" -ar 48000 $A/final_mix.wav
ffmpeg -v error -y -i render/video_30.mp4 -i $A/final_mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high -r 30 -c:a aac -b:a 192k -movflags +faststart -t 60 $OUT/shymkent_3d_news.mp4
ffmpeg -v error -y -i $A/narration_kk.wav -c:a libmp3lame -b:a 192k -ar 44100 $OUT/narration_kk.mp3
echo done
