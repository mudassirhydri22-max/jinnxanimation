#!/usr/bin/env bash
# encode.sh SCENE [POSTER_FRAME]
# Encodes out/SCENE_frames/f%05d.jpg (1920x1080 masters) into web deliverables in out/media/.
set -euo pipefail
S="$1"; PF="${2:-24}"
cd "$(dirname "$0")/out"
mkdir -p media
IN="${S}_frames/f%05d.jpg"
# desktop 16:9, 1080p
ffmpeg -y -loglevel error -framerate 24 -i "$IN" -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -an "media/${S}-1080.mp4"
# mid 16:9, 720p (smaller screens / slow connections)
ffmpeg -y -loglevel error -framerate 24 -i "$IN" -vf "scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 24 \
  -pix_fmt yuv420p -profile:v high -movflags +faststart -an "media/${S}-720.mp4"
# mobile portrait: centre crop of the 16:9 master
ffmpeg -y -loglevel error -framerate 24 -i "$IN" -vf "crop=608:1080:656:0" -c:v libx264 -preset slow -crf 24 \
  -pix_fmt yuv420p -profile:v high -movflags +faststart -an "media/${S}-portrait.mp4"
# posters
F=$(printf "%s_frames/f%05d.jpg" "$S" "$PF")
ffmpeg -y -loglevel error -i "$F" -vf "scale=1280:720:flags=lanczos" -q:v 4 "media/${S}-poster.jpg"
ffmpeg -y -loglevel error -i "$F" -vf "crop=608:1080:656:0,scale=540:960:flags=lanczos" -q:v 4 "media/${S}-poster-portrait.jpg"
ls -la media/${S}-* | awk '{print $5, $9}'
