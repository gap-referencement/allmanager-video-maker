/**
 * Le produit qu'on reconstitue : sa palette et sa police. Un écran importe depuis
 * `'../../../src/erp'` — et `'../../../src/erp/fonts'` pour l'effet de chargement.
 *
 *   theme.ts   ERP : la palette MUI du front et Mulish
 *   fonts.ts   le chargement de Mulish depuis public/erp/fonts/
 *
 * Les écrans eux-mêmes vivent dans chaque vidéo (`videos/<slug>/erp/`) : ils
 * reconstituent une page précise, avec ses données inventées.
 */
export * from './theme';
