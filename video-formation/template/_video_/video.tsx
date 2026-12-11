import React from 'react';
import {Cursor, TrainingVideo} from '../../src/components';
import {durationOf} from '../../src/montage';
import type {VideoConfig} from '../../src/remotion/video-contract';
import {Screen} from './erp/Screen';
import {CURSOR, EVENTS, PLAN} from './plan';

export const config: VideoConfig = {
  id: '_video_',
  durationInSeconds: durationOf(PLAN),
  fps: PLAN.fps,
  ...PLAN.output,
};

/**
 * L'écran reconstitué, en pixels de l'écran : `<TrainingVideo>` le met à l'échelle de
 * la fenêtre. Le curseur vit DANS l'écran, à ses coordonnées, et grossit avec le zoom
 * comme un vrai curseur.
 *
 * Plusieurs écrans qui se succèdent (une page, puis un e-mail, puis un onglet)
 * s'empilent ici et se fondent (une navigation dans l'app) ou se coupent (un nouvel
 * onglet), selon `EVENTS` :
 *
 *   const t = useCurrentFrame() / useVideoConfig().fps;
 *   const mail = interpolate(t, [EVENTS.requestAt + 0.3, EVENTS.mailAt + 0.2], [0, 1], CLAMP);
 *   {mail < 1 ? <Screen events={EVENTS} /> : null}
 *   {mail > 0 ? <div style={{position: 'absolute', inset: 0, opacity: mail}}><MailScreen /></div> : null}
 */
const Screens: React.FC = () => (
  <>
    <Screen events={EVENTS} />
    <Cursor steps={CURSOR} size={30} />
  </>
);

export const Video: React.FC = () => <TrainingVideo plan={PLAN} screen={<Screens />} />;
