/**
 * L'échelle des tailles et graisses, pour du 1080p.
 *
 * Le kit ne fixe pour la vidéo qu'une chose : le sous-titre à 44 px minimum (P-06).
 * Le reste est dérivé de sa hiérarchie web (H1 60/700, H2 36/700, corps 18/500),
 * grossie pour l'écran. Graisses distribuées par le kit : 400, 500, 600, 700 — jamais
 * 300 ni 800. Interligne 1,15, la seule valeur que le kit donne.
 *
 * Le chargement des fichiers de police est dans `fonts.ts`, à côté.
 */
export const TYPE = {
  hero: {fontSize: 96, fontWeight: 700, lineHeight: 1.15},
  title: {fontSize: 60, fontWeight: 700, lineHeight: 1.15},
  lead: {fontSize: 36, fontWeight: 600, lineHeight: 1.15},
  body: {fontSize: 28, fontWeight: 500, lineHeight: 1.15},
  label: {fontSize: 22, fontWeight: 600, lineHeight: 1.15},
  /** P-06 : 44 px minimum, pour rester lisible sans le son et sur téléphone. */
  subtitle: {fontSize: 44, fontWeight: 600, lineHeight: 1.15},
  /** L'encart, en navy sur le fond blanc : au-dessus du minimum de P-06, parce qu'à 44 px il passait pour discret. */
  caption: {fontSize: 52, fontWeight: 700, lineHeight: 1.15},
} as const;
