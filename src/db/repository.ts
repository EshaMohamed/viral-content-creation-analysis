import { and, desc, eq } from "drizzle-orm";
import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentTone,
  FactoryAspectRatio,
  FactoryAudioPlan,
  FactoryProductionMode,
  FactoryScene,
  FactoryUnderstanding,
  VideoAnalysisResult,
} from "../../server/types.ts";
import { analyzeScriptRealTime } from "../../shared/realTimeScoreEngine.ts";
import { db } from "./index.ts";
import {
  generatedScripts,
  projects,
  userSettings,
  users,
} from "./schema.ts";

export interface UpsertProjectInput {
  id: string;
  title: string;
  scriptText: string;
  aspectRatio?: FactoryAspectRatio;
  mode: FactoryProductionMode;
  visualStyle: string;
  tone: ContentTone;
  niche: string;
  status: string;
  analysis?: VideoAnalysisResult | null;
  understanding?: FactoryUnderstanding | null;
  scenes?: FactoryScene[];
  audioPlan?: FactoryAudioPlan | null;
  approvedAt?: string | null;
  multiLangScripts?: Partial<Record<ContentLanguage, ContentGenerationResult>>;
}

export interface SerializedProject {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  scriptText: string;
  aspectRatio: FactoryAspectRatio;
  mode: FactoryProductionMode;
  visualStyle: string;
  tone: ContentTone;
  niche: string;
  status: string;
  analysis: VideoAnalysisResult | null;
  understanding: FactoryUnderstanding | null;
  scenes: FactoryScene[];
  audioPlan: FactoryAudioPlan | null;
  multiLangScripts: Partial<Record<ContentLanguage, ContentGenerationResult>>;
  approvedAt?: string;
}

export interface UserSettingsPayload {
  defaultMode: FactoryProductionMode;
  defaultTone: ContentTone;
  defaultVisualStyle: string;
  highQuality3d: boolean;
}

function dbError(message: string, error: unknown): Error {
  console.error(message, error);
  return new Error("Database operation failed. Please try again later.", {
    cause: error,
  });
}

function computeBestMetrics(content: ContentGenerationResult): {
  bestHookScore: number | null;
  bestAvgFactor: number | null;
} {
  if (!content.updatedScripts?.length) {
    return { bestHookScore: null, bestAvgFactor: null };
  }
  let bestHook = 0;
  let bestAvg = 0;
  for (const item of content.updatedScripts) {
    const rt = analyzeScriptRealTime(item.script);
    const avg = Math.round(
      (rt.performanceScores.pacing +
        rt.performanceScores.textOverlay +
        rt.performanceScores.audio +
        rt.performanceScores.clarity) /
        4,
    );
    if (rt.hookScore + avg > bestHook + bestAvg) {
      bestHook = rt.hookScore;
      bestAvg = avg;
    }
  }
  return { bestHookScore: bestHook, bestAvgFactor: bestAvg };
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  photoUrl?: string | null;
}) {
  try {
    const rows = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: params.displayName ?? null,
        photoUrl: params.photoUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          displayName: params.displayName ?? null,
          photoUrl: params.photoUrl ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw dbError("Database user upsert failed:", error);
  }
}

export async function listProjectsForUser(
  userId: number,
  limitCount = 50,
): Promise<SerializedProject[]> {
  try {
    const projRows = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.updatedAt))
      .limit(Math.max(1, Math.min(100, limitCount)));

    if (projRows.length === 0) {
      return [];
    }

    const scriptRows = await db
      .select()
      .from(generatedScripts)
      .where(eq(generatedScripts.userId, userId));

    const scriptsByProject = new Map<
      string,
      Partial<Record<ContentLanguage, ContentGenerationResult>>
    >();
    for (const s of scriptRows) {
      const lang = s.language as ContentLanguage;
      if (lang !== "English" && lang !== "Tanglish" && lang !== "Tamil") {
        continue;
      }
      const existing = scriptsByProject.get(s.projectId) ?? {};
      existing[lang] = s.contentJson;
      scriptsByProject.set(s.projectId, existing);
    }

    return projRows.map((row) => ({
      id: row.id,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      scriptText: row.scriptText,
      aspectRatio: (row.aspectRatio || "9:16") as FactoryAspectRatio,
      mode: (row.mode || "autonomous") as FactoryProductionMode,
      visualStyle: row.visualStyle,
      tone: (row.tone || "Conversational") as ContentTone,
      niche: row.niche,
      status: row.status,
      analysis: row.analysisJson ?? null,
      understanding: row.understandingJson ?? null,
      scenes: row.scenesJson ?? [],
      audioPlan: row.audioPlanJson ?? null,
      multiLangScripts: scriptsByProject.get(row.id) ?? {},
      ...(row.approvedAt ? { approvedAt: row.approvedAt.toISOString() } : {}),
    }));
  } catch (error) {
    throw dbError("Failed to list projects:", error);
  }
}

export async function getProjectForUser(
  userId: number,
  projectId: string,
): Promise<SerializedProject | null> {
  try {
    const rows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
      .limit(1);
    const row = rows[0];
    if (!row) return null;

    const scriptRows = await db
      .select()
      .from(generatedScripts)
      .where(
        and(
          eq(generatedScripts.projectId, projectId),
          eq(generatedScripts.userId, userId),
        ),
      );

    const multiLangScripts: Partial<
      Record<ContentLanguage, ContentGenerationResult>
    > = {};
    for (const s of scriptRows) {
      const lang = s.language as ContentLanguage;
      if (lang === "English" || lang === "Tanglish" || lang === "Tamil") {
        multiLangScripts[lang] = s.contentJson;
      }
    }

    return {
      id: row.id,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      scriptText: row.scriptText,
      aspectRatio: (row.aspectRatio || "9:16") as FactoryAspectRatio,
      mode: (row.mode || "autonomous") as FactoryProductionMode,
      visualStyle: row.visualStyle,
      tone: (row.tone || "Conversational") as ContentTone,
      niche: row.niche,
      status: row.status,
      analysis: row.analysisJson ?? null,
      understanding: row.understandingJson ?? null,
      scenes: row.scenesJson ?? [],
      audioPlan: row.audioPlanJson ?? null,
      multiLangScripts,
      ...(row.approvedAt ? { approvedAt: row.approvedAt.toISOString() } : {}),
    };
  } catch (error) {
    throw dbError("Failed to fetch project:", error);
  }
}

export async function upsertProjectForUser(
  userId: number,
  input: UpsertProjectInput,
): Promise<SerializedProject | null> {
  try {
    const now = new Date();
    const hookScore =
      input.analysis && Number.isFinite(input.analysis.hookScore)
        ? Math.max(0, Math.min(100, Math.round(input.analysis.hookScore)))
        : null;

    // Verify ownership if project ID already exists under a different user
    const existing = await db
      .select({ userId: projects.userId })
      .from(projects)
      .where(eq(projects.id, input.id))
      .limit(1);
    if (existing[0] && existing[0].userId !== userId) {
      return null;
    }

    await db
      .insert(projects)
      .values({
        id: input.id,
        userId,
        title: input.title,
        scriptText: input.scriptText,
        aspectRatio: input.aspectRatio ?? "9:16",
        mode: input.mode,
        visualStyle: input.visualStyle,
        tone: input.tone,
        niche: input.niche,
        status: input.status,
        hookScore,
        analysisJson: input.analysis ?? null,
        understandingJson: input.understanding ?? null,
        scenesJson: input.scenes ?? [],
        audioPlanJson: input.audioPlan ?? null,
        approvedAt: input.approvedAt ? new Date(input.approvedAt) : null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: projects.id,
        set: {
          title: input.title,
          scriptText: input.scriptText,
          aspectRatio: input.aspectRatio ?? "9:16",
          mode: input.mode,
          visualStyle: input.visualStyle,
          tone: input.tone,
          niche: input.niche,
          status: input.status,
          hookScore,
          analysisJson: input.analysis ?? null,
          understandingJson: input.understanding ?? null,
          scenesJson: input.scenes ?? [],
          audioPlanJson: input.audioPlan ?? null,
          approvedAt: input.approvedAt ? new Date(input.approvedAt) : null,
          updatedAt: now,
        },
        setWhere: eq(projects.userId, userId),
      });

    if (input.multiLangScripts) {
      const langs = ["English", "Tanglish", "Tamil"] as const;
      for (const lang of langs) {
        const content = input.multiLangScripts[lang];
        if (!content) continue;
        await upsertGeneratedScriptForUser({
          userId,
          projectId: input.id,
          language: lang,
          tone: input.tone,
          niche: input.niche,
          content,
        });
      }
    }

    return await getProjectForUser(userId, input.id);
  } catch (error) {
    throw dbError("Failed to save project:", error);
  }
}

export async function upsertGeneratedScriptForUser(params: {
  userId: number;
  projectId: string;
  language: ContentLanguage;
  tone: ContentTone;
  niche: string;
  content: ContentGenerationResult;
}): Promise<boolean> {
  try {
    const owned = await db
      .select({ id: projects.id })
      .from(projects)
      .where(
        and(
          eq(projects.id, params.projectId),
          eq(projects.userId, params.userId),
        ),
      )
      .limit(1);
    if (!owned[0]) return false;

    const now = new Date();
    const { bestHookScore, bestAvgFactor } = computeBestMetrics(params.content);

    await db
      .insert(generatedScripts)
      .values({
        projectId: params.projectId,
        userId: params.userId,
        language: params.language,
        tone: params.tone,
        niche: params.niche,
        contentJson: params.content,
        bestHookScore,
        bestAvgFactor,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [generatedScripts.projectId, generatedScripts.language],
        set: {
          tone: params.tone,
          niche: params.niche,
          contentJson: params.content,
          bestHookScore,
          bestAvgFactor,
          updatedAt: now,
        },
      });

    await db
      .update(projects)
      .set({ status: "ready", updatedAt: now })
      .where(
        and(
          eq(projects.id, params.projectId),
          eq(projects.userId, params.userId),
        ),
      );

    return true;
  } catch (error) {
    throw dbError("Failed to save generated scripts:", error);
  }
}

export async function deleteProjectForUser(
  userId: number,
  projectId: string,
): Promise<boolean> {
  try {
    const deleted = await db
      .delete(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
      .returning({ id: projects.id });
    return deleted.length > 0;
  } catch (error) {
    throw dbError("Failed to delete project:", error);
  }
}

export async function getUserSettings(
  userId: number,
): Promise<UserSettingsPayload> {
  try {
    const rows = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return {
        defaultMode: "autonomous",
        defaultTone: "Conversational",
        defaultVisualStyle: "Cinematic Futuristic Studio",
        highQuality3d: true,
      };
    }
    return {
      defaultMode: (row.defaultMode || "autonomous") as FactoryProductionMode,
      defaultTone: (row.defaultTone || "Conversational") as ContentTone,
      defaultVisualStyle:
        row.defaultVisualStyle || "Cinematic Futuristic Studio",
      highQuality3d: row.highQuality3d,
    };
  } catch (error) {
    throw dbError("Failed to read user settings:", error);
  }
}

export async function upsertUserSettings(
  userId: number,
  settings: UserSettingsPayload,
): Promise<UserSettingsPayload> {
  try {
    const now = new Date();
    const rows = await db
      .insert(userSettings)
      .values({
        userId,
        defaultMode: settings.defaultMode,
        defaultTone: settings.defaultTone,
        defaultVisualStyle: settings.defaultVisualStyle,
        highQuality3d: settings.highQuality3d,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          defaultMode: settings.defaultMode,
          defaultTone: settings.defaultTone,
          defaultVisualStyle: settings.defaultVisualStyle,
          highQuality3d: settings.highQuality3d,
          updatedAt: now,
        },
      })
      .returning();
    const row = rows[0];
    return {
      defaultMode: row.defaultMode as FactoryProductionMode,
      defaultTone: row.defaultTone as ContentTone,
      defaultVisualStyle: row.defaultVisualStyle,
      highQuality3d: row.highQuality3d,
    };
  } catch (error) {
    throw dbError("Failed to save user settings:", error);
  }
}
