import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from '../three/outline';
import { BeanCharacter } from '../three/BeanCharacter';
import {
  createSandstoneBrickTexture,
  createSkyTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
} from '../three/textures';
import { CampfireSystem } from '../three/vfx';
import { createOceanWater, createWarship } from '../three/ships';

export interface Ch4SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number, shotId: string, shotDur: number) => void;
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(x, 0, 1), 3);
const easeInOutCubic = (x: number) => {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

function addSky(scene: THREE.Scene, mood: 'twilight' | 'sunset') {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(260, 36, 20),
    new THREE.MeshBasicMaterial({
      map: createSkyTexture(mood),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(sky);
}

/**
 * Stylized 3D Horned Ox (Kerbau Penarik) matching the smooth Bean-3D aesthetic with ink outlines!
 */
function createStylizedOx(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.85 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe5dec9, roughness: 0.5 });

  // Plump rounded ox torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.85, 8, 16), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.72, 0);
  addInkOutline(body, 1.045);
  g.add(body);

  // Rounded ox head facing +X
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyMat);
  head.position.set(0.68, 0.86, 0);
  addInkOutline(head, 1.05);
  g.add(head);

  // Curved white-cream horns
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 8), hornMat);
    horn.position.set(0.72, 1.08, side * 0.2);
    horn.rotation.x = side * 0.65;
    horn.rotation.z = -0.3;
    addInkOutline(horn, 1.08);
    g.add(horn);
  }

  // 4 sturdy legs
  const legPositions: [number, number][] = [
    [-0.36, -0.2],
    [-0.36, 0.2],
    [0.36, -0.2],
    [0.36, 0.2],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.55, 8), bodyMat);
    leg.position.set(lx, 0.28, lz);
    g.add(leg);
  });

  // Wooden shoulder yoke bar
  const yoke = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 })
  );
  yoke.position.set(0.42, 1.05, 0);
  g.add(yoke);

  return g;
}

/**
 * Museum vintage cartography map for Al-Fatih's war table in Chapter 4 Part 1.
 */
function createCh4TableMapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Vivid slate-teal sea so Bosphorus & Golden Horn inlet are immediately readable
  ctx.fillStyle = '#25638A';
  ctx.fillRect(0, 0, 1024, 512);

  const drawLand = (pts: [number, number][]) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#E7DCC8';
    ctx.fill();
    ctx.strokeStyle = '#3B342B';
    ctx.lineWidth = 4;
    ctx.stroke();
  };

  // Constantinople Peninsula (bottom-left)
  drawLand([
    [0, 260],
    [180, 275],
    [350, 325],
    [475, 365],
    [515, 425],
    [440, 512],
    [0, 512],
  ]);

  // Galata / Pera Peninsula (center-top above the Golden Horn inlet!)
  drawLand([
    [0, 0],
    [720, 0],
    [680, 210],
    [590, 285],
    [480, 265],
    [320, 225],
    [140, 195],
    [0, 185],
  ]);

  // Anatolia (right coast across Bosphorus)
  drawLand([
    [870, 0],
    [1024, 0],
    [1024, 512],
    [840, 512],
    [830, 260],
  ]);

  // Crisp readable vintage serif labels
  ctx.fillStyle = '#3B342B';
  ctx.font = 'italic 700 28px Georgia, serif';
  ctx.fillText('Constantinopolis', 120, 445);
  ctx.fillText('Bukit Galata', 435, 118);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillText('Tanduk Emas', 210, 278);
  ctx.fillText('Bosphorus', 710, 400);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SCENE 1: COMMAND TENT EUREKA — LIFTING SHIP OVER 3D GALATA HILL ON WAR TABLE!
// (0.0s - 16.8s: Generals Laughing -> Chain Locked -> Ship Lifted Over Hill -> Shock!)
// ============================================================================
export function createCh4TableEurekaScene(): Ch4SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x241217);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 140);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x3b1818, 1.35));
  const mapLamp = new THREE.PointLight(0xffe0b2, 9.0, 22);
  mapLamp.position.set(0, 4.4, 0.9);
  scene.add(mapLamp);

  // Tent Carpet & Crimson Drapes
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0x6b181f, roughness: 0.88 })
  );
  carpet.rotation.x = -Math.PI / 2;
  scene.add(carpet);

  const backDrape = new THREE.Mesh(
    new THREE.BoxGeometry(16, 7.5, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x7a1c22, roughness: 0.84 })
  );
  backDrape.position.set(0, 3.75, -4.6);
  scene.add(backDrape);

  const b1 = new CampfireSystem(401);
  b1.root.scale.setScalar(0.5);
  b1.root.position.set(-4.4, 0.1, -2.0);
  const b2 = new CampfireSystem(402);
  b2.root.scale.setScalar(0.5);
  b2.root.position.set(4.4, 0.1, -2.0);
  scene.add(b1.root, b2.root);

  // Oak Tactical Table (5.8 x 1.02 x 3.2) with Crisp Labeled Cartography Map
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 1.02, 3.2),
    new THREE.MeshStandardMaterial({
      map: createWoodPlankTexture('#663e1d', 'rgba(25,12,4,0.6)', 2, 2),
      roughness: 0.8,
    })
  );
  table.position.set(0, 0.51, 0.55);
  addEdgeLines(table, 25, 0x1c0f06);
  scene.add(table);

  const mapPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.3, 2.7),
    new THREE.MeshStandardMaterial({ map: createCh4TableMapTexture(), roughness: 0.82 })
  );
  mapPlane.rotation.x = -Math.PI / 2;
  mapPlane.position.set(0, 1.035, 0.55);
  scene.add(mapPlane);

  // PROPORTIONAL LOW-PROFILE 3D TACTICAL PIECES (never blocking Al-Fatih's face!)
  const wallMat = new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(3, 1), roughness: 0.85 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x4b7d32, roughness: 0.88 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2d5e2e, roughness: 0.85 });

  // Miniature Constantinople Walls & Hagia Sophia cleanly above "Constantinopolis" label!
  const miniWall = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.12), wallMat);
  miniWall.position.set(-1.65, 1.15, 0.88);
  const miniHagia = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 })
  );
  miniHagia.position.set(-1.95, 1.04, 1.12);
  scene.add(miniWall, miniHagia);

  // PROMINENT 3D IRON CHAIN + GLOWING RED "LOCKED" BARRIER across Golden Horn Mouth!
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 });
  for (let i = 0; i < 8; i++) {
    const lk = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 12), ironMat);
    lk.position.set(-0.2 + i * 0.11, 1.1, 0.65 + i * 0.025);
    lk.rotation.x = i % 2 === 0 ? 0.25 : Math.PI / 2;
    scene.add(lk);
  }
  const chainBarrierMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35 });
  const chainBarrier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.08), chainBarrierMat);
  chainBarrier.position.set(0.2, 1.12, 0.74);
  chainBarrier.rotation.y = -0.22;
  scene.add(chainBarrier);

  // PROPORTIONAL WOODED 3D GALATA HILL (peak only ~0.38 above table!)
  const galataHill = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hillMat
  );
  galataHill.scale.set(1.35, 0.58, 0.85);
  galataHill.position.set(0.25, 1.03, -0.02);
  addInkOutline(galataHill, 1.03);
  scene.add(galataHill);

  // Trees perched clearly ON TOP of the 3D Galata Hill surface!
  for (const [px, py, pz] of [
    [-0.12, 1.43, -0.18],
    [0.18, 1.49, -0.22],
    [0.52, 1.46, -0.14],
    [-0.22, 1.38, 0.14],
    [0.42, 1.45, 0.16],
    [0.68, 1.35, -0.04],
  ]) {
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 7), pineMat);
    tree.position.set(px, py, pz);
    addInkOutline(tree, 1.06);
    scene.add(tree);
  }

  // 3 Miniature Crimson-Sailed Ottoman Ships waiting in Bosphorus on the right
  for (const [sx, sz] of [
    [1.88, 0.35],
    [2.12, 0.82],
    [1.82, 1.12],
  ]) {
    const parked = createWarship({
      faction: 'ottoman',
      length: 8.5,
      width: 2.3,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 0,
    });
    parked.root.scale.setScalar(0.085);
    parked.root.position.set(sx, 1.06, sz);
    parked.root.rotation.y = Math.PI;
    scene.add(parked.root);
  }

  // Glowing Golden Dotted Arc Path + Arrowhead over Galata Hill into Golden Horn!
  const arcDots: THREE.Mesh[] = [];
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), dotMat);
    dot.position.set(
      THREE.MathUtils.lerp(1.75, -1.25, u),
      1.18 + Math.sin(u * Math.PI) * 0.68,
      THREE.MathUtils.lerp(0.55, 0.32, u)
    );
    dot.visible = false;
    scene.add(dot);
    arcDots.push(dot);
  }
  const arcTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), dotMat);
  arcTip.rotation.z = Math.PI / 2;
  arcTip.position.set(-1.32, 1.18, 0.32);
  arcTip.visible = false;
  scene.add(arcTip);

  // HERO MINIATURE CRIMSON-SAILED OTTOMAN SHIP lifted over the hill!
  const miniShip = createWarship({
    faction: 'ottoman',
    length: 8.5,
    width: 2.3,
    withSails: true,
    withCrew: false,
    oarCountPerSide: 0,
  });
  miniShip.root.scale.setScalar(0.11);
  miniShip.root.position.set(1.75, 1.08, 0.55);
  miniShip.root.rotation.y = Math.PI;
  scene.add(miniShip.root);

  // SULTAN AL-FATIH (Standing tall on command dais so head is 100% clear above table!) + 2 OTTOMAN GENERALS
  const sultan = new BeanCharacter({
    armor: 'ottomanSultan',
    headgear: 'sultanTurban',
    expression: 'focused',
  });
  sultan.root.position.set(0.0, 0.12, -1.35);
  scene.add(sultan.root);

  const genLeft = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'laughTears',
  });
  genLeft.root.position.set(-1.85, 0.12, -1.15);
  genLeft.root.rotation.y = 0.38;
  scene.add(genLeft.root);

  const genRight = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'laughTears',
  });
  genRight.root.position.set(1.85, 0.12, -1.15);
  genRight.root.rotation.y = -0.38;
  scene.add(genRight.root);

  const update = (t: number, _id: string, _dur: number) => {
    b1.update(t, 0);
    b2.update(t, 0);

    // 3 CRYSTAL-CLEAR NARRATIVE BEATS (0..16.8s):
    // Beat 1A (0..6.8s): Al-Fatih speaks seriously while BOTH generals crack up laughing thinking it's a joke!
    // Beat 1B (6.8..13.0s): Red-locked chain pulses -> Crimson ship lifts over wooded Galata Hill -> lands in Golden Horn behind chain!
    // Beat 1C (13.0..16.8s): Snap reaction close-up -> both generals throw hands up in total disbelief (`shockTinyPupil`)!
    if (t < 6.8) {
      sultan.setExpression('focused');
      sultan.setPointCommand(t, 0);
      genLeft.setExpression('laughTears');
      genLeft.setLaughBend(t, 0);
      genRight.setExpression('laughTears');
      genRight.setLaughBend(t, 0.55);
      miniShip.root.position.set(1.75, 1.08, 0.55);
      miniShip.root.rotation.z = 0;
      chainBarrierMat.opacity = 0.25;
      arcDots.forEach((d) => (d.visible = false));
      arcTip.visible = false;

      const u = easeInOutCubic(t / 6.8);
      camera.position.set(THREE.MathUtils.lerp(-0.4, 0.4, u), 2.25, 4.1);
      camera.lookAt(0, 1.55, -1.0);
    } else if (t < 13.0) {
      const bt = t - 6.8;
      // 6.8..8.4s: Red chain pulses bright ("Kalau lautnya dikunci rantai...")
      chainBarrierMat.opacity = bt < 1.6 ? 0.5 + Math.sin(t * 14) * 0.25 : 0.42;
      // 8.4..13.0s: Ship lifts smoothly over wooded Galata Hill into Golden Horn behind the chain!
      const flyU = easeInOutCubic(Math.max(0, bt - 1.4) / 4.2);

      sultan.setExpression('focused');
      sultan.setPointCommand(t, 0);
      genLeft.setExpression('shockTinyPupil');
      genLeft.setIdle(t, 0);
      genRight.setExpression('shockTinyPupil');
      genRight.setIdle(t, 0.4);

      const sx = THREE.MathUtils.lerp(1.75, -1.05, flyU);
      const sy = 1.08 + Math.sin(flyU * Math.PI) * 0.72;
      const sz = THREE.MathUtils.lerp(0.55, 0.52, flyU);
      miniShip.root.position.set(sx, sy, sz);
      miniShip.root.rotation.z = Math.cos(flyU * Math.PI) * 0.28;

      arcDots.forEach((d, idx) => {
        d.visible = flyU > 0.02 && flyU >= idx / 12;
      });
      arcTip.visible = flyU > 0.92;

      // Clean 45-degree High-Angle Tabletop Shot: full map, red chain, wooded hill & flying ship ALL below the red HUD banner!
      const camU = easeInOutCubic(bt / 6.2);
      camera.position.set(THREE.MathUtils.lerp(0.9, -0.5, camU), 4.55, 4.55);
      camera.lookAt(0.0, 0.95, 0.72);
    } else {
      const bt = t - 13.0;
      const u = easeOutCubic(bt / 1.4);
      miniShip.root.position.set(-1.05, 1.08, 0.52);
      miniShip.root.rotation.z = 0;
      chainBarrierMat.opacity = 0.38;
      arcDots.forEach((d) => (d.visible = true));
      arcTip.visible = true;

      sultan.setExpression('smug');
      sultan.setPointCommand(t, 0);
      genLeft.setExpression('shockTinyPupil');
      genLeft.setPanic(t, 0);
      genRight.setExpression('shockTinyPupil');
      genRight.setPanic(t, 0.6);

      camera.position.set(THREE.MathUtils.lerp(-0.1, 0.1, u), 2.28, THREE.MathUtils.lerp(3.25, 2.95, u));
      camera.lookAt(0, 1.68, -1.15);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 2: REAL 3D NIGHTTIME GALATA HILL 3KM × 60M OVERLAND ROUTE!
// (16.8s - 30.0s: Helicopter Aerial Tracking Along Glowing Golden Dashed Route!)
// ============================================================================
export function createCh4HillRouteScene(): Ch4SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x131d36, 0.0085);
  addSky(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0x8fa8e8, 0x16241a, 1.1));
  const moonLight = new THREE.DirectionalLight(0xc7dcff, 1.35);
  moonLight.position.set(-20, 35, -18);
  scene.add(moonLight);

  // Dark Night Ocean (Bosphorus on Right +X, Golden Horn on Left -X)
  const ocean = createOceanWater(0x133352, createWaterNormalTexture());
  scene.add(ocean.mesh);

  // Full Moon glowing in the night sky
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  moon.position.set(-38, 32, -65);
  scene.add(moon);

  // STEEP WOODED GALATA HILL (60+ Meters Scale Ridge separating Bosphorus & Golden Horn!)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x2b4a26, roughness: 0.92 });
  const mainHill = new THREE.Mesh(
    new THREE.SphereGeometry(18.5, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hillMat
  );
  mainHill.scale.set(1.25, 0.62, 1.45);
  mainHill.position.set(0, -0.5, 0);
  addInkOutline(mainHill, 1.015);
  scene.add(mainHill);

  // Secondary shoulder ridges
  const subHill1 = new THREE.Mesh(new THREE.SphereGeometry(11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), hillMat);
  subHill1.scale.set(1.1, 0.55, 1.2);
  subHill1.position.set(-9, -0.5, -10);
  const subHill2 = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), hillMat);
  subHill2.scale.set(1.1, 0.5, 1.1);
  subHill2.position.set(10, -0.5, 11);
  scene.add(subHill1, subHill2);

  // Dense Nighttime Pine/Mediterranean Forest across Galata Hill (rich moonlit silhouette!)
  const rand = mulberry32(1453);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1a, roughness: 0.9 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f612b, roughness: 0.85 });
  for (let i = 0; i < 64; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 4.2 + rand() * 15;
    const tx = Math.cos(ang) * rad * 1.15;
    const tz = Math.sin(ang) * rad * 1.15;
    if (Math.abs(tz) < 2.4) continue; // Keep clear corridor for the glowing yellow overland route!
    const distNorm = Math.min(1, Math.hypot(tx / 22, tz / 25));
    const ty = Math.max(0.2, Math.cos(distNorm * Math.PI * 0.5) * 10.2);
    const tr = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.0, 6), trunkMat);
    trunk.position.y = 0.5;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.05 + rand() * 0.4, 2.7, 8), darkLeafMat);
    crown.position.y = 1.95;
    tr.add(trunk, crown);
    tr.position.set(tx, ty - 0.3, tz);
    scene.add(tr);
  }

  // Galata Stone Tower standing watch on the southern slope (z = +15)
  const wallMat = new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(6, 4), roughness: 0.85 });
  const galataTower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.85, 8.2, 18), wallMat);
  galataTower.position.set(-5.5, 5.2, 15.5);
  const galataRoof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.0, 18), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  galataRoof.position.set(-5.5, 10.7, 15.5);
  scene.add(galataTower, galataRoof);

  // Warm Torchlight Beacons lighting the 3km hill climb!
  for (let i = 0; i < 6; i++) {
    const u = 0.1 + i * 0.16;
    const tx = THREE.MathUtils.lerp(18, -18, u);
    const ty = Math.max(0.4, Math.sin(u * Math.PI) * 11.0);
    const tl = new THREE.PointLight(0xff9b3d, 6.5, 16);
    tl.position.set(tx, ty + 2.2, 1.8);
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffb703 }));
    ember.position.set(tx, ty + 0.65, 1.8);
    scene.add(tl, ember);
  }

  // GLOWING GOLDEN-YELLOW DASHED OVERLAND ROUTE CLIMBING OVER THE 60M HILL (x = +21 -> -21)!
  const routeDashes: THREE.Mesh[] = [];
  const routeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const rx = THREE.MathUtils.lerp(21, -21, u);
    const ry = Math.max(0.35, Math.sin(u * Math.PI) * 11.2);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.72), routeMat);
    dash.position.set(rx, ry + 0.35, 0);
    dash.rotation.z = Math.cos(u * Math.PI) * -0.45;
    dash.visible = false;
    scene.add(dash);
    routeDashes.push(dash);
  }

  // Vertical Glowing Elevation Measurement Pillar right at the 60m Peak!
  const peakBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 11.2, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  peakBeam.position.set(0, 5.6, -2.2);
  scene.add(peakBeam);

  // Fleet of Ottoman Warships waiting in Bosphorus (+X) ready to climb!
  for (let i = 0; i < 5; i++) {
    const sh = createWarship({
      faction: 'ottoman',
      length: 8.5,
      width: 2.2,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 0,
    });
    sh.root.scale.setScalar(0.68);
    sh.root.position.set(22 + (i % 2) * 5.2, 0.2, -5.5 + i * 3.0);
    sh.root.rotation.y = Math.PI;
    scene.add(sh.root);
  }

  const update = (t: number, _id: string, _dur: number) => {
    ocean.update(t);

    // Animate golden dashed route drawing itself rapidly across the 3km hill!
    const drawP = easeOutCubic(t / 4.2);
    routeDashes.forEach((d, idx) => {
      d.visible = drawP >= idx / 24;
      d.scale.setScalar(1 + Math.sin(t * 7 - idx * 0.4) * 0.12);
    });

    // 2 Dramatic Aerial Helicopter Beats (16.8s - 30.0s -> local t = 0..13.2s):
    // Beat 2A (0..6.2s): Wide diagonal aerial tracking showing Bosphorus ships + steep hill + golden dashed route!
    // Beat 2B (6.2..13.2s): Sweeping wide panorama revealing Galata Tower, full moon & entire 3km ridge!
    if (t < 6.2) {
      const u = easeInOutCubic(t / 6.2);
      camera.position.set(THREE.MathUtils.lerp(36, 10, u), THREE.MathUtils.lerp(13.5, 17.5, u), THREE.MathUtils.lerp(24, 29, u));
      camera.lookAt(THREE.MathUtils.lerp(14, -2, u), 4.8, 0);
    } else {
      const u = easeInOutCubic((t - 6.2) / 7.0);
      camera.position.set(THREE.MathUtils.lerp(10, -18, u), THREE.MathUtils.lerp(17.5, 16.0, u), THREE.MathUtils.lerp(33, 30, u));
      camera.lookAt(0, 5.5, 0);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 3: SETAU KITA SIGNATURE RED-FRAMED 4-DIVISION CUTAWAY DIORAMA!
// (30.0s - 80.78s: Wide 4-Box Overview -> 4 Sequential Push-Ins + Cyan X-Ray Rollers!)
// ============================================================================
export function createCh4FourDivisionsScene(): Ch4SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f1a);
  scene.fog = new THREE.FogExp2(0x0b0f1a, 0.008);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 220);
  scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x1f1916, 1.15));
  const studioKey = new THREE.DirectionalLight(0xffddb8, 1.65);
  studioKey.position.set(12, 22, 26);
  scene.add(studioKey);

  // 4 Side-by-Side Red-Framed Cutaway Boxes at x = -13.5, -4.5, +4.5, +13.5!
  const boxX = [-13.5, -4.5, 4.5, 13.5];
  const frameRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const roomBgMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(4, 3),
    color: 0x475569,
    roughness: 0.88,
  });
  const groundDirtMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.92 });
  const plankWoodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#8c5a2b', 'rgba(30,15,5,0.55)', 2, 1),
    roughness: 0.8,
  });

  const buildCutawayBox = (cx: number) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, 0);
    // Floor slab + Textured Back wall + Warm Interior Studio Lamp
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.4, 6.2), groundDirtMat);
    floor.position.set(0, -0.2, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.4, 0.3), roomBgMat);
    back.position.set(0, 2.5, -3.0);
    const innerLamp = new THREE.PointLight(0xffdfb0, 4.5, 14);
    innerLamp.position.set(0, 4.2, 0.8);
    g.add(floor, back, innerLamp);

    // Bold Red Signature Cutaway Frame Borders (Top, Bottom, Left, Right)
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 0.35), frameRedMat);
    topBar.position.set(0, 5.2, 3.0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 0.35), frameRedMat);
    botBar.position.set(0, -0.3, 3.0);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.75, 0.35), frameRedMat);
    leftBar.position.set(-4.0, 2.45, 3.0);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.75, 0.35), frameRedMat);
    rightBar.position.set(4.0, 2.45, 3.0);
    g.add(topBar, botBar, leftBar, rightBar);

    scene.add(g);
    return g;
  };

  // ==================== BOX 1 (x = -13.5): DIVISI 1 — PENGALIH PERHATIAN (BASILICA CANNON!) ====================
  const box1 = buildCutawayBox(boxX[0]);
  const b1Cannon = new THREE.Group();
  const cBed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 1.5), plankWoodMat);
  cBed.position.set(-0.6, 0.5, 0);
  const cBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.45, 4.2, 18),
    new THREE.MeshStandardMaterial({ color: 0x5c4828, metalness: 0.78, roughness: 0.3 })
  );
  cBarrel.rotation.z = -Math.PI / 2;
  cBarrel.position.set(-0.2, 1.15, 0);
  addInkOutline(cBarrel, 1.04);
  const b1Flash = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.92 })
  );
  b1Flash.scale.set(1.7, 1.0, 1.0);
  b1Flash.position.set(2.4, 1.15, 0);
  b1Cannon.add(cBed, cBarrel, b1Flash);
  box1.add(b1Cannon);

  const b1Light = new THREE.PointLight(0xff8c00, 0, 12);
  b1Light.position.set(2.4, 1.8, 0.8);
  box1.add(b1Light);

  const b1Crew1 = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
  b1Crew1.root.position.set(-2.4, 0, 1.2);
  b1Crew1.root.rotation.y = 1.2;
  const b1Crew2 = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'shockTinyPupil' });
  b1Crew2.root.position.set(-0.4, 0, -1.5);
  box1.add(b1Crew1.root, b1Crew2.root);

  // ==================== BOX 2 (x = -4.5): DIVISI 2 — INSINYUR JALUR KAYU! ====================
  const box2 = buildCutawayBox(boxX[1]);
  const b2Planks: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 10), plankWoodMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(-2.8 + i * 0.8, 0.16, 0);
    addInkOutline(tie, 1.05);
    box2.add(tie);
    b2Planks.push(tie);
  }
  const b2Engineers: BeanCharacter[] = [];
  for (let i = 0; i < 3; i++) {
    const eng = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
    eng.root.position.set(-2.2 + i * 2.1, 0, i % 2 === 0 ? 1.55 : -1.55);
    eng.root.rotation.y = i % 2 === 0 ? Math.PI : 0;
    box2.add(eng.root);
    b2Engineers.push(eng);
  }
  const b2Torch = new CampfireSystem(421);
  b2Torch.root.scale.setScalar(0.45);
  b2Torch.root.position.set(-3.1, 0.05, -2.0);
  box2.add(b2Torch.root);

  // ==================== BOX 3 (x = +4.5): DIVISI 3 — TIM PELUMAS (LEMAK & MINYAK ZAITUN BERKILAU!) ====================
  const box3 = buildCutawayBox(boxX[2]);
  // Glossy oil-coated wooden planks sparkling like ice!
  const glossyRailMat = new THREE.MeshStandardMaterial({
    color: 0xd4a038,
    roughness: 0.08,
    metalness: 0.35,
    emissive: 0x78490a,
    emissiveIntensity: 0.32,
  });
  for (let i = 0; i < 8; i++) {
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.9, 12), glossyRailMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(-2.8 + i * 0.8, 0.18, 0);
    box3.add(tie);
  }
  // Golden Olive Oil Barrels & Pouring Crewmen!
  const vatMat = new THREE.MeshStandardMaterial({ color: 0x7c4e24, roughness: 0.8 });
  const oilTopMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const vx of [-2.4, 2.4]) {
    const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.95, 14), vatMat);
    vat.position.set(vx, 0.48, -1.7);
    const oilSurface = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), oilTopMat);
    oilSurface.rotation.x = -Math.PI / 2;
    oilSurface.position.set(vx, 0.97, -1.7);
    box3.add(vat, oilSurface);
  }
  const b3Crew1 = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'smug', withBucket: true });
  b3Crew1.root.position.set(-1.35, 0, -1.05);
  b3Crew1.root.rotation.y = 0.25;
  const b3Crew2 = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused', withBucket: true });
  b3Crew2.root.position.set(1.25, 0, -1.05);
  b3Crew2.root.rotation.y = -0.25;
  box3.add(b3Crew1.root, b3Crew2.root);

  // Shimmering Golden Oil Stream droplets spilling over the wooden rails!
  const b3OilStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.2, 1.0, 10),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 })
  );
  b3OilStream.position.set(-1.2, 0.58, -0.45);
  box3.add(b3OilStream);

  // ==================== BOX 4 (x = +13.5): DIVISI 4 — KERBAU PENARIK + CYAN X-RAY RODA GELINDING & KATROL! ====================
  const box4 = buildCutawayBox(boxX[3]);

  // Wooden Roller Cradle + Spinning Rollers (switch to glowing Cyan X-Ray at t >= 44.5s!)
  const rollerMat = new THREE.MeshStandardMaterial({
    color: 0x8f5d2c,
    roughness: 0.4,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const rollers: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 14), rollerMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(-2.6 + i * 0.72, 0.24, 0);
    addInkOutline(r, 1.05);
    box4.add(r);
    rollers.push(r);
  }

  // Sturdy Wooden Pulley Post + Spinning Pulley Wheel Anchoring the Rope!
  const pulleyPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.24), plankWoodMat);
  pulleyPost.position.set(2.95, 0.72, -0.25);
  addEdgeLines(pulleyPost, 25, 0x1c0f06);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 18), rollerMat);
  pulleyWheel.position.set(2.95, 1.32, 0);
  box4.add(pulleyPost, pulleyWheel);

  // Miniature Ottoman Warship mounted ON TOP of the wooden rollers!
  const b4Ship = createWarship({
    faction: 'ottoman',
    length: 8.5,
    width: 2.2,
    withSails: true,
    withCrew: false,
    oarCountPerSide: 0,
  });
  b4Ship.root.scale.setScalar(0.42);
  b4Ship.root.position.set(-1.1, 0.52, 0);
  box4.add(b4Ship.root);

  // 2 Stylized 3D Horned Oxen (Kerbau) + Ottoman Puller in clear 3/4 view straining on taut ropes!
  const ox1 = createStylizedOx();
  ox1.position.set(1.65, 0, -0.75);
  const ox2 = createStylizedOx();
  ox2.position.set(1.65, 0, 0.75);
  box4.add(ox1, ox2);

  const b4Puller = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'awkwardTeeth' });
  b4Puller.root.position.set(2.85, 0, 1.45);
  b4Puller.root.rotation.y = 0.45;
  box4.add(b4Puller.root);

  // Taut Pulling Ropes from ship bow to Oxen yokes!
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xe5d3b3 });
  for (const rz of [-0.65, 0.65]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), ropeMat);
    rope.rotation.z = Math.PI / 2;
    rope.position.set(0.85, 0.92, rz);
    box4.add(rope);
  }

  const update = (t: number, _id: string, _dur: number) => {
    // ALL 4 DIVISIONS ANIMATE CONTINUOUSLY AT ONCE!
    // Box 1: Rapid distraction cannon fire cycle every 1.6s!
    const blastCycle = t % 1.6;
    const isBlasting = blastCycle < 0.25;
    b1Flash.visible = isBlasting;
    b1Flash.scale.setScalar(isBlasting ? 1.0 + blastCycle * 3.5 : 0.01);
    b1Light.intensity = isBlasting ? 12.0 : 0;
    b1Cannon.position.x = isBlasting ? -0.45 : -Math.exp(-blastCycle * 4.5) * 0.45;
    b1Crew1.setPointCommand(t, 0);
    b1Crew2.setPanic(t, 0.5);

    // Box 2: Engineers slamming rail logs into place & working energetically!
    b2Torch.update(t, 0);
    b2Planks.forEach((p, idx) => {
      const cycle = (t * 0.8 - idx * 0.18 + 8) % 2.4;
      const bounce = Math.min(1, cycle / 0.3);
      p.position.y = 0.16 + (1 - easeOutCubic(bounce)) * 0.85;
    });
    b2Engineers.forEach((eng, idx) => eng.setWorkCarry(t + idx * 0.4, 10.5));

    // Box 3: Pouring golden olive oil onto mirror-glossy wooden rails!
    b3Crew1.setPourBucket(0.65 + Math.sin(t * 4.5) * 0.25);
    b3Crew2.setPourBucket(0.55 + Math.cos(t * 4.5) * 0.25);
    b3OilStream.scale.x = 0.85 + Math.sin(t * 14) * 0.2;

    // Box 4: Spinning rollers, turning pulley, straining oxen & puller + CYAN X-RAY MODE at t >= 44.5s!
    rollers.forEach((r) => (r.rotation.y = t * 5.0));
    pulleyWheel.rotation.z = -t * 4.5;
    ox1.position.y = Math.abs(Math.sin(t * 6.0)) * 0.08;
    ox2.position.y = Math.abs(Math.cos(t * 6.0)) * 0.08;
    b4Puller.setWorkCarry(t, 9.5);
    b4Ship.root.position.y = 0.52 + Math.sin(t * 5.0) * 0.04;

    const isXRay = t >= 44.5;
    if (isXRay) {
      rollerMat.color.setHex(0x38bdf8);
      rollerMat.emissive.setHex(0x06b6d4);
      rollerMat.emissiveIntensity = 1.15 + Math.sin(t * 8) * 0.3;
      ropeMat.color.setHex(0xfef08a);
    } else {
      rollerMat.color.setHex(0x8f5d2c);
      rollerMat.emissive.setHex(0x000000);
      rollerMat.emissiveIntensity = 0;
      ropeMat.color.setHex(0xe5d3b3);
    }

    // 5 SEQUENTIAL CINEMATIC CAMERA BEATS (30.0s - 80.78s -> local t = 0..50.78s):
    // 0..7.0s (30.0..37.0s): Wide Showcase of ALL 4 Red-Framed Cutaway Boxes!
    // 7.0..17.2s (37.0..47.2s): Push-in to Box 1 (Divisi 1: Basilica Distraction Cannon!)
    // 17.2..28.5s (47.2..58.5s): Smooth Glide to Box 2 (Divisi 2: Wood Rail Engineers!)
    // 28.5..39.9s (58.5..69.9s): Smooth Glide to Box 3 (Divisi 3: Olive Oil & Animal Fat!)
    // 39.9..50.78s (69.9..80.78s): Smooth Glide to Box 4 (Divisi 4: Oxen, Pulleys & Cyan X-Ray Rollers!)
    if (t < 7.0) {
      const u = easeInOutCubic(t / 7.0);
      camera.position.set(THREE.MathUtils.lerp(-1.5, 1.5, u), 3.6, THREE.MathUtils.lerp(28.5, 26.2, u));
      camera.lookAt(0, 2.8, 0);
    } else if (t < 17.2) {
      const u = easeOutCubic((t - 7.0) / 2.2);
      const drift = (t - 7.0) / 10.2;
      camera.position.set(THREE.MathUtils.lerp(1.5, boxX[0] + drift * 0.8, u), THREE.MathUtils.lerp(3.6, 2.75, u), THREE.MathUtils.lerp(26.2, 9.6, u));
      camera.lookAt(THREE.MathUtils.lerp(0, boxX[0], u), 2.35, 0);
    } else if (t < 28.5) {
      const u = easeOutCubic((t - 17.2) / 1.8);
      const drift = (t - 17.2) / 11.3;
      camera.position.set(THREE.MathUtils.lerp(boxX[0], boxX[1] + (drift - 0.5) * 1.2, u), 2.8, 9.5);
      camera.lookAt(THREE.MathUtils.lerp(boxX[0], boxX[1], u), 2.25, 0);
    } else if (t < 39.9) {
      const u = easeOutCubic((t - 28.5) / 1.8);
      const drift = (t - 28.5) / 11.4;
      camera.position.set(THREE.MathUtils.lerp(boxX[1], boxX[2] + (drift - 0.5) * 1.2, u), 2.7, 9.2);
      camera.lookAt(THREE.MathUtils.lerp(boxX[1], boxX[2], u), 2.15, 0);
    } else {
      const u = easeOutCubic((t - 39.9) / 1.8);
      const xrayZoom = easeOutCubic((t - 44.5) / 2.2);
      camera.position.set(
        THREE.MathUtils.lerp(boxX[2], boxX[3] + 0.4, u),
        THREE.MathUtils.lerp(2.7, 1.95, xrayZoom),
        THREE.MathUtils.lerp(9.6, 6.8, xrayZoom)
      );
      camera.lookAt(THREE.MathUtils.lerp(boxX[2], boxX[3] + 0.3, u), THREE.MathUtils.lerp(2.2, 1.15, xrayZoom), 0);
    }
  };

  return { scene, camera, update };
}
