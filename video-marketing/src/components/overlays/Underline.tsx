import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {easeOut, phase} from '../../animation';
import {COLORS} from '../../brand';

/** Un trait orange qui se tire sous un mot, de gauche à droite. `offset` l'éloigne du texte. */
export const Underline: React.FC<{
  at: number;
  x: number | string;
  y: number | string;
  width: number | string;
  color?: string;
  thickness?: number;
  offset?: number;
  dur?: number;
}> = ({at, x, y, width, color = COLORS.orange, thickness = 5, offset = 0, dur = 0.5}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = easeOut(phase(frame / fps, at, dur));
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height: thickness,
        marginTop: offset,
        borderRadius: thickness,
        background: color,
        transform: `scaleX(${p})`,
        transformOrigin: 'left center',
      }}
    />
  );
};
