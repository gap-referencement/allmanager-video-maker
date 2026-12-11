# allmanager-video-maker — studio vidéo All Manager

Trois socles Remotion et une page de suivi. Ce dépôt **fabrique des vidéos** ; il ne fait
pas partie de l'ERP et n'en modifie jamais le code.

| Dossier            | Ce que c'est                                    | Comment on l'utilise         |
| ------------------ | ----------------------------------------------- | ---------------------------- |
| `video-demo/`      | socle des démos produit (musique, encarts)      | skill `/video-demo`          |
| `video-marketing/` | socle des vidéos promo (charte du site)         | skill `/video-marketing`     |
| `video-formation/` | socle des vidéos de formation (voix off, sous-titres) | skill `/video-formation` |
| `video-tracker/`   | la page où l'utilisateur brief, relit, valide   | `node video-tracker/cli.mjs` |
| `tools/`           | l'accès en lecture seule au code de l'ERP       | `npm run erp:sync`           |

Une machine neuve — Windows ou Mac — s'installe avec le skill `/installation` : il demande
la clé GitHub, et rien d'autre.

Le runbook complet d'une vidéo est dans son skill — le lire **avant** de
toucher à quoi que ce soit. Les trois règles qui ne se négocient pas :

- **Toute vidéo est du motion design.** Les écrans sont reconstitués en React d'après
  des références (captures, vidéo, PDF, code du front). On ne monte jamais une capture.
- **On n'écrit que dans le dossier de la vidéo** — `videos/<slug>/` et `public/<slug>/`,
  ignorés par git. Aucun fichier versionné n'est modifié pendant une vidéo : ni `src/`,
  ni `template/`, ni `scripts/`, ni `public/brand/`, ni `package.json`. Une brique qui
  manque se crée dans `videos/<slug>/anim/`. Si le socle semble devoir changer, le dire
  à l'utilisateur : c'est une autre tâche, demandée explicitement.
- **Tout passe par la page de suivi.** On ne pose pas les questions du brief dans la
  conversation et on n'y demande pas d'avis sur un brouillon : la première réponse est
  un lien, et rien d'autre.

## La musique — composée pour la vidéo, jamais choisie dans un catalogue

Le montage est écrit d'abord ; la musique se compose ensuite, **sur ce montage** : chaque
chapitre du `plan.ts` devient une tranche du morceau, à la milliseconde, et la piste fait
la durée exacte de la vidéo.

```bash
node video-tracker/cli.mjs music <kind> <slug> --init   # l'intention → videos/<slug>/music.json
node video-tracker/cli.mjs music <kind> <slug>          # la piste → public/<slug>/music/piste-N.mp3
```

La case « une musique de fond ? » du brief dit s'il en faut une ; sans elle, le plan
n'exporte pas `MUSIC` et le rendu est muet. Une piste composée n'est jouée que si le plan
la déclare — `render` refuse une finale dont le plan ignore la dernière piste. La clé du
service est `ELEVENLABS_API_KEY`, dans le `.env` de la racine.

## La voix off — pour les vidéos de formation, générée phrase par phrase

Une vidéo de formation explique **une** fonctionnalité en trois minutes au plus, pour
YouTube seulement. Ce sont les CSM qui les demandent et les tiennent à jour : le brief est
une liste de fonctionnalités ou d'écrans, chacun avec sa description, et un choix de voix.

Le texte est écrit d'abord (`videos/<slug>/narration.json`, une phrase par scène) ; la
voix en sort, et **le montage se cale sur elle** : `plan.ts` lit la durée mesurée de
chaque phrase dans `voice.json`, jamais un temps en dur. Les sous-titres viennent du même
appel, datés sur l'audio — on ne les saisit pas.

```bash
node video-tracker/cli.mjs voice formation <slug> --estimate   # des durées déduites du texte, sans rien générer
node video-tracker/cli.mjs voice formation <slug>              # la voix → public/<slug>/voice/, voice.json
```

Corriger une phrase ne régénère que celle-là. Le modèle est Eleven v4 (`eleven_v4`) ; il
joue les intentions écrites entre crochets, en anglais (`[warm]`, `[cheerful]`). Les deux
voix du brief sont nommées dans `video-tracker/voice.mjs`. La clé est la même que pour la
musique, et doit avoir l'accès « Text to Speech ». Une phrase encore estimée rend un
brouillon muet à cet endroit ; `render` refuse la finale. Chaque rendu sort avec son
`.srt`. Ni avatar ni voix clonée : c'est hors périmètre.

## Ce qui sort avec la vidéo — les images et les publications

Une vidéo ne part jamais seule. **Trois images de contexte**, composées sur le même
montage et dans la même charte, l'accompagnent — chacune dans trois formats (LinkedIn
1200 × 630, mobile 1080 × 1920, miniature YouTube 1280 × 720), soit neuf fichiers. Chaque
format est **recomposé**, jamais recadré : une miniature est lue à 210 px de large dans un
fil, elle porte moins de mots et plus gros.

```bash
node video-tracker/cli.mjs images <kind> <slug>        # videos/<slug>/social.tsx → public/<slug>/social/
```

Elles arrivent avec le premier brouillon, et se corrigent comme la musique : l'utilisateur
dit ce qui ne va pas, on refait les neuf.

Le clic sur « rendre la version finale en 4K » demande **aussi les publications** : cinq
posts LinkedIn et cinq contenus YouTube, écrits à partir du brief, du montage et des
images, chacun disant quel média il emporte.

```bash
node video-tracker/cli.mjs publications <kind> <slug> --init   # le squelette → videos/<slug>/publications.json
node video-tracker/cli.mjs publications <kind> <slug>          # le valide et le publie dans la page
```

Une vidéo de formation ne sort que sur YouTube : trois propositions de miniature
(1280 × 720) et un contenu YouTube, rien pour LinkedIn.

On n'invente jamais un fait qu'on n'a pas — un témoignage, un chiffre, un lien : on laisse
`[UN CROCHET EN MAJUSCULES]` que l'utilisateur remplira.

## Le code de l'ERP — `erp-source/`, en lecture seule

Les libellés, les couleurs et la structure des écrans viennent du front, pas de l'œil.

```bash
npm run erp:sync     # miroir de gap-referencement/erp sur origin/main, via l'App GitHub
npm run erp:status   # de quand il date
```

`erp-source/clients/apps/erp/src/features/<feature>/…` (et `translations.ts`,
`constants.ts`, `data-testid`) est la source des écrans reconstitués. **On n'écrit
jamais dans `erp-source/`**, il est ignoré par git et aucun rendu n'en dépend. Le miroir
se resynchronise au début d'une vidéo et avant chaque rendu livré.

## Style du code

Le socle documente son **intention** en docblocks français, comme le reste de
`src/montage/`, `src/erp/` et `video-tracker/lib.mjs` : ce qui compte est ce que la
brique promet, pas ce qu'elle fait ligne à ligne. Pas de commentaire qui redit le code,
pas de bannière de section, pas de code commenté.

Chaque projet a son `npm run lint` (eslint + prettier), son `npm run typecheck` (les
trois socles) et, pour `video-marketing/` et `video-tracker/`, son `npm test` — les passer avant de dire
qu'une modification du socle est finie.
