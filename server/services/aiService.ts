import { GoogleGenAI } from "@google/genai";
import type {
  ContentGenerationResult,
  ContentPreferences,
  VideoAnalysisResult,
} from "../types.ts";
import {
  extractJsonFromText,
  validateAnalysisResult,
  validateContentGenerationResult,
} from "../utils/validation.ts";

const AI_MODELS = ["gemini-3.5-flash-lite", "gemini-helium"] as const;
const AI_TIMEOUT_MS = 90_000;

export class AiServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "AiServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description: "2 to 3 concise lines summarizing the Reel script or concept.",
    },
    hookAnalysis: {
      type: "string",
      description: "Clear 0–3s opening hook breakdown explaining how well the opening line grabs attention.",
    },
    hookScore: {
      type: "integer",
      description: "0 to 100 rubric score for opening hook strength based on the provided text.",
    },
    contentType: {
      type: "string",
      description: "Short category label (e.g., Tutorial, Opinion, Listicle, Story, Product Demo).",
    },
    performanceScores: {
      type: "object",
      properties: {
        pacing: { type: "integer", description: "0 to 100 rating for structural pacing and beat transitions." },
        textOverlay: { type: "integer", description: "0 to 100 rating for visual and on-screen caption potential." },
        audio: { type: "integer", description: "0 to 100 rating for spoken rhythm and delivery punch." },
        clarity: { type: "integer", description: "0 to 100 rating for overall message clarity." },
      },
      required: ["pacing", "textOverlay", "audio", "clarity"],
    },
    performanceFactors: {
      type: "array",
      items: { type: "string" },
      description: "2 to 4 concise content-related observations.",
    },
  },
  required: [
    "summary",
    "hookAnalysis",
    "hookScore",
    "contentType",
    "performanceScores",
    "performanceFactors",
  ],
};

const CONTENT_GENERATION_SCHEMA = {
  type: "object",
  properties: {
    updatedScripts: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            description:
              "Short 2 to 4 word style label (e.g., Direct Hook Cut, Story Arc Cut, Rapid Proof Cut).",
          },
          focus: {
            type: "string",
            description:
              "One short sentence explaining how this updated script fixes weaknesses from the analysis.",
          },
          script: {
            type: "string",
            description:
              "Full ready-to-speak updated rewrite of the creator's original script in the requested tone and language.",
          },
          whatImproved: {
            type: "array",
            minItems: 2,
            maxItems: 3,
            items: { type: "string" },
            description: "2 to 3 crisp bullet points explaining what improved over the draft.",
          },
        },
        required: ["label", "focus", "script", "whatImproved"],
      },
    },
    ideas: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          angle: { type: "string", description: "One crisp sentence describing the fresh angle." },
        },
        required: ["title", "angle"],
      },
    },
    hooks: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: { type: "string" },
    },
    scriptTimeline: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          time: { type: "string", description: "Time range such as 0:00–0:03" },
          visual: { type: "string", description: "What appears on camera." },
          voiceover: { type: "string", description: "Exact spoken line." },
          onScreenText: { type: "string", description: "Short caption overlay on screen." },
        },
        required: ["time", "visual", "voiceover", "onScreenText"],
      },
    },
    caption: { type: "string" },
    hashtags: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["updatedScripts", "ideas", "hooks", "scriptTimeline", "caption", "hashtags"],
};

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new AiServiceError(
      "AI service is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.",
      503,
      "AI_KEY_MISSING",
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AiServiceError(
          "AI request timed out. Try again in a moment.",
          504,
          "AI_TIMEOUT",
        ),
      );
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

function mapProviderError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) {
    return error;
  }

  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (
    lower.includes("403") ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key")
  ) {
    return new AiServiceError(
      "The AI provider rejected GEMINI_API_KEY. Verify your key in Settings > Secrets.",
      403,
      "AI_KEY_INVALID",
    );
  }

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  ) {
    return new AiServiceError(
      "AI quota or rate limit reached. Wait a moment and try again.",
      429,
      "AI_RATE_LIMIT",
    );
  }

  return new AiServiceError(
    "AI could not process this request right now. Please try again.",
    502,
    "AI_PROVIDER_ERROR",
  );
}

function isQuotaOrRateLimit(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  );
}

async function runStructuredInteraction(
  ai: GoogleGenAI,
  params: {
    input: string;
    systemInstruction: string;
    schema: Record<string, unknown>;
  },
): Promise<string | undefined> {
  let lastError: unknown;
  for (let i = 0; i < AI_MODELS.length; i++) {
    const model = AI_MODELS[i];
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: params.input,
          system_instruction: params.systemInstruction,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: params.schema,
          },
          store: false,
        }),
        AI_TIMEOUT_MS,
      );
      return interaction.output_text;
    } catch (err) {
      lastError = err;
      if (isQuotaOrRateLimit(err) && i < AI_MODELS.length - 1) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function analyzeReelText(text: string): Promise<VideoAnalysisResult> {
  const ai = getClient();

  const prompt = [
    "Analyze this Instagram Reel idea, hook, or draft script (written in English or Tanglish):",
    '"""',
    text,
    '"""',
    "",
    "Return JSON with:",
    "- summary: 2 to 3 concise lines summarizing the Reel angle and core takeaway.",
    "- hookAnalysis: breakdown of the 0–3s opening hook line and why it holds or loses attention.",
    "- hookScore: integer 0–100 assessing opening hook strength.",
    "- contentType: concise 1–2 word label (e.g. Tutorial, Opinion, Listicle, Story).",
    "- performanceScores: integer 0–100 ratings for pacing (edit rhythm potential), textOverlay (visual & caption cue strength), audio (spoken flow & punch), and clarity (message clarity).",
    "- performanceFactors: 2 to 4 brief actionable observations about what works or can be tightened.",
    "Do not invent views, likes, comments, or viral guarantees.",
  ].join("\n");

  let outputText: string | undefined;
  try {
    outputText = await runStructuredInteraction(ai, {
      input: prompt,
      systemInstruction:
        "You are VIRALIQ, a calm editorial short-form Reel script analyst. Return only valid JSON matching the requested schema.",
      schema: ANALYSIS_SCHEMA,
    });
  } catch (err) {
    throw mapProviderError(err);
  }

  if (!outputText) {
    throw new AiServiceError(
      "AI returned an empty analysis response. Try again.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }

  let parsed: unknown;
  try {
    parsed = extractJsonFromText(outputText);
  } catch {
    throw new AiServiceError(
      "AI returned malformed analysis data. Try again.",
      502,
      "AI_MALFORMED_RESPONSE",
    );
  }

  const validated = validateAnalysisResult(parsed);
  if (!validated) {
    throw new AiServiceError(
      "AI analysis was missing required fields. Try again.",
      502,
      "AI_INVALID_SCHEMA",
    );
  }

  return validated;
}

export async function generateNewContent(
  analysis: VideoAnalysisResult,
  preferences: ContentPreferences = {
    tone: "Conversational",
    language: "English",
    niche: "",
  },
  sourceText?: string,
): Promise<ContentGenerationResult> {
  const ai = getClient();

  const languageRule =
    preferences.language === "Tamil"
      ? "Write all 3 updatedScripts[].script, hooks, voiceover lines, onScreenText, and caption in clear, natural conversational Tamil script (தமிழ், e.g., 'இந்த 3 தவறுகளை உடனே நிறுத்துங்கள்'). Keep script style labels, focus notes, idea titles, and whatImproved bullets crisp and easy to scan (English or Tamil)."
      : preferences.language === "Tanglish"
        ? "Write all 3 updatedScripts[].script, hooks, voiceover lines, onScreenText, and caption in natural Tanglish (conversational Tamil written in English/Roman script mixed with simple English words, e.g., 'Indha 3 mistakes avoid pannunga'). Keep labels, focus notes, idea titles, and whatImproved bullets crisp and readable."
        : "Write all output in clear, natural conversational English.";

  const prompt = [
    sourceText
      ? [
          "Creator's original Reel idea / draft script to upgrade:",
          '"""',
          sourceText,
          '"""',
          "",
        ].join("\n")
      : "",
    "Reel analysis (use these hook & performance insights to fix weak spots):",
    JSON.stringify(analysis, null, 2),
    "",
    "Creator customization:",
    `- Tone: ${preferences.tone}`,
    `- Niche/Topic focus: ${preferences.niche || "Match the analyzed Reel's niche"}`,
    `- Language: ${languageRule}`,
    "",
    "Requirements:",
    "- Your PRIMARY mission is to make every updated script CLEARLY STRONGER than the creator's original draft:",
    "  * Opening line (0–3s) MUST be 6–14 punchy words using a sharp pattern interrupt (warning/mistake, question, bold contrast, or specific number) — NO greetings or filler words ('hi guys', 'welcome back', 'basically', 'in this video').",
    "  * Fix the exact lowest-scoring items inside analysis.hookBreakdown and analysis.factorDetails (read their improvement notes and apply them directly).",
    "  * Keep beats short and rhythmic (8–14 words avg per sentence) with clear progression (Hook → Proof/Points → Payoff → CTA).",
    "  * Include concrete numbers/specific outcomes and a crisp closing Call To Action (save, comment, share, try today, etc.).",
    "  * Naturally weave in vivid visual/action framing so on-screen text and edit cuts pop.",
    "- EXACTLY 3 distinct updatedScripts rewriting and upgrading the creator's script based on the analysis above:",
    "  1) High-retention direct cut (sharpest 0–3s hook + tight punchy pacing)",
    "  2) Relatable / story-driven cut (curiosity + smoother spoken flow)",
    "  3) Crisp value / proof cut (clear takeaway + stronger CTA)",
    "  Each item needs a short label, one-line focus, full ready-to-speak script, and 2–3 whatImproved points.",
    "- EXACTLY 2 original follow-up ideas (title + crisp one-line angle).",
    "- EXACTLY 3 distinct opening hooks.",
    "- scriptTimeline: 4 to 5 beat rows bringing the strongest upgraded script to life with time (e.g. 0:00–0:03), visual, voiceover, and short onScreenText.",
    "- caption: one engaging Reel caption.",
    "- hashtags: 6 to 10 relevant hashtags starting with #.",
    "Stay original; do not invent engagement numbers or viral guarantees.",
  ]
    .filter(Boolean)
    .join("\n");

  let outputText: string | undefined;
  try {
    outputText = await runStructuredInteraction(ai, {
      input: prompt,
      systemInstruction:
        "You are VIRALIQ, an editorial short-form content strategist. Return only valid JSON matching the requested schema.",
      schema: CONTENT_GENERATION_SCHEMA,
    });
  } catch (err) {
    throw mapProviderError(err);
  }

  if (!outputText) {
    throw new AiServiceError(
      "AI returned an empty content response. Try again.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }

  let parsed: unknown;
  try {
    parsed = extractJsonFromText(outputText);
  } catch {
    throw new AiServiceError(
      "AI returned malformed generated content. Try again.",
      502,
      "AI_MALFORMED_RESPONSE",
    );
  }

  const validated = validateContentGenerationResult(parsed);
  if (!validated || !validated.updatedScripts || validated.updatedScripts.length !== 3) {
    throw new AiServiceError(
      "Generated content was missing required items (3 updated scripts, 2 ideas, 3 hooks, timeline script, caption, hashtags). Try again.",
      502,
      "AI_INVALID_SCHEMA",
    );
  }

  return validated;
}
