import type {CSSProperties} from 'react';
import React from 'react';
import '../fonts';
import {ERP} from '../theme';

/**
 * La racine d'un écran de l'ERP reconstitué, dans ses propres pixels : Mulish, le
 * fond de page, la couleur de texte. Tout ce qui est dedans se place en absolu ou en
 * flux, aux pixels de `size`.
 */
export const ErpScreen: React.FC<{
  size: {width: number; height: number};
  children: React.ReactNode;
  style?: CSSProperties;
}> = ({size, children, style}) => (
  <div
    style={{
      position: 'relative',
      width: size.width,
      height: size.height,
      background: ERP.background,
      fontFamily: ERP.font,
      color: ERP.text,
      fontSize: 14,
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
  </div>
);
