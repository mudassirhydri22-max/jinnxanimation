#!/usr/bin/env bash
# Portrait (phone) cut of the studio reel: same edit and timings as the landscape reel.
set -euo pipefail
cd "$(dirname "$0")"
M=out/media
C=cards/frames-portrait
TMP=out/reeltmp-portrait
rm -rf "$TMP" && mkdir -p "$TMP"
ffmpeg -nostdin -y -loglevel error -framerate 24 -i "$C/open/f%05d.png" -vf "scale=608:1080:flags=lanczos" -c:v libx264 -crf 12 -pix_fmt yuv420p "$TMP/00-open.mp4"
ffmpeg -nostdin -y -loglevel error -framerate 24 -i "$C/end/f%05d.png" -vf "scale=608:1080:flags=lanczos" -c:v libx264 -crf 12 -pix_fmt yuv420p "$TMP/99-end.mp4"
i=1
while read -r shot ss dur; do
  ffmpeg -nostdin -y -loglevel error -ss "$ss" -t "$dur" -i "$M/${shot}-portrait.mp4" -vf "fps=24,scale=608:1080:flags=lanczos" \
    -c:v libx264 -crf 12 -pix_fmt yuv420p -an "$TMP/$(printf %02d $i)-${shot}.mp4"
  i=$((i+1))
done <<'LIST'
ember 0.5 4.7
ink 1.5 4.7
form 0.0 4.7
vista 1.0 4.7
planet 0.5 4.7
words 0.6 6.3
LIST
ls "$TMP"/*.mp4 | sort | sed "s#^#file '$(pwd)/#; s#\$#'#" > "$TMP/list.txt"
ffmpeg -nostdin -y -loglevel error -f concat -safe 0 -i "$TMP/list.txt" -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -an "$M/reel-portrait.mp4"
ffmpeg -nostdin -y -loglevel error -i "$M/reel-portrait.mp4" -c:v libsvtav1 -preset 6 -crf 38 -g 48 -pix_fmt yuv420p -svtav1-params tune=0 \
  -movflags +faststart -an "$M/reel-portrait.av1.mp4" 2>/dev/null
ffmpeg -nostdin -y -loglevel error -i "$C/open/f00031.png" -vf "scale=540:960:flags=lanczos" -q:v 4 "$M/reel-poster-portrait.jpg"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$M/reel-portrait.mp4"
ls -la "$M"/reel-portrait* "$M"/reel-poster-portrait.jpg | awk '{print $5, $9}'
