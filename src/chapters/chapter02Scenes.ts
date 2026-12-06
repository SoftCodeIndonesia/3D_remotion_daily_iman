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

export interface Ch2SceneController {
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
 * Reusable monumental Theodosian Triple Wall segment (moat + outer wall + inner wall + red-roofed towers).
 */
function buildTheodosianWallSection(
  withBreach = false
): {
  group: THREE.Group;
  moatMat: THREE.MeshStandardMaterial;
  guards: BeanCharacter[];
  patchPieces?: { mesh: THREE.Object3D; targetY: number; delay: number }[];
} {
  const group = new THREE.Group();
  const wallTex = createSandstoneBrickTexture(8, 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const brickBandMat = new THREE.MeshStandardMaterial({ color: 0x8e3b2e, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9c3326, roughness: 0.78 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.72 });

  // Ground meadow & dusty siege road
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 120),
    new THREE.MeshStandardMaterial({ color: 0x566c3a, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, 0);
  group.add(ground);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 16),
    new THREE.MeshStandardMaterial({ map: createSandTexture(), roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 4.5);
  group.add(road);

  // Layer 1: 20m Water Moat
  const moatMat = new THREE.MeshStandardMaterial({
    color: 0x1f5f8b,
    normalMap: createWaterNormalTexture(),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.2,
    metalness: 0.2,
  });
  const moat = new THREE.Mesh(new THREE.BoxGeometry(120, 0.14, 5.2), moatMat);
  moat.position.set(0, 0.03, -4.5);
  group.add(moat);

  // Layer 2: 8m Outer Curtain Wall
  if (!withBreach) {
    const outerWall = new THREE.Mesh(new THREE.BoxGeometry(100, 4.6, 1.5), wallMat);
    outerWall.position.set(0, 2.3, -8.8);
    addEdgeLines(outerWall, 28, 0x3b2c1d);
    group.add(outerWall);

    const outerBand = new THREE.Mesh(new THREE.BoxGeometry(100.1, 0.4, 1.56), brickBandMat);
    outerBand.position.set(0, 3.0, -8.8);
    group.add(outerBand);
  } else {
    // Split outer wall leaving a dramatic cracked breach in center (x = -3.0..+3.0)
    const leftOuter = new THREE.Mesh(new THREE.BoxGeometry(46, 4.6, 1.5), wallMat);
    leftOuter.position.set(-26, 2.3, -8.8);
    addEdgeLines(leftOuter, 28, 0x3b2c1d);
    const rightOuter = new THREE.Mesh(new THREE.BoxGeometry(46, 4.6, 1.5), wallMat);
    rightOuter.position.set(26, 2.3, -8.8);
    addEdgeLines(rightOuter, 28, 0x3b2c1d);
    group.add(leftOuter, rightOuter);
  }

  for (let x = -44; x <= 44; x += 2.2) {
    if (withBreach && Math.abs(x) < 3.6) continue;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.55), wallMat);
    m.position.set(x, 5.02, -8.8);
    group.add(m);
  }

  // Layer 3: 12m High × 5m Thick Inner Main Wall
  if (!withBreach) {
    const innerWall = new THREE.Mesh(new THREE.BoxGeometry(110, 9.6, 2.8), wallMat);
    innerWall.position.set(0, 4.8, -14.2);
    addEdgeLines(innerWall, 28, 0x3b2c1d);
    group.add(innerWall);

    for (const by of [3.8, 7.0]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(110.2, 0.55, 2.88), brickBandMat);
      band.position.set(0, by, -14.2);
      group.add(band);
    }
  } else {
    const leftInner = new THREE.Mesh(new THREE.BoxGeometry(50, 9.6, 2.8), wallMat);
    leftInner.position.set(-28.5, 4.8, -14.2);
    addEdgeLines(leftInner, 28, 0x3b2c1d);
    const rightInner = new THREE.Mesh(new THREE.BoxGeometry(50, 9.6, 2.8), wallMat);
    rightInner.position.set(28.5, 4.8, -14.2);
    addEdgeLines(rightInner, 28, 0x3b2c1d);
    const lowStub = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.2, 2.8), wallMat);
    lowStub.position.set(0, 1.1, -14.2);
    group.add(leftInner, rightInner, lowStub);

    // REALISTIC JAGGED BROKEN MASONRY EDGES around the cannon breach (not a clean rectangle!)
    const jaggedSpecs: [number, number, number, number, number][] = [
      [-3.7, 3.1, 1.5, 1.2, 2.7],
      [-3.3, 4.4, 0.9, 1.1, 2.6],
      [-3.9, 5.8, 1.4, 1.3, 2.7],
      [-3.5, 7.6, 1.1, 1.2, 2.6],
      [3.7, 2.9, 1.5, 1.1, 2.7],
      [3.4, 4.7, 1.1, 1.3, 2.6],
      [3.9, 6.4, 1.4, 1.2, 2.7],
      [3.6, 8.1, 1.0, 1.1, 2.6],
      [-1.8, 2.35, 1.3, 0.65, 2.5],
      [1.4, 2.4, 1.5, 0.75, 2.5],
    ];
    jaggedSpecs.forEach(([jx, jy, jw, jh, jd]) => {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(jw, jh, jd), wallMat);
      blk.position.set(jx, jy, -14.2);
      addEdgeLines(blk, 28, 0x2b1e12);
      group.add(blk);
    });

    // Scattered fallen sandstone rubble boulders around the breach base!
    const rubbleCoords: [number, number, number, number][] = [
      [-3.2, 0.35, -12.3, 0.65],
      [-1.8, 0.28, -12.1, 0.52],
      [0.4, 0.32, -12.4, 0.58],
      [2.1, 0.36, -12.2, 0.68],
      [3.4, 0.26, -12.0, 0.48],
      [-0.7, 0.22, -11.5, 0.42],
      [1.3, 0.24, -11.4, 0.44],
    ];
    rubbleCoords.forEach(([rx, ry, rz, rs], idx) => {
      const rbl = new THREE.Mesh(new THREE.BoxGeometry(rs * 1.3, rs * 0.85, rs), wallMat);
      rbl.position.set(rx, ry, rz);
      rbl.rotation.set(idx * 0.4, idx * 0.8, idx * 0.3);
      addEdgeLines(rbl, 28, 0x2b1e12);
      group.add(rbl);
    });
  }

  for (let x = -48; x <= 48; x += 2.6) {
    if (withBreach && Math.abs(x) < 4.0) continue;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.85), wallMat);
    m.position.set(x, 10.15, -14.2);
    group.add(m);
  }

  // Towering Byzantine Watchtowers with Red Pyramidal Roofs & Crimson Banners
  for (const tx of [-26, -12, 12, 26]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 14.0, 4.6), wallMat);
    tower.position.set(tx, 7.0, -13.5);
    addEdgeLines(tower, 28, 0x3b2c1d);
    group.add(tower);

    for (const by of [5.5, 10.2]) {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.55, 4.7), brickBandMat);
      tb.position.set(tx, by, -13.5);
      group.add(tb);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.2, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(tx, 15.6, -13.5);
    addInkOutline(roof, 1.03);
    group.add(roof);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), goldMat);
    pole.position.set(tx, 18.0, -13.5);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 0.06), bannerMat);
    flag.position.set(tx + 0.9, 18.7, -13.5);
    group.add(pole, flag);
  }

  // Byzantine Bean Guards standing on the outer battlements
  const guards: BeanCharacter[] = [];
  for (const gx of [-6.0, -2.0, 2.0, 6.0]) {
    if (withBreach && Math.abs(gx) < 3.5) continue;
    const g = new BeanCharacter({
      armor: 'byzantineBlue',
      headgear: 'byzantineHelmet',
      expression: 'focused',
    });
    g.root.position.set(gx, 4.6, -8.5);
    group.add(g.root);
    guards.push(g);
  }

  // Optional piece-by-piece patch items (sandbags, wooden barrels, cross-timbers) for dynamic stacking!
  let patchPieces: { mesh: THREE.Object3D; targetY: number; delay: number }[] | undefined;
  if (withBreach) {
    patchPieces = [];
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7c4e24, roughness: 0.85 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xa68a64, roughness: 0.92 });
    const plankMat = new THREE.MeshStandardMaterial({
      map: createWoodPlankTexture('#8c5a2b', 'rgba(30,15,5,0.5)', 2, 1),
      roughness: 0.82,
    });

    // 1. Base Earth Sandbags (drop in first: 0.4s..1.8s)
    for (let i = 0; i < 6; i++) {
      const sx = -2.5 + i * 1.0;
      const sack = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.56, 0.86), sackMat);
      sack.position.set(sx, 2.55, -13.6);
      sack.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
      addInkOutline(sack, 1.04);
      group.add(sack);
      patchPieces.push({ mesh: sack, targetY: 2.55, delay: 0.3 + i * 0.25 });
    }

    // 2. Stacked Wooden Barrels (drop in row by row: 1.5s..5.2s)
    let bIdx = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = -2; col <= 2; col++) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.22, 12), barrelMat);
        const ty = 3.25 + row * 1.24;
        b.position.set(col * 1.14 + (row % 2) * 0.25, ty, -14.05);
        addInkOutline(b, 1.04);
        group.add(b);
        patchPieces.push({ mesh: b, targetY: ty, delay: 1.4 + bIdx * 0.24 });
        bIdx++;
      }
    }

    // 3. Heavy Cross-Timber Braces nailed across the front (slam in at 4.6s, 5.4s, 6.1s!)
    const braceSpecs: [number, number, number][] = [
      [4.2, 0.07, 4.6],
      [5.5, -0.06, 5.4],
      [6.7, 0.05, 6.1],
    ];
    braceSpecs.forEach(([by, rz, delay]) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.52, 0.45), plankMat);
      brace.position.set(0, by, -13.25);
      brace.rotation.z = rz;
      addEdgeLines(brace, 25, 0x1c0f06);
      group.add(brace);
      patchPieces!.push({ mesh: brace, targetY: by, delay });
    });
  }

  return { group, moatMat, guards, patchPieces };
}

/**
 * Reusable 8-meter Basilica Bronze Mega-Cannon on heavy oak siege carriage!
 */
function buildBasilicaCannon(): {
  root: THREE.Group;
  barrelMat: THREE.MeshStandardMaterial;
  muzzleFlash: THREE.Group;
} {
  const root = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6b4220', 'rgba(25,12,4,0.6)', 3, 1),
    roughness: 0.84,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.82, roughness: 0.35 });
  const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x5a4628,
    metalness: 0.76,
    roughness: 0.32,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const brassRingMat = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    metalness: 0.85,
    roughness: 0.28,
  });

  // Heavy Oak Siege Carriage Bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.85, 2.6), oakMat);
  bed.position.set(0, 0.95, 0);
  addEdgeLines(bed, 25, 0x1c0f06);
  root.add(bed);

  // Side support cheeks
  for (const cz of [-1.05, 1.05]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 0.42), oakMat);
    cheek.position.set(-0.2, 1.85, cz);
    addEdgeLines(cheek, 25, 0x1c0f06);
    root.add(cheek);
  }

  // 4 Heavy Iron-Rimmed Siege Wheels
  for (const wx of [-2.8, 2.4]) {
    for (const wz of [-1.45, 1.45]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.34, 18), oakMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.85, wz);
      addInkOutline(wheel, 1.04);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 10, 20), ironMat);
      rim.position.set(wx, 0.85, wz);
      root.add(wheel, rim);
    }
  }

  // Monumental 8-Meter Bronze Barrel (pointing toward +X)
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0.4, 2.45, 0);
  barrelGroup.rotation.z = 0.06; // Slight upward firing elevation!

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 8.2, 24), barrelMat);
  barrel.rotation.z = -Math.PI / 2;
  addInkOutline(barrel, 1.028);
  barrelGroup.add(barrel);

  // Decorative Ottoman Bronze Reinforcing Rings along the 8m barrel
  for (const rx of [-3.4, -2.0, -0.6, 0.8, 2.2, 3.6]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76 - (rx + 3.4) * 0.02, 0.09, 10, 24), brassRingMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = rx;
    barrelGroup.add(ring);
  }

  // Dark Bore Mouth at front (+X)
  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.2, 20),
    new THREE.MeshBasicMaterial({ color: 0x09090b })
  );
  bore.rotation.z = -Math.PI / 2;
  bore.position.x = 4.06;
  barrelGroup.add(bore);

  // Breech Knob at rear (-X)
  const breech = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), brassRingMat);
  breech.position.x = -4.2;
  barrelGroup.add(breech);

  // Explosive Muzzle Flash Group (hidden until firing!)
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(4.5, 0, 0);
  const f1 = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.92 })
  );
  f1.scale.set(1.9, 1.1, 1.1);
  const f2 = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
  );
  f2.position.x = 0.5;
  muzzleFlash.add(f1, f2);
  muzzleFlash.visible = false;
  barrelGroup.add(muzzleFlash);

  root.add(barrelGroup);
  return { root, barrelMat, muzzleFlash };
}

// ============================================================================
// SCENE 1 & 3: THEODOSIAN WALLS HERO + COMEDIC CATAPULT BOUNCE
// ============================================================================
export function createCh2WallsHeroScene(): Ch2SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8b496, 0.0075);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x3b3528, 1.25));
  const sun = new THREE.DirectionalLight(0xffcb8c, 2.0);
  sun.position.set(22, 26, 20);
  scene.add(sun);

  const { group: wallGroup, moatMat, guards } = buildTheodosianWallSection(false);
  scene.add(wallGroup);

  // Foreground wooden siege stakes (cheval-de-frise) for 1-of-1 foreground depth framing!
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.9 });
  for (let i = -3; i <= 3; i++) {
    const stake = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.2, 6), stakeMat);
    stake.position.set(i * 2.8 - 2.0, 0.95, 11.2);
    stake.rotation.x = -0.38;
    stake.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    addInkOutline(stake, 1.06);
    scene.add(stake);
  }

  // Circling stylized birds in the golden sky (micro-detail atmosphere!)
  const birds: THREE.Group[] = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 });
  for (let i = 0; i < 5; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.18), birdMat);
    lw.position.x = -0.32;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.18), birdMat);
    rw.position.x = 0.32;
    bg.add(lw, rw);
    bg.position.set(-12 + i * 6, 15 + (i % 3) * 1.8, -18 - i * 2);
    scene.add(bg);
    birds.push(bg);
  }

  // Medieval Wooden Catapult in foreground for Shot 3 ("Ketapel batu zaman dulu cuma bikin debu!")
  const catapult = new THREE.Group();
  catapult.position.set(-7.5, 0, 7.5);
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#7a4b23', 'rgba(25,12,4,0.55)', 2, 1),
    roughness: 0.85,
  });
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 3.6), woodMat);
  cBase.position.y = 0.45;
  addEdgeLines(cBase, 25, 0x1c0f06);
  const cArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), woodMat);
  cArm.position.set(0, 2.0, -0.3);
  cArm.rotation.x = -0.35;
  catapult.add(cBase, cArm);
  scene.add(catapult);

  // Small Stone Boulder & Mini Dust Puff for the comic bounce!
  const rock = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c7b78, roughness: 0.92 })
  );
  addInkOutline(rock, 1.07);
  rock.visible = false;
  scene.add(rock);

  const dustGroup = new THREE.Group();
  const dustPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 + (i % 3) * 0.14, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xe5dcc8, transparent: true, opacity: 0.8 })
    );
    dustGroup.add(puff);
    dustPuffs.push(puff);
  }
  dustGroup.position.set(0, 3.6, -7.8);
  dustGroup.visible = false;
  scene.add(dustGroup);

  const update = (t: number, shotId: string, dur: number) => {
    if (moatMat.normalMap) moatMat.normalMap.offset.set(t * 0.03, t * 0.02);

    // Animate circling birds
    birds.forEach((b, idx) => {
      b.position.x = ((b.position.x + 25 + t * (1.2 + idx * 0.15)) % 50) - 25;
      const flap = Math.sin(t * 9 + idx * 1.4) * 0.42;
      b.children[0].rotation.z = flap;
      b.children[1].rotation.z = -flap;
    });

    if (shotId === 'ch2_walls_hero') {
      catapult.visible = false;
      rock.visible = false;
      dustGroup.visible = false;
      guards.forEach((g, idx) => {
        g.setExpression('smug');
        g.setIdle(t, idx * 0.6);
      });

      // 2 Dramatic Cuts: Foreground stakes low-angle tilt-up -> battlement smug guards!
      if (t < 3.8) {
        const u = t / 3.8;
        camera.position.set(THREE.MathUtils.lerp(-11.5, -3.5, u), THREE.MathUtils.lerp(2.3, 5.2, u), 15.2);
        camera.lookAt(0, THREE.MathUtils.lerp(5.8, 6.8, u), -12.5);
      } else {
        const u = Math.min(1, (t - 3.8) / Math.max(0.1, dur - 3.8));
        camera.position.set(THREE.MathUtils.lerp(8.5, 4.2, u), THREE.MathUtils.lerp(7.6, 6.4, u), 4.5);
        camera.lookAt(0, 5.8, -8.8);
      }
    } else {
      // ch2_catapult_bounce (4.3s): 1-of-1 SLAPSTICK!
      // Cut 3A (0..2.0s): Catapult launches tiny boulder -> BOINKS off wall with mini dust puff
      // Cut 3B (2.0..4.3s): Whip-zoom right onto Byzantine guards bursting out LAUGHING WITH TEARS (one falls backward kicking legs!)
      catapult.visible = true;
      const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
      cArm.rotation.x = p < 0.18 ? THREE.MathUtils.lerp(-0.9, 0.45, p / 0.18) : 0.45;

      if (p < 0.46) {
        const u = p / 0.46;
        rock.visible = true;
        dustGroup.visible = false;
        rock.position.set(
          THREE.MathUtils.lerp(-7.2, 0.0, u),
          THREE.MathUtils.lerp(3.4, 3.6, u) + Math.sin(u * Math.PI) * 3.8,
          THREE.MathUtils.lerp(6.8, -7.8, u)
        );
        guards.forEach((g, idx) => {
          g.setExpression('smug');
          g.setIdle(t, idx * 0.5);
        });
        camera.position.set(THREE.MathUtils.lerp(-3.2, 2.2, u), 4.2, THREE.MathUtils.lerp(11.2, 5.2, u));
        camera.lookAt(THREE.MathUtils.lerp(-2.5, 0, u), 4.0, -7.8);
      } else {
        // Post-bounce slapstick reaction!
        const u = (p - 0.46) / 0.54;
        rock.visible = u < 0.45;
        rock.position.set(
          THREE.MathUtils.lerp(0.0, 1.4, u * 2),
          Math.max(0.2, 3.6 - u * u * 18.0 + Math.sin(Math.min(1, u * 2.5) * Math.PI) * 0.9),
          THREE.MathUtils.lerp(-7.8, -4.2, u * 2)
        );
        dustGroup.visible = u < 0.35;
        dustPuffs.forEach((pf, idx) => {
          const ang = (idx / 6) * Math.PI * 2;
          pf.position.set(Math.cos(ang) * u * 2.4, Math.sin(ang) * u * 1.9, u * 0.8);
          pf.scale.setScalar(Math.max(0.01, (1 - u / 0.35) * 1.15));
        });

        // Guards burst out LAUGHING WITH TEARS! Guard #2 tips backward with legs kicking up!
        guards.forEach((g, idx) => {
          g.setExpression('laughTears');
          if (idx === 1) {
            g.setLaughFallBack(t, idx * 0.7);
          } else {
            g.setLaughBend(t, idx * 0.7);
          }
        });

        // Whip-zoom close-up onto the laughing guards on the battlements!
        const zEase = THREE.MathUtils.smoothstep(u, 0, 0.25);
        camera.position.set(THREE.MathUtils.lerp(2.2, 0.2, zEase), THREE.MathUtils.lerp(4.4, 6.2, zEase), THREE.MathUtils.lerp(5.2, -1.6, zEase));
        camera.lookAt(-0.4, 5.75, -8.5);
      }
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 2: CYAN X-RAY HOLOGRAM CUTAWAY OF THE 3-LAYER THEODOSIAN DEFENSE!
// ============================================================================
export function createCh2XRayWallsScene(): Ch2SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06101d);
  scene.fog = new THREE.FogExp2(0x06101d, 0.014);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0x38bdf8, 0x082f49, 1.4));

  // Blueprint Hologram Floor Grid
  const grid = new THREE.GridHelper(60, 40, 0x0ea5e9, 0x0c4a6e);
  grid.position.y = 0;
  scene.add(grid);

  const makeHoloMat = (hex: number, opacity: number) =>
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
    });

  const makeWireMat = (hex: number) =>
    new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.92 });

  const addHoloBox = (
    parent: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    fillMat: THREE.MeshBasicMaterial,
    wireMat: THREE.LineBasicMaterial
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, fillMat);
    mesh.position.set(x, y, z);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat);
    mesh.add(edges);
    parent.add(mesh);
    return mesh;
  };

  // LAYER 1: 20M WATER MOAT (z = +5.0)
  const layer1 = new THREE.Group();
  const l1Fill = makeHoloMat(0x0284c7, 0.35);
  const l1Wire = makeWireMat(0x38bdf8);
  addHoloBox(layer1, 22, 0.7, 5.2, 0, 0.35, 5.2, l1Fill, l1Wire);
  // Animated water ripple lines across the moat
  for (let i = -3; i <= 3; i++) {
    const wave = new THREE.Mesh(
      new THREE.PlaneGeometry(21.5, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(0, 0.72, 5.2 + i * 0.65);
    layer1.add(wave);
  }
  scene.add(layer1);

  // LAYER 2: 8M OUTER WALL (z = 0.0)
  const layer2 = new THREE.Group();
  const l2Fill = makeHoloMat(0x0ea5e9, 0.25);
  const l2Wire = makeWireMat(0x7dd3fc);
  addHoloBox(layer2, 22, 4.4, 1.8, 0, 2.2, 0.0, l2Fill, l2Wire);
  for (let x = -9; x <= 9; x += 2.25) {
    addHoloBox(layer2, 1.0, 0.75, 1.8, x, 4.78, 0.0, l2Fill, l2Wire);
  }
  // Outer flank bastion towers
  addHoloBox(layer2, 2.8, 5.8, 2.8, -8.5, 2.9, 0.3, l2Fill, l2Wire);
  addHoloBox(layer2, 2.8, 5.8, 2.8, 8.5, 2.9, 0.3, l2Fill, l2Wire);
  scene.add(layer2);

  // LAYER 3: 12M HIGH × 5M THICK INNER MAIN WALL (z = -6.2)
  const layer3 = new THREE.Group();
  const l3Fill = makeHoloMat(0x06b6d4, 0.28);
  const l3Wire = makeWireMat(0x67e8f9);
  addHoloBox(layer3, 24, 8.8, 3.6, 0, 4.4, -6.2, l3Fill, l3Wire);
  for (let x = -10; x <= 10; x += 2.5) {
    addHoloBox(layer3, 1.2, 1.0, 3.6, x, 9.3, -6.2, l3Fill, l3Wire);
  }
  // Massive 12m+ Watchtowers
  addHoloBox(layer3, 4.0, 12.2, 4.4, -9.5, 6.1, -5.8, l3Fill, l3Wire);
  addHoloBox(layer3, 4.0, 12.2, 4.4, 0.0, 12.2 / 2, -5.8, l3Fill, l3Wire);
  addHoloBox(layer3, 4.0, 12.2, 4.4, 9.5, 6.1, -5.8, l3Fill, l3Wire);
  scene.add(layer3);

  // Glowing horizontal X-Ray scanline plane sweeping across the wall!
  const scanPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  scene.add(scanPlane);

  const update = (t: number, _shotId: string, _dur: number) => {
    // Scanline sweeps vertically
    scanPlane.position.set(0, 1.0 + ((t * 3.2) % 11.5), 1.5);

    // Synced layer highlight timings (local t inside ch2_xray_cutaway which starts at 7.4s):
    // 0..8.2s (7.4..15.6s): Overview X-Ray of all 3 layers
    // 8.2..11.1s (15.6..18.5s): Highlight Layer 1 (Parit Air 20m)
    // 11.1..14.1s (18.5..21.5s): Highlight Layer 2 (Tembok Luar 8m)
    // 14.1..20.4s (21.5..27.8s): Highlight Layer 3 (Tembok Utama 12m x 5m)
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);

    const activeLayer = t < 8.2 ? 0 : t < 11.1 ? 1 : t < 14.1 ? 2 : 3;

    l1Fill.color.setHex(activeLayer === 1 ? 0x38bdf8 : 0x0284c7);
    l1Fill.opacity = activeLayer === 1 ? 0.58 + pulse * 0.2 : 0.22;
    l1Wire.color.setHex(activeLayer === 1 ? 0xfef08a : 0x38bdf8);

    l2Fill.color.setHex(activeLayer === 2 ? 0x22d3ee : 0x0ea5e9);
    l2Fill.opacity = activeLayer === 2 ? 0.55 + pulse * 0.2 : 0.2;
    l2Wire.color.setHex(activeLayer === 2 ? 0xfef08a : 0x7dd3fc);

    l3Fill.color.setHex(activeLayer === 3 ? 0x06b6d4 : 0x0891b2);
    l3Fill.opacity = activeLayer === 3 ? 0.58 + pulse * 0.2 : 0.22;
    l3Wire.color.setHex(activeLayer === 3 ? 0xfef08a : 0x67e8f9);

    // 4 Dynamic X-Ray Isometric Camera Cuts!
    if (activeLayer === 0) {
      const u = t / 8.2;
      camera.position.set(THREE.MathUtils.lerp(18.5, 13.5, u), 10.5, THREE.MathUtils.lerp(16.0, 14.5, u));
      camera.lookAt(0, 3.8, -0.5);
    } else if (activeLayer === 1) {
      const u = (t - 8.2) / 2.9;
      camera.position.set(THREE.MathUtils.lerp(13.0, 10.5, u), 6.2, THREE.MathUtils.lerp(13.5, 11.8, u));
      camera.lookAt(0, 1.2, 4.8);
    } else if (activeLayer === 2) {
      const u = (t - 11.1) / 3.0;
      camera.position.set(THREE.MathUtils.lerp(13.5, 11.0, u), 7.6, THREE.MathUtils.lerp(10.5, 8.8, u));
      camera.lookAt(0, 2.8, 0.0);
    } else {
      const u = Math.min(1, (t - 14.1) / 6.3);
      camera.position.set(THREE.MathUtils.lerp(16.5, 11.5, u), 9.2, THREE.MathUtils.lerp(7.5, 5.5, u));
      camera.lookAt(0, 5.2, -5.8);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 4 & 5: BASILICA 8M MEGA-CANNON FIELD + 500KG BLAST + 3-HOUR OVERHEAT!
// ============================================================================
export function createCh2BasilicaCannonScene(): Ch2SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc8a484, 0.008);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 350);
  scene.add(new THREE.HemisphereLight(0xffe0be, 0x3b2c1d, 1.3));
  const sun = new THREE.DirectionalLight(0xffb86c, 2.1);
  sun.position.set(16, 22, 18);
  scene.add(sun);

  // Siege Camp Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 140),
    new THREE.MeshStandardMaterial({ map: createSandTexture(), roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Distant Walls of Constantinople silhouette on the horizon (+X = 55)
  const distWallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(6, 2),
    roughness: 0.9,
  });
  const distWall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 12.0, 90), distWallMat);
  distWall.position.set(55, 6.0, 0);
  scene.add(distWall);

  // Monumental 8-Meter Basilica Mega-Cannon
  const { root: cannonRoot, barrelMat, muzzleFlash } = buildBasilicaCannon();
  cannonRoot.position.set(0, 0, 0);
  scene.add(cannonRoot);

  // INTERNAL MECHANICAL CUTAWAY ELEMENTS (inside the 8m barrel — VS1Z_Q-Klt8 00:49 style!)
  const internalGroup = new THREE.Group();
  internalGroup.position.set(0.4, 2.45, 0);
  internalGroup.rotation.z = 0.06;
  const powderCharge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.8, 16),
    new THREE.MeshBasicMaterial({ color: 0xff6b00 })
  );
  powderCharge.rotation.z = -Math.PI / 2;
  powderCharge.position.x = -2.4;
  const internalBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xd6d3ce, roughness: 0.75 })
  );
  addInkOutline(internalBall, 1.05);
  internalBall.position.x = -0.6;
  const sparkLight = new THREE.PointLight(0xffaa00, 0, 8);
  sparkLight.position.set(-2.0, 0, 0);
  internalGroup.add(powderCharge, internalBall, sparkLight);
  internalGroup.visible = false;
  cannonRoot.add(internalGroup);

  // Sultan Muhammad Al-Fatih & Engineer Orban inspecting the monster cannon!
  const sultan = new BeanCharacter({
    armor: 'ottomanSultan',
    headgear: 'sultanTurban',
    expression: 'focused',
  });
  sultan.root.position.set(-2.4, 0, 3.3);
  sultan.root.rotation.y = 2.6;
  scene.add(sultan.root);

  const orban = new BeanCharacter({
    armor: 'peasantBrown',
    headgear: 'hairCap',
    expression: 'smug',
  });
  orban.root.position.set(-0.6, 0, 3.4);
  orban.root.rotation.y = 3.0;
  scene.add(orban.root);

  // Ottoman Artillery Crewmen (pouring olive oil + exhausted waiting!)
  const crew1 = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'awkwardTeeth' });
  crew1.root.position.set(2.2, 0, 2.2);
  crew1.root.rotation.y = 3.1;
  const crew2 = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'worried' });
  crew2.root.position.set(-2.9, 0, 2.5);
  crew2.root.rotation.y = 0.3;
  scene.add(crew1.root, crew2.root);

  // Shimmering Golden Olive Oil Stream pouring onto the overheated barrel!
  const oilStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 1.45, 10),
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    })
  );
  oilStream.position.set(2.1, 3.55, 0.45);
  oilStream.rotation.x = -0.35;
  oilStream.visible = false;
  scene.add(oilStream);

  // Giant 500 KG Stone Cannonballs stacked right next to the cannon!
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c7a74, roughness: 0.9 });
  const ammoPositions: [number, number, number][] = [
    [-4.6, 0.56, 2.6],
    [-3.5, 0.56, 2.6],
    [-4.05, 0.56, 1.65],
    [-4.05, 1.48, 2.25],
  ];
  ammoPositions.forEach(([x, y, z]) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 14), stoneMat);
    ball.position.set(x, y, z);
    addInkOutline(ball, 1.045);
    scene.add(ball);
  });

  // Flying 500kg Stone Projectile (active during firing!)
  const projectile = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12), stoneMat);
  addInkOutline(projectile, 1.05);
  projectile.visible = false;
  scene.add(projectile);

  // Rising White Steam Clouds + Olive Oil Jars (active during 3-Hour Overheat Cooldown!)
  const steamGroup = new THREE.Group();
  const steamBalls: THREE.Mesh[] = [];
  const rand = mulberry32(202);
  for (let i = 0; i < 14; i++) {
    const sb = new THREE.Mesh(
      new THREE.SphereGeometry(0.35 + rand() * 0.35, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.65 })
    );
    steamGroup.add(sb);
    steamBalls.push(sb);
  }
  steamGroup.visible = false;
  scene.add(steamGroup);

  // Glowing Overheat Point Light on the barrel
  const heatLight = new THREE.PointLight(0xff4500, 0, 14);
  heatLight.position.set(1.2, 3.6, 1.2);
  scene.add(heatLight);

  // Olive Oil Amphora Jars near crew during cooldown
  const jarMat = new THREE.MeshStandardMaterial({ color: 0xc27836, roughness: 0.65 });
  const oilJars = new THREE.Group();
  for (const [jx, jz] of [
    [1.6, 2.1],
    [2.1, 2.3],
    [3.0, 2.0],
  ]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.68, 12), jarMat);
    jar.position.set(jx, 0.34, jz);
    addInkOutline(jar, 1.06);
    oilJars.add(jar);
  }
  oilJars.visible = false;
  scene.add(oilJars);

  // Warm Campfire Torch behind the battery
  const torch = new CampfireSystem(777);
  torch.root.scale.setScalar(0.65);
  torch.root.position.set(-5.8, 0.1, -2.5);
  scene.add(torch.root);

  const update = (t: number, shotId: string, _dur: number) => {
    torch.update(t, 0);
    sultan.setPointCommand(t, 0);
    orban.setIdle(t, 0.7);

    if (shotId === 'ch2_basilica_cannon') {
      // Total 20.4s (32.1s - 52.5s) — 1-OF-1 4-CUT CHOREOGRAPHY:
      // Cut 4A (0..5.2s): Foreground-framed hero reveal (500kg balls in foreground + Al-Fatih pointing + Orban proud!)
      // Cut 4B (5.2..10.4s): Macro Tracking Glide skimming inches above the gleaming 8m bronze barrel!
      // Cut 4C (10.4..15.8s): INTERNAL X-RAY BARREL CUTAWAY (VS1Z_Q-Klt8 00:49 style!) — gunpowder igniting & pushing 500kg ball!
      // Cut 4D (15.8..20.4s): BOOM! Muzzle blast, recoil, micro-shake & flying 500kg stone boulder!
      barrelMat.emissive.setHex(0x000000);
      barrelMat.emissiveIntensity = 0;
      heatLight.intensity = 0;
      steamGroup.visible = false;
      oilJars.visible = false;
      oilStream.visible = false;
      cannonRoot.position.x = 0;
      crew1.setExpression('focused');
      crew1.setIdle(t, 1.4);
      crew2.setExpression('focused');
      crew2.setIdle(t, 2.1);

      if (t < 5.2) {
        barrelMat.transparent = false;
        barrelMat.opacity = 1;
        internalGroup.visible = false;
        sparkLight.intensity = 0;
        muzzleFlash.visible = false;
        projectile.visible = false;
        const u = t / 5.2;
        camera.position.set(THREE.MathUtils.lerp(-5.8, -2.4, u), 2.85, THREE.MathUtils.lerp(9.6, 8.8, u));
        camera.lookAt(0.2, 1.95, 0.4);
      } else if (t < 10.4) {
        barrelMat.transparent = false;
        barrelMat.opacity = 1;
        internalGroup.visible = false;
        sparkLight.intensity = 0;
        muzzleFlash.visible = false;
        projectile.visible = false;
        const u = (t - 5.2) / 5.2;
        // Macro low tracking glide skimming right along the gleaming bronze rings!
        camera.position.set(THREE.MathUtils.lerp(-3.8, 4.4, u), 3.35, 3.6);
        camera.lookAt(THREE.MathUtils.lerp(-1.2, 3.8, u), 2.55, 0);
      } else if (t < 15.8) {
        // INTERNAL MECHANICAL X-RAY CUTAWAY (VS1Z_Q-Klt8 00:49 style!)
        const u = (t - 10.4) / 5.4;
        barrelMat.transparent = true;
        barrelMat.opacity = 0.24;
        internalGroup.visible = true;
        muzzleFlash.visible = false;
        projectile.visible = false;
        // Gunpowder ignites bright orange-yellow & launches the 500kg stone ball forward inside the bore!
        const ignite = THREE.MathUtils.smoothstep(u, 0.35, 0.65);
        sparkLight.intensity = ignite * 12.0;
        (powderCharge.material as THREE.MeshBasicMaterial).color.setHex(u > 0.45 ? 0xfef08a : 0xff5500);
        powderCharge.scale.set(1 + ignite * 0.35, 1 + ignite * 0.25, 1 + ignite * 0.25);
        internalBall.position.x = THREE.MathUtils.lerp(-0.9, 3.4, THREE.MathUtils.smoothstep(u, 0.42, 0.98));
        camera.position.set(THREE.MathUtils.lerp(-1.5, 2.2, u), 3.0, THREE.MathUtils.lerp(4.6, 3.9, u));
        camera.lookAt(THREE.MathUtils.lerp(-0.8, 1.8, u), 2.5, 0);
      } else {
        // FIRING SEQUENCE (15.8..20.4s)!
        barrelMat.transparent = false;
        barrelMat.opacity = 1;
        internalGroup.visible = false;
        sparkLight.intensity = 0;
        const ft = t - 15.8;
        const fired = ft > 0.35;
        const blastAge = Math.max(0, ft - 0.35);
        muzzleFlash.visible = fired && blastAge < 0.45;
        if (muzzleFlash.visible) {
          muzzleFlash.scale.setScalar(1.0 + blastAge * 2.6);
        }
        cannonRoot.position.x = fired ? -Math.exp(-blastAge * 3.5) * 1.15 : 0;
        projectile.visible = fired && blastAge < 2.8;
        if (projectile.visible) {
          const pu = blastAge / 2.8;
          projectile.position.set(
            THREE.MathUtils.lerp(4.6, 54.0, pu),
            2.7 + Math.sin(pu * Math.PI) * 5.5,
            0
          );
        }
        const shake = fired && blastAge < 0.8 ? Math.sin(blastAge * 60) * 0.28 * (1 - blastAge / 0.8) : 0;
        camera.position.set(THREE.MathUtils.lerp(5.5, 9.5, Math.min(1, ft / 4.6)) + shake, 3.4 + shake * 0.6, 11.2);
        camera.lookAt(THREE.MathUtils.lerp(2.5, 16.0, Math.min(1, blastAge / 2.5)), 2.6, 0);
      }
    } else {
      // ch2_overheat_cooldown (11.3s: 52.5s - 63.8s):
      // Glowing Red-Hot Barrel + Golden Olive Oil Stream + Sweating & Exhausted Crewmen!
      barrelMat.transparent = false;
      barrelMat.opacity = 1;
      internalGroup.visible = false;
      sparkLight.intensity = 0;
      muzzleFlash.visible = false;
      projectile.visible = false;
      cannonRoot.position.x = 0;
      steamGroup.visible = true;
      oilJars.visible = true;
      oilStream.visible = true;

      const heatPulse = 0.78 + 0.22 * Math.sin(t * 6.5);
      barrelMat.emissive.setHex(0xff3800);
      barrelMat.emissiveIntensity = 1.45 * heatPulse;
      heatLight.intensity = 6.5 * heatPulse;

      steamBalls.forEach((sb, idx) => {
        const cycle = (t * 0.75 + idx * 0.19) % 1.0;
        const bx = THREE.MathUtils.lerp(-2.8, 3.6, (idx % 7) / 6);
        sb.position.set(bx + Math.sin(t * 2 + idx) * 0.25, 3.0 + cycle * 3.2, Math.cos(idx * 2) * 0.45);
        sb.scale.setScalar(0.5 + cycle * 1.45);
        (sb.material as THREE.MeshBasicMaterial).opacity = Math.sin(cycle * Math.PI) * 0.65;
      });

      // Crew 1 frantically pouring olive oil (sweating awkwardTeeth!), Crew 2 slumped exhausted!
      crew1.setExpression('awkwardTeeth');
      crew1.setPourBucket(0.65 + Math.sin(t * 5) * 0.25);
      crew2.setExpression('worried');
      crew2.setSlumpExhausted(t, 0.5);

      if (t < 5.8) {
        const u = t / 5.8;
        camera.position.set(THREE.MathUtils.lerp(-0.5, 3.4, u), 3.3, THREE.MathUtils.lerp(6.4, 5.4, u));
        camera.lookAt(1.2, 2.55, 0.2);
      } else {
        const u = Math.min(1, (t - 5.8) / 5.5);
        camera.position.set(THREE.MathUtils.lerp(4.4, -0.8, u), 3.2, THREE.MathUtils.lerp(7.8, 8.6, u));
        camera.lookAt(0.0, 2.1, 0.6);
      }
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 6: BYZANTINE BREACH REPAIR & TUG-OF-WAR STALEMATE (63.8s - 76.01s)
// ============================================================================
export function createCh2WallRepairScene(): Ch2SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x4b3d54, 0.011);
  addSky(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 350);
  scene.add(new THREE.HemisphereLight(0xc4b5fd, 0x2c2238, 1.15));
  const warmLight = new THREE.PointLight(0xff9f43, 9.5, 28);
  warmLight.position.set(0, 5.2, -9.8);
  scene.add(warmLight);

  const { group: wallGroup, moatMat, guards, patchPieces } = buildTheodosianWallSection(true);
  scene.add(wallGroup);

  // Rising gray-orange blast smoke inside the jagged wall breach!
  const smokeBalls: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const sm = new THREE.Mesh(
      new THREE.SphereGeometry(0.55 + (i % 3) * 0.25, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.35 })
    );
    scene.add(sm);
    smokeBalls.push(sm);
  }

  // 6 ACTIVE SPRINTING BYZANTINE BUILDERS — ACTUALLY RUNNING BACK & FORTH CARRYING REAL 3D PROPS!
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7c4e24, roughness: 0.85 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xa68a64, roughness: 0.92 });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x8c5a2b, roughness: 0.82 });

  interface RunnerWorker {
    char: BeanCharacter;
    prop: THREE.Mesh;
    fromX: number;
    toX: number;
    z: number;
    speed: number;
    phase: number;
  }
  const runners: RunnerWorker[] = [];
  const workerRoutes: { fromX: number; toX: number; z: number; kind: 'barrel' | 'sack' | 'plank'; speed: number; phase: number }[] = [
    { fromX: -9.5, toX: -2.0, z: -11.4, kind: 'barrel', speed: 0.55, phase: 0.0 },
    { fromX: 9.5, toX: 2.0, z: -11.6, kind: 'barrel', speed: 0.52, phase: 0.35 },
    { fromX: -8.5, toX: -0.6, z: -10.5, kind: 'sack', speed: 0.65, phase: 0.62 },
    { fromX: 8.8, toX: 0.8, z: -10.7, kind: 'plank', speed: 0.58, phase: 0.18 },
    { fromX: -10.2, toX: -1.3, z: -12.1, kind: 'sack', speed: 0.6, phase: 0.82 },
    { fromX: 10.0, toX: 1.4, z: -12.0, kind: 'barrel', speed: 0.56, phase: 0.48 },
  ];

  workerRoutes.forEach((rt, i) => {
    const b = new BeanCharacter({
      armor: i % 2 === 0 ? 'byzantineBlue' : 'peasantBrown',
      headgear: i % 2 === 0 ? 'byzantineHelmet' : 'hairCap',
      expression: i % 2 === 0 ? 'shockTinyPupil' : 'awkwardTeeth',
    });

    // Attach a real 3D carried prop right in front of the worker's raised hands!
    let prop: THREE.Mesh;
    if (rt.kind === 'barrel') {
      prop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 10), barrelMat);
      prop.rotation.z = Math.PI / 2;
    } else if (rt.kind === 'sack') {
      prop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.52), sackMat);
    } else {
      prop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.22, 0.26), plankMat);
    }
    addInkOutline(prop, 1.05);
    prop.position.set(0, 1.15, 0.58);
    b.bodyGroup.add(prop);

    b.root.position.set(rt.fromX, 0.08, rt.z);
    scene.add(b.root);
    runners.push({ char: b, prop, fromX: rt.fromX, toX: rt.toX, z: rt.z, speed: rt.speed, phase: rt.phase });
  });

  // Frantic Byzantine Commander standing right on top of the jagged wall edge waving orders!
  const commander = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'byzantineHelmet',
    expression: 'shockTinyPupil',
  });
  commander.root.position.set(-4.6, 4.6, -8.5);
  commander.root.rotation.y = 0.65;
  scene.add(commander.root);

  // Flickering Work Torches illuminating the frantic repair crew
  const t1 = new CampfireSystem(801);
  t1.root.scale.setScalar(0.55);
  t1.root.position.set(-4.5, 0.1, -10.5);
  const t2 = new CampfireSystem(802);
  t2.root.scale.setScalar(0.55);
  t2.root.position.set(4.5, 0.1, -10.5);
  scene.add(t1.root, t2.root);

  // Distant Ottoman Basilica Cannon across the field for the Cut 6C Stalemate wide shot!
  const { root: farCannon } = buildBasilicaCannon();
  farCannon.position.set(-6.0, 0, 12.0);
  farCannon.rotation.y = Math.PI / 2;
  scene.add(farCannon);

  const update = (t: number, _shotId: string, dur: number) => {
    if (moatMat.normalMap) moatMat.normalMap.offset.set(t * 0.03, t * 0.02);
    t1.update(t, 0);
    t2.update(t, 0);
    guards.forEach((g, idx) => g.setIdle(t, idx * 0.5));
    commander.setPanic(t, 0.3);

    // Animate rising blast smoke inside the breach
    smokeBalls.forEach((sm, idx) => {
      const cy = (t * 0.45 + idx * 0.14) % 1.0;
      sm.position.set(-2.6 + (idx % 5) * 1.3 + Math.sin(t * 2 + idx) * 0.3, 2.2 + cy * 5.8, -13.6);
      sm.scale.setScalar(0.6 + cy * 1.6);
      (sm.material as THREE.MeshBasicMaterial).opacity = Math.sin(cy * Math.PI) * 0.32;
    });

    // Animate 6 workers ACTUALLY SPRINTING back and forth carrying & dropping props into the breach!
    runners.forEach((rw, idx) => {
      const cycle = (t * rw.speed + rw.phase) % 2.0; // 0..1 = sprint TO breach with prop, 1..2 = sprint BACK empty!
      const goingIn = cycle < 1.0;
      const u = goingIn ? cycle : 2.0 - cycle;
      const curX = THREE.MathUtils.lerp(rw.fromX, rw.toX, u);
      const dir = rw.toX > rw.fromX ? (goingIn ? Math.PI / 2 : -Math.PI / 2) : goingIn ? -Math.PI / 2 : Math.PI / 2;

      rw.char.root.position.set(curX, 0.08, rw.z + Math.sin(u * Math.PI) * 0.45);
      rw.char.root.rotation.y = dir;
      rw.prop.visible = goingIn;

      if (goingIn && u > 0.82) {
        // Heaving/tossing the barrel/sandbag up into the breach!
        const heave = (u - 0.82) / 0.18;
        rw.char.setPourBucket(heave);
        rw.prop.position.set(0, 1.2 + heave * 0.65, 0.55 + heave * 0.35);
      } else if (goingIn) {
        rw.char.setWorkCarry(t + idx * 0.4, 12.5);
        rw.prop.position.set(0, 1.15, 0.58);
      } else {
        rw.char.setWalk(t + idx * 0.4, 13.5);
      }
    });

    // Piece-by-piece progressive slam-in animation for every sandbag, barrel, and cross-timber!
    if (patchPieces) {
      patchPieces.forEach(({ mesh, targetY, delay }) => {
        if (t < delay) {
          mesh.visible = false;
        } else {
          mesh.visible = true;
          const p = Math.min(1, (t - delay) / 0.32);
          const ease = 1 - Math.pow(1 - p, 3);
          mesh.position.y = THREE.MathUtils.lerp(targetY + 1.8, targetY, ease);
          mesh.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.0, ease));
        }
      });
    }

    // 3 DYNAMIC CAMERA BEATS (VS1Z_Q-Klt8 directing energy!):
    // Beat 6A (0..3.6s): Low-angle right inside the jagged smoking breach watching workers sprint past!
    // Beat 6B (3.6..7.2s): Dynamic angled medium push-in watching barrels & timbers slam into place!
    // Beat 6C (7.2..12.2s): Wide twilight battlefield pull-back (patched wall vs smoking Basilica cannon!)
    if (t < 3.6) {
      const u = t / 3.6;
      camera.position.set(THREE.MathUtils.lerp(-5.8, -1.8, u), 2.35, THREE.MathUtils.lerp(-5.2, -6.2, u));
      camera.lookAt(0.4, 3.2, -13.5);
    } else if (t < 7.2) {
      const u = (t - 3.6) / 3.6;
      camera.position.set(THREE.MathUtils.lerp(5.2, 1.5, u), 4.8, THREE.MathUtils.lerp(-3.2, -5.0, u));
      camera.lookAt(-0.4, 4.3, -13.5);
    } else {
      const u = Math.min(1, (t - 7.2) / Math.max(0.1, dur - 7.2));
      camera.position.set(THREE.MathUtils.lerp(-14.5, -8.5, u), 8.2, THREE.MathUtils.lerp(22.0, 17.5, u));
      camera.lookAt(-1.5, 3.8, -6.0);
    }
  };

  return { scene, camera, update };
}
