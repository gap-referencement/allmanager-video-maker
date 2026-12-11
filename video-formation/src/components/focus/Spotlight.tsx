import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../../brand';
import type {Rect, Spot} from '../../montage';

/**
 * Encadre les rectangles ciblés (`Spot`, dans `montage/scenes` — coordonnées en fraction
 * de l'image), entre `from` et `to` (secondes) : un simple trait autour de ce dont la
 * voix parle. Le reste de l'écran reste tel quel — on n'assombrit rien : dans un
 * tutoriel, l'utilisateur doit continuer à voir où il est. À placer DANS le conteneur
 * zoomé pour qu'il suive le cadrage — il prend la taille de son conteneur.
 */

/** Le cadre épouse l'UI filmée, pas la charte : petit rayon fixe. */
const FRAME_RADIUS = 8;
/** Marge autour de la zone, en fraction du conteneur. */
const PAD = {x: 0.004, y: 0.008};

const pct = (value: number) => `${value * 100}%`;

const frameOf = (rect: Rect) => ({
  x: pct(rect.x - PAD.x),
  y: pct(rect.y - PAD.y),
  width: pct(rect.width + PAD.x * 2),
  height: pct(rect.height + PAD.y * 2),
});

export const Spotlight: React.FC<{spots: Spot[]}> = ({spots}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  return (
    <>
      {spots.map((spot, i) => {
        const a = Math.min(1, Math.max(0, Math.min((t - spot.from) / 0.3, (spot.to - t) / 0.25)));
        if (a <= 0.001) {
          return null;
        }
        return (
          <svg key={i} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: a}}>
            {spot.rects.map((rect, j) => (
              <rect
                key={j}
                {...frameOf(rect)}
                rx={FRAME_RADIUS}
                fill="none"
                stroke={spot.outline ?? COLORS.action}
                strokeWidth={3}
              />
            ))}
          </svg>
        );
      })}
    </>
  );
};
