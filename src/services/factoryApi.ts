import type {
  FactoryAnalyzeResponse,
  FactoryAspectRatio,
  FactoryCapabilityStatus,
  FactoryProductionMode,
  FactoryScene,
} from "../types/factory.ts";
import { ApiClientError } from "./api.ts";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      data?.error || "Request failed. Please try again.",
      data?.code || "API_ERROR",
      res.status,
    );
  }
  return data as T;
}

export async function fetchFactoryCapabilities(): Promise<FactoryCapabilityStatus> {
  const res = await fetch("/api/factory/status");
  if (!res.ok) {
    throw new ApiClientError("Could not read server capabilities.", "STATUS_FAILED", res.status);
  }
  return (await res.json()) as FactoryCapabilityStatus;
}

export async function runFactoryAnalysis(params: {
  text: string;
  aspectRatio: FactoryAspectRatio;
  mode: FactoryProductionMode;
  visualStyle: string;
}): Promise<FactoryAnalyzeResponse> {
  return postJson<FactoryAnalyzeResponse>("/api/factory/analyze", params);
}

export async function rewriteFactorySceneApi(params: {
  scene: FactoryScene;
  instruction: string;
  aspectRatio: FactoryAspectRatio;
}): Promise<{ scene: FactoryScene }> {
  return postJson<{ scene: FactoryScene }>("/api/factory/scene/rewrite", params);
}

export async function generateVoiceoverTtsApi(params: {
  text: string;
  voice: string;
  style?: string;
}): Promise<{ audioBase64: string; mimeType: string; voice: string }> {
  return postJson<{ audioBase64: string; mimeType: string; voice: string }>(
    "/api/factory/audio/tts",
    params,
  );
}
