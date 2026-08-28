/**
 * Les couleurs du brand kit v2.3 (`video-demo/brand-kit/tokens.json`). Aucun
 * hexadécimal de l'habillage ne s'écrit ailleurs que dans ce fichier ; ceux du produit
 * reconstitué sont dans `src/erp/theme.ts`, et les encres propres à une feature dans
 * le `ink.ts` de sa vidéo.
 *
 * Une vidéo est un nouveau support : identité `am.current`, décisions `am.target`,
 * jamais la palette Audit (`am.local.audit`). Une valeur absente du kit est signalée
 * comme dérivée. Les états survolé/appuyé du kit (P-03) n'y sont pas : rien ne se
 * survole dans une vidéo.
 */
export const COLORS = {
  // am.current.color — l'identité du site, reprise telle quelle
  /** Titres et zones sombres. */
  navy: '#112359',
  /** Texte courant sur fond clair. */
  text: '#384B78',
  /** Fond principal. */
  page: '#F9FAFD',
  /** Fond des cartes. Le kit l'utilise aussi comme blanc du texte sur bouton. */
  card: '#FFFFFF',
  /** Bordures secondaires et séparateurs. */
  border: '#DCE0EA',
  /** Bleu clair des dégradés et ombres. */
  blueLight: '#A4ADFF',
  /** Surface secondaire cyan. */
  cyan: '#9FE2FF',
  /** Surface secondaire lavande. */
  lavender: '#E1E4FF',
  /** Accent chaud orange. */
  orange: '#FFA87B',
  /** Accent chaud doré. */
  gold: '#FFD178',
  /** Accent vert. Ce n'est PAS une couleur de statut : le kit l'interdit. */
  green: '#14CA74',

  // am.target — décisions adoptées pour tout nouveau support
  /**
   * P-01 : bleu d'action des nouveaux supports (blanc dessus : 5,33:1, AA). Le site
   * reste en #4C68FF (4,44:1, sous le seuil) jusqu'à sa reprise — ne pas le réutiliser
   * ici, et ne pas non plus le « corriger » dans un écran reconstitué.
   */
  action: '#445DE5',

  // Dérivé — absent du kit
  /** Voile des spotlights : le navy à 80 %. Le kit n'a pas de noir, on n'en met pas. */
  veil: '#112359CC',
} as const;

/** Texte posé sur le navy. Le kit désigne ce blanc par la couleur de carte. */
export const ON_NAVY = COLORS.card;
