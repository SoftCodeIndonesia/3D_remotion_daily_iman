import React from 'react';
import { Composition } from 'remotion';
import { FullEpisode } from './FullEpisode';
import { CH1_FPS, CH1_FRAMES, Chapter01 } from './chapters/Chapter01';
import { CH2_FPS, CH2_FRAMES, Chapter02 } from './chapters/Chapter02';
import { CH3_FPS, CH3_FRAMES, Chapter03 } from './chapters/Chapter03';
import { CH4_FPS, CH4_FRAMES, Chapter04 } from './chapters/Chapter04';
import { CH5_FPS, CH5_FRAMES, Chapter05 } from './chapters/Chapter05';
import { CH6_FPS, CH6_FRAMES, Chapter06 } from './chapters/Chapter06';
import { DURATION, FPS } from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FullEpisode"
        component={FullEpisode}
        durationInFrames={Math.ceil(DURATION * FPS)}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter01"
        component={Chapter01}
        durationInFrames={CH1_FRAMES}
        fps={CH1_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter02"
        component={Chapter02}
        durationInFrames={CH2_FRAMES}
        fps={CH2_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter03"
        component={Chapter03}
        durationInFrames={CH3_FRAMES}
        fps={CH3_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter04"
        component={Chapter04}
        durationInFrames={CH4_FRAMES}
        fps={CH4_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter05"
        component={Chapter05}
        durationInFrames={CH5_FRAMES}
        fps={CH5_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter06"
        component={Chapter06}
        durationInFrames={CH6_FRAMES}
        fps={CH6_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
