import { authFetch } from "../lib/firebase.ts";
import type {
  FactoryProductionMode,
  FactoryProject,
} from "../types/factory.ts";
import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentTone,
} from "../types/viraliq.ts";

export interface AccountProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

export interface RemoteUserSettings {
  defaultMode: FactoryProductionMode;
  defaultTone: ContentTone;
  defaultVisualStyle: string;
  highQuality3d: boolean;
}

export interface AccountBootstrapResponse {
  user: AccountProfile;
  settings: RemoteUserSettings;
  projectCount: number;
}

async function readApiJson<T>(res: Response, fallbackError: string): Promise<T> {
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : fallbackError;
    throw new Error(message);
  }
  return payload as T;
}

export async function fetchAccountBootstrap(): Promise<AccountBootstrapResponse> {
  const res = await authFetch("/api/auth/me");
  return readApiJson<AccountBootstrapResponse>(
    res,
    "Could not load your account right now.",
  );
}

export async function fetchRemoteProjects(): Promise<FactoryProject[]> {
  const res = await authFetch("/api/projects");
  const data = await readApiJson<{ projects: FactoryProject[] }>(
    res,
    "Could not load your saved projects right now.",
  );
  return data.projects;
}

export async function saveRemoteProject(
  project: FactoryProject,
): Promise<FactoryProject> {
  const res = await authFetch(`/api/projects/${encodeURIComponent(project.id)}`, {
    method: "PUT",
    body: JSON.stringify(project),
  });
  const data = await readApiJson<{ project: FactoryProject }>(
    res,
    "Could not save your project right now.",
  );
  return data.project;
}

export async function saveRemoteGeneratedScript(params: {
  projectId: string;
  language: ContentLanguage;
  tone: ContentTone;
  niche: string;
  content: ContentGenerationResult;
}): Promise<FactoryProject> {
  const res = await authFetch(
    `/api/projects/${encodeURIComponent(params.projectId)}/scripts/${encodeURIComponent(params.language)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        tone: params.tone,
        niche: params.niche,
        content: params.content,
      }),
    },
  );
  const data = await readApiJson<{ project: FactoryProject }>(
    res,
    "Could not save upgraded scripts right now.",
  );
  return data.project;
}

export async function deleteRemoteProject(projectId: string): Promise<void> {
  const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "DELETE",
  });
  await readApiJson<{ deleted: boolean }>(
    res,
    "Could not delete this project right now.",
  );
}

export async function syncLocalProjectsToCloud(
  projects: FactoryProject[],
): Promise<{ syncedCount: number; projects: FactoryProject[] }> {
  const res = await authFetch("/api/projects/sync", {
    method: "POST",
    body: JSON.stringify({ projects }),
  });
  return readApiJson<{ syncedCount: number; projects: FactoryProject[] }>(
    res,
    "Could not sync your local projects right now.",
  );
}

export async function saveRemoteSettings(
  settings: RemoteUserSettings,
): Promise<RemoteUserSettings> {
  const res = await authFetch("/api/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  const data = await readApiJson<{ settings: RemoteUserSettings }>(
    res,
    "Could not save your preferences right now.",
  );
  return data.settings;
}
