#!/usr/bin/env bash
# Аудио микс: диктор -16 LUFS; музыка дикторден ~20 дБ төмен + sidechain ducking (сөйлегенде тағы төмендейді)
set -e
cd "$(dirname "$0")/.."
ffmpeg -v error -y -i assets/audio/narration.wav -i assets/audio/music.wav -filter_complex "
[0:a]aresample=48000,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-1.5:LRA=9,asplit=2[voice][sc];
[1:a]aresample=48000,loudnorm=I=-32:TP=-9:LRA=14[mus];
[mus][sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=450:makeup=1[ducked];
[voice][ducked]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.89[out]" -map "[out]" -ac 2 -ar 48000 assets/audio/final_mix.wav
ffmpeg -hide_banner -i assets/audio/final_mix.wav -af ebur128 -f null - 2>&1 | grep -A3 "Integrated" | head -4
