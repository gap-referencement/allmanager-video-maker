import type React from 'react';

/** Ce qu'un `videos/<slug>/video.tsx` doit exporter pour être découvert : un `config` et un composant `Video`. */
export type VideoConfig = {
  id: string;
  durationInSeconds: number;
  fps?: number;
  width?: number;
  height?: number;
};

export type VideoModule = {
  config: VideoConfig;
  Video: React.FC;
};
