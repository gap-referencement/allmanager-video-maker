# video-marketing — socle Remotion des vidéos marketing All Manager

Un seul projet Remotion pour toutes les vidéos **promotionnelles** : présentation
produit, spot réseaux, vitrine. Tout est du **motion design** : les écrans de l'ERP
sont reconstitués en React et les animations sont du code. La musique, quand la vidéo
en a une, est **composée pour elle** sur son montage ; il n'y a jamais de voix.
L'habillage suit le style guide du site All Manager ; l'ERP montré reste le produit tel
qu'il existe.

Le socle est versionné ; chaque vidéo vit dans `videos/<slug>/`, que git ne voit pas.
Ce qui est donc toujours là, même sur un dépôt fraîchement cloné : le squelette
`template/_video_`, enregistré comme composition **`squelette`** — l'ouvrir dans le
studio montre ce qu'une vidéo neuve montrera, et c'est la non-régression visuelle du
socle. La vidéo de référence, elle, est `videos/presentation-2025/` (la « Présentation
All Manager 2025 » refaite dans la charte du site avec les écrans actuels) : si elle
est juste, le socle l'est — mais git ne la transporte pas.

```
video-marketing/
  src/
    remotion/       le câblage — on n'y touche jamais pour une vidéo
    brand/          les valeurs du kit et du style guide : colors/ typography/ shapes/ layout/
    erp/            le produit qu'on reconstitue : theme (ERP, MOBILE, PORTAL), ui/ (briques web), mobile/ (briques de l'app), focus (Part)
    animation/      comment ça bouge : ressorts, durées, temps de lecture, glissements, machine à écrire, pseudo-aléa déterministe
    montage/        la mécanique : chapitres, titres, pilules, listes, mises en avant, placements, caméra, curseur, lint
    components/     les briques : video/ surfaces/ text/ identity/ overlays/ focus/ motion/ transitions/ assets/ icons/
    text/           le balisage `**mots forts**`, sans React : le lint et les composants s'en servent
    assets/         le manifeste des médias venus d'ailleurs que de l'ERP
  scripts/          new-video.mjs · plan-info.mjs · assets-check.mjs · prune-videos.mjs · test.mjs · qa.mjs
  tests/            les tests du montage : chapitres, lint, caméra, curseur
  template/_video_/ le squelette d'une vidéo : plan, chapitres, écran erp/, assets
  public/brand/     logos + polices du kit — suivis
  public/erp/fonts/ Mulish — suivie
  public/assets/    les médias partagés (logos partenaires, mascotte) — à déposer, jamais versionnés
  public/<slug>/    ← ignoré : les médias d'une vidéo
  videos/<slug>/    ← ignoré : plan, chapitres, écrans, références, rendus
```

## Démarrer

```bash
cd video-marketing
npm install
npm run studio                       # aperçu live, toutes les vidéos de videos/
npm run new -- ma-video              # une vidéo depuis le template
npm run plan -- ma-video             # le montage, sans rendre : durée, chapitres, lint
npm run assets -- ma-video           # ce qui manque dans public/
npm run prune                        # les dossiers de videos/ jamais sortis du squelette (--yes pour supprimer)
npm run draft -- ma-video videos/ma-video/out/draft.mp4
npm run final -- ma-video videos/ma-video/out/final.mp4
npm run qa -- ma-video final         # durée, noir, blanc, figé, son (celui du plan) + planches-contact
npm run social -- ma-video           # les images de contexte : 3 propositions × 3 formats
```

## Les trois choses que le socle sait faire

1. **Mettre en avant seulement des composants choisis de l'ERP.** Un écran reconstitué
   découpe sa page en `<Part id>` ; un chapitre déclare `focus: [{from, to, only: ['orders-table'], mode: 'dim' | 'lift'}]`
   et tout le reste s'estompe (`Focused` + `Part`, `src/erp/focus.tsx`). Une pilule
   (`Callout`) nomme ce qu'on montre ; `Lift` soulève un élément de la page ; la
   caméra (`zoom`) cadre dans la fenêtre.
2. **Accepter des assets hors de l'ERP.** Un manifeste par vidéo (`assets.ts`) déclare
   logos, mascotte, photos, vidéos ; `<Asset spec>` les affiche depuis `public/`, et
   dessine leur emplacement tant qu'ils manquent — la vidéo se construit sans attendre.
3. **L'habillage du site.** `src/brand/` transcrit le kit v2.3 et le style guide
   (https://all-manager-ed1584.webflow.io/template-pages/style-guide) : blanc, nappe
   bleu → cyan, Plus Jakarta Sans, navy, cartes rayon 24, pilules rayon 42, ombres
   neutres, listes à coche, pictogrammes en trait. Le navy éclairé sert de second ton.

## Le montage

Un `plan.ts` décrit des **chapitres** bout à bout (`src/montage/chapters.ts`). Chaque
chapitre a une durée, un ton (`light` | `navy`), des transitions (`slide` | `fade` |
`cut` | `wipe`), et — comptés depuis son début — ses titres (`**mots forts**` en gras),
ses pilules, ses listes à coche, ses listes d'arguments, ses mises en avant, ses
gestes (`acts`). `assertTimeline` refuse un montage trop long pour son budget, un titre
qu'on n'a pas le temps de lire (30 c/s + 0,5 s, jamais moins de 1,4 s), deux titres en
même temps, un chapitre trop court ou trop long, un temps mort. `<MarketingVideo plan chapters>` assemble : le
fond qui dérive, chaque chapitre dans sa Sequence avec ses transitions, les titres et
pilules par-dessus, le cercle de transition entre les tons.

Ce qu'un chapitre montre est un composant (`chapters/<Nom>.tsx`) : il pose ses
appareils (`BrowserWindow`, `Phone`), ses écrans reconstitués (`erp/`, `mobile/`), son
curseur, ses mouvements — aux instants de `EVENTS`, en secondes **locales** au chapitre.

**Deux horloges, une règle.** Ce qui est rendu à la racine de la vidéo passe à
l'horloge de la vidéo — `buildTimeline` décale titres, pilules, listes et tons. Ce qui
vit dans la `<Sequence>` du chapitre reste en secondes **locales** — les mises en avant
(`focus`), la caméra (`zoom`), les `EVENTS` de l'écran, le curseur : un chapitre les
écrit comptés depuis son début et les lit tels quels. La sortie d'un chapitre (`exit`)
se joue après sa fin, pendant l'entrée du suivant : jamais de cadre vide.

Le mode d'emploi complet est dans le skill `/video-marketing`
(`.claude/skills/video-marketing/SKILL.md`).

## La musique

Une vidéo marketing est muette par défaut. Quand elle a une musique, celle-ci est
**composée pour elle**, sur son montage : chaque chapitre devient une tranche du morceau,
et la piste fait la durée exacte de la vidéo. Le socle n'a pas de catalogue — une vidéo
n'emprunte pas la musique d'une autre.

```bash
node video-tracker/cli.mjs music marketing ma-video --init   # l'intention → videos/ma-video/music.json
node video-tracker/cli.mjs music marketing ma-video          # la piste → public/ma-video/music/piste-1.mp3
```

Puis, dans `plan.ts` :

```ts
export const MUSIC: MusicCue = {file: 'ma-video/music/piste-1.mp3', duration: 111.5};
export const PLAN: MarketingPlan = {fps: FPS, output: OUTPUT, budget: KIND, timeline: TIMELINE, music: MUSIC};
```

`<MarketingVideo>` la pose hors des `Sequence` : fondu d'entrée sous l'ouverture, fondu
de sortie qui s'achève sur le dernier frame. Elle sort à −18 LUFS et ne boucle jamais.
Sans `MUSIC`, le rendu est muet et `npm run qa` l'attend muet.

## Les images de contexte

Trois propositions, chacune composée dans **trois formats** — LinkedIn 1200 × 630, mobile
1080 × 1920, miniature YouTube 1280 × 720 : neuf fichiers, rendus par Remotion sur le même
montage que la vidéo, dans la même charte. Ce sont eux qu'on poste avec elle, ou seuls.

```bash
npm run social -- ma-video           # les neuf PNG → public/ma-video/social/
node video-tracker/cli.mjs images marketing ma-video   # …et la page de suivi les propose
```

La composition s'écrit dans `videos/ma-video/social.tsx`, comme le montage s'écrit dans
`plan.ts` : trois `SocialProposition` (`key`, `title`, `note`, `Image`). Le socle n'en fait
que des `<Still>` — `<slug>-social-a-linkedin` — et `<SocialFrame format>` donne la taille,
le fond et la police.

**Chaque format est recomposé, jamais recadré.** Une miniature YouTube est lue à 210 px de
large dans un fil : elle porte moins de mots et plus gros que l'image LinkedIn, et le
vertical redit le propos de haut en bas. `format` dit à la proposition lequel elle dessine.

## Le code

```bash
npm run typecheck          # tout, vidéos locales comprises
npm run typecheck:socle    # le socle seul (src/ + template/)
npm run test               # le montage : chapitres, lint, caméra, curseur
npm run lint               # ESLint + Prettier --check
npm run format
```

Le lint tient aussi les règles écrites du socle, et pas seulement le style : **aucune
couleur en dur** hors de `palette.ts`, `shadows.ts`, `theme.ts` et du `ink.ts` d'une
vidéo ; **pas de `Math.random()` ni de `Date.now()`** (un rendu est déterministe :
`useCurrentFrame()`, ou `hash01()` pour une trame dessinée) ; **pas de `transition` ni
d'`animation` CSS** ; et les **deux design systems ne se mélangent pas** — `src/erp/`
n'importe pas `src/brand/`, ni l'inverse (seul `src/erp/focus.tsx`, qui pose le liseré
de mise en avant du site sur un écran du produit, fait le pont).

## Ce que git voit

| Suivi | Ignoré |
|---|---|
| `src/`, `template/`, `scripts/`, `public/brand/`, `public/erp/`, `public/assets/README.md`, la config | `videos/*`, `public/<slug>/`, `public/assets/*` (les fichiers), `node_modules/` |

Une vidéo n'est sauvegardée nulle part : le rendu livré se copie hors du dépôt. Si
l'historique d'une vidéo a de la valeur, on la versionne sur une branche `marketing/…`.
