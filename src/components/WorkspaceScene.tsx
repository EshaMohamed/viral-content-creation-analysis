import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  computeRobotMotion,
  computeScoreBarHeights,
  getActivityProfile,
  type StudioScoreValues,
  type WorkspaceActivity,
} from "./workspace3d/activityState.ts";
import { LabMonitorTexture } from "./workspace3d/labMonitor.ts";
import {
  createWorkerRobot,
  type AnimatedWorkerRobot,
} from "./workspace3d/robotBuilder.ts";
import type { ContentLanguage } from "../types/viraliq.ts";
import { resolveHandoffPacketTransform } from "../utils/pipeline.ts";
import {
  DEFAULT_CAMERA_POS,
  DEFAULT_TARGET,
  WORKSPACE_ZONES,
  computeCardTrackPoint,
  type WorkspaceSectionId,
  type WorkspaceZoneConfig,
} from "./workspace3d/sceneHelpers.ts";

export type RobotExpression =
  | "idle"
  | "working"
  | "thinking"
  | "waiting"
  | "success"
  | "error";

interface WorkspaceSceneProps {
  onSelectZone?: (section: WorkspaceSectionId) => void;
  heightClassName?: string;
  activity?: WorkspaceActivity;
  statusMessage?: string;
  scoreValues?: StudioScoreValues | null;
  activeLanguage?: ContentLanguage | null;
  compact?: boolean;
  autoFocusActivity?: boolean;
  scriptText?: string;
  stageCode?: string;
  stageLabel?: string;
  stageProgress?: number;
  robotExpression?: RobotExpression;
  sceneCount?: number;
  highQuality?: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createTargetIconTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 176;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#101018";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 10;
    for (const r of [62, 40, 18]) {
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMiniChartTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 176;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#101018";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const bars = [
      { x: 42, h: 48, color: "#EF4444" },
      { x: 84, h: 86, color: "#F5B942" },
      { x: 126, h: 68, color: "#EF4444" },
      { x: 168, h: 112, color: "#F5B942" },
    ];
    for (const bar of bars) {
      ctx.fillStyle = bar.color;
      ctx.fillRect(bar.x, 148 - bar.h, 28, bar.h);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 148);
    ctx.lineTo(228, 148);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, "rgba(0,0,0,0.68)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function WorkspaceScene({
  onSelectZone,
  heightClassName = "h-[360px] sm:h-[460px] lg:h-[520px]",
  activity = "idle",
  statusMessage,
  scoreValues = null,
  activeLanguage = null,
  compact = false,
  autoFocusActivity = false,
  scriptText = "",
  stageCode = "STANDBY",
  stageLabel = "AI Lab Ready",
  stageProgress = 0,
  robotExpression = "idle",
  sceneCount = 0,
  highQuality = true,
}: WorkspaceSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;

  const activityRef = useRef<WorkspaceActivity>(activity);
  activityRef.current = activity;

  const scoreValuesRef = useRef<StudioScoreValues | null>(scoreValues);
  scoreValuesRef.current = scoreValues;

  const activeLanguageRef = useRef<ContentLanguage | null>(activeLanguage);
  activeLanguageRef.current = activeLanguage;

  const autoFocusRef = useRef(autoFocusActivity);
  autoFocusRef.current = autoFocusActivity;

  const monitorRef = useRef({
    scriptText,
    stageCode,
    stageLabel,
    stageProgress,
    robotExpression,
    sceneCount,
  });
  monitorRef.current = {
    scriptText,
    stageCode,
    stageLabel,
    stageProgress,
    robotExpression,
    sceneCount,
  };

  const highQualityRef = useRef(highQuality);
  highQualityRef.current = highQuality;

  const [hoveredZone, setHoveredZone] = useState<WorkspaceZoneConfig | null>(null);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [showControls, setShowControls] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth >= 640;
  });

  const autoRotateRef = useRef(isAutoRotate);
  autoRotateRef.current = isAutoRotate;

  const apiRef = useRef<{
    focusZone: (zone: WorkspaceZoneConfig, triggerScroll: boolean) => void;
    resetView: () => void;
    setAutoRotate: (value: boolean) => void;
    syncActivityCamera: (nextActivity: WorkspaceActivity) => void;
  } | null>(null);

  useEffect(() => {
    if (autoFocusRef.current) {
      apiRef.current?.syncActivityCamera(activity);
    }
  }, [activity]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "h" || e.key === "H") {
        setShowControls((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090909");
    scene.fog = new THREE.FogExp2("#090909", 0.025);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 520;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enablePan = false;
    controls.minDistance = 5.8;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minPolarAngle = 0.35;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !isSoftwareGl && !reducedMotion && autoRotateRef.current;
    controls.autoRotateSpeed = 0.45;
    controls.update();

    // Cinematic Cyber Red studio lighting with crisp white front key readability
    scene.add(new THREE.AmbientLight("#F5F5F5", 0.44));
    scene.add(new THREE.HemisphereLight("#F5F5F5", "#2B0B10", 0.78));

    const keyLight = new THREE.DirectionalLight("#FFFFFF", 1.32);
    keyLight.position.set(5.5, 9.5, 7);
    if (!isSoftwareGl && highQualityRef.current) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#FF1744", 0.54);
    fillLight.position.set(-5.8, 4.6, 4.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#8B0000", 0.65);
    rimLight.position.set(2.5, 4.8, -6);
    scene.add(rimLight);

    // Obsidian studio floor & subtle deep-red architectural grid
    const floorMat = new THREE.MeshStandardMaterial({
      color: "#111113",
      roughness: 0.78,
      metalness: 0.14,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const grid = new THREE.GridHelper(18, 18, "#4A101B", "#210C10");
    grid.position.y = 0.012;
    scene.add(grid);

    const wallMat = new THREE.MeshStandardMaterial({
      color: "#0D0D0F",
      roughness: 0.9,
      metalness: 0.08,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 0.2), wallMat);
    backWall.position.set(0, 4.5, -6.4);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 9, 24), wallMat);
    leftWall.position.set(-6.4, 4.5, 0);
    scene.add(leftWall);

    // Shared materials
    const darkMetal = new THREE.MeshStandardMaterial({
      color: "#161619",
      roughness: 0.36,
      metalness: 0.74,
    });
    const slateMat = new THREE.MeshStandardMaterial({
      color: "#201E22",
      roughness: 0.58,
      metalness: 0.28,
    });
    const shadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    });

    const emissiveMaterials: Record<string, THREE.MeshStandardMaterial> = {
      purple: new THREE.MeshStandardMaterial({
        color: "#D91238",
        emissive: "#FF1744",
        emissiveIntensity: 0.42,
        roughness: 0.42,
        metalness: 0.16,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: "#8B0000",
        emissive: "#B30F2E",
        emissiveIntensity: 0.42,
        roughness: 0.4,
        metalness: 0.24,
      }),
      green: new THREE.MeshStandardMaterial({
        color: "#C21034",
        emissive: "#FF1744",
        emissiveIntensity: 0.38,
        roughness: 0.42,
        metalness: 0.16,
      }),
      red: new THREE.MeshStandardMaterial({
        color: "#D91238",
        emissive: "#FF1744",
        emissiveIntensity: 0.42,
        roughness: 0.42,
        metalness: 0.16,
      }),
      white: new THREE.MeshStandardMaterial({
        color: "#F5F5F5",
        emissive: "#F5F5F5",
        emissiveIntensity: 0.18,
        roughness: 0.45,
        metalness: 0.1,
      }),
    };

    const clickableTargets: Array<{ mesh: THREE.Object3D; zone: WorkspaceZoneConfig }> = [];
    const zoneRingMeshes = new Map<string, THREE.Mesh>();

    const registerZoneTarget = (obj: THREE.Object3D, zoneId: string) => {
      const zone = WORKSPACE_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      obj.userData.zoneId = zoneId;
      clickableTargets.push({ mesh: obj, zone });
    };

    // Exactly 3 sleek metallic chibi worker robots (Left Analysis, Center Coordinator, Right Script)
    const robots: AnimatedWorkerRobot[] = [];

    // 1. LEFT WORKSTATION: Purple image-cards analysis board
    const leftStation = new THREE.Group();
    leftStation.position.set(-2.35, 0, -1.35);

    const deskPad = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.05, 1.3),
      slateMat,
    );
    deskPad.position.y = 0.025;
    leftStation.add(deskPad);

    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.09, 0.85),
      darkMetal,
    );
    deskTop.position.set(0, 0.72, 0);
    deskTop.castShadow = !isSoftwareGl;
    deskTop.receiveShadow = !isSoftwareGl;
    leftStation.add(deskTop);

    const deskGlowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.025, 0.03),
      emissiveMaterials.purple,
    );
    deskGlowStrip.position.set(0, 0.67, 0.43);
    leftStation.add(deskGlowStrip);

    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.72), slateMat);
      leg.position.set(lx, 0.36, 0);
      leftStation.add(leg);
    }

    // Monitor board with 6 purple cards
    const boardStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.35, 0.12),
      darkMetal,
    );
    boardStand.position.set(0, 0.9, -0.25);
    leftStation.add(boardStand);

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.96, 0.08),
      darkMetal,
    );
    boardFrame.position.set(0, 1.38, -0.25);
    leftStation.add(boardFrame);

    const labMonitor = new LabMonitorTexture(512, 320);
    const screenMat = new THREE.MeshStandardMaterial({
      map: labMonitor.texture,
      emissiveMap: labMonitor.texture,
      emissive: "#FFFFFF",
      emissiveIntensity: 0.62,
      roughness: 0.25,
      metalness: 0.08,
    });
    const liveScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.86),
      screenMat,
    );
    liveScreenMesh.position.set(0, 1.38, -0.195);
    leftStation.add(liveScreenMesh);

    const leftZoneRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.05, 32),
      emissiveMaterials.purple,
    );
    leftZoneRing.rotation.x = -Math.PI / 2;
    leftZoneRing.position.set(0, 0.055, 0.05);
    leftStation.add(leftZoneRing);
    zoneRingMeshes.set("left-station", leftZoneRing);

    scene.add(leftStation);
    registerZoneTarget(leftStation, "left-station");

    // 2. CENTER HEXAGONAL PLATFORM: Flowchart hub
    const centerHub = new THREE.Group();
    centerHub.position.set(0, 0, 0);

    const hexBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.58, 1.76, 0.18, 6),
      darkMetal,
    );
    hexBase.position.y = 0.09;
    hexBase.castShadow = !isSoftwareGl;
    hexBase.receiveShadow = !isSoftwareGl;
    centerHub.add(hexBase);

    const hexTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.48, 0.12, 6),
      slateMat,
    );
    hexTop.position.y = 0.24;
    hexTop.receiveShadow = !isSoftwareGl;
    centerHub.add(hexTop);

    const hexGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.26, 1.34, 6),
      emissiveMaterials.gold,
    );
    hexGlowRing.rotation.x = -Math.PI / 2;
    hexGlowRing.rotation.z = Math.PI / 6;
    hexGlowRing.position.y = 0.308;
    centerHub.add(hexGlowRing);
    zoneRingMeshes.set("center-hub", hexGlowRing);

    // Flowchart nodes & gold connectors on hub
    const flowNodes: Array<{ pos: [number, number, number]; mat: THREE.MeshStandardMaterial }> = [
      { pos: [-0.55, 0.35, -0.45], mat: emissiveMaterials.purple },
      { pos: [0.55, 0.35, -0.45], mat: emissiveMaterials.gold },
      { pos: [0.72, 0.35, 0.18], mat: emissiveMaterials.green },
      { pos: [0, 0.35, 0.62], mat: emissiveMaterials.red },
      { pos: [-0.72, 0.35, 0.18], mat: emissiveMaterials.gold },
    ];
    for (const node of flowNodes) {
      const nMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.22), node.mat);
      nMesh.position.set(...node.pos);
      centerHub.add(nMesh);
    }

    for (let i = 0; i < flowNodes.length; i++) {
      const a = new THREE.Vector3(...flowNodes[i].pos);
      const b = new THREE.Vector3(...flowNodes[(i + 1) % flowNodes.length].pos);
      const dist = a.distanceTo(b);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const link = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.02, dist),
        emissiveMaterials.gold,
      );
      link.position.copy(mid);
      link.lookAt(b);
      centerHub.add(link);
    }

    // Floating holographic ring above central hub
    const holoRingMat = new THREE.MeshBasicMaterial({
      color: "#FF1744",
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const holoRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.97, 48),
      holoRingMat,
    );
    holoRing.rotation.x = -Math.PI / 2;
    holoRing.position.y = 0.72;
    centerHub.add(holoRing);

    scene.add(centerHub);
    registerZoneTarget(centerHub, "center-hub");

    // 3. RIGHT WORKSTATION: Green circuit monitor
    const rightStation = new THREE.Group();
    rightStation.position.set(2.35, 0, -1.35);

    const rDeskPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 1.3), slateMat);
    rDeskPad.position.y = 0.025;
    rightStation.add(rDeskPad);

    const rDeskTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.85), darkMetal);
    rDeskTop.position.set(0, 0.72, 0);
    rDeskTop.castShadow = !isSoftwareGl;
    rDeskTop.receiveShadow = !isSoftwareGl;
    rightStation.add(rDeskTop);

    const rGlowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.025, 0.03),
      emissiveMaterials.green,
    );
    rGlowStrip.position.set(0, 0.67, 0.43);
    rightStation.add(rGlowStrip);

    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.72), slateMat);
      leg.position.set(lx, 0.36, 0);
      rightStation.add(leg);
    }

    const rStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.12), darkMetal);
    rStand.position.set(0, 0.9, -0.25);
    rightStation.add(rStand);

    const rBoard = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.96, 0.08), darkMetal);
    rBoard.position.set(0, 1.38, -0.25);
    rightStation.add(rBoard);

    const rBacking = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.84, 0.02),
      new THREE.MeshStandardMaterial({ color: "#091310", roughness: 0.9 }),
    );
    rBacking.position.set(0, 1.38, -0.205);
    rightStation.add(rBacking);

    const circuitRows = [
      { y: 1.56, w: 0.96, x: -0.05 },
      { y: 1.38, w: 1.1, x: 0.02 },
      { y: 1.2, w: 0.82, x: -0.08 },
    ];
    for (const row of circuitRows) {
      const trace = new THREE.Mesh(
        new THREE.BoxGeometry(row.w, 0.028, 0.025),
        emissiveMaterials.green,
      );
      trace.position.set(row.x, row.y, -0.185);
      rightStation.add(trace);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 10, 10),
        emissiveMaterials.green,
      );
      dot.position.set(row.x + row.w * 0.45, row.y, -0.18);
      rightStation.add(dot);
    }

    const rightZoneRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.05, 32),
      emissiveMaterials.green,
    );
    rightZoneRing.rotation.x = -Math.PI / 2;
    rightZoneRing.position.set(0, 0.055, 0.05);
    rightStation.add(rightZoneRing);
    zoneRingMeshes.set("right-station", rightZoneRing);

    scene.add(rightStation);
    registerZoneTarget(rightStation, "right-station");

    // 4. LEFT BAR CHART PEDESTAL: Gold glow & 5 cleanly aligned gold bars
    const barPedestal = new THREE.Group();
    barPedestal.position.set(-2.35, 0, 1.05);

    const barBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.96, 0.22, 32),
      darkMetal,
    );
    barBase.position.y = 0.11;
    barBase.castShadow = !isSoftwareGl;
    barBase.receiveShadow = !isSoftwareGl;
    barPedestal.add(barBase);

    const barGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.025, 12, 48),
      emissiveMaterials.gold,
    );
    barGlowRing.rotation.x = Math.PI / 2;
    barGlowRing.position.y = 0.225;
    barPedestal.add(barGlowRing);

    const barMeshes: Array<{ mesh: THREE.Mesh; baseHeight: number }> = [];
    const barHeights = [0.34, 0.56, 0.78, 0.62, 0.96];
    barHeights.forEach((h, idx) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 1, 0.16),
        emissiveMaterials.gold,
      );
      bar.scale.y = h;
      bar.position.set(-0.42 + idx * 0.21, 0.22 + h / 2, 0);
      bar.castShadow = !isSoftwareGl;
      barPedestal.add(bar);
      barMeshes.push({ mesh: bar, baseHeight: h });
    });

    scene.add(barPedestal);

    // 5. FRONT-RIGHT RED PEDESTAL: Target & chart cards angled directly toward camera
    const statsPedestal = new THREE.Group();
    statsPedestal.position.set(2.35, 0, 1.05);
    statsPedestal.rotation.y = Math.PI * 0.24;

    const redBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.94, 0.22, 32),
      darkMetal,
    );
    redBase.position.y = 0.11;
    redBase.castShadow = !isSoftwareGl;
    redBase.receiveShadow = !isSoftwareGl;
    statsPedestal.add(redBase);

    const redGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.028, 12, 48),
      emissiveMaterials.red,
    );
    redGlowRing.rotation.x = Math.PI / 2;
    redGlowRing.position.y = 0.225;
    statsPedestal.add(redGlowRing);
    zoneRingMeshes.set("stats-pedestal", redGlowRing);

    const targetTex = createTargetIconTexture();
    const chartTex = createMiniChartTexture();

    const targetCardFrontMat = new THREE.MeshStandardMaterial({
      map: targetTex,
      emissiveMap: targetTex,
      emissive: "#FFFFFF",
      emissiveIntensity: 0.18,
      roughness: 0.5,
    });
    const chartCardFrontMat = new THREE.MeshStandardMaterial({
      map: chartTex,
      emissiveMap: chartTex,
      emissive: "#FFFFFF",
      emissiveIntensity: 0.18,
      roughness: 0.5,
    });

    const frontCard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.045), [
      darkMetal,
      darkMetal,
      darkMetal,
      darkMetal,
      targetCardFrontMat,
      darkMetal,
    ]);
    frontCard.position.set(0.12, 0.52, 0.14);
    frontCard.rotation.y = 0.08;
    statsPedestal.add(frontCard);

    const backCard = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.045), [
      darkMetal,
      darkMetal,
      darkMetal,
      darkMetal,
      chartCardFrontMat,
      darkMetal,
    ]);
    backCard.position.set(-0.18, 0.64, -0.14);
    backCard.rotation.y = -0.14;
    statsPedestal.add(backCard);

    scene.add(statsPedestal);
    registerZoneTarget(statsPedestal, "stats-pedestal");

    // 6. EXACTLY 3 GROUNDED CHIBI WORKERS (angled so all 3 faces & glowing ear-cups read clearly)
    const workerSpecs: Array<{
      x: number;
      z: number;
      yaw: number;
      theme: "purple" | "gold" | "green";
      phase: number;
    }> = [
      { x: -2.35, z: -0.42, yaw: 0.36, theme: "purple", phase: 0.0 },
      { x: 0, z: -1.95, yaw: 0.0, theme: "gold", phase: 2.1 },
      { x: 2.35, z: -0.42, yaw: -0.18, theme: "green", phase: 4.2 },
    ];
    for (const spec of workerSpecs) {
      const bot = createWorkerRobot({
        ...spec,
        contactShadowMat,
        castShadow: !isSoftwareGl,
      });
      scene.add(bot.group);
      robots.push(bot);
    }

    // 7. CONVEYOR PATHS & ANIMATED FLOATING CARDS
    const tracks: Array<{
      start: [number, number, number];
      end: [number, number, number];
      mat: THREE.MeshStandardMaterial;
      offset: number;
    }> = [
      {
        start: [-2.15, 0.32, -0.95],
        end: [-0.6, 0.35, -0.25],
        mat: emissiveMaterials.purple,
        offset: 0,
      },
      {
        start: [2.15, 0.32, -0.95],
        end: [0.6, 0.35, -0.25],
        mat: emissiveMaterials.green,
        offset: 0.33,
      },
      {
        start: [-0.6, 0.35, 0.3],
        end: [-2.15, 0.32, 0.95],
        mat: emissiveMaterials.gold,
        offset: 0.62,
      },
      {
        start: [0.6, 0.35, 0.3],
        end: [2.15, 0.32, 0.95],
        mat: emissiveMaterials.red,
        offset: 0.18,
      },
    ];

    const floatingCards: Array<{
      mesh: THREE.Mesh;
      track: (typeof tracks)[number];
    }> = [];

    for (const track of tracks) {
      const sVec = new THREE.Vector3(...track.start);
      const eVec = new THREE.Vector3(...track.end);
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.014, sVec.distanceTo(eVec)),
        emissiveMaterials.gold,
      );
      rail.position.copy(sVec).add(eVec).multiplyScalar(0.5);
      rail.position.y = 0.03;
      rail.lookAt(eVec.x, 0.03, eVec.z);
      scene.add(rail);

      const card = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.025), track.mat);
      card.position.set(...computeCardTrackPoint(track.start, track.end, track.offset));
      scene.add(card);
      floatingCards.push({ mesh: card, track });
    }

    // 8. AMBIENT DUST PARTICLES
    const particleCount = 65;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = ((i * 37) % 100) / 10 - 5;
      pPositions[i * 3 + 1] = 0.4 + ((i * 19) % 35) / 10;
      pPositions[i * 3 + 2] = ((i * 53) % 100) / 10 - 5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: "#FF1744",
      size: 0.04,
      transparent: true,
      opacity: 0.42,
    });
    const dustPoints = new THREE.Points(particleGeo, particleMat);
    scene.add(dustPoints);

    // 9. LIVE 3D SCRIPT PACKET & GLOWING HANDOFF BRIDGE ARC
    const handoffCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, 1.4, -0.78),
      new THREE.Vector3(-1.15, 2.02, -0.46),
      new THREE.Vector3(0, 2.35, -0.36),
      new THREE.Vector3(1.15, 2.02, -0.46),
      new THREE.Vector3(2.35, 1.4, -0.78),
    ]);
    const handoffArcMat = new THREE.MeshBasicMaterial({
      color: "#FF1744",
      transparent: true,
      opacity: 0.0,
    });
    const handoffArc = new THREE.Mesh(
      new THREE.TubeGeometry(handoffCurve, 40, 0.025, 8, false),
      handoffArcMat,
    );
    scene.add(handoffArc);

    const packetGroup = new THREE.Group();
    const packetAccentMat = new THREE.MeshStandardMaterial({
      color: "#A78BFA",
      emissive: "#A78BFA",
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.15,
    });
    const packetCardMat = new THREE.MeshStandardMaterial({
      color: "#F8FAFC",
      emissive: "#E2E8F0",
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.1,
    });
    const packetCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.3, 0.045),
      packetCardMat,
    );
    packetGroup.add(packetCard);

    for (const ly of [0.06, 0, -0.06]) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.026, 0.056),
        packetAccentMat,
      );
      line.position.set(0, ly, 0);
      packetGroup.add(line);
    }

    const packetHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.022, 10, 32),
      packetAccentMat,
    );
    packetGroup.add(packetHalo);
    packetGroup.visible = false;
    scene.add(packetGroup);

    // Smooth GSAP camera choreography state
    const desiredCamPos = DEFAULT_CAMERA_POS.clone();
    const desiredTarget = DEFAULT_TARGET.clone();
    let camTween: gsap.core.Tween | null = null;
    let targetTween: gsap.core.Tween | null = null;

    const animateCameraTo = (pos: THREE.Vector3, lookAt: THREE.Vector3) => {
      desiredCamPos.copy(pos);
      desiredTarget.copy(lookAt);
      camTween?.kill();
      targetTween?.kill();
      if (isSoftwareGl || reducedMotion) {
        camera.position.copy(pos);
        controls.target.copy(lookAt);
        return;
      }
      camTween = gsap.to(camera.position, {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        duration: 0.85,
        ease: "power3.out",
      });
      targetTween = gsap.to(controls.target, {
        x: lookAt.x,
        y: lookAt.y,
        z: lookAt.z,
        duration: 0.85,
        ease: "power3.out",
      });
    };

    const focusZone = (zone: WorkspaceZoneConfig, triggerScroll: boolean) => {
      animateCameraTo(
        new THREE.Vector3(...zone.cameraPosition),
        new THREE.Vector3(...zone.lookAt),
      );
      setActiveZoneId(zone.id);
      if (triggerScroll) {
        onSelectZoneRef.current?.(zone.targetSection);
        window.dispatchEvent(
          new CustomEvent("viraliq:navigate", {
            detail: { section: zone.targetSection },
          }),
        );
      }
    };

    const resetView = () => {
      animateCameraTo(DEFAULT_CAMERA_POS.clone(), DEFAULT_TARGET.clone());
      setActiveZoneId(null);
    };

    const syncActivityCamera = (nextActivity: WorkspaceActivity) => {
      const profile = getActivityProfile(nextActivity);
      if (!profile.focusZoneId) {
        controls.autoRotate = !isSoftwareGl && !reducedMotion && autoRotateRef.current;
        animateCameraTo(DEFAULT_CAMERA_POS.clone(), DEFAULT_TARGET.clone());
        setActiveZoneId(null);
        return;
      }

      controls.autoRotate = false;

      if (profile.focusZoneId === "bar-pedestal") {
        animateCameraTo(
          new THREE.Vector3(-4.95, 3.15, 5.25),
          new THREE.Vector3(-2.1, 0.56, 0.72),
        );
        setActiveZoneId(null);
        return;
      }

      if (profile.focusZoneId === "left-station") {
        animateCameraTo(
          new THREE.Vector3(-4.7, 2.75, 2.85),
          new THREE.Vector3(-2.35, 1.15, -1.35),
        );
        setActiveZoneId("left-station");
        return;
      }

      if (profile.focusZoneId === "right-station") {
        animateCameraTo(
          new THREE.Vector3(5.2, 3.55, 3.25),
          new THREE.Vector3(2.1, 0.95, -1.15),
        );
        setActiveZoneId("right-station");
        return;
      }

      if (profile.focusZoneId === "center-hub") {
        animateCameraTo(
          new THREE.Vector3(0, 4.5, 6.8),
          new THREE.Vector3(0, 0.9, -0.55),
        );
        setActiveZoneId("center-hub");
        return;
      }

      const targetZone = WORKSPACE_ZONES.find((z) => z.id === profile.focusZoneId);
      if (targetZone) {
        animateCameraTo(
          new THREE.Vector3(...targetZone.cameraPosition),
          new THREE.Vector3(...targetZone.lookAt),
        );
        setActiveZoneId(targetZone.id);
      }
    };

    apiRef.current = {
      focusZone,
      resetView,
      setAutoRotate: (value: boolean) => {
        controls.autoRotate = !isSoftwareGl && !reducedMotion && value;
      },
      syncActivityCamera,
    };

    if (autoFocusRef.current && activityRef.current !== "idle") {
      syncActivityCamera(activityRef.current);
    }

    const handleControlStart = () => {
      camTween?.kill();
      targetTween?.kill();
    };
    controls.addEventListener("start", handleControlStart);

    // Raycast hover & click
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const findHitZone = (clientX: number, clientY: number): WorkspaceZoneConfig | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        clickableTargets.map((t) => t.mesh),
        true,
      );
      if (hits.length === 0) return null;
      let curr: THREE.Object3D | null = hits[0].object;
      while (curr) {
        if (typeof curr.userData.zoneId === "string") {
          return WORKSPACE_ZONES.find((z) => z.id === curr?.userData.zoneId) ?? null;
        }
        curr = curr.parent;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = findHitZone(e.clientX, e.clientY);
      setHoveredZone((prev) => (prev?.id === hit?.id ? prev : hit));
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 25) return;
      const hit = findHitZone(e.clientX, e.clientY);
      if (hit) {
        focusZone(hit, true);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // Resize observer
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Render loop
    let frameId = 0;
    let disposed = false;
    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === "function"
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (sync && status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let cardPhase = 0;
    let handoffStartMs = 0;
    let prevActivity: WorkspaceActivity = activityRef.current;

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.1);
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      const currentActivity = activityRef.current;
      if (currentActivity === "handoff" && prevActivity !== "handoff") {
        handoffStartMs = nowMs;
      }
      prevActivity = currentActivity;

      const handoffProgress =
        currentActivity === "handoff"
          ? Math.min(1, (nowMs - handoffStartMs) / 2200)
          : 0;

      const profile = getActivityProfile(currentActivity);
      const targetHeights = computeScoreBarHeights(scoreValuesRef.current);

      // Smoothly animate 3D bar chart columns to match real analysed scores
      for (let i = 0; i < barMeshes.length; i++) {
        const entry = barMeshes[i];
        const targetH = targetHeights[i] ?? entry.baseHeight;
        const nextH = THREE.MathUtils.lerp(
          entry.mesh.scale.y,
          targetH,
          isSoftwareGl ? 1 : Math.min(1, dt * 4.5),
        );
        entry.mesh.scale.y = nextH;
        entry.mesh.position.y = 0.22 + nextH / 2;
      }

      // Subtle active station glow pulse while keeping neutral studio look
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
      emissiveMaterials.purple.emissiveIntensity =
        currentActivity === "analyzing"
          ? 0.36 + pulse * 0.38
          : currentActivity === "handoff"
            ? 0.34
            : currentActivity === "typing"
              ? 0.32
              : 0.22;
      emissiveMaterials.green.emissiveIntensity =
        currentActivity === "generating"
          ? 0.36 + pulse * 0.38
          : currentActivity === "handoff"
            ? 0.34
            : 0.22;
      emissiveMaterials.gold.emissiveIntensity =
        currentActivity === "handoff"
          ? 0.42 + pulse * 0.32
          : currentActivity === "analyzed" || currentActivity === "generated"
            ? 0.28 + 0.14 * pulse
            : 0.2;

      // Update live flying 3D script packet & handoff bridge arc
      const packetTf = resolveHandoffPacketTransform(
        currentActivity,
        handoffProgress,
        elapsed,
        activeLanguageRef.current,
      );
      packetGroup.visible = packetTf.visible;
      if (packetTf.visible) {
        packetGroup.position.set(...packetTf.position);
        packetGroup.scale.setScalar(packetTf.scale);
        packetCard.rotation.y = Math.sin(elapsed * 3.0) * 0.35;
        packetHalo.rotation.z = elapsed * 2.2;
        packetHalo.rotation.y = elapsed * 1.4;
        packetAccentMat.color.set(packetTf.accentHex);
        packetAccentMat.emissive.set(packetTf.accentHex);
      }

      const targetArcOpacity = currentActivity === "handoff" ? 0.58 + pulse * 0.25 : 0.0;
      handoffArcMat.opacity = THREE.MathUtils.lerp(
        handoffArcMat.opacity,
        targetArcOpacity,
        isSoftwareGl ? 1 : Math.min(1, dt * 6),
      );
      handoffArc.visible = handoffArcMat.opacity > 0.02;

      // Update live virtual 3D monitor texture showing user's script + stage progress
      const mState = monitorRef.current;
      labMonitor.draw({
        scriptText: mState.scriptText,
        stageCode: mState.stageCode,
        stageLabel: mState.stageLabel,
        progress: mState.stageProgress,
        expression: mState.robotExpression,
        sceneCount: mState.sceneCount,
        scanPhase: (elapsed * 0.55) % 1,
      });

      // Gentle floating holographic ring animation
      holoRing.position.y = 0.72 + Math.sin(elapsed * 2.1) * 0.06;
      holoRingMat.opacity =
        mState.robotExpression === "error"
          ? 0.42
          : mState.robotExpression === "working" || mState.robotExpression === "thinking"
            ? 0.44 + pulse * 0.24
            : 0.28;
      holoRingMat.color.set(
        mState.robotExpression === "error"
          ? "#FF5252"
          : mState.robotExpression === "success"
            ? "#F5F5F5"
            : mState.robotExpression === "waiting"
              ? "#FF7A59"
              : "#FF1744",
      );

      if (!reducedMotion) {
        robots.forEach((bot, idx) => {
          const expr = mState.robotExpression;
          const mode =
            expr === "error" && idx === 0
              ? "error"
              : expr === "waiting" && idx === 1
                ? "waiting"
                : expr === "thinking" && idx === 0
                  ? "thinking"
                  : currentActivity === "handoff"
                    ? "working"
                    : profile.isBusy &&
                        (profile.activeRobotIndex === idx ||
                          (currentActivity === "generating" && idx === 1))
                      ? "working"
                      : expr === "success" || currentActivity === "generated"
                        ? "celebrating"
                        : currentActivity === "typing" && idx === 0
                          ? "working"
                          : "idle";
          const pose = computeRobotMotion(elapsed, bot.phase, mode);
          bot.head.position.y = bot.baseHeadY + (pose.headY - 0.88);
          bot.head.rotation.y = pose.headYaw;
          bot.leftArm.rotation.x = pose.leftArmX;
          bot.rightArm.rotation.x = pose.rightArmX;

          // Expressive visor glow tint based on workflow health
          if (expr === "error" && idx === 0) {
            bot.glowMat.color.set("#FCA5A5");
            bot.glowMat.emissive.set("#EF4444");
            bot.glowMat.emissiveIntensity = 0.85 + pulse * 0.7;
          } else if (expr === "waiting" && idx === 1) {
            bot.glowMat.color.set("#FDE68A");
            bot.glowMat.emissive.set("#F59E0B");
            bot.glowMat.emissiveIntensity = 0.9 + pulse * 0.45;
          } else {
            bot.glowMat.color.set(bot.baseAccentHex);
            bot.glowMat.emissive.set(bot.baseEmissiveHex);
            bot.glowMat.emissiveIntensity =
              mode === "working" ? 1.18 + pulse * 0.36 : 1.02;
          }

          // Subtle natural eye blink so the 3 workers feel warm and alive
          const blinkWindow = (elapsed + bot.phase * 0.7) % 4.2;
          const eyeScaleY = blinkWindow > 4.02 ? 0.18 : 1.0;
          bot.leftEye.scale.y = eyeScaleY;
          bot.rightEye.scale.y = eyeScaleY;
        });

        cardPhase += dt * 0.22 * profile.cardSpeedMultiplier;
        for (const item of floatingCards) {
          const progress = (cardPhase + item.track.offset) % 1;
          item.mesh.position.set(
            ...computeCardTrackPoint(item.track.start, item.track.end, progress),
          );
          item.mesh.rotation.y = cardPhase * 3.6 + item.track.offset * 6;
        }

        dustPoints.rotation.y = elapsed * (profile.isBusy ? 0.055 : 0.025);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      camTween?.kill();
      targetTween?.kill();
      resizeObserver.disconnect();
      controls.removeEventListener("start", handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      envTarget.dispose();
      shadowTex.dispose();
      targetTex.dispose();
      chartTex.dispose();
      labMonitor.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      particleGeo.dispose();
      particleMat.dispose();
      robots.forEach((bot) => bot.disposeExtras());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleZoneButton = (zone: WorkspaceZoneConfig) => {
    apiRef.current?.focusZone(zone, true);
  };

  const handleToggleAutoRotate = () => {
    const next = !isAutoRotate;
    setIsAutoRotate(next);
    apiRef.current?.setAutoRotate(next);
  };

  const handleReset = () => {
    apiRef.current?.resetView();
  };

  const activityProfile = getActivityProfile(activity);
  const displayStatus = statusMessage || activityProfile.label;

  return (
    <div
      data-testid="viraliq-3d-stage"
      data-activity={activity}
      className={`relative ${heightClassName} w-full overflow-hidden bg-[#090909] select-none`}
    >
      <div ref={mountRef} className="h-full w-full" />

      {/* Live Worker Activity Pill */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none absolute left-3 top-3 sm:left-4 sm:top-4 z-20 inline-flex max-w-[88%] items-center gap-2 rounded-[6px] border border-[#FF1744]/25 bg-[#090909]/90 px-3 py-1.5 backdrop-blur-[6px]"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full shrink-0 ${activityProfile.isBusy ? "animate-pulse" : ""}`}
          style={{ backgroundColor: "#FF1744" }}
        />
        <span className="truncate font-mono text-[11px] font-medium text-[#F5F5F5]">
          {displayStatus}
        </span>
      </div>

      {/* Subtle hover caption near top-right, never overlapping dock */}
      {!compact && hoveredZone && (
        <div className="pointer-events-none absolute right-4 top-4 z-20 hidden sm:block rounded-[6px] border border-[#FF1744]/25 bg-[#090909]/92 px-3 py-1.5 text-xs text-[#F5F5F5]">
          <span className="font-semibold">{hoveredZone.label}</span>{" "}
          <span className="text-neutral-400">— {hoveredZone.subtitle}</span>
        </div>
      )}

      {/* Unified Bottom Dock with inline Hide (H) button (hidden in compact inline worker monitor) */}
      {!compact && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-6 z-20 flex justify-center px-3">
          {showControls ? (
            <div className="pointer-events-auto flex max-w-[94vw] flex-wrap items-center justify-center gap-1.5 rounded-[7px] border border-white/12 bg-[#0D0D0F]/92 px-2.5 py-2 shadow-lg">
              {WORKSPACE_ZONES.map((zone) => {
                const active = activeZoneId === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleZoneButton(zone)}
                    className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#FF1744] bg-[#8B0000]/35 text-[#F5F5F5]"
                        : "border-white/10 bg-[#141416]/85 text-neutral-300 hover:border-[#FF1744]/50 hover:text-[#F5F5F5]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? "#FF1744" : "#8B0000" }}
                    />
                    <span>{zone.label}</span>
                  </button>
                );
              })}

              <span aria-hidden="true" className="hidden sm:inline-block h-4 w-px bg-white/12 mx-0.5" />

              <button
                type="button"
                aria-pressed={isAutoRotate}
                onClick={handleToggleAutoRotate}
                className="rounded-[5px] border border-white/10 bg-[#141416]/85 px-2.5 py-1 text-xs font-medium text-neutral-300 hover:border-[#FF1744]/50 hover:text-[#F5F5F5] cursor-pointer"
              >
                {isAutoRotate ? "Pause Orbit" : "Auto Orbit"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="rounded-[5px] border border-white/10 bg-[#141416]/85 px-2.5 py-1 text-xs font-medium text-neutral-300 hover:border-[#FF1744]/50 hover:text-[#F5F5F5] cursor-pointer"
              >
                Reset
              </button>

              <button
                type="button"
                aria-expanded={true}
                onClick={() => setShowControls(false)}
                className="rounded-[5px] border border-white/10 bg-[#090909] px-2.5 py-1 text-xs font-medium text-neutral-400 hover:border-white/25 hover:text-[#F5F5F5] cursor-pointer"
              >
                Hide (H)
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-expanded={false}
              onClick={() => setShowControls(true)}
              className="pointer-events-auto rounded-[6px] border border-white/12 bg-[#090909]/92 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:border-[#FF1744] hover:text-[#F5F5F5] cursor-pointer"
            >
              Show Controls (H)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
