import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentTone,
  VideoAnalysisResult,
} from "./viraliq.ts";

export type WorkspaceId =
  | "dashboard"
  | "script-studio"
  | "robot-lab"
  | "generate";

export type FactoryAspectRatio = "16:9" | "9:16" | "1:1";

export type FactoryProductionMode = "autonomous" | "manual" | "semi-auto";

export type AnalysisStageId = 1 | 2 | 3;

export type StageRunStatus = "pending" | "active" | "done" | "error";

export interface FactoryStageDef {
  id: AnalysisStageId;
  code: string;
  label: string;
  description: string;
  focusZone: "left-station" | "center-hub" | "right-station" | "bar-pedestal" | "stats-pedestal";
}

export interface FactoryUnderstanding {
  meaning: string;
  context: string;
  tone: string;
  detectedLanguage: string;
  characters: string[];
  storytellingStructure: string;
  targetAudience: string;
  pacingSummary: string;
}

export interface FactoryScene {
  id: string;
  sceneNumber: number;
  title: string;
  description: string;
  characters: string[];
  environment: string;
  action: string;
  imagePrompt: string;
  videoPrompt: string;
  cameraMovement: string;
  visualStyle: string;
  lighting: string;
  durationSec: number;
  voiceover: string;
  dialogue: string;
  bgm: string;
  sfx: string;
}

export interface FactoryAudioPlan {
  overallMusicDirection: string;
  mood: string;
  tempoBpm: number;
  voicePersona: string;
  keySfxCues: string[];
}

export interface SceneAudioClip {
  sceneId: string;
  audioDataUrl: string;
  mimeType: string;
  voice: string;
  generatedAt: string;
}

export type ProjectStatus =
  | "draft"
  | "analyzing"
  | "awaiting-approval"
  | "manual-editing"
  | "producing"
  | "ready"
  | "error";

export interface FactoryProject {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  scriptText: string;
  aspectRatio: FactoryAspectRatio;
  mode: FactoryProductionMode;
  visualStyle: string;
  tone: ContentTone;
  niche: string;
  status: ProjectStatus;
  analysis: VideoAnalysisResult | null;
  understanding: FactoryUnderstanding | null;
  scenes: FactoryScene[];
  audioPlan: FactoryAudioPlan | null;
  multiLangScripts: Partial<Record<ContentLanguage, ContentGenerationResult>>;
  approvedAt?: string;
}

export interface FactorySettings {
  defaultMode: FactoryProductionMode;
  defaultAspectRatio: FactoryAspectRatio;
  defaultLanguage: ContentLanguage;
  defaultVisualStyle: string;
  defaultVoice: string;
  highQuality3d: boolean;
}

export interface FactoryCapabilityStatus {
  textAnalysisReady: boolean;
  sceneExtractionReady: boolean;
  ttsReady: boolean;
  imageGenerationReady: boolean;
  videoGenerationReady: boolean;
  musicGenerationReady: boolean;
  textModel: string;
  ttsModel: string;
  mediaTierNotice: string;
}

export interface FactoryAnalyzeResponse {
  projectTitle: string;
  analysis: VideoAnalysisResult;
  understanding: FactoryUnderstanding;
  scenes: FactoryScene[];
  audioPlan: FactoryAudioPlan;
  source: {
    type: "text";
    text: string;
    aspectRatio: FactoryAspectRatio;
    mode: FactoryProductionMode;
    visualStyle: string;
  };
}
