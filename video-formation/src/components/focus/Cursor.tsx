import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {POP} from '../../animation';
import {COLORS} from '../../brand';
import type {CursorStep} from '../../montage';
import {cursorAt} from '../../montage';

/**
 * Le curseur simulé, qui suit un chemin (`CursorStep[]`, dans `montage/cursor`). C'est
 * lui qui « joue » l'utilisateur : sans lui, une maquette animée se lit comme un
 * diaporama. À poser DANS l'écran reconstitué : ses positions sont des fractions de
 * l'écran, et il grossit avec le zoom comme un vrai curseur.
 */
export const Cursor: React.FC<{
  steps: CursorStep[];
  /** Diamètre de la pastille, en pixels de son conteneur : 44 sur une composition, ~30 dans un écran reconstitué. */
  size?: number;
}> = ({steps, size = 44}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {x, y} = cursorAt(steps, t);

  // Pastille de clic : le seul rebond de la charte.
  const lastClick = steps.filter((s) => s.click && s.t <= t).pop();
  const sinceClick = lastClick ? t - lastClick.t : Infinity;
  const pulse = sinceClick < 0.6 ? spring({fps, frame: Math.round(sinceClick * fps), config: POP}) : 0;
  const ring = size * 0.55 + pulse * size * 1.65;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          // En pourcentage : la pastille suit son conteneur, composition ou écran reconstitué.
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {pulse > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: ring,
              height: ring,
              marginLeft: -ring / 2,
              marginTop: -ring / 2,
              borderRadius: '50%',
              border: `${Math.max(2, size / 15)}px solid ${COLORS.action}`,
              opacity: 1 - pulse,
            }}
          />
        ) : null}
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: `${COLORS.action}33`,
            border: `${Math.max(1.5, size / 22)}px solid ${COLORS.action}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
