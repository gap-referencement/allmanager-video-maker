import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, hash01} from '../../animation';
import {MOBILE} from '../theme';

/**
 * Une carte reconstituée — pas une tuile Google : des îlots, des routes, une rivière,
 * dessinés en SVG dans une trame déterministe, et des épingles qui se posent à
 * `pinsAt`. Elle ressemble à une carte sans en être une : personne ne cherche une rue.
 */
const blocks = (seed: number, count: number) =>
  Array.from({length: count}, (_, i) => {
    const a = hash01(seed, i);
    const b = hash01(i, seed, 11);
    return {
      x: a * 100,
      y: b * 100,
      w: 8 + hash01(a, i, 3) * 14,
      h: 6 + hash01(b, i, 5) * 12,
      green: hash01(a, b, 7) > 0.72,
    };
  });

export const MapView: React.FC<{
  width: number;
  height: number;
  pins?: {x: number; y: number; color?: string}[];
  pinsAt?: number;
  seed?: number;
}> = ({width, height, pins = [], pinsAt = 0, seed = 3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const items = blocks(seed, 26);
  return (
    <svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none" style={{display: 'block'}}>
      <rect width={100} height={100} fill={MOBILE.map.ground} />
      {items.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={1.2}
          fill={b.green ? MOBILE.map.green : MOBILE.map.block}
        />
      ))}
      <path d="M-5 62 C 20 55, 40 75, 60 66 S 95 60, 105 70" fill="none" stroke={MOBILE.map.water} strokeWidth={5} />
      <path d="M-5 30 L105 26" stroke={MOBILE.map.road} strokeWidth={3.2} />
      <path d="M-5 30 L105 26" stroke={MOBILE.map.roadMain} strokeWidth={1.4} />
      <path d="M38 -5 L44 105" stroke={MOBILE.map.road} strokeWidth={2.6} />
      <path d="M70 -5 L62 105" stroke={MOBILE.map.road} strokeWidth={2} />
      <path d="M-5 80 L105 88" stroke={MOBILE.map.road} strokeWidth={2} />
      <path d="M-5 12 L105 8" stroke={MOBILE.map.road} strokeWidth={1.6} />
      {pins.map((pin, i) => {
        const p = spring({
          fps,
          frame: frame - Math.round((pinsAt + i * 0.18) * fps),
          config: LIVELY,
          durationInFrames: Math.round(0.6 * fps),
        });
        return (
          <g key={i} transform={`translate(${pin.x} ${pin.y}) scale(${p})`}>
            <path
              d="M0 0 C -4.5 -6, -4.5 -12, 0 -12 C 4.5 -12, 4.5 -6, 0 0 Z"
              fill={pin.color ?? MOBILE.map.pin}
              stroke={MOBILE.card}
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={0} cy={-8} r={2} fill={MOBILE.card} />
          </g>
        );
      })}
    </svg>
  );
};
