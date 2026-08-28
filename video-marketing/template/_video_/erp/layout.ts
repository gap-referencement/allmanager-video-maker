import type {Rect} from '../../../src/montage';

/**
 * La géométrie d'un écran de l'ERP reconstitué, dans ses propres pixels : 16:10,
 * comme le corps de la fenêtre de navigateur qui le porte (`WINDOW.*`). Tout ce qui
 * vise une zone (pilule, zoom, curseur, mise en avant) part d'ici.
 */
export const SCREEN = {width: 1600, height: 1000};

export const PADDING = 40;

export const TARGETS = {
  /** Le bouton qu'on clique. */
  button: {x: SCREEN.width - PADDING - 220, y: 92, width: 220, height: 40} satisfies Rect,
  /** Le tableau qu'on met en avant. */
  table: {x: PADDING, y: 170, width: 760, height: 420} satisfies Rect,
};
