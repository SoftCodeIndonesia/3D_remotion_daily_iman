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
  Ch3SceneController,
  createCh3ChainXRayScene,
  createCh3NavalAmbushScene,
  createCh3TacticalMapScene,
  createCh3TentCrisisScene,
} from './chapter03Scenes';

export const CH3_DURATION_SEC = 61.46;
export const CH3_FPS = 30;
export const CH3_FRAMES = Math.ceil(CH3_DURATION_SEC * CH3_FPS); // 1844 frames

// 100% EXACT audio-verified timestamps from chapter-03.mp3!
const CH3_SHOTS = [
  { id: 'ch3_tactical_map', scene: 'tacticalMap', startSec: 0.0, endSec: 19.5 },  // "Al-Fatih sadar... sisi darat penuh -> serang sisi utara Tanduk Emas!"
  { id: 'ch3_chain_xray', scene: 'chainXRay', startSec: 19.5, endSec: 40.4 },     // "Gembok raksasa: Rantai Besi 300m + pelampung kayu + Menara Galata!"
  { id: 'ch3_naval_ambush', scene: 'navalAmbush', startSec: 40.4, endSec: 50.2 }, // "Kapal Utsmani tersangkut rantai -> hujan panah api!"
  { id: 'ch3_tent_crisis', scene: 'tentCrisis', startSec: 50.2, endSec: 61.46 },  // "Moral turun, penasihat bisik mundur -> Al-Fatih menatap bukit Galata!"
] as const;

const CH3_HUD_CUES: HudCue[] = [
  { id: 'c3_1', startFrame: Math.round(0.2 * 30), endFrame: Math.round(8.5 * 30), topText: 'SISI BARAT PENUH', redBanner: 'BIZANTIUM FOKUS DI 1 SISI', topPx: 48 },
  { id: 'c3_2', startFrame: Math.round(8.8 * 30), endFrame: Math.round(19.3 * 30), topText: 'TITIK LEMAH:', redBanner: 'TANDUK EMAS (UTARA)', topPx: 48 },
  { id: 'c3_3', startFrame: Math.round(19.8 * 30), endFrame: Math.round(29.3 * 30), topText: '2. RANTAI RAKSASA', redBanner: 'PANJANG 300 METER!', topPx: 48 },
  { id: 'c3_4', startFrame: Math.round(29.5 * 30), endFrame: Math.round(40.2 * 30), topText: 'MODE X-RAY BAWAH AIR', redBanner: 'PELAMPUNG KAYU & GALATA', topPx: 46 },
  { id: 'c3_5', startFrame: Math.round(40.6 * 30), endFrame: Math.round(50.0 * 30), topText: 'JALUR LAUT TERKUNCI', redBanner: 'HUJAN PANAH API! 🔥', topPx: 48 },
  { id: 'c3_6', startFrame: Math.round(50.5 * 30), endFrame: Math.round(58.8 * 30), topText: 'MORAL PASUKAN TURUN', redBanner: '"SULTAN, KITA MUNDUR?"', topPx: 48 },
  { id: 'c3_7', startFrame: Math.round(59.0 * 30), endFrame: Math.round(61.3 * 30), topText: 'AL-FATIH DIAM...', redBanner: 'MENATAP BUKIT GALATA!', topPx: 48 },
];

const FACTORIES: Record<string, () => Ch3SceneController> = {
  tacticalMap: createCh3TacticalMapScene,
  chainXRay: createCh3ChainXRayScene,
  navalAmbush: createCh3NavalAmbushScene,
  tentCrisis: createCh3TentCrisisScene,
};

export const Chapter03: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const activeCtrlRef = useRef<Ch3SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Init Chapter03 Three.js'));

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

    const initShot = CH3_SHOTS[0];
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
    const shot = CH3_SHOTS.find((s) => t >= s.startSec && t < s.endSec) ?? CH3_SHOTS[CH3_SHOTS.length - 1];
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

  // Underwater X-Ray Specs Pills (29.5s - 40.2s)
  const showChainPills = t >= 29.5 && t < 40.2;
  const showGalataPill = t >= 35.2 && t < 40.2;

  const cyanPillStyle: React.CSSProperties = {
    background: 'rgba(6, 36, 62, 0.90)',
    color: '#FFFFFF',
    border: '3px solid #38BDF8',
    borderRadius: 14,
    padding: '12px 24px',
    fontFamily: '"Montserrat", "Arial Black", sans-serif',
    fontWeight: 900,
    fontSize: 26,
    boxShadow: '0 0 24px rgba(56, 189, 248, 0.55)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 12,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0e1726' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={CH3_HUD_CUES}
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
        {showChainPills && (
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
            <div style={{ ...cyanPillStyle, transform: `scale(${spring({ frame: frame - Math.round(29.5 * fps), fps })})` }}>
              <span>🪵</span> PELAMPUNG BALOK KAYU RAKSASA
            </div>
            <div style={{ ...cyanPillStyle, transform: `scale(${spring({ frame: frame - Math.round(31.2 * fps), fps })})` }}>
              <span>⛓️</span> RANTAI BESI TEBAL — 300 METER
            </div>
            {showGalataPill && (
              <div
                style={{
                  ...cyanPillStyle,
                  border: '3px solid #FEF08A',
                  transform: `scale(${spring({ frame: frame - Math.round(35.2 * fps), fps })})`,
                }}
              >
                <span>🏰</span> DITARIK DARI MENARA GALATA → KOTA
              </div>
            )}
          </div>
        )}
      </AbsoluteFill>

      <Audio src={staticFile('audio/chapter-03.mp3')} />
    </AbsoluteFill>
  );
};
