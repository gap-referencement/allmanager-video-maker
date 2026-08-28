/**
 * Les couleurs du brand kit v2.3 (`video-demo/brand-kit/tokens.json`) et du style
 * guide du site (https://all-manager-ed1584.webflow.io/template-pages/style-guide).
 * Aucun hexadécimal de l'habillage ne s'écrit ailleurs que dans ce fichier ; ceux du
 * produit reconstitué sont dans `src/erp/theme.ts`.
 *
 * Une vidéo marketing est un nouveau support : identité `am.current`, décisions
 * `am.target`. Le bleu du site (`blue`, Primary 200) ne sert qu'aux surfaces
 * décoratives — halos, blobs, dégradés — jamais à un bouton portant du texte blanc :
 * là, c'est P-01 (`action`).
 */
export const COLORS = {
  /** Titres, texte fort, fond sombre. Neutral 800. */
  navy: '#112359',
  /** Texte courant sur fond clair. Neutral 700. */
  text: '#384B78',
  /** Texte secondaire, libellés discrets. Neutral 500. */
  muted: '#8F9CBB',
  /** Fond de page. Neutral 200. */
  page: '#F9FAFD',
  /** Cartes, fenêtres, pilules. Neutral 100. */
  card: '#FFFFFF',
  /** Bordures. Neutral 300. */
  border: '#DCE0EA',
  /** Le bleu du site, Primary 200 — décoratif seulement (P-01). */
  blue: '#4C68FF',
  /** Bleu clair des dégradés et ombres. Primary 100. */
  blueLight: '#A4ADFF',
  /** Le bleu franc du milieu de la nappe, entre `blue` et `cyan`. */
  blueMid: '#3F8DFF',
  /** Surface secondaire cyan. Secondary 200. */
  cyan: '#9FE2FF',
  /** Surface secondaire lavande. Secondary 100. */
  lavender: '#E1E4FF',
  /** Surface secondaire bleu pâle. Secondary 700. */
  sky: '#D2F1FF',
  /** Accent chaud orange. Primary 300. */
  orange: '#FFA87B',
  /** Accent chaud doré. Primary 400. */
  gold: '#FFD178',
  /** Le contour d'une étoile dorée : le doré assombri. */
  goldDeep: '#E8B54A',
  /** Accent vert. Primary 500 — un accent, pas un statut. */
  green: '#14CA74',
  /** Surface secondaire menthe. Secondary 500. */
  mint: '#8FE7BD',
  /** Surface secondaire pêche. Secondary 300. */
  peach: '#FFEEE5',
  /** Surface secondaire crème. Secondary 400. */
  cream: '#FEF3DC',
  /** P-01 : le bleu d'action des nouveaux supports (blanc dessus : 5,33:1). */
  action: '#445DE5',
  /** Voile : le navy à 80 %. Le kit n'a pas de noir. */
  veil: '#112359CC',
  /** Le blanc translucide d'une surface posée sur le navy. */
  onNavyFaint: 'rgba(255, 255, 255, 0.16)',
  /** Le liseré d'une pilule posée sur le navy. */
  onNavyBorder: 'rgba(255, 255, 255, 0.22)',
} as const;

/** Le navy en composantes, pour les ombres dont l'opacité s'anime. */
export const NAVY_RGB = '17, 35, 89';

/** Texte posé sur le navy ou sur le bleu d'action. */
export const ON_NAVY = COLORS.card;

/**
 * Le chrome des appareils reconstitués : les trois pastilles d'une fenêtre macOS. Ce
 * n'est pas la charte, c'est l'appareil — comme le cadre d'un téléphone.
 */
export const DEVICE = {
  dotRed: '#FF5F57',
  dotYellow: '#FEBC2E',
  dotGreen: '#28C840',
} as const;

/**
 * Les dégradés de l'habillage, composés de la palette. Le blob du fond va du cyan au
 * bleu du site ; le fond sombre est le navy éclairé de bleu.
 */
export const GRADIENT = {
  blob: `linear-gradient(135deg, ${COLORS.cyan} 0%, ${COLORS.blue} 60%, ${COLORS.action} 100%)`,
  navy: `linear-gradient(160deg, ${COLORS.navy} 0%, #1B2F8A 55%, ${COLORS.action} 140%)`,
  logoBubble: `linear-gradient(150deg, ${COLORS.blue} 0%, #2B44C9 100%)`,
} as const;
