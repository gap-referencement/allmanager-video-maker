import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, clamp01, easeIn, phase} from '../../animation';
import {COLORS, SANS, SHADOW, TYPE} from '../../brand';
import type {IconName} from '../icons/Icon';
import {Icon} from '../icons/Icon';
import {Network} from '../motion/Network';
import {ScrambleText, scrambleIn, scrambleOut} from '../text/ScrambleText';
import {LogoMark} from './Logo';

/**
 * L'ouverture : le titre en majuscules dont les mots arrivent un à un, des
 * pictogrammes qui se posent autour dans des ronds blancs, le symbole qui apparaît
 * au centre, des fils de couleur qui le relient à chaque pictogramme, puis la caméra
 * qui plonge dans le symbole. Le titre est navy, sans halo ni ombre (essayé, refusé :
 * « trop bizarre ») — la nappe bleue passe derrière lui. Les instants sont locaux au
 * chapitre.
 */
export type OpeningIcon = {icon: IconName; color: string; x: number; y: number; size?: number};

export type OpeningTimes = {
  title: number;
  icons: number;
  titleOut: number;
  mark: number;
  lines: number;
  zoom: number;
  end: number;
};

export const Opening: React.FC<{
  title: string;
  icons: readonly OpeningIcon[];
  times: OpeningTimes;
  center?: {x: number; y: number};
}> = ({title, icons, times, center = {x: 960, y: 540}}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const zoom = easeIn(phase(t, times.zoom, times.end - times.zoom));
  const groupScale = 1 + zoom * 6.5;
  const groupOpacity = 1 - clamp01((zoom - 0.82) / 0.18);
  const markIn = spring({
    fps,
    frame: frame - Math.round(times.mark * fps),
    config: LIVELY,
    durationInFrames: Math.round(0.8 * fps),
  });

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `scale(${groupScale})`,
          transformOrigin: `${center.x}px ${center.y}px`,
          opacity: groupOpacity,
          filter: zoom > 0.5 ? `blur(${(zoom - 0.5) * 8}px)` : undefined,
        }}
      >
        <Network
          center={center}
          points={icons.map((icon) => ({x: icon.x, y: icon.y, color: icon.color}))}
          at={times.lines}
          stagger={0.08}
          dur={0.55}
          trim={44}
        />
        {icons.map((icon, i) => {
          const p = spring({
            fps,
            frame: frame - Math.round((times.icons + i * 0.12) * fps),
            config: LIVELY,
            durationInFrames: Math.round(0.7 * fps),
          });
          const size = icon.size ?? 96;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: icon.x - size / 2,
                top: icon.y - size / 2,
                width: size,
                height: size,
                borderRadius: '50%',
                background: COLORS.card,
                boxShadow: SHADOW.large,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: icon.color,
                transform: `scale(${p})`,
                opacity: Math.min(1, p * 2),
              }}
            >
              <Icon name={icon.icon} size={size * 0.5} strokeWidth={1.8} />
            </div>
          );
        })}
        <div
          style={{
            position: 'absolute',
            left: center.x - 130,
            top: center.y - 130,
            transform: `scale(${markIn})`,
            opacity: Math.min(1, markIn * 2),
            filter: SHADOW.markDrop,
          }}
        >
          <LogoMark size={260} />
        </div>
      </AbsoluteFill>
      {t >= times.title && t <= times.titleOut ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: center.y - 100,
            textAlign: 'center',
            fontFamily: SANS,
            ...TYPE.display,
            fontSize: 64,
            color: COLORS.navy,
            letterSpacing: 1,
          }}
        >
          <ScrambleText
            text={title}
            pIn={scrambleIn(t, times.title, title)}
            pOut={scrambleOut(t, times.titleOut, 0.35)}
          />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
