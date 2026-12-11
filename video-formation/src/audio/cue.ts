import type {TrackId} from './tracks';

/**
 * Ce qu'un `plan.ts` déclare pour la musique. Deux origines, et `<Music>` joue les deux :
 *
 *   {track: 'minimal'}                             une des ambiances du catalogue du socle
 *   {file: 'ma-video/music/piste-1.mp3', duration}  une piste générée POUR cette vidéo
 *
 * Une piste générée est taillée sur le montage — un mouvement par scène, la durée exacte
 * de la vidéo — par `node video-tracker/cli.mjs music demo <slug>` ; elle vit dans
 * `public/<slug>/` avec les autres médias de la vidéo, hors git, et ne boucle jamais.
 *
 * Une vidéo sans musique n'exporte pas `MUSIC` du tout : le plan laisse `music` vide et
 * `npm run qa` attend alors un rendu muet.
 */
export type CatalogCue = {
  track: TrackId;
  /** 0..1 — 1 est le niveau normalisé ; ne pas monter au-dessus. */
  level?: number;
};

/** Le chemin est relatif à `public/`, comme `staticFile` l'attend ; la durée est celle du fichier. */
export type GeneratedCue = {
  file: string;
  duration: number;
  level?: number;
};

export type MusicCue = CatalogCue | GeneratedCue;

export const isGenerated = (cue: MusicCue): cue is GeneratedCue => 'file' in cue;
