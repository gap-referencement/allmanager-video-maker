import type {TrackId} from './tracks';

/**
 * Ce qu'un `plan.ts` déclare pour la musique : la piste, et ce qui ne se déduit pas
 * du montage. `<Music>` joue.
 */
export type MusicCue = {
  track: TrackId;
  /** 0..1 — 1 est le niveau normalisé ; ne pas monter au-dessus. */
  level?: number;
};
