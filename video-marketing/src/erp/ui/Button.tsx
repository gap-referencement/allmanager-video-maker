import type {CSSProperties} from 'react';
import React from 'react';
import {ERP} from '../theme';

type ButtonVariant = 'contained' | 'outlined' | 'text';
type ButtonColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error';

const PRESSED: Record<ButtonColor, string> = {
  primary: ERP.primaryPressed,
  secondary: ERP.secondaryDark,
  success: ERP.successDark,
  warning: ERP.warningDark,
  error: ERP.errorDark,
};

const FAINT: Record<ButtonColor, string> = {
  primary: ERP.primaryFaint,
  secondary: ERP.secondaryFaint,
  success: ERP.successFaint,
  warning: ERP.warningFaint,
  error: ERP.errorFaint,
};

/** Un bouton MUI de l'ERP : contained (primary), outlined, text — et son état enfoncé. */
export const Button: React.FC<{
  children: React.ReactNode;
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: 'small' | 'medium';
  pressed?: boolean;
  icon?: React.ReactNode;
  style?: CSSProperties;
}> = ({children, variant = 'contained', color = 'primary', size = 'medium', pressed = false, icon, style}) => {
  const tint = ERP[color];
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: size === 'small' ? '5px 12px' : '8px 18px',
    fontSize: size === 'small' ? 12 : 13.5,
    fontWeight: 700,
    fontFamily: ERP.font,
    borderRadius: 5,
    lineHeight: 1.2,
    letterSpacing: 0.2,
    whiteSpace: 'nowrap',
    transform: pressed ? 'scale(0.97)' : undefined,
    boxSizing: 'border-box',
  };
  const variants: Record<ButtonVariant, CSSProperties> = {
    contained: {
      background: pressed ? PRESSED[color] : tint,
      color: ERP.onColor,
      boxShadow: ERP.buttonShadow,
    },
    outlined: {background: pressed ? FAINT[color] : ERP.paper, color: tint, border: `1px solid ${tint}`},
    text: {background: pressed ? FAINT[color] : 'transparent', color: tint},
  };
  return (
    <div style={{...base, ...variants[variant], ...style}}>
      {icon}
      {children}
    </div>
  );
};
