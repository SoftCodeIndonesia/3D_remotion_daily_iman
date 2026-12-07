import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import {
  createSandstoneBrickTexture,
  createWoodPlankTexture,
  mulberry32,
} from './textures';
import {
  createCarpetTexture,
  createLatticeWindowTexture,
  createMaharDistancePillSprite,
  createPhoneScreenTexture,
  createRoadmapCardTexture,
  createScrollTextTexture,
  createSpeechBubbleSprite,
  createSpeechBubbleTexture,
  getSatelliteMapTexture,
} from './extraTextures';
import {
  SceneController,
  addSkyDome,
  applyFastBeatCamera,
  buildAbbasidHallRoom,
  buildRoundCityBaghdadBase,
  createBookMesh,
  createBookStackMesh,
  createBookshelf,
  createOilLamp,
  createOpenBookMesh,
  createPointedAbbasidDomeGeometry,
  createQuestionMarkMesh,
  createQuillPenMesh,
  createRoundedTree,
  createScrollMesh,
  createTableWithLegs,
  createWoodenStool,
  springOut,
} from './sharedHelpers';

export type { SceneController } from './sharedHelpers';

// ============================================================================
// WORLD 1 (0.0s - 18.0s): UNIFIED ABBASID HALL — LIBRARY + TIMELAPSE + SCRIBE
// ============================================================================
export function createUnifiedLibraryTimelapseWorld(): SceneController {
  const scene = new THREE.Scene();
  const fogColor9th = new THREE.Color(0x523b2c);
  const fogColorModern = new THREE.Color(0xdbeafe);
  const fog = new THREE.FogExp2(0x523b2c, 0.015);
  scene.fog = fog;
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 320);

  const hemiColor9th = new THREE.Color(0xffe9c7);
  const hemiGround9th = new THREE.Color(0x3f2e22);
  const hemiColorMod = new THREE.Color(0xffffff);
  const hemiGroundMod = new THREE.Color(0x64748b);
  const sunColor9th = new THREE.Color(0xffd296);
  const sunColorMod = new THREE.Color(0xfffbeb);

  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.28);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd296, 1.38);
  sun.position.set(-6, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 24,
    depth: 14,
    wallZ: -3.6,
    columnXs: [-9.5, -0.4, 9.5],
    windowXs: [-6.4, 2.6, 7.6],
  });

  const woodTex = createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });

  // ---- BAY A (x = -5.0): 9TH-CENTURY LIBRARY + SAME-ROOM TIMELAPSE MORPH ----
  const era9thGroup = new THREE.Group();
  scene.add(era9thGroup);

  const rugA = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 4.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugA.rotation.x = -Math.PI / 2;
  rugA.position.set(-5.0, 0.01, -0.6);
  rugA.receiveShadow = true;
  era9thGroup.add(rugA);

  const leftShelf = createBookshelf(3.8, woodMat, 101, false);
  leftShelf.group.position.set(-7.2, 0, -2.95);
  era9thGroup.add(leftShelf.group);

  const rightShelf = createBookshelf(4.4, woodMat, 202, true);
  rightShelf.group.position.set(-2.5, 0, -2.95);
  era9thGroup.add(rightShelf.group);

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
  era9thGroup.add(ghostGroup);

  const tableA = createTableWithLegs(1.9, 0.84, 1.1, woodMat);
  tableA.position.set(-8.6, 0, 0.7);
  tableA.rotation.y = 0.32;
  era9thGroup.add(tableA);

  const lampA = createOilLamp(21);
  lampA.group.position.set(-8.3, 0.84, 0.6);
  era9thGroup.add(lampA.group);

  const hunain = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'confused',
  });
  hunain.root.position.set(-7.6, 0, -1.25);
  era9thGroup.add(hunain.root);

  // ---- BAY A MODERN ERA OVERLAY (MORPHS INTO SAME BAY A AT t = 10.1..14.5s) ----
  const eraModernGroup = new THREE.Group();
  eraModernGroup.visible = false;
  scene.add(eraModernGroup);

  const modFloor = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.16, 7.6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.1 })
  );
  modFloor.position.set(-5.0, 0.08, -0.2);
  modFloor.receiveShadow = true;
  addEdgeLines(modFloor, 30, 0x94a3b8);
  eraModernGroup.add(modFloor);

  const modPillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 });
  for (const px of [-8.7, -1.3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.6, 18), modPillarMat);
    col.position.set(px, 2.3, -3.15);
    eraModernGroup.add(col);
  }
  const modGlass = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.38, roughness: 0.1 })
  );
  modGlass.position.set(-5.0, 0.64, -3.15);
  eraModernGroup.add(modGlass);

  const skylineBack = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xcbeafe })
  );
  skylineBack.position.set(-5.0, 2.75, -3.32);
  eraModernGroup.add(skylineBack);

  const modRand = mulberry32(717);
  const towerColors = [0x93c5fd, 0xbae6fd, 0x60a5fa, 0xcbd5e1];
  for (let i = 0; i < 10; i++) {
    const h = 2.4 + modRand() * 2.4;
    const w = 0.55 + modRand() * 0.45;
    const tx = -8.3 + i * 0.72;
    const tz = -3.05 - modRand() * 0.16;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.18),
      new THREE.MeshStandardMaterial({ color: towerColors[i % towerColors.length], roughness: 0.28, metalness: 0.35 })
    );
    tower.position.set(tx, h / 2 + 0.16, tz);
    addEdgeLines(tower, 30, 0x0284c7);
    eraModernGroup.add(tower);
  }

  for (const px of [-8.0, -2.0]) {
    const pot = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.55, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
    );
    pot.position.set(px, 0.435, -2.55);
    addInkOutline(pot, 1.03);
    eraModernGroup.add(pot);
    const tree = createRoundedTree(2.3, 0x3f8f38);
    tree.position.set(px, 0.71, -2.55);
    eraModernGroup.add(tree);
  }

  const userChar = new BeanCharacter({
    armor: 'peasantBrown',
    headgear: 'hairCap',
    expression: 'neutral',
  });
  userChar.root.position.set(-5.0, 0.16, 0);
  eraModernGroup.add(userChar.root);

  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.4, 0.028),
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

  const camIsland = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.085, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 })
  );
  camIsland.position.set(-0.045, 0.13, 0.016);
  phoneGroup.add(camIsland);
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    metalness: 0.9,
    roughness: 0.1,
  });
  for (const ly of [0.15, 0.11]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.06, ly, 0.023);
    phoneGroup.add(lens);
  }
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
    [-5.95, 1.64, 0.2],
    [-4.05, 1.72, 0.35],
    [-3.55, 1.40, 0.1],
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
    eraModernGroup.add(cg);
    holoCards.push(cg);
  }

  const timelapseRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const timelapseRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 48), timelapseRingMat);
  timelapseRing.rotation.x = -Math.PI / 2;
  timelapseRing.position.set(-5.0, 0.2, -0.2);
  scene.add(timelapseRing);

  // ---- BAY B (x = +5.0): ADJACENT SEATED SCRIBE SCRIPTORIUM (ZERO CUT!) ----
  const rugB = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.8),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugB.rotation.x = -Math.PI / 2;
  rugB.position.set(5.0, 0.01, -0.35);
  scene.add(rugB);

  const bgShelfB = createBookshelf(3.4, woodMat, 303, false);
  bgShelfB.group.position.set(5.0, 0, -2.95);
  scene.add(bgShelfB.group);

  const deskB = createTableWithLegs(2.7, 0.78, 1.36, woodMat);
  deskB.position.set(5.0, 0, 0);
  scene.add(deskB);

  const stoolB = createWoodenStool(woodMat, 0.42);
  stoolB.position.set(5.0, 0, -1.16);
  scene.add(stoolB);

  const scrollSheetB = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.12),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.86 })
  );
  scrollSheetB.rotation.x = -Math.PI / 2;
  scrollSheetB.position.set(5.0, 0.786, -0.05);
  scrollSheetB.receiveShadow = true;
  scene.add(scrollSheetB);

  const rollBarMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: 0.84 });
  for (const rz of [-0.6, 0.5]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.0, 14), rollBarMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(5.0, 0.825, rz);
    addInkOutline(bar, 1.05);
    scene.add(bar);
  }

  const blankMaskB = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xeddcb8, roughness: 0.88 })
  );
  blankMaskB.rotation.x = -Math.PI / 2;
  blankMaskB.position.set(5.0, 0.79, 0.04);
  scene.add(blankMaskB);

  const refCodexB = createBookMesh(0.46, 0.1, 0.36, 0x1e4e79, true);
  refCodexB.position.set(4.12, 0.84, -0.15);
  refCodexB.rotation.y = 0.28;
  scene.add(refCodexB);

  const inkwellB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.78, roughness: 0.28 })
  );
  inkwellB.position.set(5.75, 0.84, -0.25);
  addInkOutline(inkwellB, 1.06);
  scene.add(inkwellB);

  const lampB = createOilLamp(33);
  lampB.group.position.set(6.02, 0.78, -0.28);
  scene.add(lampB.group);

  const scribe = new BeanCharacter({
    armor: 'enemyBrown',
    headgear: 'turban',
    expression: 'focused',
  });
  scribe.root.position.set(5.0, -0.02, -1.16);
  scene.add(scribe.root);

  const penB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.007, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.7 })
  );
  penB.position.set(0, -0.28, 0.12);
  penB.rotation.x = Math.PI * 0.28;
  addInkOutline(penB, 1.08);
  scribe.rightElbow.add(penB);

  let expr: 'confused' | 'worried' = 'confused';
  let userExpr: 'neutral' | 'talking' = 'neutral';

  const update = (t: number) => {
    lampA.update(t);
    lampB.update(t);

    let modernFactor = 0;
    let morphPulse = 0;
    if (t >= 10.1 && t < 10.9) {
      modernFactor = THREE.MathUtils.smoothstep(t, 10.1, 10.9);
      morphPulse = Math.sin(modernFactor * Math.PI);
    } else if (t >= 10.9 && t < 13.8) {
      modernFactor = 1;
    } else if (t >= 13.8 && t < 14.5) {
      const rev = THREE.MathUtils.smoothstep(t, 13.8, 14.5);
      modernFactor = 1 - rev;
      morphPulse = Math.sin(rev * Math.PI);
    }

    const sunArc = modernFactor * Math.PI * 0.5;
    sun.position.set(-6 + Math.sin(sunArc) * 12, 11 + Math.sin(sunArc) * 6, 8);
    hemi.color.copy(hemiColor9th).lerp(hemiColorMod, modernFactor);
    hemi.groundColor.copy(hemiGround9th).lerp(hemiGroundMod, modernFactor);
    hemi.intensity = THREE.MathUtils.lerp(1.28, 1.55, modernFactor);
    sun.color.copy(sunColor9th).lerp(sunColorMod, modernFactor);
    fog.color.copy(fogColor9th).lerp(fogColorModern, modernFactor);
    fog.density = THREE.MathUtils.lerp(0.015, 0.008, modernFactor);

    timelapseRing.visible = morphPulse > 0.02;
    timelapseRing.scale.setScalar(0.6 + morphPulse * 3.8);
    timelapseRingMat.opacity = morphPulse * 0.72;

    era9thGroup.visible = modernFactor < 0.48;
    era9thGroup.scale.y = Math.max(0.001, 1 - THREE.MathUtils.smoothstep(modernFactor, 0, 0.45));

    eraModernGroup.visible = modernFactor > 0.5;
    eraModernGroup.scale.y = Math.max(0.001, THREE.MathUtils.smoothstep(modernFactor, 0.55, 1.0));

    if (t < 3.8) {
      if (expr !== 'confused') {
        hunain.setExpression('confused');
        expr = 'confused';
      }
      const walkU = THREE.MathUtils.smoothstep(t, 0.0, 3.8);
      hunain.root.position.set(THREE.MathUtils.lerp(-7.6, -2.8, walkU), 0, -1.25);
      hunain.root.rotation.y = Math.PI * 0.46;
      const scanYaw = Math.sin(t * 3.0) * 0.48 - 0.65;
      hunain.setWalkLook(t, scanYaw, 0.85, 6.6);
    } else if (t < 6.4) {
      hunain.root.position.set(-2.8, 0, -1.25);
      const turnToGap = THREE.MathUtils.smoothstep(t, 3.8, 4.7);
      hunain.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.46, Math.PI * 0.78, turnToGap);
      if (t > 4.9 && expr !== 'worried') {
        hunain.setExpression('worried');
        expr = 'worried';
      }
      hunain.setInspectLean(t, 0.3);
      hunain.headGroup.rotation.y = Math.sin(t * 3.5) * 0.16;
    } else if (t < 8.4) {
      hunain.root.position.set(-2.8, 0, -1.25);
      const turnOut = THREE.MathUtils.smoothstep(t, 6.4, 7.2);
      hunain.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.78, 0.25, turnOut);
      hunain.setPoint(t, 1, 0.2);
    } else {
      hunain.root.position.set(-2.8, 0, -1.25);
      hunain.root.rotation.y = 0.22;
      if (t < 9.5) hunain.setThrowHandsUp(t, 0.5);
      else hunain.setShrug(t, 0.5);
    }

    const reveal = THREE.MathUtils.smoothstep(t, 4.5, 5.6);
    ghostGroup.visible = reveal > 0.02;
    ghostGroup.scale.setScalar(0.75 + reveal * 0.25);
    qMark.rotation.y = t * 2.0;
    qMark.position.y = 0.06 + Math.sin(t * 3.2) * 0.05;

    const modT = Math.max(0, t - 10.6);
    if (modT < 1.9) {
      if (userExpr !== 'neutral') {
        userChar.setExpression('neutral');
        userExpr = 'neutral';
      }
      userChar.setHoldPhone(modT, 0.2);
    } else {
      if (userExpr !== 'talking') {
        userChar.setExpression('talking');
        userExpr = 'talking';
      }
      userChar.setIdle(modT, 0.2);
      userChar.headGroup.rotation.x = 0.08;
      userChar.headGroup.rotation.y = Math.sin(modT * 2.5) * 0.14;
      userChar.leftShoulder.rotation.set(-0.85, 0.32, 0.14);
      userChar.leftElbow.rotation.set(-0.82, 0, 0);
      userChar.rightShoulder.rotation.set(-1.15 + Math.sin(modT * 7) * 0.22, -0.35, -0.45);
      userChar.rightElbow.rotation.set(-0.45, 0, 0);
    }

    holoCards.forEach((card, i) => {
      const s = springOut(modT, 0.5 + i * 0.34, 0.35);
      card.visible = s > 0.01;
      card.scale.setScalar(Math.max(0.001, s));
      card.position.y = holoOffsets[i][1] + Math.sin(t * 3.4 + i) * 0.05;
      card.rotation.y = t * 0.5 + i;
    });

    const writeT = Math.max(0, t - 14.2);
    scribe.setSitWrite(writeT, 0.4);
    if (writeT < 0.8) {
      scribe.rightShoulder.rotation.y = -0.52;
      scribe.headGroup.rotation.y = -0.32;
    } else {
      scribe.headGroup.rotation.y = Math.sin((writeT - 0.8) * 2.4) * 0.32;
    }
    const writeProg = THREE.MathUtils.clamp(writeT / 3.8, 0, 1);
    blankMaskB.scale.y = Math.max(0.02, 1 - writeProg * 0.75);
    blankMaskB.position.z = 0.04 + writeProg * 0.34;

    if (t < 3.8) {
      const pWalk = THREE.MathUtils.smoothstep(t, 0.0, 3.8);
      const hx = THREE.MathUtils.lerp(-7.6, -2.8, pWalk);
      camera.position.set(hx - 0.85, 2.35, 3.55);
      camera.lookAt(hx + 0.35, 1.42, -1.65);
    } else {
      applyFastBeatCamera(camera, t, [
        {
          start: 0.0,
          end: 3.8,
          transDur: 0,
          posStart: [-3.65, 2.35, 3.55],
          posEnd: [-3.65, 2.35, 3.55],
          lookStart: [-2.45, 1.42, -1.65],
          lookEnd: [-2.45, 1.42, -1.65],
        },
        {
          start: 3.8,
          end: 7.2,
          transDur: 0.75,
          posStart: [-3.08, 1.82, 1.98],
          posEnd: [-2.85, 1.82, 1.98],
          lookStart: [-2.58, 1.48, -1.70],
          lookEnd: [-2.58, 1.48, -1.70],
        },
        {
          start: 7.2,
          end: 10.1,
          transDur: 0.75,
          posStart: [-3.65, 1.72, 1.62],
          posEnd: [-3.35, 1.72, 1.62],
          lookStart: [-2.72, 1.40, -1.45],
          lookEnd: [-2.72, 1.40, -1.45],
        },
        {
          start: 10.1,
          end: 11.6,
          transDur: 0.75,
          arcLiftY: 0.4,
          posStart: [-6.85, 2.65, 3.65],
          posEnd: [-6.55, 2.65, 3.65],
          lookStart: [-4.95, 1.45, 0.25],
          lookEnd: [-4.95, 1.45, 0.25],
        },
        {
          start: 11.6,
          end: 13.8,
          transDur: 0.65,
          posStart: [-4.62, 1.78, 2.18],
          posEnd: [-4.32, 1.78, 2.18],
          lookStart: [-4.95, 1.38, 0.25],
          lookEnd: [-4.95, 1.38, 0.25],
        },
        {
          start: 13.8,
          end: 15.8,
          transDur: 0.95,
          arcLiftY: 0.35,
          posStart: [7.05, 2.85, 3.25],
          posEnd: [6.85, 2.85, 3.25],
          lookStart: [5.0, 0.96, -0.35],
          lookEnd: [5.0, 0.96, -0.35],
        },
        {
          start: 15.8,
          end: 18.0,
          transDur: 0.7,
          posStart: [6.02, 1.52, 1.52],
          posEnd: [5.55, 1.52, 1.52],
          lookStart: [5.0, 0.96, -0.35],
          lookEnd: [5.0, 0.96, -0.35],
        },
      ]);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// WORLD 2 (18.0s - 22.6s): PHOTOREALISTIC SATELLITE 3D MAP (BAGHDAD -> ALEXANDRIA)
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
        end: 0.9,
        transDur: 0,
        posStart: [8.5, 14.5, 13.5],
        posEnd: [7.5, 14.5, 13.5],
        lookStart: [4.5, 0.2, -1.2],
        lookEnd: [4.5, 0.2, -1.2],
      },
      {
        start: 0.9,
        end: 2.75,
        transDur: 0.9,
        arcLiftY: 1.5,
        posStart: [-1.5, 11.2, 11.8],
        posEnd: [-2.4, 11.2, 11.8],
        lookStart: [-2.5, 0.2, -0.6],
        lookEnd: [-2.5, 0.2, -0.6],
      },
      {
        start: 2.75,
        end: 4.6,
        transDur: 0.9,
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
// WORLD 3 (22.6s - 59.2s, localTime 0.0s - 36.6s):
// UNIFIED BAGHDAD WORLD — CLEAN OPEN PALACE CHAMBERS -> ROUND CITY PULL-OUT
// ============================================================================
export function createUnifiedBaghdadWorld(): SceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 700);

  const { waterNormal, plazaY, towerMat, goldMat, woodMat } = buildRoundCityBaghdadBase(scene, {
    oasisInnerRadius: 14.8,
    palmCount: 245,
  });

  // Warm interior lights inside twin-bay Central Palace ground floor (Chamber A & Chamber B)
  const roomLightA = new THREE.PointLight(0xffdfaa, 4.2, 14, 1.2);
  roomLightA.position.set(-4.0, 3.8, -2.5);
  scene.add(roomLightA);
  const roomLightB = new THREE.PointLight(0xffdfaa, 4.2, 14, 1.2);
  roomLightB.position.set(4.0, 3.8, -2.5);
  scene.add(roomLightB);

  const palacePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.78 });
  const crimsonColMat = new THREE.MeshStandardMaterial({ color: 0xa31f1f, roughness: 0.52 });

  // Clean cream-plaster interior walls (ZERO wall banners/logos!)
  const pBackWall = new THREE.Mesh(new THREE.BoxGeometry(16.4, 4.6, 0.4), palacePlasterMat);
  pBackWall.position.set(0, plazaY + 2.3, -6.8);
  pBackWall.receiveShadow = true;
  addEdgeLines(pBackWall, 30, 0x7a5c3a);
  scene.add(pBackWall);

  const pBackDado = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.05, 0.44), crimsonColMat);
  pBackDado.position.set(0, plazaY + 0.525, -6.78);
  scene.add(pBackDado);

  for (const sx of [-8.0, 8.0]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 6.4), palacePlasterMat);
    sw.position.set(sx, plazaY + 2.3, -3.6);
    sw.castShadow = true;
    sw.receiveShadow = true;
    addEdgeLines(sw, 30, 0x7a5c3a);
    scene.add(sw);

    const sDado = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 6.4), crimsonColMat);
    sDado.position.set(sx, plazaY + 0.525, -3.6);
    scene.add(sDado);
  }

  const pDivider = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 4.2), palacePlasterMat);
  pDivider.position.set(0, plazaY + 2.3, -4.7);
  pDivider.receiveShadow = true;
  scene.add(pDivider);

  const pDivDado = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 4.2), crimsonColMat);
  pDivDado.position.set(0, plazaY + 0.525, -4.7);
  scene.add(pDivDado);

  // Sunlit Mashrabiya Lattice Windows only (no wall logo banners)
  const winMat = new THREE.MeshBasicMaterial({ map: createLatticeWindowTexture() });
  for (const wx of [-5.8, -2.0, 1.8, 6.2]) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.3, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.8 })
    );
    frame.position.set(wx, plazaY + 2.55, -6.56);
    scene.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 2.1), winMat);
    pane.position.set(wx, plazaY + 2.55, -6.49);
    scene.add(pane);
  }

  // Open Front Colonnade (x = -7.8, 0.0, +7.8 at z = -0.45) + Top Fascia Beam
  for (const cx of [-7.8, 0.0, 7.8]) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.4, 18), palacePlasterMat);
    plinth.position.set(cx, plazaY + 0.2, -0.45);
    addInkOutline(plinth, 1.03);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 3.45, 20), crimsonColMat);
    shaft.position.set(cx, plazaY + 2.12, -0.45);
    shaft.castShadow = true;
    addInkOutline(shaft, 1.022);
    scene.add(plinth, shaft);
  }
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.85, 0.55), palacePlasterMat);
  frontFascia.position.set(0, plazaY + 4.02, -0.45);
  addEdgeLines(frontFascia, 30, 0x7a5c3a);
  scene.add(frontFascia);

  const palaceRoof = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.36, 6.8), palacePlasterMat);
  palaceRoof.position.set(0, plazaY + 4.58, -3.5);
  palaceRoof.castShadow = false;
  palaceRoof.receiveShadow = true;
  addEdgeLines(palaceRoof, 30, 0x7a5c3a);
  scene.add(palaceRoof);

  const palaceCornice = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.34, 7.2), goldMat);
  palaceCornice.position.set(0, plazaY + 4.78, -3.5);
  scene.add(palaceCornice);

  const wingRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, 4.6), towerMat);
  wingRight.position.set(9.4, plazaY + 1.45, -3.6);
  wingRight.castShadow = true;
  wingRight.receiveShadow = true;
  addInkOutline(wingRight, 1.018);
  scene.add(wingRight);

  const wingLeftRear = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 3.6), towerMat);
  wingLeftRear.position.set(-9.2, plazaY + 1.25, -4.4);
  wingLeftRear.castShadow = true;
  wingLeftRear.receiveShadow = true;
  addInkOutline(wingLeftRear, 1.018);
  scene.add(wingLeftRear);

  const palaceDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 1.2, 24), palacePlasterMat);
  palaceDrum.position.set(0, plazaY + 5.38, -3.5);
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
    createPointedAbbasidDomeGeometry(2.9, 4.3, 28),
    turquoiseDomeMat
  );
  centralDome.position.set(0, plazaY + 5.95, -3.5);
  centralDome.castShadow = true;
  addInkOutline(centralDome, 1.022);
  scene.add(centralDome);

  const centralSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.75, 10), goldMat);
  centralSpire.position.set(0, plazaY + 10.9, -3.5);
  scene.add(centralSpire);

  // ---- CHAMBER A INSIDE PALACE (x = -4.0, z = -3.4) — LIBRARY DIALOGUE HALL ----
  const rugA = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 4.4),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugA.rotation.x = -Math.PI / 2;
  rugA.position.set(-4.0, plazaY + 0.01, -3.3);
  scene.add(rugA);

  // Packed Library Bookshelves (between back windows + left interior wall) + Side Study Table
  const shelfA1 = createBookshelf(2.05, woodMat, 301, false);
  shelfA1.group.position.set(-3.9, plazaY, -6.15);
  const shelfA2 = createBookshelf(3.2, woodMat, 302, false);
  shelfA2.group.position.set(-7.38, plazaY, -3.5);
  shelfA2.group.rotation.y = Math.PI / 2;
  scene.add(shelfA1.group, shelfA2.group);

  const sideTableA = createTableWithLegs(1.35, 0.72, 0.85, woodMat);
  sideTableA.position.set(-6.25, plazaY, -5.25);
  scene.add(sideTableA);
  const sideStackA = createBookStackMesh(3, 309);
  sideStackA.position.set(-6.45, plazaY + 0.75, -5.25);
  scene.add(sideStackA);
  const lampA = createOilLamp(42);
  lampA.group.position.set(-5.95, plazaY + 0.72, -5.25);
  scene.add(lampA.group);

  const hunainA = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainA.root.position.set(-5.25, plazaY, -3.35);
  hunainA.root.rotation.y = Math.PI * 0.46;
  hunainA.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  scene.add(hunainA.root);

  const collector = new BeanCharacter({
    armor: 'enemyGreen',
    headgear: 'turban',
    expression: 'talking',
  });
  collector.root.position.set(-0.9, plazaY, -2.55);
  collector.root.rotation.y = -Math.PI * 0.46;
  scene.add(collector.root);

  // Physical manuscript scroll carried across carpet & handed to Hunain
  const handedScroll = createScrollMesh(0.48, 0.068);
  handedScroll.rotation.y = Math.PI / 2;
  handedScroll.position.set(-1.26, plazaY + 0.94, -2.55);
  scene.add(handedScroll);

  // Cartoon speech bubble right above Hunain asking "Apakah isinya lengkap?"
  const speechBubble = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSpeechBubbleTexture('Apakah isinya', 'lengkap?', '#B91C1C'),
      transparent: true,
      depthTest: false,
    })
  );
  speechBubble.position.set(-4.56, plazaY + 2.18, -3.25);
  speechBubble.scale.set(1.92, 0.80, 1);
  speechBubble.visible = false;
  scene.add(speechBubble);

  // ---- CHAMBER B INSIDE PALACE (x = +4.0, z = -3.4) ----
  const rugB = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 4.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rugB.rotation.x = -Math.PI / 2;
  rugB.position.set(4.0, plazaY + 0.01, -3.5);
  scene.add(rugB);

  const shelfB = createBookshelf(3.4, woodMat, 505, false);
  shelfB.group.position.set(4.0, plazaY, -6.0);
  scene.add(shelfB.group);

  const ledgerDesk = createTableWithLegs(4.8, 0.78, 1.4, woodMat);
  ledgerDesk.position.set(4.0, plazaY, -3.4);
  scene.add(ledgerDesk);

  const stoolB = createWoodenStool(woodMat, 0.42);
  stoolB.position.set(1.5, plazaY, -4.35);
  scene.add(stoolB);

  const hunainB = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
  });
  hunainB.root.position.set(1.5, plazaY - 0.02, -4.35);
  hunainB.root.rotation.y = 0.35;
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
    new THREE.PlaneGeometry(0.95, 0.8),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  ledgerScroll.rotation.x = -Math.PI / 2;
  ledgerScroll.position.set(1.5, plazaY + 0.786, -3.55);
  scene.add(ledgerScroll);

  // 3 Lively Simulated Actors Behind Cards (Penerjemah, Pemesan, Pencari Naskah Langka)
  const simTranslator = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'turban',
    expression: 'focused',
    castShadow: false,
  });
  simTranslator.root.position.set(2.4, plazaY, -4.35);
  simTranslator.rightHandGroup.add(createQuillPenMesh());
  simTranslator.chestPropGroup.add(createOpenBookMesh(0x1e4e79));

  const simPatron = new BeanCharacter({
    armor: 'enemyBrown',
    headgear: 'turban',
    expression: 'talking',
    castShadow: false,
  });
  simPatron.root.position.set(4.0, plazaY, -4.35);
  const simPouch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 12), goldMat);
  addInkOutline(simPouch, 1.05);
  simPatron.chestPropGroup.add(simPouch);

  const simSeeker = new BeanCharacter({
    armor: 'enemyGreen',
    headgear: 'turban',
    expression: 'confused',
    castShadow: false,
  });
  simSeeker.root.position.set(5.6, plazaY, -4.35);
  scene.add(simTranslator.root, simPatron.root, simSeeker.root);

  const ch1Bubbles = [
    { sp: createSpeechBubbleSprite('Saya', 'terjemahkan!', '#0369A1', 'center'), x: 2.4, start: 9.25, end: 11.15 },
    { sp: createSpeechBubbleSprite('Saya pesan', 'karya ini!', '#B45309', 'center'), x: 4.0, start: 11.2, end: 13.05 },
    { sp: createSpeechBubbleSprite('Naskah masih', 'sulit ketemu...', '#B91C1C', 'center'), x: 5.6, start: 13.1, end: 15.0 },
  ];
  ch1Bubbles.forEach((b) => {
    b.sp.position.set(b.x, plazaY + 2.24, -4.25);
    scene.add(b.sp);
  });

  const cardSpecs = [
    { num: '01', title: 'PENERJEMAH', sub: 'Siapa penerjemahnya', accent: '#38BDF8', x: 2.4, start: 9.5 },
    { num: '02', title: 'PEMESAN', sub: 'Siapa pembiayanya', accent: '#F59E0B', x: 4.0, start: 11.5 },
    { num: '03', title: 'NASKAH LANGKA', sub: 'Mana yang sulit dicari', accent: '#EF4444', x: 5.6, start: 13.4 },
  ];
  const cardGroups: THREE.Group[] = [];
  for (const spec of cardSpecs) {
    const cg = new THREE.Group();
    cg.position.set(spec.x, plazaY + 0.78, -3.02);
    cg.rotation.y = spec.x < 4.0 ? 0.14 : spec.x > 4.0 ? -0.14 : 0;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.26), goldMat);
    stand.position.y = 0.04;
    addInkOutline(stand, 1.04);
    cg.add(stand);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.28, 0.08), goldMat);
    frame.position.y = 0.7;
    frame.castShadow = true;
    addInkOutline(frame, 1.03);
    cg.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 1.16),
      new THREE.MeshBasicMaterial({
        map: createRoadmapCardTexture(spec.num, spec.title, spec.sub, spec.accent),
      })
    );
    face.position.set(0, 0.7, 0.045);
    cg.add(face);

    scene.add(cg);
    cardGroups.push(cg);
  }

  // ---- COURTYARD PROPS & 8 INTERACTIVE BEAN SCHOLARS ----
  const heroCodex = createBookMesh(1.05, 0.22, 1.38, 0x8b261d, true);
  heroCodex.position.set(0, 3.2, 3.4);
  scene.add(heroCodex);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 1.05, 20), towerMat);
  pedestal.position.set(0, plazaY + 0.525, 5.8);
  pedestal.castShadow = true;
  addInkOutline(pedestal, 1.03);
  scene.add(pedestal);

  const armillary = new THREE.Group();
  armillary.position.set(0, plazaY + 1.85, 5.8);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 12, 32), goldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 12, 32), goldMat);
  ring2.rotation.y = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 12, 28), goldMat);
  ring3.rotation.x = Math.PI / 3;
  armillary.add(ring1, ring2, ring3, new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), goldMat));
  scene.add(armillary);

  const plazaTable = createTableWithLegs(2.1, 0.78, 1.15, woodMat);
  plazaTable.position.set(-4.0, plazaY, 6.2);
  scene.add(plazaTable);

  const tableBook = createBookMesh(0.48, 0.12, 0.36, 0x8b261d, true);
  tableBook.position.set(-4.0, plazaY + 0.84, 6.2);
  scene.add(tableBook);

  const hunainPlaza = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunainPlaza.root.position.set(4.8, plazaY, 7.1);
  scene.add(hunainPlaza.root);

  const scholarA = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking' });
  scholarA.root.position.set(-5.65, plazaY, 6.2);
  scholarA.root.rotation.y = Math.PI * 0.48;
  scene.add(scholarA.root);

  const scholarB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  scholarB.root.position.set(-2.35, plazaY, 6.2);
  scholarB.root.rotation.y = -Math.PI * 0.48;
  scene.add(scholarB.root);

  const astronomer = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'talking' });
  astronomer.root.position.set(1.5, plazaY, 5.0);
  astronomer.root.rotation.y = -0.75;
  scene.add(astronomer.root);

  const astrolabePeer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  astrolabePeer.root.position.set(1.85, plazaY, 6.5);
  astrolabePeer.root.rotation.y = -2.3;
  scene.add(astrolabePeer.root);

  const walker1 = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  walker1.root.position.set(-5.2, plazaY, 8.3);
  scene.add(walker1.root);

  const walker2 = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'talking' });
  walker2.root.position.set(3.2, plazaY, 3.6);
  walker2.root.rotation.y = -0.55;
  scene.add(walker2.root);

  const greeter = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'neutral' });
  greeter.root.position.set(2.3, plazaY, 7.9);
  greeter.root.rotation.y = 1.25;
  scene.add(greeter.root);

  let exprH: 'focused' | 'worried' = 'focused';
  let exprC: 'talking' | 'confused' = 'talking';

  const update = (t: number) => {
    waterNormal.offset.set(t * 0.015, t * 0.01);

    lampA.update(t);

    // Choreographed Walk -> Manuscript Handoff -> Speech Bubble Question (t = 0.0..6.0s)
    const walkU = THREE.MathUtils.smoothstep(t, 0.0, 2.2);
    const colX = THREE.MathUtils.lerp(-0.9, -3.55, walkU);
    const colZ = THREE.MathUtils.lerp(-2.55, -3.35, walkU);
    collector.root.position.set(colX, plazaY, colZ);
    collector.root.rotation.y = -Math.PI * 0.46;

    // Hide Hunain's idle reading book once the scroll arrives in his hands
    hunainA.chestPropGroup.visible = t < 2.2;

    if (t < 2.2) {
      if (exprH !== 'focused') {
        hunainA.setExpression('focused');
        exprH = 'focused';
      }
      if (exprC !== 'talking') {
        collector.setExpression('talking');
        exprC = 'talking';
      }
      hunainA.setHoldRead(t, 0.2);
      collector.setCarryWalk(t, 0.2, 5.2);
      handedScroll.position.set(colX - 0.36, plazaY + 0.94, colZ);
      handedScroll.rotation.set(0, Math.PI / 2, 0);
    } else if (t < 3.4) {
      if (exprH !== 'focused') {
        hunainA.setExpression('focused');
        exprH = 'focused';
      }
      if (exprC !== 'talking') {
        collector.setExpression('talking');
        exprC = 'talking';
      }
      const handU = THREE.MathUtils.smoothstep(t, 2.2, 3.3);
      hunainA.setHandOver(t, 0.2);
      collector.setHandOver(t, 0.4);
      handedScroll.position.set(
        THREE.MathUtils.lerp(-3.92, -4.86, handU),
        plazaY + 0.82 + Math.sin(handU * Math.PI) * 0.04,
        -3.35
      );
      handedScroll.rotation.set(0, Math.PI / 2, 0);
    } else {
      if (exprH !== 'worried') {
        hunainA.setExpression('worried');
        exprH = 'worried';
      }
      if (exprC !== 'confused') {
        collector.setExpression('confused');
        exprC = 'confused';
      }
      if (t < 4.0) {
        hunainA.setHoldRead(t, 0.2);
      } else {
        hunainA.setPoint(t, 1, 0.2);
      }
      collector.setShrug(t, 0.8);
      handedScroll.position.set(-4.88, plazaY + 0.84, -3.35);
      handedScroll.rotation.set(0.18, Math.PI / 2, 0);
    }

    const bPop = springOut(t, 3.85, 0.35) * (1 - THREE.MathUtils.smoothstep(t, 5.75, 6.0));
    speechBubble.visible = bPop > 0.02;
    speechBubble.scale.set(1.92 * bPop, 0.80 * bPop, 1);

    hunainB.setSitWrite(t, 0.6);
    if (t > 9.4) {
      hunainB.headGroup.rotation.y = Math.sin(t * 1.4) * 0.22;
    }
    simTranslator.setHoldRead(t, 0.2);
    simPatron.setHandOver(t, 0.5);
    simSeeker.setShrug(t, 0.9);
    ch1Bubbles.forEach((b) => {
      const pop = springOut(t, b.start, 0.32) * (1 - THREE.MathUtils.smoothstep(t, b.end - 0.25, b.end));
      b.sp.visible = pop > 0.02;
      b.sp.scale.set(1.75 * pop, 0.73 * pop, 1);
    });
    const cardExit = 1 - THREE.MathUtils.smoothstep(t, 16.4, 17.1);
    cardGroups.forEach((cg, idx) => {
      const s = springOut(t, cardSpecs[idx].start, 0.45) * cardExit;
      cg.visible = s > 0.01;
      cg.scale.set(1, Math.max(0.001, s), 1);
    });

    heroCodex.rotation.y = t * 0.85;
    heroCodex.rotation.x = 0.25;
    heroCodex.position.y = 3.2 + Math.sin(t * 2.4) * 0.14;

    ring1.rotation.y = t * 0.55;
    ring2.rotation.x = t * 0.75;
    ring3.rotation.z = t * 0.95;

    const plazaWalkT = Math.max(0, t - 20.0);
    hunainPlaza.setWalkLook(t, Math.sin(t * 2.0) * 0.22, 0, 5.4);
    hunainPlaza.root.position.x = 4.8 - Math.min(1.2, plazaWalkT * 0.08);
    hunainPlaza.root.rotation.y = -Math.PI * 0.45;

    greeter.setExplain(t, 0.3);
    scholarA.setPoint(t, 1, 0.2);
    scholarB.setExplain(t, 1.4);
    astronomer.setPoint(t, 1, 0.6);
    astrolabePeer.setTalk(t, 1.8);

    walker1.setWalkLook(t, Math.sin(t * 1.8) * 0.25, 0, 4.8);
    walker1.root.position.x = -5.2 + Math.min(2.6, plazaWalkT * 0.14);
    walker1.root.rotation.y = Math.PI * 0.45;
    walker2.setTalk(t, 0.9);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 2.2,
        transDur: 0,
        posStart: [-3.5, 2.35, 2.0],
        posEnd: [-3.9, 2.15, 1.1],
        lookStart: [-3.6, 1.3, -3.3],
        lookEnd: [-4.2, 1.25, -3.35],
      },
      {
        start: 2.2,
        end: 3.7,
        transDur: 0.55,
        posStart: [-4.35, 1.85, 0.1],
        posEnd: [-4.4, 1.82, -0.15],
        lookStart: [-4.4, 1.15, -3.35],
        lookEnd: [-4.4, 1.15, -3.35],
      },
      {
        start: 3.7,
        end: 6.0,
        transDur: 0.5,
        posStart: [-4.35, 1.95, 0.95],
        posEnd: [-4.22, 1.98, 1.05],
        lookStart: [-4.35, 1.48, -3.35],
        lookEnd: [-4.35, 1.50, -3.35],
      },
      {
        start: 6.0,
        end: 9.1,
        transDur: 0.95,
        posStart: [4.0, 2.75, 2.45],
        posEnd: [3.65, 2.75, 2.45],
        lookStart: [4.0, 1.65, -3.4],
        lookEnd: [4.0, 1.65, -3.4],
      },
      {
        start: 9.1,
        end: 11.15,
        transDur: 0.65,
        posStart: [2.4, 2.08, 0.95],
        posEnd: [2.65, 2.08, 0.95],
        lookStart: [2.4, 1.68, -3.55],
        lookEnd: [2.4, 1.68, -3.55],
      },
      {
        start: 11.15,
        end: 13.05,
        transDur: 0.6,
        posStart: [4.0, 2.08, 0.95],
        posEnd: [4.25, 2.08, 0.95],
        lookStart: [4.0, 1.68, -3.55],
        lookEnd: [4.0, 1.68, -3.55],
      },
      {
        start: 13.05,
        end: 14.85,
        transDur: 0.6,
        posStart: [5.45, 2.08, 0.95],
        posEnd: [5.65, 2.08, 0.95],
        lookStart: [5.6, 1.68, -3.55],
        lookEnd: [5.6, 1.68, -3.55],
      },
      {
        start: 14.85,
        end: 16.25,
        transDur: 0.7,
        posStart: [4.0, 2.38, 1.85],
        posEnd: [4.15, 2.38, 1.85],
        lookStart: [4.0, 1.65, -3.2],
        lookEnd: [4.0, 1.65, -3.2],
      },
      {
        start: 16.25,
        end: 20.2,
        transDur: 1.4,
        arcLiftY: 14.0,
        posStart: [0.0, 54.0, 106.0],
        posEnd: [2.8, 54.0, 106.0],
        lookStart: [0.0, 1.5, -9.0],
        lookEnd: [0.0, 1.5, -9.0],
      },
      {
        start: 20.2,
        end: 24.2,
        transDur: 1.05,
        arcLiftY: 2.5,
        posStart: [-14.5, 18.0, 35.0],
        posEnd: [-9.0, 18.0, 35.0],
        lookStart: [0.0, 3.0, -1.5],
        lookEnd: [0.0, 3.0, -1.5],
      },
      {
        start: 24.2,
        end: 28.3,
        transDur: 1.05,
        arcLiftY: 3.5,
        posStart: [0.4, 4.1, 14.2],
        posEnd: [-2.0, 4.1, 13.8],
        lookStart: [0.0, 2.4, 4.0],
        lookEnd: [-1.0, 2.4, 4.0],
      },
      {
        start: 28.3,
        end: 32.2,
        transDur: 0.85,
        posStart: [3.6, 3.3, 13.0],
        posEnd: [2.0, 3.5, 13.4],
        lookStart: [1.6, 2.0, 5.8],
        lookEnd: [0.8, 2.2, 4.8],
      },
      {
        start: 32.2,
        end: 36.6,
        transDur: 1.05,
        arcLiftY: 2.0,
        posStart: [-1.8, 8.6, 22.8],
        posEnd: [1.8, 8.6, 22.8],
        lookStart: [0.0, 4.2, -1.0],
        lookEnd: [0.0, 4.2, -1.0],
      },
    ]);
  };

  return { scene, camera, update };
}
