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

export interface Ch3SceneController {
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
 * Vintage cartography map texture for Chapter 3 Tactical Map (Constantinople Triangle + Golden Horn + Galata).
 */
function createCh3MapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Muted vintage sea (#B6C3C5 matching user's historical map reference!)
  ctx.fillStyle = '#B6C3C5';
  ctx.fillRect(0, 0, 1024, 1024);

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

  // Constantinople Peninsula (West & South)
  drawLand([
    [0, 340],
    [220, 380],
    [430, 470],
    [590, 560],
    [650, 650],
    [520, 740],
    [260, 780],
    [0, 810],
  ]);

  // Galata / Pera Peninsula (North of Golden Horn)
  drawLand([
    [0, 0],
    [720, 0],
    [700, 290],
    [640, 440],
    [520, 430],
    [340, 330],
    [140, 270],
    [0, 240],
  ]);

  // Anatolia (East across Bosphorus)
  drawLand([
    [820, 0],
    [1024, 0],
    [1024, 1024],
    [840, 1024],
    [790, 680],
    [810, 340],
  ]);

  // Subtle vintage labels
  ctx.fillStyle = '#3B342B';
  ctx.font = 'italic 600 30px Georgia, serif';
  ctx.fillText('Constantinopolis', 260, 635);
  ctx.fillText('Galata', 460, 260);
  ctx.fillStyle = '#1E3A5F';
  ctx.font = 'italic 700 28px Georgia, serif';
  ctx.fillText('Tanduk Emas (Golden Horn)', 195, 365);
  ctx.fillText('Selat Bosphorus', 680, 520);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SCENE 1: REAL 3D LOCATION — CONSTANTINOPLE PENINSULA, GOLDEN HORN BAY & GALATA!
// (0.0s - 19.5s, 5 Rapid Dynamic Aerial & Ground Beats!)
// ============================================================================
export function createCh3TacticalMapScene(): Ch3SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc4b09e, 0.0055);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffe8cc, 0x264653, 1.35));
  const sun = new THREE.DirectionalLight(0xffcb8c, 2.0);
  sun.position.set(22, 30, 18);
  scene.add(sun);

  // REAL SHIMMERING 3D OCEAN & GOLDEN HORN BAY WATER!
  const ocean = createOceanWater(0x1f5b82, createWaterNormalTexture());
  ocean.mesh.position.y = 0;
  scene.add(ocean.mesh);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4f7d38, roughness: 0.9 });
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9e8968, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(6, 2),
    roughness: 0.85,
  });
  const brickBandMat = new THREE.MeshStandardMaterial({ color: 0x8e3b2e, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xa63a2b, roughness: 0.78 });
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.85 });

  // Helper to extrude realistic elevated 3D coastal land peninsulas rising out of the sea!
  const buildPeninsula = (pts: [number, number][], height = 0.85) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.25, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, [grassMat, cliffMat]);
    mesh.position.y = -0.05;
    addEdgeLines(mesh, 38, 0x2a241b);
    scene.add(mesh);
  };

  // 1) CONSTANTINOPLE PENINSULA (South & West of Golden Horn)
  // Shape coords (x, -z) because rotateX(-PI/2) maps shapeY -> -worldZ!
  buildPeninsula([
    [-28, -14],
    [10, -14],
    [14, -7],
    [10, -1.5],
    [3.5, 1.5],
    [-4.5, 3.2],
    [-12, 4.2],
    [-28, 4.5],
  ], 0.9);

  // 2) GALATA / PERA PENINSULA (North across the narrow Golden Horn inlet!)
  buildPeninsula([
    [-28, 10.5],
    [-8, 9.2],
    [0, 7.6],
    [7.5, 6.2],
    [13, 8.2],
    [15, 22],
    [-28, 22],
  ], 1.15);

  // Rolling Green Galata Hills behind Galata Tower!
  for (const [hx, hz, hr, hy] of [
    [-2, -14.5, 7.5, 4.2],
    [6.5, -13.5, 6.5, 3.6],
    [-11, -15.5, 8.0, 4.6],
  ]) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(hr, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      grassMat
    );
    hill.scale.set(1.3, hy / hr, 0.9);
    hill.position.set(hx, 1.0, hz);
    scene.add(hill);
  }

  // Stylized Trees across Galata Hills & Western Countryside
  const rand = mulberry32(453);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3a7026, roughness: 0.85 });
  for (let i = 0; i < 24; i++) {
    const isGalata = i < 14;
    const tx = isGalata ? -12 + rand() * 22 : -15 - rand() * 8;
    const tz = isGalata ? -9.2 - rand() * 7.5 : -2 + rand() * 12;
    const tr = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 6), trunkMat);
    trunk.position.y = 0.35;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.55 + rand() * 0.25, 10, 8), leafMat);
    crown.position.y = 0.95;
    tr.add(trunk, crown);
    tr.position.set(tx, isGalata ? 1.25 : 0.95, tz);
    scene.add(tr);
  }

  // Fine pale-limestone masonry (22x9 tiny bricks!) so the wall feels 20 METERS TALL like Setau Kita reference!
  const fineLimestoneTex = createSandstoneBrickTexture(22, 9);
  const colossalWallMat = new THREE.MeshStandardMaterial({
    map: fineLimestoneTex,
    color: 0xf4eee0,
    roughness: 0.85,
  });
  const towerStoneTex = createSandstoneBrickTexture(10, 8);
  const towerWallMat = new THREE.MeshStandardMaterial({
    map: towerStoneTex,
    color: 0xf2ebdc,
    roughness: 0.85,
  });

  // MONUMENTAL WESTERN THEODOSIAN WALL (Height 13.5m vs 1.6m Soldiers = 1:8.5 COLOSSAL RATIO!)
  const bannerRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72, side: THREE.DoubleSide });
  const bannerGoldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72, side: THREE.DoubleSide });
  const bannerBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.85 });
  const woodLadderMat = new THREE.MeshStandardMaterial({ color: 0x8a5425, roughness: 0.82 });

  // Main Sheer Colossal Wall (x = -6.0, z = -3.0..+15.0, height = 13.5!)
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 28.0), colossalWallMat);
  westWall.position.set(-6.0, 7.6, 5.0);
  addEdgeLines(westWall, 28, 0x5c5346);
  scene.add(westWall);

  // Subtle horizontal stone ledge cornice near top of wall (just like Setau Kita!)
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.42, 28.2), colossalWallMat);
  cornice.position.set(-6.0, 12.8, 5.0);
  scene.add(cornice);

  // Crisp Crenellations (Merlons) along the entire 28m top edge!
  for (let mz = -8.2; mz <= 18.2; mz += 1.65) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.15, 0.92), towerWallMat);
    merlon.position.set(-6.0, 14.9, mz);
    addEdgeLines(merlon, 28, 0x5c5346);
    scene.add(merlon);
  }

  // Deep Recessed Stone Archway Gate at z = 4.2 (just like Setau Kita Image 2 & 3!)
  const gateVoid = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 3.8, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.95 })
  );
  gateVoid.position.set(-7.22, 2.85, 4.2);
  const gateArch = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.5, 20),
    new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.95 })
  );
  gateArch.rotation.z = Math.PI / 2;
  gateArch.position.set(-7.22, 4.75, 4.2);
  scene.add(gateVoid, gateArch);

  // Massive Round Corner Fortress Towers with Red Conical Roofs (z = -8.5 & z = 18.5!)
  for (const tz of [-8.2, 18.2]) {
    const rTower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 15.6, 24), towerWallMat);
    rTower.position.set(-6.4, 8.6, tz);
    addEdgeLines(rTower, 35, 0x5c5346);
    const rRoof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 4.8, 24), roofMat);
    rRoof.position.set(-6.4, 18.8, tz);
    addInkOutline(rRoof, 1.02);
    scene.add(rTower, rRoof);
  }

  // Tall Vertical Hanging War Banners on Poles in front of the Colossal Wall (exact Setau Kita detail!)
  const bannerSpecs: [number, number, THREE.Material][] = [
    [-8.6, 0.5, bannerGoldMat],
    [-8.8, 7.8, bannerBlueMat],
    [-9.0, 11.0, bannerRedMat],
    [-8.6, -3.5, bannerRedMat],
  ];
  bannerSpecs.forEach(([bx, bz, bMat]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 8.2, 8), poleMat);
    pole.position.set(bx, 5.0, bz);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), poleMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(bx, 8.8, bz);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 1.35), bMat);
    cloth.position.set(bx, 7.0, bz);
    addInkOutline(cloth, 1.03);
    scene.add(pole, bar, cloth);
  });

  // 3 TALL WOODEN SIEGE LADDERS leaning up the sheer 13.5m wall with tiny Ottoman climbers!
  const climbers: { char: BeanCharacter; baseZ: number; phase: number }[] = [];
  for (const [lIdx, lz] of [
    [0, -1.5],
    [1, 6.2],
    [2, 9.6],
  ] as [number, number][]) {
    const ladder = new THREE.Group();
    for (const railZ of [-0.42, 0.42]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 14.4, 0.14), woodLadderMat);
      rail.position.set(0, 7.2, railZ);
      ladder.add(rail);
    }
    for (let ry = 0.7; ry < 14.0; ry += 0.85) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.86), woodLadderMat);
      rung.position.set(0, ry, 0);
      ladder.add(rung);
    }
    ladder.position.set(-8.6, 0.9, lz);
    ladder.rotation.z = -0.11; // Leaning steeply against the colossal wall!
    scene.add(ladder);

    // 2 tiny Ottoman Bean climbers struggling up each ladder!
    for (let c = 0; c < 2; c++) {
      const cl = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
      cl.root.scale.setScalar(0.68);
      cl.root.rotation.y = Math.PI / 2;
      scene.add(cl.root);
      climbers.push({ char: cl, baseZ: lz, phase: lIdx * 0.27 + c * 0.48 });
    }
  }

  // RICH NORTHERN HARBOR SEA WALL along the Golden Horn (Thin & low vs Colossal West Wall, with merlons, docks, crates & moored boats!)
  const northWallTex = createSandstoneBrickTexture(14, 3);
  const northWallMat = new THREE.MeshStandardMaterial({ map: northWallTex, color: 0xf0e7d5, roughness: 0.85 });
  const northWallGroup = new THREE.Group();
  northWallGroup.position.set(0.6, 0.95, -1.75);
  northWallGroup.rotation.y = -0.22;

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.55, 0.58), northWallMat);
  northWall.position.y = 0.78;
  addEdgeLines(northWall, 28, 0x4a4238);
  northWallGroup.add(northWall);

  // Crisp Merlons along the thin northern sea wall
  for (let nx = -6.6; nx <= 6.6; nx += 1.1) {
    const nm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.6), northWallMat);
    nm.position.set(nx, 1.72, 0);
    northWallGroup.add(nm);
  }
  // 2 small dark recessed harbor water-gates in the northern sea wall
  const darkGateMat = new THREE.MeshStandardMaterial({ color: 0x241912, roughness: 0.95 });
  for (const gx of [-3.2, 2.8]) {
    const wg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.64), darkGateMat);
    wg.position.set(gx, 0.52, 0);
    northWallGroup.add(wg);
  }
  // 3 Wooden Harbor Piers/Docks jutting out into the Golden Horn water + cargo barrels/crates + moored boats!
  const dockWoodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#7a4e26', 'rgba(25,12,4,0.55)', 2, 1),
    roughness: 0.85,
  });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3a, roughness: 0.85 });
  for (const dx of [-4.2, 0.4, 4.4]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 2.4), dockWoodMat);
    pier.position.set(dx, -0.58, -1.55);
    addEdgeLines(pier, 28, 0x241409);
    northWallGroup.add(pier);
    for (const px of [-0.45, 0.45]) {
      for (const pz of [-0.6, -2.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.2, 6), poleMat);
        post.position.set(dx + px, -0.95, pz);
        northWallGroup.add(post);
      }
    }
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), crateMat);
    crate.position.set(dx + 0.2, -0.32, -1.35);
    northWallGroup.add(crate);
  }
  // 2 Small Moored Wooden Fishing/Merchant Boats bobbing beside the docks
  for (const [bx, bz] of [
    [-2.0, -2.5],
    [2.6, -2.6],
  ]) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.65), dockWoodMat);
    addInkOutline(hull, 1.05);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 6), poleMat);
    mast.position.y = 0.72;
    const furledSail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), houseMat);
    furledSail.rotation.z = Math.PI / 2;
    furledSail.position.y = 1.15;
    boat.add(hull, mast, furledSail);
    boat.position.set(bx, -0.78, bz);
    boat.rotation.y = 0.25;
    northWallGroup.add(boat);
  }
  scene.add(northWallGroup);

  // IMPERIAL HAGIA SOPHIA COMPLEX (Multi-tiered Basilica + Arched Drum Windows + Grand Dome + 2 Half-Domes!)
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.62 });
  const hagiaBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 5.2), towerWallMat);
  hagiaBase.position.set(4.8, 2.5, 4.5);
  addEdgeLines(hagiaBase, 28, 0x3b3228);
  const hagiaDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 1.35, 20), towerWallMat);
  hagiaDrum.position.set(4.8, 4.65, 4.5);
  // Ring of dark arched windows around Hagia Sophia's iconic dome drum!
  for (let w = 0; w < 12; w++) {
    const ang = (w / 12) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.55, 0.14), darkGateMat);
    win.position.set(4.8 + Math.cos(ang) * 2.38, 4.65, 4.5 + Math.sin(ang) * 2.38);
    win.rotation.y = -ang + Math.PI / 2;
    scene.add(win);
  }
  const hagiaDome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  hagiaDome.position.set(4.8, 5.25, 4.5);
  addInkOutline(hagiaDome, 1.03);
  const halfDome1 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  halfDome1.position.set(2.8, 4.1, 4.5);
  const halfDome2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  halfDome2.position.set(6.8, 4.1, 4.5);
  scene.add(hagiaBase, hagiaDrum, hagiaDome, halfDome1, halfDome2);

  // Detailed Byzantine Terracotta Villas (with dark recessed windows) + Slender Mediterranean Cypress Trees!
  const cypressMat = new THREE.MeshStandardMaterial({ color: 0x26532b, roughness: 0.88 });
  for (let i = 0; i < 30; i++) {
    const hx = -3.4 + rand() * 12.2;
    const hz = 0.2 + rand() * 9.5;
    if (Math.hypot(hx - 4.8, hz - 4.5) < 3.8) continue;
    const hw = 0.85 + rand() * 0.7;
    const hh = 0.9 + rand() * 1.1;
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hw), houseMat);
    hMesh.position.set(hx, 0.95 + hh / 2, hz);
    addEdgeLines(hMesh, 30, 0x5c5145);
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.8, 0.62, 4), roofMat);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.position.set(hx, 0.95 + hh + 0.3, hz);
    const hWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, hw + 0.04), darkGateMat);
    hWin.position.set(hx, 0.95 + hh * 0.6, hz);
    scene.add(hMesh, hRoof, hWin);

    if (i % 3 === 0) {
      const cyp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.85, 8), cypressMat);
      cyp.position.set(hx + hw * 0.7, 1.85, hz - 0.4);
      scene.add(cyp);
    }
  }

  // ICONIC DETAILED GALATA STONE TOWER (Corbeled Upper Observation Balcony + Arched Windows + Base Buttress!)
  const galataTower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 6.4, 24), towerWallMat);
  galataTower.position.set(5.2, 4.2, -7.8);
  addEdgeLines(galataTower, 38, 0x4a4238);
  const galataBalcony = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.48, 0.55, 24), towerWallMat);
  galataBalcony.position.set(5.2, 6.85, -7.8);
  addEdgeLines(galataBalcony, 30, 0x3b3228);
  for (let w = 0; w < 10; w++) {
    const ang = (w / 10) * Math.PI * 2;
    const gWin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.14), darkGateMat);
    gWin.position.set(5.2 + Math.cos(ang) * 1.32, 6.15, -7.8 + Math.sin(ang) * 1.32);
    gWin.rotation.y = -ang + Math.PI / 2;
    scene.add(gWin);
  }
  const galataRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.65, 2.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  galataRoof.position.set(5.2, 8.65, -7.8);
  addInkOutline(galataRoof, 1.03);
  scene.add(galataTower, galataBalcony, galataRoof);

  // Ottoman Siege Tents on the Western Plain
  const tentMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.9, 8), tentMat);
    tent.position.set(-15.5 - (i % 2) * 2.2, 1.85, -1.0 + i * 3.2);
    addInkOutline(tent, 1.05);
    scene.add(tent);
  }

  // ACTIVE MOVING ARMIES (True 1:8.5 Human-to-Wall Scale like Setau Kita!):
  // 1) 10 Ottoman attackers swarming at the base of the colossal 13.5m Western Wall!
  const ottomans: BeanCharacter[] = [];
  for (let i = 0; i < 10; i++) {
    const o = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
    o.root.scale.setScalar(0.68);
    o.root.position.set(-10.5 - (i % 3) * 1.4, 0.95, -2.5 + i * 1.55);
    o.root.rotation.y = Math.PI / 2;
    scene.add(o.root);
    ottomans.push(o);
  }

  // 2) 10 Byzantine defenders PACKED along the TOP battlements (y = 14.35!) peering down between merlons!
  const westDefenders: { char: BeanCharacter; startX: number; endX: number; z: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const b = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'byzantineHelmet', expression: 'smug' });
    b.root.scale.setScalar(0.68);
    const z = -4.2 + i * 1.85;
    b.root.position.set(-5.8, 14.35, z);
    b.root.rotation.y = -Math.PI / 2;
    scene.add(b.root);
    westDefenders.push({ char: b, startX: -5.4, endX: -6.4, z });
  }

  // 3) ONLY 2 Lonely Slumped Byzantine Guards on the Thin Northern Sea Wall (Comic contrast!)
  const northGuards: BeanCharacter[] = [];
  for (let i = 0; i < 2; i++) {
    const ng = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'byzantineHelmet', expression: 'neutral' });
    ng.root.scale.setScalar(0.62);
    ng.root.position.set(-1.4 + i * 3.8, 2.22, -2.15 + i * 0.85);
    ng.root.rotation.y = Math.PI;
    scene.add(ng.root);
    northGuards.push(ng);
  }

  // Sleek Glowing 3D Emerald Tactical Chevrons gliding over the Golden Horn water!
  const arrowGroup = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 4; i++) {
    const u = i / 3;
    const chev = new THREE.Group();
    const wing1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.34), arrowMat);
    wing1.rotation.y = 0.55;
    wing1.position.set(0.35, 0, -0.35);
    const wing2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.34), arrowMat);
    wing2.rotation.y = -0.55;
    wing2.position.set(0.35, 0, 0.35);
    chev.add(wing1, wing2);
    chev.position.set(THREE.MathUtils.lerp(8.5, -2.5, u), 0.72, THREE.MathUtils.lerp(-4.5, -5.2, u));
    arrowGroup.add(chev);
  }
  arrowGroup.visible = false;
  scene.add(arrowGroup);

  const update = (t: number, _id: string, _dur: number) => {
    ocean.update(t);

    // Animate 10 Ottoman soldiers swarming at the base of the colossal 13.5m wall!
    ottomans.forEach((o, idx) => {
      o.setWalk(t + idx * 0.3, 8.5);
      o.root.position.x = -10.5 - (idx % 3) * 1.4 + Math.sin(t * 2.5 + idx) * 0.65;
    });

    // Animate 6 Ottoman climbers climbing up the 3 tall wooden siege ladders!
    climbers.forEach((cl, idx) => {
      const cy = (t * 0.22 + cl.phase) % 1.0;
      const climbY = THREE.MathUtils.lerp(1.4, 12.2, cy);
      const climbX = THREE.MathUtils.lerp(-8.75, -7.35, cy);
      cl.char.root.position.set(climbX, climbY, cl.baseZ);
      cl.char.setWorkCarry(t + idx * 0.5, 9.0);
    });

    // Animate 10 Byzantine defenders peeking & cheering smugly between the merlons at the TOP!
    westDefenders.forEach((d, idx) => {
      d.char.setIdle(t * 1.4, idx * 0.5);
      d.char.root.position.y = 14.35 + Math.sin(t * 4 + idx) * 0.08;
    });

    northGuards.forEach((ng, idx) => ng.setSlumpExhausted(t, idx * 1.1));

    arrowGroup.visible = t >= 9.4;
    if (arrowGroup.visible) {
      const ap = easeOutCubic((t - 9.4) / 1.6);
      arrowGroup.scale.setScalar(Math.max(0.01, ap));
      arrowGroup.position.y = Math.sin(t * 4) * 0.15;
    }

    // 5 RAPID CINEMATIC BEATS — SETAU KITA EYE-LEVEL FRAMING (showing grass + swarming troops + ladders + top merlons & sky!)
    if (t < 4.2) {
      // Beat 1A: Wide eye-level low-angle from lush green grass looking UP at the full 13.5m colossal wall, gate, banners, ladders & top merlons!
      const u = easeOutCubic(t / 4.2);
      camera.position.set(THREE.MathUtils.lerp(-27.5, -24.0, u), THREE.MathUtils.lerp(4.4, 5.2, u), THREE.MathUtils.lerp(15.5, 9.5, u));
      camera.lookAt(-6.0, 8.2, 3.8);
    } else if (t < 8.6) {
      // Beat 1B: Dramatic low tracking glide along the colossal wall past the swarming soldiers, siege ladders & packed top battlements!
      const u = easeInOutCubic((t - 4.2) / 4.4);
      camera.position.set(THREE.MathUtils.lerp(-24.0, -22.5, u), THREE.MathUtils.lerp(5.2, 6.4, u), THREE.MathUtils.lerp(9.5, 2.0, u));
      camera.lookAt(-6.0, 8.8, 4.2);
    } else if (t < 11.7) {
      // Beat 1C: Dramatic Helicopter Pull-Up soaring OVER the colossal wall straight north to the Golden Horn!
      const u = easeOutCubic((t - 8.6) / 3.1);
      camera.position.set(THREE.MathUtils.lerp(-14.0, 14.5, u), THREE.MathUtils.lerp(18.5, 11.2, u), THREE.MathUtils.lerp(8.5, -9.5, u));
      camera.lookAt(1.5, 2.0, -4.0);
    } else if (t < 15.3) {
      // Beat 1D: Low helicopter glide skimming down the shimmering Golden Horn between Galata Tower & North Wall!
      const u = easeInOutCubic((t - 11.7) / 3.6);
      camera.position.set(THREE.MathUtils.lerp(15.0, 6.2, u), THREE.MathUtils.lerp(6.8, 4.8, u), THREE.MathUtils.lerp(-5.2, -7.8, u));
      camera.lookAt(-1.0, 1.8, -2.0);
    } else {
      // Beat 1E: Macro Punch-In on the thin northern waterfront wall + 2 lonely slumped guards!
      const u = easeOutCubic((t - 15.3) / 4.2);
      camera.position.set(THREE.MathUtils.lerp(3.2, 1.2, u), THREE.MathUtils.lerp(4.2, 3.2, u), THREE.MathUtils.lerp(-7.5, -5.8, u));
      camera.lookAt(0.2, 2.1, -1.8);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 2: GIANT 300M GOLDEN HORN CHAIN + UNDERWATER CYAN X-RAY CUTAWAY!
// (19.5s - 40.4s, 4 Dynamic Beats including Underwater X-Ray + Swimming Fish!)
// ============================================================================
export function createCh3ChainXRayScene(): Ch3SceneController {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x9ab0c2, 0.008);
  scene.fog = fog;
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 350);
  const hemi = new THREE.HemisphereLight(0xffe6cc, 0x164e63, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcb8c, 1.8);
  sun.position.set(20, 26, 18);
  scene.add(sun);

  // Shimmering Bay Water Surface (switches to translucent cyan during Underwater X-Ray!)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e5c82,
    normalMap: createWaterNormalTexture(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  scene.add(waterMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(4, 3),
    roughness: 0.86,
  });

  // Left Anchor: Tall Round GALATA TOWER (x = -24)
  const galataTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 15.0, 20), wallMat);
  galataTower.position.set(-24, 7.5, 0);
  addInkOutline(galataTower, 1.03);
  const galataRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.7, 5.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
  );
  galataRoof.position.set(-24, 17.6, 0);
  addInkOutline(galataRoof, 1.03);
  scene.add(galataTower, galataRoof);

  // Right Anchor: CONSTANTINOPLE HARBOR FORTRESS TOWER (x = +24)
  const cityTower = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13.5, 6.5), wallMat);
  cityTower.position.set(24, 6.75, 0);
  addEdgeLines(cityTower, 25, 0x2a1e12);
  const cityRoof = new THREE.Mesh(
    new THREE.ConeGeometry(5.2, 4.0, 4),
    new THREE.MeshStandardMaterial({ color: 0x9c3326, roughness: 0.78 })
  );
  cityRoof.rotation.y = Math.PI / 4;
  cityRoof.position.set(24, 15.5, 0);
  scene.add(cityTower, cityRoof);

  // MASSIVE 300M IRON CHAIN (35 interlocking 3D Torus links spanning x = -21..+21!)
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.88, roughness: 0.28 });
  const chainLinks: THREE.Mesh[] = [];
  for (let i = 0; i < 35; i++) {
    const u = i / 34;
    const x = THREE.MathUtils.lerp(-20.8, 20.8, u);
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.22, 12, 20), ironMat);
    link.position.set(x, 0.45, 0);
    link.rotation.x = i % 2 === 0 ? 0.15 : Math.PI / 2;
    addInkOutline(link, 1.05);
    scene.add(link);
    chainLinks.push(link);
  }

  // FLOATING GIANT WOODEN LOG PONTOONS supporting the chain at waterline!
  const logMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#7c4e24', 'rgba(25,12,4,0.55)', 2, 1),
    roughness: 0.8,
  });
  const pontoons: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const x = THREE.MathUtils.lerp(-17, 17, i / 8);
    const pg = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 3.2, 14), logMat);
    log.rotation.x = Math.PI / 2;
    addInkOutline(log, 1.04);
    // Iron shackle collar underneath visible in Underwater X-Ray!
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.1, 8, 16), ironMat);
    shackle.rotation.y = Math.PI / 2;
    pg.add(log, shackle);
    pg.position.set(x, -0.08, 0);
    scene.add(pg);
    pontoons.push(pg);
  }

  // UNDERWATER CYAN X-RAY ELEMENTS (Swimming Fish Micro-Details + Depth Grid!)
  const underwaterGrid = new THREE.GridHelper(60, 30, 0x38bdf8, 0x0c4a6e);
  underwaterGrid.position.y = -5.5;
  underwaterGrid.visible = false;
  scene.add(underwaterGrid);

  const fishGroup = new THREE.Group();
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const fishes: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const fg = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), fishMat);
    fBody.scale.set(1.8, 0.7, 0.5);
    const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), fishMat);
    fTail.rotation.z = -Math.PI / 2;
    fTail.position.x = -0.52;
    fg.add(fBody, fTail);
    fg.position.set(-8 + i * 4, -2.2 - (i % 3) * 0.7, -1.5 + (i % 2) * 2.5);
    fishGroup.add(fg);
    fishes.push(fg);
  }
  fishGroup.visible = false;
  scene.add(fishGroup);

  const update = (t: number, _id: string, _dur: number) => {
    if (waterMat.normalMap) waterMat.normalMap.offset.set(t * 0.04, t * 0.025);

    // Gentle wave bobbing on chain & wooden pontoons
    chainLinks.forEach((link, idx) => {
      link.position.y = 0.45 + Math.sin(t * 2.8 + idx * 0.4) * 0.1;
    });
    pontoons.forEach((pg, idx) => {
      pg.position.y = -0.08 + Math.sin(t * 2.8 + idx * 0.9) * 0.12;
      pg.rotation.z = Math.sin(t * 2.2 + idx) * 0.06;
    });

    // 4 DYNAMIC BEATS (19.5s - 40.4s -> local t = 0..20.9s):
    // Beat 2A (0..5.1s): Foreground-framed dramatic reveal right past a giant iron link!
    // Beat 2B (5.1..9.9s): Fast Macro Tracking Glide skimming inches along the 3D iron chain!
    // Beat 2C (9.9..15.7s): UNDERWATER CYAN X-RAY CUTAWAY (VS1Z_Q-Klt8 00:49 style!) + swimming fish!
    // Beat 2D (15.7..20.9s): High-speed Aerial Whip-Track from Galata Tower to Constantinople Tower!
    const isUnderwater = t >= 9.9 && t < 15.7;
    if (isUnderwater) {
      fog.color.setHex(0x062036);
      fog.density = 0.024;
      waterMat.color.setHex(0x0ea5e9);
      waterMat.opacity = 0.32;
      hemi.color.setHex(0x38bdf8);
      underwaterGrid.visible = true;
      fishGroup.visible = true;
      fishes.forEach((f, idx) => {
        f.position.x = -10 + ((t * 2.4 + idx * 3.5) % 20);
        f.children[1].rotation.y = Math.sin(t * 14 + idx) * 0.35;
      });
    } else {
      fog.color.setHex(0xa8bcc8);
      fog.density = 0.007;
      waterMat.color.setHex(0x1e5c82);
      waterMat.opacity = 0.96;
      hemi.color.setHex(0xffe6cc);
      underwaterGrid.visible = false;
      fishGroup.visible = false;
    }

    if (t < 5.1) {
      const u = easeOutCubic(t / 5.1);
      camera.position.set(THREE.MathUtils.lerp(-14.5, -11.5, u), 2.1, THREE.MathUtils.lerp(4.2, 6.2, u));
      camera.lookAt(4.0, 1.4, 0);
    } else if (t < 9.9) {
      const u = easeInOutCubic((t - 5.1) / 4.8);
      camera.position.set(THREE.MathUtils.lerp(-10.0, 9.0, u), 1.65, 3.2);
      camera.lookAt(THREE.MathUtils.lerp(-6.0, 12.0, u), 0.5, 0);
    } else if (t < 15.7) {
      const u = easeInOutCubic((t - 9.9) / 5.8);
      // Underwater upward-angled X-Ray view looking at floating wooden logs & shackles from below!
      camera.position.set(THREE.MathUtils.lerp(-6.5, 5.5, u), -2.35, 6.4);
      camera.lookAt(THREE.MathUtils.lerp(-4.0, 4.0, u), -0.2, 0);
    } else {
      const u = easeInOutCubic((t - 15.7) / 5.2);
      camera.position.set(THREE.MathUtils.lerp(-22.0, 20.0, u), THREE.MathUtils.lerp(13.5, 11.5, u), 22.5);
      camera.lookAt(THREE.MathUtils.lerp(-14.0, 14.0, u), 3.8, 0);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 3: NAVAL AMBUSH — OTTOMAN SHIP SLAMS INTO CHAIN + FLAMING ARROW RAIN!
// (40.4s - 50.2s, High-Action Impact + Camera Shake + Panicking Crew!)
// ============================================================================
export function createCh3NavalAmbushScene(): Ch3SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x8a6d62, 0.008);
  addSky(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 350);
  scene.add(new THREE.HemisphereLight(0xffd5b0, 0x1e3a5f, 1.25));
  const sun = new THREE.DirectionalLight(0xffae66, 1.9);
  sun.position.set(16, 20, 12);
  scene.add(sun);

  const ocean = createOceanWater(0x1f4e73, createWaterNormalTexture());
  scene.add(ocean.mesh);

  // Giant Iron Chain stretching across z = 0!
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.88, roughness: 0.28 });
  const chainLinks: THREE.Mesh[] = [];
  for (let i = 0; i < 25; i++) {
    const x = THREE.MathUtils.lerp(-16, 16, i / 24);
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 18), ironMat);
    link.position.set(x, 0.42, 0);
    link.rotation.x = i % 2 === 0 ? 0.15 : Math.PI / 2;
    addInkOutline(link, 1.05);
    scene.add(link);
    chainLinks.push(link);
  }

  // Ottoman Warship charging toward the chain (+Z -> 0)
  const ottomanShip = createWarship({
    faction: 'ottoman',
    length: 10.5,
    width: 2.7,
    withSails: true,
    withCrew: false,
    oarCountPerSide: 5,
  });
  ottomanShip.root.rotation.y = Math.PI / 2; // Bow faces -Z toward the chain!
  scene.add(ottomanShip.root);

  // 3 Expressive Ottoman Bean Sailors right on deck (shocked & panicking!)
  const sailors: BeanCharacter[] = [];
  for (let i = 0; i < 3; i++) {
    const s = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
    s.root.position.set(-1.8 + i * 1.8, 1.15, 0);
    s.root.rotation.y = -Math.PI / 2;
    ottomanShip.root.add(s.root);
    sailors.push(s);
  }

  // Towering Byzantine Warship waiting behind the chain (z = -12)
  const byzShip = createWarship({
    faction: 'byzantine',
    length: 13.0,
    width: 3.4,
    withSails: true,
    withCrew: false,
    oarCountPerSide: 6,
  });
  byzShip.root.position.set(2.5, 0.1, -12.5);
  byzShip.root.rotation.y = 0.25;
  scene.add(byzShip.root);

  // White Water Splash Burst when Ottoman bow SLAMS into the chain!
  const splashGroup = new THREE.Group();
  const splashDrops: THREE.Mesh[] = [];
  const rand = mulberry32(303);
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 + rand() * 0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 })
    );
    splashGroup.add(d);
    splashDrops.push(d);
  }
  splashGroup.position.set(0, 0.4, 0.2);
  splashGroup.visible = false;
  scene.add(splashGroup);

  // 14 FLAMING FIRE ARROWS raining in parabolic arcs from Byzantine ship onto Ottoman ship!
  const arrows: THREE.Group[] = [];
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0x3b2314 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6b00 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 14; i++) {
    const ag = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), shaftMat);
    shaft.rotation.x = Math.PI / 2;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), flameMat);
    flame.scale.set(0.8, 0.8, 2.2);
    flame.position.z = 0.85;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), coreMat);
    core.position.z = 0.9;
    ag.add(shaft, flame, core);
    ag.visible = false;
    scene.add(ag);
    arrows.push(ag);
  }

  const update = (t: number, _id: string, _dur: number) => {
    ocean.update(t);

    // Total 9.8s (40.4s - 50.2s):
    // Beat 3A (0..3.0s): Ottoman ship charges furiously toward the chain!
    // Beat 3B (3.0..5.6s): CRASH! Bow slams into chain -> recoil + pitch up + splash + shockTinyPupil!
    // Beat 3C (5.6..9.8s): Flaming arrow barrage rains from Byzantine ship onto trapped Ottoman crew!
    const impactT = 3.0;
    if (t < impactT) {
      const u = t / impactT;
      ottomanShip.root.position.set(0, 0.08 + Math.sin(t * 4) * 0.06, THREE.MathUtils.lerp(13.5, 5.4, u));
      ottomanShip.root.rotation.z = 0;
      splashGroup.visible = false;
      arrows.forEach((a) => (a.visible = false));
      sailors.forEach((s, idx) => {
        s.setExpression('focused');
        s.setRow(t * 1.6, idx * 0.6);
      });
      chainLinks.forEach((l) => (l.position.z = 0));

      camera.position.set(THREE.MathUtils.lerp(7.5, 6.2, u), 2.8, THREE.MathUtils.lerp(14.0, 5.2, u));
      camera.lookAt(0, 1.8, THREE.MathUtils.lerp(11.0, 2.5, u));
    } else if (t < 5.6) {
      const bt = t - impactT;
      // Violent stop + bow jolt + rebound!
      const bounce = Math.exp(-bt * 2.8) * Math.sin(bt * 9.0);
      ottomanShip.root.position.set(0, 0.1 + Math.abs(bounce) * 0.45, 5.4 + Math.min(0.6, bt * 0.25));
      ottomanShip.root.rotation.z = -bounce * 0.22;

      // Chain bends backward right at the impact point!
      chainLinks.forEach((link, idx) => {
        const dist = Math.abs(idx - 12);
        const bend = Math.max(0, 1 - dist / 6) * Math.exp(-bt * 2.0) * 1.4;
        link.position.z = -bend;
      });

      // Explosive white water splash!
      splashGroup.visible = bt < 1.2;
      if (splashGroup.visible) {
        const su = bt / 1.2;
        splashDrops.forEach((d, idx) => {
          const ang = (idx / 14) * Math.PI * 2;
          d.position.set(Math.cos(ang) * su * 3.2, Math.sin(su * Math.PI) * (2.6 + (idx % 3)), Math.sin(ang) * su * 1.8);
          d.scale.setScalar(Math.max(0.01, 1 - su));
        });
      }

      sailors.forEach((s, idx) => {
        s.setExpression('shockTinyPupil');
        s.setPanic(t, idx * 0.7);
      });
      arrows.forEach((a) => (a.visible = false));

      const shake = bt < 0.75 ? Math.sin(bt * 55) * 0.28 * (1 - bt / 0.75) : 0;
      camera.position.set(5.4 + shake, 2.9 + shake * 0.7, 3.8);
      camera.lookAt(0, 1.6, 2.2);
    } else {
      // Beat 3C (5.6..9.8s): Flaming Fire Arrow Barrage from Byzantine warship!
      const at = t - 5.6;
      ottomanShip.root.position.set(0, 0.08 + Math.sin(t * 3.2) * 0.08, 6.0);
      ottomanShip.root.rotation.z = Math.sin(t * 2.5) * 0.04;
      splashGroup.visible = false;

      sailors.forEach((s, idx) => {
        s.setExpression('shockTinyPupil');
        s.setPanic(t * 1.2, idx * 0.8);
      });

      arrows.forEach((a, idx) => {
        const cycle = (at * 0.95 + idx * 0.17) % 1.0;
        a.visible = true;
        const startX = 2.0 + ((idx % 5) - 2) * 1.6;
        const endX = ((idx % 4) - 1.5) * 1.4;
        const x = THREE.MathUtils.lerp(startX, endX, cycle);
        const z = THREE.MathUtils.lerp(-11.5, 5.8 + (idx % 3) * 1.2, cycle);
        const y = 3.2 + Math.sin(cycle * Math.PI) * 6.5 - cycle * 1.8;
        a.position.set(x, y, z);
        a.rotation.x = Math.atan2(-(Math.cos(cycle * Math.PI) * 6.5 - 1.8), 17.5);
      });

      const u = easeInOutCubic(at / 4.2);
      camera.position.set(THREE.MathUtils.lerp(-6.5, -3.5, u), THREE.MathUtils.lerp(6.8, 5.2, u), THREE.MathUtils.lerp(-7.5, -2.5, u));
      camera.lookAt(0, 2.0, 5.8);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// SCENE 4: COMMAND TENT CRISIS — MORALE DROPS -> AL-FATIH TURNS TO GALATA HILL!
// (50.2s - 61.46s, Dramatic Character Acting + Moonlit Hill Cliffhanger!)
// ============================================================================
export function createCh3TentCrisisScene(): Ch3SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161224);

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 160);
  scene.add(new THREE.HemisphereLight(0x8b95c9, 0x2b1614, 0.95));
  const candle = new THREE.PointLight(0xff9b3d, 7.2, 20);
  candle.position.set(0, 3.6, 1.2);
  scene.add(candle);

  // Dark Crimson Tent Floor & Back Walls with Open Moonlit Window Flap!
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c161b, roughness: 0.9 })
  );
  carpet.rotation.x = -Math.PI / 2;
  scene.add(carpet);

  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x6b181f, roughness: 0.85 });
  const leftDrape = new THREE.Mesh(new THREE.BoxGeometry(6.5, 7.5, 0.35), drapeMat);
  leftDrape.position.set(-5.2, 3.75, -4.4);
  const rightDrape = new THREE.Mesh(new THREE.BoxGeometry(5.5, 7.5, 0.35), drapeMat);
  rightDrape.position.set(5.6, 3.75, -4.4);
  scene.add(leftDrape, rightDrape);

  // OPEN MOONLIT BACKDROP THROUGH TENT FLAP: Galata Hill Silhouette + Glowing Full Moon!
  const nightSky = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshBasicMaterial({ color: 0x111a38 })
  );
  nightSky.position.set(0, 4.5, -14);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  moon.position.set(2.2, 5.4, -13.2);
  const galataSilhouette = new THREE.Mesh(
    new THREE.SphereGeometry(5.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  galataSilhouette.scale.set(1.6, 0.85, 0.6);
  galataSilhouette.position.set(0.8, 0.2, -11.5);
  scene.add(nightSky, moon, galataSilhouette);

  // Oak War Table with Vintage Map + 3 Bold Red X Failure Markers!
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.02, 2.6),
    new THREE.MeshStandardMaterial({
      map: createWoodPlankTexture('#5c381a', 'rgba(20,10,4,0.6)', 2, 2),
      roughness: 0.82,
    })
  );
  table.position.set(0, 0.51, 0.4);
  addEdgeLines(table, 25, 0x1c0f06);
  scene.add(table);

  const mapMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.2),
    new THREE.MeshStandardMaterial({ map: createCh3MapTexture(), roughness: 0.85 })
  );
  mapMesh.rotation.x = -Math.PI / 2;
  mapMesh.position.set(0, 1.04, 0.4);
  scene.add(mapMesh);

  // 3 Bold 3D Red X Failure Markers slamming onto the map!
  const xMarkers: THREE.Group[] = [];
  const redXMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const xCoords: [number, number][] = [
    [-0.8, 0.3],
    [0.2, 0.1],
    [1.1, 0.5],
  ];
  xCoords.forEach(([mx, mz]) => {
    const xg = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.14), redXMat);
    b1.rotation.y = Math.PI / 4;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.14), redXMat);
    b2.rotation.y = -Math.PI / 4;
    xg.add(b1, b2);
    xg.position.set(mx, 1.12, mz);
    xg.visible = false;
    scene.add(xg);
    xMarkers.push(xg);
  });

  // Flickering Braziers
  const b1 = new CampfireSystem(901);
  b1.root.scale.setScalar(0.45);
  b1.root.position.set(-3.8, 0.1, -2.4);
  scene.add(b1.root);

  // SULTAN MUHAMMAD AL-FATIH (Center-Right) + WORRIED OLDER ADVISOR (Left) + EXHAUSTED GENERAL (Far Left)
  const sultan = new BeanCharacter({
    armor: 'ottomanSultan',
    headgear: 'sultanTurban',
    expression: 'focused',
  });
  sultan.root.position.set(0.75, 0, -1.25);
  scene.add(sultan.root);

  const advisor = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'worried',
  });
  advisor.root.position.set(-1.35, 0, -1.05);
  advisor.root.rotation.y = 0.65;
  scene.add(advisor.root);

  const tiredGen = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'worried',
  });
  tiredGen.root.position.set(-2.9, 0, -1.4);
  tiredGen.root.rotation.y = 0.4;
  scene.add(tiredGen.root);

  const update = (t: number, _id: string, _dur: number) => {
    b1.update(t, 0);
    candle.intensity = 6.8 + Math.sin(t * 15) * 0.45;
    tiredGen.setSlumpExhausted(t, 0.4);

    // 3 Red X markers slam onto the map sequentially during 0.5s..2.5s!
    xMarkers.forEach((xg, idx) => {
      const start = 0.5 + idx * 0.65;
      xg.visible = t >= start;
      if (xg.visible) {
        const p = easeOutCubic((t - start) / 0.35);
        xg.scale.setScalar(THREE.MathUtils.lerp(2.2, 1.0, p));
      }
    });

    // 3 DRAMATIC ACTING BEATS (50.2s - 61.46s -> local t = 0..11.26s):
    // Beat 4A (0..4.3s): Overhead/angled push-in on war map as red X markers slam down + exhausted soldiers
    // Beat 4B (4.3..8.7s): Over-the-shoulder on worried advisor leaning in & shaking head ("Sultan, lebih baik mundur...")
    // Beat 4C (8.7..11.26s): SNAP HERO CLOSE-UP on Al-Fatih turning toward moonlit Galata Hill & slamming hand on map!
    if (t < 4.3) {
      advisor.setSlumpExhausted(t, 0);
      sultan.setIdle(t, 0);
      sultan.headGroup.rotation.y = 0;
      const u = easeInOutCubic(t / 4.3);
      camera.position.set(THREE.MathUtils.lerp(-1.6, 0.2, u), THREE.MathUtils.lerp(3.2, 2.35, u), THREE.MathUtils.lerp(4.4, 3.6, u));
      camera.lookAt(0, 1.15, 0.1);
    } else if (t < 8.7) {
      const u = (t - 4.3) / 4.4;
      // Advisor leans forward nervously & shakes head pleadingly!
      advisor.setExpression('awkwardTeeth');
      advisor.setIdle(t, 0);
      advisor.bodyGroup.rotation.x = 0.22;
      advisor.headGroup.rotation.y = Math.sin(t * 7.5) * 0.28;
      advisor.rightShoulder.rotation.set(-1.05 + Math.sin(t * 6) * 0.2, -0.2, -0.15);

      sultan.setIdle(t, 0);
      sultan.headGroup.rotation.y = -0.25;

      camera.position.set(THREE.MathUtils.lerp(2.3, 1.85, u), 1.82, THREE.MathUtils.lerp(1.4, 1.1, u));
      camera.lookAt(-1.1, 1.48, -1.0);
    } else {
      const u = easeOutCubic((t - 8.7) / 2.5);
      advisor.setExpression('worried');
      advisor.setSlumpExhausted(t, 0);
      // Al-Fatih decisively turns his gaze & gestures boldly toward the moonlit hill!
      sultan.setExpression('focused');
      sultan.setPointCommand(t, 0);
      sultan.headGroup.rotation.y = THREE.MathUtils.lerp(-0.25, 0.35, u);

      camera.position.set(THREE.MathUtils.lerp(-0.4, 0.15, u), 1.72, THREE.MathUtils.lerp(2.2, 1.55, u));
      camera.lookAt(0.75, 1.58, -1.6);
    }
  };

  return { scene, camera, update };
}
