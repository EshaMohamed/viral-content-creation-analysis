import type { Request, Response } from "express";
import { AiServiceError } from "../services/aiService.ts";
import {
  analyzeScriptForFactory,
  getFactoryCapabilities,
  rewriteSingleScene,
  synthesizeSceneVoiceover,
} from "../services/factoryService.ts";
import {
  validateAspectRatio,
  validateFactoryScene,
  validateProductionMode,
  validateTtsText,
  validateTtsVoice,
} from "../utils/factoryValidation.ts";
import { validateReelTextInput } from "../utils/validation.ts";

function sendError(res: Response, error: unknown, fallbackMessage: string, fallbackCode: string): void {
  if (error instanceof AiServiceError) {
    res.status(error.statusCode).json({
      error: error.message,
      code: error.code,
    });
    return;
  }
  res.status(500).json({
    error: fallbackMessage,
    code: fallbackCode,
  });
}

export function getFactoryStatus(_req: Request, res: Response): void {
  res.status(200).json(getFactoryCapabilities());
}

export async function analyzeFactoryScript(req: Request, res: Response): Promise<void> {
  const textCheck = validateReelTextInput(req.body?.text);
  if (!textCheck.valid) {
    res.status(400).json({
      error: textCheck.message,
      code: textCheck.code,
    });
    return;
  }

  const aspectRatio = validateAspectRatio(req.body?.aspectRatio);
  const mode = validateProductionMode(req.body?.mode);
  const visualStyle =
    typeof req.body?.visualStyle === "string" && req.body.visualStyle.trim().length > 0
      ? req.body.visualStyle.trim().slice(0, 80)
      : "Cinematic Futuristic Studio";

  try {
    const plan = await analyzeScriptForFactory({
      text: textCheck.text,
      aspectRatio,
      mode,
      visualStyle,
    });
    res.status(200).json(plan);
  } catch (err) {
    sendError(
      res,
      err,
      "Failed to analyze script and build production scenes.",
      "FACTORY_ANALYZE_FAILED",
    );
  }
}

export async function rewriteFactoryScene(req: Request, res: Response): Promise<void> {
  const scene = validateFactoryScene(req.body?.scene, 0);
  if (!scene) {
    res.status(400).json({
      error: "A valid scene object is required.",
      code: "INVALID_SCENE",
    });
    return;
  }

  const instruction =
    typeof req.body?.instruction === "string" ? req.body.instruction.trim().slice(0, 500) : "";
  if (!instruction) {
    res.status(400).json({
      error: "Enter instructions describing how to improve this scene.",
      code: "EMPTY_INSTRUCTION",
    });
    return;
  }

  const aspectRatio = validateAspectRatio(req.body?.aspectRatio);

  try {
    const updated = await rewriteSingleScene({
      scene,
      instruction,
      aspectRatio,
    });
    res.status(200).json({ scene: updated });
  } catch (err) {
    sendError(
      res,
      err,
      "Failed to rewrite this scene.",
      "SCENE_REWRITE_FAILED",
    );
  }
}

export async function generateFactoryVoiceover(req: Request, res: Response): Promise<void> {
  const textCheck = validateTtsText(req.body?.text);
  if (!textCheck.valid) {
    res.status(400).json({
      error: textCheck.message,
      code: textCheck.code,
    });
    return;
  }

  const voice = validateTtsVoice(req.body?.voice);
  const style =
    typeof req.body?.style === "string" ? req.body.style.trim().slice(0, 120) : undefined;

  try {
    const result = await synthesizeSceneVoiceover({
      text: textCheck.text,
      voice,
      style,
    });
    res.status(200).json(result);
  } catch (err) {
    sendError(
      res,
      err,
      "Failed to synthesize voiceover audio.",
      "TTS_FAILED",
    );
  }
}
