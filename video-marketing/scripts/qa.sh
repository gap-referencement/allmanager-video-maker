#!/usr/bin/env bash
# Contrôle d'un rendu AVANT de le livrer — ce que le lint du plan ne peut pas voir :
# une image noire ou blanche (un média, une police qui n'a pas chargé), un écran figé,
# une piste son qui n'a rien à faire là (une vidéo marketing est muette par
# construction), une durée qui n'est pas celle du plan. Et une planche-contact par
# tranche de 16 s, à relire image par image.
#
#   npm run qa -- <slug> [final|draft|final_web|<nom>] [--max=<secondes>]
set -euo pipefail
export LC_ALL=C

for tool in ffmpeg ffprobe node; do
  if ! command -v "$tool" >/dev/null; then
    echo "$tool introuvable : il faut ffmpeg (brew install ffmpeg) et node pour contrôler un rendu" >&2
    exit 2
  fi
done

usage() {
  echo "usage : npm run qa -- <slug> [final|draft|final_web|<nom>] [--max=<secondes>]" >&2
  exit 2
}

SLUG=""
WHICH="final"
MAX=""
for arg in "$@"; do
  case "$arg" in
    --max=*) MAX="${arg#--max=}" ;;
    --*) echo "argument inconnu : $arg" >&2; usage ;;
    *) if [[ -z "$SLUG" ]]; then SLUG="$arg"; else WHICH="$arg"; fi ;;
  esac
done
[[ -n "$SLUG" ]] || usage
if [[ -n "$MAX" && ! "$MAX" =~ ^[0-9]+([.][0-9]+)?$ ]]; then
  echo "--max attend un nombre de secondes : $MAX" >&2
  exit 2
fi
if [[ ! "$WHICH" =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo "nom de rendu invalide : $WHICH" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FILE="$ROOT/videos/$SLUG/out/$WHICH.mp4"
QA="$ROOT/videos/$SLUG/out/qa"
if [[ ! -f "$FILE" ]]; then
  echo "rendu introuvable : $FILE" >&2
  exit 2
fi
mkdir -p "$QA"

FAILED=0
ok()   { printf '  ✓ %s\n' "$1"; }
bad()  { printf '  ✗ %s\n' "$1"; FAILED=1; }
note() { printf '  · %s\n' "$1"; }

echo "== $FILE"

PLANNED=""
if PLAN_JSON="$(node "$ROOT/scripts/plan-info.mjs" "$SLUG" --json 2>/dev/null)" && [[ "$PLAN_JSON" != *'"refused"'* ]]; then
  PLANNED="$(node -e 'console.log(JSON.parse(process.argv[1]).duration)' "$PLAN_JSON")"
  BUDGET_NAME="$(node -e 'console.log(JSON.parse(process.argv[1]).budget.name)' "$PLAN_JSON")"
  BUDGET_MAX="$(node -e 'console.log(JSON.parse(process.argv[1]).budget.max)' "$PLAN_JSON")"
  note "$(printf 'plan : %.1f s, budget « %s » (max %s s)' "$PLANNED" "$BUDGET_NAME" "$BUDGET_MAX")"
  if [[ -z "$MAX" ]]; then
    MAX="$BUDGET_MAX"
  fi
else
  bad "le plan ne se lit pas (npm run plan -- $SLUG pour voir pourquoi) : ce rendu vient-il de ce plan ?"
fi

read -r WIDTH HEIGHT FPS < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$FILE" | tr ',' ' ')
FPS="$(awk -F/ '{printf "%g", $1 / ($2 ? $2 : 1)}' <<< "$FPS")"
DURATION="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$FILE")"
AUDIO_STREAMS="$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$FILE" | wc -l | tr -d ' ')"
note "$(printf '%s×%s, %s fps, %.1f s' "$WIDTH" "$HEIGHT" "$FPS" "$DURATION")"

if [[ -n "$PLANNED" ]]; then
  if awk -v d="$DURATION" -v p="$PLANNED" 'BEGIN {exit !(d - p <= 0.2 && p - d <= 0.2)}'; then
    ok "durée $(printf '%.1f' "$DURATION") s = celle du plan"
  else
    bad "durée $(printf '%.1f' "$DURATION") s ≠ plan $(printf '%.1f' "$PLANNED") s : le rendu date d'un autre montage, le refaire"
  fi
fi
if [[ -n "$MAX" ]]; then
  if awk -v d="$DURATION" -v m="$MAX" 'BEGIN {exit !(d <= m)}'; then
    ok "durée $(printf '%.1f' "$DURATION") s ≤ $MAX s"
  else
    bad "durée $(printf '%.1f' "$DURATION") s > $MAX s : le budget est dépassé, couper un chapitre"
  fi
fi

detect() {
  ffmpeg -v info -nostats -i "$FILE" -vf "$1" -an -f null - 2>&1 \
    | grep -oE "${2}_start:[0-9.]+ ${2}_end:[0-9.]+" \
    | sed -E "s/${2}_start:([0-9.]+) ${2}_end:([0-9.]+)/\1 → \2 s/" || true
}
BLACK="$(detect 'blackdetect=d=0.2:pix_th=0.10:pic_th=0.99' black)"
WHITE="$(detect 'negate,blackdetect=d=0.2:pix_th=0.10:pic_th=0.99' black)"
FREEZES="$(ffmpeg -v info -nostats -i "$FILE" -vf 'freezedetect=n=-50dB:d=4' -an -f null - 2>&1 \
  | awk '/freeze_start:/ {start = $NF}
         /freeze_duration:/ {printf "%s s, pendant %s s\n", start, $NF; start = ""}
         END {if (start != "") printf "fin:%s\n", start}' || true)"
FROZEN="$(grep -v '^fin:' <<< "$FREEZES" || true)"
FINAL_FREEZE="$(grep '^fin:' <<< "$FREEZES" | sed 's/^fin://' || true)"

if [[ -z "$BLACK" ]]; then ok "aucune image noire"; else bad "image noire (un média qui n'a pas chargé ?) : $(echo "$BLACK" | paste -sd ';' -)"; fi
if [[ -z "$WHITE" ]]; then ok "aucune image blanche"; else bad "image blanche (un écran, une police qui n'a pas chargé ?) : $(echo "$WHITE" | paste -sd ';' -)"; fi
if [[ -z "$FROZEN" ]]; then
  ok "aucun écran figé de plus de 4 s (le fond dérive : une image figée est une image morte)"
else
  bad "écran figé ≥ 4 s : $(echo "$FROZEN" | paste -sd ';' -)"
fi
if [[ -n "$FINAL_FREEZE" ]]; then
  note "figé de ${FINAL_FREEZE} s jusqu'à la fin"
fi

if [[ "$AUDIO_STREAMS" == "0" ]]; then
  ok "muet, par construction : aucune piste audio"
else
  bad "une piste audio est présente : une vidéo marketing est muette (la musique se pose au montage de diffusion, pas ici)"
fi

rm -f "$QA"/sheet-*.png
ffmpeg -v error -y -i "$FILE" -vf 'fps=1,scale=480:-1,tile=4x4' "$QA/sheet-%02d.png"
note "planches-contact (1 image/s) : $QA/sheet-*.png — les lire une par une avant de livrer"

if [[ "$FAILED" == "1" ]]; then
  echo "== À reprendre (ou à justifier) avant de livrer."
  exit 1
fi
echo "== Rien à signaler sur le fichier ; reste la relecture des planches."
