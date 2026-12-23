import type { Request, Response } from "express";
import {
  AiServiceError,
  analyzeReelText,
  generateNewContent,
} from "../services/aiService.ts";
import {
  validateAnalysisResult,
  validateContentPreferences,
  validateReelTextInput,
} from "../utils/validation.ts";

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json({
    status: "ok",
    service: "VIRALIQ",
    mode: "text",
    timestamp: new Date().toISOString(),
  });
}

export async function analyzeText(req: Request, res: Response): Promise<void> {
  const textCheck = validateReelTextInput(req.body?.text);
  if (!textCheck.valid) {
    res.status(400).json({
      error: textCheck.message,
      code: textCheck.code,
    });
    return;
  }

  try {
    const analysis = await analyzeReelText(textCheck.text);
    res.status(200).json({
      analysis,
      source: {
        type: "text",
        text: textCheck.text,
      },
    });
  } catch (error) {
    if (error instanceof AiServiceError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }
    res.status(500).json({
      error: "An unexpected error occurred while analysing the text. Please try again.",
      code: "PROCESSING_FAILED",
    });
  }
}

export async function generateContent(req: Request, res: Response): Promise<void> {
  const analysis = validateAnalysisResult(req.body?.analysis);
  if (!analysis) {
    res.status(400).json({
      error: "A completed analysis is required before generating new content.",
      code: "INVALID_ANALYSIS_CONTEXT",
    });
    return;
  }

  const preferences = validateContentPreferences(req.body?.preferences);
  const sourceText =
    typeof req.body?.sourceText === "string"
      ? req.body.sourceText.trim().slice(0, 3000)
      : undefined;

  try {
    const content = await generateNewContent(analysis, preferences, sourceText);
    res.status(200).json({ content });
  } catch (error) {
    if (error instanceof AiServiceError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }
    res.status(500).json({
      error: "An unexpected error occurred while generating content. Please try again.",
      code: "GENERATION_FAILED",
    });
  }
}
