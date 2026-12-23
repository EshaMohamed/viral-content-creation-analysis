import { GoogleGenAI } from "@google/genai";
import type {
  FactoryAnalyzeResponse,
  FactoryAspectRatio,
  FactoryCapabilityStatus,
  FactoryProductionMode,
  FactoryScene,
} from "../types.ts";
import { AiServiceError } from "./aiService.ts";
import {
  validateFactoryPlan,
  validateFactoryScene,
} from "../utils/factoryValidation.ts";
import { extractJsonFromText } from "../utils/validation.ts";
import {
  analyzeScriptRealTime,
  blendScores,
  type FactorBreakdownDetail,
  type FactorKey,
  type HookRubricCriterion,
} from "../../shared/realTimeScoreEngine.ts";

const TEXT_MODELS = ["gemini-3.5-flash-lite", "gemini-helium"] as const;
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const REQUEST_TIMEOUT_MS = 90_000;

function getConfiguredApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return apiKey;
}

const audioAiCache: { key: string | null; client: GoogleGenAI | null } = {
  key: null,
  client: null,
};

function getTextClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    throw new AiServiceError(
      "AI service is not configured yet. Configure GEMINI_API_KEY on the server.",
      503,
      "AI_KEY_MISSING",
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getAudioClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    throw new AiServiceError(
      "AI voice service is not configured yet. Configure GEMINI_API_KEY on the server.",
      503,
      "AI_KEY_MISSING",
    );
  }
  if (!audioAiCache.client || audioAiCache.key !== apiKey) {
    audioAiCache.key = apiKey;
    audioAiCache.client = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return audioAiCache.client;
}

export function getFactoryCapabilities(): FactoryCapabilityStatus {
  const hasKey = Boolean(getConfiguredApiKey());
  return {
    textAnalysisReady: hasKey,
    sceneExtractionReady: hasKey,
    ttsReady: hasKey,
    imageGenerationReady: false,
    videoGenerationReady: false,
    musicGenerationReady: false,
    textModel: TEXT_MODELS[0],
    ttsModel: TTS_MODEL,
    mediaTierNotice:
      "AI script analysis, 8-stage scene extraction, visual prompt engineering, and voiceover TTS run on standard server-side Gemini. Direct cloud image, video, and music rendering require enabling a paid API key in AI Studio.",
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AiServiceError(
          "AI request timed out. Please try again in a moment.",
          504,
          "AI_TIMEOUT",
        ),
      );
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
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

function mapFactoryError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) return error;
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (
    lower.includes("403") ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid")
  ) {
    return new AiServiceError(
      "The server API key was rejected by the AI provider.",
      403,
      "AI_KEY_INVALID",
    );
  }
  if (isQuotaOrRateLimit(error)) {
    return new AiServiceError(
      "AI quota or rate limit reached. Wait a moment and try again.",
      429,
      "AI_RATE_LIMIT",
    );
  }
  if (lower.includes("404") || lower.includes("not found")) {
    return new AiServiceError(
      "Requested AI model is currently unavailable for this project key.",
      503,
      "MODEL_UNAVAILABLE",
    );
  }
  return new AiServiceError(
    "AI could not complete this request right now. Please try again.",
    502,
    "AI_PROVIDER_ERROR",
  );
}

const FACTORY_PLAN_SCHEMA = {
  type: "object",
  properties: {
    projectTitle: {
      type: "string",
      description: "Crisp 3 to 6 word production title.",
    },
    analysis: {
      type: "object",
      properties: {
        summary: { type: "string" },
        hookAnalysis: { type: "string" },
        hookScore: { type: "integer" },
        contentType: { type: "string" },
        contentApproach: {
          type: "string",
          description: "Delivery style, e.g. Direct-to-camera, Voice-over narrative, 3D visual showcase, Text-led listicle.",
        },
        hookPattern: {
          type: "string",
          description: "Opening hook pattern, e.g. Question, Warning/Mistake, Numbered Promise, Curiosity Gap, Visual Scene.",
        },
        psychTriggers: {
          type: "array",
          items: { type: "string" },
          description: "2 to 5 psychological triggers actually present in the script.",
        },
        hookRubric: {
          type: "array",
          minItems: 4,
          maxItems: 4,
          items: {
            type: "object",
            properties: {
              id: {
                type: "string",
                enum: [
                  "pattern_interrupt",
                  "curiosity_triggers",
                  "specificity_stakes",
                  "delivery_fit",
                ],
              },
              score: { type: "integer", description: "0 to 25 strict rubric score." },
              evidence: { type: "string", description: "Exact short quote or measured cue from the script." },
              reason: { type: "string", description: "Concrete 1-sentence justification referencing the script." },
            },
            required: ["id", "score", "evidence", "reason"],
          },
        },
        factorRubric: {
          type: "array",
          minItems: 4,
          maxItems: 4,
          items: {
            type: "object",
            properties: {
              key: {
                type: "string",
                enum: ["pacing", "textOverlay", "audio", "clarity"],
              },
              score: { type: "integer", description: "0 to 100 strict rubric score." },
              evidence: { type: "string", description: "Exact short quote or structural signal from the script." },
              strength: { type: "string", description: "What actually works in this script." },
              improvement: { type: "string", description: "Concrete edit that raises this score." },
            },
            required: ["key", "score", "evidence", "strength", "improvement"],
          },
        },
        performanceScores: {
          type: "object",
          properties: {
            pacing: { type: "integer" },
            textOverlay: { type: "integer" },
            audio: { type: "integer" },
            clarity: { type: "integer" },
          },
          required: ["pacing", "textOverlay", "audio", "clarity"],
        },
        performanceFactors: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "summary",
        "hookAnalysis",
        "hookScore",
        "contentType",
        "contentApproach",
        "hookPattern",
        "psychTriggers",
        "hookRubric",
        "factorRubric",
        "performanceScores",
        "performanceFactors",
      ],
    },
    understanding: {
      type: "object",
      properties: {
        meaning: { type: "string" },
        context: { type: "string" },
        tone: { type: "string" },
        detectedLanguage: { type: "string" },
        characters: { type: "array", items: { type: "string" } },
        storytellingStructure: { type: "string" },
        targetAudience: { type: "string" },
        pacingSummary: { type: "string" },
      },
      required: [
        "meaning",
        "context",
        "tone",
        "detectedLanguage",
        "characters",
        "storytellingStructure",
        "targetAudience",
        "pacingSummary",
      ],
    },
    scenes: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          sceneNumber: { type: "integer" },
          title: { type: "string" },
          description: { type: "string" },
          characters: { type: "array", items: { type: "string" } },
          environment: { type: "string" },
          action: { type: "string" },
          imagePrompt: { type: "string" },
          videoPrompt: { type: "string" },
          cameraMovement: { type: "string" },
          visualStyle: { type: "string" },
          lighting: { type: "string" },
          durationSec: { type: "integer" },
          voiceover: { type: "string" },
          dialogue: { type: "string" },
          bgm: { type: "string" },
          sfx: { type: "string" },
        },
        required: [
          "sceneNumber",
          "title",
          "description",
          "characters",
          "environment",
          "action",
          "imagePrompt",
          "videoPrompt",
          "cameraMovement",
          "visualStyle",
          "lighting",
          "durationSec",
          "voiceover",
          "dialogue",
          "bgm",
          "sfx",
        ],
      },
    },
    audioPlan: {
      type: "object",
      properties: {
        overallMusicDirection: { type: "string" },
        mood: { type: "string" },
        tempoBpm: { type: "integer" },
        voicePersona: { type: "string" },
        keySfxCues: { type: "array", items: { type: "string" } },
      },
      required: [
        "overallMusicDirection",
        "mood",
        "tempoBpm",
        "voicePersona",
        "keySfxCues",
      ],
    },
  },
  required: ["projectTitle", "analysis", "understanding", "scenes", "audioPlan"],
};

const SINGLE_SCENE_SCHEMA = {
  type: "object",
  properties: {
    sceneNumber: { type: "integer" },
    title: { type: "string" },
    description: { type: "string" },
    characters: { type: "array", items: { type: "string" } },
    environment: { type: "string" },
    action: { type: "string" },
    imagePrompt: { type: "string" },
    videoPrompt: { type: "string" },
    cameraMovement: { type: "string" },
    visualStyle: { type: "string" },
    lighting: { type: "string" },
    durationSec: { type: "integer" },
    voiceover: { type: "string" },
    dialogue: { type: "string" },
    bgm: { type: "string" },
    sfx: { type: "string" },
  },
  required: [
    "sceneNumber",
    "title",
    "description",
    "characters",
    "environment",
    "action",
    "imagePrompt",
    "videoPrompt",
    "cameraMovement",
    "visualStyle",
    "lighting",
    "durationSec",
    "voiceover",
    "dialogue",
    "bgm",
    "sfx",
  ],
};

async function runStructuredJson(
  ai: GoogleGenAI,
  input: string,
  systemInstruction: string,
  schema: Record<string, unknown>,
): Promise<string | undefined> {
  let lastErr: unknown;
  for (let i = 0; i < TEXT_MODELS.length; i++) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: TEXT_MODELS[i],
          input,
          system_instruction: systemInstruction,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema,
          },
          store: false,
        }),
        REQUEST_TIMEOUT_MS,
      );
      return interaction.output_text;
    } catch (err) {
      lastErr = err;
      if (isQuotaOrRateLimit(err) && i < TEXT_MODELS.length - 1) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function analyzeScriptForFactory(params: {
  text: string;
  aspectRatio: FactoryAspectRatio;
  mode: FactoryProductionMode;
  visualStyle: string;
}): Promise<FactoryAnalyzeResponse> {
  const ai = getTextClient();
  const realTime = analyzeScriptRealTime(params.text);

  const prompt = [
    "Analyze this user video script with STRICT, EVIDENCE-BASED grading (never guess random or flattering scores).",
    `Target aspect ratio: ${params.aspectRatio}`,
    `Preferred visual style: ${params.visualStyle}`,
    "",
    "Measured deterministic script telemetry (ground truth — respect these facts):",
    JSON.stringify(
      {
        wordCount: realTime.telemetry.wordCount,
        sentenceCount: realTime.telemetry.sentenceCount,
        avgWordsPerSentence: realTime.telemetry.avgWordsPerSentence,
        estimatedDurationSec: realTime.telemetry.estimatedDurationSec,
        openingHookText: realTime.telemetry.openingHookText,
        openingWordCount: realTime.telemetry.openingWordCount,
        openingSecondsEst: realTime.telemetry.openingSecondsEst,
        detectedPattern: realTime.telemetry.hookPattern,
        detectedTriggers: realTime.telemetry.psychTriggers,
        visualCueCount: realTime.telemetry.visualCueCount,
        spokenCueCount: realTime.telemetry.spokenCueCount,
        ctaPresent: realTime.telemetry.ctaPresent,
        fillerMatches: realTime.telemetry.fillerMatches,
        numberCount: realTime.telemetry.numberCount,
        detectedLanguageHint: realTime.telemetry.detectedLanguageHint,
      },
      null,
      2,
    ),
    "",
    "Script:",
    '"""',
    params.text,
    '"""',
    "",
    "Produce strictly factual JSON covering:",
    "1. projectTitle: concise 3–6 word title.",
    "2. analysis:",
    "   - summary: concise factual summary of the script.",
    "   - hookAnalysis: critical 0–3s hook audit referencing the actual opening words.",
    "   - contentType: e.g., Tutorial, Storytime, Product Demo, Listicle, Promo, Myth-Bust.",
    "   - contentApproach: e.g., Voice-over visual showcase, Direct-to-camera, Text-led breakdown.",
    "   - hookPattern: concrete hook formula actually used.",
    "   - psychTriggers: 2–5 psychological triggers actually present (do not invent absent ones).",
    "   - hookRubric: EXACTLY 4 items (pattern_interrupt, curiosity_triggers, specificity_stakes, delivery_fit), each scored 0–25 strictly (weak/generic = 5–12, average = 13–17, sharp = 18–21, exceptional = 22–25) WITH exact quoted evidence from the script and a 1-sentence reason.",
    "   - hookScore: exact sum of the 4 hookRubric scores (0–100).",
    "   - factorRubric: EXACTLY 4 items (pacing, textOverlay, audio, clarity), each scored 0–100 strictly based on the script text & telemetry, WITH exact quoted evidence, real strength, and specific actionable improvement.",
    "   - performanceScores: pacing, textOverlay, audio, clarity matching factorRubric.",
    "   - performanceFactors: 3–4 concrete, script-specific findings (include weaknesses if present).",
    "3. understanding: meaning, context, tone, detectedLanguage, characters[], storytellingStructure, targetAudience, pacingSummary.",
    "4. scenes: 4 to 5 sequential visual scenes extracted faithfully from the script.",
    "5. audioPlan: overallMusicDirection, mood, tempoBpm (75–140), voicePersona, keySfxCues[].",
    "Never invent view counts, viral guarantees, or inflated scores.",
  ].join("\n");

  let outputText: string | undefined;
  try {
    outputText = await runStructuredJson(
      ai,
      prompt,
      "You are an objective, strict short-form video analyst inside VIRALIQ. Grade strictly against the script evidence and measured telemetry. Weak hooks must score low (<55); solid hooks 55–74; truly strong specific hooks 75+. Return strictly valid JSON.",
      FACTORY_PLAN_SCHEMA,
    );
  } catch (err) {
    throw mapFactoryError(err);
  }

  if (!outputText) {
    throw new AiServiceError(
      "AI returned an empty production plan. Try again.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }

  let parsed: unknown;
  try {
    parsed = extractJsonFromText(outputText);
  } catch {
    throw new AiServiceError(
      "AI returned malformed production plan JSON. Try again.",
      502,
      "AI_MALFORMED_RESPONSE",
    );
  }

  const validated = validateFactoryPlan(parsed);
  if (!validated) {
    throw new AiServiceError(
      "Production plan was missing required scenes or analysis fields.",
      502,
      "AI_INVALID_SCHEMA",
    );
  }

  // Ground Hook Rubric & Performance Factors strictly by blending AI semantic rubric + deterministic measurements
  const rawAnalysisObj =
    parsed && typeof parsed === "object"
      ? ((parsed as Record<string, unknown>).analysis as Record<string, unknown> | undefined)
      : undefined;

  const rawHookRubric = Array.isArray(rawAnalysisObj?.hookRubric)
    ? (rawAnalysisObj.hookRubric as Array<Record<string, unknown>>)
    : [];

  const hookBreakdown: HookRubricCriterion[] = realTime.hookBreakdown.map((measuredItem) => {
    const match = rawHookRubric.find((r) => r && r.id === measuredItem.id);
    const aiRawScore =
      match && typeof match.score === "number" && Number.isFinite(match.score)
        ? Math.max(0, Math.min(25, match.score))
        : measuredItem.score;
    // Scale 0-25 into 0-100, blend 55% semantic rubric + 45% measured telemetry, scale back to 0-25 integer
    const blended25 = Math.max(
      0,
      Math.min(25, Math.round(blendScores(measuredItem.score * 4, aiRawScore * 4) / 4)),
    );
    return {
      ...measuredItem,
      score: blended25,
      evidence:
        match && typeof match.evidence === "string" && match.evidence.trim().length > 0
          ? match.evidence.trim().slice(0, 180)
          : measuredItem.evidence,
      reason:
        match && typeof match.reason === "string" && match.reason.trim().length > 0
          ? match.reason.trim().slice(0, 220)
          : measuredItem.reason,
    };
  });

  // Exact mathematical sum of the 4 rubric criteria (zero mismatch, zero randomness!)
  const groundedHookScore = hookBreakdown.reduce((sum, item) => sum + item.score, 0);

  const rawFactorRubric = Array.isArray(rawAnalysisObj?.factorRubric)
    ? (rawAnalysisObj.factorRubric as Array<Record<string, unknown>>)
    : [];

  const factorDetails: FactorBreakdownDetail[] = realTime.factorDetails.map((measuredFactor) => {
    const match = rawFactorRubric.find((r) => r && r.key === measuredFactor.key);
    const aiFactorScore =
      match && typeof match.score === "number" && Number.isFinite(match.score)
        ? Math.max(0, Math.min(100, match.score))
        : validated.analysis.performanceScores[measuredFactor.key];
    const blendedScore = blendScores(measuredFactor.measuredScore, aiFactorScore);
    return {
      ...measuredFactor,
      score: blendedScore,
      evidence:
        match && typeof match.evidence === "string" && match.evidence.trim().length > 0
          ? match.evidence.trim().slice(0, 180)
          : measuredFactor.evidence,
      strength:
        match && typeof match.strength === "string" && match.strength.trim().length > 0
          ? match.strength.trim().slice(0, 220)
          : measuredFactor.strength,
      improvement:
        match && typeof match.improvement === "string" && match.improvement.trim().length > 0
          ? match.improvement.trim().slice(0, 220)
          : measuredFactor.improvement,
    };
  });

  const performanceScores: Record<FactorKey, number> = {
    pacing: factorDetails.find((f) => f.key === "pacing")?.score ?? realTime.performanceScores.pacing,
    textOverlay:
      factorDetails.find((f) => f.key === "textOverlay")?.score ??
      realTime.performanceScores.textOverlay,
    audio: factorDetails.find((f) => f.key === "audio")?.score ?? realTime.performanceScores.audio,
    clarity:
      factorDetails.find((f) => f.key === "clarity")?.score ?? realTime.performanceScores.clarity,
  };

  const aiTriggers = Array.isArray(rawAnalysisObj?.psychTriggers)
    ? (rawAnalysisObj.psychTriggers as unknown[])
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim())
    : [];
  const mergedTriggers = Array.from(
    new Set([...realTime.telemetry.psychTriggers, ...aiTriggers]),
  ).slice(0, 6);

  const contentApproach =
    typeof rawAnalysisObj?.contentApproach === "string" && rawAnalysisObj.contentApproach.trim()
      ? rawAnalysisObj.contentApproach.trim().slice(0, 100)
      : "Voice-over & visual beat breakdown";

  const hookPattern =
    typeof rawAnalysisObj?.hookPattern === "string" && rawAnalysisObj.hookPattern.trim()
      ? rawAnalysisObj.hookPattern.trim().slice(0, 80)
      : realTime.telemetry.hookPattern;

  return {
    ...validated,
    analysis: {
      ...validated.analysis,
      hookScore: groundedHookScore,
      performanceScores,
      contentApproach,
      hookPattern,
      psychTriggers: mergedTriggers,
      hookBreakdown,
      factorDetails,
      telemetry: realTime.telemetry,
      scoringMode: "realtime-hybrid",
      analyzedAt: new Date().toISOString(),
    },
    source: {
      type: "text",
      text: params.text,
      aspectRatio: params.aspectRatio,
      mode: params.mode,
      visualStyle: params.visualStyle,
    },
  };
}

export async function rewriteSingleScene(params: {
  scene: FactoryScene;
  instruction: string;
  aspectRatio: FactoryAspectRatio;
}): Promise<FactoryScene> {
  const ai = getTextClient();

  const prompt = [
    `Refine Scene ${params.scene.sceneNumber} according to the creator's instruction.`,
    `Target aspect ratio: ${params.aspectRatio}`,
    `Creator instruction: ${params.instruction}`,
    "",
    "Current scene JSON:",
    JSON.stringify(params.scene, null, 2),
    "",
    "Return an upgraded scene JSON keeping sceneNumber consistent and sharpening imagePrompt, videoPrompt, cameraMovement, lighting, and voiceover.",
  ].join("\n");

  let outputText: string | undefined;
  try {
    outputText = await runStructuredJson(
      ai,
      prompt,
      "You are a senior film director and prompt engineer. Return only valid JSON matching the single scene schema.",
      SINGLE_SCENE_SCHEMA,
    );
  } catch (err) {
    throw mapFactoryError(err);
  }

  if (!outputText) {
    throw new AiServiceError(
      "AI returned an empty scene rewrite.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }

  let parsed: unknown;
  try {
    parsed = extractJsonFromText(outputText);
  } catch {
    throw new AiServiceError(
      "AI returned malformed scene JSON.",
      502,
      "AI_MALFORMED_RESPONSE",
    );
  }

  const validated = validateFactoryScene(parsed, Math.max(0, params.scene.sceneNumber - 1));
  if (!validated) {
    throw new AiServiceError(
      "Rewritten scene was missing required fields.",
      502,
      "AI_INVALID_SCHEMA",
    );
  }

  return {
    ...validated,
    id: params.scene.id,
    sceneNumber: params.scene.sceneNumber,
  };
}

export async function synthesizeSceneVoiceover(params: {
  text: string;
  voice: string;
  style?: string;
}): Promise<{ audioBase64: string; mimeType: string; voice: string }> {
  const audioAi = getAudioClient();
  const cleanStyle = params.style?.trim() || "Clear, warm, modern video narrator";

  try {
    const interaction = await withTimeout(
      audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: "text",
            text: params.text,
            annotations: [
              {
                type: "speech_metadata",
                style: cleanStyle,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              voice: params.voice,
            },
          ],
        },
        store: false,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new AiServiceError(
        "Voice model returned no audio output. Try browser voice preview instead.",
        502,
        "TTS_EMPTY_AUDIO",
      );
    }

    return {
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      voice: params.voice,
    };
  } catch (err) {
    throw mapFactoryError(err);
  }
}
