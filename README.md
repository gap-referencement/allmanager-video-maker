# allmanager-video-maker — le studio vidéo All Manager

Les vidéos **démo produit** et **marketing** d'All Manager, en motion design : tous les
écrans sont **reconstitués en React** (Remotion) d'après le code du front — on ne monte
jamais une capture. Le studio est un dépôt à part : il **lit** le code de l'ERP à
travers une App GitHub en lecture seule, il n'en fait jamais partie.

```
video-demo/       socle Remotion des démos produit    — musique, encarts, curseur   (skill /video-demo)
video-marketing/  socle Remotion des vidéos promo     — sans son, charte du site    (skill /video-marketing)
video-tracker/    la page de suivi d'une vidéo        — brief, brouillons, commentaires, validation
tools/            l'accès en lecture seule au code de l'ERP
erp-source/       ← ignoré : le miroir du code de l'ERP, rapatrié par `npm run erp:sync`
```

Chaque socle est **versionné** (charte, design de l'ERP, briques d'animation, template) ;
chaque **vidéo vit dans `videos/<slug>/` + `public/<slug>/` et git ne la voit jamais**.
Le rendu livré se copie hors du dépôt : rien ici ne sauvegarde une vidéo.

## Démarrer

**Sur une machine neuve, Windows ou Mac** : lancer Claude Code depuis ce dossier et lui
dire `/installation` — il pose une seule question (Windows ou Mac ?) et fait le reste,
en vérifiant chaque étape. Le résumé, pour qui préfère à la main :

```bash
npm run erp:sync                      # le code de l'ERP en lecture seule dans erp-source/
cd video-marketing && npm install     # idem dans video-demo/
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
structure). Le studio récupère ce code via l'**App GitHub `allmanager-video-maker`**
(propriétaire `@gap-referencement`, App ID `4750478`), installée sur
`gap-referencement/erp` avec la seule permission **Contents: read-only**.

```bash
npm run erp:sync      # clone/fetch erp-source/ sur origin/main (clients/apps, clients/packages, api/src)
npm run erp:status    # ce que contient le miroir, et de quand il date
```

Aucun jeton n'est écrit sur le disque : un JWT est signé avec la clé privée de l'App,
échangé contre un jeton d'installation d'une heure, restreint au dépôt et à la lecture,
et passé à git dans un en-tête le temps de la commande.

**Sur une machine neuve** — une seule chose à faire :

1. github.com → Settings → Developer settings → GitHub Apps → `allmanager-video-maker`
   → **Generate a private key** (un `.pem` se télécharge).
2. Le déposer ici :
   ```bash
   mkdir -p ~/.config/allmanager-video-maker
   mv ~/Downloads/allmanager-video-maker.*.private-key.pem ~/.config/allmanager-video-maker/erp-app.pem
   chmod 600 ~/.config/allmanager-video-maker/erp-app.pem
   ```

Tout le reste a un défaut ; `.env.example` liste ce qui se surcharge (`ERP_REPO`,
`ERP_BRANCH`, `ERP_APP_ID`, `ERP_APP_PRIVATE_KEY`, `ERP_GITHUB_TOKEN`). Sans clé,
`npm run erp:sync -- --from-local` dépanne depuis un clone local de l'ERP.

`erp-source/` est **en lecture seule** : on y lit, on n'y écrit jamais, aucun rendu n'en
dépend, et git l'ignore.

## Ce que git ne voit pas

`videos/<slug>/`, `public/<slug>/`, `out/`, `raw/`, `node_modules/`, `erp-source/`, la
clé privée de l'App. `git clean -fdx` efface donc les vidéos en cours : la version
livrée se copie hors du dépôt.
