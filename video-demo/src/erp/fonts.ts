import {loadFont} from '@remotion/fonts';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

/**
 * Mulish, la police de l'ERP — chargée depuis `public/erp/fonts/` (licence OFL,
 * versionnée), pas depuis la charte : c'est le produit qu'on reconstitue, pas
 * l'habillage. Le rendu est bloqué jusqu'au chargement. Un écran l'importe pour son
 * effet : `import '../../../src/erp/fonts';`.
 */
const WEIGHTS = ['400', '500', '600', '700', '800'] as const;

const handle = delayRender('Chargement de Mulish');

Promise.all(
  WEIGHTS.map((weight) =>
    loadFont({
      family: 'Mulish',
      url: staticFile(`erp/fonts/Mulish-${weight}.ttf`),
      weight,
    })
  )
)
  .then(() => continueRender(handle))
  .catch((error) => cancelRender(error));
