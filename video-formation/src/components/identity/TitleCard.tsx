import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, SAFE, SPACE} from '../../brand';
import {SUBTITLES} from '../../montage';
import {Badge} from '../buttons/Badge';
import {Wallpaper} from '../surfaces/Wallpaper';
import {Title} from '../text/Title';

/**
 * La carte-titre d'une formation : ce que la vidéo apprend à faire, et rien d'autre — le
 * cartouche (« Formation · Propositions »), le titre navy sur une ou deux lignes, la
 * ligne en texte courant. Ni logo ni décor : c'est l'intitulé d'un tutoriel, pas une
 * accroche. Elle porte son propre `<Wallpaper>` : en s'effaçant (`fadeOut`), elle révèle
 * le même fond sous l'action — aucun cut entre les deux.
 */
export const TitleCard: React.FC<{
  title: React.ReactNode;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  fadeOut?: {at: number; duration: number};
}> = ({title, badge, subtitle, fadeOut}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const opacity = fadeOut
    ? interpolate(t, [fadeOut.at, fadeOut.at + fadeOut.duration], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  return (
    <AbsoluteFill style={{opacity}}>
      <Wallpaper />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          gap: SPACE.s24,
          padding: `${SAFE.y}px ${SAFE.x}px ${SUBTITLES.height}px`,
          textAlign: 'center',
        }}
      >
        {badge ? <Badge at={0.1}>{badge}</Badge> : null}
        <Title variant="hero" at={0.2}>
          <span style={{whiteSpace: 'pre-line'}}>{title}</span>
        </Title>
        {subtitle ? (
          <Title variant="lead" color={COLORS.text} at={0.35}>
            {subtitle}
          </Title>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
