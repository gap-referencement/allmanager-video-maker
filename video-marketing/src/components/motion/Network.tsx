import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {easeIn, easeOut, phase} from '../../animation';

/**
 * Des fils de couleur tirés d'un centre vers des points, l'un après l'autre
 * (`at`, `stagger`, `dur`), puis rétractés (`retractAt`). `trim` laisse un vide au
 * bout, pour ne pas entrer dans le rond du pictogramme.
 */
export const Network: React.FC<{
  center: {x: number; y: number};
  points: readonly {x: number; y: number; color: string}[];
  at: number;
  stagger?: number;
  dur?: number;
  trim?: number;
  retractAt?: number;
  retractDur?: number;
  width?: number;
}> = ({center, points, at, stagger = 0.1, dur = 0.5, trim = 0, retractAt, retractDur = 0.6, width = 3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible'}}>
      {points.map((point, i) => {
        const dx = point.x - center.x;
        const dy = point.y - center.y;
        const length = Math.hypot(dx, dy);
        if (length === 0) {
          return null;
        }
        const usable = Math.max(0, length - trim);
        const drawn = easeOut(phase(t, at + i * stagger, dur));
        const retracted = retractAt === undefined ? 0 : easeIn(phase(t, retractAt + i * 0.03, retractDur));
        const visible = drawn * (1 - retracted);
        if (visible <= 0) {
          return null;
        }
        const ex = center.x + (dx / length) * usable * visible;
        const ey = center.y + (dy / length) * usable * visible;
        return (
          <line
            key={i}
            x1={center.x}
            y1={center.y}
            x2={ex}
            y2={ey}
            stroke={point.color}
            strokeWidth={width}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};
