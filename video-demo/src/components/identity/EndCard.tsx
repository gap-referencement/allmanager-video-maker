import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {COLORS, SAFE, SANS, SPACE, TYPE} from '../../brand';
import type {EndItem} from '../../montage';
import {Badge} from '../buttons/Badge';
import {Wallpaper} from '../surfaces/Wallpaper';
import {Title} from '../text/Title';
import {Logo} from './Logo';

/**
 * La carte de fin : le logo, un titre, une légende (une pastille de couleur, un
 * libellé, une ligne de détail) et, en signature, un cartouche bleu (« Disponible dès
 * maintenant »). C'est là qu'on récapitule ce que les couleurs voulaient dire — avec
 * les mots, la pastille ne fait que rappeler l'écran.
 */
export const EndCard: React.FC<{
  title: React.ReactNode;
  items: EndItem[];
  footer?: React.ReactNode;
  fadeIn?: number;
}> = ({title, items, footer, fadeIn = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const opacity = fadeIn > 0 ? interpolate(t, [0, fadeIn], [0, 1], {extrapolateRight: 'clamp'}) : 1;

  return (
    <AbsoluteFill style={{opacity}}>
      <Wallpaper />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: SPACE.s40,
          padding: `${SAFE.y}px ${SAFE.x}px`,
        }}
      >
        <Logo height={40} />
        <Title variant="title" at={0.2}>
          {title}
        </Title>
        <div style={{display: 'flex', flexDirection: 'column', gap: SPACE.s32}}>
          {items.map((item, i) => (
            <div
              key={i}
              style={{
                ...enterStyle({frame, fps, at: 0.4 + i * 0.15}),
                display: 'flex',
                alignItems: 'flex-start',
                gap: SPACE.s24,
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  marginTop: 10,
                  borderRadius: '50%',
                  background: item.dot,
                  boxShadow: `0 0 0 8px ${item.dot}26`,
                  flex: 'none',
                }}
              />
              <div style={{fontFamily: SANS}}>
                <div style={{...TYPE.lead, color: COLORS.navy}}>{item.label}</div>
                <div style={{...TYPE.body, color: COLORS.text}}>{item.detail}</div>
              </div>
            </div>
          ))}
        </div>
        {footer ? (
          <div style={{marginTop: SPACE.s16}}>
            <Badge variant="primary" at={0.9}>
              {footer}
            </Badge>
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
