import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {COLORS, RADIUS, SANS, SHADOW, SPACE, TYPE} from '../../brand';

/**
 * La puce d'étape (« 1 · Note interne »), sous l'encart, alignée sur le bord gauche de
 * la fenêtre : elle dit où l'on en est du parcours sans qu'on ait à le lire dans
 * l'encart. Visible entre `from` et `to` (secondes). Elle a la forme du bouton
 * secondaire du site — blanc, bordé, texte navy, rayon 32.
 */
export const Chip: React.FC<{
  text: React.ReactNode;
  from: number;
  to: number;
  x?: number;
  y?: number;
}> = ({text, from, to, x, y}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) {
    return null;
  }
  const out = Number.isFinite(to)
    ? interpolate(t, [to - 0.3, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    : 1;
  const entering = enterStyle({frame, fps, at: from, lift: 12});

  return (
    <div
      style={{
        position: x === undefined ? 'relative' : 'absolute',
        left: x,
        top: y,
        display: 'inline-block',
        opacity: entering.opacity * out,
        transform: entering.transform,
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        boxShadow: SHADOW.buttonSecondary,
        color: COLORS.navy,
        fontFamily: SANS,
        ...TYPE.label,
        padding: `${SPACE.s8}px ${SPACE.s16}px`,
        borderRadius: RADIUS.buttonSecondary,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};
