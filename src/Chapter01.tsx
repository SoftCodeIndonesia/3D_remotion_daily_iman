import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import {
  SceneController,
  createBaghdadCityFlythroughScene,
  createCourtyardAndLedgerLongTake,
  createHunainLibraryLongTake,
  createModernPhoneScene,
  createSeatedScribeScene,
  createWorldMapFlyoverScene,
} from './three/scenes';
import { setSatelliteMapTexture } from './three/extraTextures';
import { HudCue, HudOverlay } from './HudOverlay';

const SHOTS = [
  { id: 'hunainLibrary', startSec: 0.0, endSec: 10.6 },
  { id: 'modernPhone', startSec: 10.6, endSec: 14.2 },
  { id: 'seatedScribe', startSec: 14.2, endSec: 18.0 },
  { id: 'worldMapFlyover', startSec: 18.0, endSec: 22.6 },
  { id: 'courtyardLedger', startSec: 22.6, endSec: 39.0 },
  { id: 'baghdadFlythrough', startSec: 39.0, endSec: 60.0 },
] as const;

const SCENE_FACTORIES: Record<string, () => SceneController> = {
  hunainLibrary: createHunainLibraryLongTake,
  modernPhone: createModernPhoneScene,
  seatedScribe: createSeatedScribeScene,
  worldMapFlyover: createWorldMapFlyoverScene,
  courtyardLedger: createCourtyardAndLedgerLongTake,
  baghdadFlythrough: createBaghdadCityFlythroughScene,
};

const CH01_HUD_CUES: HudCue[] = [
  {
    id: 'bab-1-intro',
    startFrame: 6,
    endFrame: 150,
    chapterBadge: { label: 'BAB 1', title: 'HUNAIN & BAIT AL-HIKMAH' },
    topText: 'ABAD KE-9',
    redBanner: 'HUNAIN IBN ISHAQ',
    topPx: 112,
  },
  {
    id: 'salinan-langka',
    startFrame: 174,
    endFrame: 306,
    topText: 'SALINAN LANGKA',
    redBanner: 'SULIT DITEMUKAN',
    topPx: 28,
  },
  {
    id: 'hari-ini',
    startFrame: 330,
    endFrame: 417,
    topText: 'HARI INI',
    redBanner: 'HITUNGAN DETIK',
    checkBadge: true,
    topPx: 28,
  },
  {
    id: 'masa-hunain',
    startFrame: 438,
    endFrame: 530,
    topText: 'MASA HUNAIN',
    redBanner: 'DISALIN TANGAN',
    topPx: 28,
  },
  {
    id: 'berburu-naskah',
    startFrame: 549,
    endFrame: 668,
    topText: 'BERBURU NASKAH',
    redBanner: 'LINTAS KOTA',
    topPx: 28,
  },
  {
    id: 'satu-pertanyaan',
    startFrame: 765,
    endFrame: 852,
    topText: 'SATU PERTANYAAN',
    redBanner: 'APAKAH LENGKAP?',
    topPx: 28,
  },
  {
    id: 'catatan-hunain',
    startFrame: 870,
    endFrame: 954,
    topText: 'CATATAN HUNAIN',
    redBanner: 'ARSIP SEJARAH',
    topPx: 28,
  },
  {
    id: 'tiga-data',
    startFrame: 972,
    endFrame: 1158,
    topText: '3 DATA PENTING',
    redBanner: 'ARSIP TERJEMAHAN',
    topPx: 28,
  },
  {
    id: 'baghdad-pill',
    startFrame: 1200,
    endFrame: 1305,
    locationPill: { text: 'BAGHDAD · BAIT AL-HIKMAH', leftPct: 50, topPct: 30 },
  },
  {
    id: 'kota-ilmu',
    startFrame: 1305,
    endFrame: 1398,
    topText: 'KOTA ILMU ABBASIYAH',
    redBanner: 'BAGHDAD',
    topPx: 28,
  },
  {
    id: 'rumah-kebijaksanaan',
    startFrame: 1428,
    endFrame: 1566,
    topText: 'KEHIDUPAN ILMU',
    redBanner: 'MULAI DARI 1 BUKU',
    topPx: 28,
  },
  {
    id: 'kekhalifahan',
    startFrame: 1593,
    endFrame: 1665,
    topText: 'KEKHALIFAHAN',
    redBanner: 'ABBASIYAH',
    topPx: 28,
  },
  {
    id: 'pusat-intelektual',
    startFrame: 1680,
    endFrame: 1788,
    topText: 'PUSAT INTELEKTUAL',
    redBanner: 'DUNIA ISLAM',
    topPx: 28,
  },
];

export const Chapter01: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const scenesRef = useRef<Record<string, SceneController>>({});
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Initializing Three.js WebGLRenderer'));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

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

    const loader = new THREE.TextureLoader();
    loader.load(
      staticFile('middle-east-satellite-map.jpg'),
      (satTex) => {
        if (cancelled) return;
        satTex.colorSpace = THREE.SRGBColorSpace;
        satTex.anisotropy = 4;
        setSatelliteMapTexture(satTex);

        const initCtrl = SCENE_FACTORIES.hunainLibrary();
        scenesRef.current.hunainLibrary = initCtrl;
        initCtrl.camera.aspect = width / height;
        initCtrl.camera.updateProjectionMatrix();
        initCtrl.update(0);
        renderer.render(initCtrl.scene, initCtrl.camera);

        setReady(true);
        continueRender(handle);
      },
      undefined,
      () => {
        if (cancelled) return;
        const initCtrl = SCENE_FACTORIES.hunainLibrary();
        scenesRef.current.hunainLibrary = initCtrl;
        initCtrl.camera.aspect = width / height;
        initCtrl.camera.updateProjectionMatrix();
        initCtrl.update(0);
        renderer.render(initCtrl.scene, initCtrl.camera);

        setReady(true);
        continueRender(handle);
      }
    );

    return () => {
      cancelled = true;
      renderer.dispose();
      rendererRef.current = null;
      scenesRef.current = {};
    };
  }, [handle, width, height]);

  useLayoutEffect(() => {
    if (!ready || !rendererRef.current) return;

    const t = frame / fps;
    const activeShot =
      SHOTS.find((s) => t >= s.startSec && t < s.endSec) ?? SHOTS[SHOTS.length - 1];
    const localTime = Math.max(0, t - activeShot.startSec);

    if (!scenesRef.current[activeShot.id]) {
      scenesRef.current[activeShot.id] = SCENE_FACTORIES[activeShot.id]();
    }
    const ctrl = scenesRef.current[activeShot.id];
    ctrl.camera.aspect = width / height;
    ctrl.camera.updateProjectionMatrix();
    ctrl.update(localTime);

    rendererRef.current.render(ctrl.scene, ctrl.camera);
  }, [frame, fps, ready, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#121624' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
      <HudOverlay logoFile="daily-iman-logo.jpg" cues={CH01_HUD_CUES} />
      <Audio src={staticFile('chapter-01.wav')} />
    </AbsoluteFill>
  );
};
