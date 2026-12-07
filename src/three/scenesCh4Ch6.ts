import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import { createSandstoneBrickTexture, createWoodPlankTexture } from './textures';
import {
  createCarpetTexture,
  createLanguageEmblemTexture,
  createMaharDistancePillSprite,
  createScrollTextTexture,
  createStatusBoardTexture,
  getSatelliteMapTexture,
} from './extraTextures';
import {
  SceneController,
  addSkyDome,
  applyFastBeatCamera,
  buildAbbasidHallRoom,
  buildRoundCityBaghdadBase,
  createBookMesh,
  createBookshelf,
  createOilLamp,
  createPointedAbbasidDomeGeometry,
  createQuestionMarkMesh,
  createTableWithLegs,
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
    translators[0].setExplain(t, 0.2);
    translators[1].setSitWrite(t, 0.7);
    translators[2].setTalk(t, 1.2);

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
        end: 6.2,
        transDur: 0,
        posStart: [-7.5, 2.35, 4.4],
        posEnd: [-1.5, 2.45, 5.2],
        lookStart: [-5.2, 1.5, -0.2],
        lookEnd: [-1.2, 1.6, -0.2],
      },
      {
        start: 6.2,
        end: 11.2,
        transDur: 0.85,
        posStart: [2.2, 2.55, 6.0],
        posEnd: [6.5, 2.55, 5.4],
        lookStart: [2.2, 1.5, -0.2],
        lookEnd: [6.2, 1.45, -0.2],
      },
      {
        start: 11.2,
        end: 23.0,
        transDur: 1.0,
        arcLiftY: 0.6,
        posStart: [0.0, 3.6, 11.4],
        posEnd: [1.4, 3.6, 11.4],
        lookStart: [0.0, 1.75, -0.4],
        lookEnd: [0.0, 1.75, -0.4],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 4 — WORLD B (23..74.3s, abs 222..273.3s):
// MYTH MEGA-LIBRARY -> X-RAY DISSOLVE -> IHSANOGLU & ROUND CITY NETWORK
// ============================================================================
export function createMythVsRealityBaghdadWorld(): SceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 700);

  const { waterNormal, plazaY, towerMat, goldMat, woodMat } = buildRoundCityBaghdadBase(scene, {
    oasisInnerRadius: 15.2,
    palmCount: 230,
  });

  // 1. MYTHIC MEGA-LIBRARY STRUCTURE (Towering 10m Grand Hall -> X-Ray Dissolve at t = 12..19s)
  const mythGroup = new THREE.Group();
  mythGroup.position.set(0, plazaY, -1.8);
  scene.add(mythGroup);

  const mythWallMat = new THREE.MeshStandardMaterial({
    color: 0xf3e8d2,
    transparent: true,
    opacity: 0.96,
    roughness: 0.82,
  });
  const mythWireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    wireframe: true,
    depthWrite: false,
  });

  const mythHall = new THREE.Mesh(new THREE.BoxGeometry(16.0, 8.6, 9.5), mythWallMat);
  mythHall.position.y = 4.3;
  addInkOutline(mythHall, 1.012);
  const mythWire = new THREE.Mesh(new THREE.BoxGeometry(16.1, 8.7, 9.6), mythWireMat);
  mythWire.position.y = 4.35;
  const mythDome = new THREE.Mesh(createPointedAbbasidDomeGeometry(3.8, 5.4, 24), mythWallMat);
  mythDome.position.y = 8.6;
  const mythDomeWire = new THREE.Mesh(createPointedAbbasidDomeGeometry(3.85, 5.45, 24), mythWireMat);
  mythDomeWire.position.y = 8.6;
  mythGroup.add(mythHall, mythWire, mythDome, mythDomeWire);

  // Interior Mega-Shelves & Row of Translators under One Roof (visible inside front opening / X-ray)
  for (const sx of [-5.2, 0, 5.2]) {
    const tallShelf = createBookshelf(3.6, woodMat, 801, false);
    tallShelf.group.scale.y = 1.9;
    tallShelf.group.position.set(sx, 0, -3.5);
    mythGroup.add(tallShelf.group);
  }
  const mythScribes: BeanCharacter[] = [];
  for (const sx of [-4.2, -1.4, 1.4, 4.2]) {
    const desk = createTableWithLegs(1.9, 0.78, 1.1, woodMat);
    desk.position.set(sx, 0, 1.5);
    mythGroup.add(desk);
    const ch = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
    ch.root.position.set(sx, 0, 0.45);
    mythGroup.add(ch.root);
    mythScribes.push(ch);
  }

  // 2. HISTORICAL REALITY BELOW: Modest Palace Library + Historian Ekmeleddin Ihsanoglu
  const realityGroup = new THREE.Group();
  realityGroup.position.set(0, plazaY, -1.8);
  scene.add(realityGroup);

  const modestPavilion = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 5.4), towerMat);
  modestPavilion.position.set(0, 1.8, -1.5);
  addInkOutline(modestPavilion, 1.015);
  const modestDome = new THREE.Mesh(
    createPointedAbbasidDomeGeometry(1.9, 2.8, 20),
    new THREE.MeshStandardMaterial({ color: 0x1ea3a8, roughness: 0.3 })
  );
  modestDome.position.set(0, 3.6, -1.5);
  addInkOutline(modestDome, 1.02);
  realityGroup.add(modestPavilion, modestDome);

  const histTable = createTableWithLegs(2.4, 0.8, 1.2, woodMat);
  histTable.position.set(0, 0, 3.0);
  realityGroup.add(histTable);
  const fragScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(true), roughness: 0.86 })
  );
  fragScroll.rotation.x = -Math.PI / 2;
  fragScroll.position.set(0, 0.806, 3.0);
  realityGroup.add(fragScroll);

  const historian = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  historian.root.position.set(-1.75, 0, 3.0);
  historian.root.rotation.y = Math.PI * 0.45;
  realityGroup.add(historian.root);

  const hunainHist = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunainHist.root.position.set(1.75, 0, 3.0);
  hunainHist.root.rotation.y = -Math.PI * 0.45;
  realityGroup.add(hunainHist.root);

  // 3. 18 DISTRIBUTED GOLDEN NETWORK BEACONS + ARCS ACROSS ALL 4 QUADRANTS OF BAGHDAD!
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

  const update = (t: number) => {
    waterNormal.offset.set(t * 0.015, t * 0.01);
    mythScribes.forEach((s, i) => s.setSitWrite(t, i * 0.4));
    historian.setExplain(t, 0.3);
    hunainHist.setPoint(t, 1, 0.6);

    // X-ray dissolve between t = 12.0s and t = 19.5s
    const dissolve = THREE.MathUtils.smoothstep(t, 12.0, 19.5);
    mythWallMat.opacity = Math.max(0, 0.96 - dissolve * 1.15);
    mythWireMat.opacity = Math.sin(THREE.MathUtils.clamp((t - 12.0) / 7.5, 0, 1) * Math.PI) * 0.65;
    const shrink = 1 - THREE.MathUtils.smoothstep(t, 16.5, 20.0);
    mythGroup.visible = shrink > 0.02;
    mythGroup.scale.setScalar(Math.max(0.01, shrink));

    // Igniting 18 distributed Baghdad translation nodes during skyward pull-out (t >= 31s)
    const netPop = THREE.MathUtils.smoothstep(t, 31.0, 35.5);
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

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 10.5,
        transDur: 0,
        posStart: [0.0, 5.2, 17.5],
        posEnd: [2.2, 5.2, 17.5],
        lookStart: [0.0, 3.6, -2.0],
        lookEnd: [0.0, 3.6, -2.0],
      },
      {
        start: 10.5,
        end: 21.0,
        transDur: 0.95,
        arcLiftY: 1.5,
        posStart: [-5.5, 6.4, 15.8],
        posEnd: [4.2, 6.4, 15.8],
        lookStart: [0.0, 3.2, -1.8],
        lookEnd: [0.0, 3.2, -1.8],
      },
      {
        start: 21.0,
        end: 30.8,
        transDur: 0.85,
        posStart: [0.0, 3.1, 8.6],
        posEnd: [1.4, 3.1, 8.6],
        lookStart: [0.0, 1.7, 0.8],
        lookEnd: [0.0, 1.7, 0.8],
      },
      {
        start: 30.8,
        end: 41.5,
        transDur: 1.35,
        arcLiftY: 12.0,
        posStart: [0.0, 52.0, 96.0],
        posEnd: [4.0, 52.0, 96.0],
        lookStart: [0.0, 2.0, -5.0],
        lookEnd: [0.0, 2.0, -5.0],
      },
      {
        start: 41.5,
        end: 51.3,
        transDur: 1.1,
        arcLiftY: 2.0,
        posStart: [-16.0, 32.0, 62.0],
        posEnd: [-8.0, 32.0, 62.0],
        lookStart: [0.0, 3.5, 0.0],
        lookEnd: [0.0, 3.5, 0.0],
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
        end: 8.0,
        transDur: 0,
        posStart: [4.5, 23.5, 25.0],
        posEnd: [3.0, 23.5, 25.0],
        lookStart: [2.5, 0.2, 1.5],
        lookEnd: [2.5, 0.2, 1.5],
      },
      {
        start: 8.0,
        end: 15.5,
        transDur: 1.0,
        arcLiftY: 1.8,
        posStart: [baghdadPos.x + 1.5, 13.5, baghdadPos.z + 17.5],
        posEnd: [baghdadPos.x - 0.8, 13.5, baghdadPos.z + 17.5],
        lookStart: [baghdadPos.x, 1.3, baghdadPos.z + 1.0],
        lookEnd: [baghdadPos.x, 1.3, baghdadPos.z + 1.0],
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
    scene.add(ch.root);
    readers4.push(ch);
  }

  // Bay 2 (x = 0.0): Teaching, Comparing 2 Codices & Writing Commentary
  const midDesk = createTableWithLegs(3.4, 0.8, 1.3, woodMat);
  midDesk.position.set(0, 0, 0);
  scene.add(midDesk);
  const c1 = createBookMesh(0.55, 0.12, 0.42, 0x1e4e79, true);
  c1.position.set(-0.85, 0.87, 0);
  const c2 = createBookMesh(0.55, 0.12, 0.42, 0x8b261d, true);
  c2.position.set(0.05, 0.87, 0);
  const c3 = createBookMesh(0.55, 0.12, 0.42, 0x2f6343, true);
  c3.position.set(0.95, 0.87, 0);
  scene.add(c1, c2, c3);

  const teacherM = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking' });
  teacherM.root.position.set(-0.9, 0, -1.35);
  scene.add(teacherM.root);
  const writerM = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  writerM.root.position.set(1.0, 0, -1.35);
  scene.add(writerM.root);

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
  scene.add(futureReader.root);

  const update = (t: number) => {
    beaconBook.rotation.y = t * 0.9;
    const ringPhase = (t * 0.8) % 1;
    rippleRing.scale.setScalar(0.8 + ringPhase * 2.1);
    (rippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - ringPhase) * 0.75;
    readers4.forEach((r, i) => r.setTalk(t, i * 0.5));

    teacherM.setExplain(t, 0.2);
    writerM.setSitWrite(t, 0.8);

    const travelU = THREE.MathUtils.smoothstep(t, 15.5, 20.5);
    travelingBook.position.x = THREE.MathUtils.lerp(6.5, 10.2, travelU);
    travelingBook.position.y = 1.3 + Math.sin(travelU * Math.PI) * 0.7;
    travelingBook.rotation.y = t * 1.4;
    patron3.setPoint(t, 1, 0.3);
    futureReader.setExplain(t, 0.5);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 9.0,
        transDur: 0,
        posStart: [-8.5, 2.8, 5.4],
        posEnd: [-7.8, 2.8, 5.4],
        lookStart: [-8.5, 1.25, -0.2],
        lookEnd: [-8.5, 1.25, -0.2],
      },
      {
        start: 9.0,
        end: 15.0,
        transDur: 0.9,
        posStart: [0.0, 2.4, 4.4],
        posEnd: [0.6, 2.4, 4.4],
        lookStart: [0.0, 1.2, -0.2],
        lookEnd: [0.0, 1.2, -0.2],
      },
      {
        start: 15.0,
        end: 21.0,
        transDur: 0.9,
        posStart: [8.5, 2.55, 5.0],
        posEnd: [9.2, 2.55, 5.0],
        lookStart: [8.5, 1.25, -0.2],
        lookEnd: [8.5, 1.25, -0.2],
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

  const desk = createTableWithLegs(5.2, 0.8, 1.4, woodMat);
  desk.position.set(0, 0, 0);
  scene.add(desk);

  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'confused' });
  hunain.root.position.set(0, 0, -1.35);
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

  const update = (t: number) => {
    if (t < 8.5) hunain.setInspectLean(t, 0.25);
    else hunain.setPoint(t, 1, 0.3);

    decCards.forEach((c, idx) => {
      const s = springOut(t, decSpecs[idx].start, 0.35);
      c.visible = s > 0.01;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 8.5,
        transDur: 0,
        posStart: [0.0, 2.35, 4.1],
        posEnd: [0.6, 2.35, 4.1],
        lookStart: [0.0, 1.25, -0.3],
        lookEnd: [0.0, 1.25, -0.3],
      },
      {
        start: 8.5,
        end: 10.5,
        transDur: 0.55,
        posStart: [-1.7, 1.85, 2.8],
        posEnd: [-1.5, 1.85, 2.8],
        lookStart: [-1.7, 1.42, 0.1],
        lookEnd: [-1.7, 1.42, 0.1],
      },
      {
        start: 10.5,
        end: 12.2,
        transDur: 0.5,
        posStart: [0.0, 1.85, 2.8],
        posEnd: [0.2, 1.85, 2.8],
        lookStart: [0.0, 1.42, 0.1],
        lookEnd: [0.0, 1.42, 0.1],
      },
      {
        start: 12.2,
        end: 16.5,
        transDur: 0.55,
        posStart: [1.5, 2.15, 3.8],
        posEnd: [0.0, 2.25, 4.2],
        lookStart: [0.6, 1.42, 0.0],
        lookEnd: [0.0, 1.42, 0.0],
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
  scene.add(hunainL.root);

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
    { armor: 'byzantineBlue' as const, headgear: 'hairCap' as const, x: 3.7, z: 0.4, ry: 1.2 }, // Roman Galen
    { armor: 'byzantineBlue' as const, headgear: 'turban' as const, x: 4.9, z: -1.7, ry: 0.5 }, // Christian Hunain
    { armor: 'enemyBrown' as const, headgear: 'turban' as const, x: 7.1, z: -1.7, ry: -0.5 }, // Abbasid Patron
    { armor: 'enemyGreen' as const, headgear: 'turban' as const, x: 8.3, z: 0.4, ry: -1.2 }, // Syriac/Arab Reader
  ].map((a) => {
    const ch = new BeanCharacter({ armor: a.armor, headgear: a.headgear, expression: 'talking' });
    ch.root.position.set(a.x, 0, a.z);
    ch.root.rotation.y = a.ry;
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

  const update = (t: number) => {
    hunainL.setSitWrite(t, 0.3);
    ledgerBooks.forEach(({ mesh, start }) => {
      const s = springOut(t, start, 0.35);
      mesh.visible = s > 0.01;
      mesh.scale.setScalar(Math.max(0.001, s));
    });

    sharedCodex.rotation.y = t * 0.85;
    sharedCodex.position.y = 1.55 + Math.sin(t * 2.5) * 0.08;
    actors.forEach((a, idx) => a.setExplain(t, idx * 0.4));
    const arcPop = THREE.MathUtils.smoothstep(t, 16.0, 21.0);
    bridgeArcs.forEach((a) => (a.visible = arcPop > 0.05));

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 14.0,
        transDur: 0,
        posStart: [-6.0, 2.4, 4.6],
        posEnd: [-5.3, 2.4, 4.6],
        lookStart: [-6.0, 1.25, -0.1],
        lookEnd: [-6.0, 1.25, -0.1],
      },
      {
        start: 14.0,
        end: 21.0,
        transDur: 1.0,
        posStart: [5.0, 2.45, 5.4],
        posEnd: [6.0, 2.5, 5.6],
        lookStart: [6.0, 1.25, -0.3],
        lookEnd: [6.0, 1.25, -0.3],
      },
      {
        start: 21.0,
        end: 29.0,
        transDur: 0.85,
        posStart: [7.4, 2.25, 4.2],
        posEnd: [6.2, 2.55, 5.2],
        lookStart: [6.6, 1.35, -0.3],
        lookEnd: [6.0, 1.4, -0.3],
      },
      {
        start: 29.0,
        end: 37.0,
        transDur: 0.9,
        posStart: [5.6, 2.6, 5.8],
        posEnd: [6.4, 2.6, 5.8],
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

  const shelfL = createBookshelf(4.2, woodMat, 901, false);
  shelfL.group.position.set(-3.2, 0, -3.0);
  const shelfR = createBookshelf(4.2, woodMat, 902, false);
  shelfR.group.position.set(3.2, 0, -3.0);
  scene.add(shelfL.group, shelfR.group);

  // One Glowing Red-Gold Hero Book Resting on Central Showcase Shelf
  const heroPedestal = createTableWithLegs(1.8, 0.9, 1.0, woodMat);
  heroPedestal.position.set(0, 0, -2.1);
  scene.add(heroPedestal);
  const heroBook = createBookMesh(0.68, 0.18, 0.52, 0x991b1b, true);
  heroBook.position.set(0, 1.28, -2.1);
  scene.add(heroBook);

  // 3 Living Vignettes Lined Up Cleanly in Front of Shelves: Searcher (-4.2), Checker (0), Writer (+4.2)
  const searcher = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'confused' });
  searcher.root.position.set(-4.2, 0, -0.4);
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
  scene.add(hunainEnd.root);

  const update = (t: number) => {
    lamp.update(t);
    heroBook.rotation.y = t * 0.85;
    heroBook.position.y = 1.28 + Math.sin(t * 2.4) * 0.08;

    searcher.setWalkLook(t, Math.sin(t * 2.2) * 0.3, 0, 4.0);
    checker.setInspectLean(t, 0.4);
    hunainEnd.setSitWrite(t, 0.6);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 6.2,
        transDur: 0,
        posStart: [0.0, 2.8, 6.4],
        posEnd: [1.0, 2.8, 6.4],
        lookStart: [0.0, 1.75, -2.2],
        lookEnd: [0.0, 1.75, -2.2],
      },
      {
        start: 6.2,
        end: 10.2,
        transDur: 0.85,
        posStart: [-0.4, 1.9, 1.2],
        posEnd: [0.4, 1.9, 1.2],
        lookStart: [0.0, 1.35, -2.1],
        lookEnd: [0.0, 1.35, -2.1],
      },
      {
        start: 10.2,
        end: 16.5,
        transDur: 0.9,
        posStart: [-4.4, 1.95, 3.4],
        posEnd: [4.4, 1.95, 3.6],
        lookStart: [-3.8, 1.2, -0.2],
        lookEnd: [4.0, 1.2, 0.0],
      },
      {
        start: 16.5,
        end: 20.7,
        transDur: 1.0,
        arcLiftY: 0.4,
        posStart: [0.0, 2.95, 7.6],
        posEnd: [0.8, 2.95, 7.6],
        lookStart: [0.0, 1.5, -1.2],
        lookEnd: [0.0, 1.5, -1.2],
      },
    ]);
  };

  return { scene, camera, update };
}
