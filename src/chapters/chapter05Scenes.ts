import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from '../three/outline';
import {
  createSandstoneBrickTexture,
  createSkyTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
  SkyMood,
} from '../three/textures';
import { CampfireSystem } from '../three/vfx';
import { BeanCharacter } from '../three/BeanCharacter';
import { createOceanWater, createWarship } from '../three/ships';

export interface Ch5SceneController {
  scene: THREE.Scene;
  update: (t: number, camera: THREE.PerspectiveCamera) => void;
}

const skyCache = new Map<SkyMood, THREE.CanvasTexture>();
function getCachedSky(mood: SkyMood): THREE.CanvasTexture {
  let tex = skyCache.get(mood);
  if (!tex) {
    tex = createSkyTexture(mood);
    skyCache.set(mood, tex);
  }
  return tex;
}

function addSky(scene: THREE.Scene, mood: SkyMood): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: getCachedSky(mood),
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  return sky;
}

function createStylizedOx(): { root: THREE.Group; legs: THREE.Group[] } {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshToonMaterial({ color: 0x6b472b });
  const hornMat = new THREE.MeshToonMaterial({ color: 0xefe3c8 });
  const yokeMat = new THREE.MeshToonMaterial({ color: 0x4b3019 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.9), bodyMat);
  torso.position.set(0, 1.05, 0);
  torso.castShadow = true;
  addInkOutline(torso, 1.04);
  root.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.78), bodyMat);
  head.position.set(0, 1.25, 1.15);
  head.castShadow = true;
  addInkOutline(head, 1.04);
  root.add(head);

  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.36, 0.25),
    new THREE.MeshToonMaterial({ color: 0xc89a7b })
  );
  snout.position.set(0, 1.08, 1.56);
  root.add(snout);

  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 8), hornMat);
    horn.position.set(s * 0.4, 1.66, 1.12);
    horn.rotation.z = -s * 0.65;
    horn.rotation.x = 0.22;
    root.add(horn);
  }

  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.18), yokeMat);
  yoke.position.set(0, 1.52, 0.72);
  addInkOutline(yoke, 1.05);
  root.add(yoke);

  const legs: THREE.Group[] = [];
  const legOffsets: [number, number][] = [
    [-0.36, 0.62],
    [0.36, 0.62],
    [-0.36, -0.62],
    [0.36, -0.62],
  ];
  for (const [lx, lz] of legOffsets) {
    const g = new THREE.Group();
    g.position.set(lx, 0.62, lz);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.65, 8), bodyMat);
    legMesh.position.y = -0.32;
    legMesh.castShadow = true;
    addInkOutline(legMesh, 1.05);
    g.add(legMesh);
    root.add(g);
    legs.push(g);
  }

  return { root, legs };
}

function createGreasedTrack(length: number, plankTex: THREE.CanvasTexture): THREE.Group {
  const track = new THREE.Group();
  const runnerMat = new THREE.MeshStandardMaterial({
    map: plankTex,
    roughness: 0.3,
    metalness: 0.14,
  });
  const sleeperMat = new THREE.MeshToonMaterial({ color: 0x5c3c1e });
  const greaseMat = new THREE.MeshStandardMaterial({
    color: 0xe3b859,
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.7,
  });

  const sleeperCount = Math.floor(length / 1.45);
  for (let i = 0; i < sleeperCount; i++) {
    const z = -length * 0.5 + i * 1.45;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 0.42), sleeperMat);
    sleeper.position.set(0, 0.11, z);
    sleeper.receiveShadow = true;
    addEdgeLines(sleeper, 28, 0x2a1a0c);
    track.add(sleeper);
  }

  for (const rx of [-1.75, 1.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, length), runnerMat);
    rail.position.set(rx, 0.34, 0);
    rail.receiveShadow = true;
    addEdgeLines(rail, 28, 0x261709);
    track.add(rail);

    const sheen = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, length * 0.98), greaseMat);
    sheen.position.set(rx, 0.53, 0);
    track.add(sheen);
  }

  return track;
}

function createByzantineBattlement(width: number, height: number, brickTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const capMat = new THREE.MeshToonMaterial({ color: 0xc2b294 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, 2.4), wallMat);
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  addEdgeLines(body, 28, 0x3b3123);
  g.add(body);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.35, 3.0), capMat);
  walkway.position.y = height;
  walkway.receiveShadow = true;
  g.add(walkway);

  const merlonMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const step = 2.6;
  const count = Math.floor(width / step);
  for (let i = 0; i < count; i++) {
    const mx = -width * 0.5 + 1.3 + i * step;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 0.65), merlonMat);
    merlon.position.set(mx, height + 0.85, -1.05);
    merlon.castShadow = true;
    addEdgeLines(merlon, 28, 0x3b3123);
    g.add(merlon);
  }
  return g;
}

const limestoneCache = new Map<string, THREE.CanvasTexture>();
function createFortressLimestoneTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const key = `${repeatX}_${repeatY}`;
  const cached = limestoneCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e9ddc6';
  ctx.fillRect(0, 0, 512, 512);

  const rand = mulberry32(14531);
  const shades = ['#e2d3b7', '#efe5d2', '#d8c6a6', '#e9ddc6'];
  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(c * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }

  ctx.strokeStyle = '#9e8d74';
  ctx.lineWidth = 4;
  for (let r = 0; r <= rows; r++) {
    const y = r * bh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    if (r < rows) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = 0; c <= cols + 1; c++) {
        const x = c * bw + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + bh);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  limestoneCache.set(key, tex);
  return tex;
}

const rampartTileCache = new Map<string, THREE.CanvasTexture>();
function createRampartTileTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const key = `${repeatX}_${repeatY}`;
  const cached = rampartTileCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ebdcb8';
  ctx.fillRect(0, 0, 512, 512);

  const rand = mulberry32(14532);
  const shades = ['#e7d6af', '#efe2c3', '#e2cfa4', '#ebdcb8'];
  const grid = 4;
  const size = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(c * size + 3, r * size + 3, size - 6, size - 6);
    }
  }

  ctx.strokeStyle = '#a49276';
  ctx.lineWidth = 4;
  for (let i = 0; i <= grid; i++) {
    const p = i * size;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  rampartTileCache.set(key, tex);
  return tex;
}

function createFortressRampart(width: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const stoneTex = createFortressLimestoneTexture(width / 3.2, height / 2.2);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 });
  const trimMat = new THREE.MeshToonMaterial({ color: 0xd6c4a4 });

  // Main fortress stone body
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, 5.4), stoneMat);
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  addEdgeLines(body, 28, 0x5c4f3d);
  g.add(body);

  // Horizontal outer stone cornice molding below crenellations
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.38, 0.36), trimMat);
  cornice.position.set(0, height - 0.55, -2.85);
  addEdgeLines(cornice, 28, 0x5c4f3d);
  g.add(cornice);

  // Tiled stone rampart walkway floor
  const tileTex = createRampartTileTexture(width / 1.1, 4.2);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.24, 4.6),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.88 })
  );
  floor.position.set(0, height + 0.02, 0);
  floor.receiveShadow = true;
  g.add(floor);

  // Chunky stepped outer limestone merlons along z = -2.35
  const merlonMat = new THREE.MeshStandardMaterial({
    map: createFortressLimestoneTexture(1.1, 0.9),
    roughness: 0.85,
  });
  const step = 2.65;
  const merlonCount = Math.floor(width / step);
  for (let i = 0; i < merlonCount; i++) {
    const mx = -width * 0.5 + 1.32 + i * step;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 0.78), merlonMat);
    merlon.position.set(mx, height + 0.78, -2.35);
    merlon.castShadow = true;
    addEdgeLines(merlon, 28, 0x5c4f3d);
    g.add(merlon);
  }

  // Rear inner parapet wall along z = +2.35
  const rearParapet = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.95, 0.72),
    new THREE.MeshStandardMaterial({ map: createFortressLimestoneTexture(width / 3.2, 0.6), roughness: 0.85 })
  );
  rearParapet.position.set(0, height + 0.52, 2.35);
  rearParapet.castShadow = true;
  addEdgeLines(rearParapet, 28, 0x5c4f3d);
  g.add(rearParapet);

  // Left-side Byzantine fortress watchtower / timber pavilion + hanging lantern
  const pavX = -width * 0.24;
  const pavZ = 0.4;
  const colMat = new THREE.MeshToonMaterial({ color: 0x9e2018 });
  for (const [cx, cz] of [
    [-2.4, -1.6],
    [2.4, -1.6],
    [-2.4, 1.6],
    [2.4, 1.6],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 4.0, 8), colMat);
    col.position.set(pavX + cx, height + 2.0, pavZ + cz);
    col.castShadow = true;
    addInkOutline(col, 1.04);
    g.add(col);
  }
  const eaves = new THREE.Mesh(
    new THREE.ConeGeometry(4.3, 1.8, 4),
    new THREE.MeshToonMaterial({ color: 0xb53024 })
  );
  eaves.rotation.y = Math.PI * 0.25;
  eaves.position.set(pavX, height + 4.7, pavZ);
  eaves.castShadow = true;
  addEdgeLines(eaves, 28, 0x45120d);
  g.add(eaves);

  const lanternCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6),
    new THREE.MeshToonMaterial({ color: 0x2b1d14 })
  );
  lanternCord.position.set(pavX + 2.2, height + 3.45, pavZ - 1.5);
  g.add(lanternCord);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xff5a22,
      emissive: 0xff4510,
      emissiveIntensity: 0.65,
      roughness: 0.4,
    })
  );
  lantern.position.set(pavX + 2.2, height + 2.75, pavZ - 1.5);
  addInkOutline(lantern, 1.04);
  g.add(lantern);

  // Fortress walkway props: bronze signal drum/cauldron + supply barrels
  const cauldron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.58, 1.05, 14),
    new THREE.MeshToonMaterial({ color: 0x5c2b1e })
  );
  cauldron.position.set(1.4, height + 0.62, -0.75);
  cauldron.castShadow = true;
  addInkOutline(cauldron, 1.04);
  g.add(cauldron);

  const barrelMat = new THREE.MeshToonMaterial({ color: 0x7d4e26 });
  for (const [bx, bz] of [
    [-4.2, 1.2],
    [-3.1, 1.35],
    [4.6, 1.2],
  ]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.85, 10), barrelMat);
    barrel.position.set(bx, height + 0.52, bz);
    addInkOutline(barrel, 1.04);
    g.add(barrel);
  }

  // Two blue-gold Byzantine banners hanging down the outer stone face
  const bannerBlueMat = new THREE.MeshToonMaterial({ color: 0x1e4a8a, side: THREE.DoubleSide });
  const bannerGoldMat = new THREE.MeshToonMaterial({ color: 0xf0be42, side: THREE.DoubleSide });
  for (const bx of [-7.5, 7.5]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6),
      new THREE.MeshToonMaterial({ color: 0x4b2f17 })
    );
    pole.rotation.z = Math.PI * 0.5;
    pole.position.set(bx, height - 1.15, -2.76);
    g.add(pole);

    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.1), bannerBlueMat);
    cloth.position.set(bx, height - 2.75, -2.76);
    g.add(cloth);

    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), bannerGoldMat);
    emblem.position.set(bx, height - 2.5, -2.78);
    g.add(emblem);
  }

  // Lush sunlit green courtyard meadow + stone roofs behind the fortress (z > 3.2)
  const meadow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 44, 1.4, 52),
    new THREE.MeshToonMaterial({ color: 0x66a336 })
  );
  meadow.position.set(0, -0.4, 29.0);
  meadow.receiveShadow = true;
  g.add(meadow);

  const roofColors = [0xd8c3a5, 0xc9b18f, 0xe2cfb4];
  const roofCapColors = [0xb35237, 0x9b442d, 0xc26345];
  for (let i = 0; i < 6; i++) {
    const rx = -18 + i * 7.4;
    const rz = 12 + (i % 2) * 8;
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.4, 3.2),
      new THREE.MeshToonMaterial({ color: roofColors[i % roofColors.length] })
    );
    house.position.set(rx, 1.5, rz);
    addEdgeLines(house, 28, 0x4c3f2e);
    g.add(house);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 1.4, 4),
      new THREE.MeshToonMaterial({ color: roofCapColors[i % roofCapColors.length] })
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(rx, 3.4, rz);
    g.add(roof);
  }

  return g;
}

function createPineTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 1.5 * scale, 7),
    new THREE.MeshToonMaterial({ color: 0x51341d })
  );
  trunk.position.y = 0.75 * scale;
  g.add(trunk);

  const leafMat = new THREE.MeshToonMaterial({ color: 0x2c5c30 });
  const tiers = [
    { y: 1.8 * scale, r: 1.25 * scale, h: 1.7 * scale },
    { y: 2.8 * scale, r: 0.95 * scale, h: 1.45 * scale },
    { y: 3.65 * scale, r: 0.62 * scale, h: 1.2 * scale },
  ];
  for (const tier of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), leafMat);
    cone.position.y = tier.y;
    cone.castShadow = true;
    addInkOutline(cone, 1.03);
    g.add(cone);
  }
  return g;
}

// ============================================================================
// SCENE 1 (0.0s -> 24.2s): Malam 21 April 1453 — Konvoi Obor, Genderang, Layar Malam
// ============================================================================
export function createCh5NightConvoyScene(): Ch5SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c1324, 0.011);
  addSky(scene, 'twilight');

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xf4ecd0 })
  );
  moon.position.set(-48, 42, -95);
  scene.add(moon);

  const hemi = new THREE.HemisphereLight(0x88aae0, 0x3b2c20, 1.5);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(0xb2cef8, 1.25);
  moonDir.position.set(-28, 36, -30);
  moonDir.castShadow = true;
  scene.add(moonDir);

  const torchFill = new THREE.PointLight(0xff9b42, 10.5, 58, 1.0);
  torchFill.position.set(6, 9, 10);
  scene.add(torchFill);

  const torchLeft = new THREE.PointLight(0xff842b, 9.5, 54, 1.0);
  torchLeft.position.set(-7, 7, 4);
  scene.add(torchLeft);

  const torchHigh = new THREE.PointLight(0xffa95c, 7.5, 68, 1.0);
  torchHigh.position.set(0, 15, 0);
  scene.add(torchHigh);

  const sailWarm = new THREE.PointLight(0xffb86b, 6.5, 45, 1.0);
  sailWarm.position.set(4, 12, 8);
  scene.add(sailWarm);

  const hillSlope = new THREE.Group();
  hillSlope.rotation.x = -0.16; // ascending toward -Z
  scene.add(hillSlope);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x1e2c1d, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  hillSlope.add(ground);

  // Central dirt/timber corridor between the 2 parallel ship rails
  const corridor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 130),
    new THREE.MeshStandardMaterial({ color: 0x2b2219, roughness: 0.95 })
  );
  corridor.rotation.x = -Math.PI * 0.5;
  corridor.position.y = 0.02;
  corridor.receiveShadow = true;
  hillSlope.add(corridor);

  const plankTex = createWoodPlankTexture('#8c5e31', '#4d3015', 1, 18);
  for (const laneX of [-4.3, 4.3]) {
    const laneTrack = createGreasedTrack(115, plankTex);
    laneTrack.position.x = laneX;
    hillSlope.add(laneTrack);
  }

  // Outer flank pine forest kept cleanly outside |x| > 11.5
  const rand = mulberry32(4531);
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (12.2 + rand() * 16);
    const tz = -48 + rand() * 96;
    const pine = createPineTree(0.95 + rand() * 0.5);
    pine.position.set(tx, 0, tz);
    hillSlope.add(pine);
  }

  // 24 Blazing Torches along both flanks (x = ±9.2) and center divider (x = 0)
  // 10 CampfireSystem particle torches near hero stretch + 14 lightweight glowing flame posts
  const torches: CampfireSystem[] = [];
  const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 2.3, 7);
  const postMat = new THREE.MeshToonMaterial({ color: 0x3b2412 });
  const flameConeGeo = new THREE.ConeGeometry(0.28, 0.72, 7);
  const flameConeMat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
  const flameTipGeo = new THREE.SphereGeometry(0.22, 7, 6);
  const flameTipMat = new THREE.MeshBasicMaterial({ color: 0xffe28a });
  const lightFlames: THREE.Mesh[] = [];

  const torchCoords: [number, number, boolean][] = [];
  for (let i = 0; i < 8; i++) {
    const tz = -30 + i * 9.2;
    torchCoords.push([-9.2, tz, i >= 2 && i <= 4]);
    torchCoords.push([9.2, tz, i >= 2 && i <= 4]);
    torchCoords.push([0, tz + 4.5, i >= 2 && i <= 5]);
  }
  torchCoords.forEach(([x, z, useParticle], idx) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, 1.15, z);
    hillSlope.add(post);

    if (useParticle && torches.length < 10) {
      const fire = new CampfireSystem(900 + idx * 31);
      fire.root.scale.setScalar(0.62);
      fire.root.position.set(x, 2.25, z);
      hillSlope.add(fire.root);
      torches.push(fire);
    } else {
      const cone = new THREE.Mesh(flameConeGeo, flameConeMat);
      cone.position.set(x, 2.55, z);
      hillSlope.add(cone);
      const tip = new THREE.Mesh(flameTipGeo, flameTipMat);
      tip.position.set(x, 2.35, z);
      hillSlope.add(tip);
      lightFlames.push(cone);
    }
  });

  // Dense 2-Lane Convoy Group moving uphill smoothly
  const convoyGroup = new THREE.Group();
  hillSlope.add(convoyGroup);

  const heroShips: { root: THREE.Group; baseZ: number }[] = [];
  const shipSpecs: { x: number; z: number; scale: number; sails: boolean }[] = [
    // Left lane (4 ships)
    { x: -4.3, z: -24, scale: 0.94, sails: true },
    { x: -4.3, z: -7, scale: 0.98, sails: true },
    { x: -4.3, z: 10, scale: 1.0, sails: true },
    { x: -4.3, z: 27, scale: 0.94, sails: false },
    // Right lane (4 ships)
    { x: 4.3, z: -16, scale: 0.96, sails: true },
    { x: 4.3, z: 1, scale: 1.0, sails: true },
    { x: 4.3, z: 18, scale: 0.96, sails: false },
    { x: 4.3, z: 35, scale: 0.92, sails: true },
  ];
  const cradleGeo = new THREE.BoxGeometry(3.6, 0.45, 7.2);
  const cradleMat = new THREE.MeshToonMaterial({ color: 0x5c3818 });
  for (const spec of shipSpecs) {
    const cradle = new THREE.Mesh(cradleGeo, cradleMat);
    cradle.position.set(spec.x, 0.72, spec.z);
    addEdgeLines(cradle, 28, 0x261709);
    convoyGroup.add(cradle);

    const ship = createWarship({
      faction: 'ottoman',
      length: 9.8 * spec.scale,
      width: 3.0 * spec.scale,
      withSails: spec.sails,
      withCrew: false,
      oarCountPerSide: 0,
    });
    ship.root.position.set(spec.x, 1.15, spec.z);
    ship.root.rotation.y = Math.PI / 2; // hull bow is +X natively; turn it to point uphill (-Z)
    convoyGroup.add(ship.root);
    heroShips.push({ root: ship.root, baseZ: spec.z });
  }

  // 32 Ottoman Pullers in double columns ahead of ships + flank pushers along hulls
  const pullers: BeanCharacter[] = [];
  const pullCoords: [number, number][] = [];
  for (const [laneX, anchorZ] of [
    [-4.3, 3.2],
    [-4.3, -13.8],
    [4.3, -5.8],
    [4.3, 11.2],
  ] as [number, number][]) {
    for (let row = 0; row < 3; row++) {
      pullCoords.push([laneX - 1.6, anchorZ - row * 1.45]);
      pullCoords.push([laneX + 1.6, anchorZ - row * 1.45]);
    }
    // 2 flank hull pushers beside each hero ship
    pullCoords.push([laneX - 2.3, anchorZ + 5.2]);
    pullCoords.push([laneX + 2.3, anchorZ + 5.2]);
  }
  for (const [px, pz] of pullCoords) {
    const p = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
    p.root.position.set(px, 0.28, pz);
    p.root.rotation.y = Math.PI;
    convoyGroup.add(p.root);
    pullers.push(p);
  }

  // 8 Stylized Oxen (2 pairs ahead of the front two ships on each lane)
  const oxen: { root: THREE.Group; legs: THREE.Group[] }[] = [];
  const oxCoords: [number, number][] = [
    [-4.3 - 1.05, 1.5],
    [-4.3 + 1.05, 1.5],
    [-4.3 - 1.05, -15.5],
    [-4.3 + 1.05, -15.5],
    [4.3 - 1.05, -7.5],
    [4.3 + 1.05, -7.5],
    [4.3 - 1.05, 9.5],
    [4.3 + 1.05, 9.5],
  ];
  const ropeMat = new THREE.MeshToonMaterial({ color: 0xc29e67 });
  const ropeGeo = new THREE.CylinderGeometry(0.05, 0.05, 7.6, 6);
  for (const [oxX, oxZ] of oxCoords) {
    const ox = createStylizedOx();
    ox.root.position.set(oxX, 0, oxZ);
    ox.root.rotation.y = Math.PI;
    convoyGroup.add(ox.root);
    oxen.push(ox);

    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.rotation.x = Math.PI * 0.5;
    rope.position.set(oxX, 1.1, oxZ + 3.6);
    convoyGroup.add(rope);
  }

  // 6 Mehter Drummers lined along center divider (x = 0) & outer flanks (x = ±8.5)
  const drummers: { bean: BeanCharacter; stickR: THREE.Mesh; drum: THREE.Mesh; side: number }[] = [];
  const drummerDefs: [number, number, number][] = [
    [0, -4.5, 1],
    [0, 5.5, -1],
    [0, 15.5, 1],
    [-8.5, 2.0, -1],
    [8.5, 4.0, 1],
    [-8.5, 14.0, -1],
  ];
  const drumGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.62, 12);
  const drumBodyMat = new THREE.MeshToonMaterial({ color: 0x9b2820 });
  const drumHeadGeo = new THREE.CircleGeometry(0.5, 12);
  const drumHeadMat = new THREE.MeshToonMaterial({ color: 0xf4e3bd });
  const stickGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.6, 6);
  const stickMat = new THREE.MeshToonMaterial({ color: 0xe6c789 });

  for (const [dx, dz, side] of drummerDefs) {
    const bean = new BeanCharacter({
      armor: 'ottomanRed',
      headgear: 'turban',
      expression: 'focused',
    });
    bean.root.position.set(dx, 0.15, dz);
    bean.root.rotation.y = side < 0 ? Math.PI * 0.35 : -Math.PI * 0.35;
    convoyGroup.add(bean.root);

    const drum = new THREE.Mesh(drumGeo, drumBodyMat);
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(dx + (side < 0 ? 0.55 : -0.55), 1.42, dz + 0.15);
    addInkOutline(drum, 1.05);
    convoyGroup.add(drum);

    const drumHead = new THREE.Mesh(drumHeadGeo, drumHeadMat);
    drumHead.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    drumHead.position.set(drum.position.x + (side < 0 ? 0.32 : -0.32), 1.42, dz + 0.15);
    convoyGroup.add(drumHead);

    const stickR = new THREE.Mesh(stickGeo, stickMat);
    stickR.position.set(drum.position.x + (side < 0 ? -0.15 : 0.15), 1.68, dz + 0.15);
    convoyGroup.add(stickR);

    drummers.push({ bean, stickR, drum, side });
  }

  // Night Wind Streaks sweeping into sails across both lanes
  const windStreaks: { mesh: THREE.Mesh; baseX: number; baseY: number; speed: number; phase: number }[] = [];
  const windMat = new THREE.MeshBasicMaterial({
    color: 0xd4e8ff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 18; i++) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.2 + (i % 3) * 1.4), windMat);
    const bx = -7.5 + rand() * 15.0;
    const by = 4.5 + rand() * 5.6;
    streak.position.set(bx, by, -18 + rand() * 44);
    convoyGroup.add(streak);
    windStreaks.push({ mesh: streak, baseX: bx, baseY: by, speed: 9.5 + (i % 4) * 2.4, phase: i * 0.85 });
  }

  return {
    scene,
    update(t, camera) {
      const convoyZ = 4.0 - t * 0.55;
      convoyGroup.position.z = convoyZ;
      torchFill.position.z = convoyZ + 6.5;
      torchFill.intensity = 10.0 + Math.sin(t * 14) * 0.9;
      torchLeft.position.z = convoyZ + 1.5;
      torchLeft.intensity = 9.0 + Math.cos(t * 11) * 0.8;
      torchHigh.position.z = convoyZ + 2.0;
      sailWarm.position.z = convoyZ + 6.0;

      for (const f of torches) {
        f.update(t, 0.35);
      }
      for (let i = 0; i < lightFlames.length; i++) {
        lightFlames[i].scale.y = 0.9 + Math.sin(t * 15 + i * 1.7) * 0.22;
      }

      // Gentle pitch roll on greased rails
      for (let i = 0; i < heroShips.length; i++) {
        heroShips[i].root.rotation.z = Math.sin(t * 2.4 + i) * 0.025;
      }

      // Pullers leaning hard forward
      for (let i = 0; i < pullers.length; i++) {
        pullers[i].setWorkCarry(t * 1.35 + i * 0.35, 1.15);
        pullers[i].bodyGroup.rotation.x = 0.24;
      }

      // Oxen steady walk
      for (let i = 0; i < oxen.length; i++) {
        const ox = oxen[i];
        ox.legs.forEach((leg, li) => {
          leg.rotation.x = Math.sin(t * 4.5 + i + li * Math.PI * 0.5) * 0.32;
        });
      }

      // Mehter drummers hitting rhythmic beat
      for (let i = 0; i < drummers.length; i++) {
        const d = drummers[i];
        const beat = Math.abs(Math.sin(t * 7.2 + i * 0.4));
        d.bean.setIdle(t, i);
        d.bean.rightShoulder.rotation.x = -1.1 + beat * 0.75;
        d.bean.leftShoulder.rotation.x = -0.85 + (1 - beat) * 0.55;
        d.stickR.rotation.z = d.side * (-0.35 + beat * 0.6);
        d.drum.scale.setScalar(1 + (beat > 0.88 ? 0.06 : 0));
      }

      // Night wind streaks racing forward into billowing sails
      for (const ws of windStreaks) {
        const z = ((ws.phase * 5 - t * ws.speed) % 42 + 42) % 42 - 18;
        ws.mesh.position.set(ws.baseX + Math.sin(t * 3 + ws.phase) * 0.35, ws.baseY, z);
      }

      // 4 High-Angle Aerial / Wide Convoy Camera Beats matching 0..24.2s narration
      if (t < 7.1) {
        // Beat 1A: Sweeping high aerial wide shot across packed 2-lane hillside convoy
        const u = t / 7.1;
        camera.position.set(22 - u * 5, 20.5 - u * 2.0, convoyZ + 25 - u * 5);
        camera.lookAt(0, 2.2, convoyZ + 2);
      } else if (t < 12.5) {
        // Beat 1B: Elevated wide shot from above showing torches, Mehter drummers, oxen, 32 pullers & 8 dense ships!
        const u = (t - 7.1) / 5.4;
        camera.position.set(-16.5 + u * 4.5, 16.5 - u * 1.2, convoyZ + 21 - u * 3.5);
        camera.lookAt(0, 2.0, convoyZ + 2);
      } else if (t < 19.1) {
        // Beat 1C: Elevated 3/4 tracking glide down the greased timber rails
        const u = (t - 12.5) / 6.6;
        camera.position.set(13.0, 9.2 + Math.sin(u * Math.PI) * 0.8, convoyZ + 12 - u * 10);
        camera.lookAt(0, 1.8, convoyZ - 2 - u * 6);
      } else {
        // Beat 1D: Elevated crane sweep catching billowing crimson sails across both lanes + night wind streaks
        const u = Math.min(1, (t - 19.1) / 5.1);
        const ease = 1 - Math.pow(1 - u, 3);
        camera.position.set(14.5 - ease * 4.5, 9.5 + ease * 4.5, convoyZ + 18.5 - ease * 4.0);
        camera.lookAt(0, 4.2 + ease * 0.6, convoyZ + 1.0);
      }
    },
  };
}

// ============================================================================
// SCENE 2 (24.2s -> 46.5s, local 0..22.3s): Fajar 22 April 1453 — Penjaga Mengucek Mata -> 70 Kapal Turun Bukit
// ============================================================================
export function createCh5DawnRevealScene(): Ch5SceneController {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xead2a8, 0.022);
  scene.fog = fog;
  addSky(scene, 'sunset');

  const hemi = new THREE.HemisphereLight(0xffdfb0, 0x56483b, 1.15);
  scene.add(hemi);

  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xffdf7a })
  );
  sunOrb.position.set(42, 4, -125);
  scene.add(sunOrb);

  const sunLight = new THREE.DirectionalLight(0xffcb80, 1.5);
  sunLight.position.set(36, 18, -70);
  sunLight.castShadow = true;
  scene.add(sunLight);

  const hillSunRim = new THREE.DirectionalLight(0xffdfa8, 1.15);
  hillSunRim.position.set(-28, 26, 28);
  scene.add(hillSunRim);

  const waterNormal = createWaterNormalTexture();
  const water = createOceanWater(0x1f5578, waterNormal);
  water.mesh.position.y = 0;
  scene.add(water.mesh);

  // Foreground North Byzantine Fortress Rampart (z = +26) styled after Setau Kita reference
  const battlement = createFortressRampart(46, 7.2);
  battlement.position.set(0, 0, 26);
  scene.add(battlement);

  // Distant Green Galata Hill across the Golden Horn (z = -46 at crest y=22 sloping smoothly down to z = -14 at shore y=0)
  const ySlope = (z: number) => Math.max(0, ((-14 - z) / 32) * 22);
  const slopeGroup = new THREE.Group();
  slopeGroup.position.set(0, 11.0, -30);
  slopeGroup.rotation.x = Math.atan2(22, 32); // +0.602 rad tilts +Z end down toward water
  scene.add(slopeGroup);

  const hillSlopeSurface = new THREE.Mesh(
    new THREE.BoxGeometry(92, 2.2, 42),
    new THREE.MeshToonMaterial({ color: 0x4b7d39 })
  );
  hillSlopeSurface.position.y = -1.1;
  hillSlopeSurface.receiveShadow = true;
  slopeGroup.add(hillSlopeSurface);

  // Dark mountain crest ridge silhouette behind the slope crest
  const crestRidge = new THREE.Mesh(
    new THREE.BoxGeometry(96, 26, 16),
    new THREE.MeshToonMaterial({ color: 0x39622b })
  );
  crestRidge.position.set(0, 12.5, -52);
  scene.add(crestRidge);

  const plankTex = createWoodPlankTexture('#8c5e31', '#4d3015', 1, 10);
  for (const trackX of [-11, 0, 11]) {
    const hillTrack = createGreasedTrack(36, plankTex);
    hillTrack.position.set(trackX, 0.05, 0);
    slopeGroup.add(hillTrack);
  }

  // Pines on Galata Hill flanks outside the ship lanes
  const rand = mulberry32(4532);
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (16 + rand() * 18);
    const pz = -43 + rand() * 25;
    const tree = createPineTree(1.0 + rand() * 0.45);
    tree.position.set(px, ySlope(pz), pz);
    scene.add(tree);
  }

  // 7 Full Ottoman Warships clearly descending the visible green slope on rails!
  const hillShips: { root: THREE.Group; baseX: number; baseY: number; baseZ: number }[] = [];
  const fleetLayout: [number, number, number, number][] = [
    [0, -24, 1.15, 0.34],
    [-11, -27, 1.08, 0.3],
    [11, -26, 1.08, -0.3],
    [-11, -36, 1.0, 0.28],
    [11, -35, 1.0, -0.28],
    [0, -34, 1.04, 0.25],
    [0, -42, 0.96, -0.25],
  ];
  for (const [sx, sz, sc, yaw] of fleetLayout) {
    const sy = ySlope(sz) + 0.9;
    const ship = createWarship({
      faction: 'ottoman',
      length: 9.2 * sc,
      width: 3.0 * sc,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 0,
    });
    // hull bow is +X natively: yaw it to +Z (downhill), then pitch the wrapper nose-down along the slope
    const pitch = new THREE.Group();
    pitch.position.set(sx, sy, sz);
    pitch.rotation.x = 0.56;
    ship.root.rotation.y = -Math.PI / 2 + yaw;
    pitch.add(ship.root);
    scene.add(pitch);
    hillShips.push({ root: pitch, baseX: sx, baseY: sy, baseZ: sz });
  }

  // 5 Byzantine Guards atop the tiled Fortress Walkway (y = 7.36, z = 26.2) with wooden spears
  const guards: BeanCharacter[] = [];
  const spearShaftGeo = new THREE.CylinderGeometry(0.04, 0.045, 3.2, 6);
  const spearShaftMat = new THREE.MeshToonMaterial({ color: 0x6b4523 });
  const spearTipGeo = new THREE.ConeGeometry(0.11, 0.42, 6);
  const spearTipMat = new THREE.MeshStandardMaterial({ color: 0xd6dee6, metalness: 0.7, roughness: 0.3 });

  for (const [idx, gx] of [-5.8, -2.8, 0.2, 3.2, 6.2].entries()) {
    const g = new BeanCharacter({
      armor: 'byzantineBlue',
      headgear: 'byzantineHelmet',
      expression: 'worried',
    });
    g.root.position.set(gx, 7.36, 26.2);
    g.root.rotation.y = Math.PI; // looking North toward -Z (Galata Hill)
    scene.add(g.root);
    guards.push(g);

    if (idx % 2 === 0) {
      const shaft = new THREE.Mesh(spearShaftGeo, spearShaftMat);
      shaft.position.set(gx + 0.65, 8.95, 25.95);
      shaft.rotation.z = -0.06;
      scene.add(shaft);
      const tip = new THREE.Mesh(spearTipGeo, spearTipMat);
      tip.position.set(gx + 0.75, 10.65, 25.95);
      tip.rotation.z = -0.06;
      scene.add(tip);
    }
  }

  return {
    scene,
    update(t, camera) {
      water.update(t);

      // Rising golden dawn sun & clearing fog
      const dawnU = Math.min(1, t / 18);
      sunOrb.position.y = 3.5 + dawnU * 14;
      fog.density = 0.022 - Math.min(1, Math.max(0, (t - 4) / 15)) * 0.016;

      // Ships sliding cleanly down the green slope into the bay
      const slideU = Math.min(1, Math.max(0, (t - 6) / 16));
      for (let i = 0; i < hillShips.length; i++) {
        const hs = hillShips[i];
        hs.root.position.y = hs.baseY - slideU * 4.4 + Math.sin(t * 2 + i) * 0.08;
        hs.root.position.z = hs.baseZ + slideU * 6.4;
      }

      // Guard acting beats:
      // 0..10.2s: squinting / confused
      // 10.2..16.0s: rubbing eyes (raised arms near face!)
      // 16.0..22.3s: shockTinyPupil + full panic waving!
      for (let i = 0; i < guards.length; i++) {
        const g = guards[i];
        if (t < 10.2) {
          g.setExpression('worried');
          g.setIdle(t, i * 0.8);
        } else if (t < 16.0) {
          g.setExpression(t < 13.5 ? 'worried' : 'awkwardTeeth');
          g.setIdle(t, i);
          const rub = Math.sin((t - 10.2) * 8 + i) * 0.25;
          g.leftShoulder.rotation.set(-2.05, 0, -0.35 + rub);
          g.rightShoulder.rotation.set(-2.05, 0, 0.35 - rub);
          g.leftElbow.rotation.x = -1.1;
          g.rightElbow.rotation.x = -1.1;
          g.headGroup.rotation.y = Math.sin((t - 10.2) * 3.5 + i) * 0.14;
        } else {
          g.setExpression('shockTinyPupil');
          g.setPanic(t, i * 1.1);
        }
      }

      // Camera choreography matching 0..22.3s narration:
      if (t < 10.2) {
        // Beat 2A (24.2..34.4s): Golden misty dawn panorama sweeping toward Golden Horn & silhouette ships
        const u = t / 10.2;
        camera.position.set(-14 + u * 8, 12.5 - u * 1.5, 36 - u * 4);
        camera.lookAt(0, 10, -28);
      } else if (t < 16.0) {
        // Beat 2B (34.4..40.2s): High-angle 3/4 fortress shot matching Setau Kita reference (outer wall, merlons, tiled walkway, pavilion, green ground behind)
        const u = (t - 10.2) / 5.8;
        camera.position.set(7.8 - u * 2.2, 13.8 - u * 0.6, 18.6 + u * 0.5);
        camera.lookAt(-0.6, 8.2, 26.2);
      } else {
        // Beat 2C (40.2..46.5s): Over-the-shoulder past panicked guards revealing 7 bold crimson Ottoman ships descending Galata Hill!
        const u = Math.min(1, (t - 16.0) / 6.3);
        const ease = 1 - Math.pow(1 - u, 2.5);
        camera.position.set(1.2 + ease * 1.4, 11.4 + ease * 0.5, 32.2 - ease * 1.8);
        camera.lookAt(0, 7.6, -18);
      }
    },
  };
}

// ============================================================================
// SCENE 3 (46.5s -> 55.8s, local 0..9.3s): 70 Kapal Meluncur Masuk Air di Belakang Rantai Raksasa
// ============================================================================
export function createCh5WaterSplashScene(): Ch5SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd5e4ef, 0.008);
  addSky(scene, 'sunset');

  const hemi = new THREE.HemisphereLight(0xfff0d4, 0x3b4d5e, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe1a8, 1.45);
  sun.position.set(30, 38, 22);
  sun.castShadow = true;
  scene.add(sun);

  const waterNormal = createWaterNormalTexture();
  const water = createOceanWater(0x1f628e, waterNormal);
  scene.add(water.mesh);

  // Sloped shore ramp leading into the bay
  const shoreGroup = new THREE.Group();
  shoreGroup.position.set(-14, 4.2, 0);
  shoreGroup.rotation.z = -0.34;
  scene.add(shoreGroup);

  const shoreSlope = new THREE.Mesh(
    new THREE.BoxGeometry(26, 2, 26),
    new THREE.MeshToonMaterial({ color: 0x456f36 })
  );
  shoreSlope.position.y = -1;
  shoreSlope.receiveShadow = true;
  shoreGroup.add(shoreSlope);

  const plankTex = createWoodPlankTexture('#8c5e31', '#4d3015', 1, 10);
  const rampTrack = createGreasedTrack(24, plankTex);
  rampTrack.rotation.y = Math.PI * 0.5;
  shoreGroup.add(rampTrack);

  // Hero Ottoman ship plunging into water along X axis (-18 -> +2)
  const heroShip = createWarship({
    faction: 'ottoman',
    length: 11.0,
    width: 3.3,
    withSails: true,
    withCrew: true,
    oarCountPerSide: 5,
  });
  heroShip.root.rotation.y = 0; // hull bow is +X natively, matching the slide direction
  scene.add(heroShip.root);

  // 4 Ottoman ships already floating in formation behind the chain (kept behind right-foreground sightline)
  const floatingFleet: { root: THREE.Group; baseX: number; baseY: number; baseZ: number }[] = [];
  const fleetCoords: [number, number][] = [
    [6, -9.5],
    [13, -6.5],
    [1.5, -14.5],
    [-4.5, -15.5],
  ];
  for (const [fx, fz] of fleetCoords) {
    const s = createWarship({
      faction: 'ottoman',
      length: 9.0,
      width: 2.8,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 4,
    });
    s.root.rotation.y = 0.3;
    s.root.position.set(fx, 0.15, fz);
    scene.add(s.root);
    floatingFleet.push({ root: s.root, baseX: fx, baseY: 0.15, baseZ: fz });
  }

  // Famous 300m Iron Chain spanning across the mouth at x = +20 (now bypassed!)
  const towerMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(3, 5),
    roughness: 0.85,
  });
  for (const tz of [-20, 20]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 9.5, 12), towerMat);
    tower.position.set(20, 4.75, tz);
    addInkOutline(tower, 1.03);
    scene.add(tower);
  }
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.72, roughness: 0.4 });
  for (let i = 0; i < 22; i++) {
    const cz = -18 + i * 1.72;
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 8, 12), chainMat);
    link.position.set(20, 1.05 - Math.sin((i / 21) * Math.PI) * 0.45, cz);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI * 0.5;
    scene.add(link);
  }
  for (const bz of [-11, 0, 11]) {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10),
      new THREE.MeshToonMaterial({ color: 0x734a24 })
    );
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(20, 0.45, bz);
    addInkOutline(barrel, 1.05);
    scene.add(barrel);
  }

  // Splash Foam Burst (24 spherical foam droplets + 2 expanding shockwave rings)
  const splashGroup = new THREE.Group();
  splashGroup.position.set(-1.5, 0.1, 0);
  scene.add(splashGroup);

  const foamDropData: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
  const foamMat = new THREE.MeshToonMaterial({ color: 0xf4fbff });
  const rand = mulberry32(4533);
  for (let i = 0; i < 24; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.28 + rand() * 0.24, 8, 6), foamMat);
    const angle = (i / 24) * Math.PI * 2;
    const speed = 2.4 + rand() * 3.8;
    splashGroup.add(drop);
    foamDropData.push({
      mesh: drop,
      vx: Math.cos(angle) * speed * 0.75,
      vy: 3.6 + rand() * 3.8,
      vz: Math.sin(angle) * speed,
    });
  }

  const splashRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.35, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.08;
    splashGroup.add(ring);
    splashRings.push(ring);
  }

  return {
    scene,
    update(t, camera) {
      water.update(t);

      // Ship sliding down ramp (0..3.0s) -> splashing into water at t = 3.0s -> bobbing forward
      const impactT = 3.0;
      if (t < impactT) {
        const u = t / impactT;
        const x = -17.5 + u * 16.0;
        const y = Math.max(0.2, 6.2 - u * 6.0);
        heroShip.root.position.set(x, y, 0);
        heroShip.root.rotation.z = -0.33 * (1 - u * 0.35);
      } else {
        const dt = t - impactT;
        heroShip.root.position.set(-1.5 + dt * 1.15, 0.25 + Math.sin(dt * 4.5) * 0.22 * Math.exp(-dt * 0.6), 0);
        heroShip.root.rotation.z = -0.18 * Math.exp(-dt * 1.1) * Math.cos(dt * 4.5);
      }

      // Splash burst starting at t = 2.9s
      const splashAge = t - 2.9;
      splashGroup.visible = splashAge >= 0 && splashAge < 3.4;
      if (splashGroup.visible) {
        for (const fd of foamDropData) {
          const px = fd.vx * splashAge;
          const py = fd.vy * splashAge - 4.9 * splashAge * splashAge;
          const pz = fd.vz * splashAge;
          fd.mesh.position.set(px, Math.max(-0.2, py), pz);
          fd.mesh.scale.setScalar(Math.max(0.15, 1 - splashAge * 0.3));
        }
        splashRings.forEach((ring, ri) => {
          const age = Math.max(0, splashAge - ri * 0.35);
          ring.scale.setScalar(1 + age * 4.5);
          (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.78 - age * 0.45);
        });
      }

      for (let i = 0; i < floatingFleet.length; i++) {
        floatingFleet[i].root.position.y = floatingFleet[i].baseY + Math.sin(t * 2.2 + i) * 0.14;
      }

      // 2 Camera Beats:
      if (t < 5.0) {
        // Beat 3A: Dramatic low waterline angle catching hull crash, foam burst & full sail cleanly below banner!
        const u = t / 5.0;
        camera.position.set(10.5 - u * 2.5, 4.4 + u * 1.0, 15.8 - u * 2.0);
        camera.lookAt(1.5, 1.4, 0);
      } else {
        // Beat 3B: Aerial pull-back showing 5 Ottoman warships inside Golden Horn BEHIND the 300m chain!
        const u = Math.min(1, (t - 5.0) / 4.3);
        const ease = 1 - Math.pow(1 - u, 2.5);
        camera.position.set(6.0 + ease * 15, 4.0 + ease * 14.5, 11.5 + ease * 17);
        camera.lookAt(7.5, 1.5, 0);
      }
    },
  };
}

// ============================================================================
// SCENE 4 (55.8s -> 69.00s, local 0..13.2s): Rantai Besi Tua ❌ & Konstantinopel Terkepung 2 Arah
// ============================================================================
export function createCh5TwoFrontPanicScene(): Ch5SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc7daea, 0.0048);
  addSky(scene, 'sunset');

  const hemi = new THREE.HemisphereLight(0xfff0d4, 0x3b4d5e, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdfb0, 1.45);
  sun.position.set(38, 46, 30);
  sun.castShadow = true;
  scene.add(sun);

  const waterNormal = createWaterNormalTexture();
  const water = createOceanWater(0x1f628e, waterNormal);
  scene.add(water.mesh);

  // Real-shape Constantinople Peninsula (z > 2) & Pera/Galata Shore (z < -18)
  const peninsulaMat = new THREE.MeshToonMaterial({ color: 0x769156 });
  const cityIsland = new THREE.Mesh(new THREE.BoxGeometry(58, 1.8, 30), peninsulaMat);
  cityIsland.position.set(-4, 0.4, 17);
  cityIsland.receiveShadow = true;
  addEdgeLines(cityIsland, 28, 0x3b4d29);
  scene.add(cityIsland);

  const galataShore = new THREE.Mesh(
    new THREE.BoxGeometry(60, 3.2, 18),
    new THREE.MeshToonMaterial({ color: 0x527340 })
  );
  galataShore.position.set(0, 1.1, -27);
  addEdgeLines(galataShore, 28, 0x2f4324);
  scene.add(galataShore);

  // Colossal West Theodosian Wall (x = -30)
  const westBrick = createSandstoneBrickTexture(8, 3);
  const westWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 8.2, 26),
    new THREE.MeshStandardMaterial({ map: westBrick, roughness: 0.85 })
  );
  westWall.position.set(-30, 4.4, 16);
  addEdgeLines(westWall, 28, 0x3b3123);
  scene.add(westWall);

  // Northern Sea Wall facing Golden Horn (z = +2.6)
  const northBrick = createSandstoneBrickTexture(16, 2);
  const northWall = createByzantineBattlement(48, 4.4, northBrick);
  northWall.position.set(-5, 1.1, 2.6);
  scene.add(northWall);

  // 3 Wooden Piers along Northern Sea Wall
  const plankTex = createWoodPlankTexture('#875b30', '#4a2e14', 2, 1);
  for (const px of [-16, -4, 8]) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.35, 3.6),
      new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.85 })
    );
    pier.position.set(px, 0.65, -0.2);
    addEdgeLines(pier, 28, 0x2f1d0d);
    scene.add(pier);
  }

  // Hagia Sophia Landmark inside Constantinople
  const hagiaBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.6, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xd99e77, roughness: 0.8 })
  );
  hagiaBase.position.set(8, 3.4, 14);
  addInkOutline(hagiaBase, 1.02);
  scene.add(hagiaBase);

  const hagiaDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshToonMaterial({ color: 0xc26e4a })
  );
  hagiaDome.position.set(8, 5.7, 14);
  addInkOutline(hagiaDome, 1.03);
  scene.add(hagiaDome);

  // Galata Tower on North Shore
  const galataTower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.65, 8.8, 12),
    new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(3, 5), roughness: 0.85 })
  );
  galataTower.position.set(16, 6.2, -21);
  addInkOutline(galataTower, 1.03);
  scene.add(galataTower);

  const galataCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 3.1, 12),
    new THREE.MeshToonMaterial({ color: 0x3b4858 })
  );
  galataCone.position.set(16, 12.1, -21);
  addInkOutline(galataCone, 1.04);
  scene.add(galataCone);

  // 300m Iron Chain spanning Golden Horn entrance (x = +19, z = 2.6 -> -18)
  const chainGroup = new THREE.Group();
  scene.add(chainGroup);
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x454d59, metalness: 0.72, roughness: 0.4 });
  for (let i = 0; i < 16; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 8, 10), chainMat);
    link.position.set(19, 1.15 - Math.sin((i / 15) * Math.PI) * 0.4, 1.6 - i * 1.3);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI * 0.5;
    chainGroup.add(link);
  }

  // Giant Red 3D ❌ stamping the useless chain!
  const crossGroup = new THREE.Group();
  crossGroup.position.set(19, 4.6, -8.5);
  const crossMat = new THREE.MeshToonMaterial({ color: 0xe3242b });
  for (const ang of [Math.PI * 0.25, -Math.PI * 0.25]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.4, 0.95), crossMat);
    bar.rotation.x = ang;
    addInkOutline(bar, 1.05);
    crossGroup.add(bar);
  }
  scene.add(crossGroup);

  // 6 Ottoman ships dominating INSIDE the Golden Horn!
  const fleetShips: { root: THREE.Group; baseY: number }[] = [];
  const fleetCoords: [number, number][] = [
    [-16, -6.5],
    [-8, -8.0],
    [0, -6.2],
    [7, -8.8],
    [-12, -12.5],
    [4, -13.0],
  ];
  for (const [fx, fz] of fleetCoords) {
    const ship = createWarship({
      faction: 'ottoman',
      length: 6.8,
      width: 2.2,
      withSails: true,
      withCrew: false,
      oarCountPerSide: 3,
    });
    ship.root.position.set(fx, 0.2, fz);
    ship.root.rotation.y = -Math.PI / 2; // bow (+X) turned toward the North Sea Wall (+Z)
    scene.add(ship.root);
    fleetShips.push({ root: ship.root, baseY: 0.2 });
  }

  // West Siege Camp Mainland outside Theodosian West Wall (x = -30 to -60)
  const westMainland = new THREE.Mesh(
    new THREE.BoxGeometry(30, 1.6, 36),
    new THREE.MeshToonMaterial({ color: 0x5c7b41 })
  );
  westMainland.position.set(-45, 0.25, 16);
  westMainland.receiveShadow = true;
  scene.add(westMainland);

  // West Front Ottoman Tents & Siege Camp outside West Wall (x = -38..-44) to emphasize 2-Front squeeze
  const tentMat = new THREE.MeshToonMaterial({ color: 0x9c2424 });
  for (let i = 0; i < 4; i++) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.5, 6), tentMat);
    tent.position.set(-40 - (i % 2) * 3.5, 1.35, 7 + i * 5.2);
    addInkOutline(tent, 1.04);
    scene.add(tent);
  }

  // City houses & cypress clusters inside Constantinople around Hagia Sophia
  const houseColors = [0xd8c3a5, 0xcab08d, 0xdfb995];
  const randCity = mulberry32(4534);
  for (let i = 0; i < 12; i++) {
    const hx = -20 + (i % 4) * 7.5 + randCity() * 2.5;
    const hz = 9.5 + Math.floor(i / 4) * 5.2 + randCity() * 1.5;
    if (Math.abs(hx - 8) < 5 && Math.abs(hz - 14) < 5) continue;
    const hMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.7 + randCity() * 0.9, 2.2),
      new THREE.MeshToonMaterial({ color: houseColors[i % houseColors.length] })
    );
    hMesh.position.set(hx, 2.15, hz);
    addEdgeLines(hMesh, 28, 0x3b2d1d);
    scene.add(hMesh);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 1.0, 4),
      new THREE.MeshToonMaterial({ color: 0xa44b32 })
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(hx, hMesh.position.y + 1.35, hz);
    scene.add(roof);
  }

  // Threat Pressure Glow Arrows at BOTH West Wall & North Wall
  const frontPressureArrows: THREE.Mesh[] = [];
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const arrowDefs: [number, number, number][] = [
    [-35, 3.2, 12],
    [-35, 3.2, 20],
    [-14, 3.2, -2.5],
    [-2, 3.2, -2.5],
    [9, 3.2, -2.5],
  ];
  for (let i = 0; i < arrowDefs.length; i++) {
    const [ax, ay, az] = arrowDefs[i];
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 4), arrowMat);
    arrow.position.set(ax, ay, az);
    if (i < 2) {
      arrow.rotation.z = -Math.PI * 0.5; // West -> East into West Wall
    } else {
      arrow.rotation.x = Math.PI * 0.5; // North -> South into North Sea Wall
    }
    scene.add(arrow);
    frontPressureArrows.push(arrow);
  }

  // 12 Byzantine Defenders sprinting from West Wall (x = -26, z = 14) toward North Sea Wall (x = -12..+8, z = 5.5)
  const runners: {
    bean: BeanCharacter;
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    delay: number;
  }[] = [];
  for (let i = 0; i < 12; i++) {
    const bean = new BeanCharacter({
      armor: 'byzantineBlue',
      headgear: 'byzantineHelmet',
      expression: 'shockTinyPupil',
    });
    const sx = -26 + (i % 3) * 1.8;
    const sz = 11 + Math.floor(i / 3) * 2.4;
    const ex = -16 + i * 2.3;
    const ez = 5.4;
    bean.root.position.set(sx, 1.32, sz);
    scene.add(bean.root);
    runners.push({ bean, startX: sx, startZ: sz, endX: ex, endZ: ez, delay: (i % 4) * 0.35 });
  }

  return {
    scene,
    update(t, camera) {
      water.update(t);

      // Slapping Red ❌ onto the Chain in Beat 4A (0..4.0s)
      const slamU = Math.min(1, t / 0.75);
      const bounce = slamU < 1 ? 1.8 - slamU * 0.8 : 1 + Math.sin(t * 5) * 0.04;
      crossGroup.scale.setScalar(bounce);
      crossGroup.visible = t < 5.5;

      // Ships bobbing threateningly
      for (let i = 0; i < fleetShips.length; i++) {
        fleetShips[i].root.position.y = fleetShips[i].baseY + Math.sin(t * 2.4 + i) * 0.14;
      }

      // Pulsing two-front threat arrows
      const pulse = 0.88 + Math.sin(t * 6.5) * 0.14;
      for (const arr of frontPressureArrows) {
        arr.scale.setScalar(pulse);
      }

      // Panicked Byzantine troops splitting off from West Wall & sprinting to North Wall
      for (let i = 0; i < runners.length; i++) {
        const r = runners[i];
        const moveU = Math.min(1, Math.max(0, (t - 3.8 - r.delay) / 6.2));
        const px = r.startX + (r.endX - r.startX) * moveU;
        const pz = r.startZ + (r.endZ - r.startZ) * moveU;
        r.bean.root.position.set(px, 1.32, pz);

        if (moveU < 0.98) {
          r.bean.root.rotation.y = Math.atan2(r.endX - r.startX, r.endZ - r.startZ);
          r.bean.setWalk(t, 2.4);
          r.bean.leftShoulder.rotation.x = -2.1; // arms flailing in panic while running
          r.bean.rightShoulder.rotation.x = -2.1;
        } else {
          r.bean.root.rotation.y = Math.PI;
          r.bean.setPanic(t, i);
        }
      }

      // 2 Camera Beats:
      if (t < 4.0) {
        // Beat 4A (55.8..59.8s): Close aerial on 300m Chain stamped ❌ with Ottoman fleet gliding behind it
        const u = t / 4.0;
        camera.position.set(27 - u * 4, 9.5 + u * 2.5, -2.0 + u * 6.5);
        camera.lookAt(13, 2.4, -8.5);
      } else {
        // Beat 4B (59.8..69.00s): Elevated wide two-front aerial framing West Siege Camp + North Fleet + Chain cleanly BELOW banner!
        const u = Math.min(1, (t - 4.0) / 9.2);
        const ease = 1 - Math.pow(1 - u, 2.2);
        camera.position.set(10 - ease * 20, 34 + ease * 6, 36 + ease * 8);
        camera.lookAt(-12, -2.5, -1.0);
      }
    },
  };
}
