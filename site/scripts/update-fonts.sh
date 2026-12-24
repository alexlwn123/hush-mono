#!/bin/sh
# Build the font or reuse a supplied build, then pack the website download.
# Usage: pnpm fonts [folder with the built fonts]
set -eu
cd "$(dirname "$0")/.."
from="${1:-../secret-mask/dist}"
if [ "$#" -eq 0 ]; then
  python3 ../secret-mask/build.py
fi
mkdir -p src/fonts public/download

for style in "" "-Bold"; do
  cp "$from/HushMono$style.woff2" src/fonts/
  cp "$from/HushMono$style.woff2" public/download/
done
cp "$from/OFL.txt" public/download/

pack="$(mktemp -d)"
trap 'rm -rf "$pack"' EXIT
mkdir "$pack/Hush Mono"
for file in HushMono.ttf HushMono-Bold.ttf HushMono.woff2 HushMono-Bold.woff2 OFL.txt; do
  cp "$from/$file" "$pack/Hush Mono/"
done
rm -f public/download/hush-mono.zip
(cd "$pack" && zip -qrX hush-mono.zip "Hush Mono")
mv "$pack/hush-mono.zip" public/download/
unzip -l public/download/hush-mono.zip
