import {loadFont} from '@remotion/fonts';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {FAMILY} from './family';

/**
 * Plus Jakarta Sans, **dans les fichiers que le kit distribue** (`public/brand/fonts/`,
 * licence OFL à côté) — pas depuis Google Fonts : même dessin au pixel près que la
 * charte, et un rendu qui ne dépend plus du réseau.
 *
 * Le kit embarque 400, 500, 600 et 700 : ce sont les seules graisses qui existent.
 *
 * `loadFont()` de `@remotion/fonts` bloque le rendu jusqu'à ce que la police soit
 * prête. Un `<link>` ou un `@import` CSS ne le fait pas : l'aperçu Studio semble bon,
 * et le fichier rendu sort une frame sur deux en police de repli.
 *
 * Ce module agit à l'import — il n'est pas dans le barrel `src/brand`, exprès : on
 * l'importe pour son effet, une fois, là où l'habillage se rend :
 * `import '../../brand/typography/fonts';` (c'est `<TrainingVideo>` qui le fait).
 */
const WEIGHTS = {
  '400': 'PlusJakartaSans-Regular.ttf',
  '500': 'PlusJakartaSans-Medium.ttf',
  '600': 'PlusJakartaSans-SemiBold.ttf',
  '700': 'PlusJakartaSans-Bold.ttf',
} as const;

const handle = delayRender('Chargement de Plus Jakarta Sans');

Promise.all(
  Object.entries(WEIGHTS).map(([weight, file]) =>
    loadFont({family: FAMILY, url: staticFile(`brand/fonts/${file}`), weight})
  )
)
  .then(() => continueRender(handle))
  .catch((error) => cancelRender(error));
