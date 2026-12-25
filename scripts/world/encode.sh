#!/usr/bin/env bash
# Bake desktop KTX sheets in a local cache. The game always ships its
# uncompressed-source fallback and tests the WebGL extension before use.
set -euo pipefail
cd "$(dirname "$0")/../.."
sourceDir=".cache/tools/bc7"
dest=".cache/ktx"
revision=b9438627eef73a1157e84201b6fa6eb2ffd6d9f0
mkdir -p "$dest"
if [ ! -d "$sourceDir/.git" ]; then
  mkdir -p "$sourceDir"
  git -C "$sourceDir" init -q
  git -C "$sourceDir" fetch --depth 1 https://github.com/richgel999/bc7enc_rdo.git "$revision"
  git -C "$sourceDir" checkout --detach FETCH_HEAD
fi
if [ "$(git -C "$sourceDir" rev-parse HEAD)" != "$revision" ]; then
  printf 'Expected bc7enc_rdo revision %s in %s\n' "$revision" "$sourceDir" >&2
  exit 1
fi
if [ ! -x "$dest/write" ] || [ scripts/world/textures.cpp -nt "$dest/write" ]; then
  c++ -std=c++17 -O3 -DNDEBUG -fopenmp -I"$sourceDir" scripts/world/textures.cpp \
    "$sourceDir"/{bc7enc,bc7decomp,rgbcx}.cpp -o "$dest/write"
fi
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-2}
export MAGICK_THREAD_LIMIT=1
for p in "$@"; do
  n=$(basename "$p")
  n=${n%.*}
  read -r w h <<< "$(magick identify -ping -format '%w %h' "$p")"
  # WebGL BPTC requires the top level to be a multiple of four.
  # Keep a clean set of small mips on the tall character atlases.
  if [ "$w" = 1254 ]; then
    w=1280
    if [ "$h" = 2508 ]; then h=2560; else h=1280; fi
  fi
  for codec in ${BC:-7}; do
    echo "$p"
    magick "$p" -filter Lanczos -resize "${w}x${h}!" -depth 8 rgba:- | "$dest/write" "$w" "$h" "$codec" > "$dest/$n-$codec.part"
    mv "$dest/$n-$codec.part" "$dest/$n-$codec.ktx"
  done
done
