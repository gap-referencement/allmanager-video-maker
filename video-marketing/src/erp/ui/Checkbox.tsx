import type {CSSProperties} from 'react';
import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CALM} from '../../animation';
import {ERP} from '../theme';

/**
 * L'état d'une case ou d'un bouton radio : `checkedAt` donne la seconde où la marque
 * s'imprime (0,25 s, ressort sans rebond) ; sans lui, `checked` fixe l'état.
 */
type ToggleProps = {
  checked?: boolean;
  checkedAt?: number;
  size?: number;
  color?: string;
  style?: CSSProperties;
};

const useToggle = (checked: boolean, checkedAt: number | undefined) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const on = checkedAt === undefined ? checked : frame / fps >= checkedAt;
  if (!on) {
    return {on, progress: 0};
  }
  if (checkedAt === undefined) {
    return {on, progress: 1};
  }
  return {
    on,
    progress: spring({
      fps,
      frame: frame - Math.round(checkedAt * fps),
      config: CALM,
      durationInFrames: Math.round(0.25 * fps),
    }),
  };
};

/** Une case à cocher MUI. */
export const Checkbox: React.FC<ToggleProps> = ({
  checked = false,
  checkedAt,
  size = 18,
  color = ERP.primary,
  style,
}) => {
  const {on, progress} = useToggle(checked, checkedAt);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 3,
        boxSizing: 'border-box',
        border: `2px solid ${on ? color : ERP.checkboxBorder}`,
        background: on ? color : ERP.paper,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 'none',
        ...style,
      }}
    >
      <svg
        width={size - 6}
        height={size - 6}
        viewBox="0 0 12 12"
        style={{opacity: progress, transform: `scale(${0.6 + 0.4 * progress})`}}
      >
        <path
          d="M2 6.2 L4.8 9 L10 3.4"
          fill="none"
          stroke={ERP.onColor}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/** Un bouton radio MUI, même contrat. */
export const Radio: React.FC<ToggleProps> = ({checked = false, checkedAt, size = 18, color = ERP.secondary, style}) => {
  const {on, progress} = useToggle(checked, checkedAt);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        boxSizing: 'border-box',
        border: `2px solid ${on ? color : ERP.checkboxBorder}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 'none',
        ...style,
      }}
    >
      <div
        style={{
          width: size * 0.5,
          height: size * 0.5,
          borderRadius: '50%',
          background: color,
          transform: `scale(${progress})`,
        }}
      />
    </div>
  );
};
