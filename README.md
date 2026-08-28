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
structure). Le studio lit ce code dans `erp-source/`, un miroir **en lecture seule** de
`gap-referencement/erp` qu'il ne modifie jamais et que git ignore.

```bash
npm run erp:login     # demande un jeton, le vérifie, l'enregistre dans .env
npm run erp:sync      # clone/fetch erp-source/ sur origin/main
npm run erp:status    # ce que contient le miroir, et de quand il date
```

**Le jeton, c'est ce qu'on distribue.** Un *fine-grained token* GitHub sur le seul dépôt
`gap-referencement/erp`, permission **Contents: Read-only**, avec une expiration : il se
révoque personne par personne, il ne donne que la lecture, et il tient sur une ligne.
`erp:login` refuse de l'enregistrer tant que GitHub ne confirme pas qu'il ouvre bien le
dépôt — une faute de copie se voit tout de suite, pas trois étapes plus loin.

**L'App GitHub reste le socle des machines durables** (poste de référence, CI) :
`allmanager-video-maker`, owner `@gap-referencement`, App ID `4750478`, installée sur
`gap-referencement/erp` en `contents:read`. Sa clé privée se dépose dans
`~/.config/allmanager-video-maker/erp-app.pem` ; le studio signe un JWT avec, l'échange
contre un jeton d'installation d'une heure, et le passe à git dans un en-tête. **Cette
clé ne se distribue pas** : qui l'a peut fabriquer des jetons à volonté.

Dans les deux cas, rien n'entre dans `.git/config` et aucun jeton d'installation n'est
écrit sur le disque. Sans aucun accès, `npm run erp:sync -- --from-local` dépanne depuis
un clone local de l'ERP, et le studio fonctionne quand même : les écrans sont alors
reconstitués d'après les captures fournies.

## Ce que git ne voit pas

`videos/<slug>/`, `public/<slug>/`, `out/`, `raw/`, `node_modules/`, `erp-source/`, la
clé privée de l'App. `git clean -fdx` efface donc les vidéos en cours : la version
livrée se copie hors du dépôt.
