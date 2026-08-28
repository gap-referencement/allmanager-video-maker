import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {COLORS, ON_NAVY, RADIUS, SANS, SHADOW, SPACE, TYPE} from '../../brand';

/**
 * Le cartouche du site (`.badge`), dans ses trois variantes : `tertiary` — la pastille
 * cyan au-dessus du titre d'un hero (« Conçu par des menuisiers, pour les menuisiers »),
 * `primary` — bleu d'action, texte blanc, pour une étiquette qui affirme (« Nouveau »,
 * « Disponible dès maintenant »), `secondary` — blanc bordé, texte navy.
 */
export type BadgeVariant = 'tertiary' | 'primary' | 'secondary';

const VARIANTS: Record<BadgeVariant, React.CSSProperties> = {
  tertiary: {background: COLORS.cyan, color: COLORS.navy},
  primary: {background: COLORS.action, color: ON_NAVY},
  secondary: {background: COLORS.page, color: COLORS.navy, border: `1px solid ${COLORS.border}`},
};

export const Badge: React.FC<{children: React.ReactNode; variant?: BadgeVariant; at?: number}> = ({
  children,
  variant = 'tertiary',
  at = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        ...enterStyle({frame, fps, at}),
        display: 'inline-block',
        fontFamily: SANS,
        ...TYPE.label,
        padding: `${SPACE.s12}px ${SPACE.s24}px`,
        borderRadius: RADIUS.button,
        boxShadow: SHADOW.buttonSecondary,
        ...VARIANTS[variant],
      }}
    >
      {children}
    </div>
  );
};
