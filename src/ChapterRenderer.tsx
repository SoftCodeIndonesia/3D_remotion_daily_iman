import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SceneController, disposeScene } from './three/sharedHelpers';
import { setSatelliteMapTexture } from './three/extraTextures';
import { HudCue, HudOverlay } from './HudOverlay';

export interface ShotDefinition {
  id: string;
  startSec: number;
  endSec: number;
}

export interface ChapterConfig {
  id: string;
  startSec: number;
  endSec: number;
  shots: ShotDefinition[];
  cues: HudCue[];
}

interface ChapterRendererProps {
  config: ChapterConfig;
  sceneFactories: Record<string, () => SceneController>;
}

const MAX_CACHED_SCENES = 2;

export const ChapterRenderer: React.FC<ChapterRendererProps> = ({
  config,
  sceneFactories,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneCacheRef = useRef<Map<string, SceneController>>(new Map());
  const lruOrderRef = useRef<string[]>([]);
  const hasContinuedRef = useRef(false);

  const [initHandle] = useState(() => delayRender(`init-webgl-${config.id}`));
  const [assetsReady, setAssetsReady] = useState(false);

  // Remap global HUD cues into composition-local frame space
  const localCues = useMemo<HudCue[]>(() => {
    const startOffsetFrame = Math.round(config.startSec * fps);
    const totalFrames = Math.round((config.endSec - config.startSec) * fps);
    return config.cues
      .map((cue) => ({
        ...cue,
        startFrame: cue.startFrame - startOffsetFrame,
        endFrame: cue.endFrame - startOffsetFrame,
      }))
      .filter((cue) => cue.endFrame >= 0 && cue.startFrame <= totalFrames)
      .map((cue) => ({
        ...cue,
        startFrame: Math.max(0, cue.startFrame),
        endFrame: Math.min(totalFrames, cue.endFrame),
      }));
  }, [config.cues, config.startSec, config.endSec, fps]);

  // Preload satellite map texture + initialize WebGLRenderer once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      staticFile('middle-east-satellite-map.jpg'),
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setSatelliteMapTexture(tex);
        setAssetsReady(true);
      },
      undefined,
      () => {
        if (!cancelled) {
          setAssetsReady(true);
        }
      },
    );

    const cache = sceneCacheRef.current;
    const lru = lruOrderRef.current;

    return () => {
      cancelled = true;
      for (const ctrl of cache.values()) {
        disposeScene(ctrl.scene);
      }
      cache.clear();
      lru.length = 0;
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [width, height]);

  // Render exact frame synchronously before browser screenshot
  useLayoutEffect(() => {
    if (!assetsReady) return;
    const renderer = rendererRef.current;
    if (!renderer) return;

    const globalSec = config.startSec + frame / fps;
    let activeShot = config.shots[config.shots.length - 1];
    for (const s of config.shots) {
      if (globalSec >= s.startSec && globalSec < s.endSec) {
        activeShot = s;
        break;
      }
    }

    const cache = sceneCacheRef.current;
    const lru = lruOrderRef.current;

    let ctrl = cache.get(activeShot.id);
    if (!ctrl) {
      const factory = sceneFactories[activeShot.id];
      if (factory) {
        // Evict oldest scene if cache exceeds MAX_CACHED_SCENES (keeps WebGL memory bounded)
        while (lru.length >= MAX_CACHED_SCENES) {
          const oldestId = lru.shift();
          if (oldestId && oldestId !== activeShot.id) {
            const oldCtrl = cache.get(oldestId);
            if (oldCtrl) {
              disposeScene(oldCtrl.scene);
              cache.delete(oldestId);
            }
          }
        }
        ctrl = factory();
        cache.set(activeShot.id, ctrl);
      }
    }

    // Update LRU order
    const existingIdx = lru.indexOf(activeShot.id);
    if (existingIdx !== -1) lru.splice(existingIdx, 1);
    lru.push(activeShot.id);

    if (ctrl) {
      const localSec = Math.max(0, globalSec - activeShot.startSec);
      ctrl.update(localSec);
      renderer.render(ctrl.scene, ctrl.camera);
    }

    if (!hasContinuedRef.current) {
      hasContinuedRef.current = true;
      continueRender(initHandle);
    }
  }, [assetsReady, frame, fps, config, sceneFactories, initHandle]);

  const audioStartFrame = Math.round(config.startSec * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: '#120d0a' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
      <HudOverlay logoFile="daily-iman-logo.jpg" cues={localCues} />
      <Audio
        src={staticFile('bayt-al-hikmah-master.m4a')}
        startFrom={audioStartFrame}
      />
    </AbsoluteFill>
  );
};
