import React from 'react';
import { Composition } from 'remotion';
import { Chapter01 } from './Chapter01';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Chapter01"
        component={Chapter01}
        durationInFrames={1800}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FullEpisode"
        component={Chapter01}
        durationInFrames={1800}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
