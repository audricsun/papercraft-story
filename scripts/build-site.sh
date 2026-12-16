#!/usr/bin/env bash
# Build the static GitHub Pages site containing only runtime assets.
# Usage: scripts/build-site.sh [output-dir]  (default: <repo>/_site)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/_site}"

rm -rf "$OUT"
mkdir -p "$OUT/cards/wuyin-forest"

cp "$ROOT/index.html" "$ROOT/abyss.html" \
   "$ROOT/scene.js" "$ROOT/scene-abyss.js" "$ROOT/harness.js" \
   "$ROOT/.nojekyll" "$OUT/"
cp -R "$ROOT/src" "$ROOT/lib" "$ROOT/vendor" "$ROOT/audio" "$OUT/"
cp -R "$ROOT/cards/wuyin-forest/output" "$OUT/cards/wuyin-forest/"

echo "Built runtime site at $OUT ($(du -sh "$OUT" | cut -f1), $(find "$OUT" -type f | wc -l | tr -d ' ') files)"
