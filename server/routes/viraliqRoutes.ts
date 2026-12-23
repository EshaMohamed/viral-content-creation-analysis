import express from "express";
import {
  analyzeFactoryScript,
  generateFactoryVoiceover,
  getFactoryStatus,
  rewriteFactoryScene,
} from "../controllers/factoryController.ts";
import {
  fetchSettings,
  getMe,
  getProject,
  listProjects,
  removeProject,
  saveGeneratedScript,
  saveProject,
  syncLocalProjects,
  updateSettings,
} from "../controllers/projectsController.ts";
import {
  analyzeText,
  generateContent,
  getHealth,
} from "../controllers/viraliqController.ts";
import { requireAuth } from "../../src/middleware/auth.ts";
import { getPublicFirebaseClientConfig } from "../../src/lib/firebase-admin.ts";

const router = express.Router();

router.get("/health", getHealth);
router.post("/analyze/text", analyzeText);
router.post("/content/generate", generateContent);

router.get("/factory/status", getFactoryStatus);
router.post("/factory/analyze", analyzeFactoryScript);
router.post("/factory/scene/rewrite", rewriteFactoryScene);
router.post("/factory/audio/tts", generateFactoryVoiceover);

// Public runtime Firebase web config served from backend (keeps config out of frontend bundle)
router.get("/auth/config", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(getPublicFirebaseClientConfig());
});

// Authenticated Cloud SQL (PostgreSQL) endpoints
router.get("/auth/me", requireAuth, getMe);
router.get("/projects", requireAuth, listProjects);
router.post("/projects/sync", requireAuth, syncLocalProjects);
router.get("/projects/:id", requireAuth, getProject);
router.put("/projects/:id", requireAuth, saveProject);
router.put("/projects/:id/scripts/:language", requireAuth, saveGeneratedScript);
router.delete("/projects/:id", requireAuth, removeProject);
router.get("/settings", requireAuth, fetchSettings);
router.put("/settings", requireAuth, updateSettings);

export default router;

