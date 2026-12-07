import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import {
  createSandstoneBrickTexture,
  createSkyTexture,
  createSoftParticleTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
} from './textures';
import {
  createCarpetTexture,
  createCourtyardTileTexture,
  createDesertDaySkyTexture,
  createExtrudeSandstoneTexture,
  createLatticeWindowTexture,
  createMaharDistancePillSprite,
  createMesopotamiaGroundTexture,
  createOasisGardenTexture,
  createPhoneScreenTexture,
  createRoadmapCardTexture,
  createScrollTextTexture,
  createWallBannerTexture,
  getSatelliteMapTexture,
} from './extraTextures';
import { createOceanWater } from './ships';

export interface SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number) => void;
}

function addSkyDome(scene: THREE.Scene, mood: 'twilight' | 'sunset') {
  const skyTex = createSkyTexture(mood);
  const skyGeo = new THREE.SphereGeometry(280, 40, 24);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

function springOut(t: number, start: number, duration = 0.45): number {
  const u = THREE.MathUtils.clamp((t - start) / duration, 0, 1);
  if (u === 0) return 0;
  if (u === 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

interface CameraBeat {
  start: number;
  end: number;
  transDur: number;
  posStart: [number, number, number];
  posEnd: [number, number, number];
  lookStart: [number, number, number];
  lookEnd: [number, number, number];
  arcLiftY?: number;
}

function easeInOutQuart(u: number): number {
  const x = THREE.MathUtils.clamp(u, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

function applyFastBeatCamera(
  camera: THREE.PerspectiveCamera,
  t: number,
  beats: CameraBeat[]
): void {
  let idx = beats.length - 1;
  for (let i = 0; i < beats.length; i++) {
    if (t < beats[i].end) {
      idx = i;
      break;
    }
  }
  const beat = beats[idx];
  if (idx > 0 && beat.transDur > 0 && t < beat.start + beat.transDur) {
    const prev = beats[idx - 1];
    const u = easeInOutQuart((t - beat.start) / beat.transDur);
    const lift = Math.sin(u * Math.PI) * (beat.arcLiftY ?? 0);
    camera.position.set(
      THREE.MathUtils.lerp(prev.posEnd[0], beat.posStart[0], u),
      THREE.MathUtils.lerp(prev.posEnd[1], beat.posStart[1], u) + lift,
      THREE.MathUtils.lerp(prev.posEnd[2], beat.posStart[2], u)
    );
    camera.lookAt(
      THREE.MathUtils.lerp(prev.lookEnd[0], beat.lookStart[0], u),
      THREE.MathUtils.lerp(prev.lookEnd[1], beat.lookStart[1], u),
      THREE.MathUtils.lerp(prev.lookEnd[2], beat.lookStart[2], u)
    );
    return;
  }

  const holdStart = idx > 0 ? beat.start + beat.transDur : beat.start;
  const holdDur = Math.max(0.001, beat.end - holdStart);
  const h = THREE.MathUtils.clamp((t - holdStart) / holdDur, 0, 1);
  camera.position.set(
    THREE.MathUtils.lerp(beat.posStart[0], beat.posEnd[0], h),
    THREE.MathUtils.lerp(beat.posStart[1], beat.posEnd[1], h),
    THREE.MathUtils.lerp(beat.posStart[2], beat.posEnd[2], h)
  );
  camera.lookAt(
    THREE.MathUtils.lerp(beat.lookStart[0], beat.lookEnd[0], h),
    THREE.MathUtils.lerp(beat.lookStart[1], beat.lookEnd[1], h),
    THREE.MathUtils.lerp(beat.lookStart[2], beat.lookEnd[2], h)
  );
}

function createBookMesh(
  w: number,
  h: number,
  d: number,
  coverColor: number,
  withGoldSpine = false
): THREE.Group {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.65 });
  const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.85 });

  const cover = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coverMat);
  cover.castShadow = true;
  cover.receiveShadow = true;
  addInkOutline(cover, 1.035);
  addEdgeLines(cover, 30);
  g.add(cover);

  const pages = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.92, d * 0.86), pagesMat);
  pages.position.x = w * 0.05;
  g.add(pages);

  if (withGoldSpine) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.72,
      roughness: 0.3,
    });
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 1.01, d * 1.03), goldMat);
    band.position.x = -w * 0.42;
    g.add(band);
  }
  return g;
}

function createScrollMesh(length = 0.72, radius = 0.065, ribbonColor = 0x9e1b1b): THREE.Group {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.78 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.6 });

  const roll = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), paperMat);
  roll.rotation.z = Math.PI / 2;
  roll.castShadow = true;
  addInkOutline(roll, 1.045);
  g.add(roll);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, length * 1.18, 10),
    woodMat
  );
  rod.rotation.z = Math.PI / 2;
  g.add(rod);

  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, length * 0.14, 16),
    ribbonMat
  );
  ribbon.rotation.z = Math.PI / 2;
  g.add(ribbon);

  return g;
}

function createQuestionMarkMesh(color = 0xfacc15): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: 0xb45309,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.75,
  });

  const curve = new THREE.TorusGeometry(0.18, 0.055, 12, 24, Math.PI * 1.38);
  const hook = new THREE.Mesh(curve, mat);
  hook.position.set(0, 0.28, 0);
  hook.rotation.z = -Math.PI * 0.18;
  addInkOutline(hook, 1.07);
  g.add(hook);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.2, 12), mat);
  stem.position.set(0, 0.06, 0);
  addInkOutline(stem, 1.07);
  g.add(stem);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), mat);
  dot.position.set(0, -0.13, 0);
  addInkOutline(dot, 1.07);
  g.add(dot);

  return g;
}

function createOilLamp(seed = 17): {
  group: THREE.Group;
  light: THREE.PointLight;
  update: (t: number) => void;
} {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    metalness: 0.78,
    roughness: 0.28,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.07, 18), brassMat);
  base.position.y = 0.035;
  addInkOutline(base, 1.05);
  group.add(base);

  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), brassMat);
  bowl.scale.set(1.25, 0.65, 1.0);
  bowl.position.y = 0.12;
  addInkOutline(bowl, 1.05);
  group.add(bowl);

  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 12), brassMat);
  spout.rotation.z = -Math.PI / 2.2;
  spout.position.set(0.2, 0.14, 0);
  addInkOutline(spout, 1.06);
  group.add(spout);

  const light = new THREE.PointLight(0xffa43b, 3.0, 9, 1.6);
  light.position.set(0.28, 0.32, 0);
  group.add(light);

  const particleTex = createSoftParticleTexture();
  const rand = mulberry32(seed);
  const sprites: { sp: THREE.Sprite; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: particleTex,
        color: i < 2 ? 0xfff0b3 : 0xff8a24,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(0.29, 0.24, 0);
    group.add(sp);
    sprites.push({ sp, phase: rand() * 10 });
  }

  const update = (t: number) => {
    const flicker = 0.9 + Math.sin(t * 21) * 0.08 + Math.cos(t * 33) * 0.05;
    light.intensity = 3.0 * flicker;
    sprites.forEach(({ sp, phase }, idx) => {
      const life = (t * 1.4 + phase) % 1;
      sp.position.set(0.29 + Math.sin(t * 7 + phase) * 0.015, 0.2 + life * 0.16, 0);
      const s = (0.16 - life * 0.09) * (idx < 2 ? 0.75 : 1.0);
      sp.scale.set(s, s * 1.4, 1);
      (sp.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.75;
    });
  };

  return { group, light, update };
}

function createWoodenStool(woodMat: THREE.Material, seatTopY = 0.42): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.06, 18), woodMat);
  seat.position.y = seatTopY - 0.03;
  seat.castShadow = true;
  seat.receiveShadow = true;
  addInkOutline(seat, 1.04);
  g.add(seat);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.028, seatTopY - 0.04, 10),
      woodMat
    );
    leg.position.set(Math.cos(a) * 0.17, (seatTopY - 0.04) / 2, Math.sin(a) * 0.17);
    leg.castShadow = true;
    addInkOutline(leg, 1.05);
    g.add(leg);
  }
  return g;
}

function createTableWithLegs(
  w: number,
  h: number,
  d: number,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), woodMat);
  top.position.y = h - 0.05;
  top.castShadow = true;
  top.receiveShadow = true;
  addInkOutline(top, 1.018);
  g.add(top);

  const lxOff = w * 0.42;
  const lzOff = d * 0.38;
  for (const [lx, lz] of [
    [-lxOff, -lzOff],
    [lxOff, -lzOff],
    [-lxOff, lzOff],
    [lxOff, lzOff],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, h - 0.08, 0.11), woodMat);
    leg.position.set(lx, (h - 0.08) / 2, lz);
    leg.castShadow = true;
    addInkOutline(leg, 1.03);
    g.add(leg);
  }
  return g;
}

function createRoundedTree(height = 3.2, crownColor = 0x4d8b31): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, height * 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
  );
  trunk.position.y = height * 0.225;
  trunk.castShadow = true;
  addInkOutline(trunk, 1.05);
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.78 });
  const crown1 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.32, 18, 14), leafMat);
  crown1.position.y = height * 0.62;
  crown1.castShadow = true;
  addInkOutline(crown1, 1.035);
  g.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.24, 16, 12), leafMat);
  crown2.position.set(height * 0.14, height * 0.78, height * 0.08);
  crown2.castShadow = true;
  addInkOutline(crown2, 1.04);
  g.add(crown2);

  return g;
}

function createPalmTree(height = 4.2, lean = 0.22): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x734928, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a3d,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });

  const segments = 6;
  const segH = height / segments;
  let curX = 0;
  for (let i = 0; i < segments; i++) {
    const rBot = 0.2 - i * 0.018;
    const rTop = 0.18 - i * 0.018;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH * 1.06, 12), trunkMat);
    const stepX = (i / segments) * lean;
    curX += stepX * 0.35;
    seg.position.set(curX, segH * (i + 0.5), 0);
    seg.rotation.z = -stepX * 0.45;
    seg.castShadow = true;
    addInkOutline(seg, 1.05);
    g.add(seg);
  }

  const crown = new THREE.Group();
  crown.position.set(curX, height, 0);
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = ang;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 6), leafMat);
    frond.scale.set(0.35, 1.0, 0.9);
    frond.rotation.z = -Math.PI * 0.62;
    frond.position.set(1.0, -0.18, 0);
    frond.castShadow = true;
    addInkOutline(frond, 1.045);
    frondPivot.add(frond);
    crown.add(frondPivot);
  }
  g.add(crown);
  return g;
}

function createBookshelf(width: number, woodMat: THREE.Material, seed: number, leaveGap: boolean): {
  group: THREE.Group;
  gapWorldLocal: THREE.Vector3;
} {
  const shelfGroup = new THREE.Group();
  const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(width, 4.1, 0.18), woodMat);
  shelfBack.position.y = 2.05;
  addEdgeLines(shelfBack, 30);
  shelfGroup.add(shelfBack);

  for (const sx of [-width / 2 + 0.08, width / 2 - 0.08]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.1, 0.72), woodMat);
    side.position.set(sx, 2.05, 0.27);
    side.castShadow = true;
    addInkOutline(side, 1.02);
    shelfGroup.add(side);
  }
  const plankYs = [0.35, 1.35, 2.35, 3.35, 4.05];
  for (const py of plankYs) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, 0.14, 0.72), woodMat);
    plank.position.set(0, py, 0.27);
    plank.castShadow = true;
    plank.receiveShadow = true;
    addEdgeLines(plank, 30);
    shelfGroup.add(plank);
  }

  const bookColors = [0x8b261d, 0x1e4e79, 0x2f6343, 0x7c5329, 0x5e2c6b, 0x9b6e24];
  const rand = mulberry32(seed);
  const slots = Math.floor((width - 0.6) / 0.31);
  const gapSlot = Math.floor(slots * 0.62);
  let gapX = 0;

  for (let rowIdx = 0; rowIdx < 3; rowIdx++) {
    const baseY = plankYs[rowIdx] + 0.07;
    for (let slot = 0; slot < slots; slot++) {
      const bx = -width / 2 + 0.34 + slot * 0.31;
      if (leaveGap && rowIdx === 1 && (slot === gapSlot || slot === gapSlot + 1)) {
        if (slot === gapSlot) gapX = bx + 0.15;
        continue;
      }
      if (rowIdx === 2 && slot % 3 === 1) {
        const scr = createScrollMesh(0.44, 0.055, bookColors[(slot + rowIdx) % bookColors.length]);
        scr.rotation.y = Math.PI / 2;
        scr.position.set(bx, baseY + 0.06, 0.32);
        shelfGroup.add(scr);
      } else {
        const bh = 0.54 + rand() * 0.2;
        const bk = createBookMesh(
          0.22,
          bh,
          0.44,
          bookColors[(slot + rowIdx * 2) % bookColors.length],
          slot % 4 === 0
        );
        bk.position.set(bx, baseY + bh / 2, 0.32);
        shelfGroup.add(bk);
      }
    }
  }

  return { group: shelfGroup, gapWorldLocal: new THREE.Vector3(gapX, 1.76, 0.34) };
}

/**
 * Reference Images 2 & 4 Aesthetic: Rich Enclosed Abbasid Architectural Hall
 * (cream walls + crimson dado trim, crimson-gold columns with white stone plinths,
 * glowing sunlit lattice windows with translucent sunbeams, hanging crimson wall banners,
 * dark tiled floor, crimson carpets, and low wooden side benches with cushions).
 */
function buildAbbasidHallRoom(
  scene: THREE.Scene,
  opts: {
    width: number;
    depth: number;
    wallZ: number;
    columnXs: number[];
    windowXs: number[];
    bannerXs: number[];
    withSideWalls?: boolean;
  }
) {
  const { width, depth, wallZ, columnXs, windowXs, bannerXs, withSideWalls = true } = opts;

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xa31f1f, roughness: 0.52 });
  const stoneBaseMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.75, roughness: 0.28 });
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0x595753,
    map: createCourtyardTileTexture(Math.max(4, Math.round(width / 3)), 5),
    roughness: 0.84,
  });

  // Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width + 4, depth + 4), tileMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, wallZ + depth * 0.45);
  floor.receiveShadow = true;
  scene.add(floor);

  // Back wall + crimson lower dado trim
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 7.6, 0.45), plasterMat);
  backWall.position.set(0, 3.8, wallZ);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const dado = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 1.15, 0.5), crimsonMat);
  dado.position.set(0, 0.575, wallZ + 0.02);
  scene.add(dado);

  const dadoTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 0.1, 0.54), goldMat);
  dadoTrim.position.set(0, 1.18, wallZ + 0.02);
  scene.add(dadoTrim);

  // Side walls (enclose room clearly!)
  if (withSideWalls) {
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, depth + 2), plasterMat);
      sw.position.set(side * (width / 2), 3.8, wallZ + depth * 0.45);
      sw.receiveShadow = true;
      scene.add(sw);

      const sDado = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.15, depth + 2), crimsonMat);
      sDado.position.set(side * (width / 2), 0.575, wallZ + depth * 0.45);
      scene.add(sDado);
    }
  }

  // Tall Crimson-Lacquered Cylindrical Columns with White Bases & Gold Rings (Ref Images 2 & 4)
  for (const cx of columnXs) {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, wallZ + 1.05);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.46, 20), stoneBaseMat);
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    addInkOutline(plinth, 1.03);
    colGroup.add(plinth);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.52;
    colGroup.add(ring);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 6.8, 22), crimsonMat);
    shaft.position.y = 3.85;
    shaft.castShadow = true;
    addInkOutline(shaft, 1.022);
    colGroup.add(shaft);

    scene.add(colGroup);
  }

  // Glowing Sunlit Lattice Windows + Warm Sunlight Beams (Ref Images 2 & 4)
  const winMat = new THREE.MeshBasicMaterial({ map: createLatticeWindowTexture() });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const wx of windowXs) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 3.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.8 })
    );
    frame.position.set(wx, 3.45, wallZ + 0.25);
    addEdgeLines(frame, 30);
    scene.add(frame);

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.9), winMat);
    pane.position.set(wx, 3.45, wallZ + 0.33);
    scene.add(pane);

    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.8), beamMat);
    beam.position.set(wx + 0.6, 2.1, wallZ + 2.2);
    beam.rotation.x = -0.65;
    beam.rotation.z = -0.18;
    scene.add(beam);
  }

  // Hanging Crimson Wall Banners (Ref Image 2)
  for (let i = 0; i < bannerXs.length; i++) {
    const bx = bannerXs[i];
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.25),
      new THREE.MeshStandardMaterial({
        map: createWallBannerTexture(i % 2 === 0 ? 'crest' : 'script'),
        roughness: 0.72,
      })
    );
    banner.position.set(bx, 4.35, wallZ + 0.28);
    addEdgeLines(banner, 30);
    scene.add(banner);
  }
}

// ============================================================================
// SCENE 1 (0.0s - 10.6s): ENCLOSED LIBRARY HALL — WALK, INSPECT, POINT, SHRUG
// ============================================================================
export function createHunainLibraryLongTake(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.015);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 320);

  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.28);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd296, 1.38);
  sun.position.set(-6, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 18,
    depth: 13,
    wallZ: -3.8,
    columnXs: [-6.8, -0.4, 6.8],
    windowXs: [-4.2, 4.6],
    bannerXs: [-2.0, 2.0],
  });

  // Crimson carpet runner down center
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 4.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.01, 0.45);
  carpet.receiveShadow = true;
  scene.add(carpet);

  const woodTex = createWoodPlankTexture('#7b4d29', 'rgba(38, 22, 10, 0.55)', 2, 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.8 });

  // Two filled bookshelves against back wall (between columns)
  const leftShelf = createBookshelf(3.8, woodMat, 101, false);
  leftShelf.group.position.set(-2.9, 0, -2.95);
  scene.add(leftShelf.group);

  const rightShelf = createBookshelf(4.4, woodMat, 202, true);
  rightShelf.group.position.set(2.3, 0, -2.95);
  scene.add(rightShelf.group);

  // Glowing cyan wireframe missing book + golden '?' inside rightShelf gap
  const ghostGroup = new THREE.Group();
  ghostGroup.position.copy(rightShelf.group.position).add(rightShelf.gapWorldLocal);
  const ghostGeo = new THREE.BoxGeometry(0.42, 0.68, 0.46);
  const ghostMesh = new THREE.Mesh(
    ghostGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const ghostEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(ghostGeo),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc })
  );
  ghostGroup.add(ghostMesh, ghostEdges);

  const qMark = createQuestionMarkMesh(0xfacc15);
  qMark.scale.setScalar(0.84);
  qMark.position.set(0, 0.06, 0.36);
  ghostGroup.add(qMark);
  scene.add(ghostGroup);

  // Side study table & oil lamp positioned clear on far right
  const table = createTableWithLegs(2.1, 0.84, 1.15, woodMat);
  table.position.set(5.4, 0, 0.7);
  table.rotation.y = -0.35;
  scene.add(table);

  const lamp = createOilLamp(21);
  lamp.group.position.set(5.75, 0.84, 0.55);
  scene.add(lamp.group);

  // Hunain Ibn Ishaq (3-beat interactive acting!)
  const hunain = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'confused',
  });
  hunain.root.position.set(-2.8, 0, -1.25);
  scene.add(hunain.root);

  let expr: 'confused' | 'worried' = 'confused';

  const update = (t: number) => {
    lamp.update(t);

    if (t < 3.8) {
      // Beat 1: Brisk walk along bookshelves scanning spines with confused expression
      if (expr !== 'confused') {
        hunain.setExpression('confused');
        expr = 'confused';
      }
      const walkU = THREE.MathUtils.smoothstep(t, 0.0, 3.8);
      hunain.root.position.set(THREE.MathUtils.lerp(-2.8, 2.0, walkU), 0, -1.25);
      hunain.root.rotation.y = Math.PI * 0.46;
      const scanYaw = Math.sin(t * 3.0) * 0.48 - 0.65;
      hunain.setWalkLook(t, scanYaw, 0.85, 6.6);
    } else if (t < 6.4) {
      // Beat 2: Stop at empty shelf gap, lean in & switch to worried
      hunain.root.position.set(2.0, 0, -1.25);
      const turnToGap = THREE.MathUtils.smoothstep(t, 3.8, 4.7);
      hunain.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.46, Math.PI * 0.78, turnToGap);
      if (t > 4.9 && expr !== 'worried') {
        hunain.setExpression('worried');
        expr = 'worried';
      }
      hunain.setInspectLean(t, 0.3);
      hunain.headGroup.rotation.y = Math.sin(t * 3.5) * 0.16;
    } else if (t < 8.4) {
      // Beat 3A: Turn 3/4 toward camera while pointing dramatically at the glowing gap
      hunain.root.position.set(2.0, 0, -1.25);
      const turnOut = THREE.MathUtils.smoothstep(t, 6.4, 7.2);
      hunain.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.78, 0.25, turnOut);
      hunain.setPoint(t, 1, 0.2);
    } else {
      // Beat 3B: Throw both hands up / shrug toward viewer in exasperation
      hunain.root.position.set(2.0, 0, -1.25);
      hunain.root.rotation.y = 0.22;
      if (t < 9.5) hunain.setThrowHandsUp(t, 0.5);
      else hunain.setShrug(t, 0.5);
    }

    const reveal = THREE.MathUtils.smoothstep(t, 4.5, 5.6);
    ghostGroup.visible = reveal > 0.02;
    ghostGroup.scale.setScalar(0.75 + reveal * 0.25);
    qMark.rotation.y = t * 2.0;
    qMark.position.y = 0.06 + Math.sin(t * 3.2) * 0.05;

    // v5 Fast Continuous Camera Choreography (lateral tracking -> rapid push-in -> expressive reaction framing)
    if (t < 3.8) {
      const pWalk = THREE.MathUtils.smoothstep(t, 0.0, 3.8);
      const hx = THREE.MathUtils.lerp(-2.8, 2.0, pWalk);
      camera.position.set(hx - 0.85, 2.35, 3.55);
      camera.lookAt(hx + 0.35, 1.42, -1.65);
    } else {
      applyFastBeatCamera(camera, t, [
        {
          start: 0.0,
          end: 3.8,
          transDur: 0,
          posStart: [1.15, 2.35, 3.55],
          posEnd: [1.15, 2.35, 3.55],
          lookStart: [2.35, 1.42, -1.65],
          lookEnd: [2.35, 1.42, -1.65],
        },
        {
          start: 3.8,
          end: 7.2,
          transDur: 0.75,
          posStart: [1.72, 1.82, 1.98],
          posEnd: [1.95, 1.82, 1.98],
          lookStart: [2.22, 1.48, -1.70],
          lookEnd: [2.22, 1.48, -1.70],
        },
        {
          start: 7.2,
          end: 10.6,
          transDur: 0.75,
          posStart: [1.15, 1.72, 1.62],
          posEnd: [1.45, 1.72, 1.62],
          lookStart: [2.08, 1.40, -1.45],
          lookEnd: [2.08, 1.40, -1.45],
        },
      ]);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 2 (10.6s - 14.2s): FUTURE / TODAY — SMARTPHONE + EXCITED GESTURE
// ============================================================================
export function createModernPhoneScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcbeafe);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0075);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x64748b, 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.1 })
  );
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  addEdgeLines(floor, 30, 0x94a3b8);
  scene.add(floor);

  // Sleek lounge pillars & glass railing
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 });
  for (const px of [-4.6, 4.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 5.2, 20), pillarMat);
    col.position.set(px, 2.6, -4.4);
    scene.add(col);
  }
  const railGlass = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 1.0, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35, roughness: 0.1 })
  );
  railGlass.position.set(0, 0.5, -4.4);
  scene.add(railGlass);

  // Futuristic skyline
  const rand = mulberry32(717);
  const towerColors = [0x93c5fd, 0xbae6fd, 0x60a5fa, 0xcbd5e1];
  for (let i = 0; i < 18; i++) {
    const h = 11 + rand() * 22;
    const w = 2.4 + rand() * 2.2;
    const tx = -28 + i * 3.4 + (rand() - 0.5) * 1.2;
    const tz = -18 - rand() * 18;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshStandardMaterial({ color: towerColors[i % towerColors.length], roughness: 0.28, metalness: 0.35 })
    );
    tower.position.set(tx, h / 2 - 4, tz);
    addEdgeLines(tower, 30, 0x0284c7);
    scene.add(tower);
  }

  for (const px of [-3.4, 3.4]) {
    const pot = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.65, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
    );
    pot.position.set(px, 0.325, -3.5);
    addInkOutline(pot, 1.03);
    scene.add(pot);
    const tree = createRoundedTree(2.6, 0x3f8f38);
    tree.position.set(px, 0.65, -3.5);
    scene.add(tree);
  }

  const userChar = new BeanCharacter({
    armor: 'peasantBrown',
    headgear: 'hairCap',
    expression: 'neutral',
  });
  userChar.root.position.set(0, 0, 0);
  scene.add(userChar.root);

  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.40, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 })
  );
  addInkOutline(phoneBody, 1.05);
  phoneGroup.add(phoneBody);

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.35),
    new THREE.MeshBasicMaterial({ map: createPhoneScreenTexture() })
  );
  phoneScreen.rotation.y = Math.PI;
  phoneScreen.position.z = -0.016;
  phoneGroup.add(phoneScreen);

  // Sleek metallic camera bump on rear of phone (+Z)
  const camIsland = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.085, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 })
  );
  camIsland.position.set(-0.045, 0.13, 0.016);
  phoneGroup.add(camIsland);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.1 });
  for (const ly of [0.15, 0.11]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.06, ly, 0.023);
    phoneGroup.add(lens);
  }
  // Attach directly to left hand so phone never floats or clips!
  phoneGroup.position.set(0.08, -0.28, 0.06);
  phoneGroup.rotation.set(0.32, -0.35, 0.15);
  userChar.leftElbow.add(phoneGroup);

  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const holoOffsets = [
    [-0.95, 1.48, 0.2],
    [0.95, 1.56, 0.35],
    [1.45, 1.24, 0.1],
  ];
  const holoCards: THREE.Group[] = [];
  for (const [hx, hy, hz] of holoOffsets) {
    const cg = new THREE.Group();
    cg.position.set(hx, hy, hz);
    const geo = new THREE.BoxGeometry(0.44, 0.56, 0.05);
    cg.add(
      new THREE.Mesh(geo, holoMat),
      new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x0284c7 }))
    );
    scene.add(cg);
    holoCards.push(cg);
  }

  let swappedTalking = false;

  const update = (t: number) => {
    if (t < 1.9) {
      userChar.setHoldPhone(t, 0.2);
    } else {
      if (!swappedTalking) {
        userChar.setExpression('talking');
        swappedTalking = true;
      }
      userChar.setIdle(t, 0.2);
      userChar.headGroup.rotation.x = 0.08;
      userChar.headGroup.rotation.y = Math.sin(t * 2.5) * 0.14;
      // Left hand keeps holding phone up cleanly; right hand gestures toward holo cards!
      userChar.leftShoulder.rotation.set(-0.85, 0.32, 0.14);
      userChar.leftElbow.rotation.set(-0.82, 0, 0);
      userChar.rightShoulder.rotation.set(-1.15 + Math.sin(t * 7) * 0.22, -0.35, -0.45);
      userChar.rightElbow.rotation.set(-0.45, 0, 0);
    }

    holoCards.forEach((card, i) => {
      const s = springOut(t, 0.55 + i * 0.36, 0.35);
      card.visible = s > 0.01;
      card.scale.setScalar(Math.max(0.001, s));
      card.position.y = holoOffsets[i][1] + Math.sin(t * 3.4 + i) * 0.05;
      card.rotation.y = t * 0.5 + i;
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 0.85,
        transDur: 0,
        posStart: [-1.85, 2.55, 3.55],
        posEnd: [-1.60, 2.55, 3.55],
        lookStart: [0.05, 1.36, 0.25],
        lookEnd: [0.05, 1.36, 0.25],
      },
      {
        start: 0.85,
        end: 3.6,
        transDur: 0.70,
        posStart: [0.38, 1.62, 2.02],
        posEnd: [0.68, 1.62, 2.02],
        lookStart: [0.05, 1.24, 0.25],
        lookEnd: [0.05, 1.24, 0.25],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 3 (14.2s - 18.0s): ENCLOSED SCRIPTORIUM — SEATED SCRIBE (ZERO CLIPPING)
// ============================================================================
export function createSeatedScribeScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x4b3423, 0.018);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 240);

  const hemi = new THREE.HemisphereLight(0xffe5c2, 0x2f1f14, 1.15);
  scene.add(hemi);
  const warmKey = new THREE.DirectionalLight(0xffc37a, 1.32);
  warmKey.position.set(-5, 9, 6);
  warmKey.castShadow = true;
  warmKey.shadow.mapSize.set(1024, 1024);
  scene.add(warmKey);

  buildAbbasidHallRoom(scene, {
    width: 15,
    depth: 12,
    wallZ: -3.6,
    columnXs: [-4.6, 4.6],
    windowXs: [-2.4],
    bannerXs: [2.4],
  });

  const woodTex = createWoodPlankTexture('#6e4423', 'rgba(35, 18, 8, 0.6)', 2, 3);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.8),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.008, -0.35);
  scene.add(rug);

  const bgShelf = createBookshelf(3.4, woodMat, 303, false);
  bgShelf.group.position.set(0.0, 0, -2.95);
  scene.add(bgShelf.group);

  // Writing desk (topY = 0.78, back edge z = -0.68)
  const desk = createTableWithLegs(2.7, 0.78, 1.36, woodMat);
  desk.position.set(0, 0, 0);
  scene.add(desk);

  const stool = createWoodenStool(woodMat, 0.42);
  stool.position.set(0, 0, -1.16);
  scene.add(stool);

  const scrollSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.12),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.86 })
  );
  scrollSheet.rotation.x = -Math.PI / 2;
  scrollSheet.position.set(0, 0.786, -0.05);
  scrollSheet.receiveShadow = true;
  scene.add(scrollSheet);

  const rollBarMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: 0.84 });
  for (const rz of [-0.6, 0.5]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.0, 14), rollBarMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.825, rz);
    addInkOutline(bar, 1.05);
    scene.add(bar);
  }

  const blankMask = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xeddcb8, roughness: 0.88 })
  );
  blankMask.rotation.x = -Math.PI / 2;
  blankMask.position.set(0, 0.79, 0.04);
  scene.add(blankMask);

  // Reference codex on left + brass inkwell & oil lamp on right
  const refCodex = createBookMesh(0.46, 0.1, 0.36, 0x1e4e79, true);
  refCodex.position.set(-0.88, 0.84, -0.15);
  refCodex.rotation.y = 0.28;
  scene.add(refCodex);

  const inkwell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.78, roughness: 0.28 })
  );
  inkwell.position.set(0.75, 0.84, -0.25);
  addInkOutline(inkwell, 1.06);
  scene.add(inkwell);

  const lamp = createOilLamp(33);
  lamp.group.position.set(1.02, 0.78, -0.28);
  scene.add(lamp.group);

  const scribe = new BeanCharacter({
    armor: 'enemyBrown',
    headgear: 'turban',
    expression: 'focused',
  });
  scribe.root.position.set(0, -0.02, -1.16);
  scene.add(scribe.root);

  const pen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.007, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.7 })
  );
  pen.position.set(0, -0.28, 0.12);
  pen.rotation.x = Math.PI * 0.28;
  addInkOutline(pen, 1.08);
  scribe.rightElbow.add(pen);

  const update = (t: number) => {
    lamp.update(t);
    scribe.setSitWrite(t, 0.4);
    // Periodically glance left toward the reference codex while writing!
    if (t < 0.8) {
      // Dip pen toward inkwell on right
      scribe.rightShoulder.rotation.y = -0.52;
      scribe.headGroup.rotation.y = -0.32;
    } else {
      scribe.headGroup.rotation.y = Math.sin((t - 0.8) * 2.4) * 0.32;
    }

    const progress = THREE.MathUtils.clamp(t / 3.8, 0, 1);
    blankMask.scale.y = Math.max(0.02, 1 - progress * 0.75);
    blankMask.position.z = 0.04 + progress * 0.34;

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 0.85,
        transDur: 0,
        posStart: [2.15, 2.85, 3.25],
        posEnd: [1.95, 2.85, 3.25],
        lookStart: [0.0, 0.96, -0.35],
        lookEnd: [0.0, 0.96, -0.35],
      },
      {
        start: 0.85,
        end: 3.8,
        transDur: 0.70,
        posStart: [1.02, 1.52, 1.52],
        posEnd: [0.55, 1.52, 1.52],
        lookStart: [0.0, 0.96, -0.35],
        lookEnd: [0.0, 0.96, -0.35],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 4 (18.0s - 22.6s): PHOTOREALISTIC SATELLITE 3D MAP (REF IMAGE 3)
// ============================================================================
export function createWorldMapFlyoverScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b2239);
  scene.fog = new THREE.FogExp2(0x102d4a, 0.011);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);

  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x1e3a5f, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdfb0, 1.4);
  sun.position.set(16, 24, 14);
  scene.add(sun);

  const mapW = 48;
  const mapH = 27;
  const mapGeo = new THREE.PlaneGeometry(mapW, mapH, 48, 28);
  mapGeo.rotateX(-Math.PI / 2);

  const mapMesh = new THREE.Mesh(
    mapGeo,
    new THREE.MeshStandardMaterial({
      map: getSatelliteMapTexture(),
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  scene.add(mapMesh);

  // Exact verified (u, v) coordinates matching public/middle-east-satellite-map.jpg!
  const cities = [
    { name: 'BAGHDAD', u: 0.618, v: 0.375 },
    { name: 'HARRAN', u: 0.485, v: 0.135 },
    { name: 'DAMASKUS', u: 0.348, v: 0.325 },
    { name: 'ALEXANDRIA', u: 0.108, v: 0.538 },
  ];

  const cityVecs: THREE.Vector3[] = [];
  const beacons: { ring: THREE.Mesh; core: THREE.Mesh }[] = [];
  const brickTex = createSandstoneBrickTexture(3, 2);
  const landmarkWallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });

  cities.forEach((c, idx) => {
    const wx = (c.u - 0.5) * mapW;
    const wz = (c.v - 0.5) * mapH;
    const pt = new THREE.Vector3(wx, 0.08, wz);
    cityVecs.push(pt);

    // 3D miniature domed landmark on map (Mahar Dhika Ref Image 3 Ka'bah style!)
    const miniBuilding = new THREE.Group();
    miniBuilding.position.set(wx, 0.04, wz - 0.55);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.95), landmarkWallMat);
    base.position.y = 0.275;
    addInkOutline(base, 1.04);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x1b6d6b : 0xb45309, roughness: 0.45 })
    );
    dome.position.y = 0.55;
    addInkOutline(dome, 1.045);
    miniBuilding.add(base, dome);
    scene.add(miniBuilding);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    core.position.copy(pt);
    scene.add(core);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.56, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wx, 0.06, wz);
    scene.add(ring);
    beacons.push({ ring, core });

    const pill = createMaharDistancePillSprite(c.name, 'city');
    pill.position.set(wx, 1.65, wz - 0.4);
    scene.add(pill);
  });

  const routeCurve = new THREE.CatmullRomCurve3([
    cityVecs[0].clone().add(new THREE.Vector3(0, 0.14, 0)),
    cityVecs[1].clone().add(new THREE.Vector3(0, 0.28, 0)),
    cityVecs[2].clone().add(new THREE.Vector3(0, 0.24, 0)),
    cityVecs[3].clone().add(new THREE.Vector3(0, 0.14, 0)),
  ]);

  // 28 Animated Golden Dotted Route Spheres (Ref Image 3 dotted trail!)
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const dotGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const routeDots: THREE.Mesh[] = [];
  const numDots = 28;
  for (let i = 0; i < numDots; i++) {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.copy(routeCurve.getPointAt(i / (numDots - 1)));
    addInkOutline(dot, 1.15);
    scene.add(dot);
    routeDots.push(dot);
  }

  const distPill = createMaharDistancePillSprite('1.400 KM', 'km');
  scene.add(distPill);

  const update = (t: number) => {
    const progress = THREE.MathUtils.clamp(t / 4.2, 0, 1);

    routeDots.forEach((dot, idx) => {
      const thresh = idx / (numDots - 1);
      const pop = THREE.MathUtils.clamp((progress - thresh * 0.88) / 0.1, 0, 1);
      dot.visible = pop > 0.02;
      dot.scale.setScalar(0.4 + pop * 0.6);
    });

    const headPos = routeCurve.getPointAt(progress);
    distPill.position.set(headPos.x, headPos.y + 2.35, headPos.z + 2.1);

    beacons.forEach(({ ring, core }, i) => {
      const pulse = 1 + Math.sin(t * 5.5 + i * 1.4) * 0.25;
      ring.scale.setScalar(pulse);
      core.scale.setScalar(0.9 + Math.sin(t * 4.5 + i) * 0.16);
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 0.90,
        transDur: 0,
        posStart: [8.5, 14.5, 13.5],
        posEnd: [7.5, 14.5, 13.5],
        lookStart: [4.5, 0.2, -1.2],
        lookEnd: [4.5, 0.2, -1.2],
      },
      {
        start: 0.90,
        end: 2.75,
        transDur: 0.90,
        arcLiftY: 1.5,
        posStart: [-1.5, 11.2, 11.8],
        posEnd: [-2.4, 11.2, 11.8],
        lookStart: [-2.5, 0.2, -0.6],
        lookEnd: [-2.5, 0.2, -0.6],
      },
      {
        start: 2.75,
        end: 4.6,
        transDur: 0.90,
        arcLiftY: 1.5,
        posStart: [-11.0, 9.8, 11.2],
        posEnd: [-11.8, 9.8, 11.2],
        lookStart: [-11.5, 0.2, 1.4],
        lookEnd: [-11.5, 0.2, 1.4],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 5 (22.6s - 39.0s): ENCLOSED TWO-ROOM LONG-TAKE (RECEPTION -> ARCHIVE)
// ============================================================================
export function createCourtyardAndLedgerLongTake(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x563c2a, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);

  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x3f2c1f, 1.28);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd79e, 1.4);
  sun.position.set(-4, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 24,
    depth: 14,
    wallZ: -4.2,
    columnXs: [-8.5, -0.3, 8.5],
    windowXs: [-5.8, 1.8, 6.2],
    bannerXs: [-2.6, 3.8],
  });

  const woodTex = createWoodPlankTexture('#754a26', 'rgba(35, 18, 8, 0.55)', 3, 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });

  // ---- ROOM A (x = -4.5): Collector Reception Hall ----
  const rugA = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 4.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugA.rotation.x = -Math.PI / 2;
  rugA.position.set(-4.5, 0.01, 0.1);
  scene.add(rugA);

  // Side wooden bench & cushion in background of Room A (Ref Image 2 & 4 room prop!)
  const benchA = createTableWithLegs(2.2, 0.45, 0.75, woodMat);
  benchA.position.set(-6.4, 0, -2.55);
  scene.add(benchA);

  const inspectTable = createTableWithLegs(2.3, 0.8, 1.4, woodMat);
  inspectTable.position.set(-4.5, 0, 0);
  scene.add(inspectTable);

  const tatteredScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 1.2),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(true), roughness: 0.85 })
  );
  tatteredScroll.rotation.x = -Math.PI / 2;
  tatteredScroll.position.set(-4.5, 0.806, 0);
  scene.add(tatteredScroll);

  const gapOverlay = new THREE.Group();
  gapOverlay.position.set(-4.5, 1.02, 0);
  const gapGeo = new THREE.BoxGeometry(0.84, 0.06, 0.34);
  gapOverlay.add(
    new THREE.Mesh(
      gapGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, depthWrite: false })
    ),
    new THREE.LineSegments(new THREE.EdgesGeometry(gapGeo), new THREE.LineBasicMaterial({ color: 0x38bdf8 }))
  );
  const qMark = createQuestionMarkMesh(0xfacc15);
  qMark.scale.setScalar(0.72);
  qMark.position.set(0, 0.32, 0);
  gapOverlay.add(qMark);
  scene.add(gapOverlay);

  // Hunain & Collector standing 0.58m clear of table edges (ZERO clipping!)
  const hunainA = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainA.root.position.set(-6.22, 0, 0.12);
  hunainA.root.rotation.y = Math.PI * 0.36;
  scene.add(hunainA.root);

  const collector = new BeanCharacter({
    armor: 'enemyGreen',
    headgear: 'turban',
    expression: 'talking',
  });
  collector.root.position.set(-2.78, 0, 0.12);
  collector.root.rotation.y = -Math.PI * 0.36;
  scene.add(collector.root);

  // ---- ROOM B (x = +4.0): Hunain's Archive Writing Room ----
  const rugB = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.4),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugB.rotation.x = -Math.PI / 2;
  rugB.position.set(4.0, 0.01, -0.1);
  scene.add(rugB);

  const shelfB = createBookshelf(3.6, woodMat, 505, false);
  shelfB.group.position.set(4.0, 0, -3.2);
  scene.add(shelfB.group);

  const ledgerDesk = createTableWithLegs(5.2, 0.78, 1.6, woodMat);
  ledgerDesk.position.set(4.0, 0, 0);
  scene.add(ledgerDesk);

  const stoolB = createWoodenStool(woodMat, 0.42);
  stoolB.position.set(4.0, 0, -1.30);
  scene.add(stoolB);

  const hunainB = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainB.root.position.set(4.0, -0.02, -1.30);
  scene.add(hunainB.root);

  const penB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.007, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.7 })
  );
  penB.position.set(0, -0.28, 0.12);
  penB.rotation.x = Math.PI * 0.28;
  addInkOutline(penB, 1.08);
  hunainB.rightElbow.add(penB);

  const ledgerScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.85),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  ledgerScroll.rotation.x = -Math.PI / 2;
  ledgerScroll.position.set(4.0, 0.786, -0.18);
  scene.add(ledgerScroll);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.72,
    roughness: 0.26,
  });
  const cardSpecs = [
    { num: '01', title: 'PENERJEMAH', sub: 'Siapa penerjemahnya', accent: '#38BDF8', x: 2.25, start: 9.5 },
    { num: '02', title: 'PEMESAN', sub: 'Siapa pembiayanya', accent: '#F59E0B', x: 4.0, start: 11.5 },
    { num: '03', title: 'NASKAH LANGKA', sub: 'Mana yang sulit dicari', accent: '#EF4444', x: 5.75, start: 13.4 },
  ];
  const cardGroups: THREE.Group[] = [];
  for (const spec of cardSpecs) {
    const cg = new THREE.Group();
    cg.position.set(spec.x, 0.78, 0.38);
    cg.rotation.y = spec.x < 4.0 ? 0.14 : spec.x > 4.0 ? -0.14 : 0;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.28), goldMat);
    stand.position.y = 0.04;
    addInkOutline(stand, 1.04);
    cg.add(stand);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.36, 0.08), goldMat);
    frame.position.y = 0.74;
    frame.castShadow = true;
    addInkOutline(frame, 1.03);
    cg.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.24),
      new THREE.MeshBasicMaterial({
        map: createRoadmapCardTexture(spec.num, spec.title, spec.sub, spec.accent),
      })
    );
    face.position.set(0, 0.74, 0.045);
    cg.add(face);

    scene.add(cg);
    cardGroups.push(cg);
  }

  let exprH: 'focused' | 'worried' = 'focused';
  let exprC: 'talking' | 'confused' = 'talking';

  const update = (t: number) => {
    // Room A interactive acting
    if (t < 3.4) {
      if (exprH !== 'focused') {
        hunainA.setExpression('focused');
        exprH = 'focused';
      }
      if (exprC !== 'talking') {
        collector.setExpression('talking');
        exprC = 'talking';
      }
      hunainA.setInspectLean(t, 0.2);
      collector.setExplain(t, 1.2);
    } else {
      if (exprH !== 'worried') {
        hunainA.setExpression('worried');
        exprH = 'worried';
      }
      if (exprC !== 'confused') {
        collector.setExpression('confused');
        exprC = 'confused';
      }
      if (t < 4.9) hunainA.setPoint(t, 1, 0.2);
      else hunainA.setThrowHandsUp(t, 0.4);
      collector.setShrug(t, 1.2);
    }

    const qPop = springOut(t, 3.4, 0.45);
    gapOverlay.visible = qPop > 0.02;
    gapOverlay.scale.setScalar(Math.max(0.001, qPop));
    qMark.rotation.y = t * 2.0;
    qMark.position.y = 0.32 + Math.sin(t * 3.5) * 0.05;

    // Room B seated Hunain + 3 rising gold cards
    hunainB.setSitWrite(t, 0.6);
    if (t > 9.4) {
      hunainB.headGroup.rotation.y = Math.sin(t * 1.4) * 0.22;
    }
    cardGroups.forEach((cg, idx) => {
      const s = springOut(t, cardSpecs[idx].start, 0.45);
      cg.visible = s > 0.01;
      cg.scale.set(1, Math.max(0.001, s), 1);
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 2.65,
        transDur: 0,
        posStart: [-4.5, 2.95, 5.45],
        posEnd: [-4.05, 2.95, 5.45],
        lookStart: [-4.5, 1.35, 0.0],
        lookEnd: [-4.5, 1.35, 0.0],
      },
      {
        start: 2.65,
        end: 5.80,
        transDur: 0.70,
        posStart: [-4.5, 1.82, 3.05],
        posEnd: [-4.15, 1.82, 3.05],
        lookStart: [-4.5, 1.24, 0.0],
        lookEnd: [-4.5, 1.24, 0.0],
      },
      {
        start: 5.80,
        end: 9.10,
        transDur: 1.00,
        posStart: [4.0, 3.10, 6.25],
        posEnd: [3.65, 3.10, 6.25],
        lookStart: [4.0, 1.48, 0.0],
        lookEnd: [4.0, 1.48, 0.0],
      },
      {
        start: 9.10,
        end: 11.15,
        transDur: 0.70,
        posStart: [2.55, 1.92, 3.85],
        posEnd: [2.85, 1.92, 3.85],
        lookStart: [2.45, 1.44, 0.15],
        lookEnd: [2.45, 1.44, 0.15],
      },
      {
        start: 11.15,
        end: 13.05,
        transDur: 0.60,
        posStart: [4.0, 1.92, 3.85],
        posEnd: [4.30, 1.92, 3.85],
        lookStart: [4.0, 1.44, 0.15],
        lookEnd: [4.0, 1.44, 0.15],
      },
      {
        start: 13.05,
        end: 14.85,
        transDur: 0.60,
        posStart: [5.35, 1.92, 3.85],
        posEnd: [5.55, 1.92, 3.85],
        lookStart: [5.45, 1.44, 0.15],
        lookEnd: [5.45, 1.44, 0.15],
      },
      {
        start: 14.85,
        end: 16.4,
        transDur: 0.75,
        posStart: [4.0, 2.38, 5.15],
        posEnd: [4.25, 2.38, 5.15],
        lookStart: [4.0, 1.46, 0.0],
        lookEnd: [4.0, 1.46, 0.0],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 6 (39.0s - 60.0s): ROUND CITY OF BAGHDAD (MADINAT AL-SALAM) REPLICA
// ============================================================================
function createPointedAbbasidDomeGeometry(
  baseRadius: number,
  height: number,
  segments = 24
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(baseRadius * 0.94, 0),
    new THREE.Vector2(baseRadius * 1.01, height * 0.22),
    new THREE.Vector2(baseRadius * 0.96, height * 0.48),
    new THREE.Vector2(baseRadius * 0.72, height * 0.74),
    new THREE.Vector2(baseRadius * 0.34, height * 0.91),
    new THREE.Vector2(0.001, height),
  ];
  return new THREE.LatheGeometry(pts, segments);
}

function createCurvedWallArc(
  rInner: number,
  rOuter: number,
  height: number,
  startTheta: number,
  endTheta: number,
  mat: THREE.Material,
  steps = 36
): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const a = startTheta + (endTheta - startTheta) * (i / steps);
    const x = rOuter * Math.cos(a);
    const y = -rOuter * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = startTheta + (endTheta - startTheta) * (i / steps);
    shape.lineTo(rInner * Math.cos(a), -rInner * Math.sin(a));
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addEdgeLines(mesh, 26, 0x3a2a1a);
  return mesh;
}

function createPalmRosetteGeometry(): THREE.BufferGeometry {
  const frondCount = 7;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let f = 0; f < frondCount; f++) {
    const angle = (f / frondCount) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = -sinA;
    const rz = cosA;

    const baseIdx = positions.length / 3;
    const droopy = f % 2 === 0 ? -0.18 : -0.32;
    const len = 1.02 + (f % 3) * 0.06;
    const hw = 0.25;

    // 4 vertices forming an arched diamond palm frond radiating from origin
    const pts: [number, number, number, number, number][] = [
      [0, 0.04, 0, 0.5, 0],
      [cosA * len * 0.45 - rx * hw, 0.26, sinA * len * 0.45 - rz * hw, 0, 0.5],
      [cosA * len, droopy, sinA * len, 0.5, 1],
      [cosA * len * 0.45 + rx * hw, 0.26, sinA * len * 0.45 + rz * hw, 1, 0.5],
    ];

    for (const [px, py, pz, pu, pv] of pts) {
      positions.push(px, py, pz);
      uvs.push(pu, pv);
    }

    // Dual-face arched ridge triangles (front & underside)
    indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
    indices.push(baseIdx, baseIdx + 2, baseIdx + 3);
    indices.push(baseIdx, baseIdx + 2, baseIdx + 1);
    indices.push(baseIdx, baseIdx + 3, baseIdx + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createBaghdadCityFlythroughScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe6d4b5, 0.0019);

  // Sunlit Mesopotamian desert sky dome
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(440, 40, 24),
    new THREE.MeshBasicMaterial({
      map: createDesertDaySkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyMesh);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 700);

  const hemi = new THREE.HemisphereLight(0xfff8ea, 0x8f7454, 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.55);
  sun.position.set(58, 70, 44);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -85;
  sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 85;
  sun.shadow.camera.bottom = -85;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 230;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // 1. Mesopotamian Alluvial Plain & Irrigated Field Patches
  const plain = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 540),
    new THREE.MeshStandardMaterial({
      map: createMesopotamiaGroundTexture(),
      roughness: 0.94,
    })
  );
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = 0;
  plain.receiveShadow = true;
  scene.add(plain);

  // Distant desert ridges & plateaus behind the Tigris River
  const ridgeConfigs = [
    { z: -158, amp: 14, color: 0xdac29b, seedOff: 0.0 },
    { z: -215, amp: 24, color: 0xcfb58d, seedOff: 1.7 },
  ];
  for (const rc of ridgeConfigs) {
    const ridgeGeo = new THREE.PlaneGeometry(520, 110, 48, 12);
    ridgeGeo.rotateX(-Math.PI / 2);
    const pos = ridgeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const env = Math.max(0, 1 - Math.abs(vz) / 55);
      const h =
        (Math.sin(vx * 0.018 + rc.seedOff) * 0.5 +
          Math.cos(vx * 0.037 - rc.seedOff) * 0.35 +
          1.15) *
        rc.amp *
        0.5 *
        env;
      pos.setY(i, h);
    }
    ridgeGeo.computeVertexNormals();
    const ridge = new THREE.Mesh(
      ridgeGeo,
      new THREE.MeshStandardMaterial({ color: rc.color, roughness: 0.96 })
    );
    ridge.position.set(0, -0.4, rc.z);
    scene.add(ridge);
  }

  // 2. Sweeping Tigris River + Animated Water Normal + Outer Circular Moat
  const waterNormal = createWaterNormalTexture();
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x2974a8,
    emissive: 0x0b2a42,
    emissiveIntensity: 0.2,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.24,
    metalness: 0.26,
  });
  const moatMat = new THREE.MeshStandardMaterial({
    color: 0x1b5c8c,
    emissive: 0x092236,
    emissiveIntensity: 0.22,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.22,
    metalness: 0.28,
  });

  const tigrisCenterZ = (x: number) => -98 + 0.055 * x + Math.sin(x * 0.015) * 4;
  const riverShape = new THREE.Shape();
  const riverHalfW = 9.2;
  const rSteps = 48;
  for (let i = 0; i <= rSteps; i++) {
    const rx = -260 + (520 * i) / rSteps;
    const rz = tigrisCenterZ(rx) + riverHalfW;
    if (i === 0) riverShape.moveTo(rx, -rz);
    else riverShape.lineTo(rx, -rz);
  }
  for (let i = rSteps; i >= 0; i--) {
    const rx = -260 + (520 * i) / rSteps;
    const rz = tigrisCenterZ(rx) - riverHalfW;
    riverShape.lineTo(rx, -rz);
  }
  riverShape.closePath();
  const riverGeo = new THREE.ShapeGeometry(riverShape);
  riverGeo.rotateX(-Math.PI / 2);
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = 0.1;
  scene.add(riverMesh);

  // Outer Circular Moat (r = 63.8 .. 71.2) + Earthen Embankment Rims
  const moatGeo = new THREE.RingGeometry(63.8, 71.2, 96);
  moatGeo.rotateX(-Math.PI / 2);
  const moatMesh = new THREE.Mesh(moatGeo, moatMat);
  moatMesh.position.y = 0.09;
  scene.add(moatMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createExtrudeSandstoneTexture(),
    roughness: 0.86,
  });
  const towerTex = createSandstoneBrickTexture(3, 3);
  const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.85 });
  const sandTrimMat = new THREE.MeshStandardMaterial({ color: 0xc9ab78, roughness: 0.88 });
  const darkPortalMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.92 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  for (const rimR of [63.4, 71.6]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.42, 8, 96), sandTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.42;
    rim.position.y = 0.16;
    scene.add(rim);
  }

  // Low outer earthen berm terrace inside the moat (r = 57.8 .. 63.8)
  const bermGeo = new THREE.RingGeometry(57.8, 63.8, 96);
  bermGeo.rotateX(-Math.PI / 2);
  const berm = new THREE.Mesh(bermGeo, sandTrimMat);
  berm.position.y = 0.46;
  berm.receiveShadow = true;
  scene.add(berm);

  // 3. Diagonal Four Cardinal Gate Angles (45°, 135°, 225°, 315°)
  const GATE_ANGLES = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  // Northeast River Causeway & Bridge (from Back-Right Gate 315° across the Tigris!)
  const neTheta = GATE_ANGLES[3];
  const causeway = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.22, 108),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(1, 24), roughness: 0.86 })
  );
  causeway.position.set(125 * Math.cos(neTheta), 0.14, 125 * Math.sin(neTheta));
  causeway.rotation.y = Math.PI / 2 - neTheta;
  causeway.receiveShadow = true;
  scene.add(causeway);

  const riverBridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 25), towerMat);
  riverBridgeSpan.position.set(126 * Math.cos(neTheta), 0.46, 126 * Math.sin(neTheta));
  riverBridgeSpan.rotation.y = Math.PI / 2 - neTheta;
  riverBridgeSpan.castShadow = true;
  addInkOutline(riverBridgeSpan, 1.015);
  scene.add(riverBridgeSpan);

  // 4. Main Outer Fortified Ring Wall (r = 56.0 .. 58.2, h = 5.0) + 56 Buttresses
  const outerGap = 0.055;
  for (let i = 0; i < 4; i++) {
    const startA = GATE_ANGLES[i] + outerGap;
    const endA = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - outerGap;
    scene.add(createCurvedWallArc(56.0, 58.2, 5.0, startA, endA, wallMat, 36));
    const parapet = createCurvedWallArc(57.8, 58.35, 0.55, startA, endA, sandTrimMat, 36);
    parapet.position.y = 5.0;
    scene.add(parapet);
  }

  // 56 Tapered Sandstone Buttress Bastions around Outer Wall
  const buttressGeo = new THREE.CylinderGeometry(0.88, 1.25, 4.9, 10);
  const buttressInst = new THREE.InstancedMesh(buttressGeo, towerMat, 64);
  buttressInst.castShadow = true;
  buttressInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  for (let i = 0; i < 64 && bIdx < 64; i++) {
    const theta = (i / 64) * Math.PI * 2;
    const nearGate = GATE_ANGLES.some(
      (ga) => Math.abs(Math.atan2(Math.sin(theta - ga), Math.cos(theta - ga))) < 0.09
    );
    if (nearGate) continue;
    dummy.position.set(58.7 * Math.cos(theta), 2.45, 58.7 * Math.sin(theta));
    dummy.rotation.set(0, Math.PI / 2 - theta, 0);
    dummy.scale.set(1.0, 1.0, 1.35);
    dummy.updateMatrix();
    buttressInst.setMatrixAt(bIdx++, dummy.matrix);
  }
  buttressInst.count = bIdx;
  scene.add(buttressInst);

  // 5. Four Monumental Golden-Domed Gatehouses + Moat Causeway Bridges
  const gateDomeGeo = createPointedAbbasidDomeGeometry(1.65, 2.65, 22);
  const aveMat = new THREE.MeshStandardMaterial({
    map: createCourtyardTileTexture(1, 8),
    roughness: 0.85,
  });

  for (const theta of GATE_ANGLES) {
    const rotY = Math.PI / 2 - theta;

    // Outer Golden-Domed Gatehouse
    const gateGroup = new THREE.Group();
    gateGroup.position.set(57.2 * Math.cos(theta), 0, 57.2 * Math.sin(theta));
    gateGroup.rotation.y = rotY;

    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.0, 7.0, 5.0), towerMat);
    tower.position.y = 3.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    addInkOutline(tower, 1.018);
    gateGroup.add(tower);

    const archRecess = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.3, 5.2), darkPortalMat);
    archRecess.position.y = 1.65;
    gateGroup.add(archRecess);

    const parapetTrim = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.5, 5.35), sandTrimMat);
    parapetTrim.position.y = 7.05;
    gateGroup.add(parapetTrim);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 1.1, 8), towerMat);
    drum.position.y = 7.65;
    addInkOutline(drum, 1.022);
    gateGroup.add(drum);

    const dome = new THREE.Mesh(gateDomeGeo, goldMat);
    dome.position.y = 8.15;
    dome.castShadow = true;
    addInkOutline(dome, 1.025);
    gateGroup.add(dome);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.45, 8), goldMat);
    spire.position.y = 11.45;
    gateGroup.add(spire);
    scene.add(gateGroup);

    // Moat Bridge spanning r = 60.5 .. 73.1
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 12.6), towerMat);
    bridge.position.set(66.8 * Math.cos(theta), 0.34, 66.8 * Math.sin(theta));
    bridge.rotation.y = rotY;
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    addInkOutline(bridge, 1.02);
    scene.add(bridge);

    // Radial Paved Avenue (r = 28.0 .. 57.6)
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 29.6), aveMat);
    avenue.position.set(42.8 * Math.cos(theta), 0.08, 42.8 * Math.sin(theta));
    avenue.rotation.y = rotY;
    avenue.receiveShadow = true;
    scene.add(avenue);

    // Inner Sanctuary Pavilion Gatehouse (r = 28.6)
    const innerGate = new THREE.Group();
    innerGate.position.set(28.6 * Math.cos(theta), 0, 28.6 * Math.sin(theta));
    innerGate.rotation.y = rotY;
    const igBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 3.4), towerMat);
    igBody.position.y = 2.2;
    igBody.castShadow = true;
    igBody.receiveShadow = true;
    addInkOutline(igBody, 1.022);
    const igPortal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 3.6), darkPortalMat);
    igPortal.position.y = 1.25;
    const igCap = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.36, 3.65), sandTrimMat);
    igCap.position.y = 4.45;
    innerGate.add(igBody, igPortal, igCap);
    scene.add(innerGate);
  }

  // 6. Middle Circular Wall (r = 45.2 .. 46.5, h = 3.6) & Inner Wall (r = 28.0 .. 29.2, h = 3.1)
  for (let i = 0; i < 4; i++) {
    const startMid = GATE_ANGLES[i] + 0.065;
    const endMid = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - 0.065;
    scene.add(createCurvedWallArc(45.2, 46.5, 3.6, startMid, endMid, wallMat, 32));

    const startIn = GATE_ANGLES[i] + 0.095;
    const endIn = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - 0.095;
    scene.add(createCurvedWallArc(28.0, 29.2, 3.1, startIn, endIn, wallMat, 28));
  }

  // 7. ~750+ Concentric Flat-Roofed Courtyard House Volumes in Outer & Inner Urban Rings
  const houseSideMat = new THREE.MeshStandardMaterial({ color: 0xd6b888, roughness: 0.88 });
  const houseRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.84 });
  const houseMats = [
    houseSideMat,
    houseSideMat,
    houseRoofMat,
    houseSideMat,
    houseSideMat,
    houseSideMat,
  ];
  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0x3b2d21, roughness: 0.96 });

  const rand = mulberry32(939);
  const maxHouses = 620;
  const maxCourtyards = 500;
  const maxWings = 260;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const houseInst = new THREE.InstancedMesh(unitBox, houseMats, maxHouses);
  houseInst.castShadow = true;
  houseInst.receiveShadow = true;
  const courtyardInst = new THREE.InstancedMesh(unitBox, courtyardMat, maxCourtyards);
  const upperWingInst = new THREE.InstancedMesh(unitBox, houseMats, maxWings);
  upperWingInst.castShadow = true;

  const tints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf8efe0),
    new THREE.Color(0xefe0c6),
    new THREE.Color(0xe6d3b3),
  ];

  const urbanRings = [
    { r: 54.1, minSkip: 0.088, hBase: 2.1 },
    { r: 51.3, minSkip: 0.09, hBase: 2.3 },
    { r: 48.2, minSkip: 0.094, hBase: 2.0 },
    { r: 42.0, minSkip: 0.104, hBase: 2.4 },
    { r: 38.4, minSkip: 0.11, hBase: 2.2 },
    { r: 34.8, minSkip: 0.118, hBase: 2.3 },
    { r: 31.2, minSkip: 0.128, hBase: 2.0 },
  ];

  let hIdx = 0;
  let cIdx = 0;
  let wIdx = 0;
  const smallDomes: { x: number; y: number; z: number }[] = [];

  for (const band of urbanRings) {
    const circ = 2 * Math.PI * band.r;
    const count = Math.floor(circ / 3.15);
    for (let i = 0; i < count && hIdx < maxHouses; i++) {
      const theta = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.008;
      const nearAve = GATE_ANGLES.some(
        (ga) => Math.abs(Math.atan2(Math.sin(theta - ga), Math.cos(theta - ga))) < band.minSkip
      );
      if (nearAve) continue;

      const radJitter = band.r + (rand() - 0.5) * 0.45;
      const hx = radJitter * Math.cos(theta);
      const hz = radJitter * Math.sin(theta);
      const w = 2.25 + rand() * 0.85;
      const d = 2.1 + rand() * 0.65;
      const h = band.hBase + (rand() - 0.35) * 0.95;

      dummy.position.set(hx, h * 0.5, hz);
      dummy.rotation.set(0, Math.PI / 2 - theta, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      houseInst.setMatrixAt(hIdx, dummy.matrix);
      houseInst.setColorAt(hIdx, tints[Math.floor(rand() * tints.length)]);
      hIdx++;

      if (rand() > 0.2 && cIdx < maxCourtyards) {
        dummy.position.set(hx, h + 0.04, hz);
        dummy.rotation.set(0, Math.PI / 2 - theta, 0);
        dummy.scale.set(w * 0.52, 0.12, d * 0.52);
        dummy.updateMatrix();
        courtyardInst.setMatrixAt(cIdx++, dummy.matrix);
      }

      if (rand() > 0.58 && wIdx < maxWings) {
        const wingH = h + 0.65 + rand() * 0.45;
        const offTan = (rand() > 0.5 ? 1 : -1) * w * 0.24;
        const wx = hx - Math.sin(theta) * offTan;
        const wz = hz + Math.cos(theta) * offTan;
        dummy.position.set(wx, wingH * 0.5, wz);
        dummy.rotation.set(0, Math.PI / 2 - theta, 0);
        dummy.scale.set(w * 0.42, wingH, d * 0.48);
        dummy.updateMatrix();
        upperWingInst.setMatrixAt(wIdx, dummy.matrix);
        upperWingInst.setColorAt(wIdx, tints[Math.floor(rand() * tints.length)]);
        wIdx++;

        if (rand() > 0.92 && smallDomes.length < 18) {
          smallDomes.push({ x: wx, y: wingH, z: wz });
        }
      }
    }
  }
  houseInst.count = hIdx;
  if (houseInst.instanceColor) houseInst.instanceColor.needsUpdate = true;
  courtyardInst.count = cIdx;
  upperWingInst.count = wIdx;
  if (upperWingInst.instanceColor) upperWingInst.instanceColor.needsUpdate = true;
  scene.add(houseInst, courtyardInst, upperWingInst);

  // Sparse golden quarter-mosque mini-domes matching reference Round City silhouette
  const miniDomeGeo = new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const miniDomeInst = new THREE.InstancedMesh(miniDomeGeo, goldMat, smallDomes.length);
  smallDomes.forEach((sd, idx) => {
    dummy.position.set(sd.x, sd.y, sd.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    miniDomeInst.setMatrixAt(idx, dummy.matrix);
  });
  scene.add(miniDomeInst);

  // 8. Central Lush Date-Palm Oasis Park (r = 0 .. 28.0)
  const oasisGeo = new THREE.CircleGeometry(28.1, 72);
  oasisGeo.rotateX(-Math.PI / 2);
  const oasisFloor = new THREE.Mesh(
    oasisGeo,
    new THREE.MeshStandardMaterial({
      map: createOasisGardenTexture(),
      roughness: 0.9,
    })
  );
  oasisFloor.position.y = 0.08;
  oasisFloor.receiveShadow = true;
  scene.add(oasisFloor);

  // ~260 Instanced Date Palms outside Central Palace Plaza (r = 12.2 .. 26.8)
  const palmPositions: { x: number; z: number; h: number; leanX: number; leanZ: number }[] = [];
  for (let i = 0; i < 420 && palmPositions.length < 260; i++) {
    const r = 12.2 + Math.sqrt(rand()) * 14.5;
    const theta = rand() * Math.PI * 2;
    const px = r * Math.cos(theta);
    const pz = r * Math.sin(theta);

    // Keep all 4 diagonal garden walkways completely clear
    const onWalkway = GATE_ANGLES.some(
      (ga) => Math.abs(px * Math.sin(ga) - pz * Math.cos(ga)) < 2.5
    );
    if (onWalkway) continue;

    palmPositions.push({
      x: px,
      z: pz,
      h: 2.7 + rand() * 1.9,
      leanX: (rand() - 0.5) * 0.14,
      leanZ: (rand() - 0.5) * 0.14,
    });
  }

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.2, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0x724a2a, roughness: 0.9 }),
    palmPositions.length
  );
  trunkInst.castShadow = true;

  const crownInst = new THREE.InstancedMesh(
    createPalmRosetteGeometry(),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide }),
    palmPositions.length
  );
  crownInst.castShadow = true;

  const palmGreens = [
    new THREE.Color(0x3a6e34),
    new THREE.Color(0x4c8240),
    new THREE.Color(0x2f5a2b),
    new THREE.Color(0x5e8d44),
  ];

  palmPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.h * 0.5 + 0.08, p.z);
    dummy.rotation.set(p.leanX, 0, p.leanZ);
    dummy.scale.set(1, p.h, 1);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    const topX = p.x + Math.sin(p.leanZ) * p.h * 0.45;
    const topZ = p.z - Math.sin(p.leanX) * p.h * 0.45;
    dummy.position.set(topX, p.h + 0.04, topZ);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(1.35 + (p.h - 2.7) * 0.35);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setColorAt(idx, palmGreens[idx % palmGreens.length]);
  });
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  scene.add(trunkInst, crownInst);

  // ~100 Low Rounded Olive Bushes tucked among palms
  const shrubInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.65, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x467335, roughness: 0.88 }),
    100
  );
  shrubInst.castShadow = true;
  let sIdx = 0;
  for (let i = 0; i < 160 && sIdx < 100; i++) {
    const r = 12.6 + rand() * 13.8;
    const theta = rand() * Math.PI * 2;
    const sx = r * Math.cos(theta);
    const sz = r * Math.sin(theta);
    const onWalkway = GATE_ANGLES.some(
      (ga) => Math.abs(sx * Math.sin(ga) - sz * Math.cos(ga)) < 2.5
    );
    if (onWalkway) continue;
    dummy.position.set(sx, 0.36, sz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(0.9 + rand() * 0.65, 0.65 + rand() * 0.35, 0.9 + rand() * 0.65);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(sIdx++, dummy.matrix);
  }
  shrubInst.count = sIdx;
  scene.add(shrubInst);

  // 9. Central Palace of the Golden Gate & Iconic Turquoise-Domed Bayt al-Hikmah
  const plazaPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(14.5, 0.28, 14.5),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(5, 5), roughness: 0.85 })
  );
  plazaPlatform.position.set(0, 0.14, 0);
  plazaPlatform.receiveShadow = true;
  addEdgeLines(plazaPlatform, 30, 0x7a5c3a);
  scene.add(plazaPlatform);

  const palacePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.78 });
  const palaceHall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.8, 6.4), palacePlasterMat);
  palaceHall.position.set(0, 2.18, -3.0);
  palaceHall.castShadow = true;
  palaceHall.receiveShadow = true;
  addInkOutline(palaceHall, 1.012);
  scene.add(palaceHall);

  const palaceCornice = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.34, 6.8), goldMat);
  palaceCornice.position.set(0, 4.12, -3.0);
  scene.add(palaceCornice);

  // Front & Side Arched Colonnade Recesses on Central Palace
  for (const ax of [-2.8, 0, 2.8]) {
    const h = ax === 0 ? 2.4 : 1.95;
    const w = ax === 0 ? 1.85 : 1.15;
    const arch = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.28), darkPortalMat);
    arch.position.set(ax, 0.28 + h * 0.5, 0.24);
    const archTop = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.5, w * 0.5, 0.28, 16),
      darkPortalMat
    );
    archTop.rotation.x = Math.PI / 2;
    archTop.position.set(ax, 0.28 + h, 0.24);
    scene.add(arch, archTop);
  }
  for (const side of [-1, 1]) {
    for (const sz of [-4.2, -1.8]) {
      const sArch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 1.15), darkPortalMat);
      sArch.position.set(side * 4.84, 1.18, sz);
      const sTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.575, 0.575, 0.28, 14),
        darkPortalMat
      );
      sTop.rotation.z = Math.PI / 2;
      sTop.position.set(side * 4.84, 2.08, sz);
      scene.add(sArch, sTop);
    }
  }

  // Two Smaller Warm-Sandstone Auxiliary Wings Flanking the Palace (Reference Image detail)
  const wingRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 4.4), towerMat);
  wingRight.position.set(6.2, 1.65, -2.6);
  wingRight.castShadow = true;
  wingRight.receiveShadow = true;
  addInkOutline(wingRight, 1.018);
  scene.add(wingRight);

  const wingLeftRear = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.35, 3.2), towerMat);
  wingLeftRear.position.set(-5.9, 1.45, -4.4);
  wingLeftRear.castShadow = true;
  wingLeftRear.receiveShadow = true;
  addInkOutline(wingLeftRear, 1.018);
  scene.add(wingLeftRear);

  // Tall Turquoise-Cyan Pointed Abbasid Dome + White Stone Drum + Gold Finial
  const palaceDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 1.1, 24), palacePlasterMat);
  palaceDrum.position.set(0, 4.78, -3.0);
  addInkOutline(palaceDrum, 1.02);
  scene.add(palaceDrum);

  const turquoiseDomeMat = new THREE.MeshStandardMaterial({
    color: 0x1ea3a8,
    emissive: 0x0a3d42,
    emissiveIntensity: 0.2,
    roughness: 0.25,
    metalness: 0.28,
  });
  const centralDome = new THREE.Mesh(
    createPointedAbbasidDomeGeometry(2.35, 3.65, 28),
    turquoiseDomeMat
  );
  centralDome.position.set(0, 5.28, -3.0);
  centralDome.castShadow = true;
  addInkOutline(centralDome, 1.022);
  scene.add(centralDome);

  const centralSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.6, 10), goldMat);
  centralSpire.position.set(0, 9.55, -3.0);
  scene.add(centralSpire);

  // 10. Interactive Courtyard Scholars & Props on Raised Palace Plaza (y = 0.28)
  const plazaY = 0.28;

  const heroCodex = createBookMesh(1.05, 0.22, 1.38, 0x8b261d, true);
  heroCodex.position.set(0, 2.9, 1.4);
  scene.add(heroCodex);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 1.05, 20), towerMat);
  pedestal.position.set(0, plazaY + 0.525, 3.8);
  pedestal.castShadow = true;
  addInkOutline(pedestal, 1.03);
  scene.add(pedestal);

  const armillary = new THREE.Group();
  armillary.position.set(0, plazaY + 1.85, 3.8);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 12, 32), goldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 12, 32), goldMat);
  ring2.rotation.y = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 12, 28), goldMat);
  ring3.rotation.x = Math.PI / 3;
  armillary.add(ring1, ring2, ring3, new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), goldMat));
  scene.add(armillary);

  const plazaTable = createTableWithLegs(
    2.1,
    0.78,
    1.15,
    new THREE.MeshStandardMaterial({ map: createWoodPlankTexture(), roughness: 0.8 })
  );
  plazaTable.position.set(-3.4, plazaY, 3.8);
  scene.add(plazaTable);

  const tableBook = createBookMesh(0.48, 0.12, 0.36, 0x8b261d, true);
  tableBook.position.set(-3.4, plazaY + 0.84, 3.8);
  scene.add(tableBook);

  // 8 Zero-Clipping Interactive Bean Scholars on Plaza (strict clearance >= 0.56m from props)
  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunain.root.position.set(4.8, plazaY, 5.1);
  scene.add(hunain.root);

  const scholarA = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking' });
  scholarA.root.position.set(-5.05, plazaY, 3.8);
  scholarA.root.rotation.y = Math.PI * 0.48;
  scene.add(scholarA.root);

  const scholarB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  scholarB.root.position.set(-1.75, plazaY, 3.8);
  scholarB.root.rotation.y = -Math.PI * 0.48;
  scene.add(scholarB.root);

  const astronomer = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'talking' });
  astronomer.root.position.set(1.5, plazaY, 2.95);
  astronomer.root.rotation.y = -0.75;
  scene.add(astronomer.root);

  const astrolabePeer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  astrolabePeer.root.position.set(1.85, plazaY, 4.45);
  astrolabePeer.root.rotation.y = -2.3;
  scene.add(astrolabePeer.root);

  const walker1 = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  walker1.root.position.set(-5.2, plazaY, 6.2);
  scene.add(walker1.root);

  const walker2 = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'talking' });
  walker2.root.position.set(3.2, plazaY, 1.6);
  walker2.root.rotation.y = -0.55;
  scene.add(walker2.root);

  const greeter = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'neutral' });
  greeter.root.position.set(2.3, plazaY, 5.95);
  greeter.root.rotation.y = 1.25;
  scene.add(greeter.root);

  const update = (t: number) => {
    waterNormal.offset.set(t * 0.015, t * 0.01);

    heroCodex.rotation.y = t * 0.85;
    heroCodex.rotation.x = 0.25;
    heroCodex.position.y = 2.9 + Math.sin(t * 2.4) * 0.14;

    ring1.rotation.y = t * 0.55;
    ring2.rotation.x = t * 0.75;
    ring3.rotation.z = t * 0.95;

    hunain.setWalkLook(t, Math.sin(t * 2.0) * 0.22, 0, 5.4);
    hunain.root.position.x = 4.8 - Math.min(1.2, t * 0.06);
    hunain.root.rotation.y = -Math.PI * 0.45;

    greeter.setExplain(t, 0.3);
    scholarA.setPoint(t, 1, 0.2);
    scholarB.setExplain(t, 1.4);
    astronomer.setPoint(t, 1, 0.6);
    astrolabePeer.setTalk(t, 1.8);

    walker1.setWalkLook(t, Math.sin(t * 1.8) * 0.25, 0, 4.8);
    walker1.root.position.x = -5.2 + Math.min(2.6, t * 0.12);
    walker1.root.rotation.y = Math.PI * 0.45;
    walker2.setTalk(t, 0.9);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 3.40,
        transDur: 0,
        posStart: [0.0, 54.0, 106.0],
        posEnd: [2.8, 54.0, 106.0],
        lookStart: [0.0, 1.5, -9.0],
        lookEnd: [0.0, 1.5, -9.0],
      },
      {
        start: 3.40,
        end: 7.60,
        transDur: 1.05,
        arcLiftY: 2.5,
        posStart: [-14.0, 17.5, 34.0],
        posEnd: [-8.5, 17.5, 34.0],
        lookStart: [0.0, 3.0, -2.5],
        lookEnd: [0.0, 3.0, -2.5],
      },
      {
        start: 7.60,
        end: 11.80,
        transDur: 1.05,
        arcLiftY: 3.2,
        posStart: [0.4, 3.9, 11.6],
        posEnd: [-2.0, 3.9, 11.2],
        lookStart: [0.0, 2.35, 1.4],
        lookEnd: [-1.0, 2.35, 1.4],
      },
      {
        start: 11.80,
        end: 15.80,
        transDur: 0.85,
        posStart: [3.2, 3.2, 10.6],
        posEnd: [1.8, 3.4, 11.0],
        lookStart: [1.6, 1.9, 3.4],
        lookEnd: [0.8, 2.1, 2.2],
      },
      {
        start: 15.80,
        end: 21.0,
        transDur: 1.05,
        arcLiftY: 1.8,
        posStart: [-1.6, 6.8, 16.2],
        posEnd: [1.6, 6.8, 16.2],
        lookStart: [0.0, 2.8, -1.2],
        lookEnd: [0.0, 2.8, -1.2],
      },
    ]);
  };

  return { scene, camera, update };
}
