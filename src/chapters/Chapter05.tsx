import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { HudCue, HudOverlay } from '../HudOverlay';
import {
  Ch5SceneController,
  createCh5DawnRevealScene,
  createCh5NightConvoyScene,
  createCh5TwoFrontPanicScene,
  createCh5WaterSplashScene,
} from './chapter05Scenes';

export const CH5_DURATION_SEC = 69.0;
export const CH5_FPS = 30;
export const CH5_FRAMES = Math.ceil(CH5_DURATION_SEC * CH5_FPS);

type SceneKey = 'night' | 'dawn' | 'splash' | 'twofront';

export const CH5_HUD_CUES: HudCue[] = [
  {
    id: 'ch5_night_1',
    startFrame: 0,
    endFrame: 213, // 0..7.1s
    topText: 'MALAM 21 APRIL 1453',
    redBanner: 'OPERASI PALING GILA!',
    topPx: 26,
  },
  {
    id: 'ch5_night_2',
    startFrame: 213,
    endFrame: 573, // 7.1..19.1s
    topText: 'OBOR & GENDERANG',
    redBanner: 'MELUNCUR DI PAPAN BERMINYAK',
    topPx: 26,
  },
  {
    id: 'ch5_night_3',
    startFrame: 573,
    endFrame: 726, // 19.1..24.2s
    topText: 'ANGIN MALAM DARI DARAT',
    redBanner: 'LAYAR TETAP TERKEMBANG!',
    topPx: 26,
  },
  {
    id: 'ch5_dawn_1',
    startFrame: 760,
    endFrame: 1206, // 25.3..40.2s
    topText: 'FAJAR 22 APRIL 1453',
    redBanner: 'PENJAGA MENGUCEK MATA',
    topPx: 26,
  },
  {
    id: 'ch5_dawn_2',
    startFrame: 1206,
    endFrame: 1395, // 40.2..46.5s
    topText: 'KABUT PAGI MENIPIS',
    redBanner: '70 KAPAL TURUN DARI BUKIT!',
    topPx: 26,
  },
  {
    id: 'ch5_splash',
    startFrame: 1395,
    endFrame: 1674, // 46.5..55.8s
    topText: 'MASUK TANDUK EMAS',
    redBanner: 'DI BELAKANG RANTAI RAKSASA!',
    topPx: 26,
  },
  {
    id: 'ch5_twofront',
    startFrame: 1674,
    endFrame: 2070, // 55.8..69.0s
    topText: 'RANTAI 300M JADI BESI TUA',
    redBanner: 'KONSTANTINOPEL TERKEPUNG!',
    topPx: 26,
  },
];

function getSceneAtTime(t: number): { key: SceneKey; localTime: number } {
  if (t < 24.2) return { key: 'night', localTime: t };
  if (t < 46.5) return { key: 'dawn', localTime: t - 24.2 };
  if (t < 55.8) return { key: 'splash', localTime: t - 46.5 };
  return { key: 'twofront', localTime: t - 55.8 };
}

const SCENE_SPANS: { key: SceneKey; start: number; end: number }[] = [
  { key: 'night', start: 0, end: 24.2 },
  { key: 'dawn', start: 24.2, end: 46.5 },
  { key: 'splash', start: 46.5, end: 55.8 },
  { key: 'twofront', start: 55.8, end: 69.0 },
];
const TRANSITION_SEC = 0.9;

function getTransition(t: number): { prevKey: SceneKey; prevLocal: number; u: number } | null {
  for (let i = 1; i < SCENE_SPANS.length; i++) {
    const b = SCENE_SPANS[i].start;
    if (t >= b && t < b + TRANSITION_SEC) {
      const prev = SCENE_SPANS[i - 1];
      return { prevKey: prev.key, prevLocal: t - prev.start, u: (t - b) / TRANSITION_SEC };
    }
  }
  return null;
}

export const Chapter05: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const scenesRef = useRef<Partial<Record<SceneKey, Ch5SceneController>>>({});
  const [ready, setReady] = useState(false);
  const [initHandle] = useState(() => delayRender('Initializing Chapter 5 WebGL context'));

  const getOrCreateScene = (key: SceneKey): Ch5SceneController => {
    const existing = scenesRef.current[key];
    if (existing) return existing;
    let created: Ch5SceneController;
    switch (key) {
      case 'night':
        created = createCh5NightConvoyScene();
        break;
      case 'dawn':
        created = createCh5DawnRevealScene();
        break;
      case 'splash':
        created = createCh5WaterSplashScene();
        break;
      case 'twofront':
        created = createCh5TwoFrontPanicScene();
        break;
    }
    scenesRef.current[key] = created;
    return created;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    rendererRef.current = renderer;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 420);
    cameraRef.current = camera;

    const initial = getOrCreateScene('night');
    initial.update(0, camera);
    renderer.render(initial.scene, camera);

    setReady(true);
    continueRender(initHandle);

    return () => {
      renderer.dispose();
      rendererRef.current = null;
      cameraRef.current = null;
    };
  }, [height, initHandle, width]);

  useLayoutEffect(() => {
    if (!ready || !rendererRef.current || !cameraRef.current) return;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const { key, localTime } = getSceneAtTime(t);
    const ctrl = getOrCreateScene(key);

    // Cross-dissolve: render the outgoing scene (still moving) into the overlay canvas,
    // then render the incoming scene on the main canvas underneath.
    const tr = getTransition(t);
    const overlay = overlayRef.current;
    if (tr && overlay) {
      if (overlay.width !== width) overlay.width = width;
      if (overlay.height !== height) overlay.height = height;
      const prev = getOrCreateScene(tr.prevKey);
      prev.update(tr.prevLocal, camera);
      renderer.render(prev.scene, camera);
      overlay.getContext('2d')?.drawImage(renderer.domElement, 0, 0, width, height);
    }

    ctrl.update(localTime, camera);
    renderer.render(ctrl.scene, camera);
  }, [frame, fps, ready, t, width, height]);

  const trNow = getTransition(t);
  const overlayOpacity = trNow ? 1 - trNow.u * trNow.u * (3 - 2 * trNow.u) : 0;

  const shipCounterVisible = t >= 1.2 && t <= 23.8;
  const shipCount = Math.min(70, Math.max(1, Math.round(interpolate(t, [1.2, 23.0], [1, 70], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  }))));

  const splashStatVisible = t >= 46.8 && t <= 55.4;
  const twoFrontAlertVisible = t >= 60.0 && t <= 68.8;

  const scaleFactor = width / 1920;

  return (
    <AbsoluteFill style={{ backgroundColor: '#090e1a', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
        }}
      />
      <canvas
        ref={overlayRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: overlayOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* Scaled 1920x1080 floating HUD badges */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          transform: `scale(${scaleFactor})`,
          transformOrigin: 'top left',
          width: 1920,
          height: 1080,
        }}
      >
        {shipCounterVisible && (
          <div
            style={{
              position: 'absolute',
              left: 64,
              bottom: 64,
              padding: '16px 28px',
              background: 'rgba(15, 22, 38, 0.88)',
              border: '3px solid #f5b942',
              borderRadius: 16,
              color: '#fff',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontWeight: 900,
              fontSize: 34,
              letterSpacing: 1,
              boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            }}
          >
            ⛵ {String(shipCount).padStart(2, '0')} / 70 KAPAL MENDAKI
          </div>
        )}

        {splashStatVisible && (
          <div
            style={{
              position: 'absolute',
              left: 64,
              bottom: 64,
              padding: '16px 28px',
              background: 'rgba(17, 72, 110, 0.9)',
              border: '3px solid #7fe1ff',
              borderRadius: 16,
              color: '#fff',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontWeight: 900,
              fontSize: 32,
              letterSpacing: 0.8,
              boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            }}
          >
            🌊 MASUK TANDUK EMAS DI BELAKANG RANTAI
          </div>
        )}

        {twoFrontAlertVisible && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 54,
              transform: 'translateX(-50%)',
              padding: '16px 34px',
              background: 'rgba(158, 18, 28, 0.92)',
              border: '3px solid #ffd166',
              borderRadius: 18,
              color: '#fff',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontWeight: 900,
              fontSize: 32,
              letterSpacing: 1,
              whiteSpace: 'nowrap',
              boxShadow: '0 10px 28px rgba(0,0,0,0.5)',
            }}
          >
            ⚔️ FRONT BARAT + ⛵ FRONT UTARA = BIZANTIUM TERPECAH!
          </div>
        )}
      </div>

      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={CH5_HUD_CUES}
      />

      <Audio src={staticFile('audio/chapter-05.mp3')} />
    </AbsoluteFill>
  );
};
