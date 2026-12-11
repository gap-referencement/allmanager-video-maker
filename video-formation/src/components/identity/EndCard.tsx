import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {enterStyle} from '../../animation';
import {COLORS, SAFE, SANS, SPACE, TYPE} from '../../brand';
import type {EndItem} from '../../montage';
import {SUBTITLES} from '../../montage';
import {Badge} from '../buttons/Badge';
import {Wallpaper} from '../surfaces/Wallpaper';
import {Title} from '../text/Title';

/**
 * La carte de fin : un titre et la liste de ce qu'il faut retenir (une pastille, un
 * libellé, une ligne de détail), posés d'un bloc — un aide-mémoire, pas une signature.
 * Un cartouche peut la clore (`footer`), pour renvoyer à la vidéo suivante.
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
          padding: `${SAFE.y}px ${SAFE.x}px ${SUBTITLES.height}px`,
        }}
      >
        <Title variant="title" at={0.2}>
          {title}
        </Title>
        <div style={{display: 'flex', flexDirection: 'column', gap: SPACE.s32}}>
          {items.map((item, i) => (
            <div
              key={i}
              style={{
                ...enterStyle({frame, fps, at: 0.3, lift: 0}),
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
