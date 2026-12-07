import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import { createSandstoneBrickTexture, createWoodPlankTexture } from './textures';
import {
  createCarpetTexture,
  createCourtyardTileTexture,
  createLanguageEmblemTexture,
  createLatticeWindowTexture,
  createMaharDistancePillSprite,
  createScrollTextTexture,
  createSpeechBubbleSprite,
  createStatusBoardTexture,
  getSatelliteMapTexture,
} from './extraTextures';
import {
  SceneController,
  SpeechBubbleCue,
  addSkyDome,
  animateSpeechBubbles,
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
  createScrollMesh,
  createTableWithLegs,
  createTallCeilingShelf,
  createWoodenStool,
  springOut,
} from './sharedHelpers';

// ============================================================================
// CHAPTER 4 — WORLD A (0..23s, abs 199..222s): SYRIAC RELAY & DIRECT PATH
// ============================================================================
export function createSyriacRelayWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.3));
  const sun = new THREE.DirectionalLight(0xffd296, 1.42);
  sun.position.set(0, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 26,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-11.5, -3.8, 3.8, 11.5],
    windowXs: [-7.6, 0.0, 7.6],
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3),
    roughness: 0.82,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  const stations = [
    { title: 'YUNANI', sample: 'Ελληνικά', accent: '#38BDF8', x: -7.5, armor: 'byzantineBlue' as const, bookCol: 0x1e4e79 },
    { title: 'SURYANI', sample: 'ܣܘܪܝܝܐ', accent: '#FACC15', x: 0.0, armor: 'enemyBrown' as const, bookCol: 0xb45309 },
    { title: 'ARAB', sample: 'العربية', accent: '#4ADE80', x: 7.5, armor: 'enemyGreen' as const, bookCol: 0x2f6343 },
  ];

  const translators: BeanCharacter[] = [];
  for (const st of stations) {
    const desk = createTableWithLegs(2.4, 0.8, 1.25, woodMat);
    desk.position.set(st.x, 0, 0);
    scene.add(desk);

    const book = createBookMesh(0.64, 0.14, 0.48, st.bookCol, true);
    book.position.set(st.x, 0.87, 0);
    scene.add(book);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.05),
      new THREE.MeshBasicMaterial({ map: createLanguageEmblemTexture(st.title, st.sample, st.accent) })
    );
    plaque.position.set(st.x, 2.15, -0.55);
    addEdgeLines(plaque, 30);
    scene.add(plaque);

    const ch = new BeanCharacter({ armor: st.armor, headgear: 'turban', expression: 'talking' });
    ch.root.position.set(st.x, 0, -1.32);
    if (st.title === 'SURYANI') {
      ch.rightHandGroup.add(createQuillPenMesh());
    } else {
      ch.chestPropGroup.add(createOpenBookMesh(st.bookCol));
    }
    scene.add(ch.root);
    translators.push(ch);
  }

  // Animated 2-hop arc: YUNANI (-7.5) -> SURYANI (0) -> ARAB (+7.5)
  const relayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.5, 1.2, 0),
    new THREE.Vector3(-3.75, 2.35, 0.3),
    new THREE.Vector3(0, 1.25, 0),
    new THREE.Vector3(3.75, 2.35, 0.3),
    new THREE.Vector3(7.5, 1.2, 0),
  ]);
  const relayDots: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    dot.position.copy(relayCurve.getPointAt(i / 23));
    addInkOutline(dot, 1.12);
    scene.add(dot);
    relayDots.push(dot);
  }

  // Direct bypass arc: YUNANI (-7.5) -> ARAB (+7.5)
  const directCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.5, 1.2, 0),
    new THREE.Vector3(0, 3.8, 0.8),
    new THREE.Vector3(7.5, 1.2, 0),
  ]);
  const directDots: THREE.Mesh[] = [];
  for (let i = 0; i < 20; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    dot.position.copy(directCurve.getPointAt(i / 19));
    scene.add(dot);
    directDots.push(dot);
  }

  const glowingScroll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 14), goldMat);
  glowingScroll.rotation.z = Math.PI / 2;
  scene.add(glowingScroll);

  const update = (t: number) => {
    translators[0].setHoldRead(t, 0.2);
    translators[1].setSitWrite(t, 0.7);
    translators[2].setHoldRead(t, 1.2);

    const hopProg = THREE.MathUtils.clamp((t - 2.0) / 7.5, 0, 1);
    relayDots.forEach((d, idx) => {
      const th = idx / 23;
      const p = THREE.MathUtils.clamp((hopProg - th * 0.88) / 0.1, 0, 1);
      d.visible = p > 0.02;
      d.scale.setScalar(0.4 + p * 0.6);
    });

    const bypassProg = THREE.MathUtils.clamp((t - 10.2) / 5.5, 0, 1);
    directDots.forEach((d, idx) => {
      const th = idx / 19;
      const p = THREE.MathUtils.clamp((bypassProg - th * 0.88) / 0.1, 0, 1);
      d.visible = p > 0.02;
      d.scale.setScalar(0.4 + p * 0.6);
    });

    const activePos =
      t < 10.2 ? relayCurve.getPointAt(hopProg) : directCurve.getPointAt(bypassProg);
    glowingScroll.position.copy(activePos);
    glowingScroll.rotation.y = t * 2.2;

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 3.6,
        transDur: 0,
        posStart: [-0.8, 2.5, 5.2],
        posEnd: [0.4, 2.5, 5.2],
        lookStart: [0.0, 1.5, -0.3],
        lookEnd: [0.0, 1.5, -0.3],
      },
      {
        start: 3.6,
        end: 7.8,
        transDur: 0.7,
        posStart: [-7.5, 2.35, 4.4],
        posEnd: [-1.5, 2.45, 5.2],
        lookStart: [-5.2, 1.5, -0.2],
        lookEnd: [-1.2, 1.6, -0.2],
      },
      {
        start: 7.8,
        end: 11.8,
        transDur: 0.75,
        posStart: [2.2, 2.55, 6.0],
        posEnd: [6.5, 2.55, 5.4],
        lookStart: [2.2, 1.5, -0.2],
        lookEnd: [6.2, 1.45, -0.2],
      },
      {
        start: 11.8,
        end: 17.0,
        transDur: 0.8,
        arcLiftY: 0.8,
        posStart: [-2.5, 3.8, 10.6],
        posEnd: [2.5, 3.8, 10.6],
        lookStart: [0.0, 1.9, -0.3],
        lookEnd: [0.0, 1.9, -0.3],
      },
      {
        start: 17.0,
        end: 23.0,
        transDur: 0.85,
        posStart: [1.5, 3.5, 11.2],
        posEnd: [-0.8, 3.3, 10.2],
        lookStart: [0.0, 1.75, -0.4],
        lookEnd: [0.0, 1.75, -0.4],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 4 — WORLD B (23..74.3s, abs 222..273.3s):
// COLOSSAL MYTH MEGA-LIBRARY -> X-RAY DISSOLVE -> IHSANOGLU -> DISTRIBUTED CITY
// ============================================================================
export function createMythVsRealityBaghdadWorld(): SceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 700);

  const { waterNormal, plazaY, towerMat, goldMat, woodMat } = buildRoundCityBaghdadBase(scene, {
    oasisInnerRadius: 21.5,
    palmCount: 200,
  });

  // 1. COLOSSAL MYTHIC GRAND HALL (32m wide x 15.5m tall x 24m deep, open south portal)
  const mythGroup = new THREE.Group();
  mythGroup.position.set(0, plazaY + 0.02, -1.8);
  scene.add(mythGroup);

  const mythWallMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead5,
    transparent: true,
    opacity: 0.98,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0x8b261d, roughness: 0.78 });
  const hallFloorMat = new THREE.MeshStandardMaterial({
    map: createCourtyardTileTexture(10, 8),
    roughness: 0.84,
  });

  const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(32.0, 0.14, 24.0), hallFloorMat);
  hallFloor.position.y = 0.07;
  hallFloor.receiveShadow = true;
  mythGroup.add(hallFloor);

  // Long crimson central runner carpet guiding the eye through busy crowd
  const runnerCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 21.5),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  runnerCarpet.rotation.x = -Math.PI / 2;
  runnerCarpet.position.set(0, 0.15, 0.2);
  mythGroup.add(runnerCarpet);

  // Back Wall (14.5m tall), Left & Right Side Walls, Vaulted Ribs, Towering Skylight Dome
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(32.0, 14.5, 0.55), mythWallMat);
  backWall.position.set(0, 7.25, -12.0);
  addInkOutline(backWall, 1.008);
  mythGroup.add(backWall);

  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 14.5, 24.0), mythWallMat);
    sw.position.set(side * 16.0, 7.25, 0);
    addInkOutline(sw, 1.008);
    mythGroup.add(sw);

    const sDado = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.3, 24.0), dadoMat);
    sDado.position.set(side * 15.95, 0.65, 0);
    mythGroup.add(sDado);
  }

  // Grand Open Portal Pillars at South Entrance (z = +11.8) + Tall Vaulted Ceiling Beams
  for (const px of [-12.0, -7.8, 7.8, 12.0]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 14.4, 18), dadoMat);
    pillar.position.set(px, 7.2, 11.7);
    addInkOutline(pillar, 1.02);
    mythGroup.add(pillar);
  }
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(32.0, 1.8, 0.8), mythWallMat);
  archHeader.position.set(0, 13.6, 11.7);
  addInkOutline(archHeader, 1.01);
  mythGroup.add(archHeader);

  // Vaulted ceiling slats (high up y = 14.5m with central skylight gap under dome)
  for (const roofZ of [-9.5, -5.5, 5.5, 9.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(32.0, 0.45, 2.8), mythWallMat);
    beam.position.set(0, 14.55, roofZ);
    mythGroup.add(beam);
  }
  const mythDome = new THREE.Mesh(
    createPointedAbbasidDomeGeometry(5.6, 6.2, 26),
    new THREE.MeshStandardMaterial({ color: 0x1ea3a8, roughness: 0.3, transparent: true, opacity: 0.94 })
  );
  mythDome.position.set(0, 14.4, -1.0);
  addInkOutline(mythDome, 1.015);
  mythGroup.add(mythDome);

  // Tall glowing arched windows high on back & side walls + golden volumetric sunbeams
  const winMat = new THREE.MeshBasicMaterial({ map: createLatticeWindowTexture() });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const wx of [-9.0, 0.0, 9.0]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.6), winMat);
    pane.position.set(wx, 10.6, -11.68);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 11.0), beamMat);
    beam.position.set(wx + 0.8, 5.8, -6.5);
    beam.rotation.x = -0.58;
    beam.rotation.z = -0.14;
    mythGroup.add(pane, beam);
  }

  // Interior warm fill lighting so towering shelves & dense crowd read crisp
  const hallLight1 = new THREE.PointLight(0xffdfb0, 2.8, 36, 1.1);
  hallLight1.position.set(-5.0, 10.5, 0);
  const hallLight2 = new THREE.PointLight(0xffdfb0, 2.8, 36, 1.1);
  hallLight2.position.set(5.0, 10.5, -4.0);
  mythGroup.add(hallLight1, hallLight2);

  // 6 MONUMENTAL FLOOR-TO-CEILING BOOKSHELVES (12.2m tall, reaching the vaulted ceiling!)
  for (const [bx, bz, ry, seed] of [
    [-8.6, -11.2, 0, 811],
    [0.0, -11.2, 0, 812],
    [8.6, -11.2, 0, 813],
    [-15.1, -5.2, Math.PI / 2, 814],
    [-15.1, 4.2, Math.PI / 2, 815],
    [15.1, -5.2, -Math.PI / 2, 816],
    [15.1, 4.2, -Math.PI / 2, 817],
  ] as [number, number, number, number][]) {
    const megaShelf = createTallCeilingShelf(7.8, 12.2, woodMat, seed);
    megaShelf.position.set(bx, 0.14, bz);
    megaShelf.rotation.y = ry;
    mythGroup.add(megaShelf);
  }

  // 2nd-Floor Mezzanine Balconies along Back, Left & Right walls (y = 5.4m)
  const backBalcony = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.25, 2.8), woodMat);
  backBalcony.position.set(0, 5.4, -9.6);
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.85, 0.1), woodMat);
  backRail.position.set(0, 5.95, -8.25);
  mythGroup.add(backBalcony, backRail);

  for (const side of [-1, 1]) {
    const sBalc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 19.5), woodMat);
    sBalc.position.set(side * 13.6, 5.4, -0.5);
    const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 19.5), woodMat);
    sRail.position.set(side * 12.35, 5.95, -0.5);
    mythGroup.add(sBalc, sRail);
  }

  // 28 LIVELY SCHOLARS PACKING THE GRAND HALL (Mezzanine + Ground Desks + Readers + Book Walkers!)
  const hallReaders: { ch: BeanCharacter; phase: number }[] = [];
  const hallBrowsers: { ch: BeanCharacter; phase: number }[] = [];
  const hallScribes: { ch: BeanCharacter; phase: number }[] = [];
  const hallWalkers: { ch: BeanCharacter; baseX: number; baseZ: number; phase: number }[] = [];

  // 6 Mezzanine Scholars on 2nd floor (y = 5.52) reading & reaching upper shelves
  for (const [mx, mz, ry, idx] of [
    [-9.2, -9.2, 0.1, 0],
    [-2.8, -9.3, Math.PI, 1],
    [3.5, -9.2, -0.1, 2],
    [9.4, -9.3, Math.PI, 3],
    [-13.4, -2.5, -Math.PI * 0.4, 4],
    [13.4, -2.5, Math.PI * 0.4, 5],
  ] as [number, number, number, number][]) {
    const armors = ['byzantineBlue', 'enemyGreen', 'enemyBrown', 'peasantBrown'] as const;
    const ch = new BeanCharacter({
      armor: armors[idx % armors.length],
      headgear: 'turban',
      expression: 'focused',
      castShadow: false,
    });
    ch.root.position.set(mx, 5.52, mz);
    ch.root.rotation.y = ry;
    mythGroup.add(ch.root);
    if (idx % 2 === 1) {
      hallBrowsers.push({ ch, phase: idx * 0.6 });
    } else {
      ch.chestPropGroup.add(createOpenBookMesh(idx === 0 ? 0x8b261d : 0x1e4e79));
      hallReaders.push({ ch, phase: idx * 0.5 });
    }
  }

  // 10 Ground-Floor Seated Scribes in 2 lively rows of worktables (x = -8..-3.5 and +3.5..+8)
  for (const rowX of [-9.4, -5.2, 5.2, 9.4]) {
    for (const rowZ of [-5.2, 0.2]) {
      const desk = createTableWithLegs(2.4, 0.78, 1.15, woodMat);
      desk.position.set(rowX, 0.14, rowZ);
      mythGroup.add(desk);

      const scroll = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.72),
        new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
      );
      scroll.rotation.x = -Math.PI / 2;
      scroll.position.set(rowX - 0.35, 0.925, rowZ);
      mythGroup.add(scroll);

      const deskStack = createBookStackMesh(3, Math.abs(Math.round(rowX * 10 + rowZ)));
      deskStack.position.set(rowX + 0.55, 0.95, rowZ - 0.1);
      mythGroup.add(deskStack);

      const scribeSide = rowZ < -2 ? -1 : 1;
      const scribe = new BeanCharacter({
        armor: rowX < 0 ? 'byzantineBlue' : 'enemyGreen',
        headgear: 'turban',
        expression: 'focused',
        castShadow: false,
      });
      scribe.root.position.set(rowX, 0.12, rowZ - 1.05 * scribeSide);
      if (scribeSide > 0) scribe.root.rotation.y = Math.PI;
      scribe.rightHandGroup.add(createQuillPenMesh());
      mythGroup.add(scribe.root);
      hallScribes.push({ ch: scribe, phase: Math.abs(rowX + rowZ) * 0.4 });
    }
  }

  // Extra 2 Scribes right along inner carpet edge
  for (const [sx, sz] of [[-5.2, 5.0], [5.2, 5.0]]) {
    const desk = createTableWithLegs(2.2, 0.78, 1.1, woodMat);
    desk.position.set(sx, 0.14, sz);
    mythGroup.add(desk);
    const scribe = new BeanCharacter({
      armor: 'enemyBrown',
      headgear: 'turban',
      expression: 'talking',
      castShadow: false,
    });
    scribe.root.position.set(sx, 0.12, sz - 1.05);
    scribe.rightHandGroup.add(createQuillPenMesh());
    mythGroup.add(scribe.root);
    hallScribes.push({ ch: scribe, phase: sx });
  }

  // 6 Standing Readers & Shelf Browsers holding open books
  for (const [rx, rz, ry, isBrowse, idx] of [
    [-2.3, -6.5, 0.35, false, 0],
    [2.3, -6.5, -0.35, false, 1],
    [-2.5, 2.2, 0.5, false, 2],
    [2.5, 2.2, -0.5, false, 3],
    [-11.8, 3.8, -Math.PI / 2, true, 4],
    [11.8, -4.2, Math.PI / 2, true, 5],
  ] as [number, number, number, boolean, number][]) {
    const ch = new BeanCharacter({
      armor: idx % 2 === 0 ? 'peasantBrown' : 'enemyGreen',
      headgear: 'turban',
      expression: 'focused',
      castShadow: false,
    });
    ch.root.position.set(rx, 0.14, rz);
    ch.root.rotation.y = ry;
    mythGroup.add(ch.root);
    if (isBrowse) {
      hallBrowsers.push({ ch, phase: idx * 0.7 });
    } else {
      ch.chestPropGroup.add(createOpenBookMesh(idx % 2 === 0 ? 0x2f6343 : 0x8b261d));
      hallReaders.push({ ch, phase: idx * 0.5 });
    }
  }

  // 4 Walking Scholars carrying stacks of 4 books along the central aisle & side corridors
  for (const [wx, wz, phase, idx] of [
    [-0.95, 1.5, 0.0, 0],
    [0.95, -2.5, 1.8, 1],
    [-2.9, 6.2, 3.1, 2],
    [2.9, -0.8, 4.4, 3],
  ] as [number, number, number, number][]) {
    const walker = new BeanCharacter({
      armor: idx % 2 === 0 ? 'byzantineBlue' : 'enemyBrown',
      headgear: 'turban',
      expression: 'neutral',
      castShadow: false,
    });
    walker.root.position.set(wx, 0.14, wz);
    walker.chestPropGroup.add(createBookStackMesh(4, 300 + idx));
    mythGroup.add(walker.root);
    hallWalkers.push({ ch: walker, baseX: wx, baseZ: wz, phase });
  }

  // Cyan Architectural X-Ray Wireframe Shell (glows during dissolve t = 12.8..19.5s)
  const mythWireGroup = new THREE.Group();
  mythWireGroup.position.copy(mythGroup.position);
  scene.add(mythWireGroup);
  const mythWireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    wireframe: true,
    depthWrite: false,
  });
  const wireHall = new THREE.Mesh(new THREE.BoxGeometry(32.2, 14.6, 24.2, 8, 4, 6), mythWireMat);
  wireHall.position.y = 7.3;
  const wireDome = new THREE.Mesh(createPointedAbbasidDomeGeometry(5.65, 6.25, 20), mythWireMat);
  wireDome.position.set(0, 14.4, -1.0);
  mythWireGroup.add(wireHall, wireDome);

  // 2. HISTORICAL REALITY BELOW: Modest Palace Library + Historian Ekmeleddin Ihsanoglu + Risalah
  const realityGroup = new THREE.Group();
  realityGroup.position.set(0, plazaY, -1.8);
  scene.add(realityGroup);

  const modestPavilion = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.8, 5.2), towerMat);
  modestPavilion.position.set(0, 1.9, -3.4);
  addInkOutline(modestPavilion, 1.015);
  const modestDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.5, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1e130b, roughness: 0.9 })
  );
  modestDoor.position.set(0, 1.25, -0.78);
  const modestDoorTrim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.75, 0.14), goldMat);
  modestDoorTrim.position.set(0, 1.375, -0.82);
  const modestDome = new THREE.Mesh(
    createPointedAbbasidDomeGeometry(2.0, 2.9, 20),
    new THREE.MeshStandardMaterial({ color: 0x1ea3a8, roughness: 0.3 })
  );
  modestDome.position.set(0, 3.8, -3.4);
  addInkOutline(modestDome, 1.02);
  realityGroup.add(modestPavilion, modestDoorTrim, modestDoor, modestDome);

  const histTable = createTableWithLegs(2.6, 0.8, 1.25, woodMat);
  histTable.position.set(0, 0, 2.6);
  realityGroup.add(histTable);
  const fragScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(true), roughness: 0.86 })
  );
  fragScroll.rotation.x = -Math.PI / 2;
  fragScroll.position.set(0, 0.806, 2.6);
  realityGroup.add(fragScroll);

  // 3 Popping "?" mystery symbols above scarce historical sources (t = 14.2, 16.8, 19.4)
  const histQs: THREE.Group[] = [];
  for (const [qx, qs] of [
    [-0.85, 14.2],
    [0.0, 16.8],
    [0.85, 19.4],
  ]) {
    const q = createQuestionMarkMesh(0xfacc15);
    q.position.set(qx, 1.35, 2.6);
    q.scale.setScalar(0.75);
    realityGroup.add(q);
    histQs.push(q);
    void qs;
  }

  // Mini glowing cyan ghost-academy rising over the limited scroll for Ihsanoglu (t = 22..31s)
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    wireframe: true,
    depthWrite: false,
  });
  const ghostAcademy = new THREE.Group();
  ghostAcademy.position.set(0, 1.65, 2.6);
  const gBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.15), ghostMat);
  const gDome = new THREE.Mesh(createPointedAbbasidDomeGeometry(0.38, 0.48, 12), ghostMat);
  gDome.position.y = 0.45;
  ghostAcademy.add(gBox, gDome);
  realityGroup.add(ghostAcademy);

  const historian = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  historian.root.position.set(-1.9, 0, 2.6);
  historian.root.rotation.y = Math.PI * 0.45;
  historian.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  realityGroup.add(historian.root);

  // Hunain evidence station (t = 31..37s) with scroll + 3 popping cards
  const hunainHist = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunainHist.root.position.set(2.05, 0, 2.6);
  hunainHist.root.rotation.y = -Math.PI * 0.45;
  hunainHist.rightHandGroup.add(createQuillPenMesh());
  realityGroup.add(hunainHist.root);

  const evSpecs = [
    { num: '01', title: 'PENERJEMAH', sub: 'Nama ahli bahasa', accent: '#38BDF8', x: 1.5, start: 31.6 },
    { num: '02', title: 'PEMESAN', sub: 'Patron & pendana', accent: '#FACC15', x: 2.65, start: 33.2 },
    { num: '03', title: 'JUDUL BUKU', sub: 'Karya yang diminta', accent: '#4ADE80', x: 3.8, start: 34.8 },
  ];
  const evCards: THREE.Group[] = [];
  for (const es of evSpecs) {
    const cg = new THREE.Group();
    cg.position.set(es.x, 0.8, 3.6);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.18, 0.07), goldMat);
    fr.position.y = 0.62;
    addInkOutline(fr, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 1.08),
      new THREE.MeshBasicMaterial({ map: createStatusBoardTexture(es.num, es.title, es.sub, es.accent) })
    );
    face.position.set(0, 0.62, 0.04);
    cg.add(fr, face);
    realityGroup.add(cg);
    evCards.push(cg);
  }

  // 3. 18 DISTRIBUTED GOLDEN NETWORK BEACONS + ARCS ACROSS ALL 4 QUADRANTS OF BAGHDAD
  const networkBeacons: { ring: THREE.Mesh; pillar: THREE.Mesh }[] = [];
  const networkArcs: THREE.Mesh[] = [];
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 });

  const beaconCoords: [number, number][] = [];
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + 0.15;
    const rad = i % 2 === 0 ? 35.5 : 51.0;
    beaconCoords.push([rad * Math.cos(ang), rad * Math.sin(ang)]);
  }
  for (const [bx, bz] of beaconCoords) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.5, 10), goldMat);
    pillar.position.set(bx, 4.2, bz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.16, 8, 20), beaconMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 3.2, bz);
    scene.add(pillar, ring);
    networkBeacons.push({ ring, pillar });

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.8, 0),
      new THREE.Vector3(bx * 0.5, 11.5, bz * 0.5),
      new THREE.Vector3(bx, 4.8, bz),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.14, 6, false), arcMat);
    scene.add(tube);
    networkArcs.push(tube);
  }

  // 4. THREE LIVELY NEIGHBORHOOD VIGNETTES (Istana, Keluarga Berada, Dokter & Sarjana)
  const vignetteGroup = new THREE.Group();
  vignetteGroup.position.set(0, plazaY, 0);
  scene.add(vignetteGroup);

  // Vignette 1: Lingkungan Istana (0, +8.2)
  const istanaDesk = createTableWithLegs(2.2, 0.78, 1.1, woodMat);
  istanaDesk.position.set(0, 0, 8.2);
  vignetteGroup.add(istanaDesk);
  const istanaScroll = createScrollMesh(0.7, 0.08);
  istanaScroll.position.set(0, 0.85, 8.2);
  vignetteGroup.add(istanaScroll);
  const vCaliph = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking', castShadow: false });
  vCaliph.root.position.set(-1.3, 0, 8.2);
  vCaliph.root.rotation.y = Math.PI * 0.48;
  const vOfficial = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'focused', castShadow: false });
  vOfficial.root.position.set(1.3, 0, 8.2);
  vOfficial.root.rotation.y = -Math.PI * 0.48;
  vOfficial.chestPropGroup.add(createOpenBookMesh(0x8b261d));
  vignetteGroup.add(vCaliph.root, vOfficial.root);

  // Vignette 2: Keluarga Berada (-11.2, +4.5)
  const famDesk = createTableWithLegs(2.0, 0.78, 1.1, woodMat);
  famDesk.position.set(-11.2, 0, 4.5);
  vignetteGroup.add(famDesk);
  const coinCoffer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.36), goldMat);
  coinCoffer.position.set(-11.2, 0.91, 4.5);
  addInkOutline(coinCoffer, 1.04);
  vignetteGroup.add(coinCoffer);
  const vPatron = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'talking', castShadow: false });
  vPatron.root.position.set(-12.5, 0, 4.5);
  vPatron.root.rotation.y = Math.PI * 0.45;
  const vScribe = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused', castShadow: false });
  vScribe.root.position.set(-9.9, 0, 4.5);
  vScribe.root.rotation.y = -Math.PI * 0.45;
  vScribe.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  vignetteGroup.add(vPatron.root, vScribe.root);

  // Vignette 3: Dokter & Sarjana (+11.2, +4.5) holding open books debating
  const vDocs: BeanCharacter[] = [];
  for (const [dx, dz, ry, armor, col] of [
    [9.8, 4.8, 1.0, 'enemyGreen', 0x2f6343],
    [11.2, 3.4, 0.0, 'byzantineBlue', 0x8b261d],
    [12.6, 4.8, -1.0, 'peasantBrown', 0x1e4e79],
  ] as [number, number, number, 'enemyGreen' | 'byzantineBlue' | 'peasantBrown', number][]) {
    const ch = new BeanCharacter({ armor, headgear: 'turban', expression: 'talking', castShadow: false });
    ch.root.position.set(dx, 0, dz);
    ch.root.rotation.y = ry;
    ch.chestPropGroup.add(createOpenBookMesh(col));
    vignetteGroup.add(ch.root);
    vDocs.push(ch);
  }

  // 3 Comic Speech Bubbles over Baghdad Neighborhood Vignettes (42.2..51.3s)
  const ch4VigBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Dukungan', 'Istana!', '#B45309', 'left'), start: 42.1, end: 45.05, width: 1.85 },
    { sp: createSpeechBubbleSprite('Pesanan', 'keluarga berada', '#0369A1', 'left'), start: 45.1, end: 48.1, width: 1.9 },
    { sp: createSpeechBubbleSprite('Untuk dokter', '& sarjana!', '#15803D', 'center'), start: 48.15, end: 51.3, width: 1.9 },
  ];
  [
    [0.0, plazaY + 2.25, 8.2],
    [-11.2, plazaY + 2.25, 4.5],
    [11.2, plazaY + 2.35, 3.8],
  ].forEach(([bx, by, bz], idx) => {
    ch4VigBubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch4VigBubbles[idx].sp);
  });

  const update = (t: number) => {
    waterNormal.offset.set(t * 0.015, t * 0.01);

    // Lively interior crowd animations inside the Colossal Mythic Hall
    hallScribes.forEach(({ ch, phase }) => ch.setSitWrite(t, phase));
    hallReaders.forEach(({ ch, phase }) => ch.setHoldRead(t, phase));
    hallBrowsers.forEach(({ ch, phase }) => ch.setBrowseShelf(t, phase));
    hallWalkers.forEach(({ ch, baseX, baseZ, phase }) => {
      const zTravel = Math.sin(t * 0.7 + phase) * 2.6;
      ch.root.position.set(baseX, 0.14, baseZ + zTravel);
      ch.root.rotation.y = Math.cos(t * 0.7 + phase) >= 0 ? 0 : Math.PI;
      ch.setCarryWalk(t, phase, 4.4);
    });

    // X-ray dissolve of Mythic Mega-Library (t = 12.8..19.5s)
    const dissolve = THREE.MathUtils.smoothstep(t, 12.8, 19.5);
    mythWallMat.opacity = Math.max(0, 0.98 - dissolve * 1.15);
    mythWireMat.opacity = Math.sin(THREE.MathUtils.clamp((t - 12.8) / 6.7, 0, 1) * Math.PI) * 0.72;
    const shrink = 1 - THREE.MathUtils.smoothstep(t, 16.5, 20.0);
    mythGroup.visible = shrink > 0.02;
    mythWireGroup.visible = t >= 12.0 && t <= 20.5;
    if (shrink < 0.999) {
      mythGroup.position.y = plazaY + 0.02 + dissolve * 2.4;
      mythGroup.scale.setScalar(Math.max(0.01, shrink));
    }

    // Historical Reality appears ONLY as Mythic Mega-Library dissolves (t >= 12.8s)
    const realPop = springOut(t, 12.8, 0.85);
    realityGroup.visible = t >= 12.8 && realPop > 0.01;
    realityGroup.scale.setScalar(Math.max(0.01, realPop));

    // Historical Reality, ? badges, Ihsanoglu Ghost Hologram & Hunain Evidence Cards
    historian.setHoldRead(t, 0.3);
    hunainHist.setExplain(t, 0.5);
    histQs.forEach((q, idx) => {
      const start = [14.2, 16.8, 19.4][idx];
      const s = springOut(t, start, 0.4);
      q.visible = t >= 13.5 && t <= 22.0 && s > 0.02;
      q.scale.setScalar(Math.max(0.01, s * 0.75));
      q.rotation.y = t * 2.1 + idx;
    });
    const ghostPop = springOut(t, 22.2, 0.55) * (1 - THREE.MathUtils.smoothstep(t, 30.8, 32.0));
    ghostAcademy.visible = ghostPop > 0.02;
    ghostAcademy.scale.setScalar(Math.max(0.01, ghostPop));
    ghostAcademy.rotation.y = t * 0.85;
    ghostAcademy.position.y = 1.65 + Math.sin(t * 2.4) * 0.08;

    evCards.forEach((c, idx) => {
      const s = springOut(t, evSpecs[idx].start, 0.38);
      c.visible = t >= 30.5 && t <= 38.0 && s > 0.02;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    // Igniting 18 distributed Baghdad translation nodes + 3 lively neighborhood vignettes
    const netPop = THREE.MathUtils.smoothstep(t, 36.8, 40.5);
    networkBeacons.forEach(({ ring, pillar }, idx) => {
      const gate = THREE.MathUtils.clamp(netPop * 1.3 - idx * 0.03, 0, 1);
      ring.visible = pillar.visible = gate > 0.02;
      pillar.scale.set(1, Math.max(0.01, gate), 1);
      ring.scale.setScalar(gate * (1 + Math.sin(t * 4 + idx) * 0.15));
    });
    networkArcs.forEach((arc, idx) => {
      const gate = THREE.MathUtils.clamp(netPop * 1.3 - idx * 0.03, 0, 1);
      arc.visible = gate > 0.05;
    });

    vignetteGroup.visible = t >= 20.5;
    vCaliph.setHandOver(t, 0.2);
    vOfficial.setHoldRead(t, 0.7);
    vPatron.setHandOver(t, 0.4);
    vScribe.setHoldRead(t, 0.9);
    vDocs.forEach((d, idx) => d.setHoldRead(t, idx * 0.6));
    animateSpeechBubbles(ch4VigBubbles, t);

    // Tight sentence-synced camera choreography (13 beats across 51.3s, max 4.8s per beat!)
    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 3.2,
        transDur: 0,
        posStart: [0.0, 4.6, 22.0],
        posEnd: [0.0, 4.1, 13.0],
        lookStart: [0.0, 6.2, -5.0],
        lookEnd: [0.0, 5.8, -6.0],
      },
      {
        start: 3.2,
        end: 7.6,
        transDur: 0.75,
        posStart: [-6.5, 3.8, 9.5],
        posEnd: [5.5, 6.8, 7.5],
        lookStart: [0.0, 5.4, -8.5],
        lookEnd: [-1.0, 6.2, -8.5],
      },
      {
        start: 7.6,
        end: 10.6,
        transDur: 0.7,
        posStart: [0.6, 2.8, 7.2],
        posEnd: [-0.9, 2.6, 1.2],
        lookStart: [0.0, 2.0, -7.0],
        lookEnd: [0.0, 2.4, -9.5],
      },
      {
        start: 10.6,
        end: 13.4,
        transDur: 0.85,
        arcLiftY: 3.0,
        posStart: [-5.0, 11.5, 28.0],
        posEnd: [4.0, 11.5, 28.0],
        lookStart: [0.0, 4.5, -2.0],
        lookEnd: [0.0, 4.5, -2.0],
      },
      {
        start: 13.4,
        end: 17.6,
        transDur: 0.8,
        posStart: [-4.5, 6.4, 15.5],
        posEnd: [3.8, 5.6, 13.5],
        lookStart: [0.0, 3.2, -1.8],
        lookEnd: [0.0, 2.6, -1.0],
      },
      {
        start: 17.6,
        end: 21.8,
        transDur: 0.75,
        posStart: [0.0, 2.9, 8.0],
        posEnd: [-1.1, 2.6, 7.2],
        lookStart: [0.0, 1.7, 0.2],
        lookEnd: [0.0, 1.7, 0.2],
      },
      {
        start: 21.8,
        end: 27.0,
        transDur: 0.7,
        posStart: [-2.6, 2.35, 5.4],
        posEnd: [-0.8, 2.45, 5.2],
        lookStart: [-0.6, 1.65, 0.8],
        lookEnd: [0.0, 1.7, 0.8],
      },
      {
        start: 27.0,
        end: 31.2,
        transDur: 0.65,
        posStart: [1.6, 2.35, 4.8],
        posEnd: [0.2, 2.4, 4.8],
        lookStart: [-0.4, 1.65, 0.8],
        lookEnd: [-0.4, 1.65, 0.8],
      },
      {
        start: 31.2,
        end: 36.8,
        transDur: 0.7,
        posStart: [1.8, 2.35, 6.2],
        posEnd: [3.4, 2.35, 6.4],
        lookStart: [2.4, 1.5, 1.2],
        lookEnd: [2.6, 1.5, 1.4],
      },
      {
        start: 36.8,
        end: 42.2,
        transDur: 1.15,
        arcLiftY: 11.0,
        posStart: [0.0, 48.0, 88.0],
        posEnd: [4.5, 46.0, 84.0],
        lookStart: [0.0, 2.0, -4.0],
        lookEnd: [0.0, 2.0, -4.0],
      },
      {
        start: 42.2,
        end: 45.4,
        transDur: 0.85,
        arcLiftY: 2.0,
        posStart: [0.0, 3.6, 13.8],
        posEnd: [0.8, 3.2, 13.2],
        lookStart: [0.0, 1.2, 8.2],
        lookEnd: [0.0, 1.2, 8.2],
      },
      {
        start: 45.4,
        end: 48.4,
        transDur: 0.75,
        posStart: [-11.5, 3.1, 10.2],
        posEnd: [-10.8, 3.0, 10.0],
        lookStart: [-11.2, 1.15, 4.5],
        lookEnd: [-11.2, 1.15, 4.5],
      },
      {
        start: 48.4,
        end: 51.3,
        transDur: 0.75,
        posStart: [11.2, 3.2, 10.2],
        posEnd: [10.4, 3.1, 10.0],
        lookStart: [11.2, 1.25, 4.3],
        lookEnd: [11.2, 1.25, 4.3],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 5 — WORLD A (0..15.5s, abs 273.3..288.8s): 3 TRADITIONS INTO BAGHDAD
// ============================================================================
export function createThreeTraditionsMapWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b2239);
  scene.fog = new THREE.FogExp2(0x102d4a, 0.011);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x1e3a5f, 1.35));
  const sun = new THREE.DirectionalLight(0xffdfb0, 1.4);
  sun.position.set(14, 24, 12);
  scene.add(sun);

  const mapW = 48;
  const mapH = 27;
  const mapGeo = new THREE.PlaneGeometry(mapW, mapH, 48, 28);
  mapGeo.rotateX(-Math.PI / 2);
  const mapMesh = new THREE.Mesh(
    mapGeo,
    new THREE.MeshStandardMaterial({ map: getSatelliteMapTexture(), roughness: 0.86 })
  );
  scene.add(mapMesh);

  const toWorld = (u: number, v: number) => new THREE.Vector3((u - 0.5) * mapW, 0.14, (v - 0.5) * mapH);
  const baghdadPos = toWorld(0.618, 0.375);
  const origins = [
    { name: 'YUNANI', pos: toWorld(0.108, 0.538), color: 0x38bdf8 },
    { name: 'PERSIA', pos: toWorld(0.86, 0.33), color: 0xfacc15 },
    { name: 'INDIA', pos: toWorld(0.84, 0.74), color: 0xf97316 },
  ];

  const routeGroups: THREE.Mesh[][] = [];
  origins.forEach((orig) => {
    const curve = new THREE.CatmullRomCurve3([
      orig.pos.clone(),
      orig.pos.clone().lerp(baghdadPos, 0.5).add(new THREE.Vector3(0, 1.2, 0)),
      baghdadPos.clone(),
    ]);
    const dots: THREE.Mesh[] = [];
    for (let i = 0; i < 20; i++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshBasicMaterial({ color: orig.color })
      );
      dot.position.copy(curve.getPointAt(i / 19));
      addInkOutline(dot, 1.15);
      scene.add(dot);
      dots.push(dot);
    }
    routeGroups.push(dots);

    const pill = createMaharDistancePillSprite(orig.name, 'city');
    pill.position.set(orig.pos.x, 1.7, orig.pos.z - 0.5);
    scene.add(pill);
  });

  const baghdadPill = createMaharDistancePillSprite('BAGHDAD', 'km');
  baghdadPill.position.set(baghdadPos.x, 2.0, baghdadPos.z - 0.8);
  baghdadPill.scale.set(3.2, 0.95, 1);
  scene.add(baghdadPill);

  const arabPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.0),
    new THREE.MeshBasicMaterial({ map: createLanguageEmblemTexture('BAHASA ILMU', 'العربية', '#4ADE80') })
  );
  arabPlaque.position.set(baghdadPos.x, 2.6, baghdadPos.z + 2.2);
  scene.add(arabPlaque);

  const update = (t: number) => {
    const prog = THREE.MathUtils.clamp((t - 1.5) / 6.5, 0, 1);
    routeGroups.forEach((dots) => {
      dots.forEach((dot, idx) => {
        const pop = THREE.MathUtils.clamp((prog - (idx / 19) * 0.85) / 0.12, 0, 1);
        dot.visible = pop > 0.02;
        dot.scale.setScalar(0.4 + pop * 0.6);
      });
    });

    const pPop = springOut(t, 8.2, 0.55);
    arabPlaque.visible = pPop > 0.02;
    arabPlaque.scale.setScalar(Math.max(0.01, pPop));
    arabPlaque.position.y = 2.6 + Math.sin(t * 2.5) * 0.1;

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.0,
        transDur: 0,
        posStart: [0.5, 21.0, 23.0],
        posEnd: [3.0, 22.0, 24.5],
        lookStart: [0.0, 0.2, 0.5],
        lookEnd: [2.2, 0.2, 1.2],
      },
      {
        start: 4.0,
        end: 8.0,
        transDur: 0.75,
        posStart: [6.0, 23.5, 25.0],
        posEnd: [3.2, 23.5, 25.0],
        lookStart: [3.2, 0.2, 1.5],
        lookEnd: [2.5, 0.2, 1.5],
      },
      {
        start: 8.0,
        end: 11.8,
        transDur: 0.9,
        arcLiftY: 1.8,
        posStart: [baghdadPos.x + 1.5, 13.5, baghdadPos.z + 17.5],
        posEnd: [baghdadPos.x - 0.8, 13.5, baghdadPos.z + 17.5],
        lookStart: [baghdadPos.x, 1.3, baghdadPos.z + 1.0],
        lookEnd: [baghdadPos.x, 1.3, baghdadPos.z + 1.0],
      },
      {
        start: 11.8,
        end: 15.5,
        transDur: 0.75,
        posStart: [baghdadPos.x - 2.2, 11.5, baghdadPos.z + 14.5],
        posEnd: [baghdadPos.x + 1.2, 11.8, baghdadPos.z + 15.0],
        lookStart: [baghdadPos.x, 1.5, baghdadPos.z + 0.8],
        lookEnd: [baghdadPos.x, 1.5, baghdadPos.z + 0.8],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 5 — WORLD B (15.5..36.5s, abs 288.8..309.8s): KNOWLEDGE RIPPLE HALL
// ============================================================================
export function createKnowledgeRippleWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.32));
  const sun = new THREE.DirectionalLight(0xffd296, 1.45);
  sun.position.set(0, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 30,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-13.5, -4.5, 4.5, 13.5],
    windowXs: [-9.0, 0.0, 9.0],
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3),
    roughness: 0.82,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(3, 3),
    roughness: 0.85,
  });

  // Bay 1 (x = -8.5): 1 Arabic Book Radiating Golden Rings to 4 Scholars
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 1.0, 18), towerMat);
  ped.position.set(-8.5, 0.5, 0);
  addInkOutline(ped, 1.03);
  scene.add(ped);
  const beaconBook = createBookMesh(0.75, 0.18, 0.56, 0x2f6343, true);
  beaconBook.position.set(-8.5, 1.48, 0);
  scene.add(beaconBook);

  const rippleRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.7, 36),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.set(-8.5, 0.05, 0);
  scene.add(rippleRing);

  const readers4: BeanCharacter[] = [];
  for (const [rx, rz, ry] of [
    [-10.6, 0.6, 1.2],
    [-6.4, 0.6, -1.2],
    [-10.2, -1.5, 0.6],
    [-6.8, -1.5, -0.6],
  ]) {
    const ch = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
    ch.root.position.set(rx, 0, rz);
    ch.root.rotation.y = ry;
    ch.chestPropGroup.add(createOpenBookMesh(0x2f6343));
    scene.add(ch.root);
    readers4.push(ch);
  }

  // Bay 2 (x = 0.0): Teaching, Comparing 2 Codices & Writing Commentary (1-by-1 Simulation)
  const midDesk = createTableWithLegs(4.4, 0.8, 1.3, woodMat);
  midDesk.position.set(0, 0, 0);
  scene.add(midDesk);
  const c1 = createBookMesh(0.55, 0.12, 0.42, 0x1e4e79, true);
  c1.position.set(-0.35, 0.87, 0);
  const c2 = createBookMesh(0.55, 0.12, 0.42, 0x8b261d, true);
  c2.position.set(0.35, 0.87, 0);
  const c3 = createBookMesh(0.55, 0.12, 0.42, 0x2f6343, true);
  c3.position.set(1.55, 0.87, 0);
  scene.add(c1, c2, c3);

  const teacherM = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking' });
  teacherM.root.position.set(-1.95, 0, -1.25);
  teacherM.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  const studentM = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused', castShadow: false });
  studentM.root.position.set(-1.95, 0, 1.05);
  studentM.root.rotation.y = Math.PI;
  studentM.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  const comparerM = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'focused', castShadow: false });
  comparerM.root.position.set(0.0, 0, -1.35);
  const writerM = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  writerM.root.position.set(1.65, 0, -1.35);
  writerM.rightHandGroup.add(createQuillPenMesh());
  scene.add(teacherM.root, studentM.root, comparerM.root, writerM.root);

  const ch5BBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Bisa', 'mengajarkannya!', '#15803D', 'center'), start: 8.8, end: 10.75, width: 1.85 },
    { sp: createSpeechBubbleSprite('Membandingkan', 'karya lain', '#0369A1', 'center'), start: 10.8, end: 12.75, width: 1.9 },
    { sp: createSpeechBubbleSprite('Menulis', 'tanggapan sendiri!', '#B45309', 'center'), start: 12.8, end: 15.2, width: 1.9 },
  ];
  [
    [-1.95, 2.22, -1.15],
    [0.0, 2.22, -1.25],
    [1.65, 2.22, -1.25],
  ].forEach(([bx, by, bz], idx) => {
    ch5BBubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch5BBubbles[idx].sp);
  });

  // Bay 3 (x = +8.5): Book Traveling Past Patron Across Timeline Bridge
  const bridgePlank = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 1.8), towerMat);
  bridgePlank.position.set(8.5, 0.6, 0);
  addInkOutline(bridgePlank, 1.02);
  scene.add(bridgePlank);

  const patron3 = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'neutral' });
  patron3.root.position.set(6.5, 0, -1.35);
  scene.add(patron3.root);

  const travelingBook = createBookMesh(0.8, 0.2, 0.6, 0xf59e0b, true);
  travelingBook.position.set(6.5, 1.3, 0);
  scene.add(travelingBook);

  const futureReader = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'talking' });
  futureReader.root.position.set(10.6, 0, -1.2);
  futureReader.root.rotation.y = -0.35;
  futureReader.chestPropGroup.add(createOpenBookMesh(0xf59e0b));
  scene.add(futureReader.root);

  const update = (t: number) => {
    beaconBook.rotation.y = t * 0.9;
    const ringPhase = (t * 0.8) % 1;
    rippleRing.scale.setScalar(0.8 + ringPhase * 2.1);
    (rippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - ringPhase) * 0.75;
    readers4.forEach((r, i) => r.setHoldRead(t, i * 0.5));

    teacherM.setExplain(t, 0.2);
    studentM.setHoldRead(t, 0.5);
    comparerM.setInspectLean(t, 0.4);
    writerM.setSitWrite(t, 0.8);
    animateSpeechBubbles(ch5BBubbles, t);

    const travelU = THREE.MathUtils.smoothstep(t, 15.5, 20.5);
    travelingBook.position.x = THREE.MathUtils.lerp(6.5, 10.2, travelU);
    travelingBook.position.y = 1.3 + Math.sin(travelU * Math.PI) * 0.7;
    travelingBook.rotation.y = t * 1.4;
    patron3.setPoint(t, 1, 0.3);
    futureReader.setHoldRead(t, 0.5);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.5,
        transDur: 0,
        posStart: [-8.5, 2.8, 5.4],
        posEnd: [-7.8, 2.5, 4.6],
        lookStart: [-8.5, 1.25, -0.2],
        lookEnd: [-8.5, 1.25, -0.2],
      },
      {
        start: 4.5,
        end: 8.8,
        transDur: 0.65,
        posStart: [-7.4, 2.35, 4.3],
        posEnd: [-9.2, 2.45, 4.9],
        lookStart: [-8.5, 1.25, -0.2],
        lookEnd: [-8.5, 1.25, -0.2],
      },
      {
        start: 8.8,
        end: 10.8,
        transDur: 0.6,
        posStart: [-2.0, 2.25, 4.1],
        posEnd: [-1.7, 2.2, 3.8],
        lookStart: [-1.95, 1.35, -0.2],
        lookEnd: [-1.95, 1.35, -0.2],
      },
      {
        start: 10.8,
        end: 12.8,
        transDur: 0.5,
        posStart: [0.0, 2.2, 3.8],
        posEnd: [0.25, 2.2, 3.8],
        lookStart: [0.0, 1.35, -0.3],
        lookEnd: [0.0, 1.35, -0.3],
      },
      {
        start: 12.8,
        end: 15.2,
        transDur: 0.5,
        posStart: [1.65, 2.2, 3.8],
        posEnd: [1.45, 2.25, 4.0],
        lookStart: [1.65, 1.35, -0.3],
        lookEnd: [1.65, 1.35, -0.3],
      },
      {
        start: 15.2,
        end: 21.0,
        transDur: 0.85,
        posStart: [7.6, 2.55, 5.0],
        posEnd: [9.5, 2.55, 5.0],
        lookStart: [8.0, 1.25, -0.2],
        lookEnd: [9.2, 1.25, -0.2],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 5 — WORLD C (36.5..53s, abs 309.8..326.3s): 3 CRITICAL DECISIONS
// ============================================================================
export function createThreeDecisionsWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.015);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 260);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.32));
  const sun = new THREE.DirectionalLight(0xffd296, 1.45);
  sun.position.set(-4, 12, 8);
  sun.castShadow = true;
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 18,
    depth: 12,
    wallZ: -3.6,
    columnXs: [-6.5, 6.5],
    windowXs: [-3.5, 3.5],
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3),
    roughness: 0.82,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  const shelfL5 = createBookshelf(3.4, woodMat, 501, false);
  shelfL5.group.position.set(-4.8, 0, -2.9);
  const shelfR5 = createBookshelf(3.4, woodMat, 502, false);
  shelfR5.group.position.set(4.8, 0, -2.9);
  const listBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.2),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  listBoard.position.set(0, 2.25, -3.45);
  addEdgeLines(listBoard, 30);
  scene.add(shelfL5.group, shelfR5.group, listBoard);

  const desk = createTableWithLegs(5.2, 0.8, 1.4, woodMat);
  desk.position.set(0, 0, 0);
  scene.add(desk);

  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'confused' });
  hunain.root.position.set(0, 0, -1.35);
  hunain.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunain.root);

  const galenBook = createBookMesh(0.75, 0.18, 0.56, 0x991b1b, true);
  galenBook.position.set(0, 0.9, -0.35);
  scene.add(galenBook);

  const decSpecs = [
    { num: '01', title: 'DI MANA?', sub: 'Cari salinannya', accent: '#38BDF8', x: -1.7, start: 8.8 },
    { num: '02', title: 'KURANG?', sub: 'Bagian mana hilang', accent: '#EF4444', x: 0.0, start: 10.6 },
    { num: '03', title: 'PERIKSA?', sub: 'Cek terjemahan lama', accent: '#F59E0B', x: 1.7, start: 12.2 },
  ];
  const decCards: THREE.Group[] = [];
  for (const ds of decSpecs) {
    const cg = new THREE.Group();
    cg.position.set(ds.x, 0.8, 0.35);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.28, 0.08), goldMat);
    frame.position.y = 0.68;
    addInkOutline(frame, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 1.18),
      new THREE.MeshBasicMaterial({ map: createStatusBoardTexture(ds.num, ds.title, ds.sub, ds.accent) })
    );
    face.position.set(0, 0.68, 0.045);
    cg.add(frame, face);
    scene.add(cg);
    decCards.push(cg);
  }

  // 2 helper actors beside cards (Searcher left, Revisor right) + 3 speech bubbles
  const decSearcher = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'confused', castShadow: false });
  decSearcher.root.position.set(-1.7, 0, -1.35);
  decSearcher.chestPropGroup.add(createScrollMesh(0.4, 0.055));
  const decRevisor = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused', castShadow: false });
  decRevisor.root.position.set(1.7, 0, -1.35);
  decRevisor.chestPropGroup.add(createOpenBookMesh(0xb45309));
  scene.add(decSearcher.root, decRevisor.root);

  const ch5CBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Di mana mencari', 'salinannya?', '#0369A1', 'center'), start: 8.6, end: 10.5, width: 1.8 },
    { sp: createSpeechBubbleSprite('Bagian mana', 'masih kurang?', '#B91C1C', 'center'), start: 10.55, end: 12.25, width: 1.8 },
    { sp: createSpeechBubbleSprite('Apa yang perlu', 'diperiksa lagi?', '#B45309', 'center'), start: 12.3, end: 15.8, width: 1.85 },
  ];
  [
    [-1.7, 2.28, -1.2],
    [0.0, 2.28, -1.2],
    [1.7, 2.28, -1.2],
  ].forEach(([bx, by, bz], idx) => {
    ch5CBubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch5CBubbles[idx].sp);
  });

  const update = (t: number) => {
    if (t < 8.5) hunain.setInspectLean(t, 0.25);
    else hunain.setPoint(t, 1, 0.3);
    decSearcher.setBrowseShelf(t, 0.2);
    decRevisor.setHoldRead(t, 0.6);
    animateSpeechBubbles(ch5CBubbles, t);

    decCards.forEach((c, idx) => {
      const s = springOut(t, decSpecs[idx].start, 0.35);
      c.visible = s > 0.01;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.2,
        transDur: 0,
        posStart: [0.0, 2.5, 4.7],
        posEnd: [0.7, 2.35, 4.1],
        lookStart: [0.0, 1.45, -0.6],
        lookEnd: [0.0, 1.4, -0.5],
      },
      {
        start: 4.2,
        end: 8.5,
        transDur: 0.65,
        posStart: [-0.8, 2.1, 3.3],
        posEnd: [0.6, 2.05, 3.1],
        lookStart: [0.0, 1.25, -0.3],
        lookEnd: [0.0, 1.2, -0.3],
      },
      {
        start: 8.5,
        end: 10.5,
        transDur: 0.55,
        posStart: [-1.7, 2.0, 3.4],
        posEnd: [-1.5, 2.0, 3.4],
        lookStart: [-1.7, 1.55, -0.4],
        lookEnd: [-1.7, 1.55, -0.4],
      },
      {
        start: 10.5,
        end: 12.2,
        transDur: 0.5,
        posStart: [0.0, 2.0, 3.4],
        posEnd: [0.2, 2.0, 3.4],
        lookStart: [0.0, 1.55, -0.4],
        lookEnd: [0.0, 1.55, -0.4],
      },
      {
        start: 12.2,
        end: 16.5,
        transDur: 0.55,
        posStart: [1.5, 2.15, 3.9],
        posEnd: [0.0, 2.25, 4.4],
        lookStart: [1.1, 1.55, -0.3],
        lookEnd: [0.0, 1.5, -0.2],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 6 — WORLD A (0..37s, abs 326.3..363.3s): LEDGER & 4-ERA BRIDGE
// ============================================================================
export function createLedgerAndBridgeWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.32));
  const sun = new THREE.DirectionalLight(0xffd296, 1.45);
  sun.position.set(4, 13, 8);
  sun.castShadow = true;
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 26,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-11.5, -0.4, 11.5],
    windowXs: [-6.5, 6.5],
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3),
    roughness: 0.82,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  // Bay 1 (x = -6.0): Sorted Book Ledger (Green / Amber / Red Stacks)
  const desk1 = createTableWithLegs(5.0, 0.8, 1.5, woodMat);
  desk1.position.set(-6.0, 0, 0);
  scene.add(desk1);
  const ledgerS = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.0),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  ledgerS.rotation.x = -Math.PI / 2;
  ledgerS.position.set(-6.0, 0.806, -0.2);
  scene.add(ledgerS);

  const hunainL = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  hunainL.root.position.set(-6.0, 0, -1.35);
  hunainL.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunainL.root);

  const ledgerWalkers: BeanCharacter[] = [];
  for (const [lx, lz, ry, col] of [
    [-9.2, 0.4, 0.9, 0x2f6343],
    [-2.8, 0.5, -0.9, 0xb45309],
  ] as [number, number, number, number][]) {
    const sc = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused', castShadow: false });
    sc.root.position.set(lx, 0, lz);
    sc.root.rotation.y = ry;
    sc.chestPropGroup.add(createOpenBookMesh(col));
    scene.add(sc.root);
    ledgerWalkers.push(sc);
  }

  const stackCols = [
    { x: -7.7, col: 0x2f6343, count: 4, start: 2.2 },
    { x: -6.0, col: 0xb45309, count: 3, start: 4.5 },
    { x: -4.3, col: 0x991b1b, count: 2, start: 6.5 },
  ];
  const ledgerBooks: { mesh: THREE.Group; start: number }[] = [];
  for (const sc of stackCols) {
    for (let i = 0; i < sc.count; i++) {
      const bk = createBookMesh(0.62, 0.14, 0.46, sc.col, true);
      bk.position.set(sc.x, 0.87 + i * 0.15, 0.35);
      scene.add(bk);
      ledgerBooks.push({ mesh: bk, start: sc.start + i * 0.25 });
    }
  }

  // Bay 2 (x = +6.0): Cross-Era Collaboration Stage (4 Characters Around 1 Shared Codex!)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 1.05, 18), woodMat);
  ped.position.set(6.0, 0.525, 0);
  addInkOutline(ped, 1.03);
  scene.add(ped);
  const sharedCodex = createBookMesh(0.82, 0.2, 0.62, 0x991b1b, true);
  sharedCodex.position.set(6.0, 1.55, 0);
  scene.add(sharedCodex);

  const actors = [
    { armor: 'byzantineBlue' as const, headgear: 'hairCap' as const, x: 3.7, z: 0.4, ry: 1.2, prop: 'scroll' as const }, // Roman Galen
    { armor: 'byzantineBlue' as const, headgear: 'turban' as const, x: 4.9, z: -1.7, ry: 0.5, prop: 'book' as const }, // Christian Hunain
    { armor: 'enemyBrown' as const, headgear: 'turban' as const, x: 7.1, z: -1.7, ry: -0.5, prop: 'coins' as const }, // Abbasid Patron
    { armor: 'enemyGreen' as const, headgear: 'turban' as const, x: 8.3, z: 0.4, ry: -1.2, prop: 'book' as const }, // Syriac/Arab Reader
  ].map((a) => {
    const ch = new BeanCharacter({ armor: a.armor, headgear: a.headgear, expression: 'talking' });
    ch.root.position.set(a.x, 0, a.z);
    ch.root.rotation.y = a.ry;
    if (a.prop === 'scroll') {
      ch.chestPropGroup.add(createScrollMesh(0.42, 0.055));
    } else if (a.prop === 'coins') {
      const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 12), goldMat);
      addInkOutline(pouch, 1.05);
      ch.chestPropGroup.add(pouch);
    } else {
      ch.chestPropGroup.add(createOpenBookMesh(a.armor === 'enemyGreen' ? 0x2f6343 : 0x1e4e79));
    }
    scene.add(ch.root);
    return ch;
  });

  // Glowing golden light arcs uniting all 4 eras (anchored at chest/hand height)
  const bridgeArcs: THREE.Mesh[] = [];
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.82 });
  for (const ch of actors) {
    const cx = ch.root.position.x;
    const cz = ch.root.position.z;
    const dir = new THREE.Vector2(6.0 - cx, -cz).normalize();
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + dir.x * 0.35, 0.85, cz + dir.y * 0.35),
      new THREE.Vector3((cx + 6.0) * 0.5, 1.95, cz * 0.5),
      new THREE.Vector3(6.0, 1.48, 0),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.036, 8, false), arcMat);
    scene.add(tube);
    bridgeArcs.push(tube);
  }

  const ch6ABubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Siap langsung', 'dikerjakan!', '#15803D', 'left'), start: 2.3, end: 4.05, width: 1.95 },
    { sp: createSpeechBubbleSprite('Ada yang harus', 'direvisi!', '#B45309', 'center'), start: 4.1, end: 6.25, width: 2.05 },
    { sp: createSpeechBubbleSprite('Masih terus', 'dicari...', '#B91C1C', 'right'), start: 6.3, end: 8.2, width: 1.95 },
    { sp: createSpeechBubbleSprite('Karya dokter', 'Romawi (Galen)', '#0369A1', 'left'), start: 19.0, end: 22.9, width: 1.85 },
    { sp: createSpeechBubbleSprite('Patron', 'membiayai!', '#B45309', 'center'), start: 23.1, end: 26.1, width: 1.75 },
    { sp: createSpeechBubbleSprite('Dibaca Suryani', '& Arab', '#15803D', 'right'), start: 26.3, end: 29.8, width: 1.85 },
  ];
  [
    [-7.7, 2.22, 0.25],
    [-6.0, 2.22, -0.65],
    [-4.3, 2.22, 0.25],
    [4.2, 2.28, -0.4],
    [7.1, 2.28, -1.6],
    [8.0, 2.28, 0.3],
  ].forEach(([bx, by, bz], idx) => {
    ch6ABubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch6ABubbles[idx].sp);
  });

  const update = (t: number) => {
    hunainL.setSitWrite(t, 0.3);
    ledgerWalkers.forEach((lw, idx) => lw.setHoldRead(t, idx * 0.7));
    animateSpeechBubbles(ch6ABubbles, t);
    ledgerBooks.forEach(({ mesh, start }) => {
      const s = springOut(t, start, 0.35);
      mesh.visible = s > 0.01;
      mesh.scale.setScalar(Math.max(0.001, s));
    });

    sharedCodex.rotation.y = t * 0.85;
    sharedCodex.position.y = 1.55 + Math.sin(t * 2.5) * 0.08;
    actors[0].setHoldRead(t, 0.2);
    actors[1].setExplain(t, 0.5);
    actors[2].setHandOver(t, 0.8);
    actors[3].setHoldRead(t, 1.1);
    const arcPop = THREE.MathUtils.smoothstep(t, 16.0, 21.0);
    bridgeArcs.forEach((a) => (a.visible = arcPop > 0.05));

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.2,
        transDur: 0,
        posStart: [-6.0, 2.45, 4.7],
        posEnd: [-7.2, 2.15, 3.6],
        lookStart: [-6.0, 1.25, -0.1],
        lookEnd: [-7.3, 1.15, 0.15],
      },
      {
        start: 4.2,
        end: 8.2,
        transDur: 0.6,
        posStart: [-6.1, 2.15, 3.5],
        posEnd: [-4.4, 2.15, 3.6],
        lookStart: [-6.0, 1.15, 0.15],
        lookEnd: [-4.3, 1.15, 0.15],
      },
      {
        start: 8.2,
        end: 14.0,
        transDur: 0.7,
        posStart: [-4.8, 2.35, 4.6],
        posEnd: [-6.4, 2.55, 5.2],
        lookStart: [-5.6, 1.25, -0.1],
        lookEnd: [-6.0, 1.25, -0.1],
      },
      {
        start: 14.0,
        end: 18.8,
        transDur: 0.9,
        posStart: [5.0, 2.45, 5.4],
        posEnd: [6.0, 2.5, 5.6],
        lookStart: [6.0, 1.25, -0.3],
        lookEnd: [6.0, 1.25, -0.3],
      },
      {
        start: 18.8,
        end: 23.0,
        transDur: 0.65,
        posStart: [3.2, 2.1, 3.3],
        posEnd: [4.6, 2.1, 3.1],
        lookStart: [4.2, 1.35, -0.6],
        lookEnd: [4.9, 1.35, -1.2],
      },
      {
        start: 23.0,
        end: 26.2,
        transDur: 0.6,
        posStart: [7.6, 2.15, 2.8],
        posEnd: [7.0, 2.15, 3.2],
        lookStart: [7.0, 1.35, -1.3],
        lookEnd: [6.8, 1.35, -1.2],
      },
      {
        start: 26.2,
        end: 30.0,
        transDur: 0.6,
        posStart: [8.4, 2.1, 3.4],
        posEnd: [6.5, 2.45, 5.0],
        lookStart: [7.6, 1.35, -0.1],
        lookEnd: [6.0, 1.4, -0.2],
      },
      {
        start: 30.0,
        end: 37.0,
        transDur: 0.75,
        posStart: [5.5, 2.6, 5.8],
        posEnd: [6.5, 2.6, 5.8],
        lookStart: [6.0, 1.4, -0.2],
        lookEnd: [6.0, 1.4, -0.2],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 6 — WORLD B (37..57.7s, abs 363.3..384s): FINALE — ONE BOOK TO REMEMBER
// ============================================================================
export function createFinaleOneBookWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.32));
  const sun = new THREE.DirectionalLight(0xffd296, 1.48);
  sun.position.set(-4, 12, 8);
  sun.castShadow = true;
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 24,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-9.5, -0.4, 9.5],
    windowXs: [-6.4, 2.6, 7.6],
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#724724', 'rgba(35, 18, 8, 0.6)', 2, 3),
    roughness: 0.82,
  });

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 4.6),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.01, -0.2);
  scene.add(rug);

  // 4 Monumental Floor-to-Ceiling Bookcases Packed Full Across Back Wall!
  for (const [sx, seed] of [
    [-7.8, 901],
    [-2.7, 902],
    [2.7, 903],
    [7.8, 904],
  ]) {
    const tall = createTallCeilingShelf(4.8, 7.2, woodMat, seed);
    tall.position.set(sx, 0, -3.25);
    scene.add(tall);
  }

  // 6 Background Busy Scholars Reading Open Books & Browsing Packed Shelves
  const bgReaders: BeanCharacter[] = [];
  const bgBrowsers: BeanCharacter[] = [];
  for (const [bx, bz, ry, isBrowse, idx] of [
    [-7.4, -2.0, Math.PI, true, 0],
    [-5.8, -1.6, 0.35, false, 1],
    [-2.4, -1.9, Math.PI, true, 2],
    [2.6, -1.8, Math.PI, true, 3],
    [5.8, -1.6, -0.35, false, 4],
    [7.4, -1.9, 0.2, false, 5],
  ] as [number, number, number, boolean, number][]) {
    const ch = new BeanCharacter({
      armor: idx % 2 === 0 ? 'enemyGreen' : 'enemyBrown',
      headgear: 'turban',
      expression: 'focused',
      castShadow: false,
    });
    ch.root.position.set(bx, 0, bz);
    ch.root.rotation.y = ry;
    scene.add(ch.root);
    if (isBrowse) {
      bgBrowsers.push(ch);
    } else {
      ch.chestPropGroup.add(createOpenBookMesh(idx % 2 === 0 ? 0x2f6343 : 0x1e4e79));
      bgReaders.push(ch);
    }
  }

  // One Glowing Red-Gold Hero Book Resting on Central Showcase Pedestal
  const heroPedestal = createTableWithLegs(1.8, 0.9, 1.0, woodMat);
  heroPedestal.position.set(0, 0, -2.1);
  scene.add(heroPedestal);
  const heroBook = createBookMesh(0.68, 0.18, 0.52, 0x991b1b, true);
  heroBook.position.set(0, 1.28, -2.1);
  scene.add(heroBook);

  // 3 Living Vignettes Lined Up Cleanly in Front of Shelves + Unseen Future Reader
  const searcher = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'confused' });
  searcher.root.position.set(-4.2, 0, -0.4);
  searcher.chestPropGroup.add(createScrollMesh(0.42, 0.055));
  scene.add(searcher.root);

  const checkDesk = createTableWithLegs(2.1, 0.8, 1.2, woodMat);
  checkDesk.position.set(0, 0, 0.4);
  scene.add(checkDesk);
  const checkScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.0),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  checkScroll.rotation.x = -Math.PI / 2;
  checkScroll.position.set(0, 0.806, 0.4);
  scene.add(checkScroll);
  const checker = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  checker.root.position.set(0, 0, -0.75);
  checker.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  scene.add(checker.root);

  const writeDesk = createTableWithLegs(2.1, 0.8, 1.2, woodMat);
  writeDesk.position.set(4.2, 0, 0.4);
  scene.add(writeDesk);
  const writeStool = createWoodenStool(woodMat, 0.42);
  writeStool.position.set(4.2, 0, -0.75);
  scene.add(writeStool);
  const lamp = createOilLamp(99);
  lamp.group.position.set(4.95, 0.8, 0.1);
  scene.add(lamp.group);
  const hunainEnd = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  hunainEnd.root.position.set(4.2, -0.02, -0.75);
  hunainEnd.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunainEnd.root);

  const futureKid = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'talking', castShadow: false });
  futureKid.root.position.set(5.8, 0, 0.8);
  futureKid.root.rotation.y = -0.8;
  futureKid.chestPropGroup.add(createOpenBookMesh(0x991b1b));
  scene.add(futureKid.root);

  const ch6BBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Seseorang harus', 'mencarinya...', '#15803D', 'center'), start: 7.6, end: 10.9, width: 1.85 },
    { sp: createSpeechBubbleSprite('Memeriksa', 'bacaannya!', '#B45309', 'center'), start: 11.1, end: 14.4, width: 1.8 },
    { sp: createSpeechBubbleSprite('Memilih kata', 'yang tepat!', '#0369A1', 'center'), start: 14.6, end: 17.4, width: 1.85 },
  ];
  [
    [-4.2, 2.18, -0.4],
    [0.0, 2.15, -0.75],
    [4.2, 2.18, -0.75],
  ].forEach(([bx, by, bz], idx) => {
    ch6BBubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch6BBubbles[idx].sp);
  });

  const update = (t: number) => {
    lamp.update(t);
    heroBook.rotation.y = t * 0.85;
    heroBook.position.y = 1.28 + Math.sin(t * 2.4) * 0.08;

    bgReaders.forEach((b, idx) => b.setHoldRead(t, idx * 0.6));
    bgBrowsers.forEach((b, idx) => b.setBrowseShelf(t, idx * 0.5));
    searcher.setWalkLook(t, Math.sin(t * 2.2) * 0.3, 0, 4.0);
    checker.setHoldRead(t, 0.4);
    hunainEnd.setSitWrite(t, 0.6);
    futureKid.setHoldRead(t, 0.9);
    animateSpeechBubbles(ch6BBubbles, t);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.5,
        transDur: 0,
        posStart: [-2.0, 3.0, 6.8],
        posEnd: [1.8, 3.2, 6.6],
        lookStart: [0.0, 2.2, -2.5],
        lookEnd: [0.0, 2.1, -2.5],
      },
      {
        start: 4.5,
        end: 7.5,
        transDur: 0.75,
        posStart: [-0.4, 1.9, 1.2],
        posEnd: [0.4, 1.9, 1.2],
        lookStart: [0.0, 1.35, -2.1],
        lookEnd: [0.0, 1.35, -2.1],
      },
      {
        start: 7.5,
        end: 11.0,
        transDur: 0.7,
        posStart: [-4.5, 2.0, 3.4],
        posEnd: [-3.4, 2.0, 3.2],
        lookStart: [-4.2, 1.25, -0.4],
        lookEnd: [-3.8, 1.25, -0.4],
      },
      {
        start: 11.0,
        end: 14.5,
        transDur: 0.7,
        posStart: [-0.8, 2.0, 3.4],
        posEnd: [0.8, 2.0, 3.4],
        lookStart: [0.0, 1.2, 0.0],
        lookEnd: [0.2, 1.2, 0.0],
      },
      {
        start: 14.5,
        end: 17.5,
        transDur: 0.7,
        posStart: [3.6, 2.0, 3.6],
        posEnd: [5.4, 2.1, 3.8],
        lookStart: [4.2, 1.2, 0.0],
        lookEnd: [5.2, 1.25, 0.2],
      },
      {
        start: 17.5,
        end: 20.7,
        transDur: 0.9,
        arcLiftY: 0.4,
        posStart: [0.0, 3.1, 8.2],
        posEnd: [1.0, 3.2, 8.4],
        lookStart: [0.0, 1.75, -1.6],
        lookEnd: [0.0, 1.75, -1.6],
      },
    ]);
  };

  return { scene, camera, update };
}
