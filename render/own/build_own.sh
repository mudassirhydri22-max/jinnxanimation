#!/usr/bin/env bash
# Web versions of the studio's own films, listed in own.tsv (the Blender films have their own
# script in ../films). The masters are left untouched; everything is written to $OUT.
#
# For each film:
#   NAME-loop.mp4 / NAME-loop.av1.mp4   6 s silent loop for the card: 1280x720 (16:9 crop), or
#                                       540x960 for portrait (9:16) films
#   NAME-poster.jpg                     a frame of the loop (960x540, or 540x960 portrait)
#   NAME-film.mp4                       the whole film with stereo sound: H.264 up to 1280 wide
#                                       (720 wide portrait), which plays on every browser and phone
#   NAME-still.jpg                      a frame of the film at its own aspect, 1280 wide
# Frame rates above 30 come down to 30. HEVC and 10-bit masters become 8-bit 4:2:0. Files start
# playing before they finish downloading (+faststart).
#
# Why the films are H.264 only: this ffmpeg has no SVT-AV1, and libaom (cpu-used 6 is its fastest
# good-quality setting) ran at about 5x slower than real time on 15 s of Special Delivery at 720p
# on a 4-core i5, hours for the whole list. Measured on that clip: x264 CRF 24 1771 KB, SSIM 0.972;
# x264 CRF 26 1210 KB, SSIM 0.970; libaom CRF 38 689 KB, SSIM 0.971. CRF 26 keeps the same quality
# as 24 at two thirds of the size. The 6 s loops, which load most often, still get an AV1 copy.
#
# Usage: SRC=/path/to/masters OUT=/path/to/output ./build_own.sh [slug]
# Each file is skipped when it already exists (FORCE=1 rebuilds), so a stopped run can resume.
set -euo pipefail
cd "$(dirname "$0")"
SRC="${SRC:?set SRC to the folder with the masters}"
OUT="${OUT:-out}"
ONLY="${1:-}"
mkdir -p "$OUT"
# On Windows (Git Bash) hand ffmpeg C:/... paths: MSYS does not convert a /c/... argument that
# contains an apostrophe, such as RAGAB'S GLASSES.mp4.
if command -v cygpath >/dev/null 2>&1; then SRC=$(cygpath -m "$SRC"); OUT=$(cygpath -m "$OUT"); fi
calc() { node -e "console.log(+(($1)).toFixed(3))"; }
need() { [ -n "${FORCE:-}" ] || [ ! -s "$1" ]; }
FF="ffmpeg -nostdin -v error -y"

grep -v '^#' own.tsv | while IFS=$'\t' read -r slug file orient loop _; do
  [ -n "$slug" ] || continue
  [ -z "$ONLY" ] || [ "$ONLY" = "$slug" ] || continue
  in="$SRC/$file"
  [ -f "$in" ] || { echo "!! $slug: $in not found" >&2; continue; }
  echo "== $slug ($file)"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
  fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$in")
  rate=$(node -e "const [a,b]='$fps'.split('/');console.log(a/(b||1)>31?'-r 30':'')")
  [ -n "$loop" ] || loop=$(calc "$dur*0.25")
  if [ "$orient" = port ]; then
    loopvf="scale=540:960:force_original_aspect_ratio=increase:flags=lanczos,crop=540:960,setsar=1"
    postervf="null"
    filmvf="scale='min(720,iw)':-2:flags=lanczos,setsar=1"
  else
    loopvf="crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1280:720:flags=lanczos,setsar=1"
    postervf="scale=960:540:flags=lanczos"
    filmvf="scale='min(1280,iw)':-2:flags=lanczos,setsar=1"
  fi

  # The loop: seek after -i (exact, and safe for .ts files whose timestamps start late).
  need "$OUT/$slug-loop.mp4" && $FF -i "$in" -ss "$loop" -t 6 -an -vf "$loopvf" $rate \
    -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 48 -movflags +faststart "$OUT/$slug-loop.mp4"
  need "$OUT/$slug-loop.av1.mp4" && $FF -i "$OUT/$slug-loop.mp4" -an \
    -c:v libaom-av1 -cpu-used 6 -row-mt 1 -tiles 2x2 -b:v 0 -crf 42 -g 48 -pix_fmt yuv420p \
    -movflags +faststart "$OUT/$slug-loop.av1.mp4"
  need "$OUT/$slug-poster.jpg" && $FF -i "$OUT/$slug-loop.mp4" -ss 1.5 -frames:v 1 -vf "$postervf" -q:v 4 "$OUT/$slug-poster.jpg"

  # The film, with stereo AAC.
  need "$OUT/$slug-film.mp4" && $FF -i "$in" -map 0:v:0 -map 0:a:0 -vf "$filmvf" $rate \
    -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -ac 2 -c:a aac -b:a 128k -movflags +faststart "$OUT/$slug-film.mp4"
  need "$OUT/$slug-still.jpg" && $FF -i "$OUT/$slug-film.mp4" -ss "$(calc "$dur*0.3")" -frames:v 1 \
    -vf "scale='min(1280,iw)':-2:flags=lanczos" -q:v 4 "$OUT/$slug-still.jpg"

  du -k "$OUT/$slug"-* | awk '{s+=$1; print "   " $0} END {print "   total " s " KB"}'
done
echo "== done"
