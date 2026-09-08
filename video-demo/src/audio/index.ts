/**
 * Le son d'une vidéo : le catalogue des musiques du socle, et ce qu'un plan en
 * déclare. Le composant qui joue est `<Music>`, dans `components/sound/`. Une vidéo
 * importe depuis `'../../src/audio'`.
 *
 *   tracks.ts   TRACKS — trois ambiances, une par genre, normalisées et sous licence
 *   cue.ts      MusicCue — la piste choisie (du catalogue ou générée) et son niveau
 */
export * from './cue';
export * from './tracks';
