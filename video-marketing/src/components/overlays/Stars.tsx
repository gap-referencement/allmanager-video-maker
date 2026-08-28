import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {POP, clamp01} from '../../animation';
import {COLORS} from '../../brand';

/** Cinq étoiles dorées qui se posent une à une, chacune avec un éclat. */
export const Stars: React.FC<{
  at: number;
  x: number;
  y: number;
  count?: number;
  size?: number;
  gap?: number;
  stagger?: number;
}> = ({at, x, y, count = 5, size = 44, gap = 12, stagger = 0.22}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', gap}}>
      {Array.from({length: count}, (_, i) => {
        const start = at + i * stagger;
        if (t < start) {
          return <span key={i} style={{width: size, height: size}} />;
        }
        const p = spring({
          fps,
          frame: frame - Math.round(start * fps),
          config: POP,
          durationInFrames: Math.round(0.6 * fps),
        });
        const burst = clamp01((t - start) / 0.5);
        return (
          <span key={i} style={{position: 'relative', width: size, height: size, display: 'block'}}>
            {burst < 1 ? (
              <svg
                width={size * 2}
                height={size * 2}
                viewBox="-50 -50 100 100"
                style={{position: 'absolute', left: -size / 2, top: -size / 2, opacity: 1 - burst}}
              >
                {Array.from({length: 8}, (_, k) => {
                  const a = (k * Math.PI) / 4;
                  const r1 = 22 + burst * 26;
                  const r2 = r1 + 8;
                  return (
                    <line
                      key={k}
                      x1={Math.cos(a) * r1}
                      y1={Math.sin(a) * r1}
                      x2={Math.cos(a) * r2}
                      y2={Math.sin(a) * r2}
                      stroke={COLORS.gold}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
            ) : null}
            <svg width={size} height={size} viewBox="0 0 24 24" style={{transform: `scale(${p})`, display: 'block'}}>
              <path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                fill={COLORS.gold}
                stroke={COLORS.goldDeep}
                strokeWidth={1}
                strokeLinejoin="round"
              />
            </svg>
          </span>
        );
      })}
    </div>
  );
};
