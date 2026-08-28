import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {LIVELY, blurWindow} from '../../animation';
import {COLORS, ON_NAVY, SANS, TYPE} from '../../brand';
import type {IconListCue, Tone} from '../../montage';
import type {IconName} from '../icons/Icon';
import {ICON_NAMES, Icon} from '../icons/Icon';
import {ScrambleText, scrambleIn} from '../text/ScrambleText';

/**
 * Une liste d'arguments : un pictogramme dans un rond lavande qui se pose, et un
 * libellé qui se décode à sa droite. Chaque ligne a sa place dès le départ (le texte
 * complet est mis en page invisible) : rien ne bouge quand la suivante arrive, et
 * l'icône reste calée sur la première ligne du libellé.
 */
const LABEL_WIDTH = 540;

export const IconList: React.FC<{cue: IconListCue; tone: Tone}> = ({cue, tone}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  if (t < cue.from || t > cue.to) {
    return null;
  }
  const out = blurWindow(t, cue.from, cue.to, 0.001, 0.4);
  const navy = tone === 'navy';
  return (
    <div
      style={{
        position: 'absolute',
        left: cue.x,
        top: cue.y,
        display: 'flex',
        flexDirection: 'column',
        gap: 30,
        opacity: out.opacity,
        filter: out.filter,
      }}
    >
      {cue.items.map((item, i) => {
        const started = t >= item.at;
        const pop = started
          ? spring({
              fps,
              frame: frame - Math.round(item.at * fps),
              config: LIVELY,
              durationInFrames: Math.round(0.5 * fps),
            })
          : 0;
        const icon: IconName = (ICON_NAMES as string[]).includes(item.icon) ? (item.icon as IconName) : 'info';
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 20,
              width: LABEL_WIDTH + 82,
              visibility: started ? 'visible' : 'hidden',
            }}
          >
            <span
              style={{
                width: 62,
                height: 62,
                borderRadius: '50%',
                background: navy ? COLORS.onNavyFaint : COLORS.lavender,
                color: navy ? ON_NAVY : COLORS.action,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 'none',
                marginTop: -10,
                transform: `scale(${pop})`,
              }}
            >
              <Icon name={icon} size={30} strokeWidth={1.9} />
            </span>
            <span
              style={{
                fontFamily: SANS,
                ...TYPE.body,
                fontWeight: 600,
                fontSize: 30,
                lineHeight: 1.2,
                width: LABEL_WIDTH,
                color: navy ? ON_NAVY : COLORS.navy,
              }}
            >
              <ScrambleText text={item.label} pIn={scrambleIn(t, item.at + 0.1, item.label)} />
            </span>
          </div>
        );
      })}
    </div>
  );
};
