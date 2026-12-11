# allmanager-video-maker — le studio vidéo All Manager

Les vidéos **démo produit**, **marketing** et **de formation** d'All Manager, en motion design : tous les
écrans sont **reconstitués en React** (Remotion) d'après le code du front — on ne monte
jamais une capture. Le studio est un dépôt à part : il **lit** le code de l'ERP à
travers une App GitHub en lecture seule, il n'en fait jamais partie.

```
video-demo/       socle Remotion des démos produit    — musique, encarts, curseur   (skill /video-demo)
video-marketing/  socle Remotion des vidéos promo     — charte du site              (skill /video-marketing)
video-formation/  socle Remotion des formations       — voix off, sous-titres       (skill /video-formation)
video-tracker/    la page de suivi d'une vidéo        — brief, brouillons, commentaires, validation
tools/            l'accès en lecture seule au code de l'ERP
erp-source/       ← ignoré : le miroir du code de l'ERP, rapatrié par `npm run erp:sync`
```

Chaque socle est **versionné** (charte, design de l'ERP, briques d'animation, template) ;
chaque **vidéo vit dans `videos/<slug>/` + `public/<slug>/` et git ne la voit jamais**.
Le rendu livré se copie hors du dépôt : rien ici ne sauvegarde une vidéo.

## Démarrer

**Sur une machine neuve, Windows ou Mac** : lancer Claude Code depuis ce dossier et lui
dire `/installation` — il demande la clé GitHub, et rien d'autre : le reste s'enchaîne
tout seul, chaque étape vérifiée, jusqu'à un vrai rendu qui le prouve. Le résumé, pour
qui préfère à la main :

```bash
node tools/erp-source.mjs key --file <la clé reçue>   # vérifiée sur GitHub, puis rangée dans .env
npm run erp:sync                      # le code de l'ERP en lecture seule dans erp-source/
cd video-marketing && npm install     # idem dans video-demo/ et video-formation/
node video-tracker/cli.mjs start marketing   # ouvre le suivi et imprime le lien à donner
```

Il faut Node ≥ 20 et ffmpeg (`npm run qa` le réclame avant toute livraison) ; `yt-dlp`
est facultatif. Le détail, les chemins Windows et les pièges connus sont dans le skill
`/installation`.

Une vidéo se demande et se relit depuis la page du suivi (`http://localhost:4800`) —
c'est elle qui porte le brief, les médias, les brouillons et les commentaires. Voir
`video-tracker/README.md`.

## L'accès au code de l'ERP

Les écrans sont reconstitués d'après les composants du front (libellés exacts, couleurs,
structure). Le studio lit ce code dans `erp-source/`, un miroir **en lecture seule** de
`gap-referencement/erp` qu'il ne modifie jamais et que git ignore.

```bash
npm run erp:sync      # clone/fetch erp-source/ sur origin/main
npm run erp:status    # ce que contient le miroir, et de quand il date
```

**Ce qu'on distribue, c'est un `.env`.** L'App GitHub `allmanager-video-maker` (owner
`@gap-referencement`, App ID `4750478`) est installée sur `gap-referencement/erp` avec la
seule permission **`contents: read`** : elle a été créée pour ça. Sa clé privée, en base64
sur une ligne, tient donc dans un `.env` que chacun pose à la racine de son clone — et il
n'y a rien d'autre à installer. Le studio signe un JWT avec, l'échange contre un jeton
d'installation d'une heure, et le passe à git dans un en-tête : aucun jeton n'est écrit
sur le disque et rien n'entre dans `.git/config`. Pour la poser, `node
tools/erp-source.mjs key --file <fichier>` prend la clé sous n'importe laquelle de ses
formes — le `.env` entier, un `.pem`, un jeton personnel —, la vérifie sur GitHub avant
d'écrire, et range ce qu'il faut sans toucher au reste du fichier.

```bash
npm run erp:pack-env -- ~/allmanager-video-maker.private-key.pem   # écrit le .env à distribuer
```

La clé est essayée avant d'être empaquetée : si elle n'ouvre pas le dépôt, on le voit là
et pas sur dix postes. Le fichier est écrit en `0600` — une protection qui n'existe que
sur macOS et Linux : sous Windows, il ne doit pas finir dans un dossier synchronisé. En contrepartie, cette clé est commune — la révoquer (App settings
→ Private keys) coupe tout le monde d'un coup et oblige à redistribuer le fichier. Pour
un accès qui se retire personne par personne, `npm run erp:login` enregistre à la place un
*fine-grained token* individuel sur le seul dépôt de l'ERP, en **Contents: Read-only**.

Sans aucun accès, `npm run erp:sync -- --from-local` dépanne depuis un clone local de
l'ERP, et le studio fonctionne quand même : les écrans sont alors reconstitués d'après les
captures fournies.

## La musique

Elle n'est pas choisie dans un catalogue : elle est **composée pour la vidéo**, sur son
montage. Les chapitres du `plan.ts` deviennent les tranches du morceau, à la
milliseconde — la musique change quand la vidéo change, et finit quand elle finit.

```bash
node video-tracker/cli.mjs music demo <slug> --init   # l'intention : videos/<slug>/music.json
node video-tracker/cli.mjs music demo <slug>          # la piste, dans public/<slug>/music/
```

Il faut une clé ElevenLabs (`ELEVENLABS_API_KEY` dans le `.env`, voir `.env.example`).
Les pistes sortent à −18 LUFS et à la durée exacte de la vidéo, hors git comme le reste
d'une vidéo. Dans la page de suivi, une case du brief dit s'il faut une musique, et la
carte « La musique » permet d'en redemander une autre avec un commentaire.

## La voix off des formations

Une vidéo de formation explique une fonctionnalité en trois minutes au plus, pour
YouTube. Sa voix est générée **phrase par phrase** par ElevenLabs (modèle Eleven v4),
d'après `videos/<slug>/narration.json` ; le montage se cale sur la durée mesurée de
chaque phrase, et les sous-titres viennent du même appel.

```bash
node video-tracker/cli.mjs voice formation <slug> --estimate   # écrire le montage avant de générer
node video-tracker/cli.mjs voice formation <slug>              # la voix, dans public/<slug>/voice/
```

Changer une phrase ne régénère que celle-là. Il faut la même clé que pour la musique,
avec l'accès « Text to Speech ». Voir `video-formation/README.md`.

## Ce que git ne voit pas

`videos/<slug>/`, `public/<slug>/`, `out/`, `raw/`, `node_modules/`, `erp-source/`, la
clé privée de l'App. `git clean -fdx` efface donc les vidéos en cours : la version
livrée se copie hors du dépôt.
