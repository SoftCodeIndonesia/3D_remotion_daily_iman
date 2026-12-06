import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { HudCue, HudOverlay } from '../HudOverlay';
import {
  Ch1SceneController,
  createCh1GuardsShockScene,
  createCh1HillShipsScene,
  createCh1MapAndCardsScene,
  createCh1SeaRuleScene,
  createCh1SultanTentScene,
  createCh1ThreeAspectsScene,
} from './chapter01Scenes';

export const CH1_DURATION_SEC = 72.46;
export const CH1_FPS = 30;
export const CH1_FRAMES = Math.ceil(CH1_DURATION_SEC * CH1_FPS); // 2174 frames

// 100% EXACT audio-verified timestamps from chapter-01.mp3!
const CH1_SHOTS = [
  { id: 'ch1_sea_rule', scene: 'seaRule', startSec: 0.0, endSec: 6.8 },         // "kapal perang berlayar di laut... bukan memanjat gunung"
  { id: 'ch1_guards_shock', scene: 'guardsShock', startSec: 6.8, endSec: 16.2 }, // "subuh berkabut 1453, penjaga tembok membeku ketakutan"
  { id: 'ch1_hill_dawn', scene: 'guardsShock', startSec: 16.2, endSec: 24.0 },   // Seamless behind-guards -> ships emerging over hilltop!
  { id: 'ch1_map_unconquered', scene: 'mapCards', startSec: 24.0, endSec: 31.2 }, // "selama >1000 tahun, Konstantinopel kota tak pernah jatuh"
  { id: 'ch1_map_sieges', scene: 'mapCards', startSec: 31.2, endSec: 40.8 },     // ">20 kali dikepung: Persia, Avar, armada awal — mental!"
  { id: 'ch1_sultan_tent', scene: 'sultanTent', startSec: 40.8, endSec: 52.2 },  // "1453, sultan muda 21 tahun Muhammad Al-Fatih"
  { id: 'ch1_three_cards', scene: 'threeAspects', startSec: 52.2, endSec: 64.2 }, // "bedah 3 rintangan paling gila: tembok, rantai, puncak strategi"
  { id: 'ch1_night_teaser', scene: 'hillShips', startSec: 64.2, endSec: 72.46 }, // "70 kapal puluhan ton berlayar di daratan dalam 1 malam!"
] as const;

const CH1_HUD_CUES: HudCue[] = [
  { id: 'h1', startFrame: Math.round(0.2 * 30), endFrame: Math.round(4.7 * 30), topText: 'KAPAL PERANG', redBanner: 'BERLAYAR DI LAUT', topPx: 54 },
  { id: 'h2', startFrame: Math.round(4.8 * 30), endFrame: Math.round(6.7 * 30), topText: 'BUKAN MEMANJAT', redBanner: 'GUNUNG! ❌', topPx: 54 },
  { id: 'h3', startFrame: Math.round(7.2 * 30), endFrame: Math.round(16.0 * 30), topText: 'SUBUH 1453', redBanner: 'PENJAGA MEMBEKU KETAKUTAN!', topPx: 46 },
  { id: 'h4', startFrame: Math.round(16.4 * 30), endFrame: Math.round(23.8 * 30), topText: '70 KAPAL PERANG', redBanner: 'MUNCUL DARI ATAS BUKIT?!', topPx: 54 },
  { id: 'h5', startFrame: Math.round(24.3 * 30), endFrame: Math.round(31.0 * 30), topText: 'KONSTANTINOPEL', redBanner: '1.000+ TAHUN TAK PERNAH JATUH', topPx: 54 },
  { id: 'h6', startFrame: Math.round(31.5 * 30), endFrame: Math.round(40.6 * 30), topText: '20+ PENGEPUNGAN', redBanner: 'SEMUANYA MENTAL!', topPx: 54 },
  { id: 'h7', startFrame: Math.round(41.2 * 30), endFrame: Math.round(52.0 * 30), topText: 'MUHAMMAD AL-FATIH', redBanner: 'SULTAN USIA 21 TAHUN', topPx: 54 },
  { id: 'h8', startFrame: Math.round(52.5 * 30), endFrame: Math.round(64.0 * 30), topText: '3 RINTANGAN PALING GILA', redBanner: 'KONSTANTINOPEL 1453', topPx: 48 },
  { id: 'h9', startFrame: Math.round(64.4 * 30), endFrame: Math.round(72.3 * 30), topText: '70 KAPAL DI DARATAN', redBanner: 'HANYA SATU MALAM!', topPx: 54 },
];

const FACTORIES: Record<string, () => Ch1SceneController> = {
  seaRule: createCh1SeaRuleScene,
  guardsShock: createCh1GuardsShockScene,
  hillShips: createCh1HillShipsScene,
  mapCards: createCh1MapAndCardsScene,
  sultanTent: createCh1SultanTentScene,
  threeAspects: createCh1ThreeAspectsScene,
};

export const Chapter01: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const activeCtrlRef = useRef<Ch1SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Init Chapter01 Three.js'));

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

    // Render frame 0 before continueRender so stills are never blank
    const initShot = CH1_SHOTS[0];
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
    const shot = CH1_SHOTS.find((s) => t >= s.startSec && t < s.endSec) ?? CH1_SHOTS[CH1_SHOTS.length - 1];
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

  // Exact audio-synced floating pills during Shot 5 ("Persia [34s], Avar [35s], sampai armada Islam generasi awal [36.5s]")
  const t = frame / fps;
  const uiScale = width / 1920;
  const showPersia = t >= 33.8 && t < 40.7;
  const showAvar = t >= 35.0 && t < 40.7;
  const showArmada = t >= 36.4 && t < 40.7;

  // Authentic Gentile Bellini (1480) portrait card during Shot 6 (Character Intro: 43.8s - 52.0s)
  const belliniStart = Math.round(43.8 * fps);
  const belliniEnd = Math.round(52.0 * fps);
  const showBellini = frame >= belliniStart && frame < belliniEnd;
  const belliniPop = showBellini
    ? spring({ frame: frame - belliniStart, fps, config: { damping: 14, stiffness: 180 } })
    : 0;
  const belliniOpacity = showBellini
    ? interpolate(frame, [belliniStart, belliniStart + 8, belliniEnd - 8, belliniEnd], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  const pillStyle: React.CSSProperties = {
    background: '#FFFFFF',
    color: '#111827',
    border: '3px solid #111111',
    borderRadius: 12,
    padding: '8px 18px',
    fontFamily: '"Montserrat", "Arial Black", sans-serif',
    fontWeight: 900,
    fontSize: 22,
    boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 10,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#121624' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={CH1_HUD_CUES}
      />

      {/* Authentic Historical Portrait Card: Gentile Bellini (1480) with Source Credit */}
      {showBellini && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            transform: `scale(${uiScale})`,
            transformOrigin: 'top left',
            width: 1920,
            height: 1080,
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 300,
              width: 440,
              opacity: belliniOpacity,
              transform: `scale(${0.88 + 0.12 * belliniPop}) translateY(${(1 - belliniPop) * 28}px)`,
              background: 'linear-gradient(180deg, #1E1612 0%, #110D0A 100%)',
              border: '4px solid #D4AF37',
              borderRadius: 18,
              padding: 14,
              boxShadow: '0 22px 48px rgba(0,0,0,0.72), inset 0 0 0 2px rgba(255,232,175,0.22)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                border: '2px solid rgba(212, 175, 55, 0.55)',
                backgroundColor: '#0E0B09',
              }}
            >
              <Img
                src={staticFile('portraits/alfatih-bellini-1480.jpg')}
                style={{
                  width: '100%',
                  height: 515,
                  objectFit: 'cover',
                  objectPosition: 'center top',
                  display: 'block',
                }}
              />
            </div>

            <div
              style={{
                width: '100%',
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(212, 175, 55, 0.12)',
                border: '1.5px solid rgba(212, 175, 55, 0.42)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: '"Montserrat", "Arial Black", sans-serif',
                  fontWeight: 900,
                  fontSize: 21,
                  letterSpacing: '0.03em',
                  color: '#FDE68A',
                  textTransform: 'uppercase',
                }}
              >
                Potret Asli Sultan Mehmed II
              </div>
              <div
                style={{
                  fontFamily: '"Montserrat", "Inter", sans-serif',
                  fontWeight: 600,
                  fontSize: 15,
                  lineHeight: 1.38,
                  color: '#F3E8D2',
                  marginTop: 4,
                }}
              >
                Sumber: Lukisan Gentile Bellini (1480)
                <br />
                The National Gallery, London
              </div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* Floating Checklist Pills during Shot 5 (20+ Failed Sieges) */}
      {showPersia && (
        <div
          style={{
            position: 'absolute',
            left: 72,
            bottom: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(33.8 * fps), fps })})` }}>
            <span>❌</span> PERSIA (GAGAL)
          </div>
          {showAvar && (
            <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(35.0 * fps), fps })})` }}>
              <span>❌</span> BANGSA AVAR (GAGAL)
            </div>
          )}
          {showArmada && (
            <div style={{ ...pillStyle, transform: `scale(${spring({ frame: frame - Math.round(36.4 * fps), fps })})` }}>
              <span>❌</span> ARMADA AWAL (GAGAL)
            </div>
          )}
        </div>
      )}

      <Audio src={staticFile('audio/chapter-01.mp3')} />
    </AbsoluteFill>
  );
};
