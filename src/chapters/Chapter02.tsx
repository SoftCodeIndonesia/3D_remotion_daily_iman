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
  Ch2SceneController,
  createCh2BasilicaCannonScene,
  createCh2WallRepairScene,
  createCh2WallsHeroScene,
  createCh2XRayWallsScene,
} from './chapter02Scenes';

export const CH2_DURATION_SEC = 76.01;
export const CH2_FPS = 30;
export const CH2_FRAMES = Math.ceil(CH2_DURATION_SEC * CH2_FPS); // 2281 frames

// 100% EXACT audio-verified timestamps from chapter-02.mp3!
const CH2_SHOTS = [
  { id: 'ch2_walls_hero', scene: 'wallsHero', startSec: 0.0, endSec: 7.4 },            // "Rintangan pertama... Tembok Theodosius."
  { id: 'ch2_xray_cutaway', scene: 'xrayWalls', startSec: 7.4, endSec: 27.8 },         // "Bedah pakai mode X-ray: Parit 20m, Tembok Luar 8m, Tembok Utama 12m x 5m"
  { id: 'ch2_catapult_bounce', scene: 'wallsHero', startSec: 27.8, endSec: 32.1 },     // "Ketapel batu zaman dulu cuma bikin debu doang!"
  { id: 'ch2_basilica_cannon', scene: 'basilica', startSec: 32.1, endSec: 52.5 },      // "Insinyur Orban & Meriam Basilica 8m, peluru batu 500 kg sejauh 1,5 km!"
  { id: 'ch2_overheat_cooldown', scene: 'basilica', startSec: 52.5, endSec: 63.8 },    // "Kelemahan fatal: laras super panas, cooldown 3 jam pakai minyak zaitun!"
  { id: 'ch2_wall_repair_stalemate', scene: 'wallRepair', startSec: 63.8, endSec: 76.01 }, // "Warga Bizantium menambal lubang pakai kayu & tanah -> tarik-ulur!"
] as const;

const CH2_HUD_CUES: HudCue[] = [
  { id: 'c2_1', startFrame: Math.round(0.2 * 30), endFrame: Math.round(7.2 * 30), topText: '1. TEMBOK THEODOSIUS', redBanner: 'TERKUAT DI DUNIA', topPx: 48 },
  { id: 'c2_2', startFrame: Math.round(7.6 * 30), endFrame: Math.round(27.5 * 30), topText: 'MODE X-RAY', redBanner: '3 LAPIS JEBAKAN BERUNTUN', topPx: 46 },
  { id: 'c2_3', startFrame: Math.round(28.0 * 30), endFrame: Math.round(31.9 * 30), topText: 'KETAPEL BIASA', redBanner: 'CUMA BIKIN DEBU! ❌', topPx: 50 },
  { id: 'c2_4', startFrame: Math.round(32.4 * 30), endFrame: Math.round(44.2 * 30), topText: 'MERIAM BASILICA', redBanner: 'MONSTER PERUNGGU 8 METER', topPx: 48 },
  { id: 'c2_5', startFrame: Math.round(44.5 * 30), endFrame: Math.round(52.3 * 30), topText: 'PELURU BATU 500 KG', redBanner: 'JARAK TEMBAK 1,5 KM!', topPx: 48 },
  { id: 'c2_6', startFrame: Math.round(52.8 * 30), endFrame: Math.round(63.6 * 30), topText: 'KELEMAHAN FATAL:', redBanner: 'OVERHEAT — COOLDOWN 3 JAM!', topPx: 48 },
  { id: 'c2_7', startFrame: Math.round(64.0 * 30), endFrame: Math.round(70.2 * 30), topText: 'JEDA 3 JAM:', redBanner: 'TEMBOK DITAMBAL LAGI!', topPx: 48 },
  { id: 'c2_8', startFrame: Math.round(70.5 * 30), endFrame: Math.round(75.8 * 30), topText: 'JALUR DARAT BUNTU', redBanner: 'TARIK-ULUR MENGURAS WAKTU', topPx: 48 },
];

const FACTORIES: Record<string, () => Ch2SceneController> = {
  wallsHero: createCh2WallsHeroScene,
  xrayWalls: createCh2XRayWallsScene,
  basilica: createCh2BasilicaCannonScene,
  wallRepair: createCh2WallRepairScene,
};

export const Chapter02: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const activeCtrlRef = useRef<Ch2SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Init Chapter02 Three.js'));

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

    const initShot = CH2_SHOTS[0];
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
    const shot = CH2_SHOTS.find((s) => t >= s.startSec && t < s.endSec) ?? CH2_SHOTS[CH2_SHOTS.length - 1];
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

  // X-Ray Measurement Callout Pills (synced to 15.6s, 18.5s, 21.5s)
  const showL1 = t >= 15.6 && t < 27.6;
  const showL2 = t >= 18.5 && t < 27.6;
  const showL3 = t >= 21.5 && t < 27.6;

  // Cooldown 3-Hour Live Timer Badge (52.8s - 63.6s)
  const showTimer = t >= 52.8 && t < 63.6;
  const timerProgress = Math.max(0, Math.min(1, (t - 52.8) / 10.2));
  const simMinutes = Math.round(timerProgress * 180);
  const hh = String(Math.floor(simMinutes / 60)).padStart(2, '0');
  const mm = String(simMinutes % 60).padStart(2, '0');

  const xrayPillStyle = (active: boolean): React.CSSProperties => ({
    background: active ? 'rgba(6, 182, 212, 0.92)' : 'rgba(8, 30, 52, 0.86)',
    color: '#FFFFFF',
    border: active ? '3px solid #FEF08A' : '2px solid #38BDF8',
    borderRadius: 14,
    padding: '12px 24px',
    fontFamily: '"Montserrat", "Arial Black", sans-serif',
    fontWeight: 900,
    fontSize: 28,
    boxShadow: active ? '0 0 28px rgba(56, 189, 248, 0.7)' : '0 8px 20px rgba(0,0,0,0.45)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 14,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#06101d' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={CH2_HUD_CUES}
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
        {/* Cyan X-Ray 3-Layer Measurement Checklist */}
        {showL1 && (
          <div
            style={{
              position: 'absolute',
              left: 72,
              bottom: 92,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div
              style={{
                ...xrayPillStyle(t < 18.5),
                transform: `scale(${spring({ frame: frame - Math.round(15.6 * fps), fps })})`,
              }}
            >
              <span>🌊</span> 1. PARIT AIR — LEBAR 20 METER
            </div>
            {showL2 && (
              <div
                style={{
                  ...xrayPillStyle(t >= 18.5 && t < 21.5),
                  transform: `scale(${spring({ frame: frame - Math.round(18.5 * fps), fps })})`,
                }}
              >
                <span>🧱</span> 2. TEMBOK LUAR — TINGGI 8 METER
              </div>
            )}
            {showL3 && (
              <div
                style={{
                  ...xrayPillStyle(t >= 21.5),
                  transform: `scale(${spring({ frame: frame - Math.round(21.5 * fps), fps })})`,
                }}
              >
                <span>🏰</span> 3. TEMBOK UTAMA — 12M × TEBAL 5M
              </div>
            )}
          </div>
        )}

        {/* 3-Hour Overheat Cooldown Live Timer */}
        {showTimer && (
          <div
            style={{
              position: 'absolute',
              right: 84,
              bottom: 96,
              background: 'linear-gradient(180deg, #2A120A 0%, #140804 100%)',
              border: '4px solid #F97316',
              borderRadius: 18,
              padding: '18px 32px',
              boxShadow: '0 14px 36px rgba(249, 115, 22, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: `scale(${spring({ frame: frame - Math.round(52.8 * fps), fps })})`,
            }}
          >
            <div
              style={{
                fontFamily: '"Montserrat", "Arial Black", sans-serif',
                fontWeight: 800,
                fontSize: 22,
                color: '#FDBA74',
                letterSpacing: '0.06em',
              }}
            >
              🔥 COOLDOWN MINYAK ZAITUN
            </div>
            <div
              style={{
                fontFamily: '"Montserrat", "Arial Black", sans-serif',
                fontWeight: 900,
                fontSize: 64,
                color: '#FFFFFF',
                marginTop: 4,
              }}
            >
              ⏳ {hh}:{mm} / 03:00
            </div>
          </div>
        )}
      </AbsoluteFill>

      <Audio src={staticFile('audio/chapter-02.mp3')} />
    </AbsoluteFill>
  );
};
