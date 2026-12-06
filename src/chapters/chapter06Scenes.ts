import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from '../three/outline';
import {
  createSandstoneBrickTexture,
  createSkyTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
  SkyMood,
} from '../three/textures';
import { BeanCharacter } from '../three/BeanCharacter';
import { createOceanWater, createWarship } from '../three/ships';

export interface Ch6SceneController {
  scene: THREE.Scene;
  update: (t: number, camera: THREE.PerspectiveCamera) => void;
}

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

const skyCache = new Map<SkyMood, THREE.CanvasTexture>();
function addSky(scene: THREE.Scene, mood: SkyMood): void {
  let tex = skyCache.get(mood);
  if (!tex) {
    tex = createSkyTexture(mood);
    skyCache.set(mood, tex);
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
  scene.add(sky);
}

function makeLabelTexture(lines: string[], opts: { bg: string; fg: string; font: string; w: number; h: number }): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = opts.w;
  c.height = opts.h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, opts.w, opts.h);
  ctx.fillStyle = opts.fg;
  ctx.font = opts.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = opts.h / (lines.length + 1);
  lines.forEach((ln, i) => ctx.fillText(ln, opts.w / 2, step * (i + 1)));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWhiteboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 560;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6f8fa';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#c9d1d9';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#12355b';
  ctx.font = 'bold 120px Arial Black, Arial, sans-serif';
  ctx.fillText('F gesek = μ × N', c.width / 2, 150);
  ctx.fillStyle = '#c1121f';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.fillText('μ turun  →  tenaga tarik turun > 70%', c.width / 2, 245);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1b4332';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillText('1. Lemak hewani  →  gesekan ↓', 120, 360);
  ctx.fillText('2. Roda gelinding  →  bobot merata', 120, 440);
  ctx.fillText('3. Layar terkembang  →  dorongan angin', 120, 520);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGritTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6a4a2c';
  ctx.fillRect(0, 0, 256, 256);
  const r = mulberry32(606);
  for (let i = 0; i < 1800; i++) {
    const v = 60 + Math.floor(r() * 70);
    ctx.fillStyle = `rgb(${v + 30},${v},${Math.floor(v * 0.6)})`;
    ctx.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e8edf1' : '#c8d1d9';
      ctx.fillRect(x * 128, y * 128, 128, 128);
    }
  }
  ctx.strokeStyle = '#9aa7b2';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function miniShip(length: number, withSails: boolean): THREE.Group {
  // createWarship builds a fixed-proportion 18-unit ship (bow = +X); scale it uniformly for table models.
  const holder = new THREE.Group();
  const ship = createWarship({
    faction: 'ottoman',
    length: 18,
    width: 3.4,
    withSails,
    withCrew: false,
    oarCountPerSide: 0,
  });
  holder.add(ship.root);
  holder.scale.setScalar(length / 18);
  return holder;
}

function createFlag(color = 0xc1121f): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 8), new THREE.MeshToonMaterial({ color: 0x4a2f16 }));
  pole.position.y = 2.5;
  group.add(pole);
  const geo = new THREE.PlaneGeometry(2.8, 1.7, 14, 6);
  const base = geo.attributes.position.array.slice() as Float32Array;
  const cloth = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, side: THREE.DoubleSide }));
  cloth.position.set(1.4, 4.1, 0);
  group.add(cloth);
  const moon = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.44, 24, 1, 0.9, 4.6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  moon.position.set(1.2, 4.1, 0.02);
  group.add(moon);
  return {
    group,
    update(t: number) {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x0 = base[i * 3];
        const k = (x0 + 1.4) / 2.8;
        pos.setZ(i, Math.sin(x0 * 2.6 - t * 5.5) * 0.28 * k);
      }
      pos.needsUpdate = true;
      moon.position.z = Math.sin(-1.4 * 0.1 - t * 5.5) * 0.04 + 0.03;
    },
  };
}

// ============================================================================
// SCENE A (0 -> 37.5s): Modern Physics Lab — 3 prinsip fisika
// ============================================================================
export function createCh6PhysicsLabScene(): Ch6SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8ef);
  scene.fog = new THREE.Fog(0xdfe8ef, 40, 90);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb7c3cf, 1.45));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.2);
  key.position.set(6, 14, 10);
  key.castShadow = true;
  scene.add(key);
  const warm = new THREE.PointLight(0xffe2b0, 5, 30, 1.2);
  warm.position.set(-6, 6, 2);
  scene.add(warm);

  // Room shell
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(46, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0xe9eef2, side: THREE.BackSide, roughness: 0.95 })
  );
  room.position.set(0, 5, -1);
  scene.add(room);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 22),
    new THREE.MeshStandardMaterial({ map: createLabFloorTexture(), roughness: 0.55 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.01, -1);
  floor.receiveShadow = true;
  scene.add(floor);

  // Teal accent band on back wall
  const band = new THREE.Mesh(new THREE.PlaneGeometry(46, 1.1), new THREE.MeshBasicMaterial({ color: 0x1b7f8c }));
  band.position.set(0, 1.3, -11.9);
  scene.add(band);

  // Ceiling lamps
  for (const lx of [-12, 0, 12]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(7, 0.18, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lamp.position.set(lx, 9.85, -3);
    scene.add(lamp);
  }

  // Whiteboard
  const board = new THREE.Mesh(new THREE.PlaneGeometry(15, 6), new THREE.MeshBasicMaterial({ map: createWhiteboardTexture() }));
  board.position.set(0, 5.4, -11.8);
  scene.add(board);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(15.5, 6.5, 0.2), new THREE.MeshStandardMaterial({ color: 0x8b99a6, metalness: 0.5, roughness: 0.4 }));
  frame.position.set(0, 5.4, -11.95);
  scene.add(frame);

  // Shelves with colourful flasks
  const flaskColors = [0x3aa0ff, 0xff5d5d, 0x4cd07d, 0xffc53a, 0xb36bff];
  for (const sx of [-17, 17]) {
    for (const sy of [3.4, 5.6]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(6, 0.18, 1.4), new THREE.MeshStandardMaterial({ color: 0x7b5a3a }));
      shelf.position.set(sx, sy, -11.0);
      scene.add(shelf);
      for (let i = 0; i < 5; i++) {
        const fl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.42, 0.9, 10),
          new THREE.MeshStandardMaterial({ color: flaskColors[(i + (sx > 0 ? 2 : 0) + (sy > 4 ? 1 : 0)) % flaskColors.length], roughness: 0.25, transparent: true, opacity: 0.85 })
        );
        fl.position.set(sx - 2.2 + i * 1.1, sy + 0.55, -11.0);
        scene.add(fl);
      }
    }
  }

  // Long lab table
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 3.4), new THREE.MeshStandardMaterial({ color: 0x23323f, roughness: 0.35 }));
  tableTop.position.set(0, 1.45, -3);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  addEdgeLines(tableTop, 28, 0x0e161d);
  scene.add(tableTop);
  const tableBody = new THREE.Mesh(new THREE.BoxGeometry(29, 1.4, 3), new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.6 }));
  tableBody.position.set(0, 0.7, -3);
  addEdgeLines(tableBody, 28, 0x6d7b88);
  scene.add(tableBody);

  // Foreground Erlenmeyer flasks on the front edge of table (depth layer)
  for (let i = 0; i < 4; i++) {
    const flGroup = new THREE.Group();
    const flMat = new THREE.MeshStandardMaterial({
      color: flaskColors[i % flaskColors.length],
      roughness: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.25, 0.42, 12), flMat);
    flGroup.add(flBase);
    const flNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 10), flMat);
    flNeck.position.y = 0.34;
    flGroup.add(flNeck);
    const flRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 12), flMat);
    flRim.rotation.x = Math.PI / 2;
    flRim.position.y = 0.48;
    flGroup.add(flRim);

    flGroup.position.set([-12.5, -3.6, 3.6, 12.5][i], 1.81, -1.7);
    scene.add(flGroup);
  }

  const TOP = 1.6; // table top surface y

  // Station nameplates mounted cleanly on the front apron of the lab table so the whiteboard behind is unobstructed
  const plateDefs: [number, string, string][] = [
    [-7, '1', 'GESEKAN'],
    [0, '2', 'RODA'],
    [7, '3', 'ANGIN'],
  ];
  for (const [px, n, label] of plateDefs) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.56),
      new THREE.MeshBasicMaterial({
        map: makeLabelTexture([`${n}  ${label}`], { bg: '#12355b', fg: '#ffd166', font: 'bold 72px Arial Black, Arial, sans-serif', w: 560, h: 120 }),
      })
    );
    plate.position.set(px, 1.0, -1.48);
    scene.add(plate);
  }

  // ---------------- Station 1: ramp with rough -> oiled surface ----------------
  const ramp = new THREE.Group();
  ramp.position.set(-7, TOP + 0.45, -3);
  ramp.rotation.z = -0.3;
  scene.add(ramp);
  const rampBoard = new THREE.Mesh(
    new THREE.BoxGeometry(7, 0.25, 2.6),
    new THREE.MeshStandardMaterial({ map: createGritTexture(), roughness: 1 })
  );
  addEdgeLines(rampBoard, 28, 0x2a1a0c);
  ramp.add(rampBoard);
  const sheen = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.04, 2.3),
    new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.85 })
  );
  sheen.position.y = 0.15;
  ramp.add(sheen);
  const rampStop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.7, 2.6), new THREE.MeshStandardMaterial({ color: 0x4b2f17 }));
  rampStop.position.set(3.6, 0.2, 0);
  ramp.add(rampStop);
  const rampLegs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 2.4), new THREE.MeshStandardMaterial({ color: 0x4b2f17 }));
  rampLegs.position.set(3.4, -0.45, 0);
  scene.add(rampLegs);
  rampLegs.position.set(-7 + 3.4, TOP + 0.3, -3);

  const ship1 = miniShip(2.3, false);
  ramp.add(ship1);

  const oilBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xe0a526, roughness: 0.2 }));
  oilBottle.position.set(-9.8, TOP + 0.65, -2.0);
  scene.add(oilBottle);

  // ---------------- Station 2: log rollers ----------------
  const track2 = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 2.8), new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#8c5e31', '#4d3015', 3, 1), roughness: 0.6 }));
  track2.position.set(0.5, TOP + 0.09, -3);
  addEdgeLines(track2, 28, 0x2a1a0c);
  scene.add(track2);
  const rollers: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.6, 14), new THREE.MeshToonMaterial({ color: 0x9a6a3a }));
    log.rotation.x = Math.PI / 2;
    addInkOutline(log, 1.04);
    g.add(log);
    const nub = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.62), new THREE.MeshBasicMaterial({ color: 0x2a1a0c }));
    nub.position.set(0.3, 0, 0);
    g.add(nub);
    scene.add(g);
    rollers.push(g);
  }
  const ship2 = miniShip(3.8, false);
  scene.add(ship2);
  // weight arrows under hull
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x2ecc71 });
  const arrows: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), arrowMat);
    a.rotation.x = Math.PI;
    scene.add(a);
    arrows.push(a);
  }

  // ---------------- Station 3: mini fan + sail ship ----------------
  const track3 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 2.8), new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#8c5e31', '#4d3015', 3, 1), roughness: 0.6 }));
  track3.position.set(8.5, TOP + 0.09, -3);
  scene.add(track3);
  const fanStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.5, 10), new THREE.MeshStandardMaterial({ color: 0x546e7a }));
  fanStand.position.set(4.4, TOP + 0.85, -3);
  scene.add(fanStand);
  const fanHub = new THREE.Group();
  fanHub.position.set(4.4, TOP + 1.8, -3);
  scene.add(fanHub);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 24), new THREE.MeshStandardMaterial({ color: 0x78909c, metalness: 0.5 }));
  fanRing.rotation.y = Math.PI / 2;
  fanHub.add(fanRing);
  const blades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.28), new THREE.MeshStandardMaterial({ color: 0xcfd8dc }));
    bl.position.y = 0.45;
    const arm = new THREE.Group();
    arm.rotation.x = (i * Math.PI) / 2;
    arm.add(bl);
    blades.add(arm);
  }
  fanHub.add(blades);
  const ship3 = miniShip(3.0, true);
  scene.add(ship3);
  const windStreaks: THREE.Mesh[] = [];
  const windMat = new THREE.MeshBasicMaterial({ color: 0x9ad7ff, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 9; i++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.06), windMat);
    scene.add(w);
    windStreaks.push(w);
  }

  // ---------------- Scientist ----------------
  const sciPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.95, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x8b99a6, roughness: 0.7 })
  );
  sciPlatform.position.set(0, 0.475, -5.1);
  sciPlatform.receiveShadow = true;
  addEdgeLines(sciPlatform, 28, 0x4b5661);
  scene.add(sciPlatform);

  const sci = new BeanCharacter({ armor: 'labCoat', headgear: 'glasses', expression: 'focused' });
  sci.root.scale.setScalar(1.38);
  scene.add(sci.root);
  const keyframes: [number, number][] = [
    [0, 0],
    [9, 0],
    [13.4, -8.6],
    [24.9, -8.6],
    [27.2, -1.6],
    [31.0, -1.6],
    [33.6, 5.4],
    [37.5, 5.4],
  ];
  const sciX = (t: number) => {
    for (let i = 0; i < keyframes.length - 1; i++) {
      const [t0, x0] = keyframes[i];
      const [t1, x1] = keyframes[i + 1];
      if (t >= t0 && t <= t1) return lerp(x0, x1, smooth((t - t0) / (t1 - t0)));
    }
    return keyframes[keyframes.length - 1][1];
  };

  return {
    scene,
    update(t, camera) {
      // ----- Station 1 state -----
      const stuck = t < 19.2;
      const oilU = smooth((t - 19.2) / 2.0);
      sheen.scale.x = Math.max(0.001, oilU);
      sheen.position.x = -3.4 + 3.4 * oilU;
      let s1 = 0.18;
      let jit = 0;
      if (stuck) {
        jit = t > 15 ? Math.sin(t * 46) * 0.018 : 0;
      } else if (t >= 21.4) {
        const k = Math.min(1, (t - 21.4) / 2.6);
        s1 = 0.18 + 0.72 * (k * k);
      }
      ship1.position.set(-2.9 + s1 * 5.8 + jit, 0.16, 0);
      ship1.rotation.z = stuck && t > 15 ? Math.sin(t * 46) * 0.02 : 0;
      oilBottle.position.set(lerp(-9.8, -7.4, smooth((t - 17.6) / 1.6)) - (t > 21 ? smooth((t - 21) / 1) * 2.4 : 0), TOP + 0.65 + (t > 17.6 && t < 21 ? 0.5 + Math.sin(t * 6) * 0.08 : 0), t > 17.6 && t < 21 ? -2.4 : -2.0);
      oilBottle.rotation.z = t > 18.2 && t < 21 ? 2.2 : 0;

      // ----- Station 2 state -----
      const s2 = smooth((t - 27.4) / 3.6);
      const bx = -3.2 + s2 * 6.4;
      ship2.position.set(0.5 + bx, TOP + 0.18 + 0.6, -3);
      rollers.forEach((r, i) => {
        const off = i * 2.1 - 4.2;
        const base = 0.5 + bx * 0.5 + off;
        const lo = 0.5 + bx - 4.2;
        const rx = ((base - lo) % 10.5 + 10.5) % 10.5 + lo;
        r.position.set(rx, TOP + 0.18 + 0.3, -3);
        r.rotation.z = -(bx * 0.5) / 0.3;
        r.visible = Math.abs(rx - (0.5 + bx)) < 2.4;
      });
      arrows.forEach((a, i) => {
        a.position.set(0.5 + bx - 1.5 + i * 1.0, TOP + 0.18 + 0.2, -3 + 1.45);
        a.visible = t > 26.5 && t < 31.5;
        a.scale.setScalar(0.5 + Math.sin(t * 7 + i) * 0.06);
      });

      // ----- Station 3 state -----
      blades.rotation.x = t > 31.4 ? t * 22 : t * 2;
      const s3 = smooth((t - 33.4) / 3.6);
      const sx3 = 5.6 + s3 * 4.4;
      ship3.position.set(sx3, TOP + 0.18 + 0.02, -3);
      ship3.rotation.z = Math.sin(t * 6) * 0.01 * s3;
      windStreaks.forEach((w, i) => {
        const active = t > 31.8;
        w.visible = active;
        const span = Math.max(1, sx3 - 4.9);
        const x = 4.9 + (((t * 6 + i * 0.7) % span) + span) % span;
        w.position.set(x, TOP + 1.2 + Math.sin(i * 1.7) * 0.8, -3 + Math.cos(i * 2.3) * 0.7);
      });

      // ----- Scientist acting -----
      const x = sciX(t);
      const moving = Math.abs(sciX(t + 0.05) - sciX(t - 0.05)) > 0.003;
      sci.root.position.set(x, 0.95, -5.0);
      if (moving) {
        sci.root.rotation.y = x > 0 && sciX(t + 0.05) < sciX(t - 0.05) ? -Math.PI / 2 : sciX(t + 0.05) > sciX(t - 0.05) ? Math.PI / 2 : -Math.PI / 2;
        sci.setWalk(t, 1.6);
        sci.setExpression('focused');
      } else if (t < 8.8) {
        sci.root.rotation.y = 0.18;
        sci.setPointCommand(t, 0);
        sci.setExpression(t > 4 ? 'smug' : 'focused');
      } else if (t < 19.2) {
        sci.root.rotation.y = 0.24;
        sci.setPointCommand(t, 0);
        sci.setExpression(t < 17.6 ? 'worried' : 'focused');
      } else if (t < 25) {
        sci.root.rotation.y = 0.2;
        sci.setIdle(t, 0);
        sci.setExpression(t > 21.4 ? 'smug' : 'focused');
      } else if (t < 31.2) {
        sci.root.rotation.y = 0.12;
        sci.setPointCommand(t, 0.4);
        sci.setExpression('smug');
      } else {
        sci.root.rotation.y = -0.18;
        sci.setIdle(t, 0);
        sci.setExpression(t > 35.5 ? 'laughTears' : 'smug');
      }

      // ----- Camera -----
      if (t < 8.8) {
        const u = smooth(t / 8.8);
        camera.position.set(lerp(-6, 5, u), lerp(6.8, 5.2, u), lerp(11.5, 9.5, u));
        camera.lookAt(lerp(-1, 1, u), 3.2, -5.5);
      } else if (t < 13.9) {
        const u = smooth((t - 8.8) / 5.1);
        camera.position.set(lerp(7.5, -7.5, u), 3.9, 5.2);
        camera.lookAt(lerp(5.5, -8.5, u), 2.7, -3.5);
      } else if (t < 25.4) {
        const u = smooth((t - 13.9) / 11.5);
        camera.position.set(lerp(-11.4, -8.0, u), lerp(4.0, 3.6, u), lerp(3.8, 3.2, u));
        camera.lookAt(-7.2, 2.8, -3.6);
      } else if (t < 31.3) {
        const u = smooth((t - 25.4) / 5.9);
        camera.position.set(lerp(-5.5, 3.5, u), 3.5, 3.6);
        camera.lookAt(lerp(-1.2, 1.8, u), 2.7, -3.5);
      } else {
        const u = smooth((t - 31.3) / 6.2);
        camera.position.set(lerp(2.0, 10.5, u), lerp(3.7, 3.4, u), lerp(5.0, 2.6, u));
        camera.lookAt(lerp(5.5, 8.8, u), 2.8, -3.5);
      }
    },
  };
}

// ============================================================================
// SCENE B (37.5 -> 49.3s): Konstantinopel 29 Mei 1453, Hagia Sophia saat senja
// ============================================================================
export function createCh6ConstantinopleScene(): Ch6SceneController {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xf0c791, 0.0075);
  scene.fog = fog;
  addSky(scene, 'sunset');

  scene.add(new THREE.HemisphereLight(0xffe0b0, 0x5a4a3d, 1.2));
  const sun = new THREE.DirectionalLight(0xffc27a, 1.9);
  sun.position.set(-40, 18, -35);
  sun.castShadow = true;
  scene.add(sun);

  const water = createOceanWater(0x2d6682, createWaterNormalTexture());
  water.mesh.position.y = -0.4;
  scene.add(water.mesh);

  const land = new THREE.Mesh(new THREE.BoxGeometry(110, 1.6, 70), new THREE.MeshToonMaterial({ color: 0x8aa05a }));
  land.position.set(0, -0.2, -2);
  land.receiveShadow = true;
  scene.add(land);

  const brickTex = createSandstoneBrickTexture(5, 2);
  const stone = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85, color: 0xf3d9ad });
  const lead = new THREE.MeshToonMaterial({ color: 0x8794a3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.8, roughness: 0.3 });

  // --- Hagia Sophia ---
  const hagia = new THREE.Group();
  scene.add(hagia);
  const base = new THREE.Mesh(new THREE.BoxGeometry(17, 6.5, 13), stone);
  base.position.y = 3.25 + 0.6;
  base.castShadow = true;
  addEdgeLines(base, 28, 0x5c4a2f);
  hagia.add(base);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(12, 2.4, 10), stone);
  upper.position.y = 6.5 + 0.6 + 1.2;
  addEdgeLines(upper, 28, 0x5c4a2f);
  hagia.add(upper);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.9, 2.2, 32), stone);
  drum.position.y = 9.9 + 0.6;
  addInkOutline(drum, 1.015);
  hagia.add(drum);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.12), winMat);
    w.position.set(Math.cos(a) * 4.82, 10.5, Math.sin(a) * 4.82);
    w.rotation.y = -a + Math.PI / 2;
    hagia.add(w);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.9, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), lead);
  dome.position.y = 11.0 + 0.6;
  addInkOutline(dome, 1.015);
  hagia.add(dome);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), gold);
  finial.position.y = 17.6;
  hagia.add(finial);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI * 1.55), gold);
  crescent.position.y = 18.6;
  crescent.rotation.z = Math.PI * 0.78;
  hagia.add(crescent);
  for (const sx of [-1, 1]) {
    const semi = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), lead);
    semi.position.set(sx * 7.3, 7.1 + 0.6, 0);
    addInkOutline(semi, 1.02);
    hagia.add(semi);
    for (const sz of [-1, 1]) {
      const small = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead);
      small.position.set(sx * 8.4, 6.5 + 0.6, sz * 4.7);
      hagia.add(small);
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.4, 2.2), stone);
      buttress.position.set(sx * 9.4, 3.2 + 0.6, sz * 7.0);
      addEdgeLines(buttress, 28, 0x5c4a2f);
      hagia.add(buttress);
    }
  }
  // Minarets at 4 corners
  const flags: { update: (t: number) => void }[] = [];
  for (const mx of [-13.5, 13.5]) {
    for (const mz of [-9.5, 9.5]) {
      const min = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 15, 14), new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.8 }));
      shaft.position.y = 7.5;
      addInkOutline(shaft, 1.03);
      min.add(shaft);
      for (const by of [9.5, 12.8]) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.26, 14), new THREE.MeshStandardMaterial({ color: 0xe5d4b0 }));
        bal.position.y = by;
        min.add(bal);
      }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.4, 14), lead);
      cap.position.y = 16.3;
      addInkOutline(cap, 1.04);
      min.add(cap);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gold);
      tip.position.y = 17.6;
      min.add(tip);
      min.position.set(mx, 0.6, mz);
      hagia.add(min);
    }
  }
  const fl = createFlag();
  fl.group.position.set(0, 0.6 + 12.4, 0);
  fl.group.scale.setScalar(1.5);
  fl.group.visible = false; // dome-top finial instead
  hagia.add(fl.group);

  // --- Houses & cypress around ---
  const rnd = mulberry32(2905);
  const houseCols = [0xe2c9a1, 0xd9b98a, 0xefd9b3];
  const roofCols = [0xb04a32, 0x9b3f2a, 0xc2603f];
  for (let i = 0; i < 56; i++) {
    const hx = -46 + rnd() * 92;
    const hz = -18 + rnd() * 52;
    if (Math.abs(hx) < 21 && Math.abs(hz) < 15) continue;
    const hh = 1.8 + rnd() * 1.8;
    const house = new THREE.Mesh(new THREE.BoxGeometry(3 + rnd() * 1.5, hh, 3 + rnd()), new THREE.MeshToonMaterial({ color: houseCols[i % 3] }));
    house.position.set(hx, hh / 2 + 0.6, hz);
    addEdgeLines(house, 28, 0x4a3a28);
    scene.add(house);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.3, 4), new THREE.MeshToonMaterial({ color: roofCols[i % 3] }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(hx, hh + 1.25, hz);
    scene.add(roof);
  }
  for (let i = 0; i < 30; i++) {
    const cx = -50 + rnd() * 100;
    const cz = -20 + rnd() * 55;
    if (Math.abs(cx) < 20 && Math.abs(cz) < 14) continue;
    const cy = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4.2 + rnd() * 1.6, 7), new THREE.MeshToonMaterial({ color: 0x25512b }));
    cy.position.set(cx, 2.6, cz);
    scene.add(cy);
  }

  // --- Breached Theodosian wall (z = -26) with rubble and Ottoman flags ---
  const wallTex = createSandstoneBrickTexture(8, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const wallSegs: [number, number][] = [
    [-34, 26],
    [34, 26],
  ];
  for (const [wx, wl] of wallSegs) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(wl, 11, 3.6), wallMat);
    seg.position.set(wx > 0 ? wx + 5 + 0 : wx - 5, 5.5 + 0.6, -26);
    addEdgeLines(seg, 28, 0x3b3123);
    scene.add(seg);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.1), wallMat);
      m.position.set(seg.position.x - wl / 2 + 1.5 + i * (wl / 9), 11.9 + 0.6, -27.2);
      scene.add(m);
    }
  }
  const rubbleMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1, color: 0xd9c4a0 });
  for (let i = 0; i < 38; i++) {
    const sz = 0.9 + rnd() * 1.8;
    const rock = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 0.8, sz), rubbleMat);
    const rx = -8 + rnd() * 16;
    const heightFactor = 1 - Math.abs(rx) / 9;
    rock.position.set(rx, 0.9 + heightFactor * rnd() * 4.2, -26 + (rnd() - 0.5) * 5);
    rock.rotation.set(rnd() * 1.5, rnd() * 3, rnd() * 1.5);
    addEdgeLines(rock, 28, 0x3b3123);
    scene.add(rock);
  }
  const towers: [number, number][] = [
    [-9.2, 0],
    [9.2, 0],
  ];
  for (const [tx] of towers) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 13, 14), wallMat);
    tw.position.set(tx * 1.9, 6.5 + 0.6, -26);
    addInkOutline(tw, 1.015);
    scene.add(tw);
    const f = createFlag();
    f.group.position.set(tx * 1.9, 13.6 + 0.6, -26);
    f.group.scale.setScalar(1.3);
    scene.add(f.group);
    flags.push(f);
  }
  // Big foreground flag on the rubble (depth layer for first beat)
  const mainFlag = createFlag();
  mainFlag.group.position.set(-5.2, 2.6, -30.5);
  mainFlag.group.scale.setScalar(0.85);
  scene.add(mainFlag.group);
  flags.push(mainFlag);

  const soldiers: BeanCharacter[] = [];
  for (let i = 0; i < 9; i++) {
    const s = new BeanCharacter({ armor: 'ottomanRed', headgear: 'turban', expression: i % 3 === 0 ? 'laughTears' : 'smug' });
    const sxp = -5.5 + i * 1.35;
    const hf = 1 - Math.abs(sxp) / 8;
    s.root.position.set(sxp, 1.6 + hf * 2.8, -25.2 - (i % 2) * 1.6);
    s.root.rotation.y = Math.PI * 0.12 * (i % 2 === 0 ? 1 : -1);
    scene.add(s.root);
    soldiers.push(s);
  }

  return {
    scene,
    update(t, camera) {
      water.update(t);
      for (const f of flags) f.update(t);
      soldiers.forEach((s, i) => {
        if (i % 3 === 0) {
          s.setLaughBend(t, i);
        } else {
          s.setPointCommand(t, i * 0.4);
        }
      });
      const u = smooth(t / 11.8);
      const ang = lerp(-1.5, -0.2, u);
      const r = lerp(37, 34, u);
      camera.position.set(Math.cos(ang) * r, lerp(8.5, 17.5, u), Math.sin(ang) * r);
      camera.lookAt(0, lerp(10, 9, u), 0);
      fog.density = lerp(0.009, 0.0055, u);
    },
  };
}

// ============================================================================
// SCENE C (49.3 -> 72.22s): Outro — kapal Utsmani menuju cakrawala + tanda tanya emas
// ============================================================================
export function createCh6OutroScene(): Ch6SceneController {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xf4c98c, 0.0065);
  scene.fog = fog;
  addSky(scene, 'sunset');

  scene.add(new THREE.HemisphereLight(0xffe0b0, 0x40566a, 1.2));
  const sun = new THREE.DirectionalLight(0xffc27a, 1.8);
  sun.position.set(0, 12, -80);
  scene.add(sun);

  const water = createOceanWater(0x3b6f8c, createWaterNormalTexture());
  scene.add(water.mesh);

  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  sunOrb.position.set(0, 7, -150);
  scene.add(sunOrb);

  // Sun-road glitter
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 64;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  const grad = rctx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, 'rgba(255,214,120,0)');
  grad.addColorStop(0.5, 'rgba(255,214,120,0.85)');
  grad.addColorStop(1, 'rgba(255,214,120,0)');
  rctx.fillStyle = grad;
  rctx.fillRect(0, 0, 64, 256);
  const roadTex = new THREE.CanvasTexture(roadCanvas);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 155),
    new THREE.MeshBasicMaterial({ map: roadTex, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.12, -75);
  scene.add(road);

  // Hero ship (bow default +Z, so rotate PI to head toward the horizon -Z)
  const hero = createWarship({ faction: 'ottoman', length: 13, width: 4.2, withSails: true, withCrew: true, oarCountPerSide: 6 });
  hero.root.rotation.y = Math.PI / 2; // bow (+X) turned toward the horizon (-Z)
  scene.add(hero.root);

  const distant: THREE.Group[] = [];
  const dpos: [number, number, number][] = [
    [-16, -34, 0.8],
    [18, -48, 0.7],
    [-30, -66, 0.6],
    [34, -82, 0.55],
  ];
  for (const [dx, dz, sc] of dpos) {
    const d = createWarship({ faction: 'ottoman', length: 13 * sc, width: 4.2 * sc, withSails: true, withCrew: false, oarCountPerSide: 0 });
    d.root.rotation.y = Math.PI / 2;
    d.root.position.set(dx, 0.1, dz);
    scene.add(d.root);
    distant.push(d.root);
  }

  // Golden 3D question mark
  const qMark = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.5, 1.6, 0),
    new THREE.Vector3(-1.5, 3.0, 0),
    new THREE.Vector3(0, 4.1, 0),
    new THREE.Vector3(1.5, 3.1, 0),
    new THREE.Vector3(0.9, 1.6, 0),
    new THREE.Vector3(0, 0.6, 0),
    new THREE.Vector3(0, -0.7, 0),
  ]);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.85, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.55 });
  qMark.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.42, 12, false), goldMat));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 16), goldMat);
  dot.position.set(0, -2.0, 0);
  qMark.add(dot);
  qMark.scale.setScalar(0.84);
  scene.add(qMark);
  const qLight = new THREE.PointLight(0xffd45c, 40, 40, 1.4);
  scene.add(qLight);

  return {
    scene,
    update(t, camera) {
      water.update(t);
      const hz = -t * 0.9;
      hero.root.position.set(0, 0.25 + Math.sin(t * 1.4) * 0.12, hz);
      hero.root.rotation.z = Math.sin(t * 1.1) * 0.02;
      distant.forEach((d, i) => {
        d.position.y = 0.1 + Math.sin(t * 1.2 + i) * 0.1;
      });

      qMark.position.set(4.8, 7.2 + Math.sin(t * 1.8) * 0.35, hz - 2);
      qMark.rotation.y = t * 0.8;
      qLight.position.set(4.8, 8.2, hz + 1);

      // slow pull-back hero shot, keeping golden '?' cleanly in open golden sky below top red HUD banner
      const u = smooth(t / 22.9);
      camera.position.set(lerp(8.5, 16, u), lerp(6.8, 14.0, u), lerp(hz + 18, hz + 48, u));
      camera.lookAt(1.2, lerp(6.2, 7.4, u), hz - 4);
      fog.density = lerp(0.0075, 0.0045, u);
    },
  };
}
