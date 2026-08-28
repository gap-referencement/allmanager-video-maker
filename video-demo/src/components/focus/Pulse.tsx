import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {smoothstep} from '../../animation';
import {COLORS} from '../../brand';
import type {Rect} from '../../montage';

/**
 * Marque une ou plusieurs zones de l'écran au moment où quelque chose y apparaît :
 * un halo part de la zone et s'ouvre, deux fois.
 *
 * C'est ce qui transforme « il s'est passé quelque chose quelque part » en « regarde
 * ici, et là aussi ». Sur plusieurs zones, les halos partent **ensemble** — c'est la
 * simultanéité qui fait comprendre le lien.
 *
 * Coordonnées en fractions du conteneur (`STAGE.spot(rect)`) : à placer DANS le
 * conteneur zoomé, pour que les repères suivent l'écran.
 */
export const Pulse: React.FC<{
  rects: Rect[];
  /** Seconde à laquelle la pulsation démarre. */
  at: number;
  times?: number;
}> = ({rects, at, times = 2}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const elapsed = frame / fps - at;
  const period = 0.9;
  if (elapsed < 0 || elapsed > times * period) {
    return null;
  }
  const wave = smoothstep((elapsed % period) / period);

  return (
    <>
      {rects.map((rect, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${rect.x * 100}%`,
            top: `${rect.y * 100}%`,
            width: `${rect.width * 100}%`,
            height: `${rect.height * 100}%`,
            // Épouse le surlignage du produit filmé, pas un rayon de la charte.
            borderRadius: 4,
            outline: `3px solid ${COLORS.action}`,
            outlineOffset: wave * 18,
            opacity: 1 - wave,
          }}
        />
      ))}
    </>
  );
};
