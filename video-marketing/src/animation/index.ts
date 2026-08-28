/**
 * Comment les choses bougent. Une vidéo importe depuis `'../../src/animation'`.
 *
 *   springs.ts       CALM (sans rebond), LIVELY (une pilule qui se pose), POP (le clic, l'étoile)
 *   durations.ts     la durée de chaque mouvement
 *   easing.ts        smoothstep, easeOut, easeIn, lerp, phase
 *   noise.ts         hash01 : le pseudo-aléa déterministe d'une trame dessinée
 *   reading-time.ts  combien de temps un texte doit rester à l'écran
 *   transitions.ts   enterStyle, popStyle, fadeWindow, slideIn, slideOut, blurWindow
 *   typewriter.ts    typedCount : le nombre de caractères déjà tapés
 *   droplet.ts       Bubble, Drop, dropletAt : la goutte qui quitte une bulle pour une autre (pur, pour le plan et <Bubbles>)
 */
export * from './droplet';
export * from './durations';
export * from './easing';
export * from './noise';
export * from './reading-time';
export * from './springs';
export * from './transitions';
export * from './typewriter';
