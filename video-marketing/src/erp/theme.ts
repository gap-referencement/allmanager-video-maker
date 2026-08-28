/**
 * Le design de l'ERP **tel qu'il existe** — pas celui du kit. Relevé dans
 * `clients/packages/ui/src/theme/theme.ts` (palette MUI) et dans les styles du front
 * (Mulish). Tout écran reconstitué s'habille ici ; la vidéo autour s'habille avec
 * `src/brand`. Ne jamais mélanger les deux. Aucun hexadécimal du produit ne s'écrit
 * ailleurs qu'ici — sauf les encres propres à une page, dans le `ink.ts` de sa vidéo.
 */
export const ERP = {
  font: "'Mulish', sans-serif",

  primary: '#000054',
  primaryPressed: '#000040',
  /** Le fond d'un bouton d'outil actif : le primary à 8 %. */
  primaryFaint: 'rgba(0, 0, 84, 0.08)',
  secondary: '#0c8ce9',
  /** `secondary.dark` MUI (darken 0.2) : le bouton secondaire enfoncé. */
  secondaryDark: '#0A70BA',
  secondaryFaint: 'rgba(12, 140, 233, 0.12)',
  success: '#47B375',
  /** `success.dark` MUI (darken 0.2) : « Produit suivant », la pastille « Conforme ». */
  successDark: '#398F5E',
  successFaint: 'rgba(71, 179, 117, 0.16)',
  error: '#e64c35',
  /** `error.dark` MUI (darken 0.2). */
  errorDark: '#B83D2A',
  errorFaint: 'rgba(230, 76, 53, 0.14)',
  warning: '#ed6c02',
  /** `warning.dark` MUI (darken 0.2). */
  warningDark: '#BE5602',
  /** `palette.warning.light` du front : la couleur des points de vigilance de l'analyse IA (`views/ai/AssertionTypeColorsAndIcons.tsx`). */
  warningLight: '#ff9800',
  warningFaint: 'rgba(237, 108, 2, 0.14)',
  reserved: '#EC8F1A',
  info: '#0bb2fb',
  infoLight: '#f0f6ff',

  background: '#fafbfb',
  paper: '#ffffff',
  elevation: '#F2F2F2',
  raw: '#f7f7f7',
  divider: '#e3e4ea',
  /** Une ligne de tableau sur deux, ou survolée. */
  rowAlt: '#f5f6fa',

  text: '#000054',
  textSecondary: '#595987',
  textMuted: '#9a9ab4',
  onColor: '#ffffff',

  /** L'en-tête d'un tableau : le primary, texte blanc. */
  tableHead: '#000054',
  tableHeadText: '#ffffff',

  statusBg: '#e3efff',
  stepInactive: '#c9cad6',
  stepInactiveText: '#9a9ab4',
  icon: '#3d3d5c',
  iconDisabled: '#b8b8c8',
  checkboxBorder: '#8a8aa8',

  /** La teinte « IA ». */
  ai: '#eee5ff',
  aiText: '#651AC0',
  /** Bêta et aide. */
  beta: '#CCEAFF',
  betaText: '#004DB8',

  /** Les courbes des statistiques, à relever dans le front si la page en fixe d'autres. */
  chart: {
    area: '#7FB0F5',
    areaFill: 'rgba(127, 176, 245, 0.35)',
    teal: '#7ED3C0',
    tealDark: '#4FB89E',
    line: '#595987',
    grid: '#e3e4ea',
    axis: '#9a9ab4',
  },

  /** Le planning : la trame, les heures non ouvrées, le jour courant. */
  planning: {
    grid: '#e3e4ea',
    night: '#f0f0f3',
    today: '#0c8ce9',
    lane: '#dcdde3',
    /** L'en-tête du jour courant : `info.light` du thème (HEADER_TODAY_BACKGROUND du scheduler). */
    todayHeader: '#f0f6ff',
    /** Les palettes par type d'intervention — `erp-source/clients/apps/erp/src/features/planning/colors.ts`, PALETTE_BY_EVENT_TYPE. */
    installation: {bg: '#FFE7A1', accent: '#756500', border: '#FAD66B'},
    afterSales: {bg: '#FCC9DC', accent: '#760B44', border: '#F5A4C2'},
    measurement: {bg: '#E1EFD3', accent: '#4E5F1A', border: '#627721'},
    delivery: {bg: '#B8DCFB', accent: '#04437C', border: '#91C1EA'},
    collect: {bg: '#E2CFFC', accent: '#603EA6', border: '#C9A8F7'},
  },

  /**
   * Le module Rentabilité — relevé dans `features/rentabilities/components/rentabilityUtils.ts`
   * (`C`), `Table/MarginsCell.tsx`, `SalesSummaryCard/WaterfallChart.tsx`, `RentabilityFilters/StatusPills.tsx`,
   * et les palettes MUI green/orange/red (`@all-manager/ui/colors`) que `colors.ts` (`getTrendColor`) renvoie.
   */
  rentability: {
    /** « Rapport IA » : C.indigo600. */
    aiButton: '#4f46e5',
    /** Les postes de coût : C.merchandise / installation / shippingIcon, et leurs fonds. */
    merchandise: '#6B5CE7',
    merchandiseBg: '#F0EEFF',
    installation: '#E8952A',
    installationBg: '#FFF4E6',
    shipping: '#4A8ED4',
    shippingBg: '#EBF4FF',
    /** La marge nette de la cascade : C.green / C.greenBg ; la barre du graphique : C.marginGreen. */
    margin: '#327E3B',
    marginBg: '#E1F2E6',
    marginChart: '#43a047',
    /** Le prix de vente et le prévu du graphique en cascade : C.indigo950, C.slate400 ; la grille : C.slate200. */
    sellingPrice: '#1e1b4b',
    theo: '#94a3b8',
    grid: '#e2e8f0',
    /** Le fond du sélecteur de vue (C.toggleBg) et de la pilule d'état inactive (C.slate100). */
    toggleBg: '#f0f0f0',
    pillBg: '#f1f5f9',
    dotInProgress: '#B45309',
    dotCompleted: '#15803D',
    /** Les jauges de MarginsCell : rail C.gray200, prévu C.gray400, réel vert / orange / rouge, et leurs textes. */
    track: '#e5e7eb',
    barTheo: '#6b7280',
    barGreen: '#4ade80',
    barOrange: '#fb923c',
    barRed: '#f87171',
    textGreen: '#15803D',
    textOrange: '#B45309',
    textRed: '#B91C1C',
    /** La santé d'un poste (MUI green/orange/red 400, 600, 700, 800, 50). */
    health: {
      green: {light: '#e8f5e9', main: '#66bb6a', bar: '#43a047', text: '#388e3c', dark: '#2e7d32'},
      orange: {light: '#fff3e0', main: '#ffa726', bar: '#fb8c00', text: '#f57c00', dark: '#ef6c00'},
      red: {light: '#ffebee', main: '#ef5350', bar: '#e53935', text: '#d32f2f', dark: '#c62828'},
    },
  },

  viewerBackdrop: '#5b5f66',
  /** L'élévation 1 d'un bouton contained MUI. */
  buttonShadow: '0 1px 2px rgba(0, 0, 84, 0.18)',
  /** L'ombre d'une carte de l'application mobile. */
  mobileCardShadow: '0 1px 4px rgba(0, 0, 84, 0.08)',
  pageShadow: '0 2px 12px rgba(0, 0, 0, 0.35)',
  toolbarShadow:
    '0 5px 5px -3px rgba(0, 0, 0, 0.2), 0 8px 10px 1px rgba(0, 0, 0, 0.14), 0 3px 14px 2px rgba(0, 0, 0, 0.12)',
} as const;

/**
 * L'application mobile des techniciens (`erp-source/clients/apps/technician-portal`), telle
 * qu'elle existe. Elle prend le thème MUI de l'ERP (`App.tsx` : `lightTheme` de
 * `@all-manager/ui`) — mêmes primary, secondary, fonds, texte, séparateurs — et pose
 * ses propres surfaces : en-tête blanc bordé (`AppHeader.tsx`, titre h3 en
 * `primary.main`, réglages en `text.secondary`), barre du bas grise
 * (`InterventionBottomBar.tsx`, `background.elevation1`, actions en `primary`, bouton
 * rond en `secondary`), cartes de section blanches rayon 10 (`SectionCard.tsx`),
 * commentaires sur `background.elevation1`. Les couleurs d'état viennent de
 * `InterventionStatusLine/statusVisuals.ts` ; le voile d'une boîte de dialogue est
 * le Backdrop MUI par défaut.
 */
export const MOBILE = {
  font: "'Mulish', sans-serif",
  /** `AppHeader` : `background.paper`, bordure `divider`, titre `primary.main`. */
  header: '#ffffff',
  headerText: '#000054',
  /** `secondary.main` : bouton rond de la barre du bas, boutons « Itinéraire », commentaires, filtre de la liste. */
  accent: '#0c8ce9',
  accentText: '#ffffff',
  /** `primary.main` : titres, icônes de la barre du bas, boutons contenus des médias. */
  primary: '#000054',
  primaryText: '#ffffff',
  /** `background.default` : le fond des pages. */
  background: '#fafbfb',
  /** `background.paper` : cartes de section, feuille du bas de la liste, en-tête. */
  card: '#ffffff',
  /** `background.elevation1` : la barre du bas, le fond d'un commentaire. */
  elevation: '#F2F2F2',
  text: '#000054',
  textSecondary: '#595987',
  divider: '#e3e4ea',
  /** `error.main` : le bouton « Annuler » de la barre du bas, la roue des réglages en « connecté en tant que ». */
  danger: '#e64c35',
  success: '#47B375',
  /** `grey.400` : la poignée de la feuille du bas. */
  grabber: '#bdbdbd',
  /** Backdrop MUI par défaut, derrière une boîte de dialogue. */
  overlay: 'rgba(0, 0, 0, 0.5)',
  /** Les couleurs d'état d'une intervention (`statusVisuals.ts`) : épingles de la carte, ligne d'état, cartes de la liste. */
  state: {
    toPlan: '#9A9999',
    planned: '#6195C8',
    started: '#74A371',
    signed: '#C7BF81',
    done: '#426A78',
    claim: '#C34C4C',
  },
  /** Une carte routière reconstituée — l'application affiche des tuiles OpenStreetMap : fond, routes, eau, verdure. */
  map: {
    ground: '#eef1e8',
    block: '#e4e7dc',
    road: '#ffffff',
    roadMain: '#ffe3a3',
    water: '#bfe0f5',
    green: '#cfe8c3',
    pin: '#6195C8',
  },
} as const;

/**
 * L'espace client (`erp-source/clients/apps/customer-portal`), tel qu'il existe : le thème MUI
 * commun de `@all-manager/ui` — le menuisier peut y poser ses propres primary et
 * secondary (`features/theme/buildPortalTheme.ts`), on montre les couleurs par
 * défaut — et les pastilles d'état de `src/theme/statusColors.ts` (fond / texte).
 * L'en-tête du portail (`components/layout/PortalHeader/`) est blanc bordé, les CTA
 * de paiement sont en `secondary`, les montants en `primary`.
 */
export const PORTAL = {
  font: "'Mulish', sans-serif",
  primary: '#000054',
  secondary: '#0c8ce9',
  /** `secondary.dark` MUI (darken 0.2) : le bouton secondaire enfoncé. */
  secondaryDark: '#0A70BA',
  secondaryFaint: 'rgba(12, 140, 233, 0.12)',
  background: '#fafbfb',
  paper: '#ffffff',
  elevation: '#F2F2F2',
  divider: '#e3e4ea',
  text: '#000054',
  textSecondary: '#595987',
  textMuted: '#9a9ab4',
  onColor: '#ffffff',
  success: '#47B375',
  /** Une alerte MUI `success` (fond, texte) et `info`. */
  alertSuccessBg: '#edf7ed',
  alertSuccessText: '#1e4620',
  alertInfoBg: '#e5f6fd',
  alertInfoText: '#014361',
  /** `statusColors.ts` : status_blue, status_green, status_red, status_orange, status_grey. */
  status: {
    blue: {bg: '#eff6ff', text: '#1e40af'},
    green: {bg: '#e8f5e9', text: '#2e7d32'},
    red: {bg: '#ffebee', text: '#b71c1c'},
    orange: {bg: '#fefce8', text: '#854d0e'},
    grey: {bg: '#f9fafb', text: '#1f2937'},
  },
} as const;
