import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CameraKey} from '../../montage';
import {framingAt} from '../../montage';

/**
 * La caméra : elle applique le cadrage de l'instant (`framingAt`, dans `montage/camera`)
 * à ce qu'elle contient. Une capture plein écran affichée en entier est illisible ;
 * c'est elle qui rend l'action lisible.
 *
 * `cx`/`cy` sont le centre visé, en fraction de la **fenêtre** de la caméra (0..1) :
 * la composition entière par défaut, ou le `viewport` donné — celui d'une `<Window>`
 * flottante, dans laquelle l'écran zoome sans que le cadre bouge.
 */
export const Camera: React.FC<{
  keys: CameraKey[];
  /** Taille de la fenêtre dans laquelle la caméra cadre. Par défaut, la composition. */
  viewport?: {width: number; height: number};
  children: React.ReactNode;
}> = ({keys, viewport, children}) => {
  const frame = useCurrentFrame();
  const config = useVideoConfig();
  const {width, height} = viewport ?? config;
  const {scale, cx, cy} = framingAt(keys, frame / config.fps);

  const x = (0.5 - cx) * width * scale;
  const y = (0.5 - cy) * height * scale;

  return <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale})`}}>{children}</AbsoluteFill>;
};
