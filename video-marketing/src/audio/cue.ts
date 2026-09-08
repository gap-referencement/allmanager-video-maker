/**
 * Ce qu'un `plan.ts` déclare pour la musique : une piste **générée pour cette vidéo**,
 * taillée sur ses chapitres — un mouvement par chapitre, la durée exacte de la vidéo —
 * par `node video-tracker/cli.mjs music marketing <slug>`.
 *
 *   export const MUSIC: MusicCue = {file: 'ma-video/music/piste-1.mp3', duration: 111.5};
 *
 * Le fichier vit dans `public/<slug>/` avec les autres médias de la vidéo, hors git.
 * Une vidéo muette — c'est encore le cas quand la musique se pose au montage de
 * diffusion — laisse simplement `music` absent de `PLAN` : le socle n'a pas de
 * catalogue, une vidéo marketing n'emprunte pas la musique d'une autre.
 */
export type MusicCue = {
  /** Le chemin sous `public/`, comme `staticFile` l'attend. */
  file: string;
  /** La durée du fichier, en secondes — celle de la vidéo, par construction. */
  duration: number;
  /** 0..1 — 1 est le niveau normalisé (−18 LUFS) ; ne pas monter au-dessus. */
  level?: number;
};
