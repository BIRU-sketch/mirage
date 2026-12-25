#!/usr/bin/env bash
# Deliver RGB plates in a browser-native format. Keep source pixels and profiles in art/.
set -eu
mkdir -p public/vale
for plate in vale valeSide back iris rest crown hands tailoring rearSuit; do
  src=art/vale/$plate.png
  file=public/vale/$plate.webp
  if [[ $src -nt $file ]]; then
    magick "$src" -define webp:method=5 -quality 95 "$file"
  fi
done
