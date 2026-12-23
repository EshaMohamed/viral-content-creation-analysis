import * as THREE from "three";

export type WorkerRobotTheme = "purple" | "gold" | "green";

export interface AnimatedWorkerRobot {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  baseAccentHex: string;
  baseEmissiveHex: string;
  phase: number;
  baseHeadY: number;
  disposeExtras: () => void;
}

interface WorkerPalette {
  shell: string;
  shellMetalness: number;
  shellRoughness: number;
  trim: string;
  accent: string;
  accentEmissive: string;
}

const WORKER_PALETTES: Record<WorkerRobotTheme, WorkerPalette> = {
  purple: {
    shell: "#DEDFE4",
    shellMetalness: 0.62,
    shellRoughness: 0.24,
    trim: "#8B0000",
    accent: "#FF1744",
    accentEmissive: "#E0123A",
  },
  gold: {
    shell: "#E8D5D5",
    shellMetalness: 0.64,
    shellRoughness: 0.22,
    trim: "#6E0B18",
    accent: "#FF4569",
    accentEmissive: "#FF1744",
  },
  green: {
    shell: "#D8DADE",
    shellMetalness: 0.62,
    shellRoughness: 0.24,
    trim: "#4A0E16",
    accent: "#FF1744",
    accentEmissive: "#B80F2D",
  },
};

export interface CreateWorkerRobotOptions {
  x: number;
  z: number;
  yaw: number;
  theme: WorkerRobotTheme;
  phase: number;
  contactShadowMat: THREE.MeshBasicMaterial;
  castShadow: boolean;
}

/**
 * Builds a rounded metallic chibi AI worker robot inspired by the user's reference:
 * glossy dark visor with two expressive glowing oval eyes, glowing headphone ear-cups,
 * arched helmet crown trim, rounded chest core badge, articulated arms & grounded boots.
 */
export function createWorkerRobot({
  x,
  z,
  yaw,
  theme,
  phase,
  contactShadowMat,
  castShadow,
}: CreateWorkerRobotOptions): AnimatedWorkerRobot {
  const palette = WORKER_PALETTES[theme];

  const shellMat = new THREE.MeshStandardMaterial({
    color: palette.shell,
    metalness: palette.shellMetalness,
    roughness: palette.shellRoughness,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    metalness: 0.45,
    roughness: 0.34,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: "#2B3445",
    metalness: 0.4,
    roughness: 0.5,
  });
  const visorGlassMat = new THREE.MeshStandardMaterial({
    color: "#0F1522",
    metalness: 0.28,
    roughness: 0.14,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accentEmissive,
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.05,
  });

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  group.name = `viraliq-worker-${theme}`;

  // Soft contact shadow grounded flush at floor
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 28),
    contactShadowMat,
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  group.add(shadowDisc);

  // Cute sturdy boots & legs grounded cleanly at y = 0
  for (const side of [-1, 1] as const) {
    const bootBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.105, 0.07, 18),
      jointMat,
    );
    bootBase.position.set(side * 0.105, 0.035, 0.02);
    bootBase.castShadow = castShadow;
    group.add(bootBase);

    const bootToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 16, 12),
      shellMat,
    );
    bootToe.scale.set(0.95, 0.62, 1.18);
    bootToe.position.set(side * 0.105, 0.052, 0.055);
    bootToe.castShadow = castShadow;
    group.add(bootToe);

    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.11, 6, 12),
      shellMat,
    );
    leg.position.set(side * 0.105, 0.165, 0);
    leg.castShadow = castShadow;
    group.add(leg);

    const kneeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.012, 8, 18),
      trimMat,
    );
    kneeRing.rotation.x = Math.PI / 2;
    kneeRing.position.set(side * 0.105, 0.125, 0);
    group.add(kneeRing);
  }

  // Sculpted waist joint & rounded compact torso
  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.15, 0.09, 22),
    jointMat,
  );
  waist.position.y = 0.285;
  group.add(waist);

  const beltRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.016, 10, 28),
    trimMat,
  );
  beltRing.rotation.x = Math.PI / 2;
  beltRing.position.y = 0.315;
  group.add(beltRing);

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.195, 0.16, 10, 22),
    shellMat,
  );
  torso.scale.set(1.06, 1.0, 0.92);
  torso.position.y = 0.49;
  torso.castShadow = castShadow;
  group.add(torso);

  // Chest bezel + glowing circular core indicator
  const chestPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.094, 0.035, 22),
    jointMat,
  );
  chestPlate.rotation.x = Math.PI / 2;
  chestPlate.position.set(0, 0.515, 0.175);
  group.add(chestPlate);

  const chestRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.014, 10, 24),
    glowMat,
  );
  chestRing.position.set(0, 0.515, 0.196);
  group.add(chestRing);

  const chestCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 14, 12),
    glowMat,
  );
  chestCore.position.set(0, 0.515, 0.196);
  group.add(chestCore);

  // Shoulder collar trim
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.022, 10, 24),
    jointMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.675;
  group.add(collar);

  // Articulated rounded arms with wrist glow rings & cute glove hands
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.245, 0.585, 0);

    const shoulderBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 14),
      jointMat,
    );
    pivot.add(shoulderBall);

    const shoulderCap = new THREE.Mesh(
      new THREE.TorusGeometry(0.06, 0.014, 8, 18),
      trimMat,
    );
    shoulderCap.rotation.y = Math.PI / 2;
    shoulderCap.position.x = side * 0.02;
    pivot.add(shoulderCap);

    const armSegment = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.16, 8, 14),
      shellMat,
    );
    armSegment.position.set(side * 0.02, -0.125, 0.045);
    armSegment.rotation.x = -0.35;
    armSegment.rotation.z = side * 0.12;
    armSegment.castShadow = castShadow;
    pivot.add(armSegment);

    const wristRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.046, 0.011, 8, 18),
      glowMat,
    );
    wristRing.rotation.x = Math.PI / 2 - 0.35;
    wristRing.position.set(side * 0.035, -0.215, 0.08);
    pivot.add(wristRing);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 14, 12),
      jointMat,
    );
    hand.scale.set(0.92, 0.95, 1.08);
    hand.position.set(side * 0.038, -0.255, 0.095);
    pivot.add(hand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  // Oversized cute rounded helmet head (reference signature proportions)
  const baseHeadY = 0.94;
  const head = new THREE.Group();
  head.position.set(0, baseHeadY, 0);

  const headDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 28, 22),
    shellMat,
  );
  headDome.scale.set(1.08, 0.94, 0.98);
  headDome.castShadow = castShadow;
  head.add(headDome);

  // Subtle arched crown trim stripe over the helmet
  const crownArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.236, 0.02, 10, 28, Math.PI),
    trimMat,
  );
  crownArch.scale.set(1.0, 0.94, 1.0);
  crownArch.position.set(0, 0.01, -0.01);
  crownArch.rotation.y = Math.PI / 2;
  head.add(crownArch);

  // Glossy dark curved visor frame bezel
  const visorBezel = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.175, 10, 20),
    trimMat,
  );
  visorBezel.rotation.z = Math.PI / 2;
  visorBezel.scale.set(0.92, 1.0, 0.42);
  visorBezel.position.set(0, -0.005, 0.195);
  head.add(visorBezel);

  const visorScreen = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.098, 0.155, 10, 20),
    visorGlassMat,
  );
  visorScreen.rotation.z = Math.PI / 2;
  visorScreen.scale.set(0.92, 1.0, 0.35);
  visorScreen.position.set(0, -0.005, 0.214);
  head.add(visorScreen);

  // Two expressive glowing oval eyes (matching reference robots)
  const makeEye = (ex: number) => {
    const eye = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.032, 8, 16),
      glowMat,
    );
    eye.scale.set(0.92, 1.0, 0.45);
    eye.position.set(ex, 0.0, 0.252);
    return eye;
  };
  const leftEye = makeEye(-0.072);
  const rightEye = makeEye(0.072);
  head.add(leftEye, rightEye);

  // Signature glowing round side headphone ear-cups
  for (const side of [-1, 1] as const) {
    const earOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.072, 24),
      jointMat,
    );
    earOuter.rotation.z = Math.PI / 2;
    earOuter.position.set(side * 0.262, -0.005, 0);
    earOuter.castShadow = castShadow;
    head.add(earOuter);

    const earTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.076, 0.08, 22),
      shellMat,
    );
    earTrim.rotation.z = Math.PI / 2;
    earTrim.position.set(side * 0.268, -0.005, 0);
    head.add(earTrim);

    const earRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 10, 24),
      glowMat,
    );
    earRing.rotation.y = Math.PI / 2;
    earRing.position.set(side * 0.305, -0.005, 0);
    head.add(earRing);

    const earDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 12, 10),
      glowMat,
    );
    earDot.position.set(side * 0.304, -0.005, 0);
    head.add(earDot);
  }

  group.add(head);

  const disposeExtras = () => {
    shellMat.dispose();
    trimMat.dispose();
    jointMat.dispose();
    visorGlassMat.dispose();
    glowMat.dispose();
  };

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftEye,
    rightEye,
    glowMat,
    baseAccentHex: palette.accent,
    baseEmissiveHex: palette.accentEmissive,
    phase,
    baseHeadY,
    disposeExtras,
  };
}
