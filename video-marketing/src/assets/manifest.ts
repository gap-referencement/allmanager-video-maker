/**
 * Les médias qui viennent d'ailleurs que de l'ERP : un logo partenaire, une mascotte,
 * une photo ou une vidéo de chantier, un pictogramme. Une vidéo les déclare dans son
 * `assets.ts` ; `<Asset>` les affiche depuis `public/`, et pose un emplacement
 * visible tant que le fichier manque — la vidéo se construit sans attendre, et
 * `npm run assets -- <slug>` liste ce qui reste à fournir.
 *
 * Les fichiers partagés par toutes les vidéos (logos partenaires, mascotte) vivent
 * dans `public/assets/` ; ceux d'une seule vidéo dans `public/<slug>/`.
 */
export type AssetKind = 'image' | 'video';

export type AssetSpec = {
  /** Le chemin dans `public/` : `assets/partenaires/prodevis.png`, `ma-video/chantier.mp4`. */
  file: string;
  kind: AssetKind;
  /** Ce qu'on attend, pour la personne qui fournit le fichier : format, fond, dimensions. */
  note: string;
  /** Les dimensions attendues, pour dessiner l'emplacement à la bonne taille. */
  width?: number;
  height?: number;
};

export type AssetManifest = Record<string, AssetSpec>;

/** Les médias partagés par toutes les vidéos marketing. Les fichiers sont à déposer dans `public/assets/`. */
export const SHARED_ASSETS = {
  antoine: {
    file: 'assets/mascotte/antoine.png',
    kind: 'image',
    note: 'La mascotte Antoine (robot), détourée, fond transparent, ≥ 900 px de haut',
    width: 520,
    height: 900,
  },
  prodevis: {
    file: 'assets/partenaires/prodevis.png',
    kind: 'image',
    note: 'Logo Prodevis en blanc, fond transparent, ≥ 400 px de large',
    width: 400,
    height: 120,
  },
  herculepro: {
    file: 'assets/partenaires/herculepro.png',
    kind: 'image',
    note: 'Logo HerculePro en blanc, fond transparent, ≥ 400 px de large',
    width: 400,
    height: 120,
  },
  google: {
    file: 'assets/partenaires/google.png',
    kind: 'image',
    note: 'Le « G » de Google, fond transparent, 512 px',
    width: 512,
    height: 512,
  },
  pagesjaunes: {
    file: 'assets/partenaires/pagesjaunes.png',
    kind: 'image',
    note: 'Le carré PagesJaunes, fond transparent, 512 px',
    width: 512,
    height: 512,
  },
} as const satisfies AssetManifest;
