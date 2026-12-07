import React from 'react';
import { Composition } from 'remotion';
import { ChapterRenderer } from './ChapterRenderer';
import {
  ALL_SCENE_FACTORIES,
  CHAPTER_CONFIGS,
  FULL_EPISODE_CONFIG,
} from './chaptersData';

const Chapter01Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter01} sceneFactories={ALL_SCENE_FACTORIES} />
);
const Chapter02Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter02} sceneFactories={ALL_SCENE_FACTORIES} />
);
const Chapter03Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter03} sceneFactories={ALL_SCENE_FACTORIES} />
);
const Chapter04Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter04} sceneFactories={ALL_SCENE_FACTORIES} />
);
const Chapter05Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter05} sceneFactories={ALL_SCENE_FACTORIES} />
);
const Chapter06Comp: React.FC = () => (
  <ChapterRenderer config={CHAPTER_CONFIGS.Chapter06} sceneFactories={ALL_SCENE_FACTORIES} />
);
const FullEpisodeComp: React.FC = () => (
  <ChapterRenderer config={FULL_EPISODE_CONFIG} sceneFactories={ALL_SCENE_FACTORIES} />
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Chapter01"
        component={Chapter01Comp}
        durationInFrames={1776}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter02"
        component={Chapter02Comp}
        durationInFrames={2004}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter03"
        component={Chapter03Comp}
        durationInFrames={2190}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter04"
        component={Chapter04Comp}
        durationInFrames={2229}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter05"
        component={Chapter05Comp}
        durationInFrames={1590}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Chapter06"
        component={Chapter06Comp}
        durationInFrames={1731}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FullEpisode"
        component={FullEpisodeComp}
        durationInFrames={11520}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
