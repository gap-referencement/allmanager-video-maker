import type {Rect} from '../../../src/montage';

/**
 * La géométrie de l'écran reconstitué, dans ses propres pixels : une fenêtre de
 * navigateur 16:9. Tout ce qui vise une zone (zoom, curseur, spotlight, ce qui
 * apparaît) part d'ici — jamais d'un nombre en dur dans un composant.
 *
 * Les proportions se relèvent sur les captures de référence (`raw/`, `frames/`) ; les
 * pixels sont ceux de cet écran, pas ceux de la capture.
 */
export const SCREEN = {width: 1920, height: 1080};

export const APP_BAR_HEIGHT = 56;
export const SIDEBAR_WIDTH = 275;
export const MAIN_PADDING = 32;

/** Les lignes de la zone principale, de haut en bas. */
export const ROWS = {
  header: APP_BAR_HEIGHT + 32,
  card: APP_BAR_HEIGHT + 110,
  cardHeight: 250,
  summary: APP_BAR_HEIGHT + 400,
};

/** Les zones que la vidéo vise, en pixels de l'écran. */
export const TARGETS = {
  /** La carte des produits : ce que la voix décrit en premier. */
  products: {
    x: SIDEBAR_WIDTH + MAIN_PADDING,
    y: ROWS.card,
    width: SCREEN.width - SIDEBAR_WIDTH - MAIN_PADDING * 2,
    height: ROWS.cardHeight,
  } satisfies Rect,
  /** Le bouton qu'on clique. */
  button: {x: SCREEN.width - MAIN_PADDING - 236, y: ROWS.header - 4, width: 236, height: 44} satisfies Rect,
  /** Compact : à 1,6× de zoom, il tient entier dans le cadre — un panneau pleine largeur y perdrait son texte. */
  summary: {x: SIDEBAR_WIDTH + MAIN_PADDING, y: ROWS.summary, width: 720, height: 150} satisfies Rect,
};
