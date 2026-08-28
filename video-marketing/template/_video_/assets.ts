import type {AssetManifest} from '../../src/assets/manifest';
import {SHARED_ASSETS} from '../../src/assets/manifest';

/**
 * Les médias venus d'ailleurs que de l'ERP dont cette vidéo a besoin : les partagés
 * (`SHARED_ASSETS`, dans `public/assets/`) et les siens (dans `public/_video_/`).
 * `npm run assets -- _video_` dit ce qui manque ; `<Asset spec={ASSETS.x}>` dessine
 * l'emplacement en attendant.
 */
export const ASSETS = {
  antoine: SHARED_ASSETS.antoine,
  chantier: {
    file: '_video_/chantier.mp4',
    kind: 'video',
    note: 'Une vidéo verticale de chantier (9:16, ≥ 1080 px de haut, sans son)',
    width: 1080,
    height: 1920,
  },
} as const satisfies AssetManifest;
