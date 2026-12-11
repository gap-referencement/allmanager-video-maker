/**
 * Les valeurs du brand kit v2.3, transcrites de `video-formation/brand-kit/tokens.json`,
 * complétées par le style guide du site (https://all-manager-ed1584.webflow.io/template-pages/style-guide)
 * pour les formes — cartouches, boutons, cartes, ombres — que le kit ne détaille pas.
 * Que des valeurs, aucun effet de bord : un `plan.ts` peut l'importer.
 * Une vidéo importe depuis `'../../src/brand'`.
 *
 *   colors/       la palette
 *   typography/   la police (family), l'échelle des tailles (scale) — et fonts.ts, le
 *                 chargement des fichiers, importé pour son effet par <TrainingVideo>, pas d'ici
 *   shapes/       rayons d'angle et ombres
 *   layout/       espacements et zones sûres
 */
export * from './colors/palette';
export * from './layout/safe-zone';
export * from './layout/spacing';
export * from './shapes/radius';
export * from './shapes/shadows';
export * from './typography/family';
export * from './typography/scale';
