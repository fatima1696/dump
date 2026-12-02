import React from 'react';
import { Composition } from 'remotion';
import { ExplainerVideo, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './Composition';
import timingData from '../public/timing.json';

export const RemotionRoot: React.FC = () => {
  const durationInFrames = Math.max(300, timingData.totalFrames || 1560);

  return (
    <>
      <Composition
        id="ExplainerVideo"
        component={ExplainerVideo}
        durationInFrames={durationInFrames}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    </>
  );
};
