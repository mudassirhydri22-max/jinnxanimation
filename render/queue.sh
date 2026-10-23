#!/usr/bin/env bash
# queue.sh SCENE[:POSTERFRAME] ... — render 1080p masters one after another, encode, clean frames.
cd "$(dirname "$0")"
for item in "$@"; do
  S="${item%%:*}"; PF="${item#*:}"; [ "$PF" = "$item" ] && PF=24
  echo "=== $S $(date +%T)"
  python3 render.py "$S" --w 1920 --h 1080 --seam 24 --out out > "out/$S.log" 2>&1 || { echo "render failed: $S"; tail -20 "out/$S.log"; continue; }
  tail -1 "out/$S.log"
  bash encode.sh "$S" "$PF" || echo "encode failed: $S"
  mkdir -p out/keep && cp "out/${S}_frames/f$(printf %05d "$PF").jpg" "out/keep/${S}-master.jpg" 2>/dev/null || true
  rm -rf "out/${S}_frames"
  echo "=== done $S $(date +%T)"
done
