#!/bin/bash
# The build for the claude.ai artifact: one version of an artifact holds at most 512 files, and the game has more. All of js/ goes into one file, js/main.js (three stays
# where index.html's import map says); index.html and assets/ are the committed ones, unchanged.
#   bash tools/release/artifact.sh        -> dist/artifact/
set -e
cd "$(dirname "$0")/../.."
[ -z "$(git status --porcelain index.html js assets)" ] || { echo "index.html, js or assets have changes that are not committed" >&2; exit 1; }
rm -rf dist/artifact; mkdir -p dist/artifact/js
git ls-files -z index.html assets | xargs -0 cp --parents -t dist/artifact
npx --yes esbuild@0.25.0 js/main.js --bundle --format=esm --target=es2022 --charset=utf8 --legal-comments=inline --external:three --external:three/addons/* --outfile=dist/artifact/js/main.js --log-level=error
n=$(find dist/artifact -type f | wc -l)
echo "dist/artifact: $n files, $(du -sh dist/artifact | cut -f1)"
[ "$n" -le 512 ] || { echo "an artifact takes at most 512 files" >&2; exit 1; }
