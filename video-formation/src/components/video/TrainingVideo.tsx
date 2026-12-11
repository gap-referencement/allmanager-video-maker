import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import '../../brand/typography/fonts';
import type {TrainingPlan} from '../../montage';
import {actionStartOf} from '../../montage';
import {Camera} from '../focus/Camera';
import {Spotlight} from '../focus/Spotlight';
import {EndCard} from '../identity/EndCard';
import {TitleCard} from '../identity/TitleCard';
import {Chip} from '../overlays/Chip';
import {Subtitles} from '../overlays/Subtitles';
import {Music} from '../sound/Music';
import {Voice} from '../sound/Voice';
import {Wallpaper} from '../surfaces/Wallpaper';
import {Window} from '../surfaces/Window';

/** Le niveau d'une musique sous une voix : un lit, qu'on oublie dès que la voix parle. */
const MUSIC_UNDER_VOICE = 0.18;

/**
 * Une vidéo de formation entière, à partir de son plan et de son écran :
 *
 *   carte-titre (le sujet) → l'action dans la fenêtre flottante → carte de fin
 *
 * L'action : la fenêtre sur le fond blanc, la caméra qui cadre DEDANS (le cadre ne
 * bouge pas, l'écran glisse derrière), l'écran reconstitué à l'échelle de la fenêtre,
 * les spotlights par-dessus, la puce d'étape au-dessus de la fenêtre et les sous-titres
 * dessous — jamais sur l'écran. Les cartes sont déclarées après l'action : elles
 * s'effacent et naissent PAR-DESSUS l'écran.
 *
 * La voix et ses sous-titres sont posés à la racine, à l'horloge du rendu : ils courent
 * sur les cartes comme sur l'action. Une musique, quand le plan en déclare une, joue
 * bas sous la voix, du premier au dernier frame.
 *
 * `screen` est rendu en pixels de l'écran (`stage.screen`) : c'est là que vivent les
 * écrans reconstitués et le `<Cursor>`. `overlays` va dans la caméra, à l'échelle de
 * la fenêtre : un `<Pulse>` sur des zones en fraction (`stage.spot`).
 */
export const TrainingVideo: React.FC<{
  plan: TrainingPlan;
  screen: React.ReactNode;
  overlays?: React.ReactNode;
}> = ({plan, screen, overlays}) => {
  const {fps, cards, hook, end, music, stage, timeline, spoken} = plan;
  const seconds = (value: number) => Math.round(value * fps);
  const action = timeline.duration;
  const actionStart = actionStartOf(cards);
  const scale = stage.win.width / stage.screen.width;

  return (
    <AbsoluteFill>
      <Wallpaper />
      {music ? (
        <Music cue={{...music, level: music.level ?? MUSIC_UNDER_VOICE}} fadeOut={Math.max(1, cards.outro - 1)} />
      ) : null}
      <Voice track={spoken} />

      <Sequence from={seconds(actionStart)} durationInFrames={seconds(action + cards.fade)}>
        <Window rect={stage.win}>
          <Camera keys={timeline.camera} viewport={stage.win}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: stage.screen.width,
                height: stage.screen.height,
                transform: `scale(${scale})`,
                transformOrigin: '0 0',
              }}
            >
              {screen}
            </div>
            {overlays}
            <Spotlight spots={timeline.spots} />
          </Camera>
        </Window>
        {timeline.chips.map((chip, i) => (
          <Chip
            key={i}
            text={chip.text}
            from={chip.from}
            to={chip.to}
            x={stage.chipPosition.x}
            y={stage.chipPosition.y}
          />
        ))}
      </Sequence>

      <Sequence durationInFrames={seconds(cards.intro)}>
        <TitleCard
          badge={hook.badge}
          title={hook.title}
          subtitle={hook.line || undefined}
          fadeOut={{at: cards.intro - cards.fade, duration: cards.fade}}
        />
      </Sequence>

      <Sequence from={seconds(actionStart + action)} durationInFrames={seconds(cards.outro)}>
        <EndCard title={end.title} items={end.items} footer={end.footer} fadeIn={cards.fade} />
      </Sequence>

      <Subtitles track={spoken} />
    </AbsoluteFill>
  );
};
