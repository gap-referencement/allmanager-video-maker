import React from 'react';
import {hash01} from '../../animation';
import {MOBILE} from '../theme';

/**
 * Un motif de QR code déterministe : trois repères et une trame pseudo-aléatoire.
 * Il ressemble à un QR code et n'encode rien — c'est ce qu'il faut : personne ne le
 * scanne à l'écran, et un vrai code mènerait quelque part.
 */
export const QrCode: React.FC<{size: number; seed?: number; color?: string}> = ({
  size,
  seed = 7,
  color = MOBILE.text,
}) => {
  const n = 25;
  const cell = size / n;
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) {
        continue;
      }
      if (hash01(x, y, seed) > 0.55) {
        cells.push(<rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill={color} />);
      }
    }
  }
  const finderAt = (x: number, y: number) => (
    <g key={`f-${x}-${y}`}>
      <rect x={x * cell} y={y * cell} width={7 * cell} height={7 * cell} fill={color} />
      <rect x={(x + 1) * cell} y={(y + 1) * cell} width={5 * cell} height={5 * cell} fill={MOBILE.card} />
      <rect x={(x + 2) * cell} y={(y + 2) * cell} width={3 * cell} height={3 * cell} fill={color} />
    </g>
  );
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{display: 'block'}}>
      <rect width={size} height={size} fill={MOBILE.card} />
      {cells}
      {finderAt(0, 0)}
      {finderAt(n - 7, 0)}
      {finderAt(0, n - 7)}
    </svg>
  );
};
