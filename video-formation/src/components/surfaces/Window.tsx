import React from 'react';
import {COLORS, SHADOW} from '../../brand';
import type {Rect} from '../../montage';

/** Le rayon d'une fenêtre de navigateur, pas celui d'une carte du site : l'écran doit se lire comme un écran. */
const WINDOW_RADIUS = 10;

/**
 * Le cadre qui porte l'écran, posé sur le `<Wallpaper>` : une bordure fine, une ombre à
 * peine visible, et tout ce qu'il contient est rogné à ses bords. C'est **dedans** que
 * la caméra cadre (`<Camera viewport={…}>`) : le cadre ne bouge jamais, l'écran glisse
 * derrière. La puce et les sous-titres vivent autour, jamais dessus.
 */
export const Window: React.FC<{rect: Rect; children: React.ReactNode}> = ({rect, children}) => (
  <div
    style={{
      position: 'absolute',
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
      borderRadius: WINDOW_RADIUS,
      overflow: 'hidden',
      background: COLORS.card,
      boxShadow: SHADOW.card,
      outline: `1px solid ${COLORS.border}`,
    }}
  >
    {children}
  </div>
);
