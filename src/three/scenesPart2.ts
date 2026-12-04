import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import {
  createSandstoneBrickTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
} from './textures';
import { DeckFireSystem } from './vfx';
import { createCitySkyline, createOceanWater, createWarship } from './ships';
import { SceneController, addSkyDome } from './scenesPart1';

// ============================================================================
// 6. GOLDEN HORN GIANT IRON CHAIN + UNDERWATER CYAN X-RAY (Ch 3)
// ============================================================================
export function createGoldenHornChainScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x7c82ad, 0.006);
  addSkyDome(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 420);
  scene.add(new THREE.HemisphereLight(0xc2c8f2, 0x3b4466, 1.35));
  const moon = new THREE.DirectionalLight(0xe4eeff, 1.2);
  moon.position.set(-16, 26, 18);
  scene.add(moon);

  const ocean = createOceanWater(0x3e5c9c, createWaterNormalTexture());
  ocean.mesh.position.y = -0.15;
  scene.add(ocean.mesh);

  // Galata Tower anchor on right
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.8, 12, 20),
    new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(3, 4), roughness: 0.85 })
  );
  tower.position.set(16, 5.5, 0);
  addInkOutline(tower, 1.02);
  scene.add(tower);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.7, 3.6, 20),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.75 })
  );
  roof.position.set(16, 13.3, 0);
  scene.add(roof);

  // 300-meter Giant Iron Chain + Floating Timber Buoys across the water
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26262a, metalness: 0.85, roughness: 0.3 });
  const buoyMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#8c5d32', 'rgba(35,20,8,0.5)', 1, 2),
    roughness: 0.82,
  });

  const chainGroup = new THREE.Group();
  for (let x = -16; x <= 14; x += 1.6) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 10, 18), ironMat);
    link.position.set(x, 0.25, 0);
    link.rotation.y = (Math.round(x) % 2) * (Math.PI / 2);
    chainGroup.add(link);

    if (Math.abs(x) % 3.2 < 0.2) {
      const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.8, 12), buoyMat);
      buoy.rotation.x = Math.PI / 2;
      buoy.position.set(x, 0.05, 0);
      addInkOutline(buoy, 1.05);
      chainGroup.add(buoy);
    }
  }
  scene.add(chainGroup);

  // Ottoman Galley attempting to breach and hitting the chain
  const galley = createWarship({
    faction: 'byzantine',
    length: 16,
    width: 3.2,
    withSails: false,
    withCrew: true,
    oarCountPerSide: 10,
  });
  galley.root.rotation.y = -Math.PI / 2;
  scene.add(galley.root);

  const fire = new DeckFireSystem(2.6, 1.8, 404);
  fire.root.position.set(2.5, 1.4, 0);
  galley.root.add(fire.root);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    ocean.update(t);
    galley.update(t);

    if (variant === 'xrayChain') {
      // Translucent cyan water reveals floating buoys & chain tension!
      (ocean.mesh.material as THREE.MeshStandardMaterial).transparent = true;
      (ocean.mesh.material as THREE.MeshStandardMaterial).opacity = 0.45;
      galley.root.visible = false;
      camera.position.set(THREE.MathUtils.lerp(-10, 8, p), 5.2, 11.5);
      camera.lookAt(0, 0.5, 0);
    } else {
      (ocean.mesh.material as THREE.MeshStandardMaterial).transparent = false;
      (ocean.mesh.material as THREE.MeshStandardMaterial).opacity = 1.0;
      galley.root.visible = true;
      // Galley rams chain and gets stuck under deck fire
      const zPos = THREE.MathUtils.lerp(18, 9.2, THREE.MathUtils.smoothstep(p, 0, 0.55));
      galley.root.position.set(-2, 0, zPos);
      fire.root.visible = p > 0.45;
      fire.update(t, 0.6);
      camera.position.set(THREE.MathUtils.lerp(-12, -7, p), 7.5, 19.5);
      camera.lookAt(-1, 1.8, 5);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 7. 4-DIVISION SECRET NIGHT OPERATIONS CUTAWAY DIORAMA (Ch 4)
// ============================================================================
export function createFourDivisionsScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2438);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x2b2d42, 1.25));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.3);
  key.position.set(10, 20, 20);
  scene.add(key);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  const roomColors = [0x8c5a3c, 0x5c7344, 0x8a6d3b, 0x3b5878];
  const workers: BeanCharacter[] = [];

  // 4 Side-by-Side Red-Framed Cutaway Boxes (Signature Setau Kita Diorama!)
  for (let i = 0; i < 4; i++) {
    const rx = -9.75 + i * 6.5;
    const box = new THREE.Group();
    box.position.set(rx, 0, 0);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.25, 4.8),
      new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.9 })
    );
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 4.2, 0.2),
      new THREE.MeshStandardMaterial({ color: roomColors[i], roughness: 0.85 })
    );
    back.position.set(0, 2.1, -2.3);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 0.26), frameMat);
    topBar.position.set(0, 4.2, 2.35);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 0.26), frameMat);
    botBar.position.set(0, 0.0, 2.35);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.4, 0.26), frameMat);
    leftBar.position.set(-3.0, 2.1, 2.35);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.4, 0.26), frameMat);
    rightBar.position.set(3.0, 2.1, 2.35);
    box.add(floor, back, topBar, botBar, leftBar, rightBar);

    // Worker inside each division
    const w = new BeanCharacter({
      armor: i === 0 ? 'ottomanRed' : i === 3 ? 'ottomanSultan' : 'peasantBrown',
      headgear: i === 0 || i === 3 ? 'turban' : 'hairCap',
      expression: 'focused',
      withBucket: i === 2,
    });
    w.root.position.set(-1.1, 0.15, 0.3);
    w.root.rotation.y = 0.65;
    box.add(w.root);
    workers.push(w);

    // Distinct 3D Prop per Division
    if (i === 0) {
      // Div 1: Diversion Cannon
      const c = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.42, 2.4, 16),
        new THREE.MeshStandardMaterial({ color: 0xb88635, metalness: 0.8, roughness: 0.3 })
      );
      c.rotation.z = -Math.PI / 2;
      c.position.set(1.1, 0.9, 0.2);
      box.add(c);
    } else if (i === 1) {
      // Div 2: Timber Rail Planks
      const plankMat = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.85 });
      for (let k = 0; k < 5; k++) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 2.6), plankMat);
        pl.position.set(0.2 + k * 0.52, 0.22, 0.2);
        box.add(pl);
      }
    } else if (i === 2) {
      // Div 3: Glistening Greased Rail Planks (Tallow & Olive Oil)
      const slickMat = new THREE.MeshStandardMaterial({
        color: 0xe6b85c,
        roughness: 0.08,
        metalness: 0.25,
      });
      const slick = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.2), slickMat);
      slick.position.set(1.1, 0.22, 0.2);
      box.add(slick);
    } else {
      // Div 4: Cyan X-Ray Roller Cradle & Ship Hull
      const xrayHull = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.9, 1.3),
        new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.45,
        })
      );
      xrayHull.position.set(1.0, 1.15, 0.2);
      addEdgeLines(xrayHull, 25, 0x7dd3fc);
      box.add(xrayHull);

      // Wooden roller cylinders underneath
      for (let r = 0; r < 4; r++) {
        const roller = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 1.8, 14),
          new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.7 })
        );
        roller.rotation.x = Math.PI / 2;
        roller.position.set(0.0 + r * 0.65, 0.42, 0.2);
        box.add(roller);
      }
    }

    scene.add(box);
  }

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    workers.forEach((w, idx) => {
      if (idx === 2) w.setPourBucket(0.5 + Math.sin(t * 3) * 0.4);
      else w.setWalk(t, 4.5);
    });

    if (variant === 'wideOverview') {
      camera.position.set(0, 3.2, THREE.MathUtils.lerp(24, 21.5, p));
      camera.lookAt(0, 2.0, 0);
    } else if (variant === 'focusDiv12') {
      const targetX = THREE.MathUtils.lerp(-9.75, -3.25, THREE.MathUtils.smoothstep(p, 0.35, 0.65));
      camera.position.set(targetX, 2.4, 9.2);
      camera.lookAt(targetX, 1.8, 0);
    } else {
      // focusDiv34Xray
      const targetX = THREE.MathUtils.lerp(3.25, 9.75, THREE.MathUtils.smoothstep(p, 0.35, 0.65));
      camera.position.set(targetX, 2.4, 8.8);
      camera.lookAt(targetX, 1.7, 0);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 8. NIGHT TORCHLIGHT HILL CONVOY & DAWN 70-SHIP DESCENT (Ch 1 Teaser & Ch 5)
// ============================================================================
export function createHillConvoyScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x3a4068, 0.008);
  addSkyDome(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400);
  const hemi = new THREE.HemisphereLight(0x9ea8db, 0x2d3a24, 1.15);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd2a0, 1.25);
  key.position.set(16, 22, 14);
  scene.add(key);

  // Golden Horn water below the hill
  const ocean = createOceanWater(0x3e5c9c, createWaterNormalTexture());
  ocean.mesh.position.y = -0.3;
  scene.add(ocean.mesh);

  // Sloped Green Galata Hill descending into the Golden Horn
  const hill = new THREE.Mesh(
    new THREE.ConeGeometry(28, 16, 32),
    new THREE.MeshStandardMaterial({ color: 0x4b6e34, roughness: 0.92 })
  );
  hill.scale.set(1.5, 0.85, 1.1);
  hill.position.set(-14, 5.2, -10);
  scene.add(hill);

  // Greased wooden rail ramp sloping down into the water
  const ramp = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.4, 4.5),
    new THREE.MeshStandardMaterial({
      map: createWoodPlankTexture('#b58852', 'rgba(40,22,8,0.5)', 4, 2),
      roughness: 0.25,
    })
  );
  ramp.position.set(-2, 4.2, -2);
  ramp.rotation.z = -0.32;
  scene.add(ramp);

  // Convoy of 3 Hero Ottoman Warships gliding over the greased hilltop rails with crimson sails!
  const ships: ReturnType<typeof createWarship>[] = [];
  for (let i = 0; i < 3; i++) {
    const s = createWarship({
      faction: 'byzantine',
      length: 11,
      width: 2.6,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 6,
    });
    scene.add(s.root);
    ships.push(s);
  }

  // Warm orange torch PointLight accompanying night convoy
  const torchLight = new THREE.PointLight(0xff8c24, 7.5, 28);
  torchLight.position.set(-2, 7, 1);
  scene.add(torchLight);

  // Shocked Byzantine watchman on foreground north wall (for dawnGuardShock!)
  const northWall = new THREE.Mesh(
    new THREE.BoxGeometry(10, 3.2, 2.0),
    new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(3, 1.5), roughness: 0.85 })
  );
  northWall.position.set(14, 1.2, 12);
  addEdgeLines(northWall, 25, 0x3b2a1c);
  scene.add(northWall);

  const watchman = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'byzantineHelmet',
    expression: 'panicked',
  });
  watchman.root.position.set(13.2, 2.8, 12);
  watchman.root.rotation.y = -2.3;
  scene.add(watchman.root);

  // White splash ring spheres when ship hits Golden Horn water
  const splashGroup = new THREE.Group();
  const splashMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.85 });
  const splashes: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), splashMat);
    splashGroup.add(sp);
    splashes.push(sp);
  }
  scene.add(splashGroup);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    ocean.update(t);
    watchman.setPanic(t, 0);

    // Move 3 ships smoothly down the greased hillside rails
    ships.forEach((s, idx) => {
      const u = (p * 0.85 + idx * 0.28) % 1.15;
      const x = THREE.MathUtils.lerp(-14, 11, u);
      const y = Math.max(0.05, THREE.MathUtils.lerp(8.8, -0.2, u));
      s.root.position.set(x, y, -2 + idx * 0.4);
      s.root.rotation.z = y > 0.2 ? -0.32 : 0;
    });

    const isNight = variant === 'nightTorchMarch';
    torchLight.intensity = isNight ? 8.5 + Math.sin(t * 20) * 1.4 : 2.0;
    scene.fog = new THREE.FogExp2(isNight ? 0x1e2240 : 0xdcb49a, isNight ? 0.01 : 0.006);

    splashGroup.visible = variant === 'splashIntoHorn';
    if (splashGroup.visible) {
      const spCycle = (t * 0.9) % 1;
      splashes.forEach((sp, i) => {
        const a = (i / splashes.length) * Math.PI * 2;
        sp.position.set(
          8.5 + Math.cos(a) * (1.2 + spCycle * 4.5),
          Math.max(0, Math.sin(spCycle * Math.PI) * 3.8),
          -2 + Math.sin(a) * (1.2 + spCycle * 3.8)
        );
        sp.scale.setScalar(1.1 - spCycle * 0.6);
      });
    }

    if (variant === 'dawnGuardShock') {
      camera.position.set(THREE.MathUtils.lerp(16.5, 11.5, p), 4.6, THREE.MathUtils.lerp(16.2, 13.5, p));
      camera.lookAt(THREE.MathUtils.lerp(12.5, -2, p), THREE.MathUtils.lerp(4.0, 5.2, p), THREE.MathUtils.lerp(11, -2, p));
    } else if (variant === 'splashIntoHorn') {
      camera.position.set(THREE.MathUtils.lerp(16, 12, p), 4.5, 11.5);
      camera.lookAt(7.5, 1.5, -2);
    } else {
      camera.position.set(THREE.MathUtils.lerp(4, 9, p), 7.8, 17.5);
      camera.lookAt(-2, 4.2, -2);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 9. MODERN PHYSICS LAB (Ch 6 Scientific Friction & Wind Proof)
// ============================================================================
export function createPhysicsLabScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef5fc);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c9d9, 1.4));
  const ceiling = new THREE.DirectionalLight(0xffffff, 1.2);
  ceiling.position.set(6, 14, 10);
  scene.add(ceiling);

  // Clean White Tiled Back Wall + Light-Blue Lab Cabinets + Black Benchtop
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
  );
  backWall.position.set(0, 4.5, -3.5);
  scene.add(backWall);

  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x7ea8c4, roughness: 0.65 });
  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(14, 1.8, 2.8), cabinetMat);
  benchBase.position.set(0, 0.9, 0);
  addEdgeLines(benchBase, 25, 0x1e293b);
  scene.add(benchBase);

  const benchTop = new THREE.Mesh(
    new THREE.BoxGeometry(14.3, 0.18, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.45 })
  );
  benchTop.position.set(0, 1.88, 0);
  scene.add(benchTop);

  // Whiteboard with Physics Formula "F_gesek = μ × N (-70%)"
  const wbCanvas = document.createElement('canvas');
  wbCanvas.width = 512;
  wbCanvas.height = 256;
  const ctx = wbCanvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 42px Arial';
  ctx.fillText('F_gesek = μ × N', 60, 105);
  ctx.fillStyle = '#DC2626';
  ctx.font = 'bold 38px Arial';
  ctx.fillText('Lemak Hewani: -70% μ', 45, 185);
  const wbTex = new THREE.CanvasTexture(wbCanvas);
  wbTex.colorSpace = THREE.SRGBColorSpace;
  const whiteboard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.8),
    new THREE.MeshBasicMaterial({ map: wbTex })
  );
  whiteboard.position.set(2.2, 4.2, -3.4);
  scene.add(whiteboard);

  // Bespectacled Bean Scientist in White Lab Coat
  const scientist = new BeanCharacter({
    armor: 'labCoat',
    headgear: 'glasses',
    expression: 'smug',
  });
  scientist.root.position.set(-2.8, 0.4, -1.6);
  scientist.root.rotation.y = 0.25;
  scene.add(scientist.root);

  // Lab Test Track + Miniature Ship Block + Glass Beaker of Oil + Mini Wind Fan
  const track = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.15, metalness: 0.15 })
  );
  track.position.set(1.2, 2.04, 0.2);
  addEdgeLines(track, 25, 0x3b2a1c);
  scene.add(track);

  const testShip = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.55, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 })
  );
  addInkOutline(testShip, 1.05);
  scene.add(testShip);

  const miniSail = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
  );
  miniSail.rotation.y = Math.PI / 2;
  miniSail.position.set(0, 0.65, 0);
  testShip.add(miniSail);

  const beaker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.78, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, roughness: 0.1 })
  );
  beaker.position.set(-2.2, 2.35, 0.35);
  scene.add(beaker);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    scientist.setIdle(t, 0);
    miniSail.visible = variant === 'rollersAndWind';

    // Smoothly slides across oiled lab track repeatedly
    const slide = (t * 0.42) % 1;
    testShip.position.set(THREE.MathUtils.lerp(-0.9, 3.2, slide), 2.38, 0.2);

    camera.position.set(THREE.MathUtils.lerp(-1.2, 1.4, p), 3.35, 6.8);
    camera.lookAt(0.4, 2.6, -0.6);
  };

  return { scene, camera, update };
}

// ============================================================================
// 10. GOLDEN SUNSET 29 MAY 1453 & FLOATING GOLDEN "?" OUTRO (Ch 6)
// ============================================================================
export function createOutroCityScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xeab58b, 0.0045);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 450);
  scene.add(new THREE.HemisphereLight(0xffe0ba, 0x7a574b, 1.25));
  const sun = new THREE.DirectionalLight(0xffbd75, 2.0);
  sun.position.set(22, 14, -24);
  scene.add(sun);

  const ocean = createOceanWater(0x9e7d6c, createWaterNormalTexture());
  ocean.mesh.position.y = -0.25;
  scene.add(ocean.mesh);

  const skyline = createCitySkyline(createSandstoneBrickTexture(12, 2));
  skyline.position.set(0, 0, -45);
  scene.add(skyline);

  // Hero Ottoman Dromon gliding smoothly across golden ocean
  const heroShip = createWarship({
    faction: 'byzantine',
    length: 18,
    width: 3.4,
    withSails: true,
    withCrew: true,
    oarCountPerSide: 12,
  });
  heroShip.root.position.set(0, 0, 0);
  scene.add(heroShip.root);

  // Glowing 3D Golden Question Mark "?" floating above the sail (Signature Outro!)
  const qGroup = new THREE.Group();
  const goldGlow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.8,
  });
  const qHook = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.26, 14, 24, Math.PI * 1.45), goldGlow);
  qHook.position.set(0, 2.0, 0);
  qHook.rotation.z = -Math.PI * 0.25;
  const qStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.9, 12), goldGlow);
  qStem.position.set(0, 0.9, 0);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), goldGlow);
  qDot.position.set(0, 0.0, 0);
  qGroup.add(qHook, qStem, qDot);
  qGroup.position.set(0, 8.8, 0);
  scene.add(qGroup);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    ocean.update(t);
    heroShip.update(t);
    heroShip.root.position.z = -t * 0.35;

    qGroup.visible = variant === 'questionOutro';
    qGroup.position.set(0, 8.8 + Math.sin(t * 2.5) * 0.35, heroShip.root.position.z);
    qGroup.rotation.y = t * 1.2;

    if (variant === 'victorySunset') {
      camera.position.set(THREE.MathUtils.lerp(-12, 8, p), 8.5, 22);
      camera.lookAt(0, 4.2, -18);
    } else {
      // Slow sweeping pull-back hero outro
      camera.position.set(THREE.MathUtils.lerp(6, 12, p), THREE.MathUtils.lerp(7.5, 10.5, p), THREE.MathUtils.lerp(18, 28, p));
      camera.lookAt(0, 5.2, heroShip.root.position.z);
    }
  };

  return { scene, camera, update };
}
