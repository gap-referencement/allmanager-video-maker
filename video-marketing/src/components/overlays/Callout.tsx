import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, blurWindow, easeOut, phase} from '../../animation';
import {COLORS, ON_NAVY, RADIUS, SANS, SHADOW, TYPE} from '../../brand';
import type {CalloutCue, Tone} from '../../montage';
import type {IconName} from '../icons/Icon';
import {ICON_NAMES, Icon} from '../icons/Icon';

/**
 * La pilule : une icône dans un rond, un mot — posée à côté d'un appareil pour
 * nommer ce qu'on y voit. Blanche et ombrée sur le fond clair (le cartouche du
 * site), lavande translucide sur le navy. Elle se pose en grossissant depuis le
 * bord qu'elle commente, et sa case se coche à `check`. Sur le navy, la pilule
 * `tint` est un voile navy (`COLORS.veil`) : lisible même posée sur une fenêtre blanche. Ancrée à gauche-milieu
 * (`from_side: 'left'`, défaut) ou à droite-milieu.
 */
const iconOf = (name: string | undefined): IconName =>
  name && (ICON_NAMES as string[]).includes(name) ? (name as IconName) : 'info';

export const Callout: React.FC<{cue: CalloutCue; tone: Tone}> = ({cue, tone}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < cue.from || t > cue.to) {
    return null;
  }
  const enter = spring({
    fps,
    frame: frame - Math.round(cue.from * fps),
    config: LIVELY,
    durationInFrames: Math.round(0.7 * fps),
  });
  const out = blurWindow(t, cue.from, cue.to, 0.001, 0.35);
  const checked = cue.check !== undefined && t >= cue.check;
  const checkPop = checked
    ? spring({
        fps,
        frame: frame - Math.round((cue.check as number) * fps),
        config: LIVELY,
        durationInFrames: Math.round(0.5 * fps),
      })
    : 0;
  const slide = easeOut(phase(t, cue.from, 0.5));
  const fromRight = cue.from_side === 'right';
  const tint = (cue.variant ?? (tone === 'navy' ? 'tint' : 'light')) === 'tint';
  const checkbox = cue.icon === 'square' || cue.icon === 'checkSquare';

  return (
    <div
      style={{
        position: 'absolute',
        left: cue.x,
        top: cue.y,
        transform: `translate(${fromRight ? '-100%' : '0'}, -50%) translateX(${(1 - slide) * (fromRight ? 30 : -30)}px) scale(${0.7 + 0.3 * enter})`,
        transformOrigin: fromRight ? 'right center' : 'left center',
        opacity: Math.min(1, enter * 2) * out.opacity,
        filter: out.filter,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '14px 30px 14px 16px',
        borderRadius: RADIUS.button,
        background: tint ? COLORS.veil : COLORS.card,
        boxShadow: tint ? SHADOW.float : SHADOW.medium,
        border: `1px solid ${tint ? COLORS.onNavyBorder : COLORS.border}`,
        fontFamily: SANS,
        ...TYPE.callout,
        color: tint ? ON_NAVY : COLORS.navy,
        whiteSpace: 'nowrap',
      }}
    >
      {checkbox ? (
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            boxSizing: 'border-box',
            border: `2.5px solid ${checked ? COLORS.green : COLORS.border}`,
            background: checked ? COLORS.green : COLORS.card,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${1 + 0.15 * checkPop * (1 - checkPop)})`,
          }}
        >
          {checked ? (
            <Icon name="check" size={22} color={ON_NAVY} strokeWidth={3} style={{transform: `scale(${checkPop})`}} />
          ) : null}
        </span>
      ) : (
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: checked ? COLORS.green : tint ? COLORS.onNavyFaint : COLORS.lavender,
            color: checked ? ON_NAVY : tint ? ON_NAVY : COLORS.action,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${1 + 0.15 * checkPop * (1 - checkPop)})`,
          }}
        >
          <Icon name={checked ? 'check' : iconOf(cue.icon)} size={22} strokeWidth={2.4} />
        </span>
      )}
      {cue.text}
    </div>
  );
};
