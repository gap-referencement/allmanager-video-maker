import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {POP} from '../../animation';
import {COLORS, SHADOW} from '../../brand';
import type {CursorStep} from '../../montage';
import {cursorAt} from '../../montage';

/**
 * Le curseur simulé, qui joue l'utilisateur : une flèche (`arrow`), une main
 * (`hand`) ou une pastille (`dot`). À poser DANS l'écran reconstitué : ses positions
 * sont des fractions de l'écran, il grossit avec le zoom. La pastille de clic est le
 * seul rebond de la charte.
 */
export const Cursor: React.FC<{steps: CursorStep[]; size?: number; variant?: 'arrow' | 'hand' | 'dot'}> = ({
  steps,
  size = 28,
  variant = 'arrow',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {x, y, hidden} = cursorAt(steps, t);
  if (hidden) {
    return null;
  }
  const lastClick = steps.filter((s) => s.click && s.t <= t).pop();
  const sinceClick = lastClick ? t - lastClick.t : Infinity;
  const pulse = sinceClick < 0.6 ? spring({fps, frame: Math.round(sinceClick * fps), config: POP}) : 0;
  const ring = size * 0.6 + pulse * size * 1.8;
  const pressed = sinceClick < 0.18;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`}}>
        {pulse > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: -ring / 2,
              top: -ring / 2,
              width: ring,
              height: ring,
              borderRadius: '50%',
              border: `${Math.max(2, size / 14)}px solid ${COLORS.action}`,
              opacity: 1 - pulse,
            }}
          />
        ) : null}
        {variant === 'dot' ? (
          <div
            style={{
              position: 'absolute',
              left: -size / 2,
              top: -size / 2,
              width: size,
              height: size,
              borderRadius: '50%',
              background: `${COLORS.action}33`,
              border: `${Math.max(1.5, size / 22)}px solid ${COLORS.action}`,
            }}
          />
        ) : variant === 'hand' ? (
          <svg
            width={size * 1.1}
            height={size * 1.3}
            viewBox="0 0 24 28"
            style={{
              position: 'absolute',
              left: -size * 0.35,
              top: -size * 0.1,
              transform: pressed ? 'scale(0.92)' : undefined,
              filter: SHADOW.cursorDrop,
            }}
          >
            <path
              d="M9 2.5c0-1 .8-1.5 1.5-1.5S12 1.5 12 2.5v9.2l1.2-.2c.8-.1 1.4.5 1.4 1.3v.5l1.2-.3c.8-.2 1.5.4 1.5 1.2v.6l1.3-.2c.8-.1 1.4.5 1.4 1.3V21c0 3.3-2.7 6-6 6h-2.4c-1.9 0-3.6-.9-4.7-2.4L3 19.4c-.6-.8-.4-1.9.4-2.4.8-.5 1.8-.3 2.3.5L9 21V2.5z"
              fill={COLORS.card}
              stroke={COLORS.navy}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg
            width={size}
            height={size * 1.25}
            viewBox="0 0 20 25"
            style={{
              position: 'absolute',
              left: -2,
              top: -2,
              transform: pressed ? 'scale(0.9)' : undefined,
              filter: SHADOW.cursorDrop,
            }}
          >
            <path
              d="M3 2 L3 20 L7.8 15.6 L11 23 L14.4 21.5 L11.2 14.2 L17.5 14 Z"
              fill={COLORS.card}
              stroke={COLORS.navy}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
};
