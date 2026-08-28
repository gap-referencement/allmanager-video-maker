import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DURATION, clamp01, slideMotion} from '../../animation';
import type {PlacedChapter} from '../../montage';

/**
 * Ce qu'un chapitre montre — ses appareils, ses écrans — entre dans le cadre et en
 * sort selon ses transitions : un glissement (`slide`) avec un flou de mouvement
 * orienté dans le sens du déplacement et un léger zoom, un fondu (`fade`), rien
 * (`cut`), ou rien non plus quand c'est le fond qui bascule (`wipe`).
 *
 * La sortie se joue APRÈS la fin officielle du chapitre, pendant l'entrée du suivant
 * (`<MarketingVideo>` prolonge la Sequence d'autant, `exitTail`) : l'écran sortant
 * s'en va pendant que l'entrant arrive, comme dans la vidéo de référence — jamais un
 * cadre vide entre deux chapitres. Dans la `<Sequence>` : les temps sont locaux.
 */
export const exitTail = (chapter: PlacedChapter) =>
  chapter.exit.kind === 'slide' || chapter.exit.kind === 'fade' ? (chapter.exit.dur ?? DURATION.exit) : 0;

export const ChapterStage: React.FC<{chapter: PlacedChapter; children: React.ReactNode}> = ({chapter, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const enterDur = chapter.enter.dur ?? DURATION.slide;
  const exitDur = exitTail(chapter);
  const exitAt = chapter.duration;

  let style: React.CSSProperties = {};
  let blur = 0;
  let axis = {x: 0, y: 0};
  if (chapter.enter.kind === 'slide' && t < enterDur) {
    const motion = slideMotion(t, {at: 0, side: chapter.enter.side ?? 'right', mode: 'in', dur: enterDur});
    style = {transform: motion.transform, opacity: motion.opacity};
    blur = motion.blur;
    axis = motion.axis;
  } else if (chapter.enter.kind === 'fade' && t < enterDur) {
    style = {opacity: clamp01(t / enterDur)};
  }
  if (t >= exitAt && exitDur > 0) {
    if (chapter.exit.kind === 'slide') {
      const motion = slideMotion(t, {at: exitAt, side: chapter.exit.side ?? 'left', mode: 'out', dur: exitDur});
      style = {transform: motion.transform, opacity: motion.opacity};
      blur = motion.blur;
      axis = motion.axis;
    } else if (chapter.exit.kind === 'fade') {
      style = {opacity: 1 - clamp01((t - exitAt) / exitDur)};
    }
  }
  const filterId = `motion-${chapter.name}`;
  const blurred = blur > 0.4;

  return (
    <AbsoluteFill style={{...style, filter: blurred ? `url(#${filterId})` : undefined}}>
      {blurred ? (
        <svg style={{position: 'absolute', width: 0, height: 0}}>
          <defs>
            <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={`${(blur * axis.x).toFixed(2)} ${(blur * axis.y).toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      ) : null}
      {children}
    </AbsoluteFill>
  );
};
