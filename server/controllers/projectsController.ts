import type { Response } from "express";
import type { AuthRequest } from "../../src/middleware/auth.ts";
import {
  deleteProjectForUser,
  getOrCreateUser,
  getProjectForUser,
  getUserSettings,
  listProjectsForUser,
  upsertGeneratedScriptForUser,
  upsertProjectForUser,
  upsertUserSettings,
} from "../../src/db/repository.ts";
import {
  MAX_SYNC_BATCH,
  isValidLanguage,
  isValidProjectId,
  validateGeneratedScriptPayload,
  validateProjectPayload,
  validateSettingsPayload,
} from "../utils/projectValidation.ts";

async function resolveAuthenticatedUser(req: AuthRequest) {
  const token = req.user;
  if (!token?.uid) {
    return null;
  }
  const email = token.email ?? `${token.uid}@firebase.local`;
  const user = await getOrCreateUser({
    uid: token.uid,
    email,
    displayName: typeof token.name === "string" ? token.name : null,
    photoUrl: typeof token.picture === "string" ? token.picture : null,
  });
  return user;
}

function sendError(res: Response, status: number, error: string, code: string) {
  res.status(status).json({ error, code });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const [settings, projects] = await Promise.all([
      getUserSettings(user.id),
      listProjectsForUser(user.id, 100),
    ]);
    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoUrl: user.photoUrl,
      },
      settings,
      projectCount: projects.length,
    });
  } catch (err) {
    console.error("getMe failed:", err);
    sendError(
      res,
      500,
      "Could not load your account right now. Please try again.",
      "DB_ERROR",
    );
  }
}

export async function listProjects(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const projects = await listProjectsForUser(user.id, 50);
    res.json({ projects });
  } catch (err) {
    console.error("listProjects failed:", err);
    sendError(
      res,
      500,
      "Could not load your saved projects right now.",
      "DB_ERROR",
    );
  }
}

export async function getProject(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const projectId = req.params["id"];
    if (!isValidProjectId(projectId)) {
      sendError(res, 400, "Invalid project identifier.", "INVALID_ID");
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const project = await getProjectForUser(user.id, projectId);
    if (!project) {
      sendError(res, 404, "Project not found.", "NOT_FOUND");
      return;
    }
    res.json({ project });
  } catch (err) {
    console.error("getProject failed:", err);
    sendError(res, 500, "Could not load this project right now.", "DB_ERROR");
  }
}

export async function saveProject(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const projectId = req.params["id"];
    if (!isValidProjectId(projectId)) {
      sendError(res, 400, "Invalid project identifier.", "INVALID_ID");
      return;
    }
    const parsed = validateProjectPayload(req.body, projectId);
    if (!parsed.ok) {
      sendError(res, 400, parsed.error, "INVALID_PAYLOAD");
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const saved = await upsertProjectForUser(user.id, parsed.data);
    if (!saved) {
      sendError(
        res,
        403,
        "You do not have permission to modify this project.",
        "FORBIDDEN",
      );
      return;
    }
    res.json({ project: saved });
  } catch (err) {
    console.error("saveProject failed:", err);
    sendError(
      res,
      500,
      "Could not save your project right now. Please try again.",
      "DB_ERROR",
    );
  }
}

export async function saveGeneratedScript(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const projectId = req.params["id"];
    const language = req.params["language"];
    if (!isValidProjectId(projectId)) {
      sendError(res, 400, "Invalid project identifier.", "INVALID_ID");
      return;
    }
    if (!isValidLanguage(language)) {
      sendError(res, 400, "Unsupported language.", "INVALID_LANGUAGE");
      return;
    }
    const parsed = validateGeneratedScriptPayload(req.body);
    if (!parsed.ok) {
      sendError(res, 400, parsed.error, "INVALID_PAYLOAD");
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const ok = await upsertGeneratedScriptForUser({
      userId: user.id,
      projectId,
      language,
      tone: parsed.data.tone,
      niche: parsed.data.niche,
      content: parsed.data.content,
    });
    if (!ok) {
      sendError(res, 404, "Project not found.", "NOT_FOUND");
      return;
    }
    const project = await getProjectForUser(user.id, projectId);
    res.json({ project });
  } catch (err) {
    console.error("saveGeneratedScript failed:", err);
    sendError(
      res,
      500,
      "Could not save generated scripts right now.",
      "DB_ERROR",
    );
  }
}

export async function removeProject(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const projectId = req.params["id"];
    if (!isValidProjectId(projectId)) {
      sendError(res, 400, "Invalid project identifier.", "INVALID_ID");
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const deleted = await deleteProjectForUser(user.id, projectId);
    if (!deleted) {
      sendError(res, 404, "Project not found.", "NOT_FOUND");
      return;
    }
    res.json({ deleted: true, id: projectId });
  } catch (err) {
    console.error("removeProject failed:", err);
    sendError(
      res,
      500,
      "Could not delete this project right now. Please try again.",
      "DB_ERROR",
    );
  }
}

export async function syncLocalProjects(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const body = req.body as { projects?: unknown };
    if (!body || !Array.isArray(body.projects)) {
      sendError(
        res,
        400,
        "Expected a projects array to sync.",
        "INVALID_PAYLOAD",
      );
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }

    const batch = body.projects.slice(0, MAX_SYNC_BATCH);
    let syncedCount = 0;
    for (const item of batch) {
      const parsed = validateProjectPayload(item);
      if (!parsed.ok) continue;
      const saved = await upsertProjectForUser(user.id, parsed.data);
      if (saved) syncedCount += 1;
    }

    const projects = await listProjectsForUser(user.id, 50);
    res.json({ syncedCount, projects });
  } catch (err) {
    console.error("syncLocalProjects failed:", err);
    sendError(
      res,
      500,
      "Could not sync your local projects right now.",
      "DB_ERROR",
    );
  }
}

export async function fetchSettings(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const settings = await getUserSettings(user.id);
    res.json({ settings });
  } catch (err) {
    console.error("fetchSettings failed:", err);
    sendError(res, 500, "Could not load your settings right now.", "DB_ERROR");
  }
}

export async function updateSettings(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const parsed = validateSettingsPayload(req.body);
    if (!parsed.ok) {
      sendError(res, 400, parsed.error, "INVALID_PAYLOAD");
      return;
    }
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      sendError(res, 401, "Sign in required.", "UNAUTHORIZED");
      return;
    }
    const settings = await upsertUserSettings(user.id, parsed.data);
    res.json({ settings });
  } catch (err) {
    console.error("updateSettings failed:", err);
    sendError(res, 500, "Could not save your settings right now.", "DB_ERROR");
  }
}
