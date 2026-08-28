/** Les durées des mouvements, en secondes. Lentes exprès : un montage nerveux ne se lit pas. */
export const DURATION = {
  /** Entrée d'un titre, d'une pilule, d'une carte. */
  enter: 0.6,
  /** Sortie d'un élément. */
  exit: 0.4,
  /** Un appareil qui entre ou sort du cadre. */
  slide: 0.8,
  /** Un zoom de caméra : amorti, jamais un coup de zoom. */
  zoomEase: 0.7,
  /** Un mot d'un titre après le précédent. */
  wordStagger: 0.06,
  /** Une lettre tapée après la précédente. */
  letter: 0.035,
  /** Un élément d'une liste après le précédent. */
  listStagger: 0.35,
} as const;
