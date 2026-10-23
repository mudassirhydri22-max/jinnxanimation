#!/usr/bin/env bash
# Assemble the studio reel from the rendered loops + title cards, then make AV1 twins of every clip.
set -euo pipefail
cd "$(dirname "$0")"
M=out/media
C=cards/frames
TMP=out/reeltmp
rm -rf "$TMP" && mkdir -p "$TMP"

# title cards -> lossless-ish intermediates
ffmpeg -y -loglevel error -framerate 24 -i "$C/open/f%05d.png" -c:v libx264 -crf 12 -pix_fmt yuv420p "$TMP/00-open.mp4"
ffmpeg -y -loglevel error -framerate 24 -i "$C/end/f%05d.png" -c:v libx264 -crf 12 -pix_fmt yuv420p "$TMP/99-end.mp4"

# shot segments: name start duration
i=1
while read -r shot ss dur; do
  ffmpeg -nostdin -y -loglevel error -ss "$ss" -t "$dur" -i "$M/${shot}-1080.mp4" -vf "fps=24,scale=1920:1080:flags=lanczos" \
    -c:v libx264 -crf 12 -pix_fmt yuv420p -an "$TMP/$(printf %02d $i)-${shot}.mp4"
  i=$((i+1))
done <<'EOF'
ember 0.5 4.7
ink 1.5 4.7
form 0.0 4.7
vista 1.0 4.7
planet 0.5 4.7
words 0.6 6.3
EOF

ls "$TMP"/*.mp4 | sort | sed "s#^#file '$(pwd)/#; s#\$#'#" > "$TMP/list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$TMP/list.txt" -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -an "$M/reel-1080.mp4"
ffmpeg -y -loglevel error -i "$M/reel-1080.mp4" -vf "scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 23 \
  -pix_fmt yuv420p -profile:v high -movflags +faststart -an "$M/reel-720.mp4"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$M/reel-1080.mp4"
ffmpeg -y -loglevel error -i "$C/open/f00031.png" -vf "scale=1280:720:flags=lanczos" -q:v 4 "$M/reel-poster.jpg"

# a calmer poster frame for the ink shot
ffmpeg -y -loglevel error -ss 5.2 -i "$M/ink-1080.mp4" -frames:v 1 -vf "scale=1280:720:flags=lanczos" -q:v 4 "$M/ink-poster.jpg"
ffmpeg -y -loglevel error -ss 5.2 -i "$M/ink-1080.mp4" -frames:v 1 -vf "crop=608:1080:656:0,scale=540:960:flags=lanczos" -q:v 4 "$M/ink-poster-portrait.jpg"

# AV1 twins (smaller; used where the browser decodes AV1)
for f in "$M"/*-1080.mp4 "$M"/*-720.mp4 "$M"/*-portrait.mp4; do
  case "$f" in *.av1.mp4) continue;; esac
  out="${f%.mp4}.av1.mp4"
  ffmpeg -nostdin -y -loglevel error -i "$f" -c:v libsvtav1 -preset 6 -crf 38 -g 48 -pix_fmt yuv420p -svtav1-params tune=0 \
    -movflags +faststart -an "$out"
done
ls -la "$M" | awk '{print $5, $9}'
du -sh "$M"
