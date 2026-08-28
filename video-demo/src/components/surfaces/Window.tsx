import React from 'react';
import {COLORS, RADIUS, SHADOW} from '../../brand';
import type {Rect} from '../../montage';

/**
 * La fenêtre flottante qui porte l'écran, posée sur le `<Wallpaper>` : une carte du
 * site — rayon 24, bordure, ombre portée — et tout ce qu'elle contient est rogné à ses
 * bords. C'est **dedans** que la caméra zoome (`<Camera viewport={…}>`) : le cadre ne
 * bouge jamais, l'écran glisse derrière. Les encarts et les puces vivent autour,
 * jamais dessus.
 */
export const Window: React.FC<{rect: Rect; children: React.ReactNode}> = ({rect, children}) => (
  <div
    style={{
      position: 'absolute',
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
      borderRadius: RADIUS.card,
      overflow: 'hidden',
      background: COLORS.card,
      boxShadow: SHADOW.window,
      outline: `1px solid ${COLORS.border}`,
    }}
  >
    {children}
  </div>
);
