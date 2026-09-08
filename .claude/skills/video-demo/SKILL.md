---
name: video-demo
description: Créer une vidéo démo All Manager (fonctionnalité, changelog, tutoriel) en MOTION DESIGN dans le socle Remotion partagé `video-demo/` du studio vidéo All Manager (dépôt `allmanager-video-maker`) — tous les écrans sont reconstitués en React à partir de références (captures d'écran, vidéo, code du front, document PDF réel) ; jamais une capture montée. Couvre ce qu'on demande à l'utilisateur (captures, PDF, commande de référence, données), l'exploitation des références, la reconstitution des écrans et des gestes (événements, curseur, document rasterisé), la charte du brand kit All Manager (v2.3) pour l'habillage, la grammaire de montage (scènes, lire-puis-regarder, caméra, encarts, spotlights, lint) et le rendu. À utiliser dès que l'utilisateur dit "nouvelle vidéo démo", "vidéo démo de mon app / de mon site", "démo produit en vidéo", "motion design", "recrée les écrans", "projet Remotion", "create-video", "/video-demo", ou son ancien nom "/remotion-demo".
---

# Skill : vidéo démo All Manager (Remotion, motion design)

Runbook pour sortir une démo produit propre. Les sections « Pièges » sont des problèmes
**réellement rencontrés et mesurés** — les lire avant de débugger à l'aveugle.

**La règle du projet, décidée par son propriétaire : toute vidéo est du motion design.**
Chaque écran est reconstitué en React ; les captures d'écran et les vidéos qu'on nous
donne sont des **références** (à quoi ressemble l'ERP, dans quel ordre les gestes se
font), jamais des images de la vidéo. On ne monte pas de capture, on ne propose pas
d'en tourner ni d'en automatiser (Playwright) : ça a coûté deux tournages jetables —
ratio de fenêtre, bandeaux parasites, données de test à l'écran, retournage à chaque
changement d'UI. L'écran reconstitué est net à tout zoom, 16:9 par construction, avec
des données maîtrisées, et se réédite sans retournage.

**Deuxième règle, même propriétaire : une vidéo ne touche qu'à son dossier.** Tout ce
que la commande écrit vit dans `videos/<slug>/` et `public/<slug>/`, que git ignore ;
rien de ce que git suit ne bouge, et une animation qui manque se crée dans le dossier de
la vidéo, pour elle seule — section 1.

---

## `<STUDIO>` — la racine du studio, établie une fois

Toutes les commandes de ce runbook sont **absolues** : la conversation peut se dérouler
depuis n'importe quel dossier, et un `cd` relatif fabrique un projet Remotion au mauvais
endroit. `<STUDIO>` est la racine du clone de `allmanager-video-maker` — elle n'est pas
la même d'une machine à l'autre, et sous Windows elle ressemble à `C:/video/allmanager-video-maker`.
L'établir avant la première commande, puis la réutiliser telle quelle :

```bash
git rev-parse --show-toplevel     # depuis le dossier de travail : la racine du studio
```

Si la réponse n'est pas le studio (dossier de travail ailleurs, ou pas un dépôt git),
demander le chemin du clone à l'utilisateur — ne jamais le deviner.

## Le suivi — la page où l'utilisateur brief, relit et valide

Une démo se pilote depuis une page locale (`video-tracker/`, à la racine du dépôt) :
c'est là que l'utilisateur répond aux questions de la section 0, dépose captures, PDF,
médias et liens, relit chaque brouillon, commente et valide. **On ne pose pas les
questions dans la conversation, on ne demande pas un avis sur un brouillon dans la
conversation** : tout passe par la page, et chaque demande arrive ici comme un événement.

**La première réponse de la commande est un lien, rien d'autre.** Celui ou celle qui
demande une vidéo n'est pas développeur : le vocabulaire du dépôt (slug, dossier, socle,
Remotion, branche) ne doit jamais apparaître dans la conversation, et on ne lui fait
choisir aucun identifiant — le dossier est tiré au sort (`2026-08-27-cb2b`).

**Dès que le brief arrive, le dossier prend le nom du sujet** (`controle-des-arc`) :
le suivi renomme `videos/` et son jumeau `public/`, réécrit l'id de composition dans
`video.tsx`, redirige la page ouverte, et l'annonce dans le flux d'événements.
**Utiliser le nouveau nom dans toutes les commandes suivantes** — l'ancien continue de
résoudre, mais le lien à donner est le nouveau.

1. Ouvrir le suivi — **sans argument** : le dossier est tiré au sort, la vidéo est créée
   depuis le template (`npm run new`), le serveur démarre et la page s'ouvre dans le
   navigateur.
   ```bash
   node <STUDIO>/video-tracker/cli.mjs start demo
   ```
   La commande imprime le lien (`http://localhost:4800/demo/<dossier>`) : c'est **ce
   lien, tel quel**, qu'on donne dans la conversation.

   **Reprendre une vidéo existante** — « je veux retravailler celle-ci », avec ou sans
   son chemin, qu'elle ait été faite avec le suivi ou bien avant lui :
   ```bash
   node <STUDIO>/video-tracker/cli.mjs start <STUDIO>/video-demo/videos/annotation-arc
   ```
   `start` accepte le **chemin du dossier de la vidéo** aussi bien qu'un genre. Il
   reprend les rendus déjà sur le disque (`out/*.mp4`) comme brouillons et version
   finale, remet les scènes du `plan.ts` courant sur leur timeline, et **ouvre la page
   directement en relecture** : la vidéo est là, prête à être commentée. Si on ne sait
   pas de quelle vidéo il s'agit, `… cli.mjs list` donne le titre et le lien de
   chacune. Ne jamais repartir d'un brief vide sur une vidéo qui existe.
2. Armer l'écoute avec l'outil **Monitor** (`persistent: true`, description
   `tracker demo/<dossier>`), commande :
   ```
   node <STUDIO>/video-tracker/cli.mjs events demo <dossier>
   ```
   Puis **donner le lien** en une phrase — « Votre vidéo se prépare ici : <lien> —
   répondez aux quelques questions et cliquez sur Envoyer » — et **s'arrêter là**.
   Rien ne se fabrique avant un événement.
3. Chaque événement arrive dans la conversation comme une ligne `⚡`. Toujours commencer
   par lire ce que la page contient (cela acquitte la demande et le dit à l'utilisateur) :
   ```bash
   node <STUDIO>/video-tracker/cli.mjs read demo <dossier>
   ```
   **Le brief est volontairement court** — la fonctionnalité, comment ça se passe étape
   par étape, où ce sera publié. Le reste **ne se demande pas, il se déduit** :
   - le **genre**, donc la durée, vient du nombre d'étapes — jusqu'à 5 → `feature`,
     au-delà ou plusieurs fonctionnalités → `changelog`, un pas-à-pas d'aide → `tutorial` ;
   - le **cadre** vient de « où allez-vous la publier » (`publish`) ;
   - la **musique** : la case du brief dit s'il en faut une ; l'ambiance et son
     découpage, eux, se déduisent du montage (section 5), sans demander ;
   - **l'accroche** (`HOOK`) se rédige d'après le sujet du brief : la promesse en titre,
     ce que le client ne fait plus en dessous ;
   - les **données** affichées : celles du document et des captures fournis, sinon
     inventées, anonymes et plausibles (section 4).

   Puis les liens (une vidéo YouTube / Loom / Vimeo est
   rapatriée dans `raw/` par yt-dlp — à découper en images, section 3) ; les médias
   (`raw/` = référence : captures, PDF ; `public/<slug>/` = à intégrer) ; les
   commentaires ouverts — chacun avec son id, son temps dans le rendu, **la scène et le
   temps local** (ceux de `plan.ts`, carte-titre déjà déduite) et le repère posé sur l'image.
   - `⚡ brief envoyé` → fabriquer la vidéo (sections 0 à 6) en narrant chaque étape pour
     le loader de la page — `node <STUDIO>/video-tracker/cli.mjs status demo <dossier> "Rasterisation du PDF…"` —
     puis rendre : `node <STUDIO>/video-tracker/cli.mjs render demo <dossier> draft`.
   - `⚡ commentaires à traiter` → corriger chacun, l'acquitter en disant ce qui a été
     fait — `node <STUDIO>/video-tracker/cli.mjs resolve demo <dossier> <id> --reply="encart raccourci, 1 s de plus"` —
     puis `render … draft`. Un commentaire qu'on ne suit pas s'acquitte aussi, en disant pourquoi.
   - `⚡ rendu final demandé` → `node <STUDIO>/video-tracker/cli.mjs render demo <dossier> final`
     (4K par `--scale=2`, `npm run qa`, copie `final_web.mp4` BT.709 `+faststart`, page en
     « finale ») ; copier le fichier hors du dépôt et donner son chemin dans la conversation.
   - `⚡ média ajouté` pendant la fabrication → le prendre en compte dans le brouillon en cours.
4. **Ne jamais rendre avec `npm run draft` / `npm run final` quand un suivi est ouvert** :
   `cli render` numérote les brouillons (`out/draft-NN.mp4`, copie `out/draft.mp4`),
   publie la progression dans la page et la fait passer en relecture. Le reste du
   runbook — lint du plan, planches-contact, relecture image par image, `npm run qa` —
   reste dû avant chaque brouillon.
5. Reprendre une vidéo plus tard = `cli start` à nouveau : il rouvre la page, dit ce qui
   attend, et l'écoute se réarme comme en 2.

---

## 0. Cadrer AVANT de coder (2 minutes, évite de tout refaire)

**Ce qu'on demande à l'utilisateur — par la page de suivi, en une fois, au début, sans
bloquer** (on commence avec ce qu'on a, on demande le reste ; le tableau dit pourquoi on
le demande et quoi faire sans réponse) :

| quoi | pourquoi | si on ne l'a pas |
|---|---|---|
| **la fonctionnalité et son parcours** : quels gestes, dans quel ordre, ce qui apparaît après chacun | c'est le scénario | lire le code du front (section 3) |
| **des captures d'écran ou une vidéo de l'écran réel** | la géométrie, les mots de l'UI, les couleurs — les références de la section 3 | le code du front donne la structure ; demander quand même |
| **le document réel** que la feature manipule (PDF d'ARC, devis, facture…) : une URL localstack ou un fichier | il est rasterisé et posé dans un lecteur reconstitué (section 4) — un document inventé ne ressemble jamais à un vrai | **demander** ; ne pas dessiner un faux document |
| **une commande / affaire de référence** (référence, produits, montants) ou, à défaut, ce qu'il faut savoir des données (formats de référence, vocabulaire, ordres de grandeur) | pour que ce qui est affiché soit plausible | inventer, anonyme et plausible (section 4) |

Puis décider :
- **Genre, donc budget de durée** (`BUDGET`, `src/montage/formats.ts`) — une vidéo = une
  idée, et le genre dit combien de temps elle a pour la dire, cartes comprises :

  | genre | cible | max | c'est |
  |---|---|---|---|
  | `feature` | 75 s | 90 s | **une fonctionnalité précise** — réseaux, mail client, changelog |
  | `changelog` | 120 s | 150 s | une release : plusieurs fonctionnalités, une idée par étape |
  | `tutorial` | 180 s | 240 s | un pas-à-pas d'aide — le seul genre qui a le droit d'être long |

  Ces chiffres sont **mesurés** : une fonctionnalité en cinq étapes montée « lire, puis
  regarder » (section 5) tient en 70 à 80 s. Une première grille à 40/50 s a produit une
  vidéo de 48 s dont le spectateur a dit « on n'a rien le temps de voir » — on ne gagne
  pas du temps en accélérant, on en gagne en coupant une étape. `assertTimeline` refuse
  un montage qui dépasse `max`, en listant la durée de chaque étape. Une seconde
  fonctionnalité, c'est une seconde vidéo.
- **Cadre** (`FRAME`) : `landscape` 1920×1080 par défaut ; `square` 1080×1080 (fil
  LinkedIn / Instagram) ; `portrait` 1080×1920 (Reels, Shorts). L'écran reconstitué
  (`SCREEN`) est 16:9 par construction — pour un carré ou un vertical, on **recompose**
  l'écran (une autre `SCREEN`, d'autres cadrages) : c'est une autre vidéo (section 5).
- **L'accroche** : le titre de la carte-titre est la promesse ; la ligne dessous, ce que
  le client ne fait plus — section 2. Elle se décide avant de monter.
- **La musique** : composée pour la vidéo, sur son montage (section 5, « La musique »),
  si la case du brief le demande — jamais une piste ramenée d'ailleurs.
- **fps** : `30`.

---

## 1. Où vit la vidéo

**Ne jamais créer un nouveau projet Remotion.** Tout passe par le socle partagé
`video-demo/` à la racine du studio : une installation, une charte, un studio.

```
allmanager-video-maker/video-demo/
  package.json  remotion.config.ts  tsconfig.json   ← suivis par git
  src/
    remotion/        le câblage — on n'y touche jamais pour faire une vidéo
    brand/           LES VALEURS DU KIT (section 2) : colors/ typography/ shapes/ layout/ — sans effet de bord
    erp/             LE PRODUIT QU'ON RECONSTITUE : theme.ts (palette MUI du front, Mulish) · fonts.ts
    animation/       COMMENT ÇA BOUGE : springs · durations · reading-time · easing · transitions
    montage/         LA MÉCANIQUE D'UN MONTAGE — que des données et des fonctions pures
      formats.ts (FRAME : les cadres · BUDGET : la durée de chaque genre · CARDS : les cartes)
      stage.ts (stageFor(SCREEN, OUTPUT) : la fenêtre, et tout ce qu'il faut pour viser dedans · drift)
      scenes.ts (Scene → Timeline : scènes nommées, caméra, encarts, spotlights, gestes, puces)
      lint.ts (assertTimeline : refuse un montage trop long, illisible, sauté ou avec des temps morts)
      camera.ts · cursor.ts (CameraKey, WIDE · CursorStep, assertCursor) · framing.ts (Rect, zoomOn, BAND)
      feature.ts (FeaturePlan : ce qu'un plan livre à <FeatureVideo>)
    components/      LES BRIQUES, un composant par fichier
      video/         FeatureVideo — la vidéo entière à partir du plan et de l'écran
      identity/      Logo · TitleCard · EndCard
      surfaces/      Wallpaper · Window
      overlays/      Caption · Chip — dans la bande au-dessus de la fenêtre
      text/          Title
      buttons/       Badge
      focus/         Camera · Spotlight · Cursor · Pulse
      sound/         Music — la musique de fond
    audio/           cue.ts (MusicCue : une piste composée, ou une du catalogue) · tracks.ts (le catalogue de repli)
  scripts/new-video.mjs  une vidéo depuis le template (`npm run new`)
  scripts/plan-info.mjs  vérifier un plan sans rendre (`npm run plan`)
  scripts/qa.mjs         le contrôle d'un rendu avant livraison (`npm run qa`)
  scripts/music-add.mjs  l'ingestion d'une musique (`npm run music:add`) : −18 LUFS, rangée, à déclarer
  template/_video_/   le squelette d'une vidéo motion : plan.ts · video.tsx · erp/{layout,data,events,Screen}
  public/
    brand/            logos + polices du kit — suivis
    brand/music/      les trois musiques normalisées + LICENSES.md — suivies
    erp/fonts/        Mulish (OFL) — suivies : tout écran reconstitué en a besoin
    ma-demo/          ← IGNORÉ : les médias servis par staticFile('ma-demo/…') — pdf/page-N.png…
  videos/             ← IGNORÉ : un dossier par vidéo
    ma-demo/
      plan.ts  video.tsx  erp/  anim/ (les animations propres à cette vidéo)  raw/ (les références : captures, vidéo, PDF)  frames/  out/
```

**Le code de l'ERP se lit dans `erp-source/`**, à la racine du studio : un miroir en
**lecture seule** du dépôt `gap-referencement/erp`, rapatrié par une App GitHub qui n'a
que la permission « Contents: read-only ». Avant de reconstituer un écran, et avant
chaque rendu livré :

```bash
cd <STUDIO>
npm run erp:sync   # erp-source/ remis sur origin/main — libellés, couleurs et écrans à jour
```

Le miroir est ignoré par git, **on n'y écrit jamais**, et aucun rendu n'en dépend : il
ne sert qu'à lire le produit qu'on reconstitue. Si la commande échoue (aucun accès
enregistré — `npm run erp:login` — ou réseau), le dire à l'utilisateur plutôt que de
reconstituer de mémoire.

**Une vidéo occupe deux dossiers, et c'est imposé par Remotion** : `staticFile()` ne
sert qu'un seul `public/`, à la racine du projet. Les médias d'une vidéo (les pages du
PDF rasterisées) vont dans `public/<slug>/`, que le `.gitignore` neutralise au même
titre que `videos/<slug>/`. Tout le reste (plan, écrans, références, rendus) reste dans
`videos/<slug>/`.

Créer une vidéo — une commande, et **aucun fichier versionné n'est touché** :

```bash
cd <STUDIO>/video-demo
npm run new -- ma-demo         # copie le template, écrit l'id, crée public/ma-demo raw/ frames/
npm run studio                 # la vidéo apparaît toute seule dans la liste
```

`remotion/compositions.tsx` scanne `videos/*/video.tsx` au bundling. Un dossier vidéo
doit donc **toujours** exporter `config` et `Video` depuis `video.tsx`, sinon il est
ignoré en silence. Les vidéos sont chargées une seule fois, hors du rendu React : un
`plan.ts` refusé par le lint lève une erreur lisible, avec le nom de la vidéo — et ne
bloque que sa propre composition : elle reste dans la liste du studio avec son message,
les autres vidéos s'ouvrent normalement.

Quatre conséquences à garder en tête :
- **Rien ne sauvegarde une vidéo.** Le rendu livré se copie hors du dépôt. Un
  `git clean -fdx` efface `videos/` en entier. Si l'historique d'une vidéo a de la
  valeur, on la versionne sur une branche `demo/…` — jamais des `.bak` dans le dossier.
- **Ne jamais faire un `git add -f`** sur un dossier vidéo.
- **Le dossier de la vidéo, et rien d'autre.** Pendant `/video-demo`, on n'écrit que
  dans ce que `npm run new` a créé : `videos/<slug>/` et `public/<slug>/`. **Aucun
  fichier suivi par git n'est modifié** — ni `src/`, ni `template/`, ni `scripts/`, ni
  `public/brand/`, ni `package.json`, ni le miroir du code de l'ERP (`erp-source/`,
  en lecture seule). Une animation, une
  transition, une brique d'habillage qui manque se crée **dans le dossier de la vidéo**
  (`videos/<slug>/anim/`) et ne sert qu'à cette vidéo — jamais dans `src/`, même si elle
  profiterait à toutes. Si le socle semble devoir changer (une brique, une couleur de
  `ERP`, un seuil du lint), le dire à l'utilisateur et continuer avec ce que le dossier
  de la vidéo permet : modifier le socle est une autre tâche, demandée explicitement,
  hors vidéo. Avant de livrer, `git status` ne montre aucun fichier suivi modifié.
- **Les écrans reconstitués (`erp/`) restent propres à chaque vidéo** : l'ERP évolue,
  chaque vidéo reconstitue l'écran tel qu'il est au moment où on la fait, et quand l'UI
  change on refait une vidéo — on ne mutualise pas un écran dans `src/`, même si deux
  vidéos montrent la même page.

---

## 2. La charte : le kit habille, l'ERP est le produit

**Deux design systems cohabitent, et on ne les mélange jamais :**

| | Design | Où |
|---|---|---|
| Le **produit** montré : les écrans reconstitués | celui de l'**ERP**, tel qu'il existe — Mulish, la palette MUI du front | `src/erp/` (`ERP`, `fonts.ts`) |
| Tout l'**habillage** : cartes, encarts, puces, curseur, fond, spotlights | celui du **kit** | `src/brand/` |

Le kit le dit lui-même : « produire une communication All Manager, pas une fausse
capture du logiciel ». Il **interdit d'inventer une interface** — l'écran reconstitué
imite l'ERP tel qu'il existe, pas une version rêvée, et jamais pour une feature pas
encore développée.

**La source de l'habillage est le brand kit All Manager v2.3** (`video-demo/brand-kit/`).
Transcrit une fois dans `src/brand/` ; quand le kit change, ce sont ces fichiers qu'on
met à jour. Tout est déjà codé — **importer, ne pas réécrire** :

```tsx
import {COLORS, ON_NAVY, TYPE, SANS, SPACE, RADIUS, SHADOW, SAFE} from '../../src/brand';
import {CALM, POP, DURATION, readingTime, enterStyle, fadeWindow, smoothstep, lerp} from '../../src/animation';
import {stageFor, drift, buildTimeline, assertTimeline, assertCursor, BUDGET, CARDS, FRAME, WIDE} from '../../src/montage';
import {ERP} from '../../../src/erp';           // dans un écran reconstitué, avec  import '../../../src/erp/fonts';
```

Un `plan.ts` n'importe que `brand`, `montage` et `audio` — jamais un composant, jamais
une police : il n'est que des données, et il s'exécute hors de Remotion (`npm run plan`).

### Le style guide du site : les formes de l'habillage

Le kit donne les valeurs (couleurs, police, rayons) ; **les formes viennent du style
guide du site** — https://all-manager-ed1584.webflow.io/template-pages/style-guide —
demandé par le propriétaire de la charte (2026-08-26) : « sur les écrans de titres et
arrière-plan, un fond blanc, et reprendre les couleurs, typo, cartouches, boutons de
ce style guide ». Ce qu'on en reprend, déjà codé dans `src/components/` :

| du site | dans le socle |
|---|---|
| page blanche, cartes blanches rayon 24 bordées `#DCE0EA`, ombres neutres | `Wallpaper` (blanc + halos lavande/cyan), `Window` (= une carte) |
| `.badge` — le cartouche : `tertiary` cyan/navy (celui du hero), `primary` bleu/blanc, `secondary` blanc bordé ; rayon 42, 600 | `Badge` (`variant`) : la carte-titre, la signature de la carte de fin |
| `.primary-button` : bleu, blanc, rayon 42, ombre `#A4ADFF` | pas de brique — rien ne se clique dans une vidéo ; le cartouche `primary` en reprend la forme |
| `.secondary-button` : blanc, bordure `#DCE0EA`, navy, rayon 32 | `Chip` (la puce d'étape) |
| titres navy 700, texte courant `#384B78` 500, Plus Jakarta Sans | `Title`, `Caption` (navy), ligne de la carte-titre |

Le style guide et le kit ont la même palette et la même police ; **le bleu des boutons
reste le P-01 (`#445DE5`)**, pas le `#4C68FF` du site — c'est la décision du kit, et
l'écart est invisible à l'écran.

### Les quatre espaces du kit, et lequel on utilise

Le kit sépare `am.current` (le site), `am.target` (décidé pour les nouveaux supports),
`am.local.audit` (réservé à un outil) et `am.candidate` (encore ouvert). **Une vidéo
est un nouveau support** : identité `am.current`, décisions `am.target`, jamais
`am.local.audit`, et de `am.candidate` on ne prend que des mesures.

### Couleurs (`COLORS`)

**Aucun hexadécimal ne s'écrit ailleurs que dans `brand/colors/palette.ts`** (habillage)
et `src/erp/theme.ts` (produit). Les encres propres à une feature (le rouge d'une note
fournisseur, le bleu d'une note interne) vivent dans `videos/<slug>/erp/ink.ts`,
relevées dans les `constants.ts` du front.

| rôle | valeur | espace | usage |
|---|---|---|---|
| `navy` | `#112359` | current | titres, encarts, texte des cartouches et des puces, bande de sous-titre |
| `text` | `#384B78` | current | texte courant sur fond clair |
| `page` | `#F9FAFD` | current | fond de toutes les scènes claires |
| `card` | `#FFFFFF` | current | cartes ; aussi le blanc du texte sur navy (`ON_NAVY`) |
| `border` | `#DCE0EA` | current | bordures |
| `blueLight` | `#A4ADFF` | current | dégradé bleu, ombre du bouton principal |
| `cyan` `lavender` | `#9FE2FF` `#E1E4FF` | current | surfaces secondaires : le cartouche cyan, les halos du fond blanc |
| `orange` `gold` `green` | `#FFA87B` `#FFD178` `#14CA74` | current | accents — **pas des statuts** |
| `action` | `#445DE5` | **target P-01** | CTA, curseur, halos, tout ce qui « agit » |
| `veil` | `#112359CC` | dérivé | voile des spotlights : navy à 80 % |

Trois règles du kit qui ne se devinent pas :
- **Le bleu d'action est `#445DE5`, pas le `#4C68FF` du site.** Et on ne « corrige » pas
  non plus le bleu de l'ERP dans un écran reconstitué : c'est le produit.
- **Aucune couleur de statut** dans l'habillage. Un état se dit avec un mot.
- **Pas de noir.** Le voile des spotlights est navy ; le fond des cartes et des
  bandeaux est blanc.

### Polices

**Plus Jakarta Sans, dans les fichiers du kit** (`public/brand/fonts/*.ttf`, OFL) pour
l'habillage ; **Mulish** (`public/erp/fonts/`, OFL) pour les écrans. Les deux sont
chargées par `@remotion/fonts`, qui bloque le rendu jusqu'à ce qu'elles soient prêtes —
chacune par un import pour effet, explicite : Plus Jakarta Sans dans `<FeatureVideo>`
(`import '../../brand/typography/fonts'`), Mulish dans l'écran (`import '../../../src/erp/fonts'`).
Le barrel `src/brand` n'a aucun effet de bord. Graisses du kit : **400, 500, 600, 700**
— ni 300, ni 800.

> ⚠️ Ne jamais charger une police par `<link>`, `@import` ou Google Fonts : le rendu
> ne serait plus bloqué, et le fichier sortirait une frame sur deux en police de repli.

Échelle (`TYPE`), interligne 1,15 partout :

| clé | graisse | taille | rôle |
|---|---|---|---|
| `hero` | 700 | 96 | titre d'une carte |
| `title` | 700 | 60 | = H1 du site |
| `lead` | 600 | 36 | sous-titre d'une carte |
| `body` | 500 | 28 | texte courant |
| `label` | 600 | 22 | badge, puce |
| `caption` | 700 | **52** | **l'encart** — au-dessus du minimum de P-06 (44), qui a été trouvé « trop discret » |

### Le wording (règle valable pour toutes les vidéos)

**Une phrase courte, dans les mots de l'ERP et du métier, et tournée vers ce que le
client y gagne.** Le spectateur est un menuisier : il reconnaît son vocabulaire, pas
celui d'une plaquette — et ce qui l'intéresse n'est pas ce que le logiciel fait, mais
ce qu'il n'a plus à faire.

### L'accroche : les trois premières secondes

C'est là que le spectateur décide s'il regarde la suite. La carte-titre (`HOOK` dans
`plan.ts`) porte deux choses, et rien d'autre :

| | rôle | exemple | contre-exemple |
|---|---|---|---|
| titre | **la promesse**, dans les mots du client — ce qu'il obtient, en « vous » | « Vos retours, directement sur l'ARC » | « Annotation PDF des ARC » (la fonctionnalité) |
| ligne | **ce qu'il ne fait plus**, en une image concrète qu'il reconnaît sans réfléchir | « Rien à retaper dans un mail » | « Relire l'ARC, puis tout réexpliquer par mail » (à décoder) |

La ligne est optionnelle, et **un titre seul vaut mieux qu'une ligne qu'on doit
décoder** : vérifié, un spectateur qui ne connaissait pas la feature n'a pas compris
« Relire l'ARC, puis tout réexpliquer par mail » et a décroché. Jamais de chiffre
(« 2× plus vite ») : le kit interdit d'en inventer, le gain se montre.

Puis, à l'écran : le premier encart redit la promesse au moment où on la voit
(« Nouveau : écrivez vos retours sur l'ARC »). La suite des encarts, dans cet ordre :

| | rôle | exemple |
|---|---|---|
| 1 | **la promesse**, déjà tenue à l'écran | « Nouveau : écrivez vos retours sur l'ARC » |
| 2 | **le geste**, minuscule | « Cochez les lignes vérifiées » |
| 3 | **la preuve**, ce qu'on voit | « Le bleu reste en interne, jamais envoyé » |
| 4 | **le gain**, en fermeture | « Le fournisseur ne voit que le rouge » |

Les règles, dont quatre viennent du kit (`brandcontextia.md`) :
- **Reprendre les mots affichés à l'écran.** Si l'UI dit « Anomalies détectées »,
  « Note interne », « Demander une correction », l'encart dit la même chose — et les
  mots de l'UI se lisent dans les `translations.ts` du front, pas de mémoire.
- **Vocabulaire menuiserie et ERP** : devis, commande, métrage, ARC, planning, pose,
  chantier, SAV, fournisseur, coulissant, vantaux, dormant, ouvrant, anomalie.
- **Vouvoyer**, toujours. « Cochez les lignes vérifiées », pas « on coche ».
- **« All Manager », avec ses deux majuscules** dans tout support de communication.
- **Ne jamais inventer un chiffre, un client, un témoignage ou un résultat.**
- **Tourner chaque phrase côté client** : « vous n'avez plus à relire » plutôt que
  « le logiciel détecte ».
- **Une idée par encart, 6 à 10 mots, 52 caractères max** (il tient sur une ligne, le
  lint le vérifie). Pas d'anglais, pas de jargon (« feature », « workflow »), pas de
  point d'exclamation. Et jamais un mot que le client ne connaît pas : pas « annoter »,
  mais « écrivez vos retours sur le PDF ».

### Formes et mouvement

- **Carte** : rayon 24 (`RADIUS.card`), bordure `border` 1 px — la fenêtre flottante
  en est une. **Bouton principal** et **cartouche** : rayon 42 ; **bouton secondaire**
  et **puce** : rayon 32, blanc bordé. **Espacement** : l'échelle `SPACE`.
- **Logo** (P-02) : zone libre = sa hauteur, `<Logo>` la réserve tout seul. Couleur sur
  le fond blanc ; blanc (`onDark`) seulement sur une zone navy.
- Le kit ne dit qu'une chose du mouvement : « les transitions restent discrètes ».
  Entrées `enterStyle` (0,6 s, ressort `CALM`, aucun dépassement) ; **`POP` (le seul
  rebond) est réservé à la pastille de clic du curseur** ; tout dérive de
  `useCurrentFrame()` — jamais de `transition:`/`animation:` CSS.

---

## 3. Les références fournies (captures, vidéo, code)

Elles servent à **une chose : reconstituer juste**. Elles ne passent jamais dans la
vidéo, et on ne les retouche pas.

1. Les déposer dans `videos/<slug>/raw/`. Une vidéo se découpe en images pour être
   lue : `ffmpeg -i raw/ref.mov -vf fps=2 frames/t%03d.png` (`tNNN` = demi-secondes),
   et on **lit les images** (Read) — pas la vidéo.
2. Relever, image par image :
   - **la structure de la page** et ses proportions (barre, colonnes, panneau, où est
     le document, où est la barre d'outils) → `erp/layout.ts` : on choisit `SCREEN`
     1920×1080 et on y répartit les zones **aux proportions de la référence**, en
     pixels de l'écran reconstitué, jamais de la capture ;
   - **les mots exacts de l'UI** (titres, boutons, légendes, chips) → `erp/data.ts`, et
     les encarts les reprennent ;
   - **l'ordre des gestes**, et **ce qui apparaît après chacun** (un panneau, une
     coche, un champ, une pièce jointe) → le scénario, `T` et `EVENTS` du plan ;
   - **les couleurs et tailles du produit** : elles sont dans le code du front, pas à
     l'œil.
3. **Lire le code du front** en complément, toujours : le composant de la page
   (`erp-source/clients/apps/erp/src/features/<feature>/components/…`), ses `translations.ts`
   (les libellés), ses `constants.ts` (couleurs d'encre, tailles en % de page, largeurs
   fixes), ses `data-testid` (pour nommer les zones comme le produit). Une barre
   d'outils se reconstitue depuis son composant, pas depuis une capture floue.
4. **Sans référence** : demander (section 0). En attendant, le code du front suffit
   pour la structure ; mais on ne livre pas sans avoir vu l'écran réel.

---

## 4. Recréer les écrans

Tout devient du code : texte net à n'importe quel zoom, données inventées et donc
maîtrisées, chaque retouche n'est qu'un re-rendu.

### La structure d'une vidéo

```
videos/<slug>/erp/
  layout.ts     SCREEN (1920×1080), les zones, TARGETS (ce que la vidéo vise), la géométrie du document
  data.ts       les données affichées — inventées, plausibles, anonymes
  events.ts     ScreenEvents : les instants que l'écran anime (secondes de l'action)
  ink.ts        les encres propres à la feature, relevées dans le front (si besoin)
  <Page>Screen.tsx   un composant par écran : la page, l'e-mail, le PDF reçu…
  AppBar.tsx, <Panel>.tsx…   les pièces d'un écran, un fichier chacune
```

- **Écrans = composants, scénario = données.** Un composant React par écran ; `plan.ts`
  pilote quoi montrer et quand.
- **Reconstituer l'ERP tel qu'il existe**, crédible plutôt que pixel-perfect : le
  layout, les mots, les composants clés. Personne ne compare côte à côte avec le vrai
  produit — mais un mot de l'UI qui n'existe pas, si.
- **Une géométrie, un fichier.** `layout.ts` fixe la taille de l'écran et les zones
  (`TARGETS`) ; zoom, curseur, spotlight, ce qui apparaît en partent tous. Un nombre en
  dur dans un composant, c'est un cadrage qui se décale sans qu'on sache pourquoi.
- **Données affichées** : plausibles, anonymes, inventées (noms, références, montants).
  Ne jamais recopier des données réelles ; la référence de commande peut être celle du
  document réel, pour rester cohérent avec lui.
- **Déterminisme** : jamais de `Math.random()` ni `Date.now()` — le rendu est
  multi-processus, chaque frame doit être reproductible.
- **Un surlignage se dessine translucide** : un fond opaque cache le texte qu'il est
  censé montrer.
- **Ce que le motion apporte, et qu'une capture ne peut pas** : faire arriver les
  options une à une, faire entrer un panneau après coup, presser le bouton au clic,
  poser une coche qui s'imprime, tirer un trait, taper un texte — chaque apparition
  calée sur un instant du plan, jamais sur une seconde en dur.

### Les gestes sont des événements

L'écran ne connaît pas le montage : il reçoit des **instants** (`ScreenEvents`), que le
plan calcule depuis ses scènes (section 5, `T` → `EVENTS`). Dans un composant :

```tsx
const t = useCurrentFrame() / fps;
const pressed = t >= events.clickAt && t < events.clickAt + 0.35;      // le bouton s'enfonce
{t >= events.panelAt ? <div style={enterStyle({frame, fps, at: events.panelAt})}>…</div> : null}
```

Une coche s'imprime en 0,25 s (`spring` `CALM`), un trait se tire entre `from` et `to`
(`smoothstep`), un texte se tape assez vite pour ne pas être un temps mort (cinq lettres
en une seconde) mais assez lentement pour être vu, un champ de saisie apparaît puis
disparaît à « Entrée » quand la note prend sa place.

### Le curseur

`<Cursor steps={CURSOR} size={30} />` **dans l'écran** (dans le `screen` de
`<FeatureVideo>`, pas dans la composition) : ses positions sont des fractions de
l'écran (`STAGE.onScreen(point)`, `STAGE.centerOf(rect)` dans le plan), il grossit avec
le zoom comme un vrai curseur, et sa pastille de clic est le seul rebond de la charte.
Il se place **pendant qu'on lit** l'encart, clique **quand l'encart est lu**, puis
s'écarte de ce qui apparaît. Un aller chercher un outil hors du cadre est permis —
c'est le curseur qui sort, jamais la caméra qui le suit (un spectateur a rejeté ce
« pompage »). `CURSOR = assertCursor([…])` : un chemin dont les temps reviennent en
arrière ou qui sort de l'écran est refusé au plan, pas découvert au rendu.

### Plusieurs écrans

Une page qui mène à une autre (un clic sur « Demander une correction » ouvre le
brouillon d'e-mail), puis un nouvel onglet (le PDF reçu) : un composant `Screens` dans
`video.tsx`, passé en `screen` à `<FeatureVideo>`, les empile en pixels de l'écran et
les fait **se fondre** (une navigation dans l'app, `interpolate` sur l'opacité, 0,4 s)
ou **se couper** (un nouvel onglet, une coupe franche). Chaque écran reçoit `EVENTS` ;
le curseur s'efface avec l'écran qu'il quitte. Le template en donne le squelette en
commentaire dans `video.tsx`.

### Le document réel (PDF)

Un ARC, un devis, une facture : on **ne le dessine pas**, on prend le vrai (section 0).
PyMuPDF est installé (`python3 -c "import fitz"`).

```python
import fitz
doc = fitz.open('videos/ma-demo/raw/document.pdf')
# 1. lire le texte pour repérer ce qui ne doit pas passer à l'écran
for page in doc: print(page.number + 1, page.get_text()[:600])
# 2. caviarder : noms de personnes, adresses, e-mails, références client réelles
for page in doc:
    for needle in ['DUPONT', 'Camille', 'client@example.com']:
        for rect in page.search_for(needle):
            page.add_redact_annot(rect, fill=(1, 1, 1))
    page.apply_redactions()
# 3. rasteriser, net jusqu'à 2,6× de zoom (A4 → 1547×2190)
for i, page in enumerate(doc):
    page.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), alpha=False).save(f'public/ma-demo/pdf/page-{i + 1}.png')
# 4. relever les cibles par recherche de texte, en % de page — jamais à l'œil
W, H = doc[0].rect.width, doc[0].rect.height
for r in doc[1].search_for('Noir 9005'): print(round(r.x0 / W * 100, 2), round(r.y0 / H * 100, 2), round(r.x1 / W * 100, 2), round(r.y1 / H * 100, 2))
```

Puis, dans l'écran : les pages sont des `<Img src={staticFile('ma-demo/pdf/page-1.png')}>`
empilées dans un lecteur reconstitué (fond gris de l'ERP, écart de 16 px), le lecteur
**défile** vers la page du produit choisi (`translateY` amorti), et les annotations se
posent **en pourcentage de page**, comme l'ERP les stocke (`pagePoint(page, {x, y})`
dans `layout.ts`), avec les tailles des `constants.ts` du front (une coche = 2,2 % de
la largeur de page, un commentaire = 1,6 % de la hauteur). Le document reçu par un
tiers, c'est le même PDF dans un lecteur de navigateur reconstitué (barre sombre,
« 2 / 5 »), avec seulement ce qui lui est transmis.

> ⚠️ Un en-tête de PDF garde souvent un nom (« Traité par », « Vos références : … / DUPONT »).
> On le trouve en lisant le texte, pas en regardant l'image : caviarder **avant** de
> rasteriser, et vérifier `search_for` vide après.

---

## 5. Le montage

### La grammaire

Celle que le template installe, validée par le propriétaire du projet, dans le style du
site depuis le 2026-08-26 : le **blanc du site** à halos pastel (`Wallpaper`), une
**fenêtre flottante fixe** — une carte bordée, ombrée — dans laquelle la caméra zoome
(`Window` + `Camera viewport`), l'écran reconstitué à l'échelle de la fenêtre, les
encarts en haut dans la **bande** (`Caption`, 52 px navy, avec sa pastille de la couleur
dont on parle), la puce d'étape à gauche (`Chip`, « 1 · Note interne », le bouton
secondaire du site), le spotlight bordé de la couleur qu'on montre, une carte-titre
(`TitleCard` : le hero du site — logo couleur, cartouche cyan, titre navy) et une carte
de fin (`EndCard` : logo, titre, légende, cartouche bleu « Disponible dès maintenant »).
`<FeatureVideo>` (`src/components/video/`) assemble tout à partir du `PLAN` : le
`video.tsx` d'une vidéo ne contient que son écran. Le montage se décrit en **scènes
nommées** (`src/montage/scenes.ts`) :

```ts
export const STAGE = stageFor(SCREEN, OUTPUT);              // la fenêtre, et de quoi viser dedans
const {spot, zoomOn, focusOn, onScreen, centerOf} = STAGE;
const T = {internal: {dur: 13, tool: 3.0, checks: [5.0, 5.8, 6.6, 7.6], still: 8.4}};   // les instants, depuis le début de la scène

const SCENES: Scene[] = [
  {name: 'internal', dur: T.internal.dur, chip: '1 · Note interne',
   zoom: [{at: T.internal.tool + 0.9, ...FOCUS.table}, drift(FOCUS.table, T.internal.still, T.internal.dur)],
   spots: [{from: T.internal.still, to: 12.7, rects: TARGETS.checks.map(spot), outline: INK.draft}],
   beats: [
     {from: 0.3, to: 3.7, text: 'Outil bleu : « Note interne »', dot: INK.draft},
     {from: 3.8, to: 7.2, text: 'Cochez les lignes vérifiées', dot: INK.draft},
     {from: T.internal.still, to: 12.7, text: 'Le bleu reste en interne, jamais envoyé', dot: INK.draft},
   ],
   acts: [T.internal.tool, ...T.internal.checks]},          // les gestes : il y a à regarder, même sans encart
];
export const TIMELINE = assertTimeline(buildTimeline(SCENES), {budget: KIND, cards: CARDS, music: MUSIC});
export const PLAN: FeaturePlan = {fps: FPS, output: OUTPUT, budget: KIND, cards: CARDS, hook: HOOK, end: END, music: MUSIC, stage: STAGE, timeline: TIMELINE};
const S = TIMELINE.starts;
export const EVENTS: ScreenEvents = {toolCheckAt: S.internal + T.internal.tool, checksAt: T.internal.checks.map((at) => S.internal + at), …};
export const CURSOR = assertCursor([{t: 0, ...onScreen({x: 1300, y: 620})}, …]);
```

```tsx
// video.tsx — rien d'autre
export const config: VideoConfig = {id: 'ma-demo', durationInSeconds: durationOf(PLAN), fps: PLAN.fps, ...PLAN.output};
const Screens: React.FC = () => (<><ArcControlScreen events={EVENTS} /><Cursor steps={CURSOR} size={30} /></>);
export const Video: React.FC = () => <FeatureVideo plan={PLAN} screen={<Screens />} />;
```

Les instants d'une scène (`T`) servent aux trois : au montage (encarts, cadrages,
spotlights, relatifs à la scène), au lint (`acts` — les gestes, ce qui distingue « on
regarde » d'un temps mort) et à l'écran (`EVENTS`, absolus). **On les lit côte à
côte** : si un geste tombe pendant qu'on lit un encart, c'est là que ça se voit.

### On lit, PUIS on regarde — jamais les deux en même temps

C'est la règle qui commande tout le rythme, et elle vient d'un spectateur : « je ne
peux pas lire et en même temps regarder les animations ». Chaque étape se monte en
trois temps :
1. **l'encart, écran immobile** — la phrase qui annonce le geste, le temps de la lire
   (`readingTime` : 14 caractères par seconde + 1,2 s) ; le curseur peut se placer,
   rien d'autre ne bouge ;
2. **le geste** — l'encart est lu, on regarde la coche se poser, le trait se tirer ;
3. **l'arrêt sur image encadré** — un spotlight sur ce qui vient d'apparaître, une
   dérive de caméra de 4 % pour que l'image vive, et la phrase qui dit ce que ça change.

Un geste ne démarre jamais dans les deux premières secondes d'un encart. Une étape fait
10 à 16 s ; cinq étapes, une ouverture de 8 s et une carte de fin de 5 s font 75 s. Pour
tenir : **un seul cas par étape** (rejouer la feature sur un second produit ne prouve
rien de plus), pas de sixième étape. Ce qu'on ne fait pas pour tenir : raccourcir les
encarts sous `readingTime`, supprimer les arrêts sur image — la vidéo de 48 s qui l'a
fait n'a « rien laissé voir ».

### La caméra

`<Camera>` cadre la zone active dans la fenêtre : une suite de cadrages, chacun atteint à
un instant, rejoint **directement** depuis le précédent en 0,7 s amorties. `STAGE.zoomOn(x, y, scale)`
vise un point **en pixels de l'écran** (`STAGE.focusOn(rect, scale)` le centre d'une
zone) et borne le centre pour que l'écran couvre toujours la fenêtre ; `FOCUS` nomme
les cadrages, un par zone visée. Deux mouvements ne se recouvrent jamais — un cadrage
ne démarre pas avant que le précédent soit atteint — sinon la caméra saute, et le lint
le refuse.

> ⚠️ **Jamais de retour par le plan large entre deux cadrages**, et **jamais la caméra
> qui suit un détour du curseur** (aller chercher un outil, revenir) : le curseur sort
> du cadre, la caméra reste posée. Un mouvement de caméra doit montrer quelque chose
> de nouveau.
>
> **Une dérive lente vaut mieux qu'un arrêt sur image mort** : sur un arrêt de 3 s ou
> plus, une poussée de 4 % sur toute sa durée (`drift(FOCUS.x, from, until)`, de
> `src/montage`) garde l'image vivante — et `npm run qa` ne la compte pas comme figée.
> Une dérive est marquée `drift: true` : ce n'est pas un mouvement à regarder, le lint
> ne la compte pas pour ça — un arrêt en dérive sans encart ni spotlight reste un temps mort.
>
> **Un spotlight seulement là où quelque chose apparaît.** Encadrer une zone vide pour
> dire qu'il n'y a rien, c'est demander au spectateur de regarder rien : une absence se
> dit par la phrase seule.

Le plan large : une seule fois, à l'ouverture, le temps de lire la promesse (≈ 4 s) —
une dérive de 1 à 1,06 (`{at: 4.2, ease: 4.2, drift: true, ...zoomOn(906, 540, 1.06)}`,
centrée pour ne rien rogner : elle garde le bord gauche de l'écran), puis on cadre.
`assertTimeline` refuse un plan large de plus de 6 s d'affilée, ou de plus de 3 s sans
encart à lire ; une dérive entre deux plans larges reste un plan large.

### Le cadre bien rempli

L'écran reconstitué **est** la capture (`SCREEN`, 16:9) : `STAGE = stageFor(SCREEN, OUTPUT)`
(`src/montage/stage.ts`) pose la plus grande fenêtre qui tienne entre la bande des
encarts et la zone sûre du bas — 1438×809 pour du 16:9 (`STAGE.win`) — et donne tout ce
qu'il faut pour viser dedans : `zoomOn`, `focusOn` (un cadrage), `spot` (un rectangle en
fraction de l'écran, pour un spotlight ou un halo), `onScreen`, `centerOf` (un point
pour le curseur). `BAND` (`src/montage/framing.ts`) est la bande au-dessus de la
fenêtre : l'encart sur la première ligne, la puce sur la seconde (`STAGE.chipPosition`).
Rien ne se pose jamais sur l'écran. Un seul rectangle dans tout le projet : `Rect`
(`{x, y, width, height}`), de `src/montage`.

**Une déclinaison est une autre vidéo.** Un carré ou un vertical ne se déduit pas d'un
16:9 : on recompose l'écran (`SCREEN` 1080×1080 ou 1080×1920, un autre `layout.ts`) et
on refait les cadrages. On copie le dossier (`videos/<slug>-carre/`, `id` et `OUTPUT`
changés) et on réutilise le même `public/<slug>/`.

### Le lint

**`assertTimeline` est le relecteur qui ne connaît pas la feature.** Il refuse le
montage — le studio affiche l'erreur, le rendu ne démarre pas — dès que :
- la vidéo dépasse le budget de son genre (il donne la durée de chaque étape) ;
- un encart part avant `readingTime(texte)`, ou dépasse 52 caractères ;
- deux encarts se chevauchent, voisins ou non (ils s'écriraient l'un sur l'autre) —
  c'est presque toujours un encart qui déborde sur la scène suivante ;
- deux mouvements de caméra se recouvrent : un cadrage démarre avant que le précédent
  soit atteint, la caméra sauterait ;
- un plan large (échelle < 1,15) dure plus de 6 s d'affilée, ou plus de 3 s sans encart ;
- un temps mort : plus de 1,5 s sans rien à lire ni à regarder — ni encart, ni
  spotlight, ni geste déclaré (`acts`), ni mouvement de caméra (une dérive n'en est pas un).

`assertCursor` (`src/montage/cursor.ts`) refuse de même un chemin de curseur qui revient
en arrière ou sort de l'écran.

Pour voir la vidéo malgré tout pendant qu'on itère : `console.warn(lintTimeline(…))`, et
remettre `assertTimeline` avant de livrer. **On ne relève pas un seuil pour faire passer
un montage : on le coupe.** Vérifier le plan sans rendre, en quelques secondes :
`npm run plan -- ma-demo` — la durée contre le budget, le début de chaque scène, les
compteurs, et le vrai message si le plan est refusé.

### Les temps morts

En motion, ils ne viennent pas d'une prise — ils viennent du plan : une scène où rien
n'apparaît et où rien ne se lit. Un **arrêt sur image n'est pas un temps mort** tant
qu'on y lit quelque chose (encart + spotlight), et un geste n'en est pas un non plus —
à condition de le déclarer (`acts`) : le lint ne voit pas l'écran, il ne voit que le
plan ; un chargement, une page blanche, un
« Préparation du message… » n'existent pas en motion — on **ne les simule jamais**, la
page suivante apparaît (fondu de 0,4 s). `npm run qa` mesure sur le rendu : image noire,
image blanche, écran figé de plus de 4 s.

### La musique

**La musique est composée pour la vidéo**, sur son montage — pas choisie dans un
catalogue. Chaque scène du plan devient une tranche du morceau, à la milliseconde,
cartes comprises : la musique change quand la vidéo change, et finit quand elle finit.
Elle se compose **une fois le montage arrêté** (`npm run plan` passe), jamais avant.

```bash
node <STUDIO>/video-tracker/cli.mjs music demo <slug> --init   # l'intention → videos/<slug>/music.json
#   … y écrire une ligne par tranche, en anglais
node <STUDIO>/video-tracker/cli.mjs music demo <slug>          # compose, met à −18 LUFS, imprime la ligne pour plan.ts
```

`music.json` est le seul texte à écrire : `styles` (l'ambiance d'ensemble), `avoid`, et
une ligne par scène — ce que la musique fait à ce moment-là, pas ce que l'écran montre
(« the pulse settles in », « warmer, held, the motif resolving »). Les **durées ne s'y
écrivent pas** : elles sont relues du plan à chaque composition, donc un montage qui
bouge donne une musique qui suit. `--dry` montre le découpage sans rien dépenser.

Puis dans `plan.ts` : `export const MUSIC: MusicCue = {file: '<slug>/music/piste-1.mp3', duration: 83};`
La commande imprime la ligne exacte. `render` refuse une **finale** dont le plan ignore
la dernière piste composée : c'est le garde-fou contre la musique qu'on régénère et
qu'on oublie de poser.

**Quand l'utilisateur en redemande une autre** (événement `music` dans le flux) : lire
son commentaire (`cli read`), le traduire dans `music.json` — c'est un réglage
d'ambiance, pas un nouveau brief — recomposer, reposer la ligne dans `plan.ts`, et rendre
un brouillon. La musique se juge dans la vidéo.

`<FeatureVideo>` la pose à la racine, hors de toute `<Sequence>`, et `<Music>` fait le
reste : fondu d'entrée d'une seconde sous la carte-titre, fondu de sortie qui **s'achève
sur le dernier frame** (jamais une coupe sèche sur la carte de fin). `level` reste à 1 —
on ne monte jamais la musique, on baisse ce qui la gêne.

**Si la case du brief est décochée** : pas de `MUSIC` dans `PLAN` du tout. `render`
coupe alors le son et `npm run qa` attend un rendu muet.

**En dépannage** — pas de clé `ELEVENLABS_API_KEY`, pas de réseau — le socle garde trois
ambiances dans `public/brand/music/` (`src/audio/tracks.ts`), au même niveau :

| Clé | Ambiance | Pour |
|---|---|---|
| `corporate-upbeat` | confiant, lumineux, pro | une fonctionnalité — **le défaut** ; assez longue (3 min) pour un changelog |
| `tech-innovation` | moderne, électronique, optimiste | un changelog, une release |
| `minimal` | calme, épuré, posé | un tutoriel, un pas-à-pas — on lit beaucoup |

`export const MUSIC: MusicCue = {track: 'minimal'};` — et le dire à l'utilisateur : la
piste boucle et ne suit pas le montage, c'est un pis-aller. Ajouter une piste au
catalogue est une modification du socle (fichiers suivis par git) : **jamais pendant une
vidéo** (section 1).

---

## Les images de contexte — avec le premier brouillon

La vidéo ne part jamais seule : **trois propositions d'image**, chacune composée dans
**trois formats** (LinkedIn 1200 × 630, mobile 1080 × 1920, miniature YouTube 1280 × 720),
soit neuf fichiers. Elles se font **en même temps que le premier brouillon**, pas à la fin.

Elles s'écrivent dans `videos/<slug>/social.tsx`, comme le montage s'écrit dans `plan.ts` :

```ts
import {SocialFrame, type SocialImageProps, type SocialProposition} from '../../src/social';

const Promesse: React.FC<SocialImageProps> = ({format}) => (
  <SocialFrame format={format}>…</SocialFrame>
);

export const SOCIAL: SocialProposition[] = [
  {key: 'a', title: 'La promesse', note: 'Le titre en grand — celle qui ouvre un post.', Image: Promesse},
  …
];
```

```bash
node <STUDIO>/video-tracker/cli.mjs images demo <slug>   # rend les neuf et les met dans la page
```

Ce qui compte :

- **Trois propositions vraiment différentes**, pas trois nuances : la phrase du brief en
  grand, l'étendue (ce que la vidéo couvre), un écran en gros plan. Chacune porte un
  `title` et une `note` — c'est ce qui aide l'utilisateur à choisir.
- **Chaque format est recomposé, jamais recadré.** `format` dit lequel on dessine : la
  miniature YouTube est lue à 210 px de large dans un fil (moins de mots, plus gros,
  quatre pilules au lieu de huit), le vertical redit le propos de haut en bas.
- **Les mêmes briques que la vidéo** : `src/brand` pour l'habillage, `src/erp` pour les
  écrans reconstitués. Jamais une capture, jamais une image générée.
- Rien ne touche le bord : un fil rogne les bords.

**Quand l'utilisateur en redemande d'autres** (événement `images`) : lire son commentaire
(`cli read`), reprendre `social.tsx`, relancer `cli images`. La série précédente reste dans
la page pour comparer.

## Les publications — au même clic que la finale

Le clic sur « rendre la version finale en 4K » demande **deux choses** : le rendu 4K, et
cinq posts LinkedIn plus cinq contenus YouTube. On rend d'abord, on écrit ensuite.

```bash
node <STUDIO>/video-tracker/cli.mjs publications demo <slug> --init   # le squelette
#   … remplir videos/<slug>/publications.json
node <STUDIO>/video-tracker/cli.mjs publications demo <slug>          # le valide et le publie
```

Chaque entrée : `angle` (la pilule : « Le lancement », « Le cas client »), `title`
(YouTube), `body`, `tags`, `media` (`{"kind":"video"}`, `{"kind":"image","key":"a","format":"youtube"}`
ou `null`), `note` (ce qui aide à décider : « une semaine après »).

Ce qui compte :

- **Cinq angles différents par réseau**, pas cinq reformulations. Côté YouTube, une seule
  vidéo est mise en ligne : son emballage, une variante de titre et de miniature à tester,
  et des posts de l'onglet Communauté qui reprennent les images.
- **Les mots de l'utilisateur et de l'ERP**, le vouvoiement, la voix du brief. Pas de jargon
  qu'il n'emploie pas.
- **On n'invente aucun fait** — témoignage, chiffre, nom de client, lien : on laisse
  `[UN CROCHET EN MAJUSCULES]` et on le dit dans la `note`.
- Les repères de temps (`00:46`) et les chapitres viennent du `plan.ts`, pas d'une
  relecture à l'oreille.

**Quand l'utilisateur en redemande d'autres** (événement `publications`) : reprendre
`publications.json` et republier. Ni la vidéo ni les images ne bougent.

## 6. Rendre, puis contrôler

**Itérer en draft**, passer en pleine qualité une seule fois à la fin :

```bash
cd <STUDIO>/video-demo
npm run draft -- ma-demo videos/ma-demo/out/draft.mp4     # rapide, jetable
npm run final -- ma-demo videos/ma-demo/out/final.mp4     # --image-format=png --crf=15

# étiqueter BT.709 sans réencoder — Remotion sort "unknown"
ffmpeg -y -i videos/ma-demo/out/final.mp4 -c copy \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -movflags +faststart videos/ma-demo/out/final_web.mp4
```

**Relire le brouillon image par image, à chaque itération** — c'est là qu'on voit un
champ coupé par le cadrage, un texte de trop dans l'en-tête d'un PDF, un curseur posé
sur ce qu'il faut lire :

```bash
ffmpeg -i videos/ma-demo/out/draft.mp4 -vf "fps=0.5,scale=480:-1,tile=6x5" /tmp/sheet-%d.png   # une planche par minute
ffmpeg -ss 26 -i videos/ma-demo/out/draft.mp4 -frames:v 1 /tmp/t26.png                        # un plan précis, puis Read
```

**Puis le contrôle du rendu, avant de livrer** :

```bash
npm run qa -- ma-demo final          # ou draft, final_web — le plafond vient du plan (BUDGET.<genre>.max), --max=… le force
```

Il lit le plan (`npm run plan -- ma-demo --json`) et vérifie que le rendu dure ce que le
plan dit et tient sous le budget, cherche les images noires et blanches, les écrans
figés de plus de 4 s, contrôle la musique (présente, entre −22 et −14 LUFS, finie en
fondu), et sort **une planche-contact par tranche de 16 s** dans `videos/ma-demo/out/qa/` :
les lire une par une. Il sort en erreur tant qu'un
point n'est pas repris ou justifié (une carte de fin figée 4 s est normale).

### Pièges de rendu (tous rencontrés pour de vrai)

- **Ne jamais piper la sortie dans `head`** : la fermeture du tube tue le rendu en
  cours. Rediriger vers un fichier : `npm run final -- … > out/final.log 2>&1`.
- **« Failed to fetch … disk space is low »** = c'est vraiment le disque. Un rendu en
  PNG écrit des Go de frames temporaires. `df -h /` **avant** de lancer.
- **`--concurrency` n'aide pas.** Ce qui aide : fermer Chrome/Slack avant un rendu lourd.
- **Une vidéo qui n'apparaît pas dans le studio** : `videos/<slug>/video.tsx` n'exporte
  pas `config` et `Video`, ou le fichier n'est pas nommé `video.tsx`.
- **« Composition id can only contain a-z, A-Z, 0-9 and - »** : la vidéo a été copiée à
  la main sans remplacer `_video_` dans `video.tsx` — `npm run new -- <slug>` le fait.
- **`Cannot access 'config' before initialization`** ne peut plus arriver : les vidéos
  sont chargées hors du rendu React (`compositions.tsx`), et un plan refusé lève son
  vrai message, dans sa seule composition. Si vous le voyez, c'est que quelqu'un a
  remis `videos(key)` dans le rendu.
- **Une vidéo « refusée » dans le studio** : ouvrir la composition, le message dit quoi
  (montage, curseur, fenêtre) et à quelle seconde ; `npm run plan -- <slug>` le donne
  sans le studio.
- **Un rendu lancé depuis le mauvais dossier** : `npm run …` remonte jusqu'au
  `package.json` de `video-demo/`, mais les chemins de sortie, eux, sont relatifs au
  dossier courant — toujours `cd video-demo` d'abord.

---

## 7. Livrer

Le rendu final vit dans `videos/<slug>/out/`, **que git ignore**. Le copier là où il
doit survivre (Bureau, Drive, ticket) avant tout `git clean`. Ne jamais proposer de
committer le fichier. Les références (`raw/`) restent avec la vidéo : elles servent à la
réédition.

---

## 8. Checklist avant de livrer

- [ ] La vidéo vit dans `video-demo/videos/<slug>/` — aucun projet Remotion créé à côté, **aucune capture montée**.
- [ ] `git status` : aucun fichier suivi modifié — tout ce que la vidéo a demandé (écrans, animations, médias) vit dans `videos/<slug>/` et `public/<slug>/`.
- [ ] Les écrans reconstituent l'ERP tel qu'il existe : mots des `translations.ts`, couleurs et tailles des `constants.ts`, structure des références.
- [ ] Le design de l'ERP vient de `src/erp/` (Mulish, palette) ; l'habillage, du kit — jamais mélangés.
- [ ] Données inventées, anonymes, plausibles ; le document réel est caviardé (`search_for` vide) avant rasterisation.
- [ ] Une fonctionnalité, un genre, un budget : `assertTimeline` passe sans qu'aucun seuil ait bougé (`npm run plan`), et chaque geste est déclaré (`acts`).
- [ ] Chaque étape lit PUIS montre : aucun geste ne démarre pendant les deux premières secondes d'un encart, et chaque preuve finit sur un arrêt encadré.
- [ ] L'accroche : le titre est la promesse en « vous » ; la ligne se lit sans réfléchir, ou elle n'y est pas.
- [ ] Le message principal est compris **sans le son** ; la fermeture énonce un gain, sans chiffre inventé.
- [ ] La musique demandée par le brief est composée sur CE montage, déclarée dans `MUSIC`, et c'est la dernière piste ; elle s'éteint avec le dernier frame. Sans musique demandée : pas de `MUSIC`, rendu muet.
- [ ] Les neuf images de contexte sont rendues (`cli images`) et recomposées par format, pas recadrées.
- [ ] Les dix publications sont publiées (`cli publications`) : cinq angles par réseau, aucun fait inventé.
- [ ] `npm run lint` et `npm run typecheck` passent ; aucun hexadécimal hors de `palette.ts`, `theme.ts` et du `ink.ts` de la vidéo.
- [ ] Les encarts reprennent les mots de l'ERP, vouvoient, écrivent « All Manager », une idée par phrase, 52 px, ≤ 52 caractères.
- [ ] Chaque action importante est zoomée et lisible ; la caméra ne repasse jamais par le plan large, ne suit pas le curseur, ne dézoome pas avant la fin ; les spotlights n'encadrent que ce qui apparaît.
- [ ] Le curseur est dans l'écran, se place pendant la lecture, clique après, s'écarte de ce qui apparaît.
- [ ] Aucun chargement simulé, aucun écran vide ; les écrans qui se succèdent se fondent (navigation) ou se coupent (nouvel onglet).
- [ ] Le brouillon a été relu image par image ; `npm run qa` passe, et les planches-contact ont été relues.
- [ ] Chaque commentaire de la page de suivi est acquitté (`cli resolve … --reply`) ; la page est en « finale ».
- [ ] Aucun mouvement en CSS `transition`/`animation` — tout via `useCurrentFrame()`.
- [ ] Fichier étiqueté BT.709, `+faststart` ; rendu final copié hors du dépôt.
