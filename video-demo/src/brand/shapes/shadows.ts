/**
 * Les ombres du style guide du site (`Shadows`). Elles sont presque invisibles à
 * 1080p : c'est voulu, une carte se détache par sa bordure, comme sur le site.
 */
export const SHADOW = {
  card: '0 2px 2px 0 rgb(101 133 215 / 0.059), 0 0.5px 0.5px 0 rgb(35 77 158 / 0.059)',
  /** « Primary regular » : le bouton principal. */
  buttonPrimary: '0 4px 8px 0 rgb(164 173 255 / 0.10)',
  /** « Neutral small » : le bouton secondaire et les cartouches. */
  buttonSecondary: '0 1px 3px 0 rgb(25 33 61 / 0.10)',
  /**
   * Dérivée — absente du style guide : la fenêtre flottante sur le fond blanc. Son
   * ombre « neutral large » (0 8px 24px), doublée d'une nappe plus large pour qu'à
   * l'échelle 1080p la fenêtre se détache du blanc sans bordure épaisse.
   */
  window: '0 8px 24px 0 rgb(25 33 61 / 0.12), 0 32px 80px 0 rgb(17 35 89 / 0.12)',
} as const;
