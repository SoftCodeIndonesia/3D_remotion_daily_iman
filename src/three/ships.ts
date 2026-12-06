import * as THREE from 'three';
import { addInkOutline } from './outline';
import { createShieldTexture, createWoodPlankTexture } from './textures';
import { BeanCharacter } from './BeanCharacter';

export interface WarshipRig {
  root: THREE.Group;
  oars: THREE.Object3D[];
  crew: BeanCharacter[];
  nozzleTip?: THREE.Object3D;
  update: (t: number) => void;
}

/**
 * Smooth curved boat hull shape using quadratic Bezier curves for sleek bow & stern.
 */
function createCurvedHullGeometry(length: number, width: number, depth: number): THREE.ExtrudeGeometry {
  const halfL = length / 2;
  const halfW = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfL, 0);
  shape.quadraticCurveTo(-halfL * 0.72, halfW, -halfL * 0.15, halfW);
  shape.lineTo(halfL * 0.35, halfW);
  shape.quadraticCurveTo(halfL * 0.78, halfW * 0.85, halfL, 0);
  shape.quadraticCurveTo(halfL * 0.78, -halfW * 0.85, halfL * 0.35, -halfW);
  shape.lineTo(-halfL * 0.15, -halfW);
  shape.quadraticCurveTo(-halfL * 0.72, -halfW, -halfL, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 24,
  });
  // Rotate so hull extends along X, width along Z, height along +Y
  geo.rotateX(Math.PI / 2);
  return geo;
}

export function createWarship(options: {
  faction: 'byzantine' | 'enemy' | 'ottoman';
  length?: number;
  width?: number;
  withSails?: boolean;
  withCrew?: boolean;
  oarCountPerSide?: number;
}): WarshipRig {
  const {
    faction,
    length = 18,
    width = 3.4,
    withSails = false,
    withCrew = true,
    oarCountPerSide = 14,
  } = options;

  const root = new THREE.Group();
  const oars: THREE.Object3D[] = [];
  const crew: BeanCharacter[] = [];

  const hullColor = faction === 'byzantine' ? 0x722017 : faction === 'ottoman' ? 0x5c2416 : 0x2b2019;
  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#b38b5d', 'rgba(72, 49, 27, 0.5)', 3, 10),
    roughness: 0.82,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x4d341e,
    roughness: 0.78,
  });

  // 1. Sleek Curved Hull
  const hullGeo = createCurvedHullGeometry(length, width, 1.45);
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.set(0, 1.32, 0);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  addInkOutline(hullMesh, 1.012);
  root.add(hullMesh);

  // Curved Deck Surface
  const deckGeo = createCurvedHullGeometry(length * 0.94, width * 0.90, 0.08);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, 1.39, 0);
  deck.receiveShadow = true;
  root.add(deck);

  // Side Gunwales
  const railGeo = new THREE.BoxGeometry(length * 0.64, 0.42, 0.14);
  const leftRail = new THREE.Mesh(railGeo, hullMat);
  leftRail.position.set(-length * 0.02, 1.56, -width / 2 + 0.10);
  const rightRail = new THREE.Mesh(railGeo, hullMat);
  rightRail.position.set(-length * 0.02, 1.56, width / 2 - 0.10);
  root.add(leftRail, rightRail);

  // Smooth Curved Stern Post (-X)
  const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 3.6, 14), woodDarkMat);
  sternPost.position.set(-length * 0.44, 2.2, 0);
  sternPost.rotation.z = 0.24;
  root.add(sternPost);

  // 2. Shields & Oars along both sides
  const shieldTex = createShieldTexture(faction === 'byzantine' ? 'byzantine' : 'enemy');
  const shieldMat = new THREE.MeshStandardMaterial({
    map: shieldTex,
    roughness: 0.48,
    metalness: 0.22,
  });
  const shieldGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.07, 24);
  shieldGeo.rotateX(Math.PI / 2);

  const oarGeo = new THREE.CylinderGeometry(0.036, 0.048, 4.9, 10);
  const oarMat = new THREE.MeshStandardMaterial({ color: 0xc8a16d, roughness: 0.82 });

  const startX = -length * 0.30;
  const endX = length * 0.28;
  for (let i = 0; i < oarCountPerSide; i++) {
    const u = oarCountPerSide > 1 ? i / (oarCountPerSide - 1) : 0.5;
    const x = THREE.MathUtils.lerp(startX, endX, u);

    for (const side of [-1, 1]) {
      const shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.position.set(x, 1.58, side * (width / 2 + 0.06));
      if (side < 0) shield.rotation.y = Math.PI;
      root.add(shield);

      const oarPivot = new THREE.Group();
      oarPivot.position.set(x, 1.15, side * (width / 2));
      const oar = new THREE.Mesh(oarGeo, oarMat);
      oar.position.set(0, -1.6, side * 1.75);
      oar.rotation.x = side * -0.78;
      oarPivot.add(oar);
      oarPivot.userData = { side, phase: i * 0.25 };
      root.add(oarPivot);
      oars.push(oarPivot);
    }
  }

  // 3. Optional Smooth Billowed Sails
  if (withSails) {
    const sailMat = new THREE.MeshStandardMaterial({
      color: faction === 'byzantine' ? 0x9e1b1b : faction === 'ottoman' ? 0xb91c1c : 0xf4f2ed,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    for (const mx of [-length * 0.16, length * 0.14]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 12), woodDarkMat);
      mast.position.set(mx, 4.8, 0);
      root.add(mast);

      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.8, 10), woodDarkMat);
      yard.rotation.x = Math.PI / 2;
      yard.position.set(mx, 7.2, 0);
      root.add(yard);

      const sail = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.8, 8, 8), sailMat);
      sail.rotation.y = Math.PI / 2;
      sail.position.set(mx + 0.18, 5.3, 0);
      root.add(sail);
    }
  }

  // 4. Byzantine Gold Lion-Head Bow Nozzle
  let nozzleTip: THREE.Object3D | undefined;
  if (faction === 'byzantine') {
    const bowPlatform = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.88, width * 0.80), hullMat);
    bowPlatform.position.set(length * 0.34, 1.86, 0);
    addInkOutline(bowPlatform, 1.018);
    root.add(bowPlatform);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe3ac32,
      roughness: 0.24,
      metalness: 0.85,
      emissive: 0x7a3000,
      emissiveIntensity: 0.38,
    });
    const lionHead = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), goldMat);
    lionHead.scale.set(1.1, 1.0, 0.95);
    lionHead.position.set(length * 0.45, 2.04, 0);
    addInkOutline(lionHead, 1.045);
    root.add(lionHead);

    // Mane ring
    const mane = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 12, 24), goldMat);
    mane.rotation.y = Math.PI / 2;
    mane.position.set(length * 0.43, 2.04, 0);
    root.add(mane);

    const glowMouth = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe082 })
    );
    glowMouth.position.set(length * 0.49, 2.02, 0);
    root.add(glowMouth);

    nozzleTip = new THREE.Object3D();
    nozzleTip.position.set(length * 0.52, 2.02, 0);
    root.add(nozzleTip);
  }

  // 5. Stylized Bean Crew
  if (withCrew) {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const x = THREE.MathUtils.lerp(-length * 0.28, length * 0.22, i / (count - 1));
      const c = new BeanCharacter({
        armor: faction === 'byzantine' ? 'byzantineBlue' : 'enemyBrown',
        headgear: faction === 'byzantine' ? 'byzantineHelmet' : 'turban',
        expression: faction === 'byzantine' ? 'focused' : 'worried',
      });
      c.root.scale.setScalar(0.84);
      c.root.position.set(x, 1.40, (i % 2 === 0 ? 1 : -1) * (width * 0.28));
      c.root.rotation.y = faction === 'byzantine' ? Math.PI / 2 : -Math.PI / 2;
      root.add(c.root);
      crew.push(c);
    }
  }

  const update = (t: number) => {
    for (const o of oars) {
      const { side, phase } = o.userData as { side: number; phase: number };
      o.rotation.y = Math.sin(t * 3.4 + phase) * 0.26 * side;
      o.rotation.x = Math.cos(t * 3.4 + phase) * 0.14 * side;
    }
    crew.forEach((c, idx) => {
      c.setRow(t, idx * 0.35);
    });
  };

  return { root, oars, crew, nozzleTip, update };
}

/**
 * Silky animated ocean water using real tangent-space normalMap for smooth sky reflections.
 */
export function createOceanWater(
  color: number,
  normalMap: THREE.Texture
): { mesh: THREE.Mesh; update: (t: number) => void } {
  const geo = new THREE.PlaneGeometry(520, 520, 64, 64);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.18,
    metalness: 0.38,
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  const update = (t: number) => {
    normalMap.offset.set(t * 0.028, t * 0.018);
  };

  return { mesh, update };
}

/**
 * Distant Constantinople walled city skyline along the horizon.
 */
export function createCitySkyline(brickTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc24c32, roughness: 0.8 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xa6b0be, roughness: 0.55 });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(120, 4.4, 2.2), wallMat);
  wall.position.set(0, 2.2, 0);
  group.add(wall);

  for (let i = -54; i <= 54; i += 12) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 3.2), wallMat);
    tower.position.set(i, 3.2, 0.2);
    group.add(tower);

    const house = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 3.6), wallMat);
    house.position.set(i + 4, 2.4, -4.5);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 2.2, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(i + 4, 5.2, -4.5);
    group.add(house, roof);
  }

  const domeBase = new THREE.Mesh(new THREE.BoxGeometry(11, 6.6, 8), wallMat);
  domeBase.position.set(6, 3.3, -6);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  dome.position.set(6, 6.3, -6);
  group.add(domeBase, dome);

  return group;
}
