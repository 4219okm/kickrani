#!/bin/bash
# The web build for itch.io: the game's own files only (index.html, js/, assets/), no tests, tools or docs.
#   bash tools/release/itch.sh            -> dist/kickrani-web.zip
# itch.io: upload it as an HTML game, "This file will be played in the browser", viewport 1280x720, fullscreen button on.
set -e
cd "$(dirname "$0")/../.."
mkdir -p dist; rm -f dist/kickrani-web.zip
git ls-files -z index.html js assets | xargs -0 zip -q -X dist/kickrani-web.zip   # what the live site serves: only committed files
n=$(unzip -Z1 dist/kickrani-web.zip | grep -vc '/$')
echo "dist/kickrani-web.zip: $n files, $(du -h dist/kickrani-web.zip | cut -f1)"
[ "$n" -le 1000 ] || { echo "itch.io takes at most 1000 files in an HTML zip" >&2; exit 1; }
