/**
 * Les images de contexte d'une vidéo : trois propositions de miniature YouTube, rendues
 * en PNG par `npm run social`.
 *
 *   formats.ts          le format (la miniature YouTube) et sa taille
 *   social-contract.ts  ce qu'un `videos/<slug>/social.tsx` exporte
 *   SocialFrame.tsx     le cadre : taille, fond, police du kit
 *
 * Une vidéo importe depuis `'../../src/social'`.
 */
export * from './formats';
export * from './social-contract';
export * from './SocialFrame';
