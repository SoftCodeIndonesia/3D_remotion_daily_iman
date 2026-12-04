import React from 'react';
import { Composition } from 'remotion';
import { FullEpisode } from './FullEpisode';
import { DURATION, FPS } from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="FullEpisode"
      component={FullEpisode}
      durationInFrames={Math.ceil(DURATION * FPS)}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};
