import type {MusicCue} from '../audio';
import type {Timeline} from './chapters';
import type {Budget} from './formats';
import type {Size} from './framing';

/**
 * Ce qu'un `plan.ts` livre à `<MarketingVideo>` : le cadre, le budget, le montage, et
 * la musique s'il y en a une. Que des données : un plan s'importe et se vérifie sans
 * rien rendre (`npm run plan`).
 */
export type MarketingPlan = {
  fps: number;
  output: Size;
  budget: Budget;
  timeline: Timeline;
  /** Absente : la vidéo est muette, et `npm run qa` l'attend muette. */
  music?: MusicCue;
};

export const durationOf = (plan: MarketingPlan) => plan.timeline.duration;
