import * as THREE from 'three';
import { addInkOutline } from './outline';
import {
  ArmorStyle,
  FaceExpression,
  createFaceTexture,
  createTorsoTexture,
} from './textures';

export type HeadgearType =
  | 'hairCap'
  | 'byzantineHelmet'
  | 'turban'
  | 'sultanTurban'
  | 'glasses'
  | 'none';

export interface BeanCharacterOptions {
  armor: ArmorStyle;
  headgear: HeadgearType;
  expression?: FaceExpression;
  withBucket?: boolean;
}

/**
 * High-smoothness 2-part Bean Character matching the exact Setau Kita silhouette:
 * - Plump smooth spherical cream-white head (32x24)
 * - Smooth oval armored/tunic torso (28 radial segments) right underneath
 * - Crisp dark ink outlines + articulated smooth stick limbs + modular headgear
 */
export class BeanCharacter {
  public readonly root = new THREE.Group();
  public readonly bodyGroup = new THREE.Group();
  public readonly headGroup = new THREE.Group();
  public readonly leftShoulder = new THREE.Group();
  public readonly rightShoulder = new THREE.Group();
  public readonly leftElbow = new THREE.Group();
  public readonly rightElbow = new THREE.Group();
  public readonly leftHip = new THREE.Group();
  public readonly rightHip = new THREE.Group();
  public readonly leftKnee = new THREE.Group();
  public readonly rightKnee = new THREE.Group();
  public readonly bucketGroup = new THREE.Group();

  private faceMesh: THREE.Mesh;

  constructor(opts: BeanCharacterOptions) {
    this.root.add(this.bodyGroup);

    // 1. Smooth Oval Armored/Tunic Torso (100% costume coverage, zero bleed!)
    const torsoGeo = new THREE.CapsuleGeometry(0.255, 0.36, 16, 28);
    const torsoMat = new THREE.MeshStandardMaterial({
      map: createTorsoTexture(opts.armor),
      roughness: 0.72,
      metalness: opts.armor === 'byzantineBlue' ? 0.14 : 0.04,
    });
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.position.y = 0.88;
    torsoMesh.rotation.y = -Math.PI / 2;
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    addInkOutline(torsoMesh, 1.042);
    this.bodyGroup.add(torsoMesh);

    // 2. Smooth Plump Spherical Cream-White Head
    this.headGroup.position.set(0, 1.38, 0);
    this.bodyGroup.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.32, 32, 24);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xf6f1eb,
      roughness: 0.78,
      metalness: 0.0,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.scale.set(1.0, 0.96, 0.98);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    addInkOutline(headMesh, 1.04);
    this.headGroup.add(headMesh);

    // 3. Curved 2D Cartoon Face Decal hugging front (+Z) of head
    // In Three.js SphereGeometry, phi=PI/2 points along +Z!
    const faceGeo = new THREE.SphereGeometry(
      0.324,
      20,
      16,
      Math.PI * 0.26,
      Math.PI * 0.48,
      Math.PI * 0.30,
      Math.PI * 0.44
    );
    const faceMat = new THREE.MeshBasicMaterial({
      map: createFaceTexture(opts.expression ?? 'neutral'),
      transparent: true,
      depthWrite: false,
    });
    this.faceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.faceMesh.scale.set(1.0, 0.96, 0.98);
    this.headGroup.add(this.faceMesh);

    // 4. Modular Smooth Headgear
    this.buildHeadgear(opts.headgear);

    // 5. Smooth Articulated Black Stick-Figure Limbs (12-segment tubes)
    const limbMat = new THREE.MeshStandardMaterial({
      color: 0x141414,
      roughness: 0.85,
      metalness: 0.0,
    });
    const armGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.28, 12);
    const legGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.28, 12);
    const jointGeo = new THREE.SphereGeometry(0.026, 12, 10);
    const handGeo = new THREE.SphereGeometry(0.036, 12, 10);

    // Left Arm
    this.leftShoulder.position.set(-0.245, 1.02, 0.0);
    const lUpperArm = new THREE.Mesh(armGeo, limbMat);
    lUpperArm.position.y = -0.14;
    lUpperArm.castShadow = true;
    this.leftShoulder.add(lUpperArm);
    this.leftElbow.position.set(0, -0.28, 0);
    this.leftElbow.add(new THREE.Mesh(jointGeo, limbMat));
    const lForeArm = new THREE.Mesh(armGeo, limbMat);
    lForeArm.position.y = -0.14;
    lForeArm.castShadow = true;
    this.leftElbow.add(lForeArm);
    const lHand = new THREE.Mesh(handGeo, limbMat);
    lHand.position.y = -0.28;
    this.leftElbow.add(lHand);
    this.leftShoulder.add(this.leftElbow);
    this.bodyGroup.add(this.leftShoulder);

    // Right Arm
    this.rightShoulder.position.set(0.245, 1.02, 0.0);
    const rUpperArm = new THREE.Mesh(armGeo, limbMat);
    rUpperArm.position.y = -0.14;
    rUpperArm.castShadow = true;
    this.rightShoulder.add(rUpperArm);
    this.rightElbow.position.set(0, -0.28, 0);
    this.rightElbow.add(new THREE.Mesh(jointGeo, limbMat));
    const rForeArm = new THREE.Mesh(armGeo, limbMat);
    rForeArm.position.y = -0.14;
    rForeArm.castShadow = true;
    this.rightElbow.add(rForeArm);
    const rHand = new THREE.Mesh(handGeo, limbMat);
    rHand.position.y = -0.28;
    this.rightElbow.add(rHand);
    this.rightShoulder.add(this.rightElbow);
    this.bodyGroup.add(this.rightShoulder);

    // Left Leg
    this.leftHip.position.set(-0.10, 0.54, 0);
    const lThigh = new THREE.Mesh(legGeo, limbMat);
    lThigh.position.y = -0.14;
    lThigh.castShadow = true;
    this.leftHip.add(lThigh);
    this.leftKnee.position.set(0, -0.28, 0);
    this.leftKnee.add(new THREE.Mesh(jointGeo, limbMat));
    const lShin = new THREE.Mesh(legGeo, limbMat);
    lShin.position.y = -0.14;
    lShin.castShadow = true;
    this.leftKnee.add(lShin);
    const lFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 6, 10), limbMat);
    lFoot.rotation.x = Math.PI / 2;
    lFoot.position.set(0, -0.27, 0.035);
    this.leftKnee.add(lFoot);
    this.leftHip.add(this.leftKnee);
    this.bodyGroup.add(this.leftHip);

    // Right Leg
    this.rightHip.position.set(0.10, 0.54, 0);
    const rThigh = new THREE.Mesh(legGeo, limbMat);
    rThigh.position.y = -0.14;
    rThigh.castShadow = true;
    this.rightHip.add(rThigh);
    this.rightKnee.position.set(0, -0.28, 0);
    this.rightKnee.add(new THREE.Mesh(jointGeo, limbMat));
    const rShin = new THREE.Mesh(legGeo, limbMat);
    rShin.position.y = -0.14;
    rShin.castShadow = true;
    this.rightKnee.add(rShin);
    const rFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 6, 10), limbMat);
    rFoot.rotation.x = Math.PI / 2;
    rFoot.position.set(0, -0.27, 0.035);
    this.rightKnee.add(rFoot);
    this.rightHip.add(this.rightKnee);
    this.bodyGroup.add(this.rightHip);

    // 6. Optional Wooden Bucket
    if (opts.withBucket) {
      this.buildBucket();
      this.bodyGroup.add(this.bucketGroup);
    }
  }

  private buildHeadgear(type: HeadgearType) {
    if (type === 'hairCap') {
      const hairGeo = new THREE.SphereGeometry(
        0.334,
        28,
        18,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.44
      );
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x3b2314,
        roughness: 0.85,
      });
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 0.02, -0.01);
      hair.castShadow = true;
      addInkOutline(hair, 1.04);
      this.headGroup.add(hair);
    } else if (type === 'byzantineHelmet') {
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0x8994a3,
        roughness: 0.28,
        metalness: 0.78,
      });
      const darkSkirtMat = new THREE.MeshStandardMaterial({
        color: 0x22252d,
        roughness: 0.75,
        metalness: 0.25,
        side: THREE.DoubleSide,
      });

      // Smooth conical-domed steel helmet
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
        metalMat
      );
      dome.position.set(0, 0.04, 0);
      dome.castShadow = true;
      addInkOutline(dome, 1.038);
      this.headGroup.add(dome);

      // Sleek top spike
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 14), metalMat);
      spike.position.set(0, 0.44, 0);
      addInkOutline(spike, 1.07);
      this.headGroup.add(spike);

      // Polished brow rim
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.338, 0.022, 10, 28), metalMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.05, 0);
      this.headGroup.add(rim);

      // Dark curved hair/aventail framing sides & back of white face cleanly
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.335, 0.365, 0.24, 24, 1, true, Math.PI * 0.34, Math.PI * 1.32),
        darkSkirtMat
      );
      skirt.position.set(0, -0.06, -0.01);
      this.headGroup.add(skirt);
    } else if (type === 'turban') {
      const clothMat = new THREE.MeshStandardMaterial({
        color: 0xf4efe8,
        roughness: 0.82,
      });
      const topWrap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), clothMat);
      topWrap.scale.set(1.08, 0.68, 1.08);
      topWrap.position.set(0, 0.16, 0);
      topWrap.castShadow = true;
      addInkOutline(topWrap, 1.04);
      this.headGroup.add(topWrap);

      const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.088, 14, 26), clothMat);
      rimBand.rotation.x = Math.PI / 2;
      rimBand.position.set(0, 0.09, 0);
      addInkOutline(rimBand, 1.045);
      this.headGroup.add(rimBand);
    } else if (type === 'sultanTurban') {
      // Iconic Ottoman Sultan Muhammad Al-Fatih tall crimson taj + white wrapped turban + gold jewel
      const whiteCloth = new THREE.MeshStandardMaterial({ color: 0xf7f3ed, roughness: 0.8 });
      const redVelvet = new THREE.MeshStandardMaterial({ color: 0x9e1b24, roughness: 0.72 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.82 });

      const taj = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.42, 20), redVelvet);
      taj.position.set(0, 0.28, 0);
      addInkOutline(taj, 1.045);
      this.headGroup.add(taj);

      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.11, 14, 28), whiteCloth);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.set(0, 0.12, 0);
      addInkOutline(wrap, 1.045);
      this.headGroup.add(wrap);

      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
      jewel.position.set(0, 0.17, 0.38);
      this.headGroup.add(jewel);
    } else if (type === 'glasses') {
      // Neat dark hair cap + round black scientist glasses
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.33, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
        new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.85 })
      );
      hair.position.set(0, 0.02, -0.01);
      addInkOutline(hair, 1.04);
      this.headGroup.add(hair);

      const frameMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const leftLens = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.013, 8, 20), frameMat);
      leftLens.position.set(-0.095, 0.01, 0.325);
      const rightLens = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.013, 8, 20), frameMat);
      rightLens.position.set(0.095, 0.01, 0.325);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.016), frameMat);
      bridge.position.set(0, 0.01, 0.328);
      this.headGroup.add(leftLens, rightLens, bridge);
    }
  }

  private buildBucket() {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x915725,
      roughness: 0.78,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2e,
      roughness: 0.42,
      metalness: 0.72,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x56b9f5,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.135, 0.30, 20), woodMat);
    body.castShadow = true;
    addInkOutline(body, 1.055);
    this.bucketGroup.add(body);

    const bandTop = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.012, 10, 24), ironMat);
    bandTop.rotation.x = Math.PI / 2;
    bandTop.position.y = 0.09;
    this.bucketGroup.add(bandTop);

    const bandBot = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.012, 10, 24), ironMat);
    bandBot.rotation.x = Math.PI / 2;
    bandBot.position.y = -0.07;
    this.bucketGroup.add(bandBot);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.012, 10, 20, Math.PI),
      ironMat
    );
    handle.position.y = 0.14;
    this.bucketGroup.add(handle);

    const water = new THREE.Mesh(new THREE.CircleGeometry(0.165, 20), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.11;
    this.bucketGroup.add(water);

    this.bucketGroup.position.set(0.0, 0.76, 0.46);
  }

  public setExpression(expression: FaceExpression) {
    const mat = this.faceMesh.material as THREE.MeshBasicMaterial;
    mat.map = createFaceTexture(expression);
    mat.needsUpdate = true;
  }

  public setIdle(t: number, phase = 0) {
    this.bodyGroup.position.y = Math.sin(t * 2.5 + phase) * 0.012;
    this.bodyGroup.rotation.x = 0;
    this.leftShoulder.rotation.set(0.1, 0, 0.16);
    this.rightShoulder.rotation.set(0.1, 0, -0.16);
    this.leftElbow.rotation.set(-0.2, 0, 0);
    this.rightElbow.rotation.set(-0.2, 0, 0);
    this.leftHip.rotation.set(0, 0, 0);
    this.rightHip.rotation.set(0, 0, 0);
    this.leftKnee.rotation.set(0, 0, 0);
    this.rightKnee.rotation.set(0, 0, 0);
  }

  public setWalk(t: number, speed = 7.2) {
    const s = Math.sin(t * speed);
    const c = Math.cos(t * speed);
    this.bodyGroup.position.y = Math.abs(c) * 0.04;
    this.bodyGroup.rotation.x = 0.04;

    this.leftHip.rotation.x = s * 0.52;
    this.rightHip.rotation.x = -s * 0.52;
    this.leftKnee.rotation.x = Math.max(0, -s * 0.52);
    this.rightKnee.rotation.x = Math.max(0, s * 0.52);

    this.leftShoulder.rotation.set(-s * 0.34, 0, 0.14);
    this.rightShoulder.rotation.set(s * 0.34, 0, -0.14);
    this.leftElbow.rotation.set(-0.28, 0, 0);
    this.rightElbow.rotation.set(-0.28, 0, 0);
  }

  public setPourBucket(pourProgress: number, walkT = 0, isWalking = false) {
    const p = THREE.MathUtils.clamp(pourProgress, 0, 1);

    if (isWalking) {
      this.setWalk(walkT, 7.2);
      this.rightShoulder.rotation.set(-0.32, 0, -0.12);
      this.rightElbow.rotation.set(-0.42, 0, 0);
      this.bucketGroup.position.set(0.26, 0.66 + Math.abs(Math.cos(walkT * 7.2)) * 0.035, 0.34);
      this.bucketGroup.rotation.set(0.06, 0, 0);
      return;
    }

    this.bodyGroup.position.y = 0;
    this.bodyGroup.rotation.x = p * 0.14;
    this.leftHip.rotation.set(-p * 0.14, 0, 0);
    this.rightHip.rotation.set(-p * 0.14, 0, 0);
    this.leftKnee.rotation.set(0.08, 0, 0);
    this.rightKnee.rotation.set(0.08, 0, 0);

    const lift = -0.52 - p * 0.62;
    this.leftShoulder.rotation.set(lift, 0.24, 0.08);
    this.rightShoulder.rotation.set(lift, -0.24, -0.08);
    this.leftElbow.rotation.set(-0.42 + p * 0.22, 0, 0);
    this.rightElbow.rotation.set(-0.42 + p * 0.22, 0, 0);

    this.bucketGroup.position.set(0, 0.76 + p * 0.24, 0.44 + p * 0.18);
    this.bucketGroup.rotation.set(p * 1.9, 0, 0);
  }

  public setRow(t: number, phase = 0) {
    const s = Math.sin(t * 3.8 + phase);
    this.bodyGroup.rotation.x = 0.12 + s * 0.22;
    this.leftShoulder.rotation.set(-0.85 + s * 0.35, 0.2, 0.1);
    this.rightShoulder.rotation.set(-0.85 + s * 0.35, -0.2, -0.1);
    this.leftElbow.rotation.set(-0.4, 0, 0);
    this.rightElbow.rotation.set(-0.4, 0, 0);
    this.leftHip.rotation.set(-0.9, 0, 0);
    this.rightHip.rotation.set(-0.9, 0, 0);
    this.leftKnee.rotation.set(0.9, 0, 0);
    this.rightKnee.rotation.set(0.9, 0, 0);
  }

  public setPanic(t: number, phase = 0) {
    const s = Math.sin(t * 14 + phase);
    this.bodyGroup.position.y = Math.abs(s) * 0.07;
    this.bodyGroup.rotation.z = s * 0.07;
    this.leftShoulder.rotation.set(-2.15 + s * 0.38, 0, 0.42);
    this.rightShoulder.rotation.set(-2.15 - s * 0.38, 0, -0.42);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightElbow.rotation.set(-0.35, 0, 0);
    this.leftHip.rotation.set(s * 0.26, 0, 0);
    this.rightHip.rotation.set(-s * 0.26, 0, 0);
  }

  /**
   * 1-of-1 Exaggerated Laughing Pose (leaning forward, clutching belly / pointing mockingly, shaking shoulders!)
   */
  public setLaughBend(t: number, phase = 0) {
    const bounce = Math.sin(t * 16 + phase);
    this.bodyGroup.position.y = Math.abs(bounce) * 0.055;
    this.bodyGroup.rotation.x = 0.24 + bounce * 0.09;
    this.bodyGroup.rotation.z = Math.cos(t * 8 + phase) * 0.06;
    this.leftShoulder.rotation.set(-0.65, 0.45, 0.25);
    this.leftElbow.rotation.set(-0.85, 0, 0);
    this.rightShoulder.rotation.set(-1.35 + bounce * 0.2, -0.15, -0.18);
    this.rightElbow.rotation.set(-0.1, 0, 0);
    this.leftHip.rotation.set(-0.18, 0, 0);
    this.rightHip.rotation.set(-0.18, 0, 0);
  }

  /**
   * 1-of-1 Slapstick Fall-Backward Laughing Pose (tipping back with legs kicking up in the air!)
   */
  public setLaughFallBack(t: number, phase = 0) {
    const kick = Math.sin(t * 18 + phase);
    this.bodyGroup.position.y = 0.14;
    this.bodyGroup.rotation.x = -1.05 + kick * 0.08;
    this.bodyGroup.rotation.z = 0.12;
    this.leftShoulder.rotation.set(-1.9 + kick * 0.3, 0, 0.45);
    this.rightShoulder.rotation.set(-1.9 - kick * 0.3, 0, -0.45);
    this.leftHip.rotation.set(-1.1 + kick * 0.35, 0, 0);
    this.rightHip.rotation.set(-1.1 - kick * 0.35, 0, 0);
    this.leftKnee.rotation.set(0.35, 0, 0);
    this.rightKnee.rotation.set(0.35, 0, 0);
  }

  /**
   * 1-of-1 Decisive Command / Proud Gesture Pose (pointing boldly toward a target!)
   */
  public setPointCommand(t: number, phase = 0) {
    const breath = Math.sin(t * 3.0 + phase);
    this.bodyGroup.position.y = breath * 0.015;
    this.bodyGroup.rotation.x = 0.08;
    this.bodyGroup.rotation.z = 0;
    this.leftShoulder.rotation.set(0.15, 0, 0.22);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightShoulder.rotation.set(-1.42 + breath * 0.06, -0.15, -0.12);
    this.rightElbow.rotation.set(-0.08, 0, 0);
    this.leftHip.rotation.set(-0.1, 0, 0);
    this.rightHip.rotation.set(0.1, 0, 0);
  }

  /**
   * 1-of-1 Exhausted / Slumped Pose (drooped shoulders, head down, heavy arms)
   */
  public setSlumpExhausted(t: number, phase = 0) {
    const sigh = Math.sin(t * 2.2 + phase);
    this.bodyGroup.position.y = -0.04 + sigh * 0.02;
    this.bodyGroup.rotation.x = 0.28 + sigh * 0.04;
    this.bodyGroup.rotation.z = 0.04;
    this.leftShoulder.rotation.set(0.35, 0, 0.12);
    this.rightShoulder.rotation.set(0.35, 0, -0.12);
    this.leftElbow.rotation.set(-0.15, 0, 0);
    this.rightElbow.rotation.set(-0.15, 0, 0);
    this.leftHip.rotation.set(-0.12, 0, 0);
    this.rightHip.rotation.set(-0.12, 0, 0);
  }

  /**
   * 1-of-1 Frantic Work-Carry Pose (running fast with both arms raised carrying heavy timber/barrels!)
   */
  public setWorkCarry(t: number, speed = 9.5) {
    this.setWalk(t, speed);
    this.bodyGroup.rotation.x = 0.16;
    this.leftShoulder.rotation.set(-1.35, 0.25, 0.15);
    this.rightShoulder.rotation.set(-1.35, -0.25, -0.15);
    this.leftElbow.rotation.set(-0.55, 0, 0);
    this.rightElbow.rotation.set(-0.55, 0, 0);
  }
}
