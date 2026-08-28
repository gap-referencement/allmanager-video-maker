#!/usr/bin/env bash
# Crée une vidéo depuis le template, sans toucher un fichier versionné :
#
#   npm run new -- <slug>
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
perl -pi -e "s/_video_/$SLUG/g" "$DEST/video.tsx" "$DEST/assets.ts"
mkdir -p "$ROOT/public/$SLUG" "$DEST/raw" "$DEST/frames" "$DEST/out"

cat <<MSG
== videos/$SLUG créée depuis le template
  videos/$SLUG/plan.ts        les chapitres : titres, pilules, listes, mises en avant, gestes
  videos/$SLUG/video.tsx      les chapitres → leurs composants
  videos/$SLUG/chapters/      ce que chaque chapitre montre (appareils, écrans, curseur)
  videos/$SLUG/erp/           les écrans de l'ERP à reconstituer : layout, data, events, Screen
  videos/$SLUG/assets.ts      les médias venus d'ailleurs, à déposer dans public/$SLUG/
  videos/$SLUG/raw/           les références (captures, vidéo) — jamais dans la vidéo

  au besoin, à créer dans le dossier de la vidéo :
  videos/$SLUG/mobile/        les écrans de l'application des techniciens
  videos/$SLUG/anim/          les animations propres à cette vidéo — jamais dans src/

  npm run studio              la vidéo est dans la liste
  npm run plan -- $SLUG       vérifier le plan sans rendre
  npm run assets -- $SLUG     ce qui manque dans public/
MSG
