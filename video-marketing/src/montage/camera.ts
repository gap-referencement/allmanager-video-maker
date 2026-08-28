import {DURATION, lerp, smoothstep} from '../animation';
import type {Focus} from './framing';

/**
 * Les cadrages d'un chapitre, en secondes **locales** au chapitre (la caméra vit dans
 * sa Sequence). Une clé est un cadrage atteint à `at`, rejoint depuis le précédent en
 * `ease` secondes.
 *
 * La caméra part toujours du plan large (`WIDE`) : une seule clé `{at: 2, …}` donne
 * donc un vrai mouvement, qui s'amorce à `2 − ease` et se pose à 2 — pas un chapitre
 * déjà zoomé dès la première image. Pour partir cadré, poser une première clé à
 * `at: 0`, qui est alors atteinte sans mouvement.
 */
export type CameraKey = Focus & {at: number; ease?: number; drift?: boolean};

export const WIDE: Focus = {scale: 1, cx: 0.5, cy: 0.5};

export const framingAt = (keys: CameraKey[], t: number): Focus => {
  let current: Focus = WIDE;
  for (const key of keys) {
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
    return {scale: lerp(current.scale, key.scale, p), cx: lerp(current.cx, key.cx, p), cy: lerp(current.cy, key.cy, p)};
  }
  return current;
};
