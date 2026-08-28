import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {easeOut, phase} from '../../animation';
import {MOBILE} from '../theme';

const DEFAULT_LENGTH = 900;

/**
 * Une signature qui se trace au doigt à partir de `at`, en `dur` secondes : un trait
 * continu, tremblé comme une vraie. `length` est la longueur du tracé, qui commande le
 * `strokeDasharray` : la donner avec un `path` sur mesure, sinon la signature se
 * termine trop tôt ou jamais.
 */
export const SignaturePad: React.FC<{
  width: number;
  height: number;
  at: number;
  dur?: number;
  path?: string;
  length?: number;
  stroke?: string;
}> = ({
  width,
  height,
  at,
  dur = 1.6,
  length = DEFAULT_LENGTH,
  path = 'M18 70 C 30 20, 48 18, 52 46 C 55 64, 40 74, 34 62 C 30 52, 48 40, 70 38 C 90 36, 96 52, 84 58 C 76 62, 80 44, 100 40 C 118 36, 126 50, 118 62 C 112 70, 100 66, 104 54 C 108 44, 130 34, 150 42',
  stroke = MOBILE.text,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = easeOut(phase(frame / fps, at, dur));
  return (
    <svg width={width} height={height} viewBox="0 0 170 90" style={{display: 'block'}}>
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - p)}
      />
    </svg>
  );
};
