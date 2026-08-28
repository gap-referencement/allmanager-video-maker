import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {COLORS, SANS, TYPE} from '../../brand';

/** Un titre à l'une des tailles de l'échelle, qui monte en s'opacifiant à l'entrée. */
export const Title: React.FC<{
  children: React.ReactNode;
  variant?: keyof typeof TYPE;
  color?: string;
  at?: number;
}> = ({children, variant = 'title', color = COLORS.navy, at = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        ...enterStyle({frame, fps, at}),
        fontFamily: SANS,
        color,
        ...TYPE[variant],
        margin: 0,
      }}
    >
      {children}
    </div>
  );
};
