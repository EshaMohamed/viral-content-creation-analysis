import * as THREE from "three";

export type WorkspaceSectionId = "input" | "analysis" | "generation";

export interface WorkspaceZoneConfig {
  id: string;
  label: string;
  subtitle: string;
  targetSection: WorkspaceSectionId;
  accentHex: string;
  cameraPosition: [number, number, number];
  lookAt: [number, number, number];
}

export const DEFAULT_CAMERA_POS = new THREE.Vector3(6.7, 4.75, 6.7);
export const DEFAULT_TARGET = new THREE.Vector3(0, 0.3, -0.2);

export const WORKSPACE_ZONES: WorkspaceZoneConfig[] = [
  {
    id: "left-station",
    label: "Analyse",
    subtitle: "Text & hook breakdown",
    targetSection: "input",
    accentHex: "#8B5CF6",
    cameraPosition: [-4.6, 3.3, 2.2],
    lookAt: [-2.35, 0.85, -1.35],
  },
  {
    id: "center-hub",
    label: "Hooks",
    subtitle: "Flowchart & idea map",
    targetSection: "analysis",
    accentHex: "#F5B942",
    cameraPosition: [3.8, 3.7, 4.2],
    lookAt: [0, 0.65, 0],
  },
  {
    id: "right-station",
    label: "Script",
    subtitle: "Timeline & script engine",
    targetSection: "generation",
    accentHex: "#22C55E",
    cameraPosition: [4.8, 3.3, 2.1],
    lookAt: [2.35, 0.85, -1.35],
  },
  {
    id: "stats-pedestal",
    label: "Stats",
    subtitle: "Retention & pacing score",
    targetSection: "analysis",
    accentHex: "#EF4444",
    cameraPosition: [3.9, 2.9, 4.2],
    lookAt: [2.35, 0.45, 1.05],
  },
];

export function computeCardTrackPoint(
  start: readonly [number, number, number],
  end: readonly [number, number, number],
  progress: number,
  arcHeight = 0.28,
): [number, number, number] {
  const t = Math.max(0, Math.min(1, progress));
  const x = start[0] + (end[0] - start[0]) * t;
  const z = start[2] + (end[2] - start[2]) * t;
  const baseY = start[1] + (end[1] - start[1]) * t;
  const y = baseY + Math.sin(t * Math.PI) * arcHeight;
  return [x, y, z];
}

export function clampCameraDistance(distance: number, min = 5.8, max = 12): number {
  return Math.max(min, Math.min(max, distance));
}
