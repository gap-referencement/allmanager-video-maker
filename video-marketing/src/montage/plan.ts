import type {Timeline} from './chapters';
import type {Budget} from './formats';
import type {Size} from './framing';

/**
 * Ce qu'un `plan.ts` livre à `<MarketingVideo>` : le cadre, le budget, le montage.
 * Que des données : un plan s'importe et se vérifie sans rien rendre (`npm run plan`).
 */
export type MarketingPlan = {
  fps: number;
  output: Size;
  budget: Budget;
  timeline: Timeline;
};

export const durationOf = (plan: MarketingPlan) => plan.timeline.duration;
