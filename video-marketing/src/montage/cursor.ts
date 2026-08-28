import {lerp, smoothstep} from '../animation';
import type {Point} from './framing';

/**
 * Le chemin du curseur simulé : des étapes `{t, x, y, click?}`, positions en fraction
 * de son conteneur (0..1), temps en secondes. `hidden` le fait disparaître entre deux
 * écrans.
 */
export type CursorStep = Point & {t: number; click?: boolean; hidden?: boolean};

export const cursorAt = (steps: CursorStep[], t: number): Point & {hidden: boolean} => {
  if (steps.length === 0) {
    return {x: 0.5, y: 0.5, hidden: true};
  }
  if (t <= steps[0].t) {
    return {...steps[0], hidden: steps[0].hidden ?? false};
  }
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = smoothstep(Math.min(1, Math.max(0, (t - a.t) / Math.max(0.001, b.t - a.t))));
      return {x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), hidden: a.hidden ?? false};
    }
  }
  const last = steps[steps.length - 1];
  return {...last, hidden: last.hidden ?? false};
};

const seconds = (value: number) => `${value.toFixed(2).replace('.', ',')} s`;

/** Le chemin, ou une erreur : dans l'ordre du temps, et dans le conteneur. */
export const assertCursor = (steps: CursorStep[]): CursorStep[] => {
  const problems: string[] = [];
  steps.forEach((step, i) => {
    const previous = steps[i - 1];
    if (previous && step.t < previous.t - 0.001) {
      problems.push(`l'étape ${i + 1} (${seconds(step.t)}) revient avant l'étape ${i} (${seconds(previous.t)})`);
    }
    if (step.x < 0 || step.x > 1 || step.y < 0 || step.y > 1) {
      problems.push(
        `l'étape ${i + 1} (${seconds(step.t)}) sort du conteneur : x ${step.x.toFixed(2)}, y ${step.y.toFixed(2)}`
      );
    }
  });
  if (problems.length > 0) {
    throw new Error(`Curseur refusé :\n${problems.map((problem) => `  – ${problem}`).join('\n')}`);
  }
  return steps;
};
