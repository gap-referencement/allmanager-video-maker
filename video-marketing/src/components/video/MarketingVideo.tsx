import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import '../../brand/typography/fonts';
import type {MarketingPlan, Tone} from '../../montage';
import {Callout} from '../overlays/Callout';
import {Checklist} from '../overlays/Checklist';
import {IconList} from '../overlays/IconList';
import {Music} from '../sound/Music';
import {Backdrop, ToneWipe} from '../surfaces/Backdrop';
import {Headline} from '../text/Headline';
import {ChapterStage, exitTail} from '../transitions/ChapterStage';

/**
 * Une vidéo marketing entière, à partir de son plan et de ses chapitres :
 *
 *   le fond (continu, jamais figé) → chaque chapitre dans sa Sequence, avec ses
 *   transitions → les titres, pilules et listes par-dessus, à l'horloge de la vidéo.
 *
 * La Sequence d'un chapitre est prolongée de sa sortie (`exitTail`) : l'écran sortant
 * s'en va pendant que l'entrant arrive — le suivant est monté après, donc au-dessus —
 * et il n'y a jamais de cadre vide entre deux chapitres.
 *
 * `chapters` associe à chaque nom de chapitre du plan ce qu'il montre : un composant
 * qui pose ses appareils (BrowserWindow, Phone), ses écrans, son curseur, ses
 * mouvements — aux instants de `EVENTS`. La musique, quand le plan en déclare une, vit
 * hors des Sequence : elle couvre la vidéo entière.
 */
export const MarketingVideo: React.FC<{plan: MarketingPlan; chapters: Record<string, React.ReactNode>}> = ({
  plan,
  chapters,
}) => {
  const {fps, timeline, music} = plan;
  const seconds = (value: number) => Math.round(value * fps);
  const toneAt = (t: number): Tone => timeline.tones.find((cue) => t >= cue.from && t < cue.to)?.tone ?? 'light';

  return (
    <AbsoluteFill>
      <Backdrop tones={timeline.tones} />
      {music ? <Music cue={music} /> : null}
      {timeline.chapters.map((chapter) => {
        const content = chapters[chapter.name];
        if (content === undefined) {
          throw new Error(
            `Le chapitre « ${chapter.name} » du plan n'a pas de composant : l'ajouter à \`chapters\` dans video.tsx.`
          );
        }
        return (
          <Sequence
            key={chapter.name}
            name={chapter.name}
            from={seconds(chapter.start)}
            durationInFrames={seconds(chapter.duration + exitTail(chapter))}
          >
            <ChapterStage chapter={chapter}>{content}</ChapterStage>
          </Sequence>
        );
      })}
      {timeline.headlines.map((cue, i) => (
        <Headline key={`h${i}`} cue={cue} tone={toneAt(cue.from + 0.01)} />
      ))}
      {timeline.checklists.map((cue, i) => (
        <Checklist key={`c${i}`} cue={cue} tone={toneAt(cue.from + 0.01)} />
      ))}
      {timeline.iconLists.map((cue, i) => (
        <IconList key={`i${i}`} cue={cue} tone={toneAt(cue.from + 0.01)} />
      ))}
      {timeline.callouts.map((cue, i) => (
        <Callout key={`p${i}`} cue={cue} tone={toneAt(cue.from + 0.01)} />
      ))}
      <ToneWipe tones={timeline.tones} />
    </AbsoluteFill>
  );
};
