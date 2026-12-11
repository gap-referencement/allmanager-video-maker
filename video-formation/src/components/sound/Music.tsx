import React from 'react';
import {Html5Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {MusicCue} from '../../audio';
import {TRACKS, isGenerated} from '../../audio';

/**
 * La musique de fond : la piste que le plan déclare — une ambiance du catalogue
 * (`src/audio/tracks.ts`) ou une piste générée pour cette vidéo — posée à la racine de
 * la vidéo, hors de toute `<Sequence>`, du premier au dernier frame.
 *
 * Elle entre en fondu sous la carte-titre et **finit avec la vidéo** : le fondu de
 * sortie se cale sur la fin de la composition, quel que soit le montage — jamais une
 * coupe sèche sur la carte de fin. Une piste du catalogue plus courte que la vidéo
 * boucle ; `loopVolumeCurveBehavior="extend"` garde alors un frame qui continue de
 * compter d'une boucle à l'autre, sans quoi le fondu de sortie ne tomberait jamais. Une
 * piste générée, elle, fait déjà la longueur de la vidéo : elle ne boucle pas.
 *
 * Toutes les pistes sont normalisées à −18 LUFS avant d'arriver ici (`scripts/music-add.mjs`
 * pour le catalogue, la génération pour les autres) : `level` 1 est le lit discret d'une
 * vidéo, et il vaut pour toutes.
 */
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type Piece = {name: string; src: string; duration: number; startAt: number; loops: boolean};

const pieceOf = (cue: MusicCue): Piece =>
  isGenerated(cue)
    ? {name: '♪ musique de la vidéo', src: staticFile(cue.file), duration: cue.duration, startAt: 0, loops: false}
    : {
        name: `♪ ${TRACKS[cue.track].title}`,
        src: staticFile(`brand/music/${TRACKS[cue.track].file}`),
        duration: TRACKS[cue.track].duration,
        // Élargi : le catalogue est `as const`, et `startAt` n'existe que sur certaines pistes.
        startAt: (TRACKS[cue.track] as {startAt?: number}).startAt ?? 0,
        loops: true,
      };

export const Music: React.FC<{
  cue: MusicCue;
  /** Secondes du fondu d'entrée, depuis le premier frame. */
  fadeIn?: number;
  /** Secondes du fondu de sortie, qui s'achève sur le dernier frame. */
  fadeOut?: number;
}> = ({cue, fadeIn = 1, fadeOut = 3}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const piece = pieceOf(cue);
  const level = cue.level ?? 1;
  const total = durationInFrames / fps;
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
      name={piece.name}
      src={piece.src}
      volume={volume}
      loop={piece.loops && piece.duration - piece.startAt < total}
      loopVolumeCurveBehavior="extend"
      trimBefore={Math.round(piece.startAt * fps)}
    />
  );
};
