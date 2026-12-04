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
import { HUD_CUES, getShotAt } from './timeline';
import { HudOverlay } from './HudOverlay';
import {
  SceneController,
  createBasilicaCannonScene,
  createBeachShipScene,
  createCommandTentScene,
  createParchmentMapScene,
  createTheodosianWallScene,
} from './three/scenesPart1';
import {
  createFourDivisionsScene,
  createGoldenHornChainScene,
  createHillConvoyScene,
  createOutroCityScene,
  createPhysicsLabScene,
} from './three/scenesPart2';

const SCENE_FACTORIES: Record<string, () => SceneController> = {
  beachShip: createBeachShipScene,
  parchmentMap: createParchmentMapScene,
  commandTent: createCommandTentScene,
  theodosianWall: createTheodosianWallScene,
  basilicaCannon: createBasilicaCannonScene,
  goldenHornChain: createGoldenHornChainScene,
  fourDivisions: createFourDivisionsScene,
  hillConvoy: createHillConvoyScene,
  physicsLab: createPhysicsLabScene,
  outroCity: createOutroCityScene,
};

export const FullEpisode: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeSceneKeyRef = useRef<string | null>(null);
  const activeCtrlRef = useRef<SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Initializing Three.js WebGLRenderer'));

  // One-time WebGLRenderer setup (internal 1280x720 WebGL buffer for fast swangle cloud rendering,
  // cleanly upscaled inside the 1920x1080 Full HD composition while HUD stays native 1080p vector)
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
    const glW = Math.round(width * 0.6667);
    const glH = Math.round(height * 0.6667);
    renderer.setPixelRatio(1);
    renderer.setSize(glW, glH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    rendererRef.current = renderer;

    // Render initial frame right before continueRender so frame 0 / chunk starts are never blank
    const initShot = getShotAt(0);
    const initCtrl = SCENE_FACTORIES[initShot.scene]();
    activeSceneKeyRef.current = initShot.scene;
    activeCtrlRef.current = initCtrl;
    initCtrl.camera.aspect = width / height;
    initCtrl.camera.updateProjectionMatrix();
    initCtrl.update(0, initShot.variant, initShot.endSec - initShot.startSec);
    renderer.render(initCtrl.scene, initCtrl.camera);

    setReady(true);
    continueRender(handle);

    return () => {
      renderer.dispose();
      rendererRef.current = null;
      activeCtrlRef.current = null;
      activeSceneKeyRef.current = null;
    };
  }, [handle, width, height]);

  // Synchronous per-frame deterministic render inside useLayoutEffect
  useLayoutEffect(() => {
    if (!ready || !rendererRef.current) return;

    const t = frame / fps;
    const shot = getShotAt(t);
    const localTime = Math.max(0, t - shot.startSec);
    const shotDur = Math.max(0.1, shot.endSec - shot.startSec);

    if (activeSceneKeyRef.current !== shot.scene) {
      // Release previous scene reference so RAM stays flat over 12,960 frames
      activeCtrlRef.current = SCENE_FACTORIES[shot.scene]();
      activeSceneKeyRef.current = shot.scene;
    }

    const ctrl = activeCtrlRef.current!;
    ctrl.camera.aspect = width / height;
    ctrl.camera.updateProjectionMatrix();
    ctrl.update(localTime, shot.variant, shotDur);

    rendererRef.current.render(ctrl.scene, ctrl.camera);
  }, [frame, fps, ready, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#121624' }}>
      {/* Never pass width/height JSX attributes to Three.js canvas */}
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
      <HudOverlay
        channelName="DAILY IMAN"
        channelMonogram="DI"
        channelSubtitle="Daily Iman"
        cues={HUD_CUES}
      />
      <Audio src={staticFile('voiceover.mp3')} />
    </AbsoluteFill>
  );
};
