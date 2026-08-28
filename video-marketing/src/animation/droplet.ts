import {clamp01, easeIn, easeOut, lerp, smoothstep} from './easing';

/**
 * La géométrie d'une goutte qui se détache d'une bulle pour en rejoindre une autre —
 * pure, sans React : un plan s'en sert pour faire suivre la goutte par le curseur,
 * `<Bubbles>` pour la dessiner. Quatre temps : étirement (0–35 %), rupture
 * (30–42 %), vol (42–80 %), absorption (80–100 %) — les proportions relevées sur la
 * vidéo de référence : le tirage est lent, le vol est vif.
 */
export type Bubble = {x: number; y: number; r: number};

export type Drop = {from: number; to: number; at: number; dur: number; r?: number};

export type DropletState = {x: number; y: number; r: number; p: number; visible: boolean; merged: boolean};

export const DROP_PHASE = {pull: 0.3, snap: 0.42, fly: 0.8} as const;

/** Une ondulation amortie : la gelée qui se remet en place. */
export const wobble = (p: number, cycles = 2.2) =>
  p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI * cycles) * (1 - p) * (1 - p);

export const axisOf = (a: Bubble, b: Bubble) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  return {ux: dx / length, uy: dy / length, angle: (Math.atan2(dy, dx) * 180) / Math.PI};
};

export const dropletAt = (bubbles: Bubble[], drop: Drop, t: number): DropletState => {
  const a = bubbles[drop.from];
  const b = bubbles[drop.to];
  const radius = drop.r ?? 60;
  const p = clamp01((t - drop.at) / drop.dur);
  const {ux, uy} = axisOf(a, b);
  if (t < drop.at) {
    return {x: a.x, y: a.y, r: 0, p: 0, visible: false, merged: false};
  }
  const near = a.r * 0.62 + radius * 0.5;
  const far = a.r + radius + 95;
  if (p < DROP_PHASE.pull) {
    const q = easeOut(p / DROP_PHASE.pull);
    const reach = lerp(0, near, q);
    return {
      x: a.x + ux * reach,
      y: a.y + uy * reach,
      r: radius * Math.min(1, q * 1.4),
      p,
      visible: true,
      merged: false,
    };
  }
  if (p < DROP_PHASE.snap) {
    const q = easeIn((p - DROP_PHASE.pull) / (DROP_PHASE.snap - DROP_PHASE.pull));
    const reach = lerp(near, far, q);
    return {x: a.x + ux * reach, y: a.y + uy * reach, r: radius, p, visible: true, merged: false};
  }
  const start = {x: a.x + ux * far, y: a.y + uy * far};
  const gate = {x: b.x - ux * (b.r + radius * 0.2), y: b.y - uy * (b.r + radius * 0.2)};
  if (p < DROP_PHASE.fly) {
    const q = smoothstep((p - DROP_PHASE.snap) / (DROP_PHASE.fly - DROP_PHASE.snap));
    return {x: lerp(start.x, gate.x, q), y: lerp(start.y, gate.y, q), r: radius, p, visible: true, merged: false};
  }
  const q = easeIn((p - DROP_PHASE.fly) / (1 - DROP_PHASE.fly));
  return {x: lerp(gate.x, b.x, q), y: lerp(gate.y, b.y, q), r: radius * (1 - q), p, visible: q < 1, merged: true};
};

/**
 * Ce que la bulle source fait pendant qu'une goutte s'en détache : elle se déporte
 * vers sa cible (`sourceShift`, en fraction de son rayon — c'est le lobe qui fait la
 * poire, la bulle ne fait que suivre) et s'ovalise à peine (`sourceStretch`), puis ondule.
 */
export const sourceStretch = (drop: Drop, t: number) => {
  const p = clamp01((t - drop.at) / drop.dur);
  if (p <= 0 || p >= 1) {
    return 0;
  }
  if (p < DROP_PHASE.pull) {
    return 0.07 * easeOut(p / DROP_PHASE.pull);
  }
  if (p < DROP_PHASE.snap) {
    return lerp(0.07, 0.02, easeIn((p - DROP_PHASE.pull) / (DROP_PHASE.snap - DROP_PHASE.pull)));
  }
  return 0.06 * wobble((p - DROP_PHASE.snap) / (1 - DROP_PHASE.snap));
};

export const sourceShift = (drop: Drop, t: number) => {
  const p = clamp01((t - drop.at) / drop.dur);
  if (p <= 0 || p >= 1) {
    return 0;
  }
  if (p < DROP_PHASE.pull) {
    return 0.12 * easeOut(p / DROP_PHASE.pull);
  }
  if (p < DROP_PHASE.snap) {
    return lerp(0.12, 0.16, easeIn((p - DROP_PHASE.pull) / (DROP_PHASE.snap - DROP_PHASE.pull)));
  }
  const q = (p - DROP_PHASE.snap) / (1 - DROP_PHASE.snap);
  return 0.16 * (1 - smoothstep(Math.min(1, q * 2.5))) - 0.05 * wobble(q, 1.6);
};

/** Le gonflement d'une bulle cible vers la goutte qui arrive, puis l'ondulation. */
export const targetSwell = (drop: Drop, t: number) => {
  const p = clamp01((t - drop.at) / drop.dur);
  const late = (t - drop.at) / drop.dur;
  if (late <= DROP_PHASE.fly - 0.12 || late >= 1.4) {
    return 0;
  }
  if (p < 1) {
    return 0.14 * easeOut(clamp01((p - (DROP_PHASE.fly - 0.12)) / (1 - (DROP_PHASE.fly - 0.12))));
  }
  return 0.14 * (1 - clamp01((late - 1) / 0.4)) + 0.1 * wobble((late - 1) / 0.4);
};
