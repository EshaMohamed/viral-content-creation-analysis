import type { ContentGenerationResult, ContentLanguage } from "../types/viraliq.ts";
import type { WorkspaceActivity } from "../components/workspace3d/activityState.ts";

export const PIPELINE_LANGUAGES: ContentLanguage[] = ["English", "Tanglish", "Tamil"];

export type PipelineStage =
  | "idle"
  | "analyzing"
  | "handoff"
  | "generating"
  | "completed";

export type LanguageRunStatus = "pending" | "active" | "done" | "error";

export type LanguageStatusMap = Record<ContentLanguage, LanguageRunStatus>;

export type MultiLanguageContent = Partial<Record<ContentLanguage, ContentGenerationResult>>;

export interface PipelineStepView {
  id: string;
  label: string;
  status: LanguageRunStatus;
}

export interface PacketTransform {
  visible: boolean;
  position: [number, number, number];
  accentHex: string;
  scale: number;
}

export function createInitialLanguageStatuses(
  initial: LanguageRunStatus = "pending",
): LanguageStatusMap {
  return {
    English: initial,
    Tanglish: initial,
    Tamil: initial,
  };
}

export function deriveLanguageStatusesFromContent(
  contentMap: MultiLanguageContent,
): LanguageStatusMap {
  return {
    English: contentMap.English ? "done" : "pending",
    Tanglish: contentMap.Tanglish ? "done" : "pending",
    Tamil: contentMap.Tamil ? "done" : "pending",
  };
}

export function buildPipelineSteps(
  stage: PipelineStage,
  languageStatuses: LanguageStatusMap,
): PipelineStepView[] {
  const analysisStatus: LanguageRunStatus =
    stage === "analyzing"
      ? "active"
      : stage === "handoff" || stage === "generating" || stage === "completed"
        ? "done"
        : "pending";

  const handoffStatus: LanguageRunStatus =
    stage === "handoff"
      ? "active"
      : stage === "generating" || stage === "completed"
        ? "done"
        : "pending";

  return [
    { id: "analyze", label: "Analyse", status: analysisStatus },
    { id: "handoff", label: "3D Handoff", status: handoffStatus },
    ...PIPELINE_LANGUAGES.map((lang) => ({
      id: lang.toLowerCase(),
      label: lang,
      status: languageStatuses[lang],
    })),
  ];
}

export function getLanguageAccentHex(language?: ContentLanguage | null): string {
  switch (language) {
    case "Tanglish":
      return "#F5B942";
    case "Tamil":
      return "#A78BFA";
    case "English":
    default:
      return "#2FD08C";
  }
}

/**
 * Pure 3D coordinates for the glowing script packet that physically travels
 * from Left Purple Analysis station -> Center Gold Hub -> Right Green Script station.
 */
export function resolveHandoffPacketTransform(
  activity: WorkspaceActivity,
  handoffProgress: number,
  elapsed: number,
  activeLanguage?: ContentLanguage | null,
): PacketTransform {
  const bob = Math.sin(elapsed * 4.5) * 0.08;

  if (activity === "analyzing") {
    return {
      visible: true,
      position: [
        -2.35 + Math.cos(elapsed * 2.4) * 0.22,
        1.42 + bob,
        -0.78 + Math.sin(elapsed * 2.4) * 0.14,
      ],
      accentHex: "#A78BFA",
      scale: 1.0 + Math.sin(elapsed * 6) * 0.08,
    };
  }

  if (activity === "handoff") {
    const t = Math.max(0, Math.min(1, handoffProgress));
    // Smooth cubic ease-in-out
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const x = -2.35 + 4.7 * eased;
    const y = 1.4 + Math.sin(eased * Math.PI) * 0.95;
    const z = -0.78 + Math.sin(eased * Math.PI) * 0.42;
    const accentHex =
      eased < 0.34 ? "#A78BFA" : eased < 0.68 ? "#F5B942" : "#2FD08C";
    return {
      visible: true,
      position: [Number(x.toFixed(3)), Number(y.toFixed(3)), Number(z.toFixed(3))],
      accentHex,
      scale: 1.18 + Math.sin(eased * Math.PI) * 0.18,
    };
  }

  if (activity === "generating") {
    return {
      visible: true,
      position: [
        2.35 + Math.cos(elapsed * 3.1) * 0.22,
        1.42 + bob,
        -0.78 + Math.sin(elapsed * 3.1) * 0.14,
      ],
      accentHex: getLanguageAccentHex(activeLanguage),
      scale: 1.04 + Math.sin(elapsed * 6.5) * 0.1,
    };
  }

  if (activity === "generated") {
    return {
      visible: true,
      position: [0, 1.38 + Math.sin(elapsed * 2.8) * 0.06, 0],
      accentHex: "#F5B942",
      scale: 1.05,
    };
  }

  return {
    visible: false,
    position: [0, -5, 0],
    accentHex: "#9CA3AF",
    scale: 1,
  };
}

export function countCompletedLanguages(
  statuses: LanguageStatusMap,
): number {
  return PIPELINE_LANGUAGES.filter((lang) => statuses[lang] === "done").length;
}
