#!/bin/sh
# the song: ./make.sh OUTDIR  (python3 with numpy and scipy, ffmpeg with libmp3lame)
set -e; out="${1:?where to put it}"; mkdir -p "$out"; python3 "$(dirname "$0")/song.py" "$out"
ffmpeg -hide_banner -loglevel error -y -i "$out/twinkle.wav" -map_metadata -1 -c:a libmp3lame -b:a 160k -joint_stereo 1 "$out/twinkle.mp3"; ls -l "$out/twinkle.mp3"
