import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CameraKey} from '../../montage';
import {framingAt} from '../../montage';

/** La caméra : applique le cadrage de l'instant (`framingAt`) à ce qu'elle contient, dans la fenêtre donnée. */
export const Camera: React.FC<{
  keys: CameraKey[];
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
