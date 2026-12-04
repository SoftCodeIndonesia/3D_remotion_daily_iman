import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import { BeanCharacter } from './BeanCharacter';
import {
  createSandTexture,
  createSandstoneBrickTexture,
  createSkyTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
} from './textures';
import { CampfireSystem, DeckFireSystem } from './vfx';
import { createCitySkyline, createOceanWater, createWarship } from './ships';

export interface SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number, variant: string, duration: number) => void;
}

export function addSkyDome(scene: THREE.Scene, mood: 'twilight' | 'sunset') {
  const skyTex = createSkyTexture(mood);
  const skyGeo = new THREE.SphereGeometry(240, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

function makeCardTexture(num: string, title: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F5EBDC';
  ctx.fillRect(0, 0, 256, 340);
  ctx.strokeStyle = '#B88938';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 326);
  ctx.fillStyle = accent;
  ctx.fillRect(24, 28, 208, 185);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 74px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(num, 128, 146);
  ctx.fillStyle = '#1E1B18';
  ctx.font = 'bold 26px Arial';
  ctx.fillText(title, 128, 265);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 1. BEACH & SHIP RULE (Ch 1 Opening Paradox)
// ============================================================================
export function createBeachShipScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x888bb5, 0.008);
  addSkyDome(scene, 'twilight');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 450);
  scene.add(new THREE.HemisphereLight(0xc8cef2, 0x5c5569, 1.35));
  const sun = new THREE.DirectionalLight(0xe4ebff, 1.2);
  sun.position.set(-14, 22, 16);
  scene.add(sun);

  const ocean = createOceanWater(0x46609c, createWaterNormalTexture());
  ocean.mesh.position.y = -0.2;
  scene.add(ocean.mesh);

  // Sandy shore on the right
  const sandGeo = new THREE.SphereGeometry(16, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.28);
  const beach = new THREE.Mesh(
    sandGeo,
    new THREE.MeshStandardMaterial({ map: createSandTexture(), roughness: 0.92 })
  );
  beach.scale.set(1.2, 0.16, 0.9);
  beach.position.set(11, -2.5, 0);
  scene.add(beach);

  const ship = createWarship({
    faction: 'byzantine',
    length: 14,
    width: 3.0,
    withSails: true,
    withCrew: true,
    oarCountPerSide: 8,
  });
  scene.add(ship.root);

  const update = (t: number, _v: string, dur: number) => {
    ocean.update(t);
    ship.update(t);
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    // Sails smoothly from left toward beach, stops abruptly at sandbank
    const shipX = THREE.MathUtils.lerp(-11, 1.2, THREE.MathUtils.smoothstep(p, 0, 0.72));
    const bump = p > 0.72 ? Math.sin((p - 0.72) * 35) * 0.05 * Math.exp(-(p - 0.72) * 8) : 0;
    ship.root.position.set(shipX, 0.05, 0);
    ship.root.rotation.z = bump;

    camera.position.set(THREE.MathUtils.lerp(-3, 2, p), 6.2, 16.5);
    camera.lookAt(shipX + 2.5, 2.2, 0);
  };

  return { scene, camera, update };
}

// ============================================================================
// 2. 3D PARCHMENT RELIEF MAP (Constantinople, 3 Cards, Galata Route, Encirclement)
// ============================================================================
export function createParchmentMapScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x52828c);
  scene.fog = new THREE.FogExp2(0x52828c, 0.004);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b5a48, 1.25));
  const key = new THREE.DirectionalLight(0xffeed4, 1.4);
  key.position.set(20, 35, 20);
  scene.add(key);

  // Teal map sea base
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 100),
    new THREE.MeshStandardMaterial({ color: 0x578c96, roughness: 0.75 })
  );
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);

  const landMat = new THREE.MeshStandardMaterial({ color: 0xe6d2b0, roughness: 0.88 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.9 });

  // Constantinople Peninsula (lower-left triangle)
  const cityShape = new THREE.Shape();
  cityShape.moveTo(-26, -18);
  cityShape.lineTo(4, -18);
  cityShape.lineTo(10, -4);
  cityShape.lineTo(-4, 2);
  cityShape.lineTo(-26, 2);
  cityShape.closePath();
  const cityLand = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cityShape, { depth: 0.65, bevelEnabled: false }),
    landMat
  );
  cityLand.rotation.x = Math.PI / 2;
  cityLand.position.y = 0.65;
  addEdgeLines(cityLand, 25, 0x7a5c38);
  scene.add(cityLand);

  // Galata / Pera Peninsula (north of Golden Horn)
  const galataShape = new THREE.Shape();
  galataShape.moveTo(-20, 7);
  galataShape.lineTo(14, 7);
  galataShape.lineTo(16, 24);
  galataShape.lineTo(-20, 24);
  galataShape.closePath();
  const galataLand = new THREE.Mesh(
    new THREE.ExtrudeGeometry(galataShape, { depth: 0.65, bevelEnabled: false }),
    landMat
  );
  galataLand.rotation.x = Math.PI / 2;
  galataLand.position.y = 0.65;
  addEdgeLines(galataLand, 25, 0x7a5c38);
  scene.add(galataLand);

  // 3D Galata Hill bump on northern peninsula
  const galataHill = new THREE.Mesh(new THREE.SphereGeometry(5.5, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), hillMat);
  galataHill.scale.set(1.5, 0.52, 0.9);
  galataHill.position.set(1.5, 0.55, 13.5);
  scene.add(galataHill);

  // Mini 3D Constantinople city walls + Hagia Sophia dome
  const wallMat = new THREE.MeshStandardMaterial({ map: createSandstoneBrickTexture(3, 1), roughness: 0.85 });
  const miniWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 14), wallMat);
  miniWall.position.set(-12, 1.4, -7);
  addEdgeLines(miniWall, 25, 0x3b2a1c);
  scene.add(miniWall);

  const hagiaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.8), wallMat);
  hagiaBase.position.set(2.2, 1.65, -7.5);
  const hagiaDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.5 })
  );
  hagiaDome.position.set(2.2, 2.6, -7.5);
  scene.add(hagiaBase, hagiaDome);

  // Golden Horn Giant Chain across mouth of bay (z = 2 to 7 at x = 9)
  const chainBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 6.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x262626, metalness: 0.8, roughness: 0.35 })
  );
  chainBar.rotation.x = Math.PI / 2;
  chainBar.position.set(8.5, 0.4, 4.4);
  scene.add(chainBar);

  // Animated Siege Arrows (Ch1 siegeHistory & Ch5 twoFrontSiege)
  const arrowGroup = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const arrows: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 12), redMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.set(-22, 1.35, -13 + i * 2.4);
    addInkOutline(cone, 1.06);
    arrowGroup.add(cone);
    arrows.push(cone);
  }
  scene.add(arrowGroup);

  // 3 Standing Gold-Framed Preview Cards (Ch1 threeCards)
  const cardsGroup = new THREE.Group();
  const cardData = [
    { num: '1', title: 'TEMBOK 3 LAPIS', accent: '#B45309', x: -7.5 },
    { num: '2', title: 'RANTAI RAKSASA', accent: '#1D4ED8', x: 0.0 },
    { num: '3', title: 'KAPAL DI BUKIT', accent: '#B91C1C', x: 7.5 },
  ];
  const cardMeshes: THREE.Mesh[] = [];
  for (const c of cardData) {
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 7.0, 0.25),
      new THREE.MeshStandardMaterial({ map: makeCardTexture(c.num, c.title, c.accent), roughness: 0.6 })
    );
    card.position.set(c.x, 4.1, 2.5);
    card.rotation.x = -0.22;
    addInkOutline(card, 1.02);
    cardsGroup.add(card);
    cardMeshes.push(card);
  }
  scene.add(cardsGroup);

  // Yellow dashed Galata Hill overland route markers (Ch4 galataHillRoute)
  const routeGroup = new THREE.Group();
  const routeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const routeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(14, 0.85, 10),
    new THREE.Vector3(2.5, 3.2, 16.5),
    new THREE.Vector3(-4.5, 0.85, 5.2)
  );
  const routeDots: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const pt = routeCurve.getPoint(i / 17);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), routeMat);
    dot.position.copy(pt);
    routeGroup.add(dot);
    routeDots.push(dot);
  }
  scene.add(routeGroup);

  // North Golden Horn highlight glow (Ch3 goldenHornHighlight)
  const northHighlight = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 4.2),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  northHighlight.rotation.x = -Math.PI / 2;
  northHighlight.position.set(-1.5, 0.22, 4.4);
  scene.add(northHighlight);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);

    cardsGroup.visible = variant === 'threeCards';
    routeGroup.visible = variant === 'galataHillRoute' || variant === 'twoFrontSiege';
    northHighlight.visible = variant === 'goldenHornHighlight';
    arrowGroup.visible = variant === 'siegeHistory' || variant === 'twoFrontSiege';

    if (variant === 'siegeHistory') {
      // Arrows repeatedly charge wall and bounce back
      const cycle = (t * 0.55) % 1;
      const bounce = cycle < 0.65 ? cycle / 0.65 : 1 - (cycle - 0.65) / 0.35;
      arrows.forEach((a, i) => {
        a.position.x = THREE.MathUtils.lerp(-22, -14.2, bounce);
        a.position.z = -13 + i * 2.4;
      });
      camera.position.set(THREE.MathUtils.lerp(-6, -1, p), THREE.MathUtils.lerp(24, 18, p), THREE.MathUtils.lerp(22, 16, p));
      camera.lookAt(-3, 1.0, -4);
    } else if (variant === 'threeCards') {
      cardMeshes.forEach((m, idx) => {
        const pop = THREE.MathUtils.smoothstep(p, idx * 0.12, idx * 0.12 + 0.15);
        m.scale.setScalar(Math.max(0.01, pop));
      });
      camera.position.set(THREE.MathUtils.lerp(-2, 2.5, p), 9.5, THREE.MathUtils.lerp(18.5, 14.5, p));
      camera.lookAt(THREE.MathUtils.lerp(0, 2.5, p), 3.8, 2.5);
    } else if (variant === 'goldenHornHighlight') {
      (northHighlight.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 6) * 0.18;
      camera.position.set(THREE.MathUtils.lerp(4, 1, p), 19, THREE.MathUtils.lerp(20, 14, p));
      camera.lookAt(0, 1, 3.5);
    } else if (variant === 'galataHillRoute') {
      routeDots.forEach((d, idx) => {
        d.visible = idx / routeDots.length <= p * 1.15;
      });
      camera.position.set(THREE.MathUtils.lerp(14, 4, p), 16, THREE.MathUtils.lerp(26, 20, p));
      camera.lookAt(2, 1.5, 11);
    } else {
      // twoFrontSiege
      arrows.forEach((a, i) => {
        a.position.x = THREE.MathUtils.lerp(-18, -13.5, Math.min(1, p * 1.5));
        a.position.z = -13 + i * 2.4;
      });
      camera.position.set(THREE.MathUtils.lerp(-2, 3, p), 22, 20);
      camera.lookAt(-1, 1, -2);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 3. OTTOMAN IMPERIAL COMMAND TENT (Sultan Al-Fatih & Tabletop Strategy)
// ============================================================================
export function createCommandTentScene(): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1414);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffdfb8, 0x3b1f18, 1.15));
  const lantern = new THREE.PointLight(0xffaa44, 5.5, 22);
  lantern.position.set(0, 4.2, 1.5);
  scene.add(lantern);

  // Crimson & gold tent walls + Persian rug floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0x6b1d1d, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(16, 7.5, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x7d1e24, roughness: 0.85 })
  );
  backWall.position.set(0, 3.75, -4.5);
  scene.add(backWall);

  // Wooden strategy table with mini 3D map
  const tableMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#754a26', 'rgba(35,20,8,0.5)', 2, 2),
    roughness: 0.8,
  });
  const table = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 2.4), tableMat);
  table.position.set(0, 0.52, 0.2);
  addEdgeLines(table, 25, 0x241409);
  scene.add(table);

  // Miniature parchment map & tiny hill + toy wooden ship on table
  const miniMap = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.08, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x568c96, roughness: 0.7 })
  );
  miniMap.position.set(0, 1.08, 0.2);
  scene.add(miniMap);

  const miniHill = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({ color: 0x7c9a4e, roughness: 0.9 })
  );
  miniHill.scale.set(1.3, 0.55, 0.9);
  miniHill.position.set(0.1, 1.10, 0.2);
  scene.add(miniHill);

  const miniShip = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 })
  );
  addInkOutline(miniShip, 1.08);
  scene.add(miniShip);

  // Sultan Muhammad Al-Fatih
  const sultan = new BeanCharacter({
    armor: 'ottomanSultan',
    headgear: 'sultanTurban',
    expression: 'focused',
  });
  sultan.root.position.set(-0.2, 0, -1.55);
  scene.add(sultan.root);

  // Worried Advisor General
  const advisor = new BeanCharacter({
    armor: 'ottomanRed',
    headgear: 'turban',
    expression: 'worried',
  });
  advisor.root.position.set(1.75, 0, -1.15);
  advisor.root.rotation.y = -0.55;
  scene.add(advisor.root);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    sultan.setIdle(t, 0);
    advisor.setIdle(t, 1.2);

    if (variant === 'moveShipOverHill') {
      // Al-Fatih lifts the miniature ship UP over the 3D hill and drops it behind the chain!
      const arc = THREE.MathUtils.smoothstep(p, 0.15, 0.85);
      miniShip.position.set(
        THREE.MathUtils.lerp(1.2, -1.1, arc),
        1.22 + Math.sin(arc * Math.PI) * 0.95,
        0.2
      );
      advisor.setExpression(p > 0.45 ? 'panicked' : 'worried');
      camera.position.set(THREE.MathUtils.lerp(0.6, 0.0, p), 2.45, THREE.MathUtils.lerp(4.4, 3.5, p));
      camera.lookAt(0.0, 1.35, -0.3);
    } else if (variant === 'advisorDoubt') {
      miniShip.position.set(1.2, 1.20, 0.2);
      advisor.setExpression('worried');
      camera.position.set(THREE.MathUtils.lerp(1.8, 0.8, p), 2.25, 4.3);
      camera.lookAt(0.4, 1.35, -1.1);
    } else {
      // introAlFatih hero push-in
      miniShip.position.set(1.1, 1.20, 0.2);
      camera.position.set(0.1, 2.2, THREE.MathUtils.lerp(4.8, 3.6, p));
      camera.lookAt(-0.15, 1.45, -1.3);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 4. THEODOSIAN TRIPLE WALLS + CYAN X-RAY CUTAWAY + CATAPULT GAG (Ch 2)
// ============================================================================
export function createTheodosianWallScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8c3a5, 0.0045);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffe6c4, 0x6b5842, 1.25));
  const sun = new THREE.DirectionalLight(0xffd296, 1.8);
  sun.position.set(22, 28, 18);
  scene.add(sun);

  // Ground grass/earth plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 120),
    new THREE.MeshStandardMaterial({ color: 0x6c8c42, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const brickTex = createSandstoneBrickTexture(6, 3);
  const opaqueWallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const xrayMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.32,
    roughness: 0.15,
    depthWrite: false,
  });

  // Layer 1: 20m Water Moat
  const moat = new THREE.Mesh(
    new THREE.BoxGeometry(50, 0.3, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.2, metalness: 0.3 })
  );
  moat.position.set(0, 0.08, 7.5);
  scene.add(moat);

  // Layer 2: 8m Outer Wall
  const outerWall = new THREE.Mesh(new THREE.BoxGeometry(50, 4.4, 2.2), opaqueWallMat);
  outerWall.position.set(0, 2.2, 2.0);
  addEdgeLines(outerWall, 25, 0x38bdf8);
  scene.add(outerWall);

  // Layer 3: 12m x 5m Main Inner Wall + Towers
  const innerWall = new THREE.Mesh(new THREE.BoxGeometry(50, 7.6, 3.6), opaqueWallMat);
  innerWall.position.set(0, 3.8, -4.5);
  addEdgeLines(innerWall, 25, 0x38bdf8);
  scene.add(innerWall);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 10.2, 4.6), opaqueWallMat);
  tower.position.set(6.5, 5.1, -4.2);
  addEdgeLines(tower, 25, 0x38bdf8);
  scene.add(tower);

  // Smug Byzantine guard on outer wall
  const guard = new BeanCharacter({
    armor: 'byzantineBlue',
    headgear: 'byzantineHelmet',
    expression: 'smug',
  });
  guard.root.position.set(0, 4.4, 2.0);
  scene.add(guard.root);

  // Catapult boulder for comedic bounce gag
  const rock = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x7a7570, roughness: 0.9 })
  );
  addInkOutline(rock, 1.06);
  scene.add(rock);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    const isXray = variant === 'cyanXray';

    outerWall.material = isXray ? xrayMat : opaqueWallMat;
    innerWall.material = isXray ? xrayMat : opaqueWallMat;
    tower.material = isXray ? xrayMat : opaqueWallMat;
    rock.visible = variant === 'catapultBounce';

    guard.setIdle(t, 0);

    if (variant === 'exteriorHero') {
      camera.position.set(THREE.MathUtils.lerp(-6, 4, p), THREE.MathUtils.lerp(4.5, 7.5, p), 20);
      camera.lookAt(1, 4.8, -2);
    } else if (variant === 'cyanXray') {
      // Sweeping 3/4 cutaway showcasing moat -> outer wall -> main wall
      camera.position.set(THREE.MathUtils.lerp(-14, -8, p), 10.5, THREE.MathUtils.lerp(18, 15, p));
      camera.lookAt(0, 3.2, 1.2);
    } else {
      // catapultBounce gag: rock arcs in, bonks harmlessly off wall, bounces away
      const hitT = 0.55;
      if (p < hitT) {
        const u = p / hitT;
        rock.position.set(0, 1.5 + Math.sin(u * Math.PI) * 4.5, THREE.MathUtils.lerp(18, 3.4, u));
      } else {
        const u = (p - hitT) / (1 - hitT);
        rock.position.set(u * 2.5, Math.max(0.65, 3.2 - u * u * 5.0), 3.4 + u * 4.5);
      }
      camera.position.set(7.5, 5.5, 14.5);
      camera.lookAt(0, 3.5, 2.5);
    }
  };

  return { scene, camera, update };
}

// ============================================================================
// 5. BASILICA MEGA-CANNON + X-RAY BARREL + 3-HOUR OVERHEAT COOLDOWN (Ch 2)
// ============================================================================
export function createBasilicaCannonScene(): SceneController {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8b896, 0.005);
  addSkyDome(scene, 'sunset');

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 350);
  scene.add(new THREE.HemisphereLight(0xffe0b8, 0x5c4738, 1.2));
  const sun = new THREE.DirectionalLight(0xffc988, 1.6);
  sun.position.set(18, 22, 12);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 120),
    new THREE.MeshStandardMaterial({ color: 0x6f8745, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Heavy Oak Carriage
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6e4624', 'rgba(30,15,5,0.55)', 2, 2),
    roughness: 0.85,
  });
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.95, 2.4), woodMat);
  carriage.position.set(0, 0.48, 0);
  addEdgeLines(carriage, 25, 0x241409);
  scene.add(carriage);

  // 8-meter Bronze Cannon Barrel (supports normal bronze, cyan X-ray, and red-hot overheat!)
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb88635,
    roughness: 0.32,
    metalness: 0.82,
  });
  const hotBarrelMat = new THREE.MeshStandardMaterial({
    color: 0xd94816,
    emissive: 0xff3b00,
    emissiveIntensity: 0.85,
    roughness: 0.38,
    metalness: 0.6,
  });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 8.0, 24), bronzeMat);
  barrel.rotation.z = -Math.PI / 2 + 0.08;
  barrel.position.set(0.5, 1.68, 0);
  addInkOutline(barrel, 1.03);
  scene.add(barrel);

  // 500kg Stone Cannonball (visible inside/flying out!)
  const cannonball = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.88 })
  );
  addInkOutline(cannonball, 1.06);
  scene.add(cannonball);

  // Orban & Ottoman crew
  const orban = new BeanCharacter({ armor: 'peasantBrown', headgear: 'hairCap', expression: 'focused' });
  orban.root.position.set(-2.5, 0, 2.2);
  orban.root.rotation.y = 0.6;
  scene.add(orban.root);

  const gunner = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: 'focused' });
  gunner.root.position.set(-3.9, 0, 0.8);
  gunner.root.rotation.y = 1.1;
  scene.add(gunner.root);

  // Muzzle blast fire + steam cloud for overheat cooldown
  const muzzleBlast = new DeckFireSystem(2.2, 2.0, 777);
  muzzleBlast.root.position.set(5.2, 1.8, 0);
  scene.add(muzzleBlast.root);

  const steam = new CampfireSystem(88);
  steam.root.position.set(1.2, 1.6, 0);
  scene.add(steam.root);

  // Distant Constantinople wall to hit
  const skyline = createCitySkyline(createSandstoneBrickTexture(10, 2));
  skyline.position.set(42, 0, 0);
  skyline.rotation.y = -Math.PI / 2;
  scene.add(skyline);

  const update = (t: number, variant: string, dur: number) => {
    const p = THREE.MathUtils.clamp(t / Math.max(dur, 1), 0, 1);
    orban.setIdle(t, 0);
    gunner.setIdle(t, 0.9);

    if (variant === 'xrayFire') {
      barrel.material = bronzeMat;
      steam.root.visible = false;
      const fireAt = 0.45;
      if (p < fireAt) {
        cannonball.position.set(3.4, 1.9, 0);
        muzzleBlast.root.visible = false;
      } else {
        const u = (p - fireAt) / (1 - fireAt);
        cannonball.position.set(3.8 + u * 36, 1.9 + Math.sin(u * Math.PI) * 3.8, 0);
        muzzleBlast.root.visible = u < 0.45;
        muzzleBlast.update(t, 1.0);
      }
      const shake = p > fireAt && p < fireAt + 0.12 ? Math.sin(t * 55) * 0.18 : 0;
      camera.position.set(THREE.MathUtils.lerp(-2, 4, p) + shake, 3.6 + shake, 11.2);
      camera.lookAt(1.5, 1.8, 0);
    } else {
      // overheatPatch: red-hot steaming barrel
      barrel.material = hotBarrelMat;
      cannonball.visible = false;
      muzzleBlast.root.visible = false;
      steam.root.visible = true;
      steam.update(t, 1.0); // pure white steam rising off barrel!
      camera.position.set(THREE.MathUtils.lerp(2.5, -1.5, p), 3.4, 8.8);
      camera.lookAt(0.5, 1.8, 0);
    }
  };

  return { scene, camera, update };
}
