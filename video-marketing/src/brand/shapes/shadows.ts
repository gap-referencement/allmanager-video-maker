import {NAVY_RGB} from '../colors/palette';

/**
 * Les ombres du style guide (« Neutral shadows » : small, regular, medium, large), et
 * deux dérivées pour les appareils flottants, qui doivent se détacher du blanc à 1080p.
 */
export const SHADOW = {
  small: '0 1px 3px 0 rgb(25 33 61 / 0.10)',
  regular: '0 2px 6px 0 rgb(25 33 61 / 0.10)',
  medium: '0 4px 12px 0 rgb(25 33 61 / 0.12)',
  large: '0 8px 24px 0 rgb(25 33 61 / 0.14)',
  card: '0 2px 2px 0 rgb(101 133 215 / 0.059), 0 0.5px 0.5px 0 rgb(35 77 158 / 0.059)',
  buttonPrimary: '0 4px 8px 0 rgb(164 173 255 / 0.10)',
  /** La fenêtre flottante et le téléphone. */
  window: '0 12px 32px 0 rgb(17 35 89 / 0.16), 0 40px 100px 0 rgb(17 35 89 / 0.14)',
  /** Une pilule ou une carte qui sort de l'écran. */
  float: '0 10px 30px 0 rgb(17 35 89 / 0.18)',
  /** Le `drop-shadow` d'une fenêtre de navigateur (suit ses coins, contrairement à `box-shadow`). */
  windowDrop: 'drop-shadow(0 18px 40px rgba(17, 35, 89, 0.16)) drop-shadow(0 3px 8px rgba(17, 35, 89, 0.08))',
  /** Le cadre d'un téléphone, et son liseré intérieur. */
  phone: '0 22px 50px rgba(17, 35, 89, 0.22), inset 0 0 0 2px rgba(17, 35, 89, 0.25)',
  /** Le `drop-shadow` du symbole All Manager posé sur le fond clair. */
  markDrop: 'drop-shadow(0 14px 30px rgba(17, 35, 89, 0.22))',
  /** Le `drop-shadow` du curseur simulé, pour qu'il se détache d'un écran blanc. */
  cursorDrop: 'drop-shadow(0 2px 3px rgba(17, 35, 89, 0.35))',
} as const;

/** L'ombre d'un élément soulevé de la page : elle grandit avec `p` (0..1). */
export const liftShadow = (p: number) => `0 ${20 * p}px ${40 * p}px rgba(${NAVY_RGB}, ${0.22 * p})`;
