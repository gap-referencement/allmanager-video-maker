/** Ce que l'écran anime, et quand — en secondes LOCALES au chapitre, l'écran vivant dans sa Sequence. */
export type ScreenEvents = {
  /** Les cases se cochent, une à une. */
  checksAt: number[];
  /** Le bouton s'enfonce. */
  clickAt: number;
};
