import React from 'react';
import {Html5Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {MusicCue} from '../../audio';

/**
 * La musique de fond : la piste générée pour cette vidéo, posée à la racine, hors de
 * toute `<Sequence>`, du premier au dernier frame.
 *
 * Elle entre en fondu sous l'ouverture et **finit avec la vidéo** : le fondu de sortie
 * s'achève sur le dernier frame, quel que soit le montage — jamais une coupe sèche sur
 * la signature. La piste fait déjà la longueur de la vidéo : elle ne boucle pas.
 *
 * Elle est normalisée à −18 LUFS à la génération : `level` 1 est le lit discret d'une
 * vidéo — on ne monte jamais la musique.
 */
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Music: React.FC<{
  cue: MusicCue;
  /** Secondes du fondu d'entrée, depuis le premier frame. */
  fadeIn?: number;
  /** Secondes du fondu de sortie, qui s'achève sur le dernier frame. */
  fadeOut?: number;
}> = ({cue, fadeIn = 1.5, fadeOut = 3}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const total = durationInFrames / fps;
  // Un fondu nul ferait une plage vide pour `interpolate` : au moins un frame.
  const enter = Math.max(fadeIn, 1 / fps);
  const leave = Math.max(fadeOut, 1 / fps);
  const level = cue.level ?? 1;

  const volume = (frame: number) => {
    const t = frame / fps;
    const envelope = Math.min(
      interpolate(t, [0, enter], [0, 1], CLAMP),
      interpolate(t, [total - leave, total], [1, 0], CLAMP)
    );
    return Math.min(1, Math.max(0, level)) * envelope;
  };

  return <Html5Audio name="♪ musique de la vidéo" src={staticFile(cue.file)} volume={volume} />;
};
