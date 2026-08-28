/**
 * Les valeurs du brand kit v2.3 et du style guide du site — que des valeurs, aucun
 * effet de bord : un `plan.ts` peut l'importer. Une vidéo importe depuis `'../../src/brand'`.
 *
 *   colors/       la palette, le chrome des appareils, les dégradés
 *   typography/   la police (family), l'échelle (scale) — fonts.ts charge les fichiers, importé pour son effet par <MarketingVideo>
 *   shapes/       rayons et ombres
 *   layout/       espacements et zones sûres
 */
export * from './colors/palette';
export * from './layout/safe-zone';
export * from './layout/spacing';
export * from './shapes/radius';
export * from './shapes/shadows';
export * from './typography/family';
export * from './typography/scale';
