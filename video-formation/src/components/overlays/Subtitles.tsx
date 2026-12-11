import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, SAFE, SANS, TYPE} from '../../brand';
import type {Spoken} from '../../montage';
import {SUBTITLES} from '../../montage';

/**
 * Les sous-titres : ce que la voix est en train de dire, sur deux lignes au plus, dans
 * la bande **sous** la fenêtre — jamais sur l'écran, où ils cacheraient ce qu'on montre.
 * En navy sur le fond blanc, à la taille que le kit impose pour rester lisible sans le
 * son et sur téléphone.
 *
 * Ils ne sont pas saisis : ils viennent du texte de la voix, découpés et datés sur
 * l'audio par `cli voice`. Un sous-titre n'apparaît donc jamais avant le mot qu'il porte.
 */
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Subtitles: React.FC<{track: Spoken[]}> = ({track}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  let shown: {lines: string[]; from: number; to: number} | null = null;
  for (const line of track) {
    if (t < line.at || t > line.at + line.duration + 0.4) {
      continue;
    }
    for (const cue of line.cues) {
      const from = line.at + cue.from;
      const to = line.at + cue.to;
      if (t >= from && t <= to) {
        shown = {lines: cue.lines, from, to};
      }
    }
  }
  if (!shown) {
    return null;
  }
  const opacity = Math.min(
    interpolate(t, [shown.from, shown.from + 0.12], [0, 1], CLAMP),
    interpolate(t, [shown.to - 0.1, shown.to], [1, 0], CLAMP)
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.x,
        right: SAFE.x,
        bottom: SUBTITLES.bottom,
        height: SUBTITLES.lineHeight * SUBTITLES.lines,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        opacity,
      }}
    >
      {shown.lines.map((text, i) => (
        <div
          key={i}
          style={{
            fontFamily: SANS,
            ...TYPE.subtitle,
            lineHeight: `${SUBTITLES.lineHeight}px`,
            color: COLORS.navy,
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
};
