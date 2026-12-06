import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from '../three/outline';
import { BeanCharacter } from '../three/BeanCharacter';
import {
  createSandTexture,
  createSandstoneBrickTexture,
  createSkyTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
} from '../three/textures';
import { CampfireSystem } from '../three/vfx';
import { createCitySkyline, createOceanWater, createWarship } from '../three/ships';

export interface Ch1SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number, shotId: string, shotDur: number) => void;
}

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
 * Stylized low-poly lollipop tree (matching Setau Kita green meadow/hill trees).
 */
function createStylizedTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 1.3, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
  );
  trunk.position.y = 0.65;
  addInkOutline(trunk, 1.06);
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3f7d2b, roughness: 0.85 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 12), foliageMat);
  c1.position.set(0, 1.75, 0);
  addInkOutline(c1, 1.045);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10), foliageMat);
  c2.position.set(0.45, 1.5, 0.2);
  addInkOutline(c2, 1.045);
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), foliageMat);
  c3.position.set(-0.42, 1.55, -0.15);
  addInkOutline(c3, 1.045);
  g.add(c1, c2, c3);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Wooden spear prop for Byzantine wall guards.
 */
function createSpear(): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
  );
  shaft.position.y = 1.1;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
  );
  tip.position.y = 2.3;
  addInkOutline(tip, 1.08);
  g.add(shaft, tip);
  return g;
}

/**
 * Illustrated 3D standing preview card texture (exact replica of Setau Kita 3-card showcase).
 */
function createIllustratedCardTexture(
  num: string,
  title: string,
  subtitle: string,
  kind: 'wall' | 'chain' | 'hill'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  // Warm parchment card frame
  ctx.fillStyle = '#F7EFE1';
  ctx.fillRect(0, 0, 360, 480);
  ctx.strokeStyle = '#C9963B';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 342, 462);
  ctx.strokeStyle = '#5C3D18';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 320, 440);

  // Illustration viewport (x: 34..326, y: 36..306)
  ctx.save();
  ctx.beginPath();
  ctx.rect(34, 36, 292, 270);
  ctx.clip();

  if (kind === 'wall') {
    const sky = ctx.createLinearGradient(0, 36, 0, 306);
    sky.addColorStop(0, '#F59E56');
    sky.addColorStop(1, '#FDE2B8');
    ctx.fillStyle = sky;
    ctx.fillRect(34, 36, 292, 270);
    // Triple sandstone walls
    ctx.fillStyle = '#D9A76A';
    ctx.fillRect(34, 150, 292, 160);
    ctx.fillStyle = '#C28B4E';
    ctx.fillRect(60, 115, 65, 190);
    ctx.fillRect(235, 115, 65, 190);
    // Moat water strip
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(34, 265, 292, 45);
    // Crenellations
    ctx.fillStyle = '#E6BA82';
    for (let x = 40; x < 315; x += 28) {
      ctx.fillRect(x, 134, 18, 20);
    }
  } else if (kind === 'chain') {
    const sky = ctx.createLinearGradient(0, 36, 0, 190);
    sky.addColorStop(0, '#2E3A6B');
    sky.addColorStop(1, '#7C82B0');
    ctx.fillStyle = sky;
    ctx.fillRect(34, 36, 292, 160);
    ctx.fillStyle = '#1E3A7A';
    ctx.fillRect(34, 190, 292, 120);
    // Galata tower
    ctx.fillStyle = '#D8AE7E';
    ctx.fillRect(260, 85, 55, 135);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(255, 85);
    ctx.lineTo(287, 45);
    ctx.lineTo(320, 85);
    ctx.fill();
    // Giant iron chain links across water
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 10;
    for (let x = 45; x < 265; x += 28) {
      ctx.beginPath();
      ctx.ellipse(x, 215, 16, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    const sky = ctx.createLinearGradient(0, 36, 0, 220);
    sky.addColorStop(0, '#3D4678');
    sky.addColorStop(1, '#F2A979');
    ctx.fillStyle = sky;
    ctx.fillRect(34, 36, 292, 270);
    // Green mountain slope
    ctx.fillStyle = '#4B7A34';
    ctx.beginPath();
    ctx.moveTo(34, 306);
    ctx.quadraticCurveTo(160, 145, 326, 260);
    ctx.lineTo(326, 306);
    ctx.fill();
    // Red-sailed Ottoman ship on hilltop!
    ctx.fillStyle = '#5C1A16';
    ctx.fillRect(115, 190, 110, 28);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(140, 118, 60, 62);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(170, 148, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#4A3318';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 36, 292, 270);

  // Bold classic serif title below image
  ctx.fillStyle = '#7C1D1D';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${num}. ${title}`, 180, 366);

  ctx.fillStyle = '#4B3A26';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText(subtitle, 180, 410);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Museum-grade historical cartography map matching the user's uploaded reference:
 * - Soft muted slate-grey-blue ocean (#B6C3C5)
 * - Warm light ivory-parchment landmasses (#E7DCC8 -> #DCD0BA)
 * - Fine hand-drawn charcoal-brown coastlines (#4A4137)
 * - Winding thin rivers (#8E9EA3)
 * - Shaded 2-tone miniature mountain peaks (lit left face + brown shadow right face)
 * - Clean bullseye city markers (⊙ Constantinopolis, ⊙ Galata, ⊙ Adrianopolis)
 */
function createLabeledMapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(1453);

  // 1. Muted slate-grey-blue vintage sea (exact match to uploaded reference!)
  const seaGrad = ctx.createRadialGradient(768, 768, 120, 768, 768, 1080);
  seaGrad.addColorStop(0, '#C1CCCC');
  seaGrad.addColorStop(1, '#AAB7B9');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, 1536, 1536);

  // Helper: organic landmass with subtle coastal edge tint + fine dark ink outline
  const drawLand = (pts: [number, number][]) => {
    ctx.save();
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();

    // Soft parchment gradient
    const lGrad = ctx.createLinearGradient(0, 0, 1536, 1536);
    lGrad.addColorStop(0, '#EBE0CD');
    lGrad.addColorStop(0.55, '#E3D6BF');
    lGrad.addColorStop(1, '#D7C8AF');
    ctx.fillStyle = lGrad;
    ctx.fill();

    // Delicate hand-drawn charcoal-brown coastline ink
    ctx.strokeStyle = '#4B4237';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  // Thrakia & Constantinople Peninsula (detailed jagged organic coastline)
  drawLand([
    [-20, 730], [75, 725], [160, 742], [240, 736], [335, 765], [435, 780],
    [540, 808], [645, 835], [735, 865], [815, 908], [860, 960], [835, 1018],
    [770, 1058], [685, 1082], [585, 1112], [475, 1135], [365, 1168], [260, 1185],
    [155, 1228], [60, 1255], [-20, 1275],
  ]);

  // Galata / Pera & Black Sea Western Coast (north of Golden Horn)
  drawLand([
    [-20, -20], [975, -20], [955, 115], [978, 225], [945, 345], [962, 465],
    [930, 565], [895, 645], [820, 698], [715, 718], [595, 712], [465, 695],
    [340, 682], [215, 668], [95, 658], [-20, 648],
  ]);

  // Anatolia (eastern shore across Bosphorus Strait)
  drawLand([
    [1145, -20], [1556, -20], [1556, 1556], [1120, 1556], [1095, 1380],
    [1128, 1240], [1090, 1110], [1078, 965], [1102, 830], [1085, 695],
    [1112, 540], [1092, 385], [1124, 225], [1105, 95],
  ]);

  // Small Aegean / Marmara Islands (adds huge real-cartography authenticity!)
  drawLand([[565, 1215], [615, 1205], [635, 1235], [590, 1252], [558, 1236]]);
  drawLand([[685, 1275], [730, 1265], [742, 1295], [700, 1308]]);
  drawLand([[445, 1295], [485, 1285], [492, 1312], [452, 1318]]);
  drawLand([[935, 1135], [975, 1125], [985, 1152], [945, 1160]]);

  // 2. Delicate thin winding rivers (exact match to uploaded reference!)
  const drawRiver = (pts: [number, number][]) => {
    ctx.strokeStyle = '#92A2A6';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  drawRiver([[85, 1190], [140, 1100], [185, 1020], [235, 950], [215, 860], [175, 790]]);
  drawRiver([[315, 678], [355, 575], [320, 465], [385, 365], [340, 245], [275, 140]]);
  drawRiver([[1110, 560], [1215, 520], [1310, 555], [1415, 495], [1510, 440]]);
  drawRiver([[1105, 1045], [1225, 1075], [1335, 1035], [1445, 1095]]);

  // 3. Shaded 2-tone miniature mountain peaks (exact match to uploaded reference!)
  const drawMountainCluster = (coords: [number, number, number][]) => {
    for (const [mx, my, s] of coords) {
      const w = 16 * s;
      const h = 15 * s;
      // Left lit slope
      ctx.fillStyle = '#DDD0B8';
      ctx.beginPath();
      ctx.moveTo(mx, my - h);
      ctx.lineTo(mx - w, my + h * 0.4);
      ctx.lineTo(mx, my + h * 0.4);
      ctx.closePath();
      ctx.fill();
      // Right shaded slope
      ctx.fillStyle = '#8F7E68';
      ctx.beginPath();
      ctx.moveTo(mx, my - h);
      ctx.lineTo(mx + w, my + h * 0.4);
      ctx.lineTo(mx, my + h * 0.4);
      ctx.closePath();
      ctx.fill();
      // Crisp ridge outline
      ctx.strokeStyle = '#5B4E3F';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx - w, my + h * 0.4);
      ctx.lineTo(mx, my - h);
      ctx.lineTo(mx + w, my + h * 0.4);
      ctx.stroke();
    }
  };

  drawMountainCluster([
    // Thrakia & Balkans mountain range
    [95, 845, 1.0], [135, 865, 1.15], [178, 848, 0.9], [118, 905, 1.05], [162, 922, 1.2],
    [210, 900, 0.95], [85, 965, 1.0], [132, 985, 1.1], [182, 975, 0.9], [235, 995, 1.05],
    [145, 1045, 1.1], [198, 1065, 0.95], [260, 1055, 1.0],
    // Galata / Northern hills
    [155, 290, 1.0], [205, 275, 1.15], [250, 305, 0.95], [185, 345, 1.1], [240, 360, 1.0],
    [520, 365, 1.05], [570, 345, 1.2], [625, 370, 1.0], [675, 395, 1.1], [595, 415, 0.95],
    [655, 445, 1.0], [720, 430, 0.9],
    // Anatolian highlands
    [1220, 285, 1.1], [1275, 265, 1.25], [1335, 295, 1.05], [1255, 345, 1.15], [1315, 365, 1.0],
    [1385, 340, 1.1], [1240, 815, 1.05], [1295, 795, 1.2], [1355, 825, 1.1], [1415, 805, 0.95],
    [1275, 875, 1.15], [1340, 895, 1.0], [1405, 875, 1.05],
  ]);

  // Subtle aged paper vignette/grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(90, 74, 54, ${0.025 + rand() * 0.035})`;
    ctx.fillRect(rand() * 1536, rand() * 1536, 3, 3);
  }

  // 4. Refined classical serif cartography labels + bullseye city markers (⊙)
  const drawCityDot = (cx: number, cy: number, label: string, offsetX = 18, offsetY = -10) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B241C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2B241C';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3B3227';
    ctx.font = '32px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, cx + offsetX, cy + offsetY);
  };

  drawCityDot(745, 965, 'Constantinopolis', -235, 54);
  drawCityDot(755, 675, 'Galata', 16, -12);
  drawCityDot(265, 825, 'Adrianopolis', 18, -10);

  // Subtle region titles in refined light classical serif
  ctx.fillStyle = 'rgba(65, 54, 42, 0.72)';
  ctx.font = 'italic 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Thrakia', 325, 1005);
  ctx.fillText('Anatolia', 1320, 665);

  ctx.fillStyle = 'rgba(42, 62, 68, 0.75)';
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillText('Tanduk Emas', 535, 768);
  ctx.fillText('Laut Marmara', 715, 1385);
  ctx.save();
  ctx.translate(1015, 560);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Selat Bosphorus', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// SCENE A: SEA RULE vs MOUNTAIN BLOCK (Shot 1: 0.00s - 5.20s)
// ============================================================================
export function createCh1SeaRuleScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x888bb5, 0.0065);
  addSky(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 450);
  scene.add(new THREE.HemisphereLight(0xc8d0f4, 0x4f495e, 1.35));
  const sun = new THREE.DirectionalLight(0xeef2ff, 1.25);
  sun.position.set(-16, 24, 18);
  scene.add(sun);

  const ocean = createOceanWater(0x3f5d9c, createWaterNormalTexture());
  ocean.mesh.position.y = -0.2;
  scene.add(ocean.mesh);

  // Smooth sandy beach + steep green mountain cliff on the right!
  const beach = new THREE.Mesh(
    new THREE.SphereGeometry(14, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.25),
    new THREE.MeshStandardMaterial({ map: createSandTexture(), roughness: 0.9 })
  );
  beach.scale.set(1.1, 0.18, 1.2);
  beach.position.set(10.5, -2.5, 0);
  scene.add(beach);

  // Layered rocky mountain cliff + grassy slope with visible trees on top!
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x7c7468, roughness: 0.92 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4f8a36, roughness: 0.88 });

  const rockBase = new THREE.Mesh(new THREE.ConeGeometry(8.5, 9.5, 9), cliffMat);
  rockBase.position.set(13.5, 3.8, -1.5);
  addInkOutline(rockBase, 1.02);
  scene.add(rockBase);

  const greenPeak = new THREE.Mesh(new THREE.ConeGeometry(7.2, 8.8, 10), grassMat);
  greenPeak.position.set(16.5, 4.6, -4.5);
  addInkOutline(greenPeak, 1.02);
  scene.add(greenPeak);

  const lowerSlope = new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 14), grassMat);
  lowerSlope.scale.set(1.1, 0.45, 1.2);
  lowerSlope.position.set(11.5, 0.6, 1.5);
  scene.add(lowerSlope);

  const treeSpots: [number, number, number][] = [
    [8.2, 1.9, 2.2],
    [9.8, 2.6, 0.2],
    [11.2, 3.1, 2.8],
    [10.5, 2.8, -2.5],
    [12.8, 4.8, -0.5],
    [14.2, 5.2, -3.2],
  ];
  for (const [tx, ty, tz] of treeSpots) {
    const tree = createStylizedTree(1.05);
    tree.position.set(tx, ty, tz);
    scene.add(tree);
  }

  // Ottoman Warship sailing smoothly across waves -> stops dead at beach foot of mountain
  const ship = createWarship({
    faction: 'byzantine',
    length: 14,
    width: 3.1,
    withSails: true,
    withCrew: true,
    oarCountPerSide: 8,
  });
  scene.add(ship.root);

  const update = (t: number, _id: string, dur: number) => {
    ocean.update(t);
    ship.update(t);
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    const moveP = THREE.MathUtils.smoothstep(p, 0, 0.62);
    const shipX = THREE.MathUtils.lerp(-11.5, -0.5, moveP);
    const hitShake = p > 0.60 ? Math.sin((p - 0.60) * 42) * 0.08 * Math.exp(-(p - 0.60) * 8) : 0;
    ship.root.position.set(shipX, 0.05, 0);
    ship.root.rotation.z = hitShake;

    // 2 DYNAMIC CAMERA CUTS (1-of-1 Setau Kita pacing):
    // Cut 1A (0..4.2s): Low side-tracking glide right beside the rowing ship
    // Cut 1B (4.2..6.8s): Snappy reverse 3/4 angle from mountain cliff + impact shake!
    if (t < 4.2) {
      const u = t / 4.2;
      camera.position.set(shipX - 1.5 + u * 2.0, 3.6, 12.2);
      camera.lookAt(shipX + 2.2, 2.2, 0);
    } else {
      const u = Math.min(1, (t - 4.2) / 2.6);
      const camShake = t > 4.2 && t < 4.8 ? Math.sin(t * 50) * 0.14 : 0;
      camera.position.set(THREE.MathUtils.lerp(5.5, 3.2, u) + camShake, 6.4 + camShake, 16.5);
      camera.lookAt(4.8, 3.0, -0.5);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE B: UNIFIED NORTH SEAWALL GUARDS -> BEHIND-BACKS OVER-SHOULDER HILLTOP SHIPS REVEAL
// Covers Shot 2 (6.8-16.2s) & Shot 3 (16.2-24.0s) in ONE continuous 3D world!
// ============================================================================
export function createCh1GuardsShockScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe4bfa0, 0.0042);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 450);
  scene.add(new THREE.HemisphereLight(0xffe2be, 0x6b4e42, 1.28));
  const sun = new THREE.DirectionalLight(0xffbe78, 1.9);
  sun.position.set(22, 16, -24);
  scene.add(sun);

  // Shimmering Golden Horn Bay between the North Seawall (x=0) and Galata Hill (x=44)
  const ocean = createOceanWater(0x526b8c, createWaterNormalTexture());
  ocean.mesh.position.y = -4.5;
  scene.add(ocean.mesh);

  // 1. FOREGROUND: Sandstone Castle Battlements Walkway (facing +X across bay)
  const wallTex = createSandstoneBrickTexture(5, 2);
  const floorTex = createSandstoneBrickTexture(3, 10);
  const merlonTex = createSandstoneBrickTexture(1.2, 1.2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88 });
  const merlonMat = new THREE.MeshStandardMaterial({ map: merlonTex, roughness: 0.85 });

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 26), floorMat);
  walkway.position.set(0, -0.6, -1);
  addEdgeLines(walkway, 25, 0x3b2a1c);
  scene.add(walkway);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 26), wallMat);
  parapet.position.set(2.2, 0.34, -1);
  addEdgeLines(parapet, 25, 0x3b2a1c);
  scene.add(parapet);

  // Spaced crenellations leaving a wide clear central window right in front of the guards!
  for (const z of [-10.5, -7.2, -3.9, 3.6, 6.9, 10.2]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.32, 1.35), merlonMat);
    m.position.set(2.2, 1.30, z);
    addEdgeLines(m, 25, 0x3b2a1c);
    scene.add(m);
  }

  // Rear tower on left-back
  const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.2, 5.0), wallMat);
  tower.position.set(-4.2, 2.6, -7.5);
  addEdgeLines(tower, 25, 0x3b2a1c);
  scene.add(tower);

  // Two Byzantine Guards standing watch facing +X (straight toward Galata Hill!)
  const guard1 = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'byzantineHelmet',
    expression: 'neutral',
  });
  guard1.root.position.set(0.65, 0, 1.05);
  guard1.root.rotation.y = Math.PI * 0.5; // Facing +X (profile to +Z camera!)
  scene.add(guard1.root);

  const guard2 = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'byzantineHelmet',
    expression: 'neutral',
  });
  guard2.root.position.set(0.45, 0, -1.15);
  guard2.root.rotation.y = Math.PI * 0.5;
  scene.add(guard2.root);

  const spear1 = createSpear();
  spear1.position.set(1.05, 0.1, 1.32);
  scene.add(spear1);

  const spear2 = createSpear();
  spear2.position.set(0.85, 0.1, -0.88);
  scene.add(spear2);

  // 2. MIDGROUND / BACKGROUND ACROSS THE BAY (x = 42): LUSH GREEN GALATA HILL + SHIPS CRESTING TOP!
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d8232, roughness: 0.9 });
  const hillRidge = new THREE.Mesh(new THREE.SphereGeometry(24, 32, 18), grassMat);
  hillRidge.scale.set(0.75, 0.48, 2.1);
  hillRidge.position.set(46, -1.2, -1.5);
  scene.add(hillRidge);

  const hillPeakBack = new THREE.Mesh(new THREE.ConeGeometry(16, 13, 18), grassMat);
  hillPeakBack.position.set(62, 5.2, -14);
  const hillPeakBack2 = new THREE.Mesh(new THREE.ConeGeometry(15, 11.5, 18), grassMat);
  hillPeakBack2.position.set(64, 4.5, 13);
  scene.add(hillPeakBack, hillPeakBack2);

  // Stylized lollipop trees framing the Galata hilltop ridge
  const treeCoords: [number, number, number][] = [
    [39, 5.8, -16], [41, 7.6, -11], [43, 8.8, -6], [42, 8.9, 5],
    [40, 7.5, 11], [38, 5.4, 16], [48, 8.5, -13], [49, 8.2, 12],
  ];
  for (const [tx, ty, tz] of treeCoords) {
    const tr = createStylizedTree(1.45);
    tr.position.set(tx, ty, tz);
    scene.add(tr);
  }

  // Fleet of 7 Ottoman Crimson-Sailed Warships lined up FACING FORWARD (-X) toward the guards!
  // Arranged in a dramatic 2-row advancing formation cresting the green hilltop and moving closer!
  const hillShips: { rig: ReturnType<typeof createWarship>; z: number; rowOffset: number }[] = [];
  const formationSpecs = [
    { z: -13.5, rowOffset: 2.0 },
    { z: -7.5, rowOffset: 0.0 },
    { z: -1.5, rowOffset: -1.5 },
    { z: 4.5, rowOffset: 0.0 },
    { z: 10.5, rowOffset: 2.0 },
    { z: -4.5, rowOffset: 7.5 },
    { z: 2.0, rowOffset: 7.5 },
  ];
  for (const spec of formationSpecs) {
    const sh = createWarship({
      faction: 'ottoman',
      length: 11.0,
      width: 2.8,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 5,
    });
    // Bow (+X local) rotated by PI -> faces straight FORWARD (-X) toward the Byzantine guards!
    sh.root.rotation.y = Math.PI;
    scene.add(sh.root);
    hillShips.push({ rig: sh, z: spec.z, rowOffset: spec.rowOffset });
  }

  const update = (localTime: number, shotId: string, _dur: number) => {
    ocean.update(localTime);

    // Unified continuous timeline across Shot 2 (0..9.4s) and Shot 3 (9.4..17.2s)
    const unifiedT = shotId === 'ch1_hill_dawn' ? 9.4 + localTime : localTime;

    // Ships steadily march FORWARD (-X) from behind the hill crest (x=54) down toward the bay (x=31),
    // becoming progressively larger, clearer, and more imposing!
    const marchP = THREE.MathUtils.clamp(unifiedT / 17.2, 0, 1);
    hillShips.forEach(({ rig, z, rowOffset }, idx) => {
      const xPos = THREE.MathUtils.lerp(52 + rowOffset, 30 + rowOffset, marchP);
      // Follow the hill ridge arch smoothly so bows rise over the crest then tilt slightly downward!
      const dxFromCrest = xPos - 44;
      const archY = 10.0 - (dxFromCrest * dxFromCrest) * 0.022 - Math.abs(z) * 0.08;
      rig.root.position.set(xPos, Math.max(1.5, archY), z);
      // Slight pitch following the hill slope (nose up climbing back -> level at crest -> nose down descending!)
      rig.root.rotation.z = THREE.MathUtils.clamp(-dxFromCrest * 0.02, -0.22, 0.22);
      rig.root.rotation.x = Math.sin(unifiedT * 2.0 + idx) * 0.025;
    });

    // Guard acting: calm (0..2.2s) -> SHOCKED from side profile (2.2s+) with spear dropping!
    if (unifiedT < 2.2) {
      guard1.setExpression('neutral');
      guard2.setExpression('neutral');
      guard1.setIdle(unifiedT, 0);
      guard2.setIdle(unifiedT, 1.0);
      spear1.rotation.z = 0;
      spear1.position.set(1.05, 0.1, 1.32);
    } else {
      guard1.setExpression('panicked');
      guard2.setExpression('panicked');
      guard1.setPanic(unifiedT, 0);
      guard2.setPanic(unifiedT, 0.8);
      const dropP = THREE.MathUtils.smoothstep(unifiedT, 2.2, 3.1);
      spear1.rotation.x = dropP * (Math.PI / 2);
      spear1.position.set(1.05, THREE.MathUtils.lerp(0.1, 0.06, dropP), 1.32);
    }

    // 1-OF-1 CAMERA CHOREOGRAPHY:
    // Phase 1 (0.0..5.2s): SIDE PROFILE CLOSE-UP showing both guards' shocked faces from the side!
    // Phase 2 (5.2..9.4s): SMOOTH 1-OF-1 SWEEP BEHIND THEIR BACKS revealing ships emerging over the hilltop!
    // Phase 3 (9.4..17.2s): PUSH-IN PAST BATTLEMENTS across bay directly onto the 70 ships crossing the hill!
    if (unifiedT < 5.2) {
      const u = unifiedT / 5.2;
      const jolt = unifiedT > 2.2 && unifiedT < 2.6 ? Math.sin(unifiedT * 55) * 0.04 : 0;
      // Camera positioned on +Z side, slightly forward (+X=1.35), looking back-left at Guard 1 & 2 in crisp side-3/4 profile!
      camera.position.set(
        THREE.MathUtils.lerp(1.55, 1.35, u) + jolt,
        1.52 + jolt,
        THREE.MathUtils.lerp(3.55, 2.75, u)
      );
      camera.lookAt(0.55, 1.28, 0.35);
    } else if (unifiedT < 9.4) {
      // Smooth curved orbit from side (+Z) -> directly behind both guards (-X) looking across bay at Galata Hill!
      const u = THREE.MathUtils.smoothstep(unifiedT, 5.2, 8.2);
      const holdP = THREE.MathUtils.clamp((unifiedT - 8.2) / 1.2, 0, 1);
      camera.position.set(
        THREE.MathUtils.lerp(1.35, -2.6, u) + holdP * 0.3,
        THREE.MathUtils.lerp(1.52, 2.15, u),
        THREE.MathUtils.lerp(2.75, -0.05, u)
      );
      camera.lookAt(
        THREE.MathUtils.lerp(0.55, 42.0, u),
        THREE.MathUtils.lerp(1.28, 8.8, u),
        THREE.MathUtils.lerp(0.35, -0.5, u)
      );
    } else {
      // Phase 3 (Shot 3: 16.2-24.0s): Dramatic push-in from behind guards -> closer bay view of ships crossing the hilltop!
      const u = THREE.MathUtils.clamp((unifiedT - 9.4) / 7.8, 0, 1);
      if (u < 0.42) {
        const sub = u / 0.42;
        camera.position.set(THREE.MathUtils.lerp(-2.3, 1.8, sub), THREE.MathUtils.lerp(2.15, 2.8, sub), -0.05);
        camera.lookAt(42.0, 9.6, -0.5);
      } else {
        // Cut closer across the bay so the crimson-sailed ships crossing the green wooded hilltop fill the frame!
        const sub = (u - 0.42) / 0.58;
        camera.position.set(THREE.MathUtils.lerp(14.0, 19.5, sub), THREE.MathUtils.lerp(7.5, 10.2, sub), THREE.MathUtils.lerp(4.0, -2.5, sub));
        camera.lookAt(42.0, 10.6, -0.5);
      }
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE C: EPIC GALATA HILL 70-SHIP REVEAL (Shot 3 Dawn & Shot 8 Night Torch!)
// ============================================================================
export function createCh1HillShipsScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xd8a888, 0.006);
  scene.fog = fog;
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 450);
  const hemi = new THREE.HemisphereLight(0xffdab8, 0x3b4d2a, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc082, 1.8);
  sun.position.set(25, 18, -20);
  scene.add(sun);

  // Shimmering bay water at bottom of hill
  const ocean = createOceanWater(0x4a6394, createWaterNormalTexture());
  ocean.mesh.position.y = -0.35;
  scene.add(ocean.mesh);

  // Clean Sloped Galata Hillside (positioned cleanly BEHIND the ships so camera has 100% clear view!)
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d8232, roughness: 0.9 });
  const slopeGeo = new THREE.BoxGeometry(36, 12, 16);
  const hillside = new THREE.Mesh(slopeGeo, grassMat);
  hillside.position.set(-4, 0.8, -9.5);
  hillside.rotation.z = -0.34;
  scene.add(hillside);

  // Rolling background green mountain peaks behind the hillside
  const bgPeak1 = new THREE.Mesh(new THREE.ConeGeometry(16, 14, 16), grassMat);
  bgPeak1.position.set(-16, 11.5, -24);
  const bgPeak2 = new THREE.Mesh(new THREE.ConeGeometry(14, 11, 16), grassMat);
  bgPeak2.position.set(6, 7.2, -26);
  scene.add(bgPeak1, bgPeak2);

  // Stylized Trees framing the upper & lower edges of the sloped hillside
  const rand = mulberry32(909);
  for (let i = 0; i < 18; i++) {
    const u = i / 17;
    const tx = THREE.MathUtils.lerp(-18, 10, u);
    const baseY = THREE.MathUtils.lerp(11.4, 1.6, u);
    const side = i % 2 === 0 ? -13.5 : -2.5;
    const tree = createStylizedTree(0.95 + rand() * 0.45);
    tree.position.set(tx, baseY + (side < -10 ? 0.4 : -0.8), side);
    scene.add(tree);
  }

  // Greased Wooden Log-Rail Track sitting clearly ON TOP of the hillside slope!
  const railMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#b07d44', 'rgba(40,22,8,0.55)', 2, 2),
    roughness: 0.22,
    metalness: 0.12,
  });
  const trackGroup = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const x = THREE.MathUtils.lerp(-18, 12, u);
    const y = THREE.MathUtils.lerp(11.4, 0.8, u);
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.6, 12), railMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(x, y, -7.0);
    trackGroup.add(tie);
  }
  scene.add(trackGroup);

  // Torchlight pillars lining the track
  const torchLights: THREE.PointLight[] = [];
  const torchFires: CampfireSystem[] = [];
  for (let i = 0; i < 4; i++) {
    const u = 0.2 + i * 0.2;
    const x = THREE.MathUtils.lerp(-16, 10, u);
    const y = THREE.MathUtils.lerp(10.8, 1.2, u);
    const tl = new THREE.PointLight(0xff8c24, 6.0, 20);
    tl.position.set(x, y + 2.2, -4.2);
    scene.add(tl);
    torchLights.push(tl);

    const tf = new CampfireSystem(600 + i);
    tf.root.scale.setScalar(0.55);
    tf.root.position.set(x, y + 0.2, -4.4);
    scene.add(tf.root);
    torchFires.push(tf);
  }

  // Fleet of 4 Crimson-Sailed Ottoman Warships gliding clearly along the hilltop track!
  const fleet: ReturnType<typeof createWarship>[] = [];
  for (let i = 0; i < 4; i++) {
    const ship = createWarship({
      faction: 'byzantine',
      length: 9.5,
      width: 2.4,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 5,
    });
    scene.add(ship.root);
    fleet.push(ship);
  }

  // Ottoman soldiers pulling ropes alongside the track
  const pullers: BeanCharacter[] = [];
  for (let i = 0; i < 6; i++) {
    const u = 0.22 + i * 0.12;
    const x = THREE.MathUtils.lerp(-16, 10, u);
    const y = THREE.MathUtils.lerp(11.0, 1.2, u);
    const s = new BeanCharacter({
      armor: 'ottomanRed',
      headgear: 'turban',
      expression: 'focused',
    });
    s.root.position.set(x, y, -4.8);
    s.root.rotation.y = Math.PI / 2;
    scene.add(s.root);
    pullers.push(s);
  }

  const update = (t: number, shotId: string, dur: number) => {
    ocean.update(t);
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    const isNight = shotId === 'ch1_night_teaser';

    if (isNight) {
      fog.color.setHex(0x1f2544);
      hemi.intensity = 0.65;
      sun.intensity = 0.4;
      torchLights.forEach((l) => (l.intensity = 8.0 + Math.sin(t * 18) * 1.2));
      torchFires.forEach((f) => {
        f.root.visible = true;
        f.update(t, 0);
      });
    } else {
      fog.color.setHex(0xdcb092);
      hemi.intensity = 1.35;
      sun.intensity = 1.9;
      torchLights.forEach((l) => (l.intensity = 0));
      torchFires.forEach((f) => (f.root.visible = false));
    }

    fleet.forEach((ship, idx) => {
      const u = (0.06 + idx * 0.25 + p * 0.22) % 1.02;
      const x = THREE.MathUtils.lerp(-17, 11, u);
      const y = THREE.MathUtils.lerp(11.8, 1.4, u);
      ship.root.position.set(x, y, -7.0);
      ship.root.rotation.z = -0.34;
    });

    pullers.forEach((s, idx) => s.setWalk(t + idx * 0.3, 6.2));

    // 2 DYNAMIC CAMERA CUTS per hillside shot:
    if (isNight) {
      if (t < 4.3) {
        const u = t / 4.3;
        camera.position.set(THREE.MathUtils.lerp(1, 7, u), 8.6, 17.5);
        camera.lookAt(-2, 6.2, -7.0);
      } else {
        const u = Math.min(1, (t - 4.3) / 4.0);
        // Tight dramatic low-track right beside glowing torches & crimson sail!
        camera.position.set(THREE.MathUtils.lerp(-4, 2, u), 5.8, 6.2);
        camera.lookAt(THREE.MathUtils.lerp(-3, 3, u), 6.2, -7.0);
      }
    } else {
      if (t < 4.0) {
        const u = t / 4.0;
        // Cut 3A: Epic low-angle crane-up revealing crimson sails cresting the ridge
        camera.position.set(THREE.MathUtils.lerp(5, 1, u), THREE.MathUtils.lerp(5.2, 8.2, u), 19.5);
        camera.lookAt(-3, 6.8, -7.0);
      } else {
        const u = Math.min(1, (t - 4.0) / 3.8);
        // Cut 3B: Closer lateral hero track beside the lead ship & Ottoman pullers!
        camera.position.set(THREE.MathUtils.lerp(-6, 1, u), 7.4, 8.5);
        camera.lookAt(THREE.MathUtils.lerp(-5, 2, u), 6.8, -7.0);
      }
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE D: LABELED 3D PARCHMENT MAP + SIEGE BOUNCES + 3 STANDING CARDS (Shots 4, 5, 7)
// ============================================================================
export function createCh1MapAndCardsScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb2bfc1);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x6b5a48, 1.3));
  const key = new THREE.DirectionalLight(0xffeed4, 1.45);
  key.position.set(16, 30, 22);
  scene.add(key);

  // Crisp Labeled Parchment Map Surface
  const mapPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ map: createLabeledMapTexture(), roughness: 0.85 })
  );
  mapPlane.rotation.x = -Math.PI / 2;
  scene.add(mapPlane);

  // REAL 3D Miniature Fortified City of Constantinople (NO yellow dome, NO ugly cones!)
  const brickMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(3, 1),
    roughness: 0.85,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc2492d, roughness: 0.8 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.48 });
  const miniCity = new THREE.Group();
  miniCity.position.set(-6.5, 0, 6.2);

  // Full triangular fortified perimeter walls with 4 corner watchtowers
  const landWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 5.8), brickMat);
  landWall.position.set(-4.0, 0.68, 0);
  addEdgeLines(landWall, 25, 0x3b2a1c);
  miniCity.add(landWall);

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.55), brickMat);
  northWall.position.set(-0.6, 0.48, -2.6);
  addEdgeLines(northWall, 25, 0x3b2a1c);
  miniCity.add(northWall);

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.55), brickMat);
  southWall.position.set(-0.6, 0.48, 2.6);
  addEdgeLines(southWall, 25, 0x3b2a1c);
  miniCity.add(southWall);

  const towerCoords: [number, number][] = [
    [-4.0, -2.7], [-4.0, 0.0], [-4.0, 2.7], [2.7, -2.4], [2.7, 2.4],
  ];
  for (const [tx, tz] of towerCoords) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.95, 1.0), brickMat);
    tw.position.set(tx, 0.98, tz);
    addEdgeLines(tw, 25, 0x3b2a1c);
    miniCity.add(tw);
  }

  // Clustered tiny red-roofed Mediterranean houses inside the walls
  const houseSpots: [number, number, number][] = [
    [-2.4, -1.4, 0.9], [-2.2, 0.9, 1.0], [-1.2, -1.6, 0.85],
    [-1.1, 1.5, 0.9], [1.4, -1.3, 0.85], [1.6, 1.2, 0.95],
  ];
  for (const [hx, hz, hs] of houseSpots) {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.85 * hs, 0.75 * hs, 0.75 * hs), brickMat);
    hb.position.set(hx, 0.38 * hs, hz);
    const hr = new THREE.Mesh(new THREE.ConeGeometry(0.65 * hs, 0.45 * hs, 4), roofMat);
    hr.rotation.y = Math.PI / 4;
    hr.position.set(hx, 0.95 * hs, hz);
    miniCity.add(hb, hr);
  }

  // Detailed Miniature Hagia Sophia (tiered base + main dome + 2 flanking semi-domes + gold flag)
  const hagiaBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 2.1), brickMat);
  hagiaBase.position.set(0.2, 0.68, 0);
  addEdgeLines(hagiaBase, 25, 0x3b2a1c);
  const hagiaDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  hagiaDome.position.set(0.2, 1.32, 0);
  const semiL = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  semiL.position.set(-0.75, 1.15, 0);
  const semiR = semiL.clone();
  semiR.position.set(1.15, 1.15, 0);
  miniCity.add(hagiaBase, hagiaDome, semiL, semiR);
  scene.add(miniCity);

  // REAL Miniature 3D Besieging Army Flag-Banners (Persia & Avar) + Mini Warships (Armada Awal)
  // Exact replica of the red/white flag tokens swarming Constantinople at 02:25 in the reference!
  const siegeGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.85 });

  const makeArmyToken = (flagHex: number): THREE.Group => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.7 })
    );
    base.position.y = 0.07;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8), poleMat);
    pole.position.y = 0.78;
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.48, 0.06),
      new THREE.MeshStandardMaterial({ color: flagHex, roughness: 0.6 })
    );
    flag.position.set(0.38, 1.25, 0);
    addInkOutline(flag, 1.06);
    g.add(base, pole, flag);
    return g;
  };

  const makeMiniShipToken = (): THREE.Group => {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.32, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x5c361b, roughness: 0.8 })
    );
    hull.position.y = 0.16;
    addInkOutline(hull, 1.06);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), poleMat);
    mast.position.y = 0.72;
    const sail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.72, 0.82),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    sail.position.set(0.06, 0.82, 0);
    addInkOutline(sail, 1.05);
    g.add(hull, mast, sail);
    return g;
  };

  const landWaves: THREE.Group[][] = [];
  const waveColors = [0xdc2626, 0xd97706]; // Wave 0 = Persia (crimson), Wave 1 = Avar (amber)
  for (let w = 0; w < 2; w++) {
    const row: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const tok = makeArmyToken(waveColors[w]);
      tok.position.set(-18 - (i % 2) * 1.4, 0, 3.6 + i * 1.05);
      siegeGroup.add(tok);
      row.push(tok);
    }
    landWaves.push(row);
  }

  // Wave 2 = Armada Awal (miniature white-sailed ships approaching from Sea of Marmara!)
  const seaWave: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const sh = makeMiniShipToken();
    sh.rotation.y = Math.PI / 2;
    sh.position.set(-8.5 + i * 1.6, 0, 15.5 + (i % 2) * 1.3);
    siegeGroup.add(sh);
    seaWave.push(sh);
  }
  scene.add(siegeGroup);

  // 3 Standing Gold-Framed Illustrated Preview Cards on the Map Table (Shot 7)
  const cardsGroup = new THREE.Group();
  const cardSpecs: { num: string; title: string; sub: string; kind: 'wall' | 'chain' | 'hill'; x: number }[] = [
    { num: '1', title: 'TEMBOK 3 LAPIS', sub: 'Theodosius', kind: 'wall', x: -7.2 },
    { num: '2', title: 'RANTAI RAKSASA', sub: 'Tanduk Emas', kind: 'chain', x: 0.0 },
    { num: '3', title: 'KAPAL DI BUKIT', sub: 'Galata 1453', kind: 'hill', x: 7.2 },
  ];
  const cards: THREE.Mesh[] = [];
  for (const spec of cardSpecs) {
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 7.5, 0.28),
      new THREE.MeshStandardMaterial({
        map: createIllustratedCardTexture(spec.num, spec.title, spec.sub, spec.kind),
        roughness: 0.55,
      })
    );
    card.position.set(spec.x, 3.85, 2.0);
    card.rotation.x = -0.18;
    addInkOutline(card, 1.018);
    cardsGroup.add(card);
    cards.push(card);
  }
  scene.add(cardsGroup);

  const update = (t: number, shotId: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);

    if (shotId === 'ch1_map_unconquered') {
      siegeGroup.visible = false;
      cardsGroup.visible = false;
      // 2 Cuts: Cut 4A wide Mediterranean map glide -> Cut 4B tight 3/4 hero orbit on miniature Constantinople!
      if (t < 3.5) {
        const u = t / 3.5;
        camera.position.set(THREE.MathUtils.lerp(2, -3, u), THREE.MathUtils.lerp(26, 20, u), THREE.MathUtils.lerp(23, 19, u));
        camera.lookAt(-4, 0.5, 4.5);
      } else {
        const u = Math.min(1, (t - 3.5) / 3.7);
        const angle = THREE.MathUtils.lerp(0.35, -0.35, u);
        camera.position.set(-6.5 + Math.sin(angle) * 11.5, 9.8, 6.2 + Math.cos(angle) * 11.5);
        camera.lookAt(-6.5, 1.0, 6.2);
      }
    } else if (shotId === 'ch1_map_sieges') {
      siegeGroup.visible = true;
      cardsGroup.visible = false;

      landWaves.forEach((row, wIdx) => {
        const start = wIdx * 0.28;
        const local = THREE.MathUtils.clamp((p - start) / 0.36, 0, 1);
        const visible = p >= start;
        const advance = local < 0.55 ? local / 0.55 : 1 - (local - 0.55) / 0.45;
        row.forEach((tok, idx) => {
          tok.visible = visible;
          const baseX = -18.5 - (idx % 2) * 1.4;
          tok.position.x = THREE.MathUtils.lerp(baseX, -12.0 - (idx % 2) * 1.1, advance);
          tok.rotation.z = local > 0.65 ? -0.35 : 0;
        });
      });

      const seaLocal = THREE.MathUtils.clamp((p - 0.50) / 0.48, 0, 1);
      const seaAdvance = seaLocal < 0.55 ? seaLocal / 0.55 : 1 - (seaLocal - 0.55) / 0.45;
      seaWave.forEach((sh, idx) => {
        sh.visible = p >= 0.50;
        const baseZ = 16.5 + (idx % 2) * 1.4;
        sh.position.z = THREE.MathUtils.lerp(baseZ, 10.6 + (idx % 2) * 1.1, seaAdvance);
      });

      // 3 Rapid Tactical Cuts synced to Persia -> Avar -> Armada Awal!
      if (t < 3.6) {
        const u = t / 3.6;
        camera.position.set(THREE.MathUtils.lerp(-14, -12, u), 12.5, 16.5);
        camera.lookAt(-10.5, 0.8, 6.2);
      } else if (t < 6.0) {
        const u = (t - 3.6) / 2.4;
        camera.position.set(THREE.MathUtils.lerp(-11, -9.5, u), 10.2, 13.5);
        camera.lookAt(-9.8, 0.8, 6.2);
      } else {
        const u = Math.min(1, (t - 6.0) / 3.6);
        // Southern Sea of Marmara angle showcasing white-sailed Armada Awal ships!
        camera.position.set(THREE.MathUtils.lerp(-3, -6, u), 11.8, 22.5);
        camera.lookAt(-6.2, 0.8, 10.2);
      }
    } else {
      // ch1_three_cards (12.0s): 4 Rapid Reference-Style Card Montage Cuts!
      // Cut 7A (0..6.0s): Wide showcase of all 3 cards popping up
      // Cut 7B (6.0..8.3s): Snap close-up on Card 1 (Tembok 3 Lapis)
      // Cut 7C (8.3..10.2s): Snap close-up on Card 2 (Rantai Raksasa)
      // Cut 7D (10.2..12.0s): Dramatic punch-in on Card 3 (Kapal di Bukit)!
      siegeGroup.visible = false;
      cardsGroup.visible = true;
      cards.forEach((c, idx) => {
        const pop = THREE.MathUtils.smoothstep(t, idx * 0.45, idx * 0.45 + 0.5);
        c.scale.setScalar(Math.max(0.01, pop));
      });
      if (t < 6.0) {
        const u = t / 6.0;
        camera.position.set(THREE.MathUtils.lerp(-1.2, 1.2, u), 6.8, THREE.MathUtils.lerp(19.2, 17.5, u));
        camera.lookAt(0, 3.8, 2.0);
      } else if (t < 8.3) {
        const u = (t - 6.0) / 2.3;
        camera.position.set(-7.2, 4.4, THREE.MathUtils.lerp(11.8, 10.4, u));
        camera.lookAt(-7.2, 3.8, 2.0);
      } else if (t < 10.2) {
        const u = (t - 8.3) / 1.9;
        camera.position.set(0.0, 4.4, THREE.MathUtils.lerp(11.8, 10.4, u));
        camera.lookAt(0.0, 3.8, 2.0);
      } else {
        const u = Math.min(1, (t - 10.2) / 1.8);
        camera.position.set(7.2, 4.4, THREE.MathUtils.lerp(11.5, 9.6, u));
        camera.lookAt(7.2, 3.8, 2.0);
      }
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE E: OTTOMAN IMPERIAL COMMAND TENT (Shot 6: 38.32s - 46.50s)
// ============================================================================
export function createCh1SultanTentScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2d1215);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffe4c2, 0x421c18, 1.25));
  const key = new THREE.PointLight(0xffaa44, 6.5, 24);
  key.position.set(0, 4.4, 2.2);
  scene.add(key);

  // Ornate Crimson Carpet Floor + Gold Border
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0x7c1d24, roughness: 0.88 })
  );
  carpet.rotation.x = -Math.PI / 2;
  scene.add(carpet);

  // Tent Back & Side Drapes + Wooden Support Poles
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x8c1d24, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.72 });
  const backDrape = new THREE.Mesh(new THREE.BoxGeometry(16, 7.5, 0.3), drapeMat);
  backDrape.position.set(0, 3.75, -4.6);
  scene.add(backDrape);

  // Hanging Ottoman Gold Banners behind Sultan
  for (const bx of [-3.2, 3.2]) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.8, 0.08), goldMat);
    banner.position.set(bx, 3.5, -4.35);
    addInkOutline(banner, 1.03);
    scene.add(banner);
  }

  // Two Flickering Brass Braziers flanking the tent
  const b1 = new CampfireSystem(501);
  b1.root.scale.setScalar(0.5);
  b1.root.position.set(-4.2, 0.1, -2.5);
  const b2 = new CampfireSystem(502);
  b2.root.scale.setScalar(0.5);
  b2.root.position.set(4.2, 0.1, -2.5);
  scene.add(b1.root, b2.root);

  // Oak Strategy Table with Labeled Map
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.02, 2.5),
    new THREE.MeshStandardMaterial({
      map: createWoodPlankTexture('#6e4422', 'rgba(30,15,5,0.55)', 2, 2),
      roughness: 0.8,
    })
  );
  table.position.set(0, 0.51, 0.35);
  addEdgeLines(table, 25, 0x241409);
  scene.add(table);

  const tableMap = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.1),
    new THREE.MeshStandardMaterial({ map: createLabeledMapTexture(), roughness: 0.8 })
  );
  tableMap.rotation.x = -Math.PI / 2;
  tableMap.position.set(0, 1.04, 0.35);
  scene.add(tableMap);

  // Sultan Muhammad Al-Fatih (Center Hero) + 2 Ottoman Generals
  const sultan = new BeanCharacter({
    armor: 'ottomanSultan',
    headgear: 'sultanTurban',
    expression: 'focused',
  });
  sultan.root.position.set(0, 0, -1.35);
  scene.add(sultan.root);

  const genLeft = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'focused',
  });
  genLeft.root.position.set(-1.85, 0, -1.1);
  genLeft.root.rotation.y = 0.45;
  scene.add(genLeft.root);

  const genRight = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'focused',
  });
  genRight.root.position.set(1.85, 0, -1.1);
  genRight.root.rotation.y = -0.45;
  scene.add(genRight.root);

  const update = (t: number, _id: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    sultan.setIdle(t, 0);
    genLeft.setIdle(t, 0.8);
    genRight.setIdle(t, 1.6);
    b1.update(t, 0);
    b2.update(t, 0);

    // 3 DYNAMIC CINEMATIC CUTS inside Sultan Tent (11.4s):
    // Cut 6A (0..3.0s): Wide establishing shot of tent, braziers, table & all 3 leaders
    // Cut 6B (3.0..7.6s): Hero medium close-up framing Bean Al-Fatih on left-center (leaving room for Bellini 1480 portrait on right!)
    // Cut 6C (7.6..11.4s): Dramatic angled over-table shot looking across the map toward Al-Fatih
    if (t < 3.0) {
      const u = t / 3.0;
      camera.position.set(THREE.MathUtils.lerp(-0.8, 0.2, u), 2.55, 5.4);
      camera.lookAt(0, 1.35, -0.9);
    } else if (t < 7.6) {
      const u = (t - 3.0) / 4.6;
      camera.position.set(THREE.MathUtils.lerp(0.55, 0.72, u), 1.72, THREE.MathUtils.lerp(2.75, 2.25, u));
      camera.lookAt(0.55, 1.44, -1.35);
    } else {
      const u = Math.min(1, (t - 7.6) / 3.8);
      camera.position.set(THREE.MathUtils.lerp(2.5, 1.8, u), 1.95, 3.35);
      camera.lookAt(0.35, 1.38, -1.0);
    }
  };

  return { scene, camera, update };
}

/**
 * Crisp museum-grade nameplate plaque for the front of each 3D diorama pedestal.
 */
function createPedestalPlaqueTexture(num: string, title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#1e1612');
  bg.addColorStop(1, '#110c0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 256);

  // Double antique-gold museum border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 236);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 720, 208);

  // Number badge pill
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(46, 56, 76, 76);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 56, 76, 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px "Montserrat", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, 84, 96);

  // Title & subtitle
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 44px "Montserrat", "Arial Black", sans-serif';
  ctx.fillText(title, 146, 94);

  ctx.fillStyle = '#e7dcc8';
  ctx.font = '600 30px "Georgia", serif';
  ctx.fillText(subtitle, 146, 162);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SCENE F: 3 RINTANGAN DIORAMA PEDESTALS WITH CONSTANTINOPLE WALLS BACKGROUND (Shot 7)
// ============================================================================
export function createCh1ThreeAspectsScene(): Ch1SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8b496, 0.0085);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x3b3528, 1.25));
  const sun = new THREE.DirectionalLight(0xffcb8c, 2.0);
  sun.position.set(18, 24, 22);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9ec5ff, 0.65);
  rim.position.set(-20, 14, -10);
  scene.add(rim);

  // Ground plain leading up to the Walls of Constantinople
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 100),
    new THREE.MeshStandardMaterial({ color: 0x5c6f3e, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -8);
  scene.add(ground);

  // Dusty siege approach road in front of the moat
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 14),
    new THREE.MeshStandardMaterial({
      map: createSandTexture(),
      roughness: 0.92,
    })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, -3.0);
  scene.add(road);

  // Water Moat strip cleanly in front of the Theodosian Walls (not covering foreground meadow!)
  const moatWaterMat = new THREE.MeshStandardMaterial({
    color: 0x245d85,
    normalMap: createWaterNormalTexture(),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.2,
    metalness: 0.18,
  });
  const moatStrip = new THREE.Mesh(new THREE.BoxGeometry(110, 0.12, 4.2), moatWaterMat);
  moatStrip.position.set(0, 0.02, -11.8);
  scene.add(moatStrip);

  // MONUMENTAL BACKGROUND: THEODOSIAN TRIPLE WALLS OF CONSTANTINOPLE!
  const wallTex = createSandstoneBrickTexture(8, 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const brickBandMat = new THREE.MeshStandardMaterial({ color: 0x8e3b2e, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9c3326, roughness: 0.78 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.72 });

  // Layer 1: Outer Curtain Wall (z = -14.8)
  const outerWall = new THREE.Mesh(new THREE.BoxGeometry(92, 4.4, 1.4), wallMat);
  outerWall.position.set(0, 2.2, -14.8);
  addEdgeLines(outerWall, 28, 0x3b2c1d);
  scene.add(outerWall);

  // Red Byzantine brick course on outer wall
  const outerBand = new THREE.Mesh(new THREE.BoxGeometry(92.1, 0.38, 1.46), brickBandMat);
  outerBand.position.set(0, 2.8, -14.8);
  scene.add(outerBand);

  // Outer Wall Merlons (crenellations)
  for (let x = -42; x <= 42; x += 2.2) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.45), wallMat);
    m.position.set(x, 4.82, -14.8);
    scene.add(m);
  }

  // Outer Square Bastion Towers
  for (const tx of [-22, -7.5, 7.5, 22]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 3.2), wallMat);
    t.position.set(tx, 3.1, -14.4);
    addEdgeLines(t, 28, 0x3b2c1d);
    scene.add(t);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.4, 3.3), brickBandMat);
    tb.position.set(tx, 4.5, -14.4);
    scene.add(tb);
  }

  // Layer 2: Towering Inner Theodosian Wall (z = -20.0)
  const innerWall = new THREE.Mesh(new THREE.BoxGeometry(104, 9.2, 2.4), wallMat);
  innerWall.position.set(0, 4.6, -20.0);
  addEdgeLines(innerWall, 28, 0x3b2c1d);
  scene.add(innerWall);

  for (const by of [3.8, 6.8]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(104.2, 0.52, 2.48), brickBandMat);
    band.position.set(0, by, -20.0);
    scene.add(band);
  }

  for (let x = -48; x <= 48; x += 2.6) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.45), wallMat);
    m.position.set(x, 9.75, -20.0);
    scene.add(m);
  }

  // 5 Monumental Byzantine Fortress Watchtowers with Red Roofs & Crimson Banners
  for (const tx of [-27, -13.5, 0, 13.5, 27]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 13.4, 4.4), wallMat);
    tower.position.set(tx, 6.7, -19.2);
    addEdgeLines(tower, 28, 0x3b2c1d);
    scene.add(tower);

    const tBand1 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.55, 4.5), brickBandMat);
    tBand1.position.set(tx, 5.5, -19.2);
    const tBand2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.55, 4.5), brickBandMat);
    tBand2.position.set(tx, 9.8, -19.2);
    scene.add(tBand1, tBand2);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 3.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(tx, 14.9, -19.2);
    addInkOutline(roof, 1.03);
    scene.add(roof);

    // Flagpole + Byzantine crimson banner
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), goldMat);
    pole.position.set(tx, 17.2, -19.2);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 0.06), bannerMat);
    flag.position.set(tx + 0.8, 17.8, -19.2);
    scene.add(pole, flag);
  }

  // Distant Hagia Sophia dome rising behind the walls!
  const hagiaBase = new THREE.Mesh(new THREE.BoxGeometry(12, 7.5, 10), wallMat);
  hagiaBase.position.set(-4, 7.5, -31);
  const hagiaDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.65 })
  );
  hagiaDome.position.set(-4, 11.2, -31);
  addInkOutline(hagiaDome, 1.025);
  scene.add(hagiaBase, hagiaDome);

  // ============================================================================
  // FOREGROUND: 3 HEROIC 3D DIORAMA PEDESTALS (Cleanly below the top HUD banner!)
  // ============================================================================
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.72 });
  const pedestalX = [-5.3, 0, 5.3];
  const pedestalConfigs = [
    { num: '1', title: 'TEMBOK 3 LAPIS', subtitle: 'Benteng Theodosius' },
    { num: '2', title: 'RANTAI RAKSASA', subtitle: 'Pelabuhan Tanduk Emas' },
    { num: '3', title: 'KAPAL DI BUKIT', subtitle: 'Taktik Bukit Galata' },
  ];

  const pedestals: THREE.Group[] = [];
  const spinningDioramas: THREE.Group[] = [];

  pedestalConfigs.forEach((cfg, idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(pedestalX[idx], 0, 2.2);

    // Beveled dark-walnut pedestal base
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.65, 2.7), plinthMat);
    base.position.y = 0.825;
    addInkOutline(base, 1.02);
    pGroup.add(base);

    // Antique gold trim frame around top of plinth
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.16, 2.86), goldMat);
    topRim.position.y = 1.68;
    pGroup.add(topRim);

    // Front museum nameplate plaque
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.85, 1.28),
      new THREE.MeshBasicMaterial({ map: createPedestalPlaqueTexture(cfg.num, cfg.title, cfg.subtitle) })
    );
    plaque.position.set(0, 0.82, 1.37);
    pGroup.add(plaque);

    // 3D Sculptural Miniature Diorama sitting ON TOP of plinth (y = 1.78)
    const dio = new THREE.Group();
    dio.position.set(0, 1.78, 0);

    if (idx === 0) {
      // DIORAMA 1: 3D Triple Walls of Theodosius + Moat + Towers
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(3.7, 0.14, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x7a8a4b, roughness: 0.9 })
      );
      pad.position.y = 0.07;
      dio.add(pad);

      // Mini blue water moat
      const mWater = new THREE.Mesh(
        new THREE.BoxGeometry(3.65, 0.08, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x1d6fa5, roughness: 0.25, metalness: 0.2 })
      );
      mWater.position.set(0, 0.14, 0.72);
      dio.add(mWater);

      // Mini Outer Wall
      const mOuter = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.65, 0.26), wallMat);
      mOuter.position.set(0, 0.45, 0.22);
      addEdgeLines(mOuter, 25, 0x2a1e12);
      dio.add(mOuter);

      // Mini Inner Wall (Taller + red Byzantine brick band)
      const mInner = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.25, 0.36), wallMat);
      mInner.position.set(0, 0.75, -0.45);
      addEdgeLines(mInner, 25, 0x2a1e12);
      dio.add(mInner);

      const mBand = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.14, 0.38), brickBandMat);
      mBand.position.set(0, 0.95, -0.45);
      dio.add(mBand);

      // Two Detailed Watchtowers with Red Roofs
      for (const mtx of [-1.1, 1.1]) {
        const mt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 0.68), wallMat);
        mt.position.set(mtx, 0.98, -0.42);
        addEdgeLines(mt, 25, 0x2a1e12);
        const mr = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.55, 4), roofMat);
        mr.rotation.y = Math.PI / 4;
        mr.position.set(mtx, 2.1, -0.42);
        addInkOutline(mr, 1.05);
        dio.add(mt, mr);
      }
    } else if (idx === 1) {
      // DIORAMA 2: Giant Iron Chain across Golden Horn Harbor + Galata & City Towers
      const bay = new THREE.Mesh(
        new THREE.BoxGeometry(3.7, 0.16, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x164e78, roughness: 0.22, metalness: 0.28 })
      );
      bay.position.y = 0.08;
      dio.add(bay);

      // Left Tower (Galata Round Stone Tower with dark conical roof)
      const galataBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.75, 16), wallMat);
      galataBase.position.set(-1.38, 0.98, -0.1);
      addInkOutline(galataBase, 1.04);
      const galataRoof = new THREE.Mesh(
        new THREE.ConeGeometry(0.48, 0.68, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
      );
      galataRoof.position.set(-1.38, 2.18, -0.1);
      addInkOutline(galataRoof, 1.05);
      dio.add(galataBase, galataRoof);

      // Right Tower (Constantinople Square Watchtower)
      const cityTower = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.75), wallMat);
      cityTower.position.set(1.38, 0.92, -0.1);
      addEdgeLines(cityTower, 25, 0x2a1e12);
      const cityRoof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.5, 4), roofMat);
      cityRoof.rotation.y = Math.PI / 4;
      cityRoof.position.set(1.38, 1.98, -0.1);
      dio.add(cityTower, cityRoof);

      // Heavy 3D Iron Chain (11 interlocking torus links sagging across the water!)
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x272a30, metalness: 0.85, roughness: 0.3 });
      for (let i = 0; i < 11; i++) {
        const u = i / 10;
        const cx = THREE.MathUtils.lerp(-1.05, 1.05, u);
        const sag = Math.sin(u * Math.PI) * 0.42;
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 10, 16), ironMat);
        link.position.set(cx, 0.82 - sag, -0.05);
        link.rotation.x = i % 2 === 0 ? 0.15 : Math.PI / 2;
        addInkOutline(link, 1.08);
        dio.add(link);
      }

      // 3 Wooden Floating Barrels supporting the giant chain
      const barrelMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 });
      for (const bx of [-0.58, 0, 0.58]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12), barrelMat);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(bx, 0.24, -0.05);
        addInkOutline(barrel, 1.06);
        dio.add(barrel);
      }
    } else {
      // DIORAMA 3: 3D Green Galata Hill + Greased Log Track + Crimson-Sailed Ottoman Warship!
      const grassBase = new THREE.Mesh(
        new THREE.BoxGeometry(3.7, 0.14, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.9 })
      );
      grassBase.position.y = 0.07;
      dio.add(grassBase);

      // Curved green Galata hilltop mound
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ color: 0x4d8232, roughness: 0.88 })
      );
      hill.scale.set(1.15, 0.62, 0.68);
      hill.position.set(0, 0.08, -0.05);
      addInkOutline(hill, 1.025);
      dio.add(hill);

      // Mini stylized trees flanking the hilltop
      for (const [tx, ty, tz] of [
        [-1.35, 0.32, 0.48],
        [1.35, 0.32, 0.45],
        [-1.15, 0.48, -0.58],
        [1.15, 0.48, -0.58],
      ]) {
        const tr = createStylizedTree(0.28);
        tr.position.set(tx, ty, tz);
        dio.add(tr);
      }

      // Greased wooden log-rail track crossing the hilltop
      const logMat = new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.55 });
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        const lx = THREE.MathUtils.lerp(-1.35, 1.35, u);
        const ly = 0.2 + Math.sin(u * Math.PI) * 0.82;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8), logMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(lx, ly, -0.05);
        dio.add(log);
      }

      // Proportionally-scaled 3D Crimson-Sailed Ottoman Warship cresting cleanly over the hill!
      const miniShip = createWarship({
        faction: 'ottoman',
        length: 8.8,
        width: 2.3,
        withSails: true,
        withCrew: false,
        oarCountPerSide: 0,
      });
      miniShip.root.scale.setScalar(0.24);
      miniShip.root.position.set(0, 0.92, -0.05);
      miniShip.root.rotation.y = 0.28;
      dio.add(miniShip.root);
    }

    pGroup.add(dio);
    scene.add(pGroup);
    pedestals.push(pGroup);
    spinningDioramas.push(dio);
  });

  const update = (t: number, _id: string, _dur: number) => {
    if (moatWaterMat.normalMap) {
      moatWaterMat.normalMap.offset.set(t * 0.04, t * 0.02);
    }

    // Smooth sequential rise-in of all 3 pedestals during the first 1.6s
    pedestals.forEach((pGroup, idx) => {
      const pop = THREE.MathUtils.smoothstep(t, idx * 0.35, idx * 0.35 + 0.55);
      pGroup.position.y = THREE.MathUtils.lerp(-3.2, 0, pop);
    });

    // Subtle heroic turntable sway on the 3D miniature dioramas
    spinningDioramas.forEach((dio, idx) => {
      dio.rotation.y = Math.sin(t * 0.85 + idx * 1.1) * 0.14;
    });

    // 4 DYNAMIC CINEMATIC CUTS — Framed so pedestals sit cleanly BELOW the top HUD banner
    // while the monumental Walls of Constantinople fill the background!
    if (t < 6.0) {
      // Cut 7A: Wide heroic showcase of all 3 pedestals + Constantinople Walls behind
      const u = t / 6.0;
      camera.position.set(THREE.MathUtils.lerp(-1.4, 1.4, u), 3.35, THREE.MathUtils.lerp(17.6, 16.2, u));
      camera.lookAt(0, 3.15, 0.5);
    } else if (t < 8.3) {
      // Cut 7B: Close-up push-in on Pedestal 1 (Tembok 3 Lapis)
      const u = (t - 6.0) / 2.3;
      camera.position.set(THREE.MathUtils.lerp(-6.1, -5.0, u), 2.85, THREE.MathUtils.lerp(10.6, 9.4, u));
      camera.lookAt(-5.3, 2.75, 1.6);
    } else if (t < 10.2) {
      // Cut 7C: Close-up push-in on Pedestal 2 (Rantai Raksasa)
      const u = (t - 8.3) / 1.9;
      camera.position.set(THREE.MathUtils.lerp(-0.6, 0.5, u), 2.85, THREE.MathUtils.lerp(10.6, 9.4, u));
      camera.lookAt(0, 2.75, 1.6);
    } else {
      // Cut 7D: Dramatic push-in on Pedestal 3 (Kapal di Bukit)
      const u = Math.min(1, (t - 10.2) / 1.8);
      camera.position.set(THREE.MathUtils.lerp(4.7, 5.7, u), 2.85, THREE.MathUtils.lerp(10.5, 9.2, u));
      camera.lookAt(5.3, 2.75, 1.6);
    }
  };

  return { scene, camera, update };
}
