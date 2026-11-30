#!/usr/bin/env bash
# make map-glyphs: builds the map's label glyphs (Geist Mono Medium) once. MapLibre draws text from pre-built .pbf glyph files.
# Dev-only: needs `cargo install build_pbf_glyphs`; nothing here runs in CI or production. Keeps only the ranges our labels use
# (Latin, Latin Extended-A, general punctuation); labels read name:latin, so no Tamil range is requested.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FONT=$(ls "$ROOT"/node_modules/.pnpm/geist@*/node_modules/geist/dist/fonts/geist-mono/GeistMono-Medium.ttf | head -1)
OUTS=("$ROOT/apps/app/public/map-fonts" "$ROOT/apps/landing/public/map-fonts")  # the app's map and the landing site's city map
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/in" "$WORK/out" "${OUTS[@]}"
cp "$FONT" "$WORK/in/"
build_pbf_glyphs "$WORK/in" "$WORK/out"
for OUT in "${OUTS[@]}"; do
  for d in "$WORK"/out/*/; do
    name="$(basename "$d")"
    rm -rf "$OUT/$name"; mkdir -p "$OUT/$name"
    for r in 0-255 256-511 8192-8447; do cp "$d$r.pbf" "$OUT/$name/"; done
    echo "wrote $OUT/$name"
  done
  cp "$(dirname "$FONT")/../../../LICENSE.txt" "$OUT/OFL-Geist.txt"
done
