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
  createLatticeWindowTexture,
  createMaharDistancePillSprite,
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

  // Continuous multi-waypoint dolly + 75° orbit spline (NEVER static!)
  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 2.25, 3.6),   // 0s: tracking left side ahead of Hunain
    new THREE.Vector3(-0.6, 2.05, 3.4),   // 3.5s: gliding alongside Hunain past bookshelves
    new THREE.Vector3(3.8, 1.95, 2.9),    // 6.2s: sweeping orbit around right side
    new THREE.Vector3(1.15, 1.82, 2.35),  // 8.5s: swinging back into expressive 3/4 medium
    new THREE.Vector3(1.85, 1.75, 1.95),  // 10.6s: continuing smooth push-in
  ]);
  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 1.35, -1.5),
    new THREE.Vector3(0.4, 1.42, -1.6),
    new THREE.Vector3(2.4, 1.48, -1.7),
    new THREE.Vector3(2.25, 1.44, -1.65),
    new THREE.Vector3(2.45, 1.42, -1.75),
  ]);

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

    const u = THREE.MathUtils.clamp(t / 10.6, 0, 1);
    camera.position.copy(camPosCurve.getPointAt(u));
    camera.lookAt(camLookCurve.getPointAt(u));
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
  const camCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 1.56, -1.25), // over-the-shoulder seeing glowing phone screen
    new THREE.Vector3(-1.85, 1.62, 0.85),  // swinging smoothly around side
    new THREE.Vector3(0.45, 1.66, 2.75),   // front 3/4 view
    new THREE.Vector3(1.25, 1.72, 2.95),   // continuing dynamic arc
  ]);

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

    const u = THREE.MathUtils.clamp(t / 3.6, 0, 1);
    camera.position.copy(camCurve.getPointAt(u));
    camera.lookAt(0.12 * u, THREE.MathUtils.lerp(1.12, 1.34, u), 0.2);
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

  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 2.25, 1.95), // high left 3/4 showing room, stool & reference codex
    new THREE.Vector3(-0.35, 1.88, 2.45), // sweeping across front
    new THREE.Vector3(1.85, 1.62, 1.65),  // swooping down to right close-up on pen & ink
  ]);
  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.95, -0.45),
    new THREE.Vector3(0, 0.98, -0.35),
    new THREE.Vector3(0.05, 0.92, -0.25),
  ]);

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

    const u = THREE.MathUtils.clamp(t / 3.8, 0, 1);
    camera.position.copy(camPosCurve.getPointAt(u));
    camera.lookAt(camLookCurve.getPointAt(u));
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

  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.5, 13.0, 12.8),   // over Baghdad / Mesopotamia
    new THREE.Vector3(0.0, 13.8, 12.0),   // banking northwest over Harran
    new THREE.Vector3(-5.2, 13.2, 12.6),  // gliding over Damaskus & Levant coast
    new THREE.Vector3(-11.2, 11.4, 13.8), // diving toward Alexandria & Nile Delta!
  ]);
  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.8, 0.2, -1.2),
    new THREE.Vector3(-0.8, 0.2, -2.0),
    new THREE.Vector3(-5.5, 0.2, -0.6),
    new THREE.Vector3(-11.5, 0.2, 1.4),
  ]);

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

    const u = THREE.MathUtils.clamp(t / 4.6, 0, 1);
    camera.position.copy(camPosCurve.getPointAt(u));
    camera.lookAt(camLookCurve.getPointAt(u));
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

    // Explicit time-synchronized camera phases (avoids CatmullRom arc-length drift!)
    if (t < 5.6) {
      // 0..5.6s: dynamic orbiting push-in locked cleanly on BOTH Room A actors + '?'
      const pA = THREE.MathUtils.smoothstep(t, 0.0, 5.6);
      camera.position.set(
        THREE.MathUtils.lerp(-5.8, -3.5, pA),
        THREE.MathUtils.lerp(2.45, 2.08, pA),
        THREE.MathUtils.lerp(4.45, 3.75, pA)
      );
      camera.lookAt(-4.5, THREE.MathUtils.lerp(1.32, 1.22, pA), 0.0);
    } else if (t < 8.2) {
      // 5.6..8.2s: fluid continuous dolly glide past crimson columns from Room A into Room B!
      const pPan = THREE.MathUtils.smoothstep(t, 5.6, 8.2);
      camera.position.set(
        THREE.MathUtils.lerp(-3.5, 2.8, pPan),
        THREE.MathUtils.lerp(2.08, 2.05, pPan),
        THREE.MathUtils.lerp(3.75, 3.55, pPan)
      );
      camera.lookAt(
        THREE.MathUtils.lerp(-4.5, 4.0, pPan),
        THREE.MathUtils.lerp(1.22, 1.28, pPan),
        THREE.MathUtils.lerp(0.0, -0.2, pPan)
      );
    } else {
      // 8.2..16.4s: continuous sweep tracking Card 01 -> Card 02 -> Card 03 -> rising pull-back
      const pB = THREE.MathUtils.smoothstep(t, 8.2, 16.4);
      const orbit = Math.sin((t - 8.2) * 0.55) * 0.75;
      camera.position.set(
        2.8 + pB * 2.1 + orbit,
        THREE.MathUtils.lerp(2.05, 2.48, pB),
        THREE.MathUtils.lerp(3.55, 5.35, pB)
      );
      camera.lookAt(
        THREE.MathUtils.lerp(3.5, 4.1, pB),
        THREE.MathUtils.lerp(1.35, 1.56, pB),
        THREE.MathUtils.lerp(-0.1, 0.05, pB)
      );
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 6 (39.0s - 60.0s): SPRAWLING 650-BUILDING BAGHDAD METROPOLIS (REF 1)
// ============================================================================
export function createBaghdadCityFlythroughScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe3a876, 0.0038);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 460);

  const hemi = new THREE.HemisphereLight(0xffdfb5, 0x5c4433, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffbe75, 1.52);
  sun.position.set(-28, 28, -32);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  scene.add(sun);

  // 1. Wide Shimmering Tigris River Foreground (Ref Image 1 sunset water!)
  const waterNormal = createWaterNormalTexture();
  const river = createOceanWater(0x4b5f82, waterNormal);
  river.mesh.position.set(0, -0.05, 0);
  scene.add(river.mesh);

  // 2. Massive City Ground Platform behind the riverfront wall (z = 14..-96)
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 120),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(32, 16), roughness: 0.86 })
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, 0.08, -46);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // 3. Continuous 180-unit Fortified Waterfront Wall + 14 Watchtowers + Shoreline Boulders (Ref Image 1!)
  const wallTex = createSandstoneBrickTexture(20, 2);
  const towerTex = createSandstoneBrickTexture(4, 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.25 });
  const tealDomeMat = new THREE.MeshStandardMaterial({ color: 0x1b6d6b, roughness: 0.38, metalness: 0.25 });

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(86, 4.2, 1.8), wallMat);
    wing.position.set(side * 46.5, 2.1, 14.0);
    wing.castShadow = true;
    wing.receiveShadow = true;
    addInkOutline(wing, 1.005);
    scene.add(wing);
  }
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.8, 2.0), towerMat);
  gateLintel.position.set(0, 4.2, 14.0);
  addInkOutline(gateLintel, 1.015);
  scene.add(gateLintel);

  const gateArchGold = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.22, 10, 28, Math.PI), goldMat);
  gateArchGold.position.set(0, 1.8, 15.05);
  scene.add(gateArchGold);

  // 14 Watchtowers along the waterfront wall
  for (let tx = -84; tx <= 84; tx += 14) {
    if (Math.abs(tx) < 5) continue;
    const tw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.8, 3.2), towerMat);
    tw.position.set(tx, 2.9, 14.2);
    tw.castShadow = true;
    addInkOutline(tw, 1.015);
    scene.add(tw);
  }

  // Shoreline rocks along z = 15.6 (leave central gate x in [-4.5, 4.5] clear!)
  const rand = mulberry32(939);
  const rockGeo = new THREE.SphereGeometry(0.9, 10, 8);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9b8265, roughness: 0.92 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 70);
  const dummy = new THREE.Object3D();
  let rIdx = 0;
  for (let i = 0; i < 70; i++) {
    const rx = -85 + i * 2.45 + (rand() - 0.5) * 1.1;
    if (Math.abs(rx) < 4.4) continue;
    dummy.position.set(rx, 0.2, 15.6 + (rand() - 0.5) * 0.9);
    dummy.scale.set(1.2 + rand() * 0.8, 0.5 + rand() * 0.4, 0.9 + rand() * 0.5);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    rocks.setMatrixAt(rIdx++, dummy.matrix);
  }
  rocks.count = rIdx;
  scene.add(rocks);

  // 4. 650+ Instanced City Houses + Terracotta/Domed Roofs stretching to the horizon (Ref Image 1!)
  const maxHouses = 650;
  const houseGeo = new THREE.BoxGeometry(3.2, 1.0, 3.0);
  const houseInst = new THREE.InstancedMesh(
    houseGeo,
    new THREE.MeshStandardMaterial({ color: 0xe6cb9e, roughness: 0.86 }),
    maxHouses
  );
  const roofGeo = new THREE.ConeGeometry(2.45, 1.35, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roofInst = new THREE.InstancedMesh(
    roofGeo,
    new THREE.MeshStandardMaterial({ color: 0xc24c32, roughness: 0.78 }),
    maxHouses
  );
  houseInst.castShadow = true;
  houseInst.receiveShadow = true;

  let hIdx = 0;
  for (let gz = 10; gz >= -82 && hIdx < maxHouses; gz -= 4.6) {
    for (let gx = -84; gx <= 84 && hIdx < maxHouses; gx += 4.6) {
      // Reserve central grand plaza & Bayt al-Hikmah corridor!
      if (Math.abs(gx) < 11.5 && gz >= -18 && gz <= 13) continue;
      if (Math.abs(gx) < 3.8 && gz > -18) continue;

      const x = gx + (rand() - 0.5) * 1.1;
      const z = gz + (rand() - 0.5) * 1.1;
      const hScale = 2.0 + rand() * 2.4;
      const wScale = 0.78 + rand() * 0.42;

      dummy.position.set(x, hScale * 0.5 + 0.08, z);
      dummy.scale.set(wScale, hScale, 0.78 + rand() * 0.42);
      dummy.rotation.y = (rand() - 0.5) * 0.25;
      dummy.updateMatrix();
      houseInst.setMatrixAt(hIdx, dummy.matrix);

      dummy.position.set(x, hScale + 0.72, z);
      dummy.scale.set(wScale, 0.9 + rand() * 0.4, 0.78 + rand() * 0.42);
      dummy.updateMatrix();
      roofInst.setMatrixAt(hIdx, dummy.matrix);

      hIdx++;
    }
  }
  houseInst.count = hIdx;
  roofInst.count = hIdx;
  scene.add(houseInst, roofInst);

  // Distant multi-arched aqueduct along background horizon (z = -56, Ref Image 1!)
  for (let ax = -72; ax <= 72; ax += 6) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.5, 1.4), towerMat);
    pier.position.set(ax, 2.75, -56);
    scene.add(pier);
  }
  const aqueductDeck = new THREE.Mesh(new THREE.BoxGeometry(150, 1.4, 1.6), wallMat);
  aqueductDeck.position.set(0, 5.8, -56);
  scene.add(aqueductDeck);

  // 28 Sleek Curved-Hull Wooden Sailing Boats gliding on the Tigris River (Ref Image 1!)
  const boatShape = new THREE.Shape();
  boatShape.moveTo(0, -2.6);
  boatShape.quadraticCurveTo(0.9, -1.2, 0.82, 0.4);
  boatShape.quadraticCurveTo(0.7, 1.9, 0, 2.7);
  boatShape.quadraticCurveTo(-0.7, 1.9, -0.82, 0.4);
  boatShape.quadraticCurveTo(-0.9, -1.2, 0, -2.6);
  const sleekHullGeo = new THREE.ExtrudeGeometry(boatShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 14,
  });
  sleekHullGeo.rotateX(Math.PI / 2);

  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.78 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, side: THREE.DoubleSide });
  const fleet: { group: THREE.Group; baseX: number; baseZ: number; speed: number; phase: number }[] = [];

  for (let i = 0; i < 28; i++) {
    const row = Math.floor(i / 7);
    const col = i % 7;
    let bx = -40 + col * 13.0 + (row % 2) * 5.6 + (rand() - 0.5) * 3.0;
    if (Math.abs(bx) < 5.5 && row === 0) bx += bx >= 0 ? 6.2 : -6.2;
    const bz = 22 + row * 9.5 + (rand() - 0.5) * 2.8;

    const bg = new THREE.Group();
    const hull = new THREE.Mesh(sleekHullGeo, boatHullMat);
    hull.position.y = 0.72;
    addInkOutline(hull, 1.03);
    bg.add(hull);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), boatHullMat);
    mast.position.y = 2.5;
    bg.add(mast);

    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 8), boatHullMat);
    yard.rotation.z = Math.PI / 2;
    yard.position.y = 4.05;
    bg.add(yard);

    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.35), sailMat);
    sail.position.set(0, 2.88, 0.1);
    bg.add(sail);

    bg.position.set(bx, 0, bz);
    bg.rotation.y = (rand() - 0.5) * 0.24;
    scene.add(bg);
    fleet.push({ group: bg, baseX: bx, baseZ: bz, speed: 0.45 + rand() * 0.35, phase: rand() * 6 });
  }

  // 5. Monumental Central Bayt al-Hikmah Complex & Courtyard (x = 0, z = -12)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(13, 5.4, 7.6), towerMat);
  hall.position.set(0, 2.78, -12.5);
  hall.castShadow = true;
  addInkOutline(hall, 1.01);
  scene.add(hall);

  const hallDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.6, 24), towerMat);
  hallDrum.position.set(0, 6.2, -12.5);
  scene.add(hallDrum);

  const hallDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    tealDomeMat
  );
  hallDome.position.set(0, 6.9, -12.5);
  hallDome.castShadow = true;
  addInkOutline(hallDome, 1.018);
  scene.add(hallDome);

  const hallFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.5, 10), goldMat);
  hallFinial.position.set(0, 10.9, -12.5);
  scene.add(hallFinial);

  for (const side of [-1, 1]) {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 9.5, 16), towerMat);
    min.position.set(side * 8.5, 4.75, -11.5);
    addInkOutline(min, 1.018);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 16), goldMat);
    cap.position.set(side * 8.5, 10.4, -11.5);
    scene.add(min, cap);
  }

  // Palms lining central plaza
  for (const [px, pz] of [
    [-7.2, 6.5],
    [7.2, 6.5],
    [-7.2, -5.8],
    [7.2, -5.8],
  ]) {
    const palm = createPalmTree(4.6, px < 0 ? -0.2 : 0.2);
    palm.position.set(px, 0.08, pz);
    scene.add(palm);
  }

  // Hero hovering golden Greek medical codex + Rotating Brass Armillary Sphere
  const heroCodex = createBookMesh(1.15, 0.24, 1.5, 0x8b261d, true);
  heroCodex.position.set(0, 2.8, -6.2);
  scene.add(heroCodex);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 1.05, 20), towerMat);
  pedestal.position.set(0, 0.6, -1.2);
  pedestal.castShadow = true;
  addInkOutline(pedestal, 1.03);
  scene.add(pedestal);

  const armillary = new THREE.Group();
  armillary.position.set(0, 1.94, -1.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 12, 32), goldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 12, 32), goldMat);
  ring2.rotation.y = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 12, 28), goldMat);
  ring3.rotation.x = Math.PI / 3;
  armillary.add(ring1, ring2, ring3, new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), goldMat));
  scene.add(armillary);

  // 8 Interactive Scholars in the Courtyard (ZERO clipping!)
  const plazaTable = createTableWithLegs(
    2.1,
    0.78,
    1.15,
    new THREE.MeshStandardMaterial({ map: createWoodPlankTexture(), roughness: 0.8 })
  );
  plazaTable.position.set(-3.4, 0.08, -0.8);
  scene.add(plazaTable);

  const tableBook = createBookMesh(0.48, 0.12, 0.36, 0x8b261d, true);
  tableBook.position.set(-3.4, 0.92, -0.8);
  scene.add(tableBook);

  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunain.root.position.set(3.2, 0.08, 2.4);
  scene.add(hunain.root);

  const scholarA = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking' });
  scholarA.root.position.set(-4.88, 0.08, -0.8);
  scholarA.root.rotation.y = Math.PI * 0.48;
  scene.add(scholarA.root);

  const scholarB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  scholarB.root.position.set(-1.92, 0.08, -0.8);
  scholarB.root.rotation.y = -Math.PI * 0.48;
  scene.add(scholarB.root);

  const astronomer = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'talking' });
  astronomer.root.position.set(1.55, 0.08, -1.6);
  astronomer.root.rotation.y = -0.5;
  scene.add(astronomer.root);

  const astrolabePeer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  astrolabePeer.root.position.set(1.55, 0.08, -0.1);
  astrolabePeer.root.rotation.y = -2.2;
  scene.add(astrolabePeer.root);

  const walker1 = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  walker1.root.position.set(-3.2, 0.08, 4.8);
  scene.add(walker1.root);

  const walker2 = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'talking' });
  walker2.root.position.set(2.8, 0.08, -4.6);
  walker2.root.rotation.y = -0.4;
  scene.add(walker2.root);

  const greeter = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'neutral' });
  greeter.root.position.set(0.9, 0.08, 2.2);
  greeter.root.rotation.y = 1.25;
  scene.add(greeter.root);

  // 21-Second Continuous Helicopter-to-Courtyard Spline (Ref Image 1 -> Courtyard, ALWAYS moving!)
  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-18, 12.5, 52),  // 0s: sweeping low over 28 sailing boats on sunset Tigris River
    new THREE.Vector3(6.0, 14.5, 38),  // 5s: climbing smoothly to show 650-building walled metropolis
    new THREE.Vector3(0.0, 7.6, 17),   // 8.5s: banking over waterfront wall & grand arched gate
    new THREE.Vector3(1.5, 3.8, 2.5),  // 13s: gliding down grand avenue past hovering codex & armillary
    new THREE.Vector3(-2.6, 2.4, 4.8), // 16.5s: orbiting briskly at courtyard level among 8 scholars
    new THREE.Vector3(2.8, 4.4, 7.6),  // 21s: rising sweeping crane finale
  ]);
  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.2, 2.0),
    new THREE.Vector3(0, 3.5, -10.0),
    new THREE.Vector3(0, 3.2, -8.0),
    new THREE.Vector3(0, 2.2, -4.5),
    new THREE.Vector3(-0.4, 1.45, -1.0),
    new THREE.Vector3(0, 2.2, -3.2),
  ]);

  const update = (t: number) => {
    river.update(t);
    for (const f of fleet) {
      f.group.position.z = f.baseZ - t * f.speed;
      f.group.position.y = Math.sin(t * 2.2 + f.phase) * 0.06;
    }

    heroCodex.rotation.y = t * 0.85;
    heroCodex.rotation.x = 0.25;
    heroCodex.position.y = 2.8 + Math.sin(t * 2.4) * 0.14;

    ring1.rotation.y = t * 0.55;
    ring2.rotation.x = t * 0.75;
    ring3.rotation.z = t * 0.95;

    // 8 Interactive Scholars
    hunain.setWalkLook(t, Math.sin(t * 2.0) * 0.22, 0, 5.4);
    hunain.root.position.x = 3.2 - Math.min(1.1, t * 0.08);
    hunain.root.rotation.y = -Math.PI * 0.46;

    greeter.setExplain(t, 0.3);
    scholarA.setPoint(t, 1, 0.2);
    scholarB.setExplain(t, 1.4);
    astronomer.setPoint(t, 1, 0.6);
    astrolabePeer.setTalk(t, 1.8);

    walker1.setWalkLook(t, Math.sin(t * 1.8) * 0.25, 0, 4.8);
    walker1.root.position.x = -3.2 + t * 0.12;
    walker1.root.rotation.y = Math.PI * 0.45;
    walker2.setTalk(t, 0.9);

    const u = THREE.MathUtils.clamp(t / 21.0, 0, 1);
    camera.position.copy(camPosCurve.getPointAt(u));
    camera.lookAt(camLookCurve.getPointAt(u));
  };

  return { scene, camera, update };
}
