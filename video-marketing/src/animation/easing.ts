/** Amorti maison : lent au départ, lent à l'arrivée. */
export const smoothstep = (x: number) => x * x * (3 - 2 * x);

/** Décélération franche : vif au départ, posé à l'arrivée — une pilule qui arrive. */
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** Accélération : ce qui part. */
export const easeIn = (x: number) => x * x * x;

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Progression 0..1 de `t` entre `from` et `from + dur`, bornée. */
export const phase = (t: number, from: number, dur: number) => clamp01((t - from) / Math.max(0.001, dur));
