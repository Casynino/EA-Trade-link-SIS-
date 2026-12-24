#!/bin/bash
# Films the six loops (three places, upright and wide) and their covers into public/film.
# Run from anywhere: bash scripts/film/all.sh [name ...]   e.g. bash scripts/film/all.sh fair-p fair-l
set -e
cd "$(dirname "$0")"
export THREE="$PWD/../../node_modules/three"
OUT="$PWD/../../public/film"; TMP="$(mktemp -d)"
film() { # name shot shape extra...
  local name=$1 shot=$2 shape=$3; shift 3
  node render.mjs "$shot" "$shape" "$TMP/$name.jpg" --still 0 --n 24 "$@" | tail -1
  node render.mjs "$shot" "$shape" "$TMP/$name.mp4" --n 20 --sec 16 "$@" | tail -1
  ffmpeg -y -loglevel error -i "$TMP/$name.mp4" -i "$TMP/$name.jpg" -map 0 -map 1 -c copy -disposition:v:1 attached_pic -movflags +faststart "$OUT/$name.mp4"
  cp "$TMP/$name.jpg" "$OUT/$name.jpg"; cwebp -quiet -q 80 "$TMP/$name.jpg" -o "$OUT/$name.webp"
}
want() { [ $# -eq 0 ] && return 0; for a in "$@"; do [ "$a" = "$NAME" ] && return 0; done; return 1; }
# each place on the lot (study: the university, trade: EA's warehouse yard, fair: the trade fair hall), upright and wide
for PLACE in study trade fair; do
  NAME=$PLACE-p; want "$@" && film $PLACE-p gate@$PLACE portrait --h 1440 --w 720
  NAME=$PLACE-l; want "$@" && film $PLACE-l gate@$PLACE landscape --h 900
done
ls -la "$OUT"
