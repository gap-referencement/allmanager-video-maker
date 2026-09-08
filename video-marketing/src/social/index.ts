/**
 * Les images de contexte d'une vidéo : trois propositions, chacune composée dans les
 * trois formats des réseaux, rendues en PNG par `npm run social`.
 *
 *   formats.ts          les trois formats et leurs tailles
 *   social-contract.ts  ce qu'un `videos/<slug>/social.tsx` exporte
 *   SocialFrame.tsx     le cadre : taille, fond, police du kit
 *
 * Une vidéo importe depuis `'../../src/social'`.
 */
export * from './formats';
export * from './social-contract';
export * from './SocialFrame';
