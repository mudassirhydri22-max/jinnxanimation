#!/usr/bin/env bash
# Download the source films listed in films.tsv into $SRC (default: ./src, git-ignored).
#
# Most films come from Blender Studio's own PeerTube server (video.blender.org). Its public
# REST API needs no key: GET /api/v1/videos/<uuid> lists every encoded file, and we pick the
# one at the height named in films.tsv. Sintel and Big Buck Bunny come straight from
# download.blender.org.
set -euo pipefail
cd "$(dirname "$0")"
SRC="${SRC:-src}"
mkdir -p "$SRC"

peertube_urls() { # uuid height -> the download url, then the direct file url as a fallback
  curl -fsS "https://video.blender.org/api/v1/videos/$1" | python3 -c '
import json, sys
v = json.load(sys.stdin); want = int(sys.argv[1])
files = list(v.get("files") or [])
for p in v.get("streamingPlaylists") or []: files += p.get("files", [])
f = next(f for f in files if f["resolution"]["id"] == want)
print(f.get("fileDownloadUrl") or f["fileUrl"]); print(f["fileUrl"])' "$2"
}

grep -v '^#' films.tsv | while IFS=$'\t' read -r name source _; do
  [ -n "$name" ] || continue
  if ls "$SRC/$name".* >/dev/null 2>&1; then echo "have $name"; continue; fi
  case "$source" in
    peertube:*)
      IFS=: read -r _ uuid height <<<"$source"
      # some videos have the download button switched off; their direct file still serves
      ok=""
      for url in $(peertube_urls "$uuid" "$height"); do
        if curl -fSL --progress-bar -o "$SRC/$name.mp4" "$url"; then ok=1; break; fi
      done
      [ -n "$ok" ] || { rm -f -- "$SRC/$name.mp4"; echo "failed $name"; continue; } ;;
    zip:*)
      tmp=$(mktemp -d)
      curl -fSL --progress-bar -o "$tmp/a.zip" "${source#zip:}"
      unzip -q -o "$tmp/a.zip" -d "$tmp/x"
      f=$(find "$tmp/x" -type f \( -name '*.mp4' -o -name '*.mov' -o -name '*.mkv' \) | head -1)
      mv "$f" "$SRC/$name.${f##*.}"; rm -rf "$tmp" ;;
    *)
      curl -fSL --progress-bar -o "$SRC/$name.${source##*.}" "$source" ;;
  esac
  echo "got $name"
done
