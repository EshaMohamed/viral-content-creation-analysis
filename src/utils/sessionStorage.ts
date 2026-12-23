import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentPreferences,
  VideoAnalysisResult,
} from "../types/viraliq.ts";

export const SESSION_STORAGE_KEY = "viraliq_last_session_v1";

export type SavedMultiLanguageContent = Partial<
  Record<ContentLanguage, ContentGenerationResult>
>;

export interface SavedSession {
  savedAt: string;
  sourceText?: string;
  analysisResult: VideoAnalysisResult;
  contentResult: ContentGenerationResult | null;
  contentByLanguage?: SavedMultiLanguageContent;
  preferences?: ContentPreferences;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadLastSession(storage?: StorageLike | null): SavedSession | null {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return null;
  }
  try {
    const raw = target.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    const analysis = parsed?.analysisResult;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !analysis ||
      typeof analysis.summary !== "string" ||
      typeof analysis.hookScore !== "number" ||
      !analysis.performanceScores ||
      !Array.isArray(analysis.performanceFactors)
    ) {
      return null;
    }
    const rawPrefs = parsed.preferences;
    const preferences: ContentPreferences | undefined =
      rawPrefs &&
      typeof rawPrefs === "object" &&
      (rawPrefs.tone === "Conversational" ||
        rawPrefs.tone === "Bold" ||
        rawPrefs.tone === "Educational" ||
        rawPrefs.tone === "Storytelling") &&
      (rawPrefs.language === "English" ||
        rawPrefs.language === "Tanglish" ||
        rawPrefs.language === "Tamil")
        ? {
            tone: rawPrefs.tone,
            language: rawPrefs.language,
            niche: typeof rawPrefs.niche === "string" ? rawPrefs.niche.slice(0, 80) : "",
          }
        : undefined;

    const rawMulti = parsed.contentByLanguage;
    const contentByLanguage: SavedMultiLanguageContent | undefined =
      rawMulti && typeof rawMulti === "object"
        ? {
            ...(rawMulti.English ? { English: rawMulti.English } : {}),
            ...(rawMulti.Tanglish ? { Tanglish: rawMulti.Tanglish } : {}),
            ...(rawMulti.Tamil ? { Tamil: rawMulti.Tamil } : {}),
          }
        : undefined;

    return {
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date().toISOString(),
      sourceText: typeof parsed.sourceText === "string" ? parsed.sourceText : undefined,
      analysisResult: analysis,
      contentResult: parsed.contentResult ?? null,
      contentByLanguage,
      preferences,
    };
  } catch {
    return null;
  }
}

export function saveLastSession(
  session: Omit<SavedSession, "savedAt">,
  storage?: StorageLike | null,
): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return false;
  }
  const payload: SavedSession = {
    ...session,
    savedAt: new Date().toISOString(),
  };

  try {
    target.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearLastSession(storage?: StorageLike | null): void {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return;
  }
  try {
    target.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
