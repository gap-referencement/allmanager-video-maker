import type React from 'react';

/**
 * Ce qu'un `videos/<slug>/video.tsx` doit exporter pour être découvert par
 * `compositions.tsx` : un `config` et un composant `Video`. Rien d'autre.
 */
export type VideoConfig = {
  /** Identifiant de la composition, utilisé au rendu : `npm run final -- <id> …`. */
  id: string;
  /** Durée en secondes — pilotée par le plan de montage, jamais écrite en dur. */
  durationInSeconds: number;
  fps?: number;
  width?: number;
  height?: number;
};

export type VideoModule = {
  config: VideoConfig;
  Video: React.FC;
};
