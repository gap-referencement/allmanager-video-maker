---
name: video-marketing
description: Créer ou reprendre une vidéo MARKETING All Manager (promotionnelle, motion design, musique composée pour elle, dans la charte du site) dans le socle Remotion partagé `video-marketing/` du studio vidéo All Manager (dépôt `allmanager-video-maker`) — les écrans sont reconstitués en React d'après le code du front, jamais une capture montée. Couvre la page de suivi (brief, brouillons, commentaires, validation), le budget de durée déduit du nombre d'idées, les chapitres, la mise en avant de composants choisis, les assets hors ERP, le rendu et le contrôle. À utiliser dès que l'utilisateur dit "vidéo marketing", "vidéo promo", "vidéo promotionnelle", "spot", "une vidéo pour le site", "présentation All Manager", "reprendre la vidéo promo", ou "/video-marketing".
---

# Skill : vidéo marketing All Manager (Remotion, motion design)

Runbook d'une vidéo **marketing** All Manager : une vidéo promotionnelle en motion
design, **sans voix**, dans la charte du site. Le socle est `video-marketing/` à la
racine du studio — **jamais un nouveau projet Remotion**, et jamais le socle des démos
(`video-demo/`, skill `/video-demo`) qui, lui, montre une fonctionnalité pas à pas, avec
ses encarts et son curseur.

Un sujet peut arriver en argument (`/video-marketing les nouveautés 2026`) ou dans la
phrase de l'utilisateur. Il est **facultatif et ne sert qu'à s'y retrouver** : **on ne
demande rien dans la conversation** — pas de sujet, pas de nom de dossier, pas de
format. On ouvre le suivi et on donne le lien (section « Le suivi ») ; le reste,
l'utilisateur le remplit dans la page. On commence avec ce qu'on a.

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

## 0. D'abord : le miroir du code de l'ERP est à jour

**Aussitôt `<STUDIO>` connu, avant de lire ou de toucher quoi que ce soit** — et à refaire
à chaque reprise de la vidéo et avant chaque rendu livré :

```bash
cd <STUDIO>
npm run erp:sync   # erp-source/ = le code de l'ERP en lecture seule, remis sur origin/main
```

- Les écrans sont reconstitués d'après le code du front (`erp-source/clients/`) : un
  miroir en retard, ce sont des libellés, des couleurs et des écrans périmés dans la vidéo.
- **`erp-source/` ne se modifie jamais** : on y lit, rien d'autre. Il est ignoré par git
  et aucun rendu n'en dépend.
- La commande échoue (aucun accès enregistré — `npm run erp:login` — ou réseau) → le dire à
  l'utilisateur plutôt que de reconstituer un écran de mémoire ; `npm run erp:sync --
  --from-local` dépanne depuis un clone local de l'ERP, s'il y en a un.

## Le suivi — la page où l'utilisateur brief, relit et valide

Une vidéo se pilote depuis une page locale (`video-tracker/`, à la racine du dépôt) :
c'est là que l'utilisateur répond aux questions, dépose captures, médias et liens, relit
chaque brouillon, commente et valide. **On ne pose pas les questions dans la
conversation, on ne demande pas un avis sur un brouillon dans la conversation** : tout
passe par la page, et chaque demande de l'utilisateur arrive ici comme un événement.

**La première réponse de la commande est un lien, rien d'autre.** Celui ou celle qui
demande une vidéo vient du marketing : le vocabulaire du dépôt (slug, dossier, socle,
Remotion, branche) ne doit jamais apparaître dans la conversation, et on ne lui fait
choisir aucun identifiant — le dossier est tiré au sort (`2026-08-27-cb2b`).

**Dès que le brief arrive, le dossier prend le nom du sujet** (`controle-des-arc`) :
le suivi renomme `videos/` et son jumeau `public/`, réécrit l'id de composition dans
`video.tsx` et les chemins dans `assets.ts`, redirige la page ouverte, et l'annonce
dans le flux d'événements. **Utiliser le nouveau nom dans toutes les commandes
suivantes** — l'ancien continue de résoudre, mais le lien à donner est le nouveau.

1. Ouvrir le suivi — **sans argument** : le dossier est tiré au sort, la vidéo est créée
   depuis le template, le serveur démarre et la page s'ouvre dans le navigateur.
   ```bash
   node video-tracker/cli.mjs start marketing
   ```
   La commande imprime le lien (`http://localhost:4800/marketing/<dossier>`) : c'est
   **ce lien, tel quel**, qu'on donne dans la conversation.

   **Reprendre une vidéo existante** — « je veux retravailler celle-ci », avec ou sans
   son chemin, qu'elle ait été faite avec le suivi ou bien avant lui :
   ```bash
   node video-tracker/cli.mjs start video-marketing/videos/presentation-2025
   ```
   `start` accepte le **chemin du dossier de la vidéo** aussi bien qu'un genre. Il
   reprend les rendus déjà sur le disque (`out/*.mp4`) comme brouillons et version
   finale, remet les chapitres du `plan.ts` courant sur leur timeline, et **ouvre la
   page directement en relecture** : la vidéo est là, prête à être commentée. Si on ne
   sait pas de quelle vidéo il s'agit, `… cli.mjs list` donne le titre et le lien de
   chacune. Ne jamais repartir d'un brief vide sur une vidéo qui existe.
2. Armer l'écoute avec l'outil **Monitor** (`persistent: true`, description
   `tracker marketing/<dossier>`), commande :
   ```
   node video-tracker/cli.mjs events marketing <dossier>
   ```
   Puis **donner le lien** en une phrase — « Votre vidéo se prépare ici : <lien> —
   répondez aux quelques questions et cliquez sur Envoyer » — et **s'arrêter là**.
   Rien ne se fabrique avant un événement.
3. Chaque événement arrive dans la conversation comme une ligne `⚡`. Toujours commencer
   par lire ce que la page contient (cela acquitte la demande et le dit à l'utilisateur) :
   ```bash
   node video-tracker/cli.mjs read marketing <dossier>
   ```
   **Le brief est volontairement court** — le sujet, ce qu'il faut présenter (une idée
   par ligne), où ce sera publié. Le reste **ne se demande pas, il se déduit** :
   - la **durée** vient du nombre d'idées — 1 ou 2 → `spot`, 3 à 6 → `presentation`,
     7 et plus → `showcase` ; s'il en faut plus que le budget n'en permet, on coupe des
     idées et on le dit, on ne relève jamais un seuil ;
   - les **écrans de l'ERP** à reconstituer, c'est à nous de les trouver : une idée du
     brief → l'écran qui la montre, cherché dans le front (`erp-source/clients/apps/erp/src/features/…`)
     et dans les captures fournies ;
   - le **format** vient de « où allez-vous la publier » (`publish`) : `landscape`,
     `square` ou `portrait` ;
   - ce qu'il faut **mettre en avant**, c'est ce que le brief signale entre parenthèses
     (« nouveau module », « nouveau planning ») et ce qui porte l'idée à l'écran.

   Puis les liens (une vidéo YouTube / Loom / Vimeo est
   rapatriée dans `raw/` par yt-dlp) ; les médias (`raw/` = référence à regarder,
   `public/<slug>/` = à intégrer dans la vidéo, déjà à sa place pour `assets.ts`) ; les
   commentaires ouverts — chacun avec son id, son temps dans le rendu, **le chapitre et le
   temps local** (ceux de `plan.ts`) et le repère posé sur l'image.
   - `⚡ brief envoyé` → fabriquer la vidéo (sections 1 à 5) en narrant chaque étape pour
     le loader de la page — `node video-tracker/cli.mjs status marketing <dossier> "Reconstitution de l'écran des commandes…"` —
     puis rendre : `node video-tracker/cli.mjs render marketing <dossier> draft`.
   - `⚡ commentaires à traiter` → corriger chacun, l'acquitter en disant ce qui a été
     fait — `node video-tracker/cli.mjs resolve marketing <dossier> <id> --reply="pilule déplacée sous le tableau"` —
     puis `render … draft`. Un commentaire qu'on ne suit pas s'acquitte aussi, en disant pourquoi.
   - `⚡ rendu final demandé` → `node video-tracker/cli.mjs render marketing <dossier> final`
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

## 1. Les règles

- **Le dossier de la vidéo, et rien d'autre.** Pendant `/video-marketing`, on n'écrit
  que dans ce que `npm run new` a créé pour la vidéo : `videos/<slug>/` et
  `public/<slug>/` — deux dossiers que git ignore. **Aucun fichier suivi par git n'est
  modifié** : ni `src/`, ni `template/`, ni `scripts/`, ni `public/brand/`, ni
  `package.json`, ni le miroir du code de l'ERP (`erp-source/`, en lecture seule). Une
  animation, une transition, une brique
  d'habillage qui manque se crée **dans le dossier de la vidéo** (`videos/<slug>/anim/`)
  et ne sert qu'à cette vidéo — jamais dans `src/`, même si elle profiterait à toutes.
  Si le socle semble devoir changer (une brique, un seuil, une couleur), le dire à
  l'utilisateur et continuer avec ce que le dossier de la vidéo permet : modifier le
  socle est une autre tâche, demandée explicitement, hors vidéo. Avant de livrer,
  `git status` ne montre aucun fichier suivi modifié.
- **Tout est motion design.** Les écrans de l'ERP sont reconstitués en React
  (`videos/<slug>/erp/`, `mobile/`) à partir de références (captures, vidéo, code du
  front) ; on ne monte jamais une capture. Les écrans restent propres à chaque vidéo
  (l'ERP évolue, on refait l'écran) ; on n'en mutualise aucun dans `src/`.
- **Deux design systems, jamais mélangés.** L'habillage (fond, titres, pilules, listes,
  fenêtre, téléphone) est celui du **site** — `src/brand/` ; l'ERP montré est le
  **produit tel qu'il existe** — `src/erp/`. Le détail des deux chartes est dans
  `video-marketing/README.md` ; ce qui compte ici, c'est qu'on ne les mélange pas et
  qu'aucune couleur ne s'écrit en dur : `npm run lint` refuse un hexadécimal, un
  `rgba()`, un `Math.random()`, un `Date.now()`, une `transition` CSS et un import
  croisé `erp` ↔ `brand`. Les couleurs propres à une page vont dans le `ink.ts` de sa vidéo.
- **Jamais de voix, et le message se comprend sans le son** : un titre par chapitre, ses
  mots forts en gras. La musique, quand la case du brief la demande, est **composée pour
  la vidéo** sur son montage (section « La musique ») ; sans elle, `npm run qa` attend un
  rendu muet.
- **Le wording du kit** : vouvoyer, « All Manager » avec ses majuscules, les mots du
  métier (devis, commande, ARC, planning, pose, chantier, SAV), jamais un chiffre, un
  client, un témoignage inventés. Les mots de l'UI viennent des `translations.ts` du front.
- **Déterministe** : jamais `Math.random()` ni `Date.now()` ; tout mouvement dérive de
  `useCurrentFrame()` (jamais `transition`/`animation` CSS). Pour une trame dessinée
  (carte, QR code), `hash01()` de `src/animation`.
- **Un contournement qui se répète est un bug du socle.** La règle « on n'écrit que dans
  le dossier de la vidéo » tient tant qu'il s'agit d'une envie ; si le **même**
  contournement apparaît dans une deuxième vidéo, ce n'est plus une envie, c'est un
  défaut de `src/` : le dire à l'utilisateur et le proposer comme tâche à part — ne
  jamais le recopier une troisième fois.

## 2. Créer la vidéo

```bash
cd <STUDIO>/video-marketing
npm run new -- <slug>          # copie template/_video_ → videos/<slug>/, crée public/<slug>/
npm run studio                 # la vidéo est dans la liste, à côté de la composition « squelette »
npm run prune                  # les dossiers abandonnés au squelette (--yes pour supprimer)
```

```
videos/<slug>/
  plan.ts          les chapitres : titres, pilules, listes, mises en avant, gestes ; EVENTS, curseurs
  video.tsx        chapitre → composant
  chapters/        ce que chaque chapitre montre : appareils, écrans, curseur, mouvements
  erp/             les écrans web reconstitués : layout.ts (SCREEN 1600×1000, zones), events.ts, <Page>Screen.tsx, data.ts
  mobile/          (au besoin) les écrans de l'app : layout.ts (390×844), events.ts, <Page>Screen.tsx
  anim/            (au besoin) les animations propres à cette vidéo — jamais dans src/
  assets.ts        les médias hors ERP (manifeste) — fichiers dans public/<slug>/ ou public/assets/
  raw/ frames/     les références — jamais dans la vidéo
  out/             les rendus (ignorés)
```

## 3. Le montage : des chapitres

`plan.ts` n'est que des données (`src/montage`). Un chapitre :

```ts
{name: 'anomalies', dur: 7, tone: 'light',
 enter: {kind: 'slide', side: 'bottom'}, exit: {kind: 'slide', side: 'left'},
 headlines: [{from: 0.3, to: 6.6, text: 'Soyez **ALERTÉ** en temps réel des anomalies\net **ANTICIPEZ** les problèmes'}],
 callouts: [{from: 3.2, to: 6.5, text: 'Retards de livraison', icon: 'clock', x: 1460, y: 470}],
 checklists: [{from: 1.9, to: 6, x: 300, y: 490, items: [{label: 'Poses', at: 1.9}, …]}],
 iconLists: [{from: 5.4, to: 10, x: 1300, y: 380, items: [{label: '…', icon: 'network', at: 5.4}]}],
 focus: [{from: 3.2, to: 6.4, only: ['status-icons', 'orders-table'], mode: 'dim'}],
 zoom: [{at: 2, ...stage.focusOn(ORDERS.table, 1.4)}],
 acts: [1.0, 2.6]}
```

- **Tout est compté depuis le début du chapitre — et le reste.** `buildTimeline` ramène
  à l'horloge de la vidéo ce qui est rendu à sa racine (titres, pilules, listes, tons) ;
  ce qui vit dans la Sequence du chapitre garde ses secondes **locales** et se lit tel
  quel : les mises en avant (`focus`), la caméra (`zoom`), les `EVENTS` de l'écran, le
  curseur. Ne jamais ajouter `timeline.starts[...]` à l'un de ceux-là.
- `**mots forts**` : gras dans un titre. Titre centré en haut (deux lignes), ou sur le
  côté d'un appareil (`align: 'left' | 'right'`, `x`, `y`, trois lignes).
- **Le lint** (`assertTimeline`) refuse : plus long que le budget (`BUDGET.spot` 45 s,
  `presentation` 120 s, `showcase` 180 s) ; un titre affiché moins que
  `readingTime` (30 c/s + 0,5 s, jamais moins de 1,4 s) ou de plus de 100 caractères ; deux titres en même
  temps ; une pilule de plus de 40 caractères ou de moins de 1,5 s ; un chapitre de
  moins de 2 s ou de plus de 24 s ; un temps mort de plus de 1,5 s sans rien à lire ni à
  regarder — un titre, une pilule qui arrive, une coche, un geste (`acts`), une mise en
  avant, un appareil qui entre ou sort, un mouvement de caméra ; ce qu'un composant
  dessine lui-même se déclare en `reads`. **On ne relève pas un seuil : on coupe.**
  `npm run plan -- <slug>` vérifie sans rendre.
- Les placements : `WINDOW.center/right/left/wide` (fenêtre 16:10), `PHONE.center/left/right/hero`,
  ou `windowAt`/`phoneAt` ; `stageIn(SCREEN, rect)` donne `spot`, `zoomOn`, `focusOn`,
  `onScreen`, `centerOf`, `anchor`, `beside` pour viser dans l'écran.
- **La caméra part du plan large** : une clé unique `{at: 2, ...focusOn(…)}` donne donc
  un vrai mouvement, qui s'amorce avant 2 et se pose à 2. Pour ouvrir déjà cadré, poser
  une première clé à `at: 0`.

## 4. Ce qu'un chapitre montre

Un composant par chapitre (`chapters/<Nom>.tsx`), passé à `<MarketingVideo chapters>` :

- `<BrowserWindow rect screen zoom>` : la fenêtre du site (onglet aux trois pastilles)
  qui porte un écran ERP à l'échelle ; `<Phone rect screen tilt blur>` : le téléphone
  (bleu du site, encoche), inclinable en isométrique, floutable pour un carrousel.
- **Mettre en avant seulement des composants choisis** : l'écran enveloppe ses blocs
  dans `<Part id>` ; le chapitre pose `<Focused cues={focus}>` autour — tout ce qui
  n'est pas dans `only` s'estompe ; `mode: 'lift'` soulève ce qui reste.
  `<Lift at settle>` fait sortir un élément de la page ; `<Sweep>` balaie une zone.
- `<Cursor steps variant="arrow" | "hand" | "dot">` **dans** l'écran (fractions de
  l'écran, `assertCursor`) : il se place pendant qu'on lit, clique quand c'est lu.
- L'ouverture et la signature : `<Opening title icons times>` (le réseau de
  pictogrammes autour du symbole), `<Closing icons tagline times>` (le symbole qui
  devient le logo). Les bulles liquides : `<Bubbles bubbles drops labels>`.
- **Les assets hors ERP** : déclarés dans `assets.ts` (`file`, `kind`, `note`,
  dimensions), affichés par `<Asset spec fit>`, emplacement lavande tant que le
  fichier manque. Partagés dans `public/assets/` (`SHARED_ASSETS`), propres à la vidéo
  dans `public/<slug>/`. `npm run assets -- <slug>` liste ce qui manque : le demander
  à l'utilisateur avec les dimensions attendues, ne pas l'inventer.

## 5. Reconstituer un écran

Comme pour une démo : relever la structure et les mots sur les références (captures,
vidéo découpée `ffmpeg -i raw/ref.mp4 -vf fps=2 frames/t%03d.png`), lire le code du
front (`erp-source/clients/apps/erp/src/features/…`, `erp-source/clients/apps/technician-portal/src/…`) pour
les libellés et les couleurs, écrire `layout.ts` (les zones que le plan vise —
un contrat), `events.ts`, puis l'écran avec les briques de `src/erp/ui` (`ErpScreen`,
`Tabs`, `Button`, `Checkbox`, `Radio`, `Table`, `Panel`, `PageHeader`, `Breadcrumb`,
`Search`, `StatusChip`, `Avatar`, `StatCard`) et `src/erp/mobile` (`PhoneScreen`,
`AppHeader`, `MobileButton`, `MobileCard`, `MapView`, `SignaturePad`, `QrCode`). Le
chrome d'une page (barre du haut, colonne de gauche, barre du bas de l'app) et ses
graphiques sont propres à l'écran montré : on les dessine dans la vidéo, le socle n'en
mutualise aucun. Données inventées, anonymes, plausibles. Un écran dense à 1600×1000 est
montré à ~0,7× : texte ≥ 12,5 px.

Pour plusieurs écrans à la fois, paralléliser : un agent par groupe d'écrans, avec le
contrat (`layout.ts`, `events.ts`), les références et ces règles.

## La musique — une fois le montage arrêté

Elle n'est pas choisie dans un catalogue : elle est **composée pour la vidéo**, sur son
montage. Chaque chapitre du plan devient une tranche du morceau, à la milliseconde : la
musique change quand la vidéo change, et finit quand elle finit. Elle se compose **une
fois le montage arrêté** (`npm run plan` passe), jamais avant.

```bash
node <STUDIO>/video-tracker/cli.mjs music marketing <slug> --init   # l'intention → videos/<slug>/music.json
#   … y écrire une ligne par chapitre, en anglais
node <STUDIO>/video-tracker/cli.mjs music marketing <slug>          # compose, met à −18 LUFS, imprime la ligne pour plan.ts
```

`music.json` est le seul texte à écrire : `styles` (l'ambiance d'ensemble), `avoid`, et
une ligne par chapitre — ce que la musique fait à ce moment-là, pas ce que l'écran montre
(« the pulse settles in », « warmer, held, the motif resolving »). Les **durées ne s'y
écrivent pas** : elles sont relues du plan à chaque composition, donc un montage qui bouge
donne une musique qui suit. `--dry` montre le découpage sans rien dépenser.

Puis dans `plan.ts` :

```ts
import type {MusicCue} from '../../src/audio';
export const MUSIC: MusicCue = {file: '<slug>/music/piste-1.mp3', duration: 111.5};
export const PLAN: MarketingPlan = {fps: FPS, output: OUTPUT, budget: KIND, timeline: TIMELINE, music: MUSIC};
```

`render` refuse une **finale** dont le plan ignore la dernière piste composée : c'est le
garde-fou contre la musique qu'on régénère et qu'on oublie de poser.

**Quand l'utilisateur en redemande une autre** (événement `music` dans le flux) : lire son
commentaire (`cli read`), le traduire dans `music.json` — c'est un réglage d'ambiance, pas
un nouveau brief — recomposer, reposer la ligne dans `plan.ts`, et rendre un brouillon. La
musique se juge dans la vidéo.

**Si la case du brief est décochée**, la vidéo est muette : pas de `MUSIC` dans `PLAN`,
`render` coupe le son et `npm run qa` attend un rendu muet. Sans clé
`ELEVENLABS_API_KEY`, le dire à l'utilisateur — le socle marketing n'a pas de catalogue
de repli, et une vidéo n'emprunte pas la musique d'une autre.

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
node <STUDIO>/video-tracker/cli.mjs images marketing <slug>   # rend les neuf et les met dans la page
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
node <STUDIO>/video-tracker/cli.mjs publications marketing <slug> --init   # le squelette
#   … remplir videos/<slug>/publications.json
node <STUDIO>/video-tracker/cli.mjs publications marketing <slug>          # le valide et le publie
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

Avec un suivi ouvert — le cas normal :

```bash
node video-tracker/cli.mjs render marketing <dossier> draft
node video-tracker/cli.mjs render marketing <dossier> final
npm run qa -- <slug> final
ffmpeg -y -i videos/<slug>/out/final.mp4 -c copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -movflags +faststart videos/<slug>/out/final_web.mp4
```

`npm run qa` écrit lui-même les planches-contact dans `videos/<slug>/out/qa/` : ne pas
les refaire à la main. Sans suivi ouvert seulement, les deux `cli render` se remplacent par :

```bash
npm run draft -- <slug> videos/<slug>/out/draft.mp4 > videos/<slug>/out/draft.log 2>&1
npm run final -- <slug> videos/<slug>/out/final.mp4 > videos/<slug>/out/final.log 2>&1
```

Relire le brouillon image par image (planches, puis un plan précis avec `-ss`) : un
titre qui chevauche un appareil, une pilule posée sur ce qu'il faut lire, un écran
vide, un emplacement d'asset oublié. Jamais piper un rendu dans `head`. Le rendu final
se copie hors du dépôt : `videos/` est ignoré.

## 7. Checklist avant de livrer

- [ ] Le miroir `erp-source/` a été resynchronisé (`npm run erp:sync`) au moment de livrer.
- [ ] La vidéo vit dans `video-marketing/videos/<slug>/` ; aucune capture montée ; aucune voix.
- [ ] La musique demandée par le brief est composée sur CE montage, déclarée dans `MUSIC`, et c'est la dernière piste. Sans musique demandée : pas de `MUSIC`, rendu muet.
- [ ] `git status` : aucun fichier suivi modifié — tout ce que la vidéo a demandé (écrans, animations, médias) vit dans `videos/<slug>/` et `public/<slug>/`.
- [ ] Habillage = `src/brand` (site) ; écrans = `src/erp` (produit) ; jamais mélangés ; aucun hexadécimal hors de `palette.ts`, `theme.ts`, `ink.ts`.
- [ ] `npm run plan` accepte le montage sans qu'aucun seuil ait bougé ; chaque geste est déclaré (`acts`).
- [ ] Les titres vouvoient, reprennent les mots de l'ERP, une idée par chapitre, mots forts en gras.
- [ ] Les composants mis en avant sont des `<Part id>` ; les pilules nomment ce qu'on voit.
- [ ] `npm run assets` : tout est fourni, ou la liste des manques a été donnée à l'utilisateur.
- [ ] `npm run lint`, `npm run typecheck`, `npm test` passent ; brouillon relu image par image ; `npm run qa` passe.
- [ ] Fichier étiqueté BT.709, `+faststart`, copié hors du dépôt.
- [ ] Les neuf images de contexte sont rendues (`cli images`) et recomposées par format, pas recadrées.
- [ ] Les dix publications sont publiées (`cli publications`) : cinq angles par réseau, aucun fait inventé.
- [ ] Chaque commentaire de la page est acquitté (`cli resolve … --reply`) ; la page est en « finale ».
