import type {
  FactoryAspectRatio,
  FactoryAudioPlan,
  FactoryProductionMode,
  FactoryScene,
  FactoryUnderstanding,
  VideoAnalysisResult,
} from "../types.ts";
import { validateAnalysisResult } from "./validation.ts";

export const VALID_ASPECT_RATIOS = new Set<FactoryAspectRatio>([
  "16:9",
  "9:16",
  "1:1",
]);

export const VALID_PRODUCTION_MODES = new Set<FactoryProductionMode>([
  "autonomous",
  "manual",
  "semi-auto",
]);

export const VALID_TTS_VOICES = new Set<string>([
  "Kore",
  "Puck",
  "Charon",
  "Fenrir",
  "Zephyr",
]);

function asCleanString(val: unknown, fallback = ""): string {
  if (typeof val !== "string") return fallback;
  const cleaned = val
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return cleaned || fallback;
}

function asStringArray(val: unknown, maxItems = 12): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => asCleanString(item))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function validateAspectRatio(raw: unknown): FactoryAspectRatio {
  if (typeof raw === "string" && VALID_ASPECT_RATIOS.has(raw as FactoryAspectRatio)) {
    return raw as FactoryAspectRatio;
  }
  return "9:16";
}

export function validateProductionMode(raw: unknown): FactoryProductionMode {
  if (typeof raw === "string" && VALID_PRODUCTION_MODES.has(raw as FactoryProductionMode)) {
    return raw as FactoryProductionMode;
  }
  return "autonomous";
}

export function validateTtsVoice(raw: unknown): string {
  if (typeof raw === "string" && VALID_TTS_VOICES.has(raw)) {
    return raw;
  }
  return "Kore";
}

export function validateTtsText(
  raw: unknown,
): { valid: true; text: string } | { valid: false; message: string; code: string } {
  const cleaned = asCleanString(raw);
  if (!cleaned) {
    return {
      valid: false,
      code: "EMPTY_TTS_TEXT",
      message: "Enter voiceover text before generating audio.",
    };
  }
  if (cleaned.length > 1000) {
    return {
      valid: false,
      code: "TTS_TEXT_TOO_LONG",
      message: "Keep each scene voiceover under 1,000 characters.",
    };
  }
  return { valid: true, text: cleaned };
}

export function validateFactoryUnderstanding(raw: unknown): FactoryUnderstanding | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const meaning = asCleanString(obj.meaning);
  const context = asCleanString(obj.context);
  if (!meaning || !context) return null;

  return {
    meaning,
    context,
    tone: asCleanString(obj.tone, "Conversational"),
    detectedLanguage: asCleanString(obj.detectedLanguage, "English"),
    characters: asStringArray(obj.characters, 10),
    storytellingStructure: asCleanString(obj.storytellingStructure, "Hook → Value → Payoff"),
    targetAudience: asCleanString(obj.targetAudience, "General digital creators & viewers"),
    pacingSummary: asCleanString(obj.pacingSummary, "Balanced visual beats every 3–5 seconds."),
  };
}

export function validateFactoryScene(raw: unknown, index: number): FactoryScene | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const description = asCleanString(obj.description);
  const imagePrompt = asCleanString(obj.imagePrompt);
  const videoPrompt = asCleanString(obj.videoPrompt);
  if (!description || !imagePrompt || !videoPrompt) {
    return null;
  }

  const rawDuration = Number(obj.durationSec);
  const durationSec = Number.isFinite(rawDuration)
    ? Math.max(2, Math.min(30, Math.round(rawDuration)))
    : 5;

  const rawNumber = Number(obj.sceneNumber);
  const sceneNumber =
    Number.isFinite(rawNumber) && rawNumber >= 1 ? Math.round(rawNumber) : index + 1;

  return {
    id: `scene-${sceneNumber}-${index + 1}`,
    sceneNumber,
    title: asCleanString(obj.title, `Scene ${sceneNumber}`),
    description,
    characters: asStringArray(obj.characters, 8),
    environment: asCleanString(obj.environment, "Studio setting"),
    action: asCleanString(obj.action, description),
    imagePrompt,
    videoPrompt,
    cameraMovement: asCleanString(obj.cameraMovement, "Smooth slow push-in"),
    visualStyle: asCleanString(obj.visualStyle, "Cinematic realistic"),
    lighting: asCleanString(obj.lighting, "Soft volumetric key light with cool rim"),
    durationSec,
    voiceover: asCleanString(obj.voiceover, ""),
    dialogue: asCleanString(obj.dialogue, ""),
    bgm: asCleanString(obj.bgm, "Modern ambient electronic bed"),
    sfx: asCleanString(obj.sfx, "Subtle whoosh transition"),
  };
}

export function validateFactoryAudioPlan(raw: unknown): FactoryAudioPlan {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawBpm = Number(obj.tempoBpm);
  const tempoBpm = Number.isFinite(rawBpm)
    ? Math.max(60, Math.min(180, Math.round(rawBpm)))
    : 108;

  return {
    overallMusicDirection: asCleanString(
      obj.overallMusicDirection,
      "Atmospheric modern electronic groove with clean dynamic lift on transitions.",
    ),
    mood: asCleanString(obj.mood, "Focused & inspiring"),
    tempoBpm,
    voicePersona: asCleanString(obj.voicePersona, "Clear, confident storyteller"),
    keySfxCues: asStringArray(obj.keySfxCues, 10),
  };
}

export interface ParsedFactoryPlan {
  projectTitle: string;
  analysis: VideoAnalysisResult;
  understanding: FactoryUnderstanding;
  scenes: FactoryScene[];
  audioPlan: FactoryAudioPlan;
}

export function validateFactoryPlan(raw: unknown): ParsedFactoryPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const analysis = validateAnalysisResult(obj.analysis);
  const understanding = validateFactoryUnderstanding(obj.understanding);
  if (!analysis || !understanding) return null;

  if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
    return null;
  }

  const scenes = obj.scenes
    .map((scene, idx) => validateFactoryScene(scene, idx))
    .filter((scene): scene is FactoryScene => scene !== null)
    .slice(0, 8);

  if (scenes.length === 0) {
    return null;
  }

  return {
    projectTitle: asCleanString(obj.projectTitle, "AI Video Production Plan").slice(0, 80),
    analysis,
    understanding,
    scenes,
    audioPlan: validateFactoryAudioPlan(obj.audioPlan),
  };
}
