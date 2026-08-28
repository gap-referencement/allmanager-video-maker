/** Les rayons d'angle du kit (`am.current.radius`) — il n'en connaît que trois familles. */
export const RADIUS = {
  /** Carte, sur ordinateur. */
  card: 24,
  /** Carte, sur mobile — sert de « petit rayon » faute d'autre valeur dans le kit. */
  cardCompact: 16,
  /** Bouton principal. */
  button: 42,
  /** Bouton secondaire. */
  buttonSecondary: 32,
} as const;
