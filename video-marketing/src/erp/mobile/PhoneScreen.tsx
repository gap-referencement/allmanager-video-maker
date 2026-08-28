import type {CSSProperties} from 'react';
import React from 'react';
import '../fonts';
import {ERP, MOBILE} from '../theme';

import {PHONE_SCREEN} from './screen';

/** La racine d'un écran de l'application des techniciens, dans ses propres pixels. */
export const PhoneScreen: React.FC<{children: React.ReactNode; style?: CSSProperties; background?: string}> = ({
  children,
  style,
  background = MOBILE.background,
}) => (
  <div
    style={{
      position: 'relative',
      width: PHONE_SCREEN.width,
      height: PHONE_SCREEN.height,
      background,
      fontFamily: MOBILE.font,
      color: MOBILE.text,
      fontSize: 15,
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
  </div>
);

/** La barre du haut de l'application : le symbole, un titre en capitales, une icône à droite. */
export const AppHeader: React.FC<{
  title: React.ReactNode;
  logo?: React.ReactNode;
  right?: React.ReactNode;
  height?: number;
}> = ({title, logo, right, height = 92}) => (
  <div
    style={{
      height,
      background: MOBILE.header,
      borderBottom: `1px solid ${MOBILE.divider}`,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      padding: '0 18px 12px',
      boxSizing: 'border-box',
    }}
  >
    <div style={{width: 34, height: 34, display: 'flex', alignItems: 'center'}}>{logo}</div>
    <div style={{fontSize: 15, fontWeight: 800, letterSpacing: 0.6, color: MOBILE.headerText}}>{title}</div>
    <div style={{width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'flex-end'}}>
      {right}
    </div>
  </div>
);

/** Le bouton principal de l'application, pleine largeur. */
export const MobileButton: React.FC<{
  children: React.ReactNode;
  color?: string;
  pressed?: boolean;
  style?: CSSProperties;
  outlined?: boolean;
}> = ({children, color = MOBILE.accent, pressed = false, style, outlined = false}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 46,
      padding: '0 18px',
      borderRadius: 8,
      background: outlined ? 'transparent' : color,
      color: outlined ? color : MOBILE.accentText,
      border: outlined ? `1.5px solid ${color}` : undefined,
      fontSize: 14,
      fontWeight: 800,
      letterSpacing: 0.3,
      transform: pressed ? 'scale(0.97)' : undefined,
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Une carte de l'application : blanche, rayon 12, ombre légère. */
export const MobileCard: React.FC<{children: React.ReactNode; style?: CSSProperties}> = ({children, style}) => (
  <div
    style={{
      background: MOBILE.card,
      borderRadius: 12,
      boxShadow: ERP.mobileCardShadow,
      padding: 16,
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </div>
);
