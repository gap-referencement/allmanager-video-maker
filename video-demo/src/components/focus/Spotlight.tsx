import React, {useId} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../../brand';
import type {Rect, Spot} from '../../montage';

/**
 * Assombrit tout sauf les rectangles ciblés (`Spot`, dans `montage/scenes` — coordonnées
 * en fraction de l'image), entre `from` et `to` (secondes). À placer DANS le conteneur
 * zoomé pour qu'il suive le zoom — il prend la taille de son conteneur.
 */

/** Les trous du voile épousent l'UI filmée, pas la charte : petit rayon fixe. */
const HOLE_RADIUS = 8;
/** Marge autour de la zone, en fraction du conteneur. */
const PAD = {x: 0.004, y: 0.008};

const pct = (value: number) => `${value * 100}%`;

const holeOf = (rect: Rect) => ({
  x: pct(rect.x - PAD.x),
  y: pct(rect.y - PAD.y),
  width: pct(rect.width + PAD.x * 2),
  height: pct(rect.height + PAD.y * 2),
});

export const Spotlight: React.FC<{spots: Spot[]}> = ({spots}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const id = useId();
  const t = frame / fps;

  return (
    <>
      {spots.map((spot, i) => {
        const a = Math.min(1, Math.max(0, Math.min((t - spot.from) / 0.3, (spot.to - t) / 0.25)));
        if (a <= 0.001) {
          return null;
        }
        const maskId = `spot-${id}-${i}`;
        return (
          <svg key={i} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: a}}>
            <defs>
              <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
                <rect x="0" y="0" width="100%" height="100%" fill="white" />
                {spot.rects.map((rect, j) => (
                  <rect key={j} {...holeOf(rect)} rx={HOLE_RADIUS} fill="black" />
                ))}
              </mask>
            </defs>
            <rect x="0" y="0" width="100%" height="100%" fill={COLORS.veil} mask={`url(#${maskId})`} />
            {spot.outline
              ? spot.rects.map((rect, j) => (
                  <rect
                    key={`outline-${j}`}
                    {...holeOf(rect)}
                    rx={HOLE_RADIUS}
                    fill="none"
                    stroke={spot.outline}
                    strokeWidth={3}
                  />
                ))
              : null}
          </svg>
        );
      })}
    </>
  );
};
