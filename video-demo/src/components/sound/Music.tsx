import React from 'react';
import {Html5Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {MusicCue, Track} from '../../audio';
import {TRACKS} from '../../audio';

/**
 * La musique de fond : une piste du catalogue (`src/audio/tracks.ts`), posée à la
 * racine de la vidéo, hors de toute `<Sequence>`, du premier au dernier frame.
 *
 * Elle entre en fondu sous la carte-titre et **finit avec la vidéo** : le fondu de
 * sortie se cale sur la fin de la composition, quel que soit le montage — jamais une
 * coupe sèche sur la carte de fin. Si la piste est plus courte que la vidéo, elle
 * boucle ; `loopVolumeCurveBehavior="extend"` garde alors un frame qui continue de
 * compter d'une boucle à l'autre, sans quoi le fondu de sortie ne tomberait jamais.
 *
 * Les fichiers sont normalisés à −18 LUFS à l'ingestion (`scripts/music-add.mjs`) :
 * `level` 1 est le lit discret d'une vidéo, et il vaut pour toutes les pistes.
 */
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Music: React.FC<
  MusicCue & {
    /** Secondes du fondu d'entrée, depuis le premier frame. */
    fadeIn?: number;
    /** Secondes du fondu de sortie, qui s'achève sur le dernier frame. */
    fadeOut?: number;
  }
> = ({track, level = 1, fadeIn = 1, fadeOut = 3}) => {
  const {fps, durationInFrames} = useVideoConfig();
  // Élargi à `Track` : le catalogue est `as const`, et `startAt` n'existe que sur certaines pistes.
  const piece: Track = TRACKS[track];
  const total = durationInFrames / fps;
  const startAt = piece.startAt ?? 0;
  // Un fondu nul ferait une plage vide pour `interpolate` : au moins un frame.
  const enter = Math.max(fadeIn, 1 / fps);
  const leave = Math.max(fadeOut, 1 / fps);

  const volume = (frame: number) => {
    const t = frame / fps;
    const envelope = Math.min(
      interpolate(t, [0, enter], [0, 1], CLAMP),
      interpolate(t, [total - leave, total], [1, 0], CLAMP)
    );
    return Math.min(1, Math.max(0, level)) * envelope;
  };

  return (
    <Html5Audio
      name={`♪ ${piece.title}`}
      src={staticFile(`brand/music/${piece.file}`)}
      volume={volume}
      loop={piece.duration - startAt < total}
      loopVolumeCurveBehavior="extend"
      trimBefore={Math.round(startAt * fps)}
    />
  );
};
