import {lerp, smoothstep} from '../animation';
import type {Point} from './framing';

/**
 * Le chemin du curseur simulé : une liste d'étapes `{t, x, y, click?}`, positions en
 * fraction de l'écran (0..1), temps en secondes de l'action, même amorti que les zooms.
 * C'est lui qui « joue » l'utilisateur.
 */
export type CursorStep = Point & {t: number; click?: boolean};

/** La position du curseur à l'instant `t`. */
export const cursorAt = (steps: CursorStep[], t: number): Point => {
  if (steps.length === 0) {
    return {x: 0.5, y: 0.5};
  }
  if (t <= steps[0].t) {
    return steps[0];
  }
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = smoothstep(Math.min(1, Math.max(0, (t - a.t) / Math.max(0.001, b.t - a.t))));
      return {x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p)};
    }
  }
  return steps[steps.length - 1];
};

const seconds = (value: number) => `${value.toFixed(2).replace('.', ',')} s`;

/**
 * Le chemin, ou une erreur : les étapes doivent être dans l'ordre du temps (sinon le
 * curseur se fige sans prévenir) et rester dans l'écran.
 */
export const assertCursor = (steps: CursorStep[]): CursorStep[] => {
  const problems: string[] = [];
  steps.forEach((step, i) => {
    const previous = steps[i - 1];
    if (previous && step.t < previous.t - 0.001) {
      problems.push(`l'étape ${i + 1} (${seconds(step.t)}) revient avant l'étape ${i} (${seconds(previous.t)})`);
    }
    if (step.x < 0 || step.x > 1 || step.y < 0 || step.y > 1) {
      problems.push(
        `l'étape ${i + 1} (${seconds(step.t)}) sort de l'écran : x ${step.x.toFixed(2)}, y ${step.y.toFixed(2)}`
      );
    }
  });
  if (problems.length > 0) {
    throw new Error(`Curseur refusé :\n${problems.map((problem) => `  – ${problem}`).join('\n')}`);
  }
  return steps;
};
