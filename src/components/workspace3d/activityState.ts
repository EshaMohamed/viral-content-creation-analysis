export type WorkspaceActivity =
  | "idle"
  | "typing"
  | "analyzing"
  | "handoff"
  | "analyzed"
  | "generating"
  | "generated";

export interface ActivityProfile {
  label: string;
  accentHex: string;
  isBusy: boolean;
  activeRobotIndex: 0 | 1 | 2 | null;
  focusZoneId:
    | "left-station"
    | "center-hub"
    | "right-station"
    | "stats-pedestal"
    | "bar-pedestal"
    | null;
  cardSpeedMultiplier: number;
}

export interface StudioScoreValues {
  hookScore: number;
  pacing: number;
  textOverlay: number;
  audio: number;
  clarity: number;
}

export interface RobotPose {
  headY: number;
  headYaw: number;
  leftArmX: number;
  rightArmX: number;
}

export const ACTIVITY_PROFILES: Record<WorkspaceActivity, ActivityProfile> = {
  idle: {
    label: "Studio ready",
    accentHex: "#9CA3AF",
    isBusy: false,
    activeRobotIndex: null,
    focusZoneId: null,
    cardSpeedMultiplier: 1.0,
  },
  typing: {
    label: "Analysis worker listening",
    accentHex: "#A78BFA",
    isBusy: false,
    activeRobotIndex: 0,
    focusZoneId: "left-station",
    cardSpeedMultiplier: 1.65,
  },
  analyzing: {
    label: "Analysis worker active",
    accentHex: "#A78BFA",
    isBusy: true,
    activeRobotIndex: 0,
    focusZoneId: "left-station",
    cardSpeedMultiplier: 3.4,
  },
  handoff: {
    label: "Sending analysed script to Generate",
    accentHex: "#F5B942",
    isBusy: true,
    activeRobotIndex: 1,
    focusZoneId: "center-hub",
    cardSpeedMultiplier: 4.4,
  },
  analyzed: {
    label: "Analysis complete",
    accentHex: "#1FA874",
    isBusy: false,
    activeRobotIndex: 1,
    focusZoneId: "bar-pedestal",
    cardSpeedMultiplier: 1.25,
  },
  generating: {
    label: "Script worker writing",
    accentHex: "#1FA874",
    isBusy: true,
    activeRobotIndex: 2,
    focusZoneId: "right-station",
    cardSpeedMultiplier: 3.6,
  },
  generated: {
    label: "3 scripts ready",
    accentHex: "#F5B942",
    isBusy: false,
    activeRobotIndex: null,
    focusZoneId: null,
    cardSpeedMultiplier: 1.35,
  },
};

export function getActivityProfile(activity: WorkspaceActivity): ActivityProfile {
  return ACTIVITY_PROFILES[activity];
}

export function computeScoreBarHeights(scores?: StudioScoreValues | null): number[] {
  if (!scores) {
    return [0.34, 0.56, 0.78, 0.62, 0.96];
  }
  const toHeight = (raw: number) => {
    const clamped = Math.max(0, Math.min(100, raw));
    return Number((0.18 + (clamped / 100) * 0.92).toFixed(3));
  };
  return [
    toHeight(scores.hookScore),
    toHeight(scores.pacing),
    toHeight(scores.textOverlay),
    toHeight(scores.audio),
    toHeight(scores.clarity),
  ];
}

export function computeRobotMotion(
  elapsed: number,
  phase: number,
  mode: "idle" | "working" | "thinking" | "waiting" | "celebrating" | "error",
): RobotPose {
  if (mode === "working") {
    return {
      headY: 0.88 + Math.sin(elapsed * 7.5 + phase) * 0.032,
      headYaw: Math.sin(elapsed * 4.2 + phase) * 0.34,
      leftArmX: -0.45 + Math.sin(elapsed * 11.5 + phase) * 0.32,
      rightArmX: -0.45 + Math.cos(elapsed * 11.5 + phase) * 0.32,
    };
  }
  if (mode === "thinking") {
    return {
      headY: 0.88 + Math.sin(elapsed * 3.0 + phase) * 0.025,
      headYaw: Math.sin(elapsed * 1.4 + phase) * 0.42,
      leftArmX: -0.82 + Math.sin(elapsed * 2.5 + phase) * 0.08,
      rightArmX: -0.18 + Math.cos(elapsed * 2.0 + phase) * 0.08,
    };
  }
  if (mode === "waiting") {
    return {
      headY: 0.88 + Math.sin(elapsed * 2.2 + phase) * 0.02,
      headYaw: Math.sin(elapsed * 0.8 + phase) * 0.14,
      leftArmX: -0.35 + Math.sin(elapsed * 1.6 + phase) * 0.05,
      rightArmX: -0.35 - Math.sin(elapsed * 1.6 + phase) * 0.05,
    };
  }
  if (mode === "error") {
    return {
      headY: 0.87,
      headYaw: Math.sin(elapsed * 14.0) * 0.28,
      leftArmX: -0.12,
      rightArmX: -0.12,
    };
  }
  if (mode === "celebrating") {
    return {
      headY: 0.88 + Math.abs(Math.sin(elapsed * 4.0 + phase)) * 0.04,
      headYaw: Math.sin(elapsed * 1.8 + phase) * 0.24,
      leftArmX: -0.62 + Math.sin(elapsed * 5.0 + phase) * 0.22,
      rightArmX: -0.62 - Math.sin(elapsed * 5.0 + phase) * 0.22,
    };
  }
  return {
    headY: 0.88 + Math.sin(elapsed * 2.1 + phase) * 0.018,
    headYaw: Math.sin(elapsed * 0.9 + phase) * 0.2,
    leftArmX: Math.sin(elapsed * 1.8 + phase) * 0.09,
    rightArmX: -Math.sin(elapsed * 1.8 + phase) * 0.09,
  };
}

