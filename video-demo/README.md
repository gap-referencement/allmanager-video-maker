# video-demo — socle Remotion des vidéos de démo All Manager

Un seul projet Remotion pour toutes les vidéos de démo. **Toute vidéo est du motion
design** : les écrans sont reconstitués en React à partir de références (captures,
vidéo, code du front, document PDF réel) — on ne monte jamais une capture. Le **socle
est versionné** (charte, design de l'ERP, briques d'animation, template) ; chaque
**vidéo vit dans `videos/<slug>/` et git ne la voit jamais**.

```
video-demo/
  brand-kit/           le brand kit v2.3 (tokens, contexte, empreintes) — LA source
  src/
    remotion/          le câblage Remotion — on n'y touche jamais pour une vidéo
    brand/             les valeurs du kit : colors/ typography/ shapes/ layout/
    erp/               le produit qu'on reconstitue : palette MUI du front, Mulish
    animation/         comment ça bouge : ressorts, durées, temps de lecture, fondus
    montage/           la mécanique d'un montage : formats, scènes, cadrages, caméra, curseur, lint, FeaturePlan
    components/        les briques : video/ identity/ surfaces/ overlays/ text/ buttons/ focus/ sound/
    audio/             MusicCue (une piste composée ou une du catalogue) + le catalogue du socle
  scripts/
    new-video.mjs      npm run new — une vidéo depuis le template
    plan-info.mjs      npm run plan — vérifier un plan sans rendre
    qa.mjs             npm run qa — le contrôle d'un rendu avant livraison
    music-add.mjs      npm run music:add — l'ingestion d'une musique : −18 LUFS, rangée, à déclarer
  template/_video_/    le squelette d'une vidéo (plan, composition, écran erp/), copié à chaque démo
  public/brand/        logos + polices du kit (OFL) + les trois musiques et leurs licences — suivis
  public/erp/fonts/    Mulish (OFL) — suivie : tout écran reconstitué en a besoin
  public/<slug>/       ← ignoré : les médias d'une vidéo (pages du PDF rasterisées), servis par staticFile()
  videos/<slug>/       ← ignoré : plan, composition, écrans, références, rendus
```

Une vidéo occupe **deux** dossiers, et Remotion l'impose : `staticFile()` ne sert
qu'un seul `public/`, à la racine du projet. Ses médias ne peuvent donc pas vivre dans
son dossier. Les deux sont ignorés par git de la même façon.

## Démarrer

```bash
cd video-demo
npm install
npm run studio            # aperçu live, liste toutes les vidéos de videos/
```

## Créer une vidéo

```bash
npm run new -- ma-demo    # copie le template, écrit l'id, crée public/ma-demo raw/ frames/
```

Aucun fichier versionné n'est modifié : `src/remotion/compositions.tsx` découvre le
nouveau dossier au bundling. Rien à déclarer. Une vidéo refusée (un plan que le lint
rejette) reste dans la liste du studio avec son message, et ne gêne pas les autres.

Le template est une vidéo « fonctionnalité » en motion design : un écran reconstitué
(`erp/`) piloté par des événements, une accroche (`HOOK`), un genre qui fixe le budget
de durée (`BUDGET.feature`, 75 s cible / 90 s max), des scènes nommées où l'on **lit,
puis on regarde**, et un lint (`assertTimeline`) qui refuse le montage s'il dépasse le
budget, si un encart part avant d'être lu, si deux encarts ou deux mouvements de caméra
se chevauchent, si un plan large traîne ou si rien ne se passe. Le plan n'est que des
données : `npm run plan -- ma-demo` le vérifie en quelques secondes, sans rien rendre.
`<FeatureVideo>` assemble le tout : `video.tsx` ne contient que l'écran.

## La musique

La musique par défaut est **composée pour la vidéo**, sur son montage : chaque scène
devient une tranche du morceau, et la piste fait la durée exacte de la vidéo. Elle vit
dans `public/<slug>/music/`, hors git comme le reste de la vidéo.

```bash
node video-tracker/cli.mjs music demo ma-demo --init   # l'intention → videos/ma-demo/music.json
node video-tracker/cli.mjs music demo ma-demo          # la piste, et la ligne à coller dans plan.ts
```

`export const MUSIC: MusicCue = {file: 'ma-demo/music/piste-1.mp3', duration: 83};` — et
c'est tout. Sans clé ElevenLabs (`ELEVENLABS_API_KEY` dans le `.env` de la racine), on se
rabat sur le catalogue du socle : trois ambiances, une par genre, dans
`public/brand/music/` — normalisées au même niveau (−18 LUFS), comme les pistes
composées, pour qu'un seul réglage vaille pour toutes :

| Clé | Ambiance | Pour |
|---|---|---|
| `corporate-upbeat` | confiant, lumineux, pro | une fonctionnalité — **le défaut** ; assez longue pour un changelog |
| `tech-innovation` | moderne, électronique, optimiste | un changelog, une release |
| `minimal` | calme, épuré, posé | un tutoriel, un pas-à-pas |

Une vidéo la choisit dans son `plan.ts` (`export const MUSIC: MusicCue = {track: 'minimal'}`) ;
`<FeatureVideo>` la pose. Elle entre en fondu sous la carte-titre, boucle si la vidéo
est plus longue qu'elle (une piste composée, elle, ne boucle jamais : elle fait déjà la
bonne longueur), et s'éteint avec le dernier frame. Une vidéo **sans** musique
n'exporte pas `MUSIC` du tout, et `npm run qa` l'attend alors muette. Avec une voix off,
`duck: [{from, to}]` liste les fenêtres de parole : la musique y descend de 10 dB, et
`assertTimeline` refuse une fenêtre hors de la vidéo.

Ajouter une piste : la télécharger (compte Pixabay gratuit ; Mixkit sans compte), la
passer par `npm run music:add -- fichier.mp3 ma-cle`, puis l'inscrire dans
`src/audio/tracks.ts` (le script imprime la durée) et dans `public/brand/music/LICENSES.md`
(la page source est la preuve de licence). Licences admises : Pixabay Content License,
Mixkit License — commerciales, sans attribution. Les pistes Pixabay marquées Content ID
peuvent déclencher une réclamation sur YouTube : se conteste avec le lien de la licence.

## Rendre, puis contrôler

```bash
npm run plan -- ma-demo                                   # le plan, sans rendre : durée, budget, scènes
npm run draft -- ma-demo videos/ma-demo/out/draft.mp4    # brouillon, jetable
npm run final -- ma-demo videos/ma-demo/out/final.mp4    # pleine qualité, une seule fois
npm run qa -- ma-demo final                              # durée (celle du plan, sous le budget), noir, blanc, figé, musique + planches-contact
npm run social -- ma-video           # les images de contexte : 3 propositions × 3 formats
```

## Les images de contexte

Trois propositions, chacune composée dans **trois formats** — LinkedIn 1200 × 630, mobile
1080 × 1920, miniature YouTube 1280 × 720 : neuf fichiers, rendus par Remotion sur le même
montage que la vidéo, dans la même charte. Ce sont eux qu'on poste avec elle, ou seuls.

```bash
npm run social -- ma-video           # les neuf PNG → public/ma-video/social/
node video-tracker/cli.mjs images demo ma-video   # …et la page de suivi les propose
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
npm run typecheck:socle    # le socle seul (src/ + template/) — ce qu'une CI vérifie
npm run lint               # ESLint + Prettier --check
npm run format             # Prettier --write (imports triés)
```

## Ce que git voit, et ce qu'il ne voit pas

| Suivi | Ignoré |
|---|---|
| `src/`, `template/`, `scripts/`, `brand-kit/`, `public/brand/`, `public/erp/`, la config | `videos/*` et `public/<slug>/` en entier, `node_modules/` |

Conséquence assumée : **une vidéo n'est sauvegardée nulle part**. Ce qui doit survivre
(le rendu livré) se copie hors du dépôt. Un `git clean -fdx` efface tout le dossier
`videos/`. Si l'historique d'une vidéo a de la valeur, on la versionne sur une branche
`demo/…` — pas des `.bak`.

Le mode d'emploi complet (références, reconstitution des écrans, document PDF, montage,
pièges de rendu) est dans le skill `/video-demo` — `.claude/skills/video-demo/SKILL.md`.
