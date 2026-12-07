import React from 'react';
import { ChapterRenderer } from './ChapterRenderer';
import { ALL_SCENE_FACTORIES, CHAPTER_CONFIGS } from './chaptersData';

export const Chapter01: React.FC = () => {
  return (
    <ChapterRenderer
      config={CHAPTER_CONFIGS.Chapter01}
      sceneFactories={ALL_SCENE_FACTORIES}
    />
  );
};
