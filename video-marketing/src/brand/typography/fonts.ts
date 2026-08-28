import {loadFont} from '@remotion/fonts';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {FAMILY} from './family';

/**
 * Plus Jakarta Sans, dans les fichiers du kit (`public/brand/fonts/`, OFL). Chargée
 * par `@remotion/fonts`, qui bloque le rendu jusqu'à ce qu'elle soit prête — un
 * `<link>` ne le ferait pas, et une frame sur deux sortirait en police de repli.
 *
 * Module à effet : `<MarketingVideo>` l'importe une fois. Le barrel `src/brand` ne
 * l'exporte pas, un `plan.ts` doit rester exécutable hors de Remotion.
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
