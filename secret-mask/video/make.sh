#!/bin/sh
# Renders the video to out/. Needs node, ffmpeg, and Python with numpy and scipy.
#   CHROME=<path to a Chromium> PYTHON=<python> ./make.sh
set -eu
cd "$(dirname "$0")"
frames=$(mktemp -d)
trap 'rm -rf "$frames"' EXIT
mkdir -p out

node render.mjs "$frames"
"${PYTHON:-python3}" sound.py "$frames/cues.json" "$frames/sound.wav"

# Screenshots are full-range JPEGs. Video players expect limited-range BT.709.
ffmpeg -v error -y -framerate 60 -i "$frames/f%05d.jpg" -i "$frames/sound.wav" \
  -vf "scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 16 -profile:v high -g 120 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 256k -movflags +faststart -shortest out/hush-mono.mp4

# The poster is the finished hook line, at 2.6 s.
cp "$frames/f00156.jpg" out/hush-mono-poster.jpg
