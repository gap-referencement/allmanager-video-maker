import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp01, smoothstep} from '../../animation';

/**
 * Un balayage : une nappe de couleur qui descend sur une zone, de haut en bas, entre
 * `at` et `at + dur`, puis s'efface — « l'analyse passe sur le tableau ». En
 * fraction de son conteneur ; à poser DANS l'écran, par-dessus la zone balayée.
 */
export const Sweep: React.FC<{at: number; dur?: number; color: string; hold?: number}> = ({
  at,
  dur = 1.4,
  color,
  hold = 0.6,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const p = smoothstep(clamp01((t - at) / dur));
  const fade = 1 - clamp01((t - at - dur - hold) / 0.5);
  if (t < at || fade <= 0) {
    return null;
  }
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', opacity: fade}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: `${p * 100}%`,
          background: `linear-gradient(to bottom, ${color}00 0%, ${color}22 60%, ${color}66 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `calc(${p * 100}% - 3px)`,
          height: 3,
          background: color,
          opacity: p < 1 ? 0.9 : 0.3,
        }}
      />
    </div>
  );
};
