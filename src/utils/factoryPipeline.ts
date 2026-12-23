import type {
  AnalysisStageId,
  FactoryProductionMode,
  FactoryProject,
  FactoryScene,
  FactoryStageDef,
  StageRunStatus,
  WorkspaceId,
} from "../types/factory.ts";
import type { WorkspaceActivity } from "../components/workspace3d/activityState.ts";

export const WORKSPACE_ITEMS: Array<{
  id: WorkspaceId;
  label: string;
  shortLabel: string;
  group: "Production";
}> = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", group: "Production" },
  { id: "script-studio", label: "Script Studio", shortLabel: "Script", group: "Production" },
  { id: "robot-lab", label: "AI Robot Lab", shortLabel: "3D Lab", group: "Production" },
  { id: "generate", label: "Generate", shortLabel: "Generate", group: "Production" },
];

export const FACTORY_STAGES: FactoryStageDef[] = [
  {
    id: 1,
    code: "STAGE 01",
    label: "Script Received",
    description: "Robot assistant locks onto the script and moves to its workstation.",
    focusZone: "left-station",
  },
  {
    id: 2,
    code: "STAGE 02",
    label: "Script Reading",
    description: "Displaying and scanning your script live on the 3D virtual monitor.",
    focusZone: "left-station",
  },
  {
    id: 3,
    code: "STAGE 03",
    label: "AI Understanding",
    description: "Analyzing meaning, context, tone, language, characters & narrative arc.",
    focusZone: "center-hub",
  },
];

export const MODE_DEFINITIONS: Array<{
  id: FactoryProductionMode;
  badge: string;
  name: string;
  summary: string;
  workflow: string;
}> = [
  {
    id: "autonomous",
    badge: "Mode A",
    name: "Full Autonomous AI",
    summary: "No manual gates. The 3D robot automatically runs Stages 01–03 and reveals the complete AI understanding report.",
    workflow: "Script → Stage 01 → Stage 02 → Stage 03 → Report",
  },
  {
    id: "manual",
    badge: "Mode B",
    name: "Professional Manual",
    summary: "Structured control. Run the 3-stage analysis and review meaning, tone, hook score, and pacing factors at your pace.",
    workflow: "Script → Robot Lab → Review Breakdown",
  },
  {
    id: "semi-auto",
    badge: "Mode C",
    name: "Intelligent Semi-Auto",
    summary: "AI prepares Stages 01–03 automatically, then pauses for your confirmation before finalizing the analysis view.",
    workflow: "Script → Robot Lab → Approval → Final Report",
  },
];

export const VISUAL_STYLE_OPTIONS = [
  "Cinematic Futuristic Studio",
  "Photorealistic Film",
  "3D Pixar-Style Animation",
  "Cyberpunk Neon",
  "Clean Minimalist Tech",
  "Documentary Handheld",
  "Anime Stylized",
];

export const TTS_VOICE_OPTIONS = [
  { id: "Kore", label: "Kore", note: "Crisp & confident narrator" },
  { id: "Puck", label: "Puck", note: "Bright & energetic creator" },
  { id: "Charon", label: "Charon", note: "Deep & cinematic tone" },
  { id: "Fenrir", label: "Fenrir", note: "Bold & punchy delivery" },
  { id: "Zephyr", label: "Zephyr", note: "Warm & conversational" },
];

export function createInitialStageStatuses(): Record<AnalysisStageId, StageRunStatus> {
  return {
    1: "pending",
    2: "pending",
    3: "pending",
  };
}

export function buildStageStatusesForActive(
  activeStage: AnalysisStageId | null,
  completed: boolean,
  errorStage: AnalysisStageId | null = null,
): Record<AnalysisStageId, StageRunStatus> {
  const result = createInitialStageStatuses();
  const stageIds: AnalysisStageId[] = [1, 2, 3];
  if (completed) {
    stageIds.forEach((id) => {
      result[id] = "done";
    });
    return result;
  }
  if (errorStage !== null) {
    stageIds.forEach((id) => {
      result[id] = id < errorStage ? "done" : id === errorStage ? "error" : "pending";
    });
    return result;
  }
  if (activeStage === null) return result;
  stageIds.forEach((id) => {
    result[id] = id < activeStage ? "done" : id === activeStage ? "active" : "pending";
  });
  return result;
}

export function mapStageToWorkspaceActivity(
  stage: AnalysisStageId | null,
  state: "idle" | "running" | "waiting" | "success" | "error" | "producing",
): WorkspaceActivity {
  if (state === "error") return "idle";
  if (state === "success") return "generated";
  if (state === "producing") return "generating";
  if (state === "waiting") return "analyzed";
  if (state === "idle" || stage === null) return "idle";
  if (stage <= 2) return "analyzing";
  return "handoff";
}

export function computeTotalDurationSec(scenes: FactoryScene[]): number {
  return scenes.reduce((sum, s) => sum + (Number.isFinite(s.durationSec) ? s.durationSec : 0), 0);
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatSrtTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function buildSrtSubtitles(scenes: FactoryScene[]): string {
  let cursor = 0;
  const blocks: string[] = [];
  scenes.forEach((scene, idx) => {
    const start = cursor;
    const dur = Math.max(1, scene.durationSec || 5);
    const end = cursor + dur;
    cursor = end;
    const line = (scene.voiceover || scene.dialogue || scene.description).trim();
    blocks.push(
      `${idx + 1}\n${formatSrtTimestamp(start)} --> ${formatSrtTimestamp(end)}\n${line}`,
    );
  });
  return blocks.join("\n\n");
}

export function buildMarkdownProductionPack(project: FactoryProject): string {
  const totalSec = computeTotalDurationSec(project.scenes);
  const lines: string[] = [
    `# ${project.title}`,
    "",
    `- **Aspect Ratio**: ${project.aspectRatio}`,
    `- **Mode**: ${project.mode}`,
    `- **Visual Style**: ${project.visualStyle}`,
    `- **Estimated Runtime**: ${totalSec}s (${project.scenes.length} scenes)`,
    `- **Created**: ${project.createdAt}`,
    "",
    "## Original Script",
    project.scriptText,
    "",
  ];

  if (project.understanding) {
    lines.push(
      "## AI Script Understanding",
      `- **Meaning**: ${project.understanding.meaning}`,
      `- **Context**: ${project.understanding.context}`,
      `- **Tone**: ${project.understanding.tone}`,
      `- **Language**: ${project.understanding.detectedLanguage}`,
      `- **Characters**: ${project.understanding.characters.join(", ") || "Narrator"}`,
      `- **Structure**: ${project.understanding.storytellingStructure}`,
      `- **Audience**: ${project.understanding.targetAudience}`,
      "",
    );
  }

  lines.push("## Scene-by-Scene Production Blueprint", "");
  project.scenes.forEach((s) => {
    lines.push(
      `### Scene ${s.sceneNumber}: ${s.title} (${s.durationSec}s)`,
      `**Description**: ${s.description}`,
      `**Environment**: ${s.environment} | **Characters**: ${s.characters.join(", ") || "—"}`,
      `**Camera**: ${s.cameraMovement} | **Lighting**: ${s.lighting} | **Style**: ${s.visualStyle}`,
      `**Image Prompt**: ${s.imagePrompt}`,
      `**Video Prompt**: ${s.videoPrompt}`,
      `**Voiceover**: ${s.voiceover || "—"}`,
      `**BGM**: ${s.bgm} | **SFX**: ${s.sfx}`,
      "",
    );
  });

  if (project.audioPlan) {
    lines.push(
      "## Audio Direction",
      `- **Music Direction**: ${project.audioPlan.overallMusicDirection}`,
      `- **Mood**: ${project.audioPlan.mood} (${project.audioPlan.tempoBpm} BPM)`,
      `- **Voice Persona**: ${project.audioPlan.voicePersona}`,
      `- **Key SFX Cues**: ${project.audioPlan.keySfxCues.join(" · ") || "—"}`,
      "",
    );
  }

  return lines.join("\n");
}
