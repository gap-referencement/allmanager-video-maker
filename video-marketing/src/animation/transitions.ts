import type {CSSProperties} from 'react';
import {interpolate, spring} from 'remotion';
import {DURATION} from './durations';
import {easeIn, easeOut, phase} from './easing';
import {CALM, LIVELY} from './springs';

/**
 * Les entrées, sorties et glissements standard. Tout dérive de `useCurrentFrame()` —
 * jamais d'`animation` ni de `transition` CSS, qui ne sont pas synchronisées avec le
 * rendu frame par frame.
 */

export type Side = 'left' | 'right' | 'top' | 'bottom' | 'bottomRight' | 'bottomLeft';

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Entrée standard : monte de `lift` px en s'opacifiant, ressort sans rebond. */
export const enterStyle = ({
  frame,
  fps,
  at = 0,
  lift = 24,
  lively = false,
}: {
  frame: number;
  fps: number;
  at?: number;
  lift?: number;
  lively?: boolean;
}): CSSProperties => {
  const progress = spring({
    fps,
    frame: frame - Math.round(at * fps),
    config: lively ? LIVELY : CALM,
    durationInFrames: Math.round(DURATION.enter * fps),
  });
  return {opacity: Math.min(1, progress * 1.4), transform: `translateY(${(1 - progress) * lift}px)`};
};

/** Une pilule, une carte qui se pose : grossit depuis `from` avec un léger dépassement. */
export const popStyle = ({
  frame,
  fps,
  at = 0,
  from = 0.6,
}: {
  frame: number;
  fps: number;
  at?: number;
  from?: number;
}): CSSProperties => {
  const progress = spring({
    fps,
    frame: frame - Math.round(at * fps),
    config: LIVELY,
    durationInFrames: Math.round(0.7 * fps),
  });
  return {opacity: Math.min(1, progress * 2), transform: `scale(${from + (1 - from) * progress})`};
};

/** Opacité d'un élément visible entre `from` et `to` (secondes), fondu aux deux bouts. */
export const fadeWindow = (
  t: number,
  from: number,
  to: number,
  fadeIn: number = DURATION.enter,
  fadeOut: number = DURATION.exit
) => interpolate(t, [from, from + fadeIn, to - fadeOut, to], [0, 1, 1, 0], CLAMP);

const vector = (side: Side): {x: number; y: number} => {
  switch (side) {
    case 'left':
      return {x: -1, y: 0};
    case 'right':
      return {x: 1, y: 0};
    case 'top':
      return {x: 0, y: -1};
    case 'bottomRight':
      return {x: 0.7, y: 0.75};
    case 'bottomLeft':
      return {x: -0.7, y: 0.75};
    default:
      return {x: 0, y: 1};
  }
};

const offset = (side: Side, distance: number) => {
  const v = vector(side);
  return `translate(${v.x * distance}px, ${v.y * distance}px)`;
};

/**
 * Le mouvement d'un appareil qui entre (`in`) ou sort (`out`) du cadre, décrit pour
 * qu'un flou de mouvement DIRECTIONNEL puisse s'y appliquer : la transformation, le
 * flou en pixels, et l'axe (le vecteur du déplacement). L'entrée décélère et grossit
 * de 0,92 à 1 ; la sortie accélère et rapetisse à peine. C'est ce que <ChapterStage>
 * dessine, avec un filtre SVG `feGaussianBlur` orienté.
 */
export type Motion = {transform: string; opacity: number; blur: number; axis: {x: number; y: number}};

export const slideMotion = (
  t: number,
  {
    at,
    side,
    mode,
    dur,
    distance = 1100,
    blur = 26,
  }: {at: number; side: Side; mode: 'in' | 'out'; dur: number; distance?: number; blur?: number}
): Motion => {
  const v = vector(side);
  if (mode === 'in') {
    const p = easeOut(phase(t, at, dur));
    return {
      transform: `${offset(side, (1 - p) * distance)} scale(${0.92 + 0.08 * p})`,
      opacity: Math.min(1, p * 3),
      blur: (1 - p) * blur,
      axis: {x: Math.abs(v.x), y: Math.abs(v.y)},
    };
  }
  const p = easeIn(phase(t, at, dur));
  return {
    transform: `${offset(side, p * distance)} scale(${1 - 0.05 * p})`,
    opacity: 1 - Math.min(1, p * 1.5),
    blur: p * blur,
    axis: {x: Math.abs(v.x), y: Math.abs(v.y)},
  };
};

/**
 * Un appareil qui glisse dans le cadre depuis `from`, en `dur` secondes, avec un flou
 * de mouvement qui se résorbe — c'est ce flou qui donne l'impression de vitesse sans
 * que rien n'aille vite.
 */
export const slideIn = (
  t: number,
  {
    at,
    from,
    dur = DURATION.slide,
    distance = 900,
    blur = 14,
  }: {at: number; from: Side; dur?: number; distance?: number; blur?: number}
): CSSProperties => {
  const p = easeOut(phase(t, at, dur));
  return {
    opacity: Math.min(1, p * 2.5),
    transform: offset(from, (1 - p) * distance),
    filter: p < 1 ? `blur(${(1 - p) * blur}px)` : undefined,
  };
};

/** Le mouvement inverse : part vers `to`, se floute, disparaît. */
export const slideOut = (
  t: number,
  {
    at,
    to,
    dur = DURATION.slide * 0.8,
    distance = 900,
    blur = 14,
  }: {at: number; to: Side; dur?: number; distance?: number; blur?: number}
): CSSProperties => {
  const p = easeIn(phase(t, at, dur));
  if (p <= 0) {
    return {};
  }
  return {
    opacity: 1 - Math.min(1, p * 1.6),
    transform: offset(to, p * distance),
    filter: `blur(${p * blur}px)`,
  };
};

/** Un flou qui se dissipe à l'entrée et revient à la sortie — pour un titre. */
export const blurWindow = (t: number, from: number, to: number, fadeIn = 0.5, fadeOut = 0.35, blur = 12) => {
  const a = fadeWindow(t, from, to, fadeIn, fadeOut);
  return {opacity: a, filter: a < 1 ? `blur(${(1 - a) * blur}px)` : undefined};
};
