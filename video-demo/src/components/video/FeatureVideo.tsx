import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import '../../brand/typography/fonts';
import type {FeaturePlan} from '../../montage';
import {Camera} from '../focus/Camera';
import {Spotlight} from '../focus/Spotlight';
import {EndCard} from '../identity/EndCard';
import {TitleCard} from '../identity/TitleCard';
import {Caption} from '../overlays/Caption';
import {Chip} from '../overlays/Chip';
import {Music} from '../sound/Music';
import {Wallpaper} from '../surfaces/Wallpaper';
import {Window} from '../surfaces/Window';

/**
 * Une vidéo « fonctionnalité » entière, à partir de son plan et de son écran :
 *
 *   carte-titre (l'accroche) → l'action dans la fenêtre flottante → carte de fin
 *
 * L'action : la fenêtre sur le fond blanc, la caméra qui cadre DEDANS (le cadre ne
 * bouge pas, l'écran glisse derrière), l'écran reconstitué à l'échelle de la fenêtre,
 * les spotlights par-dessus, puis les puces et les encarts dans la bande au-dessus —
 * jamais sur l'écran. Les cartes sont déclarées après l'action : elles s'effacent et
 * naissent PAR-DESSUS l'écran. La musique, quand le plan en déclare une, couvre toute
 * la vidéo, hors des Sequence.
 *
 * `screen` est rendu en pixels de l'écran (`stage.screen`) : c'est là que vivent les
 * écrans reconstitués et le `<Cursor>`. `overlays` va dans la caméra, à l'échelle de
 * la fenêtre : un `<Pulse>` sur des zones en fraction (`stage.spot`).
 */
export const FeatureVideo: React.FC<{
  plan: FeaturePlan;
  screen: React.ReactNode;
  overlays?: React.ReactNode;
}> = ({plan, screen, overlays}) => {
  const {fps, cards, hook, end, music, stage, timeline} = plan;
  const seconds = (value: number) => Math.round(value * fps);
  const action = timeline.duration;
  /** L'action démarre sous la carte-titre qui s'efface, et finit sous la carte de fin qui naît. */
  const actionStart = cards.intro - cards.fade;
  const scale = stage.win.width / stage.screen.width;

  return (
    <AbsoluteFill>
      <Wallpaper />
      {music ? <Music cue={music} fadeOut={cards.outro - 1} /> : null}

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
        {timeline.beats.map((beat, i) => (
          <Caption key={i} text={beat.text} from={beat.from} to={beat.to} dot={beat.dot} />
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
    </AbsoluteFill>
  );
};
