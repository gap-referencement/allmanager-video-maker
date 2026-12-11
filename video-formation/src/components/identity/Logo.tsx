import React from 'react';
import {Img, staticFile} from 'remotion';

/**
 * Le logo All Manager, avec sa zone libre P-02 : autour de lui, un vide égal à sa
 * hauteur. Couleur sur fond clair ; blanc sur navy. Jamais le logo couleur sur une
 * capture.
 */
const LOGO = {
  /** Le PNG couleur distribué par le kit (même empreinte SHA-256). */
  color: 'brand/logo-horizontal.png',
  /**
   * Le PNG blanc publié par le site — le kit le mentionne comme publié mais ne le
   * redistribue pas. Seule version utilisable sur navy.
   */
  white: 'brand/logo-horizontal-blanc.png',
  /** P-02 : zone libre autour du logo = une hauteur de symbole, soit ici sa hauteur. */
  clearSpaceRatio: 1,
} as const;

export const Logo: React.FC<{onDark?: boolean; height?: number}> = ({onDark = false, height = 48}) => (
  <Img src={staticFile(onDark ? LOGO.white : LOGO.color)} style={{height, margin: height * LOGO.clearSpaceRatio}} />
);
