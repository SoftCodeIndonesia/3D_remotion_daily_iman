import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { HudCue, HudOverlay } from '../HudOverlay';
import {
  Ch4SceneController,
  createCh4FourDivisionsScene,
  createCh4HillRouteScene,
  createCh4TableEurekaScene,
} from './chapter04Scenes';

export const CH4_DURATION_SEC = 80.78;
export const CH4_FPS = 30;
export const CH4_FRAMES = Math.ceil(CH4_DURATION_SEC * CH4_FPS); // 2424 frames

// 100% EXACT audio-verified timestamps from chapter-04.mp3!
const CH4_SHOTS = [
  { id: 'ch4_table_eureka', scene: 'tableEureka', startSec: 0.0, endSec: 16.8 },       // "Ide dikira bercanda -> lewat darat melewati Bukit Galata -> masuk Tanduk Emas!"
  { id: 'ch4_hill_route', scene: 'hillRoute', startSec: 16.8, endSec: 30.0 },          // "70 kapal hampir 3 km melewati bukit >60m dalam 1 malam! Gimana caranya?!"
  { id: 'ch4_four_divisions', scene: 'fourDivisions', startSec: 30.0, endSec: 80.78 }, // "4 Divisi: Pengalih, Insinyur Rel Kayu, Tim Pelumas, Penarik & Roda Gelinding!"
] as const;

const CH4_HUD_CUES: HudCue[] = [
  { id: 'c4_1', startFrame: Math.round(0.2 * 30), endFrame: Math.round(6.8 * 30), topText: 'IDE PALING GILA', redBanner: 'DIKIRA BERCANDA?!', topPx: 48 },
  { id: 'c4_2', startFrame: Math.round(7.0 * 30), endFrame: Math.round(16.6 * 30), topText: 'LAUT DIKUNCI RANTAI', redBanner: 'ANGKAT KAPAL LEWAT BUKIT!', topPx: 48 },
  { id: 'c4_3', startFrame: Math.round(17.0 * 30), endFrame: Math.round(29.8 * 30), topText: '70 KAPAL • 3 KILOMETER', redBanner: 'BUKIT 60+ METER • 1 MALAM!', topPx: 48 },
  { id: 'c4_4', startFrame: Math.round(30.2 * 30), endFrame: Math.round(36.9 * 30), topText: 'OPERASI RAHASIA', redBanner: '4 DIVISI SERENTAK', topPx: 48 },
  { id: 'c4_5', startFrame: Math.round(37.1 * 30), endFrame: Math.round(47.0 * 30), topText: 'DIVISI 1: PENGALIH', redBanner: 'MERIAM BASILICA NON-STOP!', topPx: 48 },
  { id: 'c4_6', startFrame: Math.round(47.3 * 30), endFrame: Math.round(58.3 * 30), topText: 'DIVISI 2: INSINYUR', redBanner: 'JALUR REL KAYU RAKSASA', topPx: 48 },
  { id: 'c4_7', startFrame: Math.round(58.6 * 30), endFrame: Math.round(69.7 * 30), topText: 'DIVISI 3: TIM PELUMAS', redBanner: 'LEMAK & MINYAK = LICIN!', topPx: 48 },
  { id: 'c4_8', startFrame: Math.round(70.0 * 30), endFrame: Math.round(80.6 * 30), topText: 'DIVISI 4: PENARIK', redBanner: 'RODA, KERBAU & KATROL!', topPx: 48 },
];

const FACTORIES: Record<string, () => Ch4SceneController> = {
  tableEureka: createCh4TableEurekaScene,
  hillRoute: createCh4HillRouteScene,
  fourDivisions: createCh4FourDivisionsScene,
};

export const Chapter04: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const activeCtrlRef = useRef<Ch4SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Init Chapter04 Three.js'));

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
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    const initShot = CH4_SHOTS[0];
    const ctrl = FACTORIES[initShot.scene]();
    activeKeyRef.current = initShot.scene;
    activeCtrlRef.current = ctrl;
    ctrl.camera.aspect = width / height;
    ctrl.camera.updateProjectionMatrix();
    ctrl.update(0, initShot.id, initShot.endSec - initShot.startSec);
    renderer.render(ctrl.scene, ctrl.camera);

    setReady(true);
    continueRender(handle);

    return () => {
      renderer.dispose();
      rendererRef.current = null;
      activeCtrlRef.current = null;
      activeKeyRef.current = null;
    };
  }, [handle, width, height]);

  useLayoutEffect(() => {
    if (!ready || !rendererRef.current) return;
    const t = frame / fps;
    const shot = CH4_SHOTS.find((s) => t >= s.startSec && t < s.endSec) ?? CH4_SHOTS[CH4_SHOTS.length - 1];
    const localTime = Math.max(0, t - shot.startSec);
    const shotDur = Math.max(0.1, shot.endSec - shot.startSec);

    if (activeKeyRef.current !== shot.scene) {
      activeCtrlRef.current = FACTORIES[shot.scene]();
      activeKeyRef.current = shot.scene;
    }

    const ctrl = activeCtrlRef.current!;
    ctrl.camera.aspect = width / height;
    ctrl.camera.updateProjectionMatrix();
    ctrl.update(localTime, shot.id, shotDur);
    rendererRef.current.render(ctrl.scene, ctrl.camera);
  }, [frame, fps, ready, width, height]);

  const t = frame / fps;
  const uiScale = width / 1920;

  // Floating Hill-Route Specs Pills (17.5s - 29.8s)
  const showRouteStats = t >= 17.5 && t < 29.8;

  // Active Division Indicator Badge during Sequential Zoom (37.1s - 80.6s)
  const showDivBadge = t >= 37.1 && t < 80.6;
  const divLabel =
    t < 47.2
      ? '🔥 DIVISI 1 / 4 — TEMBAKAN PENGALIH BASILICA'
      : t < 58.5
        ? '🪵 DIVISI 2 / 4 — PEMASANG JUTAAN PAPAN REL'
        : t < 69.9
          ? '🛢️ DIVISI 3 / 4 — PELUMAS LEMAK & MINYAK ZAITUN'
          : t < 74.5
            ? '🐂 DIVISI 4 / 4 — KERBAU PENARIK & KATROL'
            : '🩻 X-RAY DIVISI 4 — RODA GELINDING & KATROL';

  const pillStyle: React.CSSProperties = {
    background: 'rgba(15, 23, 42, 0.90)',
    color: '#FFFFFF',
    border: '3px solid #FACC15',
    borderRadius: 14,
    padding: '12px 24px',
    fontFamily: '"Montserrat", "Arial Black", sans-serif',
    fontWeight: 900,
    fontSize: 26,
    boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 12,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0b0f1a' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={CH4_HUD_CUES}
      />

      {/* Auto-scaled 1920x1080 Documentary Callouts */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          transform: `scale(${uiScale})`,
          transformOrigin: 'top left',
          width: 1920,
          height: 1080,
        }}
      >
        {showRouteStats && (
          <div
            style={{
              position: 'absolute',
              left: 72,
              bottom: 92,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(17.5 * fps), fps })})` }}>
              <span>⛵</span> 70 KAPAL PERANG PULUHAN TON
            </div>
            <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(19.6 * fps), fps })})` }}>
              <span>📏</span> JARAK DARAT: ~3 KILOMETER
            </div>
            <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(22.0 * fps), fps })})` }}>
              <span>⛰️</span> PUNCAK BUKIT: 60+ METER (1 MALAM!)
            </div>
          </div>
        )}

        {showDivBadge && (
          <div
            style={{
              position: 'absolute',
              left: 72,
              bottom: 78,
              ...pillStyle,
              border: t >= 74.5 ? '3px solid #38BDF8' : '3px solid #EF4444',
              background: t >= 74.5 ? 'rgba(6, 40, 68, 0.92)' : 'rgba(28, 12, 16, 0.92)',
              boxShadow: t >= 74.5 ? '0 0 26px rgba(56, 189, 248, 0.65)' : '0 8px 24px rgba(220, 38, 38, 0.45)',
            }}
          >
            {divLabel}
          </div>
        )}
      </AbsoluteFill>

      <Audio src={staticFile('audio/chapter-04.mp3')} />
    </AbsoluteFill>
  );
};
