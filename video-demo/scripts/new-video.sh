#!/usr/bin/env bash
# Crée une vidéo depuis le template, sans toucher un fichier versionné :
#
#   npm run new -- <slug>
#
# Copie template/_video_ dans videos/<slug>/, y écrit l'id de la composition, et crée
# public/<slug>/ (les médias servis par staticFile — Remotion n'a qu'un public/),
# raw/ (les références : captures, vidéo, PDF) et frames/ (les images extraites).
set -euo pipefail

SLUG="${1:-}"
if [[ ! "$SLUG" =~ ^[a-z0-9-]+$ ]]; then
  echo "usage : npm run new -- <slug>   (minuscules, chiffres et tirets : c'est l'id de la composition)" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/videos/$SLUG"
if [[ -e "$DEST" ]]; then
  echo "videos/$SLUG existe déjà" >&2
  exit 2
fi

cp -R "$ROOT/template/_video_" "$DEST"
perl -pi -e "s/_video_/$SLUG/g" "$DEST/video.tsx"
mkdir -p "$ROOT/public/$SLUG" "$DEST/raw" "$DEST/frames" "$DEST/out"

cat <<MSG
== videos/$SLUG créée depuis le template
  videos/$SLUG/plan.ts     l'accroche (HOOK), la carte de fin (END), la musique, les scènes
  videos/$SLUG/erp/        l'écran à reconstituer : layout, data, events, Screen
  videos/$SLUG/raw/        les références (captures, vidéo, PDF) — jamais dans la vidéo
  public/$SLUG/            les médias servis par staticFile('$SLUG/…') : pdf/page-N.png…

  npm run studio           la vidéo est dans la liste
  npm run plan -- $SLUG    vérifier le plan sans rendre
MSG
