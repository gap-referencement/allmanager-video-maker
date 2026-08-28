#!/usr/bin/env bash
# Ingestion d'une musique dans le socle : normaliser, encoder, ranger.
#
#   npm run music:add -- <fichier téléchargé> <id>
#
# Toutes les pistes sortent au même niveau — −18 LUFS intégrés, vraie crête −1,5 dBTP,
# `loudnorm` de ffmpeg en deux passes — pour qu'un seul réglage de volume dans <Music>
# vaille pour toutes. MP3 192 kbps, 44,1 kHz, sans métadonnées. Le fichier va dans
# public/brand/music/<id>.mp3, suivi par git comme les polices.
#
# Reste à faire à la main, et le script le rappelle : l'entrée dans src/audio/tracks.ts
# (avec la durée imprimée ici) et la ligne dans public/brand/music/LICENSES.md.
set -euo pipefail
export LC_ALL=C

for tool in ffmpeg ffprobe; do
  if ! command -v "$tool" >/dev/null; then
    echo "$tool introuvable : il faut ffmpeg (brew install ffmpeg) pour normaliser une piste" >&2
    exit 2
  fi
done

SRC="${1:-}"
ID="${2:-}"
if [[ -z "$SRC" || -z "$ID" ]]; then
  echo "usage : npm run music:add -- <fichier téléchargé> <id>" >&2
  exit 2
fi
if [[ ! "$ID" =~ ^[a-z0-9-]+$ ]]; then
  echo "id invalide « $ID » : minuscules, chiffres et tirets (c'est la clé de TRACKS)" >&2
  exit 2
fi
if [[ ! -f "$SRC" ]]; then
  echo "fichier introuvable : $SRC" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/public/brand/music"
OUT="$DIR/$ID.mp3"
mkdir -p "$DIR"

TARGET="I=-18:TP=-1.5:LRA=11"

echo "== $SRC → $OUT"

# --- Passe 1 : mesurer ------------------------------------------------------------
MEASURE="$(ffmpeg -hide_banner -nostats -i "$SRC" -vn -af "loudnorm=$TARGET:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')"
value() { sed -nE "s/.*\"$1\" *: *\"([^\"]+)\".*/\1/p" <<< "$MEASURE" | head -1; }
IN_I="$(value input_i)"
IN_TP="$(value input_tp)"
IN_LRA="$(value input_lra)"
IN_THRESH="$(value input_thresh)"
OFFSET="$(value target_offset)"
if [[ -z "$IN_I" ]]; then
  echo "loudnorm n'a rien mesuré : le fichier est-il bien de l'audio ?" >&2
  exit 1
fi
printf '  · source : %s LUFS, crête %s dBTP, LRA %s LU\n' "$IN_I" "$IN_TP" "$IN_LRA"

# --- Passe 2 : appliquer, encoder ---------------------------------------------------
ffmpeg -hide_banner -loglevel error -y -i "$SRC" -vn \
  -af "loudnorm=$TARGET:measured_I=$IN_I:measured_TP=$IN_TP:measured_LRA=$IN_LRA:measured_thresh=$IN_THRESH:offset=$OFFSET:linear=true" \
  -ar 44100 -codec:a libmp3lame -b:a 192k -map_metadata -1 "$OUT"

# --- Contrôle ---------------------------------------------------------------------
LOUD="$(ffmpeg -hide_banner -nostats -i "$OUT" -vn -af ebur128 -f null - 2>&1 | awk '/Integrated loudness/ {grab=1} grab && $1 == "I:" {print $2; exit}')"
DURATION="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")"
SIZE="$(du -h "$OUT" | cut -f1)"
printf '  · rangé : %s LUFS, %.1f s, %s\n' "$LOUD" "$DURATION" "$SIZE"

cat <<MSG

== Reste à déclarer, à la main :
  src/audio/tracks.ts             '$ID': {file: '$ID.mp3', duration: $(printf '%.0f' "$DURATION"), …}
  public/brand/music/LICENSES.md  la ligne « $ID.mp3 » : source, licence, téléchargée le $(date +%Y-%m-%d)
MSG
