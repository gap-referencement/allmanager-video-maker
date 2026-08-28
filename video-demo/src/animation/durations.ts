/**
 * Combien de temps durent les mouvements, en secondes.
 *
 * Le spectateur d'une démo découvre l'écran : il lui faut du temps. Ces durées sont
 * volontairement lentes — un montage nerveux est illisible, et c'est le défaut n° 1
 * des démos produit.
 */
export const DURATION = {
  /** Entrée d'un titre ou d'une carte. */
  enter: 0.6,
  /** Entrée d'un sous-titre. */
  callout: 0.45,
  /** Sortie d'un sous-titre. */
  exit: 0.35,
  /** Durée d'entrée/sortie d'un zoom : lent et amorti, jamais un coup de zoom. */
  zoomEase: 0.7,
} as const;
