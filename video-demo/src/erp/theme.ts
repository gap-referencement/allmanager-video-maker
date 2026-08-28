/**
 * Le design de l'ERP **tel qu'il existe** — pas celui du kit. Relevé dans
 * `clients/packages/ui/src/theme/theme.ts` (palette MUI) et dans les styles du front
 * (Mulish). Tout écran reconstitué s'habille ici ; la vidéo autour s'habille avec
 * `src/brand`. Ne jamais mélanger les deux : le kit habille la communication, l'ERP
 * est le produit qu'on montre. Aucun hexadécimal du produit ne s'écrit ailleurs qu'ici
 * — sauf les encres propres à une feature, dans le `ink.ts` de sa vidéo.
 */
export const ERP = {
  font: "'Mulish', sans-serif",

  primary: '#000054',
  /** Le bouton principal enfoncé. */
  primaryPressed: '#000040',
  /** Le fond d'un bouton d'outil actif : le primary à 8 %. */
  primaryFaint: 'rgba(0, 0, 84, 0.08)',
  /** Le rail d'un curseur de zoom : le primary à 35 %. */
  primaryMuted: 'rgba(0, 0, 84, 0.35)',
  secondary: '#0c8ce9',
  success: '#47B375',
  /** Le bouton « Produit suivant » de l'écran de contrôle, plus dense que `success`. */
  successDark: '#1e7b4b',
  error: '#e64c35',
  warning: '#ed6c02',

  background: '#fafbfb',
  paper: '#ffffff',
  elevation: '#F2F2F2',
  raw: '#f7f7f7',
  divider: '#e3e4ea',

  text: '#000054',
  textSecondary: '#595987',
  /** Le texte d'un corps d'e-mail dans l'éditeur. */
  editorText: '#1f2a4d',
  /** Le blanc posé sur une couleur pleine : bouton, pastille de compte. */
  onColor: '#ffffff',

  /** Le fond de la pastille de statut (« À contrôler »), en `secondary` dessus. */
  statusBg: '#e3efff',
  /** Une étape du stepper pas encore atteinte : la pastille, puis son libellé. */
  stepInactive: '#c9cad6',
  stepInactiveText: '#9a9ab4',

  /** Les icônes d'une barre d'outils, et leur état désactivé. */
  icon: '#3d3d5c',
  iconDisabled: '#b8b8c8',

  /** La teinte « IA » des panneaux d'anomalies et des suggestions. */
  ai: '#eee5ff',
  aiText: '#651AC0',

  /** Le surlignage d'une anomalie : bordure `secondary`, fond bleu translucide — le texte reste lisible dessous. */
  highlight: '#0c8ce9',
  highlightFill: 'rgba(12, 140, 233, 0.14)',
  /** Le halo bref du surlignage à son apparition, à opacité pleine. */
  highlightGlow: 'rgba(12, 140, 233, 0.35)',

  /** Le fond gris du lecteur PDF, et l'ombre d'une page dedans. */
  viewerBackdrop: '#5b5f66',
  pageShadow: '0 2px 12px rgba(0, 0, 0, 0.35)',
  /** L'ombre MUI (elevation 8) de la barre d'annotation flottante. */
  toolbarShadow:
    '0 5px 5px -3px rgba(0, 0, 0, 0.2), 0 8px 10px 1px rgba(0, 0, 0, 0.14), 0 3px 14px 2px rgba(0, 0, 0, 0.12)',
} as const;
