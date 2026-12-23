import type {
  AnalyzeTextResponse,
  ContentGenerateResponse,
  ContentPreferences,
  VideoAnalysisResult,
} from "../types/viraliq.ts";

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const data = (await response.json()) as {
      error?: string;
      code?: string;
    };
    if (import.meta.env.DEV) {
      console.error("[VIRALIQ API]", {
        status: response.status,
        code: data.code,
        rawError: data.error,
      });
    }
    return new ApiClientError(
      data.error || "Could not complete this request right now. Please try again.",
      data.code || "REQUEST_FAILED",
      response.status,
    );
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error("[VIRALIQ API] Failed to parse error response", err);
    }
    return new ApiClientError(
      "Could not reach the server. Check your connection and try again.",
      "NETWORK_ERROR",
      response.status,
    );
  }
}

export async function analyzeReelText(text: string): Promise<AnalyzeTextResponse> {
  let response: Response;
  try {
    response = await fetch("/api/analyze/text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    throw new ApiClientError(
      "Network error while analysing your text. Please try again.",
      "NETWORK_ERROR",
      0,
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as AnalyzeTextResponse;
}

export async function generateContentFromAnalysis(
  analysis: VideoAnalysisResult,
  preferences?: ContentPreferences,
  sourceText?: string,
): Promise<ContentGenerateResponse> {
  let response: Response;
  try {
    response = await fetch("/api/content/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ analysis, preferences, sourceText }),
    });
  } catch {
    throw new ApiClientError(
      "Network error while generating content. Please try again.",
      "NETWORK_ERROR",
      0,
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as ContentGenerateResponse;
}
