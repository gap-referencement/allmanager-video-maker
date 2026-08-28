/**
 * L'échelle des tailles, pour du 1080p, dérivée des Display du style guide (72 → 14)
 * grossis pour l'écran. Graisses du kit : 400, 500, 600, 700 — jamais 300 ni 800.
 *
 * Le titre de chapitre (`headline`) est en 500 : ce sont ses mots forts, marqués
 * `**ainsi**`, qui passent en 700 — c'est le contraste qui porte le message, pas la
 * taille.
 */
export const TYPE = {
  /** Le titre d'ouverture, deux lignes en majuscules. */
  display: {fontSize: 76, fontWeight: 700, lineHeight: 1.12},
  /** Le titre de chapitre, une ou deux lignes centrées. */
  headline: {fontSize: 54, fontWeight: 500, lineHeight: 1.22},
  /** Le titre de chapitre posé sur le côté d'une fenêtre, trois lignes. */
  headlineSide: {fontSize: 40, fontWeight: 500, lineHeight: 1.25},
  title: {fontSize: 60, fontWeight: 700, lineHeight: 1.15},
  lead: {fontSize: 36, fontWeight: 600, lineHeight: 1.15},
  body: {fontSize: 28, fontWeight: 500, lineHeight: 1.15},
  label: {fontSize: 22, fontWeight: 600, lineHeight: 1.15},
  /** Le texte d'une pilule (callout). */
  callout: {fontSize: 28, fontWeight: 600, lineHeight: 1.15},
  /** Une ligne de liste à coche. */
  list: {fontSize: 32, fontWeight: 600, lineHeight: 1.2},
  /** La signature de fin. */
  tagline: {fontSize: 34, fontWeight: 500, lineHeight: 1.2},
} as const;
