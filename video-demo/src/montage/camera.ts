import {DURATION, lerp, smoothstep} from '../animation';
import type {Focus} from './framing';

/**
 * La caméra : une suite de cadrages, chacun atteint à un instant donné.
 *
 * Entre deux cadrages, la caméra va **directement** de l'un à l'autre, en `ease`
 * secondes, amortie aux deux bouts — jamais en repassant par le plan large. Avant le
 * premier cadrage elle tient le premier ; après le dernier elle tient le dernier : une
 * vidéo peut donc finir zoomée. Deux mouvements ne se recouvrent jamais (la caméra
 * sauterait) : `assertTimeline` le refuse.
 */
export type CameraKey = Focus & {
  /** Seconde à laquelle ce cadrage est atteint. */
  at: number;
  /** Durée du mouvement qui y mène, depuis le cadrage précédent. */
  ease?: number;
  /** Une dérive : une poussée lente qui garde l'image vivante, pas un mouvement à regarder. */
  drift?: boolean;
};

/** Le plan large : l'écran entier, centré. */
export const WIDE: Focus = {scale: 1, cx: 0.5, cy: 0.5};

/** Le cadrage à l'instant `t`, en secondes. */
export const framingAt = (keys: CameraKey[], t: number): Focus => {
  if (keys.length === 0) {
    return WIDE;
  }
  let current: Focus = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const key = keys[i];
    const ease = key.ease ?? DURATION.zoomEase;
    const begin = key.at - ease;
    if (t <= begin) {
      break;
    }
    if (t >= key.at) {
      current = key;
      continue;
    }
    const p = smoothstep((t - begin) / ease);
    return {
      scale: lerp(current.scale, key.scale, p),
      cx: lerp(current.cx, key.cx, p),
      cy: lerp(current.cy, key.cy, p),
    };
  }
  return current;
};
