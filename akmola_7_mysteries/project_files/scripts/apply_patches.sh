#!/usr/bin/env bash
# usage: apply_patches.sh in.mp4 out.mp4  (reads in.mp4.bad frame list)
set -e
IN=$1; OUT=$2; BAD=$(cat $IN.bad); cd /root/video; mkdir -p out/a7/fix
ARGS=(-i $IN); FC="[0:v]format=gbrp[base];"; PREV="[base]"; k=1
for n in $BAD; do
  [ -f out/a7/fix/$n.png ] || npx remotion still out/bundle A7 out/a7/fix/$n.png --frame=$n --scale=2 --log=error
  ARGS+=(-i out/a7/fix/$n.png)
  FC+="[$k:v]format=gbrp[p$k];${PREV}[p$k]overlay=format=gbrp:enable='eq(n\,$n)'[o$k];"; PREV="[o$k]"; k=$((k+1))
done
FC+="${PREV}format=yuv420p[v]"
ffmpeg -v error -y "${ARGS[@]}" -filter_complex "$FC" -map "[v]" -c:v libx264 -preset medium -crf 16 -r 30 $OUT
