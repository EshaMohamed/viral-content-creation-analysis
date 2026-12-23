import type {
  ContentGenerationResult,
  ContentIdea,
  ContentLanguage,
  ContentPreferences,
  ContentTone,
  ImprovedScript,
  PerformanceScores,
  ScriptTimelineRow,
  UpdatedScript,
  VideoAnalysisResult,
} from "../types.ts";

export const MIN_REEL_TEXT_LEN = 10;
export const MAX_REEL_TEXT_LEN = 3000;

export type TextInputValidationResult =
  | { valid: true; text: string }
  | {
      valid: false;
      code: "EMPTY_TEXT" | "TEXT_TOO_SHORT" | "TEXT_TOO_LONG";
      message: string;
    };

export function validateReelTextInput(raw: unknown): TextInputValidationResult {
  if (typeof raw !== "string") {
    return {
      valid: false,
      code: "EMPTY_TEXT",
      message: "Enter a Reel idea, hook, or script before running analysis.",
    };
  }

  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (!cleaned) {
    return {
      valid: false,
      code: "EMPTY_TEXT",
      message: "Enter a Reel idea, hook, or script before running analysis.",
    };
  }

  if (cleaned.length < MIN_REEL_TEXT_LEN) {
    return {
      valid: false,
      code: "TEXT_TOO_SHORT",
      message: `Enter at least ${MIN_REEL_TEXT_LEN} characters so AI can evaluate your hook and flow.`,
    };
  }

  if (cleaned.length > MAX_REEL_TEXT_LEN) {
    return {
      valid: false,
      code: "TEXT_TOO_LONG",
      message: `Keep your input under ${MAX_REEL_TEXT_LEN.toLocaleString()} characters.`,
    };
  }

  return { valid: true, text: cleaned };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function clampScore(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function validateAnalysisResult(raw: unknown): VideoAnalysisResult | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  if (
    !isNonEmptyString(obj.summary) ||
    !isNonEmptyString(obj.hookAnalysis) ||
    !isNonEmptyString(obj.contentType)
  ) {
    return null;
  }

  const hookScore = clampScore(obj.hookScore);
  if (hookScore === null) {
    return null;
  }

  const rawScores = obj.performanceScores as Record<string, unknown> | undefined;
  if (!rawScores || typeof rawScores !== "object") {
    return null;
  }

  const pacing = clampScore(rawScores.pacing);
  const textOverlay = clampScore(rawScores.textOverlay);
  const audio = clampScore(rawScores.audio);
  const clarity = clampScore(rawScores.clarity);

  if (pacing === null || textOverlay === null || audio === null || clarity === null) {
    return null;
  }

  const performanceScores: PerformanceScores = {
    pacing,
    textOverlay,
    audio,
    clarity,
  };

  const performanceFactors = Array.isArray(obj.performanceFactors)
    ? obj.performanceFactors
        .filter((item): item is string => isNonEmptyString(item))
        .map((item) => item.trim())
    : [];

  if (performanceFactors.length === 0) {
    return null;
  }

  return {
    summary: obj.summary.trim(),
    hookAnalysis: obj.hookAnalysis.trim(),
    hookScore,
    contentType: obj.contentType.trim(),
    performanceScores,
    performanceFactors,
  };
}

function parseIdea(raw: unknown): ContentIdea | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (!isNonEmptyString(obj.title) || !isNonEmptyString(obj.angle)) {
    return null;
  }
  return {
    title: obj.title.trim(),
    angle: obj.angle.trim(),
  };
}

function parseUpdatedScript(raw: unknown): UpdatedScript | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (!isNonEmptyString(obj.label) || !isNonEmptyString(obj.script)) {
    return null;
  }
  const whatImproved = Array.isArray(obj.whatImproved)
    ? obj.whatImproved
        .filter((item): item is string => isNonEmptyString(item))
        .map((item) => item.trim())
    : [];
  return {
    label: obj.label.trim(),
    focus: isNonEmptyString(obj.focus) ? obj.focus.trim() : "Sharper retention rewrite.",
    script: obj.script.trim(),
    whatImproved,
  };
}

function parseTimelineRow(raw: unknown): ScriptTimelineRow | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    !isNonEmptyString(obj.time) ||
    !isNonEmptyString(obj.visual) ||
    !isNonEmptyString(obj.voiceover)
  ) {
    return null;
  }
  return {
    time: obj.time.trim(),
    visual: obj.visual.trim(),
    voiceover: obj.voiceover.trim(),
    onScreenText: isNonEmptyString(obj.onScreenText) ? obj.onScreenText.trim() : "—",
  };
}

export function validateContentGenerationResult(
  raw: unknown,
): ContentGenerationResult | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.ideas) || obj.ideas.length !== 2) {
    return null;
  }
  const idea1 = parseIdea(obj.ideas[0]);
  const idea2 = parseIdea(obj.ideas[1]);
  if (!idea1 || !idea2) {
    return null;
  }

  if (!Array.isArray(obj.hooks) || obj.hooks.length !== 3) {
    return null;
  }
  if (
    !isNonEmptyString(obj.hooks[0]) ||
    !isNonEmptyString(obj.hooks[1]) ||
    !isNonEmptyString(obj.hooks[2])
  ) {
    return null;
  }

  if (!Array.isArray(obj.scriptTimeline) || obj.scriptTimeline.length === 0) {
    return null;
  }
  const scriptTimeline = obj.scriptTimeline
    .map(parseTimelineRow)
    .filter((row): row is ScriptTimelineRow => row !== null);
  if (scriptTimeline.length === 0) {
    return null;
  }

  if (!isNonEmptyString(obj.caption)) {
    return null;
  }

  if (!Array.isArray(obj.hashtags)) {
    return null;
  }
  const hashtags = obj.hashtags
    .filter((tag): tag is string => isNonEmptyString(tag))
    .map((tag) => {
      const cleaned = tag.trim().replace(/\s+/g, "");
      return cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
    })
    .filter((tag) => tag.length > 1);

  if (hashtags.length === 0) {
    return null;
  }

  let updatedScripts: UpdatedScript[] | undefined;
  if (obj.updatedScripts !== undefined) {
    if (!Array.isArray(obj.updatedScripts) || obj.updatedScripts.length !== 3) {
      return null;
    }
    const parsedScripts = obj.updatedScripts
      .map(parseUpdatedScript)
      .filter((item): item is UpdatedScript => item !== null);
    if (parsedScripts.length !== 3) {
      return null;
    }
    updatedScripts = parsedScripts;
  }

  let improvedScript: ImprovedScript | undefined;
  if (obj.improvedScript && typeof obj.improvedScript === "object") {
    const rawImp = obj.improvedScript as Record<string, unknown>;
    if (isNonEmptyString(rawImp.rewritten)) {
      const whatChanged = Array.isArray(rawImp.whatChanged)
        ? rawImp.whatChanged
            .filter((item): item is string => isNonEmptyString(item))
            .map((item) => item.trim())
        : [];
      improvedScript = {
        rewritten: rawImp.rewritten.trim(),
        whatChanged,
      };
    }
  }

  return {
    ...(updatedScripts ? { updatedScripts } : {}),
    ...(improvedScript ? { improvedScript } : {}),
    ideas: [idea1, idea2],
    hooks: [obj.hooks[0].trim(), obj.hooks[1].trim(), obj.hooks[2].trim()],
    scriptTimeline,
    caption: obj.caption.trim(),
    hashtags,
  };
}

export function extractJsonFromText(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Empty AI response");
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Malformed JSON in AI response");
  }
}

const VALID_TONES = new Set<ContentTone>([
  "Conversational",
  "Bold",
  "Educational",
  "Storytelling",
]);

const VALID_LANGUAGES = new Set<ContentLanguage>(["English", "Tanglish", "Tamil"]);

export function validateContentPreferences(raw: unknown): ContentPreferences {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const tone =
    typeof obj.tone === "string" && VALID_TONES.has(obj.tone as ContentTone)
      ? (obj.tone as ContentTone)
      : "Conversational";
  const language =
    typeof obj.language === "string" && VALID_LANGUAGES.has(obj.language as ContentLanguage)
      ? (obj.language as ContentLanguage)
      : "English";
  const niche =
    typeof obj.niche === "string"
      ? obj.niche.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 80)
      : "";

  return { tone, language, niche };
}
