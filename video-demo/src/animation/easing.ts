/** Amorti maison des zooms et du curseur : lent au départ, lent à l'arrivée. */
export const smoothstep = (x: number) => x * x * (3 - 2 * x);

/** Interpolation linéaire entre `a` et `b`, `p` de 0 à 1. */
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
