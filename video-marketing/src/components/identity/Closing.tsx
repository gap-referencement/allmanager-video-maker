import React from 'react';
import {AbsoluteFill, Img, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {DURATION, LIVELY, clamp01, easeIn, easeOut, phase, smoothstep} from '../../animation';
import {COLORS, SANS, SHADOW, TYPE} from '../../brand';
import {Icon} from '../icons/Icon';
import {Network} from '../motion/Network';
import {tokensOf} from '../text/RichText';
import {LOGO_RATIO, LogoMark, logoFile} from './Logo';
import type {OpeningIcon} from './Opening';

/**
 * La signature : les fils et les pictogrammes de l'ouverture se rétractent dans le
 * symbole, le symbole glisse à gauche et le mot « all manager » se révèle à sa droite
 * — le logo horizontal publié —, puis la ligne de signature arrive mot à mot, et tout
 * s'efface. Les instants sont locaux au chapitre.
 */
export type ClosingTimes = {
  gather: number;
  wordmark: number;
  tagline: number;
  fade: number;
  end: number;
};

const LOGO_HEIGHT = 128;

export const Closing: React.FC<{
  icons: readonly OpeningIcon[];
  tagline: string;
  times: ClosingTimes;
  center?: {x: number; y: number};
}> = ({icons, tagline, times, center = {x: 960, y: 520}}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const gather = easeIn(phase(t, times.gather, 0.9));
  const word = smoothstep(phase(t, times.wordmark, 0.9));
  const logoWidth = LOGO_HEIGHT * LOGO_RATIO;
  const logoLeft = center.x - logoWidth / 2;
  const symbolWidth = LOGO_HEIGHT;
  const markFrom = {x: center.x - 130, y: center.y - 130, size: 260};
  const markTo = {x: logoLeft - 4, y: center.y - LOGO_HEIGHT / 2 - 4, size: LOGO_HEIGHT + 8};
  const fade = 1 - clamp01((t - times.fade) / Math.max(0.3, times.end - times.fade));
  const tokens = tokensOf(tagline);

  return (
    <AbsoluteFill style={{opacity: fade}}>
      {gather < 1 ? (
        <AbsoluteFill style={{opacity: 1 - gather}}>
          <Network
            center={center}
            points={icons.map((icon) => ({x: icon.x, y: icon.y, color: icon.color}))}
            at={-10}
            stagger={0}
            dur={0.01}
            trim={44}
            retractAt={times.gather}
            retractDur={0.8}
          />
          {icons.map((icon, i) => {
            const size = icon.size ?? 96;
            const p = easeIn(phase(t, times.gather + i * 0.04, 0.8));
            const x = icon.x + (center.x - icon.x) * p;
            const y = icon.y + (center.y - icon.y) * p;
            const s = 1 - p;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  height: size,
                  borderRadius: '50%',
                  background: COLORS.card,
                  boxShadow: SHADOW.large,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: icon.color,
                  transform: `scale(${s})`,
                }}
              >
                <Icon name={icon.icon} size={size * 0.5} strokeWidth={1.8} />
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: markFrom.x + (markTo.x - markFrom.x) * word,
          top: markFrom.y + (markTo.y - markFrom.y) * word,
          opacity: 1 - clamp01((word - 0.7) / 0.3),
          filter: SHADOW.markDrop,
        }}
      >
        <LogoMark size={markFrom.size + (markTo.size - markFrom.size) * word} />
      </div>
      {word > 0 ? (
        <Img
          src={logoFile('color')}
          style={{
            position: 'absolute',
            left: logoLeft,
            top: center.y - LOGO_HEIGHT / 2,
            height: LOGO_HEIGHT,
            width: logoWidth,
            opacity: clamp01((word - 0.5) / 0.3),
            clipPath: `inset(0 ${(1 - easeOut(clamp01((word - 0.55) / 0.45))) * (100 - (symbolWidth / logoWidth) * 100)}% 0 0)`,
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: center.y + LOGO_HEIGHT / 2 + 24,
          textAlign: 'center',
          fontFamily: SANS,
          ...TYPE.tagline,
          color: COLORS.navy,
        }}
      >
        {tokens.map((token, i) => {
          const p = spring({
            fps,
            frame: frame - Math.round((times.tagline + i * DURATION.wordStagger * 1.5) * fps),
            config: LIVELY,
            durationInFrames: Math.round(0.6 * fps),
          });
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                marginRight: '0.28em',
                opacity: Math.min(1, p * 2),
                transform: `translateY(${(1 - p) * 12}px)`,
                fontWeight: token.bold ? 700 : undefined,
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
