/**
 * Comment les choses bougent, et combien de temps elles restent à l'écran.
 * Une vidéo importe depuis `'../../src/animation'`.
 *
 *   springs.ts        les deux ressorts : CALM (sans rebond) et POP (la pastille de clic)
 *   durations.ts      la durée de chaque mouvement
 *   reading-time.ts   combien de temps un texte doit rester à l'écran
 *   easing.ts         l'amorti des zooms et du curseur
 *   transitions.ts    l'entrée standard et le fondu entre deux instants
 */
export * from './durations';
export * from './easing';
export * from './reading-time';
export * from './springs';
export * from './transitions';
