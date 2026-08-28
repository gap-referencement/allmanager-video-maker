import type {CSSProperties} from 'react';
import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {easeOut, phase, smoothstep} from '../../animation';
import {COLORS, liftShadow} from '../../brand';

/**
 * Un élément d'un écran qui se soulève de la page pour être vu — grossit, s'ombre,
 * monte — puis se repose à sa place (`settle`). Pour une carte de compteur, un
 * bouton, une ligne : ce que le motion peut faire et qu'une capture ne peut pas.
 */
export const Lift: React.FC<{
  at: number;
  settle?: number;
  rise?: number;
  grow?: number;
  children: React.ReactNode;
  style?: CSSProperties;
}> = ({at, settle, rise = 36, grow = 1.18, children, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const up = easeOut(phase(t, at, 0.6));
  const down = settle === undefined ? 0 : smoothstep(phase(t, settle, 0.7));
  const p = up * (1 - down);
  return (
    <div
      style={{
        ...style,
        position: style?.position ?? 'relative',
        zIndex: p > 0 ? 3 : style?.zIndex,
        transform: `translateY(${-rise * p}px) scale(${1 + (grow - 1) * p})`,
        boxShadow: p > 0.01 ? liftShadow(p) : style?.boxShadow,
        background: p > 0.01 ? COLORS.card : style?.background,
      }}
    >
      {children}
    </div>
  );
};
