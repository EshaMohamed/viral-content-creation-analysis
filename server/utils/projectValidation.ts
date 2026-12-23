import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentTone,
  FactoryAspectRatio,
  FactoryAudioPlan,
  FactoryProductionMode,
  FactoryScene,
  FactoryUnderstanding,
  VideoAnalysisResult,
} from "../types.ts";
import type {
  UpsertProjectInput,
  UserSettingsPayload,
} from "../../src/db/repository.ts";

const VALID_MODES = new Set<FactoryProductionMode>([
  "autonomous",
  "manual",
  "semi-auto",
]);
const VALID_TONES = new Set<ContentTone>([
  "Conversational",
  "Bold",
  "Educational",
  "Storytelling",
]);
const VALID_LANGUAGES = new Set<ContentLanguage>([
  "English",
  "Tanglish",
  "Tamil",
]);
const VALID_ASPECT_RATIOS = new Set<FactoryAspectRatio>(["16:9", "9:16", "1:1"]);
const VALID_STATUSES = new Set([
  "draft",
  "analyzing",
  "awaiting-approval",
  "manual-editing",
  "producing",
  "ready",
  "error",
]);

const SAFE_PROJECT_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,99}$/;

export const MAX_SYNC_BATCH = 25;
const MAX_TITLE_LEN = 200;
const MAX_SCRIPT_LEN = 40_000;
const MAX_STYLE_LEN = 120;
const MAX_NICHE_LEN = 160;
const MAX_SCENES = 60;

export function isValidProjectId(id: unknown): id is string {
  return typeof id === "string" && SAFE_PROJECT_ID_RE.test(id);
}

export function isValidLanguage(lang: unknown): lang is ContentLanguage {
  return typeof lang === "string" && VALID_LANGUAGES.has(lang as ContentLanguage);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sanitizeString(
  value: unknown,
  maxLen: number,
  fallback = "",
): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

export function validateProjectPayload(
  raw: unknown,
  expectedId?: string,
): { ok: true; data: UpsertProjectInput } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid project payload." };
  }

  const id = expectedId ?? raw["id"];
  if (!isValidProjectId(id)) {
    return { ok: false, error: "Invalid project identifier." };
  }

  const title = sanitizeString(raw["title"], MAX_TITLE_LEN, "Untitled Production") || "Untitled Production";

  if (typeof raw["scriptText"] !== "string") {
    return { ok: false, error: "Script text must be a string." };
  }
  const scriptText = raw["scriptText"].slice(0, MAX_SCRIPT_LEN);

  const modeRaw = raw["mode"];
  const mode: FactoryProductionMode =
    typeof modeRaw === "string" && VALID_MODES.has(modeRaw as FactoryProductionMode)
      ? (modeRaw as FactoryProductionMode)
      : "autonomous";

  const toneRaw = raw["tone"];
  const tone: ContentTone =
    typeof toneRaw === "string" && VALID_TONES.has(toneRaw as ContentTone)
      ? (toneRaw as ContentTone)
      : "Conversational";

  const aspectRaw = raw["aspectRatio"];
  const aspectRatio: FactoryAspectRatio =
    typeof aspectRaw === "string" &&
    VALID_ASPECT_RATIOS.has(aspectRaw as FactoryAspectRatio)
      ? (aspectRaw as FactoryAspectRatio)
      : "9:16";

  const statusRaw = raw["status"];
  const status =
    typeof statusRaw === "string" && VALID_STATUSES.has(statusRaw)
      ? statusRaw
      : "draft";

  const visualStyle =
    sanitizeString(raw["visualStyle"], MAX_STYLE_LEN, "Cinematic Futuristic Studio") ||
    "Cinematic Futuristic Studio";
  const niche = sanitizeString(raw["niche"], MAX_NICHE_LEN, "");

  const analysis =
    raw["analysis"] === null || raw["analysis"] === undefined
      ? null
      : isPlainObject(raw["analysis"])
        ? (raw["analysis"] as unknown as VideoAnalysisResult)
        : null;

  const understanding =
    raw["understanding"] === null || raw["understanding"] === undefined
      ? null
      : isPlainObject(raw["understanding"])
        ? (raw["understanding"] as unknown as FactoryUnderstanding)
        : null;

  const scenes: FactoryScene[] = Array.isArray(raw["scenes"])
    ? (raw["scenes"].slice(0, MAX_SCENES).filter(isPlainObject) as unknown as FactoryScene[])
    : [];

  const audioPlan =
    raw["audioPlan"] === null || raw["audioPlan"] === undefined
      ? null
      : isPlainObject(raw["audioPlan"])
        ? (raw["audioPlan"] as unknown as FactoryAudioPlan)
        : null;

  const approvedAt = parseIsoDate(raw["approvedAt"]);

  const multiLangScripts: Partial<
    Record<ContentLanguage, ContentGenerationResult>
  > = {};
  if (isPlainObject(raw["multiLangScripts"])) {
    for (const lang of ["English", "Tanglish", "Tamil"] as const) {
      const candidate = raw["multiLangScripts"][lang];
      if (isValidContentResult(candidate)) {
        multiLangScripts[lang] = candidate;
      }
    }
  }

  return {
    ok: true,
    data: {
      id,
      title,
      scriptText,
      aspectRatio,
      mode,
      visualStyle,
      tone,
      niche,
      status,
      analysis,
      understanding,
      scenes,
      audioPlan,
      approvedAt,
      multiLangScripts,
    },
  };
}

export function isValidContentResult(
  raw: unknown,
): raw is ContentGenerationResult {
  if (!isPlainObject(raw)) return false;
  if (!Array.isArray(raw["ideas"]) || !Array.isArray(raw["hooks"])) return false;
  if (!Array.isArray(raw["scriptTimeline"])) return false;
  if (typeof raw["caption"] !== "string" || !Array.isArray(raw["hashtags"])) {
    return false;
  }
  return true;
}

export function validateGeneratedScriptPayload(
  raw: unknown,
):
  | {
      ok: true;
      data: {
        tone: ContentTone;
        niche: string;
        content: ContentGenerationResult;
      };
    }
  | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid generated script payload." };
  }
  const content = raw["content"];
  if (!isValidContentResult(content)) {
    return { ok: false, error: "Generated script content is incomplete." };
  }
  const toneRaw = raw["tone"];
  const tone: ContentTone =
    typeof toneRaw === "string" && VALID_TONES.has(toneRaw as ContentTone)
      ? (toneRaw as ContentTone)
      : "Conversational";
  const niche = sanitizeString(raw["niche"], MAX_NICHE_LEN, "");
  return { ok: true, data: { tone, niche, content } };
}

export function validateSettingsPayload(
  raw: unknown,
): { ok: true; data: UserSettingsPayload } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid settings payload." };
  }
  const modeRaw = raw["defaultMode"];
  const defaultMode: FactoryProductionMode =
    typeof modeRaw === "string" && VALID_MODES.has(modeRaw as FactoryProductionMode)
      ? (modeRaw as FactoryProductionMode)
      : "autonomous";
  const toneRaw = raw["defaultTone"];
  const defaultTone: ContentTone =
    typeof toneRaw === "string" && VALID_TONES.has(toneRaw as ContentTone)
      ? (toneRaw as ContentTone)
      : "Conversational";
  const defaultVisualStyle =
    sanitizeString(
      raw["defaultVisualStyle"],
      MAX_STYLE_LEN,
      "Cinematic Futuristic Studio",
    ) || "Cinematic Futuristic Studio";
  const highQuality3d =
    typeof raw["highQuality3d"] === "boolean" ? raw["highQuality3d"] : true;

  return {
    ok: true,
    data: {
      defaultMode,
      defaultTone,
      defaultVisualStyle,
      highQuality3d,
    },
  };
}
