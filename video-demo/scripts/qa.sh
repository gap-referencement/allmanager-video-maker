#!/usr/bin/env bash
# Contrôle d'un rendu AVANT de le livrer — ce que le lint du plan ne peut pas voir,
# parce que ça vient du rendu et pas du montage : une image noire ou blanche (une
# police, un média qui n'a pas chargé), un écran figé trop longtemps, une piste audio
# vide ou mal réglée, une durée qui n'est pas celle du plan. Et une planche-contact par
# tranche de 16 s, à relire image par image : c'est là qu'on voit un champ coupé par le
# cadrage, un texte de trop dans un PDF, un curseur posé sur ce qu'il faut lire.
#
#   npm run qa -- <slug> [final|draft|final_web|<nom>] [--max=<secondes>]
#
# Le plafond de durée vient du plan (`npm run plan -- <slug> --json`, BUDGET.<genre>.max) ;
# `--max` le remplace. Sort en erreur dès qu'un point est à reprendre. Un point signalé
# peut être justifié (la carte de fin est figée par nature) — mais il doit avoir été
# regardé.
set -euo pipefail
# Les nombres de ffprobe ont un point décimal : ne pas laisser la locale attendre une virgule.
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
if [[ ! "$WHICH" =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo "nom de rendu invalide : $WHICH (le fichier est videos/$SLUG/out/<nom>.mp4)" >&2
  exit 2
fi
if [[ -n "$MAX" && ! "$MAX" =~ ^[0-9]+([.][0-9]+)?$ ]]; then
  echo "--max attend des secondes : $MAX" >&2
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

# --- Le plan -------------------------------------------------------------------
# Le plan dit la durée attendue et le plafond de son genre : le rendu doit les respecter.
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

# --- Le fichier -----------------------------------------------------------------
read -r WIDTH HEIGHT FPS < <(ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$FILE" | tr ',' ' ')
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
    bad "durée $(printf '%.1f' "$DURATION") s > $MAX s : le budget est dépassé, couper une étape"
  fi
fi

# --- Les images mortes ----------------------------------------------------------
# blackdetect : une image dont 99 % des pixels sont sous 10 % de luminance, ≥ 0,2 s.
# En négatif, la même règle attrape le blanc — un écran ou un média qui n'a pas chargé.
detect() {
  ffmpeg -v info -nostats -i "$FILE" -vf "$1" -an -f null - 2>&1 \
    | grep -oE "${2}_start:[0-9.]+ ${2}_end:[0-9.]+" \
    | sed -E "s/${2}_start:([0-9.]+) ${2}_end:([0-9.]+)/\1 → \2 s/" || true
}
BLACK="$(detect 'blackdetect=d=0.2:pix_th=0.10:pic_th=0.99' black)"
WHITE="$(detect 'negate,blackdetect=d=0.2:pix_th=0.10:pic_th=0.99' black)"
# Un écran figé sur lequel la vidéo se termine n'a pas de durée : c'est la carte de fin,
# qui ne bouge plus une fois entrée — on la signale, on ne la compte pas.
FREEZES="$(ffmpeg -v info -nostats -i "$FILE" -vf 'freezedetect=n=-50dB:d=4' -an -f null - 2>&1 \
  | awk '/freeze_start:/ {start = $NF}
         /freeze_duration:/ {printf "%s s, pendant %s s\n", start, $NF; start = ""}
         END {if (start != "") printf "fin:%s\n", start}' || true)"
FROZEN="$(grep -v '^fin:' <<< "$FREEZES" || true)"
FINAL_FREEZE="$(grep '^fin:' <<< "$FREEZES" | sed 's/^fin://' || true)"

if [[ -z "$BLACK" ]]; then ok "aucune image noire"; else bad "image noire (un média qui n'a pas chargé ?) : $(echo "$BLACK" | paste -sd ';' -)"; fi
if [[ -z "$WHITE" ]]; then ok "aucune image blanche"; else bad "image blanche (un écran, une police qui n'a pas chargé ?) : $(echo "$WHITE" | paste -sd ';' -)"; fi
if [[ -z "$FROZEN" ]]; then
  ok "aucun écran figé de plus de 4 s au milieu de la vidéo"
else
  bad "écran figé ≥ 4 s — un arrêt sur image ne dure que le temps de lire, et une dérive le garde vivant : $(echo "$FROZEN" | paste -sd ';' -)"
fi
if [[ -n "$FINAL_FREEZE" ]]; then
  note "figé de ${FINAL_FREEZE} s jusqu'à la fin : la carte de fin, normal si elle commence là"
fi

# --- Le son ---------------------------------------------------------------------
# Toute vidéo a une musique (MUSIC dans plan.ts, jouée par <FeatureVideo>). Les pistes
# sont normalisées à −18 LUFS à l'ingestion et jouées à 1 : le rendu doit tomber entre
# −22 et −14 LUFS intégrés (YouTube ramène à −14, et ne monte jamais). Et la musique
# finit en fondu sur la carte de fin : la dernière demi-seconde est quasi muette.
if [[ "$AUDIO_STREAMS" == "0" ]]; then
  bad "pas de piste audio : toute vidéo a une musique (MUSIC dans plan.ts)"
else
  LOUD="$(ffmpeg -v info -nostats -i "$FILE" -vn -af ebur128 -f null - 2>&1 | awk '/Integrated loudness/ {grab=1} grab && $1 == "I:" {print $2; exit}')"
  LOUD="${LOUD:--99}"
  if awk -v l="$LOUD" 'BEGIN {exit !(l >= -22 && l <= -14)}'; then
    ok "musique à $LOUD LUFS"
  elif awk -v l="$LOUD" 'BEGIN {exit !(l < -40)}'; then
    bad "piste audio présente mais silencieuse ($LOUD LUFS) : le fichier de la piste manque dans public/brand/music/ ?"
  else
    bad "musique à $LOUD LUFS, hors de −22…−14 : la piste n'est pas passée par music-add.sh, ou level ≠ 1"
  fi
  TAIL="$(ffmpeg -v info -nostats -sseof -0.5 -i "$FILE" -vn -af volumedetect -f null - 2>&1 | grep -oE 'mean_volume: [-0-9.]+' | awk '{print $2}')"
  if awk -v t="${TAIL:--91}" 'BEGIN {exit !(t < -30)}'; then
    ok "la musique finit en fondu (dernière demi-seconde à ${TAIL:-?} dB)"
  else
    bad "la musique finit en coupe sèche (dernière demi-seconde à ${TAIL:-?} dB) : cards.outro trop court, ou <Music> hors de <FeatureVideo> ?"
  fi
fi

# --- La relecture ---------------------------------------------------------------
rm -f "$QA"/sheet-*.png
ffmpeg -v error -y -i "$FILE" -vf 'fps=1,scale=480:-1,tile=4x4' "$QA/sheet-%02d.png"
note "planches-contact (1 image/s) : $QA/sheet-*.png — les lire une par une avant de livrer"

if [[ "$FAILED" == "1" ]]; then
  echo "== À reprendre (ou à justifier) avant de livrer."
  exit 1
fi
echo "== Rien à signaler sur le fichier ; reste la relecture des planches."
