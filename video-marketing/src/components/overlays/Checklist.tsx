import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, blurWindow, easeOut, phase} from '../../animation';
import {COLORS, ON_NAVY, SANS, TYPE} from '../../brand';
import type {ChecklistCue, Tone} from '../../montage';

/** Une liste à coches : chaque ligne monte à son instant, et sa coche verte se trace. La liste du style guide, en grand. */
export const Checklist: React.FC<{cue: ChecklistCue; tone: Tone}> = ({cue, tone}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < cue.from || t > cue.to) {
    return null;
  }
  const out = blurWindow(t, cue.from, cue.to, 0.001, 0.4);
  return (
    <div
      style={{
        position: 'absolute',
        left: cue.x,
        top: cue.y,
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
        opacity: out.opacity,
        filter: out.filter,
      }}
    >
      {cue.items.map((item, i) => {
        if (t < item.at) {
          return null;
        }
        const p = spring({
          fps,
          frame: frame - Math.round(item.at * fps),
          config: LIVELY,
          durationInFrames: Math.round(0.6 * fps),
        });
        const draw = easeOut(phase(t, item.at + 0.15, 0.4));
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              opacity: Math.min(1, p * 2),
              transform: `translateY(${(1 - p) * 22}px)`,
            }}
          >
            <span
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: COLORS.mint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 'none',
              }}
            >
              <svg
                width={26}
                height={26}
                viewBox="0 0 24 24"
                fill="none"
                stroke={COLORS.navy}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12.5 L9.5 18 L20 6.5" strokeDasharray={30} strokeDashoffset={30 * (1 - draw)} />
              </svg>
            </span>
            <span style={{fontFamily: SANS, ...TYPE.list, color: tone === 'navy' ? ON_NAVY : COLORS.navy}}>
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
