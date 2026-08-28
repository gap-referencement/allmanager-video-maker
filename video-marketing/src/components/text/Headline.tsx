import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {blurWindow} from '../../animation';
import {COLORS, ON_NAVY, SAFE, SANS, TYPE} from '../../brand';
import type {HeadlineCue, Tone} from '../../montage';
import {RichText} from './RichText';
import {ScrambleText, scrambleIn, scrambleOut} from './ScrambleText';

/**
 * Le titre d'un chapitre, posé en haut au centre (deux lignes) ou sur le côté d'un
 * appareil (trois lignes). Il se décode de gauche à droite à l'entrée et se dissout
 * de la fin vers le début à la sortie (`ScrambleText`) — l'écriture des titres de la
 * vidéo de référence ; `entrance: 'fade'` pour un fondu simple. Navy sur le fond
 * clair, blanc sur le navy. À la racine de la vidéo : les temps de la cue sont absolus.
 */
export const Headline: React.FC<{cue: HeadlineCue; tone: Tone}> = ({cue, tone}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const t = frame / fps;
  if (t < cue.from || t > cue.to) {
    return null;
  }
  const side = cue.align === 'left' || cue.align === 'right';
  const type = side ? TYPE.headlineSide : TYPE.headline;
  const boxWidth = cue.width ?? (side ? 560 : width - SAFE.x * 2);
  const left = side ? (cue.x ?? (cue.align === 'left' ? 360 : width - 360)) - boxWidth / 2 : SAFE.x;
  const top = cue.y ?? (side ? 300 : SAFE.y + 16);
  const fade = cue.entrance === 'fade';
  const fading = fade ? blurWindow(t, cue.from, cue.to, 0.5, 0.4) : {opacity: 1, filter: undefined};

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: boxWidth,
        textAlign: 'center',
        fontFamily: SANS,
        ...type,
        color: tone === 'navy' ? ON_NAVY : COLORS.navy,
        opacity: fading.opacity,
        filter: fading.filter,
      }}
    >
      {fade ? (
        <RichText text={cue.text} />
      ) : (
        <ScrambleText text={cue.text} pIn={scrambleIn(t, cue.from, cue.text)} pOut={scrambleOut(t, cue.to)} />
      )}
    </div>
  );
};
