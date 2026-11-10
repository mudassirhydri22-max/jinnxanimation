#!/usr/bin/env bash
# Cut the screening-room media from the source films (run fetch_films.sh first).
#
# For each film in films.tsv this writes to $OUT (default: ../../public/media/films):
#   NAME-loop.mp4 / NAME-loop.av1.mp4   6 s silent loop, centre-cropped to 16:9, 1280x720 (the card)
#   NAME-poster.jpg                     a frame of the loop, 960x540 (shown before the loop loads)
#   NAME-clip.mp4 / NAME-clip.av1.mp4   the excerpt with stereo sound, native aspect (H.264 1280 wide, AV1 up to 1920)
#   NAME-still.jpg                      a frame of the excerpt, native aspect, 1280 wide
# Every film keeps its own aspect ratio in the player (most are 2.39:1 scope).
set -euo pipefail
cd "$(dirname "$0")"
SRC="${SRC:-src}"
OUT="${OUT:-../../public/media/films}"
ONLY="${1:-}"        # optional: build one film by name
# SKIP_LOOPS=1 rebuilds only the excerpts and stills
mkdir -p "$OUT"
export SVT_LOG=1  # keep the AV1 encoder quiet

grep -v '^#' films.tsv | while IFS=$'\t' read -r name _ loop clip len precrop; do
  [ -n "$name" ] || continue
  [ -z "$ONLY" ] || [ "$ONLY" = "$name" ] || continue
  in=$(ls "$SRC/$name".* | head -1)
  echo "== $name ($in)"

  if [ -z "${SKIP_LOOPS:-}" ]; then
  # precrop (optional 6th column) removes letterbox bars baked into the source before the 16:9 crop
  pre="${precrop:+crop=$precrop,}"
  crop="${pre}crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1280:720:flags=lanczos,setsar=1"
  ffmpeg -nostdin -v error -y -ss "$loop" -i "$in" -t 6 -an -vf "$crop" \
    -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 48 -movflags +faststart "$OUT/$name-loop.mp4"
  ffmpeg -nostdin -v error -y -i "$OUT/$name-loop.mp4" -an \
    -c:v libsvtav1 -preset 6 -crf 40 -g 48 -pix_fmt yuv420p -movflags +faststart "$OUT/$name-loop.av1.mp4"
  ffmpeg -nostdin -v error -y -ss "$(python3 -c "print($loop + 1.5)")" -i "$in" -frames:v 1 \
    -vf "${pre}crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=960:540:flags=lanczos" -q:v 4 "$OUT/$name-poster.jpg"
  fi

  # the excerpt: stereo AAC with a short fade at each end, shared by both video encodes.
  # AV1 (most desktops and recent phones) gets up to 1920 wide; the H.264 fallback is 1280 wide,
  # which keeps it near half the size for the older phones that need it.
  end=$(python3 -c "print($len - 0.6)")
  aud=$(mktemp --suffix=.m4a)
  ffmpeg -nostdin -v error -y -ss "$clip" -i "$in" -t "$len" -map 0:a:0 -vn \
    -af "afade=t=in:d=0.3,afade=t=out:st=$end:d=0.6" -ac 2 -c:a aac -b:a 128k "$aud"
  ffmpeg -nostdin -v error -y -ss "$clip" -i "$in" -i "$aud" -t "$len" -map 0:v:0 -map 1:a:0 \
    -vf "scale='min(1280,iw)':-2:flags=lanczos,setsar=1" \
    -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -c:a copy -movflags +faststart "$OUT/$name-clip.mp4"
  ffmpeg -nostdin -v error -y -ss "$clip" -i "$in" -i "$aud" -t "$len" -map 0:v:0 -map 1:a:0 \
    -vf "scale='min(1920,iw)':-2:flags=lanczos,setsar=1" \
    -c:v libsvtav1 -preset 6 -crf 40 -g 48 -pix_fmt yuv420p -c:a copy -movflags +faststart "$OUT/$name-clip.av1.mp4"
  rm -f -- "$aud"
  ffmpeg -nostdin -v error -y -ss "$(python3 -c "print($clip + 2)")" -i "$in" -frames:v 1 \
    -vf "scale=1280:-2:flags=lanczos" -q:v 4 "$OUT/$name-still.jpg"

  du -k "$OUT/$name"-* | awk '{s+=$1; print "   " $0} END {print "   total " s " KB"}'
done
