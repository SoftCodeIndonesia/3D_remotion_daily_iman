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
  createCobblestoneRoadTexture,
  createCourtyardTileTexture,
  createPhoneScreenTexture,
  createRoadmapCardTexture,
  createSatelliteMiddleEastTexture,
  createScrollTextTexture,
  createTerrainGrassDesertTexture,
  createWorldMapBumpTexture,
  sampleMiddleEastElevation,
} from './extraTextures';
import { createOceanWater } from './ships';

export interface SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number) => void;
}

function addSkyDome(scene: THREE.Scene, mood: 'twilight' | 'sunset') {
  const skyTex = createSkyTexture(mood);
  const skyGeo = new THREE.SphereGeometry(260, 40, 24);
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

function createMapCityLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 110;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 14, 392, 74, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 210, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(3.4, 0.9, 1);
  return sp;
}

// ============================================================================
// SCENE 1 (0.0s - 10.6s): HUNAIN WALKS ALONG BOOKSHELVES, CONFUSED -> WORRIED
// ============================================================================
export function createHunainLibraryLongTake(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.018);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 320);

  const hemi = new THREE.HemisphereLight(0xffe5c4, 0x3b2a20, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcf94, 1.35);
  sun.position.set(-7, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const tileTex = createCourtyardTileTexture(6, 5);
  const brickTex = createSandstoneBrickTexture(6, 3);
  const woodTex = createWoodPlankTexture('#7b4d29', 'rgba(38, 22, 10, 0.55)', 2, 4);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 16),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Woven Abbasid crimson carpet on the floor (Reference Image 3 touch)
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.4),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0.0, 0.008, 0.35);
  carpet.receiveShadow = true;
  scene.add(carpet);

  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.8 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 0.5), wallMat);
  backWall.position.set(0, 4, -3.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Crimson architectural base trim along wall
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.32, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.75 })
  );
  trim.position.set(0, 0.16, -3.48);
  scene.add(trim);

  // Two long bookshelves side by side
  const leftShelf = createBookshelf(4.4, woodMat, 101, false);
  leftShelf.group.position.set(-2.9, 0, -2.75);
  scene.add(leftShelf.group);

  const rightShelf = createBookshelf(4.8, woodMat, 202, true);
  rightShelf.group.position.set(2.0, 0, -2.75);
  scene.add(rightShelf.group);

  // Glowing cyan wireframe missing book + '?' inside rightShelf's gap
  const ghostGroup = new THREE.Group();
  ghostGroup.position.copy(rightShelf.group.position).add(rightShelf.gapWorldLocal);
  const ghostGeo = new THREE.BoxGeometry(0.42, 0.68, 0.46);
  const ghostMesh = new THREE.Mesh(
    ghostGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const ghostEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(ghostGeo),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc })
  );
  ghostGroup.add(ghostMesh, ghostEdges);

  const qMark = createQuestionMarkMesh(0xfacc15);
  qMark.scale.setScalar(0.8);
  qMark.position.set(0, 0.06, 0.34);
  ghostGroup.add(qMark);
  scene.add(ghostGroup);

  // Study table placed cleanly far right/foreground (zero collision with Hunain's walk lane!)
  const table = createTableWithLegs(2.2, 0.86, 1.2, woodMat);
  table.position.set(3.8, 0, 0.55);
  table.rotation.y = -0.35;
  scene.add(table);

  const lamp = createOilLamp(21);
  lamp.group.position.set(4.15, 0.86, 0.42);
  scene.add(lamp.group);

  const scroll1 = createScrollMesh(0.66, 0.055, 0x9e1b1b);
  scroll1.position.set(3.45, 0.92, 0.72);
  scroll1.rotation.y = 0.25;
  scene.add(scroll1);

  // Hunain Ibn Ishaq walking along shelves (z = -1.25 -> 1.15m clear of shelves & 1.8m clear of table)
  const hunain = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'confused',
  });
  hunain.root.position.set(-2.4, 0, -1.25);
  scene.add(hunain.root);

  let expr: 'confused' | 'worried' = 'confused';

  const update = (t: number) => {
    lamp.update(t);

    // 0.0-4.8s: Hunain walks along shelves from left (-2.4) toward the gap (+2.4) looking confused
    const walkU = THREE.MathUtils.smoothstep(t, 0.0, 4.8);
    const hunainX = THREE.MathUtils.lerp(-2.4, 2.15, walkU);
    hunain.root.position.set(hunainX, 0, -1.25);

    if (t < 4.8) {
      if (expr !== 'confused') {
        hunain.setExpression('confused');
        expr = 'confused';
      }
      // Face 3/4 toward shelves & camera while walking rightward and glancing at spines
      const turnToShelf = Math.sin(t * 2.2) * 0.45 - 0.65; // glances back toward shelves (-Z) and forward (+X)
      hunain.root.rotation.y = Math.PI * 0.48;
      hunain.setWalkLook(t, turnToShelf, 0.78, 5.8);
    } else {
      if (expr !== 'worried') {
        hunain.setExpression('worried');
        expr = 'worried';
      }
      const turnToCam = THREE.MathUtils.smoothstep(t, 4.8, 6.2);
      hunain.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.75, 0.18, turnToCam);
      hunain.headGroup.rotation.y = Math.sin(t * 1.4) * 0.14;
      hunain.setIdle(t, 0.3);
      hunain.rightShoulder.rotation.set(-0.68, -0.15, -0.22);
      hunain.rightElbow.rotation.set(-0.78, 0, 0);
    }

    // Materialize glowing missing slot at 4.8s
    const reveal = THREE.MathUtils.smoothstep(t, 4.7, 5.9);
    ghostGroup.visible = reveal > 0.02;
    ghostGroup.scale.setScalar(0.75 + reveal * 0.25);
    qMark.rotation.y = t * 1.8;
    qMark.position.y = 0.06 + Math.sin(t * 3.2) * 0.05;

    // Continuous sweeping dolly + arc camera following Hunain
    const pDolly = THREE.MathUtils.smoothstep(t, 0.0, 5.0);
    const pArc = THREE.MathUtils.smoothstep(t, 5.0, 10.6);
    const camX = THREE.MathUtils.lerp(THREE.MathUtils.lerp(-3.1, 1.35, pDolly), 0.75, pArc);
    const camY = THREE.MathUtils.lerp(2.15, THREE.MathUtils.lerp(2.05, 1.88, pArc), pDolly);
    const camZ = THREE.MathUtils.lerp(THREE.MathUtils.lerp(3.9, 3.6, pDolly), 2.85, pArc);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      THREE.MathUtils.lerp(-2.2, 2.35, pDolly),
      THREE.MathUtils.lerp(1.42, 1.52, pArc),
      THREE.MathUtils.lerp(-1.4, -1.75, pArc)
    );
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 2 (10.6s - 14.2s): FUTURE / TODAY — CHARACTER HOLDING SMARTPHONE
// ============================================================================
export function createModernPhoneScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcbeafe);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0085);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x64748b, 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Sunlit glass sky-terrace floor
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.3, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.08 })
  );
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  addEdgeLines(floor, 30, 0x94a3b8);
  scene.add(floor);

  // Glass railing overlooking futuristic skyline
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
    metalness: 0.2,
  });
  const railGlass = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.0, 0.08), glassMat);
  railGlass.position.set(0, 0.5, -4.4);
  scene.add(railGlass);

  const railTop = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 0.08, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
  );
  railTop.position.set(0, 1.02, -4.4);
  scene.add(railTop);

  // Futuristic glass city towers in background
  const rand = mulberry32(717);
  const towerColors = [0x93c5fd, 0xbae6fd, 0x60a5fa, 0xcbd5e1];
  for (let i = 0; i < 16; i++) {
    const h = 10 + rand() * 20;
    const w = 2.4 + rand() * 2.2;
    const tx = -26 + i * 3.5 + (rand() - 0.5) * 1.2;
    const tz = -18 - rand() * 18;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshStandardMaterial({
        color: towerColors[i % towerColors.length],
        roughness: 0.28,
        metalness: 0.35,
      })
    );
    tower.position.set(tx, h / 2 - 4, tz);
    addEdgeLines(tower, 30, 0x0284c7);
    scene.add(tower);
  }

  // Balcony planters with lush trees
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

  // Modern BeanCharacter holding smartphone cleanly in front of chest
  const userChar = new BeanCharacter({
    armor: 'peasantBrown',
    headgear: 'hairCap',
    expression: 'neutral',
  });
  userChar.root.position.set(0, 0, 0);
  scene.add(userChar.root);

  // 3D Smartphone mounted cleanly between both hands (zero clipping!)
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0, 0.94, 0.44);
  phoneGroup.rotation.x = -0.45;
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.44, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 })
  );
  addInkOutline(phoneBody, 1.05);
  phoneGroup.add(phoneBody);

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.39),
    new THREE.MeshBasicMaterial({ map: createPhoneScreenTexture() })
  );
  phoneScreen.position.z = 0.017;
  phoneGroup.add(phoneScreen);
  // Also show glowing screen on rear? No, keep front facing character (`-Z`) or facing camera?
  // Wait: the character faces `+Z`, so the phone screen should face the character (`-Z` in phone local space)!
  // Let's put the screen on `-Z` (facing userChar's eyes) and add a sleek camera bump on `+Z`!
  phoneScreen.rotation.y = Math.PI;
  phoneScreen.position.z = -0.017;
  const camBump = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 })
  );
  camBump.position.set(-0.05, 0.14, 0.018);
  phoneGroup.add(camBump);
  userChar.bodyGroup.add(phoneGroup);

  // 3 Cyan Holographic Book Cards fanning out clearly beside/around the smartphone (never blocking face!)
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
    const mesh = new THREE.Mesh(geo, holoMat);
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x0284c7 })
    );
    cg.add(mesh, edge);
    scene.add(cg);
    holoCards.push(cg);
  }

  const update = (t: number) => {
    userChar.setHoldPhone(t, 0.2);

    holoCards.forEach((card, i) => {
      const s = springOut(t, 0.55 + i * 0.36, 0.35);
      card.visible = s > 0.01;
      card.scale.setScalar(Math.max(0.001, s));
      card.position.y = holoOffsets[i][1] + Math.sin(t * 3.2 + i) * 0.04;
      card.rotation.y = Math.sin(t * 1.4 + i) * 0.14;
    });

    // Smooth sweeping arc: 0-1.6s over-the-shoulder seeing phone screen -> 1.6-3.6s front 3/4 view!
    const arc = THREE.MathUtils.smoothstep(t, 0.0, 3.6);
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.72, 0.38, arc);
    const radius = THREE.MathUtils.lerp(1.75, 2.95, arc);
    camera.position.set(
      Math.sin(angle) * radius,
      THREE.MathUtils.lerp(1.52, 1.62, arc),
      Math.cos(angle) * radius
    );
    camera.lookAt(0.12 * arc, THREE.MathUtils.lerp(1.12, 1.32, arc), THREE.MathUtils.lerp(0.32, 0.2, arc));
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 3 (14.2s - 18.0s): REALISTIC SEATED SCRIBE WRITING (ZERO CLIPPING!)
// ============================================================================
export function createSeatedScribeScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x463020, 0.025);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 220);

  const hemi = new THREE.HemisphereLight(0xffe1b8, 0x2f1f14, 1.05);
  scene.add(hemi);
  const warmKey = new THREE.DirectionalLight(0xffc37a, 1.25);
  warmKey.position.set(-4, 8, 5);
  warmKey.castShadow = true;
  warmKey.shadow.mapSize.set(1024, 1024);
  scene.add(warmKey);

  const brickTex = createSandstoneBrickTexture(4, 2);
  const woodTex = createWoodPlankTexture('#6e4423', 'rgba(35, 18, 8, 0.6)', 2, 3);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(5, 5), roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.006, 0);
  scene.add(rug);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(16, 8, 0.4),
    new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 })
  );
  backWall.position.set(0, 4, -3.2);
  scene.add(backWall);

  // Scriptorium desk: topY = 0.78, depth = 1.36 -> back edge at z = -0.68
  const desk = createTableWithLegs(2.6, 0.78, 1.36, woodMat);
  desk.position.set(0, 0, 0);
  scene.add(desk);

  // Wooden stool positioned cleanly behind desk (z = -1.16 -> 0.48m behind desk edge!)
  const stool = createWoodenStool(woodMat, 0.42);
  stool.position.set(0, 0, -1.16);
  scene.add(stool);

  // Unrolled parchment scroll resting cleanly on desk top (y = 0.785)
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

  // Stacks of scrolls on left & oil lamp on right
  for (let i = 0; i < 4; i++) {
    const sc = createScrollMesh(0.7, 0.05, i % 2 === 0 ? 0x9e1b1b : 0x1e4e79);
    sc.position.set(-0.9, 0.835 + Math.floor(i / 2) * 0.095, -0.2 + (i % 2) * 0.13);
    sc.rotation.y = 0.18 * (i - 1);
    scene.add(sc);
  }
  const lamp = createOilLamp(33);
  lamp.group.position.set(0.92, 0.78, -0.28);
  scene.add(lamp.group);

  // Scribe seated on the stool (root.y = -0.02, z = -1.16) — ZERO clipping!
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

    const progress = THREE.MathUtils.clamp(t / 3.8, 0, 1);
    blankMask.scale.y = Math.max(0.02, 1 - progress * 0.75);
    blankMask.position.z = 0.04 + progress * 0.34;

    // Smooth side-3/4 arc clearly revealing seated stool posture + zero table clipping
    const p = THREE.MathUtils.smoothstep(t, 0, 3.8);
    camera.position.set(
      THREE.MathUtils.lerp(2.25, 1.35, p),
      THREE.MathUtils.lerp(1.88, 1.65, p),
      THREE.MathUtils.lerp(2.15, 1.95, p)
    );
    camera.lookAt(0, 0.96, -0.45);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 4 (18.0s - 22.6s): DIRECT 3D TOPOGRAPHIC WORLD MAP FLYOVER (REF IMAGE 4)
// ============================================================================
export function createWorldMapFlyoverScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c243c);
  scene.fog = new THREE.FogExp2(0x133352, 0.014);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 250);

  const hemi = new THREE.HemisphereLight(0xffe7c4, 0x1e3a5f, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdfb0, 1.45);
  sun.position.set(16, 22, 12);
  scene.add(sun);

  // Full-bleed 3D topographic world map (NO table!)
  const mapW = 44;
  const mapH = 28;
  const mapGeo = new THREE.PlaneGeometry(mapW, mapH, 120, 80);
  const posAttr = mapGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const u = vx / mapW + 0.5;
    const vImg = 0.5 - vy / mapH;
    const elev = sampleMiddleEastElevation(u, vImg);
    posAttr.setZ(i, elev * 0.85);
  }
  mapGeo.computeVertexNormals();
  mapGeo.rotateX(-Math.PI / 2);

  const mapMesh = new THREE.Mesh(
    mapGeo,
    new THREE.MeshStandardMaterial({
      map: createSatelliteMiddleEastTexture(),
      bumpMap: createWorldMapBumpTexture(),
      bumpScale: 0.45,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  scene.add(mapMesh);

  // City coordinates matching createSatelliteMiddleEastTexture()
  const cities = [
    { name: 'BAGHDAD', u: 0.665, v: 0.50 },
    { name: 'HARRAN', u: 0.525, v: 0.295 },
    { name: 'DAMASKUS', u: 0.425, v: 0.485 },
    { name: 'ALEXANDRIA', u: 0.255, v: 0.635 },
  ];

  const cityVecs: THREE.Vector3[] = [];
  const beacons: { ring: THREE.Mesh; core: THREE.Mesh }[] = [];

  for (const c of cities) {
    const wx = (c.u - 0.5) * mapW;
    const wz = (c.v - 0.5) * mapH;
    const wy = sampleMiddleEastElevation(c.u, c.v) * 0.85 + 0.06;
    const pt = new THREE.Vector3(wx, wy, wz);
    cityVecs.push(pt);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    core.position.copy(pt);
    scene.add(core);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wx, wy + 0.04, wz);
    scene.add(ring);
    beacons.push({ ring, core });

    const label = createMapCityLabelSprite(c.name);
    label.position.set(wx, wy + 1.15, wz);
    scene.add(label);
  }

  // Glowing golden arched light path connecting Baghdad -> Harran -> Damaskus -> Alexandria
  const routeCurve = new THREE.CatmullRomCurve3([
    cityVecs[0].clone().add(new THREE.Vector3(0, 0.15, 0)),
    cityVecs[1].clone().add(new THREE.Vector3(0, 0.55, 0)),
    cityVecs[2].clone().add(new THREE.Vector3(0, 0.45, 0)),
    cityVecs[3].clone().add(new THREE.Vector3(0, 0.18, 0)),
  ]);
  const routeGeo = new THREE.TubeGeometry(routeCurve, 84, 0.1, 10, false);
  const routeMesh = new THREE.Mesh(
    routeGeo,
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  scene.add(routeMesh);

  const travelerOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  scene.add(travelerOrb);

  const update = (t: number) => {
    const progress = THREE.MathUtils.clamp(t / 4.2, 0, 1);
    const totalIndices = routeGeo.index ? routeGeo.index.count : 0;
    routeGeo.setDrawRange(0, Math.floor(totalIndices * progress));

    const headPos = routeCurve.getPointAt(progress);
    travelerOrb.position.copy(headPos);

    beacons.forEach(({ ring, core }, i) => {
      const pulse = 1 + Math.sin(t * 5 + i * 1.4) * 0.25;
      ring.scale.setScalar(pulse);
      core.scale.setScalar(0.9 + Math.sin(t * 4 + i) * 0.15);
    });

    // Tilted 3D drone flyover keeping all 4 cities cleanly in frame
    const fly = THREE.MathUtils.smoothstep(t, 0, 4.6);
    camera.position.set(
      THREE.MathUtils.lerp(4.5, -4.5, fly),
      THREE.MathUtils.lerp(15.2, 12.8, fly),
      THREE.MathUtils.lerp(16.0, 17.0, fly)
    );
    camera.lookAt(
      THREE.MathUtils.lerp(1.8, -2.5, fly),
      0.5,
      THREE.MathUtils.lerp(-0.5, 1.5, fly)
    );
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 5 (22.6s - 39.0s): TWO-ZONE LONG-TAKE (COURTYARD -> LEDGER ALCOVE)
// ============================================================================
export function createCourtyardAndLedgerLongTake(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x563c2a, 0.016);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);

  const hemi = new THREE.HemisphereLight(0xffe7c4, 0x3f2c1f, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd79e, 1.38);
  sun.position.set(-4, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const tileTex = createCourtyardTileTexture(8, 5);
  const brickTex = createSandstoneBrickTexture(8, 3);
  const woodTex = createWoodPlankTexture('#754a26', 'rgba(35, 18, 8, 0.55)', 3, 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });

  // Continuous tiled floor uniting Zone A (x=-4) & Zone B (x=+4)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 18),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.82 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 8, 0.5), wallMat);
  backWall.position.set(0, 4, -4.0);
  scene.add(backWall);

  // Decorative sandstone archway pillar separating Veranda & Writing Alcove
  for (const px of [-0.5, 7.6]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 16), wallMat);
    pillar.position.set(px, 2.6, -2.2);
    pillar.castShadow = true;
    addInkOutline(pillar, 1.03);
    scene.add(pillar);
  }

  // ---- ZONE A (x = -4.2): Collector Veranda & Tattered Scroll ----
  const inspectTable = createTableWithLegs(2.3, 0.8, 1.4, woodMat);
  inspectTable.position.set(-4.2, 0, 0);
  scene.add(inspectTable);

  const tatteredScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 1.2),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(true), roughness: 0.85 })
  );
  tatteredScroll.rotation.x = -Math.PI / 2;
  tatteredScroll.position.set(-4.2, 0.806, 0);
  scene.add(tatteredScroll);

  const gapOverlay = new THREE.Group();
  gapOverlay.position.set(-4.2, 1.02, 0);
  const gapGeo = new THREE.BoxGeometry(0.84, 0.06, 0.34);
  const gapBox = new THREE.Mesh(
    gapGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const gapEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(gapGeo),
    new THREE.LineBasicMaterial({ color: 0x38bdf8 })
  );
  gapOverlay.add(gapBox, gapEdge);

  const qMark = createQuestionMarkMesh(0xfacc15);
  qMark.scale.setScalar(0.7);
  qMark.position.set(0, 0.32, 0);
  gapOverlay.add(qMark);
  scene.add(gapOverlay);

  // Standing 0.58m clear of table ends (table spans x = -5.35 to -3.05) -> ZERO clipping!
  const hunainA = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainA.root.position.set(-5.92, 0, 0.08);
  hunainA.root.rotation.y = Math.PI * 0.34;
  scene.add(hunainA.root);

  const collector = new BeanCharacter({
    armor: 'enemyGreen',
    headgear: 'turban',
    expression: 'neutral',
  });
  collector.root.position.set(-2.48, 0, 0.08);
  collector.root.rotation.y = -Math.PI * 0.34;
  scene.add(collector.root);

  // ---- ZONE B (x = +3.6): Seated Hunain Writing Risalah + 3 Gold Cards ----
  const rugB = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.4),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugB.rotation.x = -Math.PI / 2;
  rugB.position.set(3.6, 0.008, -0.2);
  scene.add(rugB);

  // Wide desk: topY = 0.78, depth = 1.6 (z = -0.8 to +0.8)
  const ledgerDesk = createTableWithLegs(5.2, 0.78, 1.6, woodMat);
  ledgerDesk.position.set(3.6, 0, 0);
  scene.add(ledgerDesk);

  // Stool & seated Hunain 0.50m clear behind desk back edge (z = -1.30) -> ZERO clipping!
  const stoolB = createWoodenStool(woodMat, 0.42);
  stoolB.position.set(3.6, 0, -1.30);
  scene.add(stoolB);

  const hunainB = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainB.root.position.set(3.6, -0.02, -1.30);
  scene.add(hunainB.root);

  const penB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.007, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.7 })
  );
  penB.position.set(0, -0.28, 0.12);
  penB.rotation.x = Math.PI * 0.28;
  addInkOutline(penB, 1.08);
  hunainB.rightElbow.add(penB);

  // Open Risalah scroll on desk in front of seated Hunain
  const ledgerScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.85),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  ledgerScroll.rotation.x = -Math.PI / 2;
  ledgerScroll.position.set(3.6, 0.786, -0.18);
  scene.add(ledgerScroll);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.72,
    roughness: 0.26,
  });

  const cardSpecs = [
    { num: '01', title: 'PENERJEMAH', sub: 'Siapa penerjemahnya', accent: '#38BDF8', x: 1.85, start: 9.5 },
    { num: '02', title: 'PEMESAN', sub: 'Siapa pembiayanya', accent: '#F59E0B', x: 3.6, start: 11.5 },
    { num: '03', title: 'NASKAH LANGKA', sub: 'Mana yang sulit dicari', accent: '#EF4444', x: 5.35, start: 13.4 },
  ];
  const cardGroups: THREE.Group[] = [];
  for (const spec of cardSpecs) {
    const cg = new THREE.Group();
    // Placed neatly along the front-sides of the desk so seated Hunain remains visible above/behind!
    cg.position.set(spec.x, 0.78, 0.38);
    cg.rotation.y = spec.x < 3.6 ? 0.14 : spec.x > 3.6 ? -0.14 : 0;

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

  let exprA: 'focused' | 'worried' = 'focused';

  const update = (t: number) => {
    // Zone A characters
    if (t > 3.5 && exprA !== 'worried') {
      hunainA.setExpression('worried');
      exprA = 'worried';
    } else if (t <= 3.5 && exprA !== 'focused') {
      hunainA.setExpression('focused');
      exprA = 'focused';
    }
    hunainA.setIdle(t, 0.2);
    collector.setIdle(t, 1.4);
    collector.rightShoulder.rotation.set(-0.55, -0.2, -0.14);

    const qPop = springOut(t, 3.5, 0.45);
    gapOverlay.visible = qPop > 0.02;
    gapOverlay.scale.setScalar(Math.max(0.001, qPop));
    qMark.rotation.y = t * 2.0;
    qMark.position.y = 0.32 + Math.sin(t * 3.5) * 0.05;

    // Zone B seated Hunain + 3 rising cards
    hunainB.setSitWrite(t, 0.6);
    cardGroups.forEach((cg, idx) => {
      const s = springOut(t, cardSpecs[idx].start, 0.45);
      cg.visible = s > 0.01;
      cg.scale.set(1, Math.max(0.001, s), 1);
    });

    // Smooth continuous camera pan from Zone A (-4.2) to Zone B (+3.6) with ZERO cut!
    const glideToZoneB = THREE.MathUtils.smoothstep(t, 5.8, 7.6);
    const zoomOutCards = THREE.MathUtils.smoothstep(t, 8.8, 10.6);
    const orbitB = Math.sin(Math.max(0, t - 7.6) * 0.45) * 0.45;

    const camX = THREE.MathUtils.lerp(-4.2, 3.6 + orbitB * zoomOutCards, glideToZoneB);
    const camY = THREE.MathUtils.lerp(2.15, THREE.MathUtils.lerp(2.0, 2.38, zoomOutCards), glideToZoneB);
    const camZ = THREE.MathUtils.lerp(3.5, THREE.MathUtils.lerp(3.2, 5.15, zoomOutCards), glideToZoneB);
    camera.position.set(camX, camY, camZ);

    const lookX = THREE.MathUtils.lerp(-4.2, 3.6, glideToZoneB);
    const lookY = THREE.MathUtils.lerp(1.22, THREE.MathUtils.lerp(1.25, 1.52, zoomOutCards), glideToZoneB);
    const lookZ = THREE.MathUtils.lerp(0.0, -0.15, glideToZoneB);
    camera.lookAt(lookX, lookY, lookZ);
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 6 (39.0s - 60.0s): EPIC BAGHDAD CITY & COURTYARD FLYTHROUGH (REF 1 & 2)
// ============================================================================
export function createBaghdadCityFlythroughScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8c3a5, 0.0042);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 450);

  const hemi = new THREE.HemisphereLight(0xfff0d4, 0x5c4a38, 1.28);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd292, 1.48);
  sun.position.set(-28, 36, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  scene.add(sun);

  // 1. Massive rolling lush green terrain (Reference Images 1 & 2)
  const terrainGeo = new THREE.PlaneGeometry(240, 240, 64, 64);
  const tAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tAttr.count; i++) {
    const x = tAttr.getX(i);
    const y = tAttr.getY(i); // becomes -z after rotateX(-PI/2)
    const distFromCenter = Math.hypot(x, y);
    // Keep inner city & riverbanks flat; raise rolling hills in far distance!
    const hill = Math.max(0, (distFromCenter - 46) * 0.18) * (0.6 + 0.4 * Math.sin(x * 0.06) * Math.cos(y * 0.06));
    tAttr.setZ(i, hill);
  }
  terrainGeo.computeVertexNormals();
  terrainGeo.rotateX(-Math.PI / 2);

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: createTerrainGrassDesertTexture(9, 9),
      roughness: 0.92,
    })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 2. Shimmering Tigris River in front of the green grass meadow (z = 36..58) with stone bridge!
  const waterNormal = createWaterNormalTexture();
  const river = createOceanWater(0x3a648a, waterNormal);
  river.mesh.scale.set(1.0, 1.0, 0.045);
  river.mesh.position.set(0, 0.05, 44);
  scene.add(river.mesh);

  // 3. Winding Cobblestone Road + Circular Stone Gate Apron cleanly on lush green grass
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: createCobblestoneRoadTexture(1, 8),
    roughness: 0.88,
  });
  const road = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 42), cobbleMat);
  road.position.set(0, 0.08, 36);
  road.receiveShadow = true;
  scene.add(road);

  // Low stone bridge walls where road crosses the Tigris
  for (const bx of [-2.85, 2.85]) {
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.55, 24),
      new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(6, 1), roughness: 0.86 })
    );
    parapet.position.set(bx, 0.35, 44);
    addInkOutline(parapet, 1.02);
    scene.add(parapet);
  }

  const gateApron = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.09, 28), cobbleMat);
  gateApron.position.set(0, 0.05, 16.5);
  gateApron.receiveShadow = true;
  scene.add(gateApron);

  // 4. Monumental Walled City of Baghdad (Reference Images 1 & 2!)
  const wallTex = createSandstoneBrickTexture(12, 2);
  const shortWallTex = createSandstoneBrickTexture(4, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const towerMat = new THREE.MeshStandardMaterial({ map: shortWallTex, roughness: 0.85 });
  const crimsonRoofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
  const tealDomeMat = new THREE.MeshStandardMaterial({ color: 0x1b6d6b, roughness: 0.38, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.25 });

  // City courtyard floor inside walls (42 x 36)
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 36),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(10, 9), roughness: 0.82 })
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, 0.06, -3);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // Front crenellated wall with arched central gate (left + right wings around gate)
  for (const side of [-1, 1]) {
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(17.5, 4.6, 1.4), wallMat);
    frontWing.position.set(side * 11.75, 2.3, 15.0);
    frontWing.castShadow = true;
    frontWing.receiveShadow = true;
    addInkOutline(frontWing, 1.008);
    scene.add(frontWing);

    // Battlement merlons along front wall
    for (let mx = 4.2; mx <= 19.5; mx += 1.6) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.6, 1.45), towerMat);
      merlon.position.set(side * mx, 4.9, 15.0);
      addEdgeLines(merlon, 30);
      scene.add(merlon);
    }
  }

  // Grand arched gateway block (center z = 15.0)
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.6, 1.6), towerMat);
  gateLintel.position.set(0, 4.3, 15.0);
  addInkOutline(gateLintel, 1.015);
  scene.add(gateLintel);

  const gateArchGold = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 10, 28, Math.PI), goldMat);
  gateArchGold.position.set(0, 2.2, 15.82);
  scene.add(gateArchGold);

  // Side & Back perimeter walls
  for (const sx of [-21, 21]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 36), wallMat);
    sideWall.position.set(sx, 2.3, -3.0);
    sideWall.castShadow = true;
    addInkOutline(sideWall, 1.006);
    scene.add(sideWall);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(43.4, 4.6, 1.4), wallMat);
  backWall.position.set(0, 2.3, -21.0);
  backWall.castShadow = true;
  addInkOutline(backWall, 1.006);
  scene.add(backWall);

  // 4 Monumental Round Corner Watchtowers with Conical Crimson Roofs (Reference Images 1 & 2!)
  for (const [tx, tz] of [
    [-21, 15],
    [21, 15],
    [-21, -21],
    [21, -21],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 6.4, 24), towerMat);
    tower.position.set(tx, 3.2, tz);
    tower.castShadow = true;
    addInkOutline(tower, 1.018);
    scene.add(tower);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.8, 24), crimsonRoofMat);
    roof.position.set(tx, 7.8, tz);
    roof.castShadow = true;
    addInkOutline(roof, 1.022);
    scene.add(roof);
  }

  // 5. Dense Interior City Buildings + Trees + Central Boulevard -> Bayt al-Hikmah Pavilion
  const rand = mulberry32(828);
  const houseMat = new THREE.MeshStandardMaterial({ map: shortWallTex, roughness: 0.85 });
  const roofColors = [0x9e1b1b, 0x1b6d6b, 0xb45309, 0x334155];

  for (let row = 0; row < 4; row++) {
    const bz = 10.0 - row * 6.2;
    for (const bx of [-15.5, -9.8, 9.8, 15.5]) {
      const h = 2.6 + rand() * 1.4;
      const w = 3.6 + rand() * 0.8;
      const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.8), houseMat);
      house.position.set(bx, h / 2 + 0.06, bz);
      house.castShadow = true;
      house.receiveShadow = true;
      addInkOutline(house, 1.02);
      scene.add(house);

      const roofDome = new THREE.Mesh(
        new THREE.SphereGeometry(w * 0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: roofColors[(row + Math.abs(Math.round(bx))) % roofColors.length], roughness: 0.55 })
      );
      roofDome.position.set(bx, h + 0.06, bz);
      addInkOutline(roofDome, 1.03);
      scene.add(roofDome);
    }
  }

  // Outer & Inner Trees (rolling landscape trees like Reference Image 2 + palms inside)
  for (const [tx, tz, s] of [
    [-28, 22, 1.2],
    [-34, 14, 1.3],
    [29, 24, 1.25],
    [35, 12, 1.15],
    [-12, 24, 1.1],
    [13, 23, 1.1],
  ]) {
    const tr = createRoundedTree(3.6 * s, 0x4d8b31);
    tr.position.set(tx, 0, tz);
    scene.add(tr);
  }
  for (const [px, pz] of [
    [-6.2, 6.0],
    [6.2, 6.0],
    [-6.2, -7.2],
    [6.2, -7.2],
  ]) {
    const palm = createPalmTree(4.6, px < 0 ? -0.2 : 0.2);
    palm.position.set(px, 0.06, pz);
    scene.add(palm);
  }

  // Grand Bayt al-Hikmah Domed Pavilion at back of central plaza (z = -12.5)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 7.2), houseMat);
  hall.position.set(0, 2.66, -12.5);
  hall.castShadow = true;
  addInkOutline(hall, 1.01);
  scene.add(hall);

  const hallDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.6, 24), houseMat);
  hallDrum.position.set(0, 6.0, -12.5);
  scene.add(hallDrum);

  const hallDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.3, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    tealDomeMat
  );
  hallDome.position.set(0, 6.7, -12.5);
  hallDome.castShadow = true;
  addInkOutline(hallDome, 1.018);
  scene.add(hallDome);

  const hallFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.4, 10), goldMat);
  hallFinial.position.set(0, 10.6, -12.5);
  scene.add(hallFinial);

  // Hero hovering golden Greek medical codex in front of Bayt al-Hikmah (z = -5.5)
  const heroCodex = createBookMesh(1.15, 0.24, 1.5, 0x8b261d, true);
  heroCodex.position.set(0, 2.8, -6.2);
  scene.add(heroCodex);

  // Central Courtyard Rotating Brass Armillary Sphere on Stone Pedestal (z = -1.2)
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 1.05, 20), towerMat);
  pedestal.position.set(0, 0.58, -1.2);
  pedestal.castShadow = true;
  addInkOutline(pedestal, 1.03);
  scene.add(pedestal);

  const armillary = new THREE.Group();
  armillary.position.set(0, 1.92, -1.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 12, 32), goldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 12, 32), goldMat);
  ring2.rotation.y = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 12, 28), goldMat);
  ring3.rotation.x = Math.PI / 3;
  const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), goldMat);
  armillary.add(ring1, ring2, ring3, coreOrb);
  scene.add(armillary);

  // Scholar table + 6 scholars inside courtyard (strict zero-clipping clearance!)
  const plazaTable = createTableWithLegs(2.1, 0.78, 1.15, new THREE.MeshStandardMaterial({ map: createWoodPlankTexture(), roughness: 0.8 }));
  plazaTable.position.set(-3.2, 0.06, -0.8);
  scene.add(plazaTable);

  const tableBook = createBookMesh(0.48, 0.12, 0.36, 0x8b261d, true);
  tableBook.position.set(-3.2, 0.9, -0.8);
  scene.add(tableBook);

  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  hunain.root.position.set(2.4, 0.06, 2.2);
  scene.add(hunain.root);

  const scholarA = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  scholarA.root.position.set(-4.65, 0.06, -0.8);
  scholarA.root.rotation.y = Math.PI * 0.48;
  scene.add(scholarA.root);

  const scholarB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  scholarB.root.position.set(-1.75, 0.06, -0.8);
  scholarB.root.rotation.y = -Math.PI * 0.48;
  scene.add(scholarB.root);

  const astronomer = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'focused' });
  astronomer.root.position.set(1.5, 0.06, -1.6);
  astronomer.root.rotation.y = -0.5;
  scene.add(astronomer.root);

  const reader1 = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'neutral' });
  reader1.root.position.set(-2.6, 0.06, 4.0);
  reader1.root.rotation.y = 0.4;
  scene.add(reader1.root);

  const reader2 = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  reader2.root.position.set(2.8, 0.06, -4.4);
  reader2.root.rotation.y = -0.3;
  scene.add(reader2.root);

  // Two wooden boats gliding on the Tigris River
  const boatMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.8 });
  const boats: { mesh: THREE.Mesh; startX: number; z: number; dir: number }[] = [];
  for (const [bx, bz, dir] of [
    [-16, 41.5, 1],
    [18, 46.5, -1],
  ]) {
    const boat = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 1.1), boatMat);
    boat.position.set(bx, 0.18, bz);
    addInkOutline(boat, 1.03);
    scene.add(boat);
    boats.push({ mesh: boat, startX: bx, z: bz, dir });
  }

  // 21-Second Continuous Drone-to-Courtyard Spline (ZERO CUTS!)
  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12, 16.5, 48),   // 0s: sweeping panorama over cobblestone road, river & walled Baghdad (Ref 1 & 2!)
    new THREE.Vector3(0.0, 11.5, 32),   // 5s: gliding straight toward main gate
    new THREE.Vector3(0.0, 7.2, 18),    // 8.5s: swooping over arched gate into grand avenue
    new THREE.Vector3(0.8, 3.8, 2.0),   // 13s: gliding past armillary & hero codex
    new THREE.Vector3(-1.4, 2.5, 5.2),  // 16.5s: intimate courtyard level among scholars
    new THREE.Vector3(1.2, 4.2, 7.8),   // 21s: majestic crane-up pull-back
  ]);
  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.0, 2.0),
    new THREE.Vector3(0, 3.2, -2.0),
    new THREE.Vector3(0, 3.2, -6.5),
    new THREE.Vector3(0, 2.2, -5.5),
    new THREE.Vector3(-0.6, 1.5, -1.2),
    new THREE.Vector3(0, 2.2, -3.5),
  ]);

  const update = (t: number) => {
    river.update(t);
    for (const b of boats) {
      b.mesh.position.x = b.startX + b.dir * t * 0.9;
      b.mesh.position.y = 0.18 + Math.sin(t * 2.4 + b.z) * 0.04;
    }

    heroCodex.rotation.y = t * 0.8;
    heroCodex.rotation.x = 0.25;
    heroCodex.position.y = 2.8 + Math.sin(t * 2.2) * 0.12;

    ring1.rotation.y = t * 0.5;
    ring2.rotation.x = t * 0.7;
    ring3.rotation.z = t * 0.9;

    // Animated scholars in courtyard
    hunain.setWalkLook(t, Math.sin(t * 1.4) * 0.25, 0.0, 5.0);
    hunain.root.position.x = 2.4 - t * 0.06;
    hunain.root.rotation.y = -Math.PI * 0.42;

    scholarA.setIdle(t, 0.2);
    scholarA.rightShoulder.rotation.set(-0.55 + Math.sin(t * 3) * 0.12, -0.2, -0.1);
    scholarB.setIdle(t, 1.1);
    astronomer.setIdle(t, 2.0);
    astronomer.rightShoulder.rotation.set(-0.85, -0.1, -0.1);
    reader1.setIdle(t, 0.7);
    reader2.setIdle(t, 1.7);

    const u = THREE.MathUtils.clamp(t / 21.0, 0, 1);
    camera.position.copy(camPosCurve.getPointAt(u));
    camera.lookAt(camLookCurve.getPointAt(u));
  };

  return { scene, camera, update };
}
