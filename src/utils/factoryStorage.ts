import type { FactoryProject, FactorySettings } from "../types/factory.ts";

export const PROJECTS_STORAGE_KEY = "viraliq_factory_projects_v1";
export const SETTINGS_STORAGE_KEY = "viraliq_factory_settings_v1";
const MAX_STORED_PROJECTS = 25;

export const DEFAULT_FACTORY_SETTINGS: FactorySettings = {
  defaultMode: "autonomous",
  defaultAspectRatio: "9:16",
  defaultLanguage: "English",
  defaultVisualStyle: "Cinematic Futuristic Studio",
  defaultVoice: "Kore",
  highQuality3d: true,
};

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadFactoryProjects(storage?: StorageLike | null): FactoryProject[] {
  const target = storage === undefined ? getStorage() : storage;
  if (!target) return [];
  try {
    const raw = target.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FactoryProject =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.scriptText === "string" &&
        Array.isArray(item.scenes),
    );
  } catch {
    return [];
  }
}

export function saveFactoryProjects(
  projects: FactoryProject[],
  storage?: StorageLike | null,
): boolean {
  const target = storage === undefined ? getStorage() : storage;
  if (!target) return false;
  try {
    target.setItem(
      PROJECTS_STORAGE_KEY,
      JSON.stringify(projects.slice(0, MAX_STORED_PROJECTS)),
    );
    return true;
  } catch {
    return false;
  }
}

export function upsertFactoryProject(
  projects: FactoryProject[],
  project: FactoryProject,
): FactoryProject[] {
  const updated: FactoryProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  const rest = projects.filter((p) => p.id !== project.id);
  return [updated, ...rest].slice(0, MAX_STORED_PROJECTS);
}

export function deleteFactoryProject(
  projects: FactoryProject[],
  id: string,
): FactoryProject[] {
  return projects.filter((p) => p.id !== id);
}

export function loadFactorySettings(storage?: StorageLike | null): FactorySettings {
  const target = storage === undefined ? getStorage() : storage;
  if (!target) return DEFAULT_FACTORY_SETTINGS;
  try {
    const raw = target.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_FACTORY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<FactorySettings>;
    return {
      defaultMode:
        parsed.defaultMode === "autonomous" ||
        parsed.defaultMode === "manual" ||
        parsed.defaultMode === "semi-auto"
          ? parsed.defaultMode
          : DEFAULT_FACTORY_SETTINGS.defaultMode,
      defaultAspectRatio:
        parsed.defaultAspectRatio === "16:9" ||
        parsed.defaultAspectRatio === "9:16" ||
        parsed.defaultAspectRatio === "1:1"
          ? parsed.defaultAspectRatio
          : DEFAULT_FACTORY_SETTINGS.defaultAspectRatio,
      defaultLanguage:
        parsed.defaultLanguage === "English" ||
        parsed.defaultLanguage === "Tanglish" ||
        parsed.defaultLanguage === "Tamil"
          ? parsed.defaultLanguage
          : DEFAULT_FACTORY_SETTINGS.defaultLanguage,
      defaultVisualStyle:
        typeof parsed.defaultVisualStyle === "string" && parsed.defaultVisualStyle.trim()
          ? parsed.defaultVisualStyle.trim()
          : DEFAULT_FACTORY_SETTINGS.defaultVisualStyle,
      defaultVoice:
        typeof parsed.defaultVoice === "string" && parsed.defaultVoice.trim()
          ? parsed.defaultVoice.trim()
          : DEFAULT_FACTORY_SETTINGS.defaultVoice,
      highQuality3d:
        typeof parsed.highQuality3d === "boolean"
          ? parsed.highQuality3d
          : DEFAULT_FACTORY_SETTINGS.highQuality3d,
    };
  } catch {
    return DEFAULT_FACTORY_SETTINGS;
  }
}

export function saveFactorySettings(
  settings: FactorySettings,
  storage?: StorageLike | null,
): boolean {
  const target = storage === undefined ? getStorage() : storage;
  if (!target) return false;
  try {
    target.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
