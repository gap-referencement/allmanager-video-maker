import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, blurWindow} from '../../animation';
import {COLORS, ON_NAVY, RADIUS, SANS, SHADOW, TYPE} from '../../brand';
import type {Tone} from '../../montage';
import {Underline} from '../overlays/Underline';

export type SectionCardTimes = {
  /** Le numéro se pose. */
  number: number;
  /** Le titre se décode, puis le sous-titre. */
  title: number;
  /** Le trait orange se tire sous le titre. */
  underline: number;
  /** Tout s'estompe : la fin du chapitre. */
  end: number;
};

/**
 * La carte d'une partie de la vidéo : un numéro dans un carré du site (cyan, rayon
 * 24), le titre en navy, un trait orange qui se tire dessous, une ligne de
 * sous-titre. Un chapitre de deux à trois secondes entre deux fonctionnalités, pour
 * que le spectateur sache où il en est.
 */
export const SectionCard: React.FC<{
  number: string;
  title: string;
  subtitle?: string;
  times: SectionCardTimes;
  tone?: Tone;
}> = ({number, title, subtitle, times, tone = 'light'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const navy = tone === 'navy';
  const pop = spring({
    fps,
    frame: frame - Math.round(times.number * fps),
    config: LIVELY,
    durationInFrames: Math.round(0.7 * fps),
  });
  const tail = times.end + 1;
  const numberFade = blurWindow(t, times.number, tail, 0.3, 0.3);
  const titleFade = blurWindow(t, times.title, tail, 0.55, 0.3);
  const subtitleFade = blurWindow(t, times.title + 0.3, tail, 0.55, 0.3);

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: SANS,
        color: navy ? ON_NAVY : COLORS.navy,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: 128,
          height: 128,
          borderRadius: RADIUS.card,
          background: navy ? COLORS.veil : COLORS.cyan,
          boxShadow: navy ? SHADOW.float : SHADOW.large,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...TYPE.title,
          fontSize: 56,
          color: navy ? ON_NAVY : COLORS.navy,
          transform: `scale(${pop})`,
          opacity: Math.min(1, pop * 2) * numberFade.opacity,
          filter: numberFade.filter,
          marginBottom: 34,
        }}
      >
        {number}
      </div>
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          ...TYPE.title,
          opacity: titleFade.opacity,
          filter: titleFade.filter,
        }}
      >
        {title}
        <Underline at={times.underline} x={0} y="100%" width="100%" thickness={6} offset={12} />
      </div>
      {subtitle ? (
        <div
          style={{
            ...TYPE.lead,
            fontWeight: 500,
            marginTop: 30,
            color: navy ? ON_NAVY : COLORS.text,
            opacity: subtitleFade.opacity,
            filter: subtitleFade.filter,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
