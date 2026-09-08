import React from 'react';
import {AbsoluteFill} from 'remotion';
import {COLORS, SANS} from '../brand';
import '../brand/typography/fonts';
import {SOCIAL_FORMATS, type SocialFormat} from './formats';

/**
 * Le cadre d'une image de contexte : la taille du format, le fond de page, la police du
 * kit — chargée ici comme `<MarketingVideo>` la charge pour la vidéo, sinon une image
 * sur deux sortirait en police de repli.
 *
 * Le cadre n'impose rien d'autre : chaque proposition compose ce qu'elle veut dedans,
 * en pixels du format. Un fil rogne les bords, alors on ne colle rien au bord.
 */
export const SocialFrame: React.FC<{
  format: SocialFormat;
  background?: string;
  children: React.ReactNode;
}> = ({format, background = COLORS.page, children}) => {
  const {width, height} = SOCIAL_FORMATS[format];
  return (
    <AbsoluteFill
      style={{
        width,
        height,
        background,
        fontFamily: SANS,
        color: COLORS.text,
        overflow: 'hidden',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
