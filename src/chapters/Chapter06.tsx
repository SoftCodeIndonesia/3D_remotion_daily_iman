import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HudCue, HudOverlay } from '../HudOverlay';
import {
  Ch6SceneController,
  createCh6ConstantinopleScene,
  createCh6OutroScene,
  createCh6PhysicsLabScene,
} from './chapter06Scenes';

export const CH6_DURATION_SEC = 72.22;
export const CH6_FPS = 30;
export const CH6_FRAMES = Math.ceil(CH6_DURATION_SEC * CH6_FPS);

type SceneKey = 'lab' | 'city' | 'outro';

const SCENE_SPANS: { key: SceneKey; start: number; end: number }[] = [
  { key: 'lab', start: 0, end: 37.5 },
  { key: 'city', start: 37.5, end: 49.3 },
  { key: 'outro', start: 49.3, end: CH6_DURATION_SEC },
];
const TRANSITION_SEC = 1.0;

const f = (s: number) => Math.round(s * CH6_FPS);

export const CH6_HUD_CUES: HudCue[] = [
  { id: 'c6_a', startFrame: f(0.3), endFrame: f(8.2), topText: 'LAB FISIKA MODERN', redBanner: 'MUNGKINKAH DALAM SEMALAM?', topPx: 26 },
  { id: 'c6_b', startFrame: f(8.8), endFrame: f(13.5), topText: '3 PRINSIP FISIKA', redBanner: 'DI BALIK TAKTIK INI', topPx: 26 },
  { id: 'c6_c', startFrame: f(13.9), endFrame: f(24.9), topText: '1. KOEFISIEN GESEK', redBanner: 'GESEKAN TURUN LEBIH DARI 70%', topPx: 26 },
  { id: 'c6_d', startFrame: f(25.5), endFrame: f(31.0), topText: '2. DISTRIBUSI BOBOT', redBanner: 'RODA GELINDING KAYU', topPx: 26 },
  { id: 'c6_e', startFrame: f(31.3), endFrame: f(37.0), topText: '3. BANTUAN ANGIN', redBanner: 'DORONGAN GRATIS RATUSAN KG', topPx: 26 },
  { id: 'c6_f', startFrame: f(38.2), endFrame: f(48.8), topText: '29 MEI 1453', redBanner: 'KONSTANTINOPEL TAKLUK', topPx: 26 },
  { id: 'c6_g', startFrame: f(49.8), endFrame: f(60.5), topText: 'BATAS TERBESAR MANUSIA', redBanner: 'CARA MEMANDANG "MUSTAHIL"', topPx: 26 },
  { id: 'c6_h', startFrame: f(61.8), endFrame: f(67.2), topText: 'MERIAM RAKSASA', redBanner: 'ATAU KAPAL DI GUNUNG?', topPx: 26 },
  { id: 'c6_i', startFrame: f(67.5), endFrame: f(70.2), topText: 'TULIS PENDAPAT LO', redBanner: 'DI KOMENTAR 👇', topPx: 26 },
];

function getSceneAtTime(t: number): { key: SceneKey; localTime: number } {
  let span = SCENE_SPANS[0];
  for (const s of SCENE_SPANS) if (t >= s.start) span = s;
  return { key: span.key, localTime: t - span.start };
}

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

export const Chapter06: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const scenesRef = useRef<Partial<Record<SceneKey, Ch6SceneController>>>({});
  const [ready, setReady] = useState(false);
  const [initHandle] = useState(() => delayRender('Initializing Chapter 6 WebGL context'));

  const getOrCreateScene = (key: SceneKey): Ch6SceneController => {
    const existing = scenesRef.current[key];
    if (existing) return existing;
    const created =
      key === 'lab' ? createCh6PhysicsLabScene() : key === 'city' ? createCh6ConstantinopleScene() : createCh6OutroScene();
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
    renderer.toneMappingExposure = 1.05;
    rendererRef.current = renderer;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 480);
    cameraRef.current = camera;

    const initial = getOrCreateScene('lab');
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
  const fadeBlack = interpolate(t, [CH6_DURATION_SEC - 2.2, CH6_DURATION_SEC - 0.1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const uiScale = width / 1920;
  const activePrinciple = t >= 31.3 && t < 37.5 ? 3 : t >= 25.5 && t < 31.3 ? 2 : t >= 13.9 && t < 25.5 ? 1 : 0;
  const showPills = t >= 8.8 && t < 37.5;
  const pills = ['1. GESEKAN −70%', '2. RODA DISTRIBUSI', '3. DORONGAN ANGIN'];

  return (
    <AbsoluteFill style={{ backgroundColor: '#090e1a', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
      <canvas
        ref={overlayRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: overlayOpacity, pointerEvents: 'none' }}
      />

      <AbsoluteFill
        style={{ pointerEvents: 'none', transform: `scale(${uiScale})`, transformOrigin: 'top left', width: 1920, height: 1080 }}
      >
        {showPills && (
          <div style={{ position: 'absolute', left: 64, bottom: 58, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pills.map((label, i) => {
              const active = activePrinciple === i + 1;
              return (
                <div
                  key={label}
                  style={{
                    padding: '12px 26px',
                    borderRadius: 14,
                    fontFamily: '"Montserrat", "Arial Black", sans-serif',
                    fontWeight: 900,
                    fontSize: 28,
                    color: active ? '#0b1b2e' : '#ffffff',
                    background: active ? '#ffd166' : 'rgba(15,23,42,0.88)',
                    border: `3px solid ${active ? '#fff3c4' : '#38bdf8'}`,
                    opacity: t >= 8.8 + i * 1.2 ? 1 : 0,
                    boxShadow: active ? '0 0 26px rgba(255,209,102,0.7)' : '0 8px 20px rgba(0,0,0,0.45)',
                  }}
                >
                  {label}
                </div>
              );
            })}
          </div>
        )}
      </AbsoluteFill>

      <HudOverlay channelName="DAILY IMAN" channelMonogram="DI" channelSubtitle="Daily Iman" cues={CH6_HUD_CUES} />

      <AbsoluteFill style={{ backgroundColor: '#000', opacity: fadeBlack, pointerEvents: 'none' }} />
      <Audio src={staticFile('audio/chapter-06.mp3')} />
    </AbsoluteFill>
  );
};
