import {interpolate, spring} from 'remotion';
import {DURATION} from './durations';
import {CALM} from './springs';

/**
 * Les entrées et sorties standard. Tout dérive de `useCurrentFrame()` — jamais
 * d'`animation` ni de `transition` CSS, qui ne sont pas synchronisées avec le rendu
 * frame par frame.
 */

/**
 * Entrée standard : monte de 24 px en s'opacifiant. À étaler avec `at` pour faire
 * arriver les éléments les uns après les autres.
 */
export const enterStyle = ({
  frame,
  fps,
  at = 0,
  lift = 24,
}: {
  frame: number;
  fps: number;
  /** Retard en secondes. */
  at?: number;
  lift?: number;
}) => {
  const progress = spring({
    fps,
    frame: frame - Math.round(at * fps),
    config: CALM,
    durationInFrames: Math.round(DURATION.enter * fps),
  });
  return {
    opacity: progress,
    transform: `translateY(${(1 - progress) * lift}px)`,
  };
};

/** Opacité d'un élément visible entre `from` et `to` (secondes), fondu aux deux bouts. */
export const fadeWindow = (
  t: number,
  from: number,
  to: number,
  fadeIn: number = DURATION.callout,
  fadeOut: number = DURATION.exit
) =>
  interpolate(t, [from, from + fadeIn, to - fadeOut, to], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
