import React from 'react';
import {MarketingVideo} from '../../src/components';
import {durationOf} from '../../src/montage';
import type {VideoConfig} from '../../src/remotion/video-contract';
import {Feature} from './chapters/Feature';
import {Intro} from './chapters/Intro';
import {Outro} from './chapters/Outro';
import {PLAN} from './plan';

export const config: VideoConfig = {
  id: '_video_',
  durationInSeconds: durationOf(PLAN),
  fps: PLAN.fps,
  ...PLAN.output,
};

/** Chaque chapitre du plan → ce qu'il montre. Les titres, pilules et listes viennent du plan. */
export const Video: React.FC = () => (
  <MarketingVideo
    plan={PLAN}
    chapters={{
      intro: <Intro />,
      feature: <Feature />,
      outro: <Outro />,
    }}
  />
);
