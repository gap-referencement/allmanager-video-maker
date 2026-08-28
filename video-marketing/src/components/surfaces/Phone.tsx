import type {CSSProperties} from 'react';
import React from 'react';
import {COLORS, SHADOW} from '../../brand';
import type {Rect, Size} from '../../montage';

/** Le cadre d'un téléphone : bleu du site, coins ronds, encoche. `rect` est le cadre entier, en pixels de composition. */
export const PHONE_BEZEL = 11;

export const Phone: React.FC<{
  rect: Rect;
  screen: Size;
  /** Une inclinaison 3D (degrés) : la vue isométrique d'un téléphone posé. */
  tilt?: {x?: number; y?: number; z?: number};
  /** Un flou de profondeur de champ, pour les voisins d'un carrousel. */
  blur?: number;
  opacity?: number;
  scale?: number;
  style?: CSSProperties;
  children: React.ReactNode;
}> = ({rect, screen, tilt, blur = 0, opacity = 1, scale = 1, style, children}) => {
  const innerWidth = rect.width - PHONE_BEZEL * 2;
  const innerHeight = rect.height - PHONE_BEZEL * 2;
  const contentScale = innerWidth / screen.width;
  const radius = Math.round(rect.width * 0.155);
  const transforms = [
    `scale(${scale})`,
    tilt ? `perspective(2600px) rotateX(${tilt.x ?? 0}deg) rotateY(${tilt.y ?? 0}deg) rotateZ(${tilt.z ?? 0}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
        borderRadius: radius,
        background: `linear-gradient(160deg, ${COLORS.blue} 0%, ${COLORS.action} 100%)`,
        boxShadow: SHADOW.phone,
        transform: transforms || undefined,
        transformOrigin: 'center center',
        filter: blur > 0 ? `blur(${blur}px)` : undefined,
        opacity,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: PHONE_BEZEL,
          top: PHONE_BEZEL,
          width: innerWidth,
          height: innerHeight,
          borderRadius: radius - PHONE_BEZEL,
          overflow: 'hidden',
          background: COLORS.card,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: screen.width,
            height: screen.height,
            transform: `scale(${contentScale})`,
            transformOrigin: '0 0',
          }}
        >
          {children}
        </div>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            width: '42%',
            height: Math.round(rect.width * 0.065),
            transform: 'translateX(-50%)',
            background: `linear-gradient(160deg, ${COLORS.blue} 0%, ${COLORS.action} 100%)`,
            borderRadius: `0 0 ${Math.round(rect.width * 0.045)}px ${Math.round(rect.width * 0.045)}px`,
          }}
        />
      </div>
    </div>
  );
};
