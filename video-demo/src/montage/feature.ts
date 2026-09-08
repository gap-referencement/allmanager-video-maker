import type {MusicCue} from '../audio';
import type {Budget, Cards} from './formats';
import {cardsDuration} from './formats';
import type {Size} from './framing';
import type {Timeline} from './scenes';
import type {Stage} from './stage';

/**
 * Ce qu'un `plan.ts` livre à `<FeatureVideo>` : tout ce qui décrit une vidéo
 * « fonctionnalité » — l'accroche, la carte de fin, la musique, la scène, le montage.
 * Que des données : un plan s'importe et se vérifie sans rien rendre (`npm run plan`).
 */

/** L'accroche : le titre est la promesse, la ligne ce que le client ne fait plus. Pas de chiffre. */
export type Hook = {
  /** Le cartouche au-dessus du titre : « Nouveau · Contrôle ARC ». */
  badge?: string;
  /** Une ou deux lignes (`\n`). */
  title: string;
  /** Seulement si elle se lit sans réfléchir ; sinon vide. */
  line?: string;
};

/** Une entrée de la carte de fin : une pastille, un libellé, une ligne de détail. */
export type EndItem = {dot: string; label: string; detail: string};

export type Ending = {
  title: string;
  items: EndItem[];
  /** Le cartouche bleu en signature : « Disponible dès maintenant ». */
  footer?: string;
};

export type FeaturePlan = {
  fps: number;
  output: Size;
  budget: Budget;
  cards: Cards;
  hook: Hook;
  end: Ending;
  /** Absente : la vidéo est muette, et `npm run qa` l'attend muette. */
  music?: MusicCue;
  stage: Stage;
  timeline: Timeline;
};

/** La durée de la vidéo, cartes comprises. */
export const durationOf = (plan: FeaturePlan) => cardsDuration(plan.cards) + plan.timeline.duration;
