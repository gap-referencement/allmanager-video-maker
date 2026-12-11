/**
 * Le catalogue des musiques du socle : trois ambiances, une par genre de vidéo,
 * choisies et validées le 2026-08-25. Les fichiers vivent dans `public/brand/music/`,
 * suivis par git comme les polices, et normalisés à −18 LUFS par `scripts/music-add.mjs` :
 * un seul réglage de volume vaut pour toutes. Leur licence est dans `LICENSES.md`, à côté.
 *
 * Une vidéo choisit une piste par sa clé (`MUSIC.track` dans `plan.ts`), jamais par un
 * chemin : une clé inconnue ne compile pas. Ajouter une piste = la passer dans
 * `npm run music:add`, l'inscrire ici avec la durée imprimée, et la déclarer dans `LICENSES.md`.
 */
export type Track = {
  /** Le nom du fichier dans `public/brand/music/`. */
  file: string;
  title: string;
  artist: string;
  /** La page d'où la piste vient — c'est aussi la preuve de licence. */
  source: string;
  licence: 'Pixabay Content License' | 'Mixkit License';
  /** La durée du fichier, en secondes — `<Music>` boucle si la vidéo est plus longue. */
  duration: number;
  /** Secondes à sauter au début : une intro trop marquée pour passer sous une carte-titre. */
  startAt?: number;
  /** L'ambiance, pour choisir sans réécouter. */
  mood: string;
  /** Le genre pour lequel elle est faite. */
  fits: string;
};

export const TRACKS = {
  /** Le défaut d'une fonctionnalité : « nouveau, et ça marche ». Assez longue pour un changelog. */
  'corporate-upbeat': {
    file: 'corporate-upbeat.mp3',
    title: 'Upbeat Corporate Technology',
    artist: 'Grand_Project (Roman Dudchyk)',
    source: 'https://pixabay.com/music/corporate-upbeat-corporate-technology-191949/',
    licence: 'Pixabay Content License',
    duration: 183,
    mood: 'confiant, lumineux, pro',
    fits: 'fonctionnalité (défaut) · changelog',
  },
  /** Calme, épuré : on lit beaucoup. */
  minimal: {
    file: 'minimal.mp3',
    title: 'Minimal',
    artist: 'PaulYudin',
    source: 'https://pixabay.com/music/corporate-minimal-164833/',
    licence: 'Pixabay Content License',
    duration: 118,
    mood: 'calme, épuré, posé',
    fits: 'tutoriel · pas-à-pas',
  },
  /** Moderne, électronique, optimiste : une release. */
  'tech-innovation': {
    file: 'tech-innovation.mp3',
    title: 'Technology Innovation',
    artist: 'PaulYudin',
    source: 'https://pixabay.com/music/corporate-technology-innovation-113978/',
    licence: 'Pixabay Content License',
    duration: 146,
    mood: 'moderne, électronique, optimiste',
    fits: 'changelog · release',
  },
} as const satisfies Record<string, Track>;

export type TrackId = keyof typeof TRACKS;
