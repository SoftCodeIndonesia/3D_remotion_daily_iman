import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import { createWoodPlankTexture } from './textures';
import {
  createCarpetTexture,
  createLanguageEmblemTexture,
  createScrollTextTexture,
  createSpeechBubbleSprite,
  createStatusBoardTexture,
  createTreatmentStepsTexture,
} from './extraTextures';
import {
  SceneController,
  SpeechBubbleCue,
  addSkyDome,
  animateSpeechBubbles,
  applyFastBeatCamera,
  buildAbbasidHallRoom,
  createBookMesh,
  createBookStackMesh,
  createBookshelf,
  createOilLamp,
  createOpenBookMesh,
  createQuestionMarkMesh,
  createQuillPenMesh,
  createScrollMesh,
  createTableWithLegs,
  createWoodenStool,
  springOut,
} from './sharedHelpers';

// ============================================================================
// CHAPTER 2 — WORLD A (0..26s, abs 59.2..85.2s): PATRONS, 3 LANGUAGES & GALEN
// ============================================================================
export function createPatronLanguageRomanWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);

  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd296, 1.42);
  sun.position.set(-4, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 40,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-17.5, -6.5, 4.5, 17.5],
    windowXs: [-12.0, -1.0, 9.5, 15.0],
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
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.45 });

  // ---- BAY 1 (x = -9.0): Caliph, Officials & Wealthy Patrons Commissioning Translations ----
  const rug1 = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.4),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.9 })
  );
  rug1.rotation.x = -Math.PI / 2;
  rug1.position.set(-9.0, 0.01, -0.3);
  scene.add(rug1);

  const patronDesk = createTableWithLegs(2.8, 0.8, 1.3, woodMat);
  patronDesk.position.set(-9.0, 0, -0.2);
  scene.add(patronDesk);

  // Gold coin coffer on patron table
  const coffer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.42), woodMat);
  coffer.position.set(-9.6, 0.94, -0.2);
  addInkOutline(coffer, 1.04);
  scene.add(coffer);
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), goldMat);
    coin.position.set(-9.5 + (i % 3) * 0.14, 1.1 + Math.floor(i / 3) * 0.04, -0.2 + (i % 2) * 0.1);
    scene.add(coin);
  }

  const caliph = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  caliph.root.position.set(-9.0, 0, -1.52);
  caliph.chestPropGroup.add(createScrollMesh(0.45, 0.055));
  scene.add(caliph.root);

  const patronLeft = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  patronLeft.root.position.set(-11.0, 0, -0.1);
  patronLeft.root.rotation.y = Math.PI * 0.42;
  patronLeft.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  scene.add(patronLeft.root);

  const patronRight = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'talking' });
  patronRight.root.position.set(-7.0, 0, -0.1);
  patronRight.root.rotation.y = -Math.PI * 0.42;
  patronRight.rightHandGroup.add(createQuillPenMesh());
  scene.add(patronRight.root);

  const ch2ABubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Terjemahkan', 'Ilmu Kedokteran!', '#B91C1C', 'left'), start: 1.8, end: 3.7, width: 1.75 },
    { sp: createSpeechBubbleSprite('Karya', 'Filsafat Yunani!', '#0369A1', 'center'), start: 3.8, end: 5.7, width: 1.75 },
    { sp: createSpeechBubbleSprite('Dan Ilmu', 'Hitung!', '#B45309', 'right'), start: 5.8, end: 7.7, width: 1.65 },
  ];
  [[-10.2, 2.25, 0.1], [-9.0, 2.38, -1.3], [-7.5, 2.25, 0.1]].forEach(([bx, by, bz], idx) => {
    ch2ABubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch2ABubbles[idx].sp);
  });

  const discSpecs = [
    { num: '01', title: 'KEDOKTERAN', sub: 'Ilmu Medis & Terapi', accent: '#EF4444', x: -10.2, start: 1.8 },
    { num: '02', title: 'FILSAFAT', sub: 'Logika & Pemikiran', accent: '#38BDF8', x: -8.9, start: 3.4 },
    { num: '03', title: 'ILMU HITUNG', sub: 'Matematika & Teknik', accent: '#F59E0B', x: -7.6, start: 5.0 },
  ];
  const discCards: THREE.Group[] = [];
  for (const ds of discSpecs) {
    const cg = new THREE.Group();
    cg.position.set(ds.x, 0.8, 0.22);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.18, 0.07), goldMat);
    frame.position.y = 0.62;
    addInkOutline(frame, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 1.08),
      new THREE.MeshBasicMaterial({ map: createStatusBoardTexture(ds.num, ds.title, ds.sub, ds.accent) })
    );
    face.position.set(0, 0.62, 0.04);
    cg.add(frame, face);
    scene.add(cg);
    discCards.push(cg);
  }

  // ---- BAY 2 (x = 0.0): Hunain the Christian Physician Mastering 3 Languages ----
  const shelfMid = createBookshelf(3.8, woodMat, 211, false);
  shelfMid.group.position.set(0, 0, -3.0);
  scene.add(shelfMid.group);

  const lectern = createTableWithLegs(1.8, 0.84, 1.0, woodMat);
  lectern.position.set(0, 0, -0.2);
  scene.add(lectern);

  const hunainBook = createBookMesh(0.54, 0.12, 0.4, 0x8b261d, true);
  hunainBook.position.set(0, 0.9, -0.2);
  scene.add(hunainBook);

  const hunainMid = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  hunainMid.root.position.set(0, 0, -1.36);
  hunainMid.chestPropGroup.add(createOpenBookMesh(0x8b261d));
  hunainMid.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunainMid.root);

  const langSpecs = [
    { title: 'YUNANI', sample: 'Ελληνικά', accent: '#38BDF8', x: -1.8, start: 10.8 },
    { title: 'SURYANI', sample: 'ܣܘܪܝܝܐ', accent: '#FACC15', x: 0.0, start: 12.2 },
    { title: 'ARAB', sample: 'العربية', accent: '#4ADE80', x: 1.8, start: 13.6 },
  ];
  const langPlaques: THREE.Group[] = [];
  for (const ls of langSpecs) {
    const g = new THREE.Group();
    g.position.set(ls.x, 2.25, -0.45);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.95, 0.08), goldMat);
    addInkOutline(panel, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.86),
      new THREE.MeshBasicMaterial({ map: createLanguageEmblemTexture(ls.title, ls.sample, ls.accent) })
    );
    face.position.z = 0.045;
    g.add(panel, face);
    scene.add(g);
    langPlaques.push(g);
  }

  // ---- BAY 3 (x = +9.0): Classical Roman Alcove — Galen & Medical Treatise ----
  const marbleFloor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.14, 7.6), marbleMat);
  marbleFloor.position.set(9.0, 0.07, -0.3);
  marbleFloor.receiveShadow = true;
  addEdgeLines(marbleFloor, 30, 0x94a3b8);
  scene.add(marbleFloor);

  for (const mx of [6.4, 11.6]) {
    const mCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.8, 20), marbleMat);
    mCol.position.set(mx, 2.45, -2.5);
    addInkOutline(mCol, 1.02);
    scene.add(mCol);
  }

  const romanTable = createTableWithLegs(2.4, 0.82, 1.25, marbleMat);
  romanTable.position.set(9.0, 0.14, -0.2);
  scene.add(romanTable);

  const galen = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'focused' });
  galen.root.position.set(9.0, 0.14, -1.48);
  galen.rightHandGroup.add(createQuillPenMesh());
  galen.chestPropGroup.add(createOpenBookMesh(0x991b1b));
  scene.add(galen.root);

  const galenCodex = createBookMesh(0.75, 0.18, 0.56, 0x991b1b, true);
  galenCodex.position.set(9.0, 1.28, -0.2);
  scene.add(galenCodex);

  const diseaseBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.7),
    new THREE.MeshBasicMaterial({ map: createTreatmentStepsTexture(false) })
  );
  diseaseBoard.position.set(9.0, 2.55, -2.6);
  addEdgeLines(diseaseBoard, 30);
  scene.add(diseaseBoard);

  const update = (t: number) => {
    caliph.setExplain(t, 0.2);
    patronLeft.setHoldRead(t, 0.8);
    patronRight.setPoint(t, 1, 1.2);
    animateSpeechBubbles(ch2ABubbles, t);
    discCards.forEach((c, idx) => {
      const s = springOut(t, discSpecs[idx].start, 0.45);
      c.visible = s > 0.01;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    if (t < 11.2) hunainMid.setHoldRead(t, 0.4);
    else hunainMid.setExplain(t, 0.4);
    langPlaques.forEach((p, idx) => {
      const s = springOut(t, langSpecs[idx].start, 0.4);
      p.visible = s > 0.01;
      p.scale.setScalar(Math.max(0.001, s));
      p.position.y = 2.25 + Math.sin(t * 2.5 + idx) * 0.05;
    });

    galen.setHoldRead(t, 0.5);
    galenCodex.rotation.y = t * 0.9;
    galenCodex.position.y = 1.32 + Math.sin(t * 2.8) * 0.08;

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 2.2,
        transDur: 0,
        posStart: [-9.0, 2.75, 5.4],
        posEnd: [-8.6, 2.6, 4.9],
        lookStart: [-9.0, 1.35, -0.3],
        lookEnd: [-9.0, 1.35, -0.3],
      },
      {
        start: 2.2,
        end: 4.0,
        transDur: 0.55,
        posStart: [-10.0, 2.25, 3.8],
        posEnd: [-9.7, 2.25, 3.8],
        lookStart: [-10.1, 1.45, -0.1],
        lookEnd: [-10.1, 1.45, -0.1],
      },
      {
        start: 4.0,
        end: 5.8,
        transDur: 0.55,
        posStart: [-9.0, 2.35, 3.7],
        posEnd: [-8.7, 2.35, 3.7],
        lookStart: [-9.0, 1.55, -0.9],
        lookEnd: [-9.0, 1.55, -0.9],
      },
      {
        start: 5.8,
        end: 7.8,
        transDur: 0.55,
        posStart: [-7.6, 2.25, 3.8],
        posEnd: [-8.0, 2.25, 4.0],
        lookStart: [-7.6, 1.45, -0.1],
        lookEnd: [-7.7, 1.45, -0.1],
      },
      {
        start: 7.8,
        end: 11.5,
        transDur: 0.85,
        posStart: [0.0, 2.45, 4.5],
        posEnd: [0.6, 2.35, 3.9],
        lookStart: [0.0, 1.5, -0.4],
        lookEnd: [0.0, 1.5, -0.4],
      },
      {
        start: 11.5,
        end: 15.8,
        transDur: 0.65,
        posStart: [-0.8, 2.5, 4.7],
        posEnd: [0.8, 2.5, 4.7],
        lookStart: [0.0, 1.7, -0.4],
        lookEnd: [0.0, 1.7, -0.4],
      },
      {
        start: 15.8,
        end: 20.8,
        transDur: 0.9,
        posStart: [9.0, 2.45, 4.8],
        posEnd: [9.7, 2.35, 4.4],
        lookStart: [9.0, 1.5, -0.4],
        lookEnd: [9.0, 1.5, -0.4],
      },
      {
        start: 20.8,
        end: 26.0,
        transDur: 0.65,
        posStart: [9.2, 2.0, 2.8],
        posEnd: [8.8, 2.0, 2.8],
        lookStart: [9.0, 1.65, -1.2],
        lookEnd: [9.0, 1.65, -1.2],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 2 — WORLD B (26..42s, abs 85.2..101.2s): ALEXANDRIA & RARE COPIES
// ============================================================================
export function createAlexandriaCopiesWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x63503b, 0.013);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xfff4dd, 0x4b3828, 1.32));
  const sun = new THREE.DirectionalLight(0xffe1ae, 1.45);
  sun.position.set(-5, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 24,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-9.5, -0.4, 9.5],
    windowXs: [-6.4, 2.6, 7.6],
    plasterHex: 0xede3cf,
    dadoHex: 0x1e4e79,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#754a26', 'rgba(35, 18, 8, 0.55)', 3, 4),
    roughness: 0.82,
  });

  // Left Hall (x = -5.5): Alexandria Classroom + Scribes Copying Standard Texts
  const backShelf = createBookshelf(4.0, woodMat, 404, false);
  backShelf.group.position.set(-5.5, 0, -3.0);
  scene.add(backShelf.group);

  // Solitary Galen codex sitting high untouched on shelf top
  const highRareBook = createBookMesh(0.42, 0.14, 0.34, 0x991b1b, true);
  highRareBook.position.set(-4.3, 4.18, -2.7);
  scene.add(highRareBook);

  const lecturer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  lecturer.root.position.set(-5.5, 0, -1.7);
  lecturer.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  scene.add(lecturer.root);

  const studentWriters: BeanCharacter[] = [];
  for (const [sx, idx] of [
    [-7.8, 0],
    [-5.5, 1],
    [-3.2, 2],
  ] as [number, number][]) {
    const desk = createTableWithLegs(1.75, 0.78, 1.1, woodMat);
    desk.position.set(sx, 0, 0.6);
    scene.add(desk);
    const stool = createWoodenStool(woodMat, 0.42);
    stool.position.set(sx, 0, 1.66);
    scene.add(stool);
    const scroll = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.86),
      new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.86 })
    );
    scroll.rotation.x = -Math.PI / 2;
    scroll.position.set(sx, 0.786, 0.6);
    scene.add(scroll);

    const st = new BeanCharacter({
      armor: idx === 1 ? 'peasantBrown' : 'enemyGreen',
      headgear: 'turban',
      expression: 'focused',
    });
    st.root.position.set(sx, -0.02, 1.66);
    st.root.rotation.y = Math.PI;
    st.rightHandGroup.add(createQuillPenMesh());
    scene.add(st.root);
    studentWriters.push(st);
  }

  // Right Bay (x = +5.5): Tall Stack of 12 Popular Copies vs 1 Solitary Rare Codex
  const compTable = createTableWithLegs(4.6, 0.8, 1.6, woodMat);
  compTable.position.set(5.5, 0, -0.2);
  scene.add(compTable);

  const copyStack: THREE.Group[] = [];
  for (let i = 0; i < 12; i++) {
    const col = i < 6 ? 3.9 : 4.65;
    const row = i % 6;
    const bk = createBookMesh(0.62, 0.14, 0.48, i % 2 === 0 ? 0x1e4e79 : 0x2f6343, true);
    bk.position.set(col, 0.87 + row * 0.15, -0.2);
    bk.rotation.y = (i % 3 - 1) * 0.08;
    scene.add(bk);
    copyStack.push(bk);
  }

  const loneCodex = createBookMesh(0.7, 0.16, 0.54, 0x991b1b, true);
  loneCodex.position.set(6.95, 0.88, -0.2);
  scene.add(loneCodex);

  const scholarR = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'confused' });
  scholarR.root.position.set(5.5, 0, -1.65);
  scene.add(scholarR.root);
  const alexQ = createQuestionMarkMesh(0xfacc15);
  alexQ.position.set(6.95, 1.65, -0.2);
  alexQ.scale.setScalar(0.65);
  scene.add(alexQ);

  const update = (t: number) => {
    lecturer.setHoldRead(t, 0.3);
    studentWriters.forEach((st, i) => st.setSitWrite(t, i * 0.5));
    if (t < 12.0) scholarR.setPoint(t, 1, 0.3);
    else scholarR.setShrug(t, 0.3);

    const qPop = springOut(t, 12.2, 0.4);
    alexQ.visible = qPop > 0.02;
    alexQ.scale.setScalar(Math.max(0.01, qPop * 0.65));
    alexQ.rotation.y = t * 2.2;

    copyStack.forEach((bk, idx) => {
      const s = springOut(t, 8.3 + idx * 0.25, 0.28);
      bk.visible = s > 0.02;
      bk.scale.setScalar(Math.max(0.001, s));
    });

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.4,
        transDur: 0,
        posStart: [-5.5, 2.75, 5.3],
        posEnd: [-4.8, 2.65, 5.1],
        lookStart: [-5.5, 1.35, -0.2],
        lookEnd: [-5.5, 1.35, -0.2],
      },
      {
        start: 4.4,
        end: 7.8,
        transDur: 0.7,
        posStart: [-4.6, 3.85, 0.6],
        posEnd: [-4.2, 4.15, -0.2],
        lookStart: [-4.3, 4.18, -2.7],
        lookEnd: [-4.3, 4.18, -2.7],
      },
      {
        start: 7.8,
        end: 12.0,
        transDur: 0.8,
        posStart: [4.8, 2.35, 3.9],
        posEnd: [5.4, 2.4, 4.0],
        lookStart: [5.0, 1.3, -0.2],
        lookEnd: [5.2, 1.35, -0.2],
      },
      {
        start: 12.0,
        end: 16.0,
        transDur: 0.65,
        posStart: [6.4, 2.25, 3.2],
        posEnd: [5.8, 2.35, 3.6],
        lookStart: [6.3, 1.3, -0.3],
        lookEnd: [6.2, 1.3, -0.3],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 2 — WORLD C (42..66.8s, abs 101.2..126s): BANU MUSA & 3 STAKEHOLDERS
// ============================================================================
export function createBanuMusaStakeholdersWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.3));
  const sun = new THREE.DirectionalLight(0xffd296, 1.45);
  sun.position.set(5, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  buildAbbasidHallRoom(scene, {
    width: 40,
    depth: 14,
    wallZ: -3.8,
    columnXs: [-17.5, -6.5, 4.5, 17.5],
    windowXs: [-12.0, -1.0, 9.5, 15.0],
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

  // Bay 1 (x = -8.5): Banu Musa Brothers + Mechanical Brass Gears & Astrolabe
  const mechTable = createTableWithLegs(2.8, 0.8, 1.4, woodMat);
  mechTable.position.set(-8.5, 0, -0.2);
  scene.add(mechTable);

  const gear1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 10, 20), goldMat);
  gear1.rotation.x = Math.PI / 2;
  gear1.position.set(-9.1, 0.92, -0.2);
  const gear2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 16), goldMat);
  gear2.rotation.x = Math.PI / 2;
  gear2.position.set(-8.2, 0.92, -0.2);
  scene.add(gear1, gear2);

  const bBrothers = [
    { armor: 'byzantineBlue' as const, x: -10.3, z: -0.2, ry: 1.1 },
    { armor: 'enemyGreen' as const, x: -8.5, z: -1.52, ry: 0.0 },
    { armor: 'enemyBrown' as const, x: -6.7, z: -0.2, ry: -1.1 },
  ].map((b, idx) => {
    const ch = new BeanCharacter({ armor: b.armor, headgear: 'turban', expression: 'talking' });
    ch.root.position.set(b.x, 0, b.z);
    ch.root.rotation.y = b.ry;
    if (idx === 0) ch.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
    if (idx === 2) ch.rightHandGroup.add(createQuillPenMesh());
    scene.add(ch.root);
    return ch;
  });

  // Bay 2 (x = 0.0): Syriac Physician Reading Syriac Medical Codex
  const docDesk = createTableWithLegs(2.2, 0.8, 1.2, woodMat);
  docDesk.position.set(0, 0, -0.2);
  scene.add(docDesk);
  const syriacBook = createBookMesh(0.58, 0.14, 0.42, 0x1e4e79, true);
  syriacBook.position.set(0, 0.87, -0.2);
  scene.add(syriacBook);
  const docChar = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  docChar.root.position.set(0, 0, -1.45);
  docChar.rightHandGroup.add(createQuillPenMesh());
  docChar.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  scene.add(docChar.root);

  // Bay 3 (x = 6.2..15.5): 3 Distinct Simulated Mini-Scenes (1. Pencari, 2. Pembiaya, 3. Pembaca!)
  const fateBook = createBookMesh(0.76, 0.18, 0.56, 0x8b261d, true);
  fateBook.position.set(10.2, 2.05, -0.2);
  scene.add(fateBook);

  // Stage 3A (x = 6.2): Orang yang mencarinya — searching high shelves holding scroll
  const shelf3A = createBookshelf(2.3, woodMat, 611, false);
  shelf3A.group.position.set(6.2, 0, -2.9);
  scene.add(shelf3A.group);
  const seeker = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'confused' });
  seeker.root.position.set(6.2, 0, -1.55);
  seeker.chestPropGroup.add(createScrollMesh(0.42, 0.055));
  scene.add(seeker.root);

  // Stage 3B (x = 10.2): Orang yang sanggup membiayainya — handing gold coin pouch to translator
  const payTable = createTableWithLegs(2.2, 0.78, 1.1, woodMat);
  payTable.position.set(10.2, 0, -0.2);
  scene.add(payTable);
  const coinCoffer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.36), goldMat);
  coinCoffer.position.set(10.2, 0.91, -0.2);
  addInkOutline(coinCoffer, 1.04);
  scene.add(coinCoffer);
  const financier = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'talking' });
  financier.root.position.set(8.85, 0, -0.2);
  financier.root.rotation.y = Math.PI * 0.45;
  const coinPouch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 12), goldMat);
  addInkOutline(coinPouch, 1.05);
  financier.chestPropGroup.add(coinPouch);
  const commScribe = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused', castShadow: false });
  commScribe.root.position.set(11.55, 0, -0.2);
  commScribe.root.rotation.y = -Math.PI * 0.45;
  commScribe.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  scene.add(financier.root, commScribe.root);

  // Stage 3C (x = 14.4): Pembaca yang menunggu hasilnya — receiving & eagerly reading finished book
  const readDesk = createTableWithLegs(2.2, 0.78, 1.1, woodMat);
  readDesk.position.set(14.4, 0, -0.2);
  scene.add(readDesk);
  const redCodex = createBookMesh(0.56, 0.14, 0.42, 0x8b261d, true);
  redCodex.position.set(14.4, 0.87, -0.2);
  scene.add(redCodex);
  const messenger = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'talking', castShadow: false });
  messenger.root.position.set(13.1, 0, -0.2);
  messenger.root.rotation.y = Math.PI * 0.45;
  const reader = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  reader.root.position.set(15.7, 0, -0.2);
  reader.root.rotation.y = -Math.PI * 0.45;
  reader.chestPropGroup.add(createOpenBookMesh(0x8b261d));
  scene.add(messenger.root, reader.root);

  const ch2CBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Di mana', 'salinan buku ini?', '#0369A1', 'center'), start: 18.6, end: 20.75, width: 1.85 },
    { sp: createSpeechBubbleSprite('Saya biayai', 'terjemahannya!', '#B45309', 'left'), start: 20.8, end: 22.65, width: 1.9 },
    { sp: createSpeechBubbleSprite('Akhirnya', 'bisa dibaca!', '#15803D', 'right'), start: 22.7, end: 24.8, width: 1.85 },
  ];
  ch2CBubbles[0].sp.position.set(6.2, 2.22, -1.45);
  ch2CBubbles[1].sp.position.set(9.75, 2.22, -0.2);
  ch2CBubbles[2].sp.position.set(14.85, 2.22, -0.2);
  ch2CBubbles.forEach((b) => scene.add(b.sp));

  const update = (t: number) => {
    gear1.rotation.z = t * 1.4;
    gear2.rotation.z = -t * 1.9;
    bBrothers[0].setHoldRead(t, 0.2);
    bBrothers[1].setPoint(t, 1, 0.6);
    bBrothers[2].setTalk(t, 1.1);

    docChar.setHoldRead(t, 0.4);

    fateBook.visible = t < 18.6;
    fateBook.rotation.y = t * 0.9;
    fateBook.position.y = 2.05 + Math.sin(t * 2.6) * 0.08;
    seeker.root.rotation.y = t >= 18.6 && t < 20.8 ? Math.PI : 0.25;
    if (t >= 18.6 && t < 20.8) {
      seeker.setBrowseShelf(t, 0.2);
      seeker.root.position.x = 6.2 + Math.sin(t * 2.2) * 0.35;
    } else {
      seeker.setHoldRead(t, 0.2);
      seeker.root.position.x = 6.2;
    }
    financier.setHandOver(t, 0.8);
    commScribe.setHandOver(t, 0.2);
    messenger.setHandOver(t, 0.4);
    reader.setHoldRead(t, 1.1);
    animateSpeechBubbles(ch2CBubbles, t);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.2,
        transDur: 0,
        posStart: [-8.5, 2.6, 5.0],
        posEnd: [-8.0, 2.3, 4.2],
        lookStart: [-8.5, 1.3, -0.3],
        lookEnd: [-8.5, 1.25, -0.3],
      },
      {
        start: 4.2,
        end: 8.4,
        transDur: 0.65,
        posStart: [-7.9, 2.35, 4.3],
        posEnd: [-8.9, 2.45, 4.6],
        lookStart: [-8.5, 1.3, -0.3],
        lookEnd: [-8.5, 1.3, -0.3],
      },
      {
        start: 8.4,
        end: 12.6,
        transDur: 0.85,
        posStart: [0.0, 2.25, 3.8],
        posEnd: [0.45, 2.25, 3.8],
        lookStart: [0.0, 1.25, -0.4],
        lookEnd: [0.0, 1.25, -0.4],
      },
      {
        start: 12.6,
        end: 18.55,
        transDur: 0.75,
        posStart: [10.2, 3.1, 8.4],
        posEnd: [10.4, 2.9, 7.8],
        lookStart: [10.2, 1.45, -0.5],
        lookEnd: [10.2, 1.45, -0.5],
      },
      {
        start: 18.55,
        end: 20.75,
        transDur: 0.45,
        posStart: [6.2, 2.05, 2.75],
        posEnd: [6.4, 2.05, 2.55],
        lookStart: [6.2, 1.45, -1.6],
        lookEnd: [6.2, 1.45, -1.6],
      },
      {
        start: 20.75,
        end: 22.65,
        transDur: 0.45,
        posStart: [10.1, 2.05, 3.45],
        posEnd: [10.35, 2.05, 3.25],
        lookStart: [10.2, 1.42, -0.2],
        lookEnd: [10.2, 1.42, -0.2],
      },
      {
        start: 22.65,
        end: 24.8,
        transDur: 0.45,
        posStart: [14.3, 2.05, 3.45],
        posEnd: [14.55, 2.05, 3.25],
        lookStart: [14.4, 1.42, -0.2],
        lookEnd: [14.4, 1.42, -0.2],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 3 — WORLD A (0..32.5s, abs 126..158.5s): RISALAH TO ALI IBN YAHYA
// ============================================================================
export function createRisalahCatalogueWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.015);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.28));
  const sun = new THREE.DirectionalLight(0xffd296, 1.4);
  sun.position.set(-5, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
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
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  // Bay 1 (x = -5.5): Ali ibn Yahya Reading Hunain's Letter + 3 Query Cards
  const aliDesk = createTableWithLegs(2.6, 0.8, 1.3, woodMat);
  aliDesk.position.set(-5.5, 0, 0);
  scene.add(aliDesk);

  const letterScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.1),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  letterScroll.rotation.x = -Math.PI / 2;
  letterScroll.position.set(-5.5, 0.806, 0);
  scene.add(letterScroll);

  const ali = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  ali.root.position.set(-5.5, 0, -1.32);
  ali.chestPropGroup.add(createScrollMesh(0.44, 0.055));
  scene.add(ali.root);

  const querySpecs = [
    { num: '01', title: 'SUDAH?', sub: 'Mana yang diterjemahkan', accent: '#38BDF8', x: -6.8, start: 4.5 },
    { num: '02', title: 'SIAPA?', sub: 'Siapa penerjemahnya', accent: '#FACC15', x: -5.5, start: 7.0 },
    { num: '03', title: 'MENUNGGU?', sub: 'Mana belum dikerjakan', accent: '#F97316', x: -4.2, start: 9.5 },
  ];
  const queryCards: THREE.Group[] = [];
  for (const qs of querySpecs) {
    const cg = new THREE.Group();
    cg.position.set(qs.x, 0.8, 0.42);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.18, 0.07), goldMat);
    frame.position.y = 0.62;
    addInkOutline(frame, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 1.08),
      new THREE.MeshBasicMaterial({ map: createStatusBoardTexture(qs.num, qs.title, qs.sub, qs.accent) })
    );
    face.position.set(0, 0.62, 0.04);
    cg.add(frame, face);
    scene.add(cg);
    queryCards.push(cg);
  }

  // Bay 2 (x = +5.5): Long Scroll Catalogue ("Jawabannya panjang.") + 3 Status Stacks
  const longDesk = createTableWithLegs(6.2, 0.78, 1.65, woodMat);
  longDesk.position.set(5.5, 0, 0);
  scene.add(longDesk);

  const longScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 0.9),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.85 })
  );
  longScroll.rotation.x = -Math.PI / 2;
  longScroll.position.set(5.5, 0.786, -0.1);
  scene.add(longScroll);

  const stool = createWoodenStool(woodMat, 0.42);
  stool.position.set(5.5, 0, -1.35);
  scene.add(stool);
  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  hunain.root.position.set(5.5, -0.02, -1.35);
  hunain.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunain.root);

  // 3 Status Stacks: Lengkap (Green), Sebagian (Amber), Belum Ditemukan (Glowing Ghost)
  const greenStack: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const b = createBookMesh(0.55, 0.12, 0.42, 0x2f6343, true);
    b.position.set(3.4, 0.85 + i * 0.13, 0.42);
    scene.add(b);
    greenStack.push(b);
  }
  const amberStack: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const b = createBookMesh(0.55, 0.12, 0.42, 0xb45309, true);
    b.position.set(5.5, 0.85 + i * 0.13, 0.42);
    scene.add(b);
    amberStack.push(b);
  }
  const missingBox = new THREE.Group();
  missingBox.position.set(7.6, 1.12, 0.42);
  const mGeo = new THREE.BoxGeometry(0.52, 0.56, 0.42);
  missingBox.add(
    new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, depthWrite: false })),
    new THREE.LineSegments(new THREE.EdgesGeometry(mGeo), new THREE.LineBasicMaterial({ color: 0xf87171 }))
  );
  const qM = createQuestionMarkMesh(0xfacc15);
  qM.scale.setScalar(0.65);
  qM.position.y = 0.45;
  missingBox.add(qM);
  scene.add(missingBox);

  const lamp = createOilLamp(77);
  lamp.group.position.set(7.9, 0.78, -0.5);
  scene.add(lamp.group);

  // 3 Simulated Actor Reactions Behind Green / Amber / Missing Status Stacks
  const simComplete = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused', castShadow: false });
  simComplete.root.position.set(3.4, 0, -1.35);
  simComplete.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  const simPartial = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused', castShadow: false });
  simPartial.root.position.set(5.5, 0, -1.65);
  simPartial.chestPropGroup.add(createScrollMesh(0.4, 0.055));
  const simMissing = new BeanCharacter({ armor: 'enemyBrown', headgear: 'turban', expression: 'confused', castShadow: false });
  simMissing.root.position.set(7.6, 0, -1.35);
  scene.add(simComplete.root, simPartial.root, simMissing.root);

  const ch3ABubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Mana yang sudah', 'diterjemahkan?', '#0369A1', 'center'), start: 4.5, end: 8.6, width: 1.85 },
    { sp: createSpeechBubbleSprite('Mana yang masih', 'menunggu?', '#B45309', 'center'), start: 8.8, end: 12.5, width: 1.85 },
    { sp: createSpeechBubbleSprite('Jawabannya', 'panjang...', '#B91C1C', 'left'), start: 12.8, end: 15.6, width: 1.85 },
    { sp: createSpeechBubbleSprite('Naskah Yunani', 'lengkap!', '#15803D', 'center'), start: 24.8, end: 27.1, width: 1.75 },
    { sp: createSpeechBubbleSprite('Hanya tersedia', 'sebagian...', '#B45309', 'center'), start: 27.2, end: 29.3, width: 1.75 },
    { sp: createSpeechBubbleSprite('Belum', 'ditemukan!', '#B91C1C', 'right'), start: 29.4, end: 32.5, width: 1.75 },
  ];
  [
    [-5.5, 2.25, -1.2],
    [-5.5, 2.25, -1.2],
    [6.1, 2.22, -1.25],
    [3.4, 2.25, -1.25],
    [5.5, 2.25, -1.45],
    [7.4, 2.25, -1.25],
  ].forEach(([bx, by, bz], idx) => {
    ch3ABubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch3ABubbles[idx].sp);
  });

  const update = (t: number) => {
    lamp.update(t);
    ali.setInspectLean(t, 0.3);
    queryCards.forEach((c, idx) => {
      const s = springOut(t, querySpecs[idx].start, 0.4);
      c.visible = s > 0.01;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    hunain.setSitWrite(t, 0.5);
    simComplete.setHoldRead(t, 0.2);
    simPartial.setInspectLean(t, 0.6);
    simMissing.setShrug(t, 0.9);
    animateSpeechBubbles(ch3ABubbles, t);
    const unroll = THREE.MathUtils.clamp((t - 12.8) / 2.4, 0.2, 1.0);
    longScroll.scale.x = unroll;
    greenStack.forEach((b, i) => {
      const s = springOut(t, 24.5 + i * 0.22, 0.32);
      b.visible = s > 0.01;
      b.scale.setScalar(Math.max(0.001, s));
    });
    amberStack.forEach((b, i) => {
      const s = springOut(t, 26.8 + i * 0.25, 0.32);
      b.visible = s > 0.01;
      b.scale.setScalar(Math.max(0.001, s));
    });
    const mPop = springOut(t, 29.0, 0.4);
    missingBox.visible = mPop > 0.01;
    missingBox.scale.setScalar(Math.max(0.001, mPop));
    qM.rotation.y = t * 2.2;

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.6,
        transDur: 0,
        posStart: [-5.5, 2.45, 4.5],
        posEnd: [-4.9, 2.25, 3.8],
        lookStart: [-5.5, 1.3, -0.2],
        lookEnd: [-5.5, 1.3, -0.2],
      },
      {
        start: 4.6,
        end: 9.0,
        transDur: 0.65,
        posStart: [-6.4, 2.15, 3.5],
        posEnd: [-5.2, 2.15, 3.6],
        lookStart: [-5.8, 1.35, 0.0],
        lookEnd: [-5.2, 1.35, 0.0],
      },
      {
        start: 9.0,
        end: 12.8,
        transDur: 0.6,
        posStart: [-4.3, 2.15, 3.5],
        posEnd: [-5.1, 2.35, 4.2],
        lookStart: [-4.5, 1.35, 0.0],
        lookEnd: [-5.4, 1.35, -0.1],
      },
      {
        start: 12.8,
        end: 16.0,
        transDur: 0.75,
        posStart: [3.2, 2.45, 4.6],
        posEnd: [6.4, 2.55, 5.2],
        lookStart: [4.2, 1.15, -0.2],
        lookEnd: [5.5, 1.2, -0.2],
      },
      {
        start: 16.0,
        end: 20.5,
        transDur: 0.65,
        posStart: [6.2, 2.35, 4.2],
        posEnd: [4.8, 2.45, 4.6],
        lookStart: [5.5, 1.25, -0.3],
        lookEnd: [5.5, 1.25, -0.3],
      },
      {
        start: 20.5,
        end: 24.5,
        transDur: 0.65,
        posStart: [4.4, 2.3, 4.3],
        posEnd: [5.5, 2.45, 4.8],
        lookStart: [5.2, 1.2, -0.2],
        lookEnd: [5.5, 1.2, -0.2],
      },
      {
        start: 24.5,
        end: 28.5,
        transDur: 0.6,
        posStart: [3.6, 2.05, 3.5],
        posEnd: [5.5, 2.1, 3.6],
        lookStart: [3.8, 1.15, 0.2],
        lookEnd: [5.4, 1.15, 0.2],
      },
      {
        start: 28.5,
        end: 32.5,
        transDur: 0.6,
        posStart: [7.2, 2.1, 3.6],
        posEnd: [5.6, 2.25, 4.25],
        lookStart: [7.2, 1.25, 0.2],
        lookEnd: [5.6, 1.25, 0.15],
      },
    ]);
  };

  return { scene, camera, update };
}

// ============================================================================
// CHAPTER 3 — WORLD B (32.5..73s, abs 158.5..199s): FORENSIC WORKBENCH & BOARD
// ============================================================================
export function createForensicWorkbenchWorld(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x523b2c, 0.014);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 280);
  scene.add(new THREE.HemisphereLight(0xffe9c7, 0x3f2e22, 1.3));
  const sun = new THREE.DirectionalLight(0xffd296, 1.42);
  sun.position.set(4, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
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
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });

  // Bay 1 (x = -5.0): Greek Codex vs Old Syriac Scroll + 3 Diagnostic Cards
  const workDesk = createTableWithLegs(4.4, 0.8, 1.5, woodMat);
  workDesk.position.set(-5.0, 0, 0);
  scene.add(workDesk);

  const greekCodex = createBookMesh(0.72, 0.16, 0.56, 0x1e4e79, true);
  greekCodex.position.set(-6.15, 0.88, -0.05);
  scene.add(greekCodex);

  const syriacScroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.08),
    new THREE.MeshStandardMaterial({ map: createScrollTextTexture(false), roughness: 0.86 })
  );
  syriacScroll.rotation.x = -Math.PI / 2;
  syriacScroll.position.set(-3.85, 0.806, -0.05);
  scene.add(syriacScroll);

  const hunain = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  hunain.root.position.set(-5.0, 0, -1.32);
  hunain.rightHandGroup.add(createQuillPenMesh());
  scene.add(hunain.root);

  const greekRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  greekRing.rotation.x = Math.PI / 2;
  greekRing.position.set(-6.15, 0.85, -0.05);
  const syriacRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  syriacRing.rotation.x = Math.PI / 2;
  syriacRing.position.set(-3.85, 0.85, -0.05);
  scene.add(greekRing, syriacRing);

  const diagSpecs = [
    { num: '01', title: 'TERLEWAT?', sub: 'Penyalin melewatkan', accent: '#EF4444', x: -6.4, start: 11.0 },
    { num: '02', title: 'KELIRU?', sub: 'Terjemahan lama salah', accent: '#F59E0B', x: -5.0, start: 14.0 },
    { num: '03', title: 'SUSUN ULANG', sub: 'Kalimat diperjelas', accent: '#38BDF8', x: -3.6, start: 17.0 },
  ];
  const diagCards: THREE.Group[] = [];
  for (const ds of diagSpecs) {
    const cg = new THREE.Group();
    cg.position.set(ds.x, 0.8, 0.48);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.18, 0.07), goldMat);
    frame.position.y = 0.62;
    addInkOutline(frame, 1.03);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 1.08),
      new THREE.MeshBasicMaterial({ map: createStatusBoardTexture(ds.num, ds.title, ds.sub, ds.accent) })
    );
    face.position.set(0, 0.62, 0.04);
    cg.add(frame, face);
    scene.add(cg);
    diagCards.push(cg);
  }

  // Bay 2 (x = +5.0): Upright Medical Treatment Sequence Board (Live Ordered <-> Misordered Flash!)
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.95, 0.16), woodMat);
  boardFrame.position.set(5.0, 2.2, -1.9);
  addInkOutline(boardFrame, 1.02);
  scene.add(boardFrame);

  const goodScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 2.7),
    new THREE.MeshBasicMaterial({ map: createTreatmentStepsTexture(false) })
  );
  goodScreen.position.set(5.0, 2.2, -1.8);
  scene.add(goodScreen);

  const badScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 2.7),
    new THREE.MeshBasicMaterial({ map: createTreatmentStepsTexture(true) })
  );
  badScreen.position.set(5.0, 2.2, -1.79);
  badScreen.visible = false;
  scene.add(badScreen);

  const doc1 = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  doc1.root.position.set(2.9, 0, 0.25);
  doc1.root.rotation.y = 0.55;
  doc1.chestPropGroup.add(createOpenBookMesh(0x1e4e79));
  scene.add(doc1.root);

  const doc2 = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'worried' });
  doc2.root.position.set(7.1, 0, 0.25);
  doc2.root.rotation.y = -0.55;
  doc2.chestPropGroup.add(createOpenBookMesh(0x2f6343));
  scene.add(doc2.root);

  const ch3BBubbles: SpeechBubbleCue[] = [
    { sp: createSpeechBubbleSprite('Ada baris yang', 'terlewat?', '#B91C1C', 'center'), start: 12.8, end: 15.6, width: 1.85 },
    { sp: createSpeechBubbleSprite('Terjemahan lama', 'keliru?', '#B45309', 'center'), start: 15.7, end: 18.6, width: 1.85 },
    { sp: createSpeechBubbleSprite('Kalimat perlu', 'disusun ulang!', '#0369A1', 'center'), start: 18.7, end: 21.8, width: 1.85 },
    { sp: createSpeechBubbleSprite('Urutan terapi', 'keliru!', '#B91C1C', 'right'), start: 26.0, end: 32.8, width: 1.8 },
  ];
  [
    [-5.0, 2.28, -1.2],
    [-5.0, 2.28, -1.2],
    [-5.0, 2.28, -1.2],
    [6.6, 2.22, 0.25],
  ].forEach(([bx, by, bz], idx) => {
    ch3BBubbles[idx].sp.position.set(bx, by, bz);
    scene.add(ch3BBubbles[idx].sp);
  });

  const update = (t: number) => {
    hunain.setInspectLean(t, 0.25);
    animateSpeechBubbles(ch3BBubbles, t);
    greekRing.visible = t >= 1.5 && t <= 5.5;
    greekRing.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    syriacRing.visible = t >= 4.2 && t <= 8.5;
    syriacRing.scale.setScalar(1 + Math.sin(t * 6 + 1) * 0.08);

    diagCards.forEach((c, idx) => {
      const s = springOut(t, diagSpecs[idx].start, 0.4);
      c.visible = s > 0.01;
      c.scale.set(1, Math.max(0.001, s), 1);
    });

    const isMisordered = t >= 25.5 && t <= 33.5;
    badScreen.visible = isMisordered;
    goodScreen.visible = !isMisordered;
    doc1.setHoldRead(t, 0.3);
    if (isMisordered) doc2.setShrug(t, 0.6);
    else doc2.setHoldRead(t, 1.0);

    applyFastBeatCamera(camera, t, [
      {
        start: 0.0,
        end: 4.5,
        transDur: 0,
        posStart: [-5.6, 2.35, 3.8],
        posEnd: [-6.15, 2.0, 2.7],
        lookStart: [-5.4, 1.05, -0.1],
        lookEnd: [-6.1, 0.95, -0.05],
      },
      {
        start: 4.5,
        end: 7.8,
        transDur: 0.6,
        posStart: [-4.2, 2.05, 2.85],
        posEnd: [-3.9, 2.0, 2.75],
        lookStart: [-4.0, 1.0, -0.1],
        lookEnd: [-3.85, 0.95, -0.05],
      },
      {
        start: 7.8,
        end: 11.2,
        transDur: 0.6,
        posStart: [-5.0, 2.4, 4.4],
        posEnd: [-4.5, 2.4, 4.4],
        lookStart: [-5.0, 1.25, -0.2],
        lookEnd: [-5.0, 1.25, -0.2],
      },
      {
        start: 11.2,
        end: 14.5,
        transDur: 0.55,
        posStart: [-6.2, 1.9, 2.9],
        posEnd: [-5.6, 1.95, 3.1],
        lookStart: [-6.2, 1.35, 0.2],
        lookEnd: [-5.4, 1.35, 0.2],
      },
      {
        start: 14.5,
        end: 17.8,
        transDur: 0.5,
        posStart: [-5.0, 1.9, 3.0],
        posEnd: [-4.4, 1.95, 3.2],
        lookStart: [-5.0, 1.35, 0.2],
        lookEnd: [-4.2, 1.35, 0.2],
      },
      {
        start: 17.8,
        end: 22.0,
        transDur: 0.55,
        posStart: [-3.8, 2.0, 3.3],
        posEnd: [-4.9, 2.35, 4.25],
        lookStart: [-4.0, 1.35, 0.1],
        lookEnd: [-5.0, 1.3, 0.0],
      },
      {
        start: 22.0,
        end: 26.2,
        transDur: 0.85,
        posStart: [5.0, 2.4, 4.7],
        posEnd: [5.4, 2.3, 4.2],
        lookStart: [5.0, 1.95, -1.5],
        lookEnd: [5.0, 2.05, -1.6],
      },
      {
        start: 26.2,
        end: 31.2,
        transDur: 0.65,
        posStart: [5.0, 2.25, 3.65],
        posEnd: [5.4, 2.25, 3.9],
        lookStart: [5.0, 2.0, -1.2],
        lookEnd: [5.4, 1.85, -1.0],
      },
      {
        start: 31.2,
        end: 35.5,
        transDur: 0.6,
        posStart: [6.4, 2.15, 3.7],
        posEnd: [4.6, 2.25, 4.2],
        lookStart: [5.8, 1.65, -0.5],
        lookEnd: [5.0, 1.75, -0.8],
      },
      {
        start: 35.5,
        end: 40.5,
        transDur: 0.65,
        posStart: [4.8, 2.2, 4.0],
        posEnd: [5.5, 2.4, 4.8],
        lookStart: [5.0, 1.65, -0.8],
        lookEnd: [5.0, 1.65, -0.8],
      },
    ]);
  };

  return { scene, camera, update };
}
