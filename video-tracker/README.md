# video-tracker — la page de suivi d'une vidéo

Une page locale, une par vidéo, où l'utilisateur **répond au brief, dépose ses
médias, relit les brouillons, commente et valide** — et d'où Claude Code reçoit
chaque demande dans la conversation ouverte par `/video-marketing`,
`/video-demo` ou `/video-formation`. Node ≥ 20 et rien d'autre à l'exécution, un seul serveur pour toutes
les vidéos.

Trois binaires sont utilisés s'ils sont là, et seulement dégradent la page s'ils manquent :
`ffprobe` (dimensions et durée des rendus), `ffmpeg` (la copie web `final_web.mp4` en
BT.709 `+faststart`) et `yt-dlp` (rapatrier un lien YouTube / Loom / Vimeo dans `raw/`).
`npm install` n'est nécessaire que pour `npm run lint` et `npm run format` — jamais pour
faire tourner le suivi ; `npm test` marche sans rien installer.

**Celui qui demande une vidéo ne reçoit qu'un lien.** Il ne choisit aucun nom : le
dossier est tiré au sort (`2026-08-27-cb2b`), puis **prend le nom du sujet dès que le
brief arrive** (`controle-des-arc`) — `videos/` et son jumeau `public/` sont renommés,
l'id de composition et les chemins d'`assets.ts` réécrits, la page ouverte redirigée,
et le flux d'événements l'annonce. L'ancien nom continue de résoudre.

**Une vidéo qui existe déjà se reprend telle quelle** : `cli start` avec le chemin de
son dossier adopte ses rendus (`out/*.mp4`) comme brouillons et version finale, y
recolle les chapitres du `plan.ts` courant, et ouvre la page **en relecture** — même
pour une vidéo faite avant que le suivi n'existe.

```
http://localhost:4800/                          toutes les vidéos suivies — on choisit celle sur laquelle travailler
http://localhost:4800/marketing                 les mêmes, vidéos marketing seulement
http://localhost:4800/demo                      les mêmes, démos produit seulement
http://localhost:4800/marketing/<dossier>       une vidéo marketing (socle video-marketing/)
http://localhost:4800/demo/<dossier>            une vidéo démo (socle video-demo/)
http://localhost:4800/formation                 les vidéos de formation
http://localhost:4800/formation/<dossier>       une vidéo de formation (socle video-formation/)
```

Depuis la page d'une vidéo, « ← Voir les autres vidéos » ramène à la liste de son genre.

## La boucle

```
 brief ──▶ working ──▶ review ──▶ working ──▶ review … ──▶ working ──▶ done
 (questions   (loader,    (brouillon,   (Claude      (brouillon    (rendu 4K,   (finale
  + médias)    journal)    commentaires, corrige)      n+1)          publications) + publications)
                           images)
```

La page est rangée en **six sections**, dans un sommaire à gauche — chacune dit son état
sans qu'on l'ouvre, et la section courante reste dans l'adresse (`#images`) :

| Section          | Ce qu'elle porte                                           |
| ---------------- | ---------------------------------------------------------- |
| La vidéo         | le brouillon (ou la finale), les repères, les commentaires |
| La musique       | la piste en place et les précédentes                       |
| Les images       | 3 propositions × 3 formats, à commenter comme la musique   |
| Les publications | 5 posts LinkedIn et 5 contenus YouTube, à la finale        |
| Le brief         | les réponses et les médias déposés                         |
| Le journal       | ce que Claude a fait, étape par étape                      |

1. **Brief** — les questions dépendent du genre (`questions.mjs`), dont la case « une
   musique de fond ? », cochée par défaut ; les médias
   se déposent dans la même page : _référence_ (→ `videos/<slug>/raw/`, jamais dans
   la vidéo) ou _à intégrer_ (→ `public/<slug>/`). Un lien YouTube / Loom / Vimeo est
   rapatrié dans `raw/` par `yt-dlp` s'il est installé. « Envoyer à Claude » écrit
   un événement.
2. **Fabrication** — la page montre le statut que Claude publie (`cli status`), la
   progression du rendu, le journal.
3. **Relecture** — le brouillon se lit dans la page ; une pause + un clic sur l'image
   posent un repère (temps, chapitre du `plan.ts`, position) ; on écrit le
   commentaire. La carte « La musique » fait entendre la piste du brouillon et les
   précédentes : un commentaire et « Demander une autre musique » la font recomposer.
   « Traiter les commentaires » et « rendre la version finale en 4K » écrivent aussi un
   événement.
4. **Finale** — rendue à `--scale=2`, contrôlée par `npm run qa`, copiée en
   `final_web.mp4` (BT.709, `+faststart`). Le **même clic** demande les publications :
   Claude écrit `videos/<slug>/publications.json` — cinq posts LinkedIn, cinq contenus
   YouTube, chacun disant quel média il emporte — et `cli publications` les publie.

### Une vidéo de formation

Le genre `formation` se distingue en quatre points, tous déclarés dans `shared.mjs`
(`KINDS.formation`) :

- son **brief** est une liste — les fonctionnalités ou écrans à montrer, chacun avec sa
  description (question de type `items`) — et un choix de voix, féminine ou masculine ;
- elle a une **voix off** et pas de musique : la section « La voix off » remplace « La
  musique » et fait entendre chaque phrase. `cli voice` la génère (`voice.mjs`) ;
- elle ne sort que sur **YouTube** : une miniature par proposition (un seul format), un
  contenu YouTube à la finale ;
- chaque rendu sort avec ses **sous-titres** (`out/<rendu>.srt`), tirés de la voix.

Les **images de contexte** arrivent avec le premier brouillon : trois propositions
composées dans `videos/<slug>/social.tsx` et rendues dans les trois formats
(`cli images`). La carte les propose comme la musique — on dit ce qui ne va pas, Claude
les refait. Elles ne sont pas refaites au rendu final.

## Côté Claude

```bash
node video-tracker/cli.mjs start marketing            # dossier tiré au sort, vidéo créée, serveur lancé → IMPRIME LE LIEN
node video-tracker/cli.mjs start <chemin/de/la/video> # reprend une vidéo existante : ses rendus deviennent les brouillons, page en relecture
node video-tracker/cli.mjs list                       # les vidéos suivies : titre, phase et lien de chacune
node video-tracker/cli.mjs events marketing <dossier> # ← à donner au Monitor (persistent: true) : une ligne ⚡ par demande
node video-tracker/cli.mjs read marketing <dossier>   # le brief, les médias, les commentaires ouverts (acquitte la demande)
node video-tracker/cli.mjs status marketing <dossier> "Reconstitution de l'écran ARC…"
node video-tracker/cli.mjs music marketing <dossier> --init          # l'intention de la musique → videos/<dossier>/music.json
node video-tracker/cli.mjs music marketing <dossier>                # la compose sur le montage, et imprime la ligne pour plan.ts
node video-tracker/cli.mjs voice formation <dossier> [--estimate] [--only=a,b] [--force]   # la voix off, phrase par phrase, et voice.json
node video-tracker/cli.mjs images marketing <dossier>                # rend les 9 images depuis social.tsx et les met dans la page
node video-tracker/cli.mjs publications marketing <dossier> --init   # le squelette → videos/<dossier>/publications.json
node video-tracker/cli.mjs publications marketing <dossier>          # le valide et le publie dans la page
node video-tracker/cli.mjs render marketing <dossier> draft          # numérote, suit la progression, passe la page en relecture
node video-tracker/cli.mjs resolve marketing <dossier> <id> --reply="pilule déplacée sous le tableau"
node video-tracker/cli.mjs render marketing <dossier> final          # 4K + QA + copie web → phase « done »
node video-tracker/cli.mjs delete marketing <dossier> [--all]       # retire du suivi (--all : efface aussi les dossiers)
node video-tracker/cli.mjs stop                       # refuse pendant une fabrication ou si une page est ouverte (--force)
```

La musique est **composée pour la vidéo**, sur son montage : les chapitres du `plan.ts`
deviennent les tranches du morceau, à la milliseconde, et la piste fait la durée exacte de
la vidéo. L'intention (l'ambiance d'ensemble, une ligne par chapitre) est dans
`videos/<dossier>/music.json` ; les pistes, numérotées, dans `public/<dossier>/music/`.
Il faut `ELEVENLABS_API_KEY` dans le `.env` de la racine. Le rendu refuse une finale dont
le plan ignore la dernière piste composée.

Les images sont **recomposées** par format, jamais recadrées : une miniature YouTube est
lue à 210 px de large dans un fil. Les publications sont du texte — Claude les écrit, le
CLI ne fait que les valider (angle, titre ou corps, média existant) et les publier.

L'état d'une vidéo vit avec elle, hors git, dans `videos/<dossier>/tracker/` :
`state.json` (la page), `progress.json` (la progression du rendu, volatile et tenue à
l'écart de l'état pour ne pas écraser un commentaire écrit au même instant) et
`events.jsonl` (les demandes). Le serveur en route : `.run/server.pid`, `.run/server.log`.

Une vidéo tirée au sort puis abandonnée (brief jamais envoyé, aucun rendu) se retire
d'un clic depuis la liste ; tout le reste passe par `cli delete`, qui refuse sans
`--force` dès qu'il y a du travail.
