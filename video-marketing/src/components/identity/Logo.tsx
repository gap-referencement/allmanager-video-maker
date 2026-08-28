import type {CSSProperties} from 'react';
import React from 'react';
import {Img, staticFile} from 'remotion';

/**
 * Le logo All Manager publié : horizontal couleur (sur fond clair), horizontal blanc
 * (sur navy), et le symbole seul (le favicon publié à 256 px — le SVG maître n'a pas
 * été fourni, P-02). Zone libre P-02 : `<Logo>` réserve sa hauteur autour de lui.
 */
const FILES = {
  color: 'brand/logo-horizontal.png',
  white: 'brand/logo-horizontal-blanc.png',
  mark: 'brand/logo-symbole.png',
} as const;

export const LOGO_RATIO = 794 / 144;

export const Logo: React.FC<{onDark?: boolean; height?: number; clearSpace?: boolean; style?: CSSProperties}> = ({
  onDark = false,
  height = 48,
  clearSpace = true,
  style,
}) => (
  <Img
    src={staticFile(onDark ? FILES.white : FILES.color)}
    style={{height, margin: clearSpace ? height : 0, display: 'block', ...style}}
  />
);

export const LogoMark: React.FC<{size?: number; style?: CSSProperties}> = ({size = 200, style}) => (
  <Img src={staticFile(FILES.mark)} style={{width: size, height: size, display: 'block', ...style}} />
);

export const logoFile = (which: keyof typeof FILES) => staticFile(FILES[which]);
