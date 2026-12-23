import { useEffect, useRef, useState } from "react";
import {
  Bot,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { DashboardView } from "../components/factory/DashboardView.tsx";
import { GenerateView } from "../components/factory/GenerateView.tsx";
import { RobotLabView } from "../components/factory/RobotLabView.tsx";
import { ScriptStudioView } from "../components/factory/ScriptStudioView.tsx";
import { useAuth } from "../contexts/AuthContext.tsx";
import { generateContentFromAnalysis } from "../services/api.ts";
import {
  deleteRemoteProject,
  fetchAccountBootstrap,
  fetchRemoteProjects,
  saveRemoteGeneratedScript,
  saveRemoteProject,
  saveRemoteSettings,
  syncLocalProjectsToCloud,
} from "../services/projectsApi.ts";
import { PIPELINE_LANGUAGES } from "../utils/pipeline.ts";
import type { ContentLanguage, ContentTone } from "../types/viraliq.ts";
import type { RobotExpression } from "../components/WorkspaceScene.tsx";
import type {
  StudioScoreValues,
  WorkspaceActivity,
} from "../components/workspace3d/activityState.ts";
import { runFactoryAnalysis } from "../services/factoryApi.ts";
import type {
  AnalysisStageId,
  FactoryProductionMode,
  FactoryProject,
  FactorySettings,
  StageRunStatus,
  WorkspaceId,
} from "../types/factory.ts";
import {
  WORKSPACE_ITEMS,
  buildStageStatusesForActive,
  createInitialStageStatuses,
  mapStageToWorkspaceActivity,
} from "../utils/factoryPipeline.ts";
import {
  deleteFactoryProject,
  loadFactoryProjects,
  loadFactorySettings,
  saveFactoryProjects,
  saveFactorySettings,
  upsertFactoryProject,
} from "../utils/factoryStorage.ts";
import { validateReelText } from "../utils/textValidation.ts";

const DEFAULT_ASPECT_RATIO = "9:16" as const;

const WORKSPACE_ICONS: Record<WorkspaceId, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  "script-studio": FileText,
  "robot-lab": Bot,
  generate: Sparkles,
};

const WORKSPACE_HASH_KEY = new Set<WorkspaceId>(WORKSPACE_ITEMS.map((i) => i.id));

function parseWorkspaceHash(): WorkspaceId {
  if (typeof window === "undefined") return "dashboard";
  const cleaned = window.location.hash.replace(/^#\/?/, "") as WorkspaceId;
  return WORKSPACE_HASH_KEY.has(cleaned) ? cleaned : "dashboard";
}

function makeId(): string {
  return `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function FactoryShell() {
  const { user, authReady, authBusy, authError, clearAuthError, signIn, signOut } = useAuth();
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<FactorySettings>(() => loadFactorySettings());
  const [projects, setProjects] = useState<FactoryProject[]>(() => loadFactoryProjects());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => {
    const list = loadFactoryProjects();
    return list[0]?.id ?? null;
  });
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncingAccount, setIsSyncingAccount] = useState(false);
  const syncedUidRef = useRef<string | null>(null);

  // Composer draft state
  const [scriptText, setScriptText] = useState("");
  const [mode, setMode] = useState<FactoryProductionMode>(settings.defaultMode);
  const [visualStyle, setVisualStyle] = useState(settings.defaultVisualStyle);
  const [tone, setTone] = useState<ContentTone>("Conversational");
  const [niche, setNiche] = useState("");
  const [scriptError, setScriptError] = useState<string | null>(null);

  // Live 3-stage AI Robot pipeline state (STAGE 01 - STAGE 03)
  const [pipelineState, setPipelineState] = useState<
    "idle" | "running" | "waiting" | "success" | "error"
  >("idle");
  const [activeStage, setActiveStage] = useState<AnalysisStageId | null>(null);
  const [stageStatuses, setStageStatuses] = useState<Record<AnalysisStageId, StageRunStatus>>(
    createInitialStageStatuses(),
  );
  const [stageProgress, setStageProgress] = useState(0);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("AI Robot Lab ready · Cyber Red Core online");

  // Generate workspace state
  const [generatingLanguage, setGeneratingLanguage] = useState<ContentLanguage | null>(null);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const runIdRef = useRef(0);
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  useEffect(() => {
    const initial = parseWorkspaceHash();
    setActiveWorkspace(initial);

    const onHashChange = () => setActiveWorkspace(parseWorkspaceHash());
    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    // Keep guest drafts in localStorage when signed out; avoid mixing account data on shared devices
    if (authReady && !user) {
      saveFactoryProjects(projects);
    }
  }, [projects, authReady, user]);

  useEffect(() => {
    saveFactorySettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      if (syncedUidRef.current !== null) {
        syncedUidRef.current = null;
        const guestProjects = loadFactoryProjects();
        setProjects(guestProjects);
        setActiveProjectId(guestProjects[0]?.id ?? null);
        setSyncError(null);
      }
      return;
    }

    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    let cancelled = false;
    const bootstrapAccount = async () => {
      setIsSyncingAccount(true);
      setSyncError(null);
      try {
        const [bootstrap, remoteProjects] = await Promise.all([
          fetchAccountBootstrap(),
          fetchRemoteProjects(),
        ]);
        if (cancelled) return;

        setSettings((prev) => ({
          ...prev,
          defaultMode: bootstrap.settings.defaultMode,
          defaultVisualStyle: bootstrap.settings.defaultVisualStyle,
          highQuality3d: bootstrap.settings.highQuality3d,
        }));
        setMode(bootstrap.settings.defaultMode);
        setVisualStyle(bootstrap.settings.defaultVisualStyle);
        setTone(bootstrap.settings.defaultTone);

        // One-time migration of guest localStorage projects not yet in the user's account
        const localGuestProjects = loadFactoryProjects();
        const remoteIds = new Set(remoteProjects.map((p) => p.id));
        const unsyncedLocal = localGuestProjects.filter((p) => !remoteIds.has(p.id));

        let finalProjects = remoteProjects;
        if (unsyncedLocal.length > 0) {
          const synced = await syncLocalProjectsToCloud(unsyncedLocal);
          if (cancelled) return;
          finalProjects = synced.projects;
          saveFactoryProjects([]);
        }

        setProjects(finalProjects);
        setActiveProjectId((prev) =>
          prev && finalProjects.some((p) => p.id === prev)
            ? prev
            : (finalProjects[0]?.id ?? null),
        );
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Could not load your saved projects right now.";
        setSyncError(msg);
      } finally {
        if (!cancelled) {
          setIsSyncingAccount(false);
        }
      }
    };

    void bootstrapAccount();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const navigateTo = (workspace: WorkspaceId) => {
    setActiveWorkspace(workspace);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      const targetHash = `#${workspace}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, "", targetHash);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const persistProject = (proj: FactoryProject, options?: { syncRemote?: boolean }) => {
    setProjects((prev) => upsertFactoryProject(prev, proj));
    setActiveProjectId(proj.id);

    if (user && options?.syncRemote !== false) {
      setSyncError(null);
      void saveRemoteProject(proj)
        .then((saved) => {
          setProjects((prev) => upsertFactoryProject(prev, saved));
        })
        .catch((err) => {
          const msg =
            err instanceof Error
              ? err.message
              : "Could not save your project to your account.";
          setSyncError(msg);
        });
    }
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => {
      const next = deleteFactoryProject(prev, projectId);
      if (activeProjectId === projectId) {
        setActiveProjectId(next[0]?.id ?? null);
      }
      return next;
    });

    if (user) {
      setSyncError(null);
      void deleteRemoteProject(projectId).catch((err) => {
        const msg =
          err instanceof Error
            ? err.message
            : "Could not delete this project right now.";
        setSyncError(msg);
        void fetchRemoteProjects()
          .then((list) => setProjects(list))
          .catch(() => {});
      });
    }
  };

  const persistUserPreferences = (next: {
    defaultMode?: FactoryProductionMode;
    defaultTone?: ContentTone;
    defaultVisualStyle?: string;
    highQuality3d?: boolean;
  }) => {
    const merged = {
      defaultMode: next.defaultMode ?? mode,
      defaultTone: next.defaultTone ?? tone,
      defaultVisualStyle: next.defaultVisualStyle ?? visualStyle,
      highQuality3d: next.highQuality3d ?? settings.highQuality3d,
    };
    setSettings((prev) => ({
      ...prev,
      defaultMode: merged.defaultMode,
      defaultVisualStyle: merged.defaultVisualStyle,
      highQuality3d: merged.highQuality3d,
    }));
    if (user) {
      void saveRemoteSettings(merged).catch(() => {});
    }
  };

  const launchAutonomousPipeline = async () => {
    setScriptError(null);
    setPipelineError(null);
    const check = validateReelText(scriptText);
    if (!check.valid) {
      setScriptError(check.message);
      return;
    }

    const activeRunId = runIdRef.current + 1;
    runIdRef.current = activeRunId;

    const draftProject: FactoryProject = {
      id: makeId(),
      title: "Untitled Production",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scriptText: check.text,
      aspectRatio: DEFAULT_ASPECT_RATIO,
      mode,
      visualStyle,
      tone,
      niche,
      status: "analyzing",
      analysis: null,
      understanding: null,
      scenes: [],
      audioPlan: null,
      multiLangScripts: {},
    };
    persistProject(draftProject);

    navigateTo("robot-lab");
    setPipelineState("running");

    const advanceVisualStage = (stage: AnalysisStageId, pct: number, msg: string) => {
      if (runIdRef.current !== activeRunId) return;
      setActiveStage(stage);
      setStageStatuses(buildStageStatusesForActive(stage, false));
      setStageProgress(pct);
      setStatusMessage(msg);
    };

    const delay = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    // STAGE 01 -> 02 -> 03 (live robot progression while real Gemini analysis runs)
    advanceVisualStage(1, 30, "STAGE 01 · Script received — robot approaching workstation…");
    const apiPromise = runFactoryAnalysis({
      text: check.text,
      aspectRatio: DEFAULT_ASPECT_RATIO,
      mode,
      visualStyle,
    });

    await delay(600);
    if (runIdRef.current !== activeRunId) return;
    advanceVisualStage(2, 65, "STAGE 02 · Reading script on virtual 3D computer screen…");

    await delay(750);
    if (runIdRef.current !== activeRunId) return;
    advanceVisualStage(3, 88, "STAGE 03 · Analyzing meaning, tone, language & story arc…");

    try {
      const result = await apiPromise;
      if (runIdRef.current !== activeRunId) return;

      const analyzedProject: FactoryProject = {
        ...draftProject,
        title: result.projectTitle,
        analysis: result.analysis,
        understanding: result.understanding,
        scenes: result.scenes,
        audioPlan: result.audioPlan,
        status: mode === "semi-auto" ? "awaiting-approval" : "ready",
      };
      persistProject(analyzedProject);

      setStageProgress(100);
      setActiveStage(3);
      setStageStatuses(buildStageStatusesForActive(3, true));

      if (mode === "semi-auto") {
        setPipelineState("waiting");
        setStatusMessage("Stage 03 complete — confirm to finalize your AI understanding report.");
      } else {
        setPipelineState("success");
        setStatusMessage("All 3 stages complete · AI understanding report ready.");
      }
    } catch (err) {
      if (runIdRef.current !== activeRunId) return;
      const msg = err instanceof Error ? err.message : "AI analysis failed. Please try again.";
      setPipelineState("error");
      setPipelineError(msg);
      setStageStatuses(buildStageStatusesForActive(activeStage, false, activeStage ?? 3));
      setStatusMessage("Robot alert · Analysis encountered an error");
      persistProject({ ...draftProject, status: "error" });
    }
  };

  const handleConfirmSemiAuto = () => {
    if (!activeProject) return;
    const finalized: FactoryProject = {
      ...activeProject,
      approvedAt: new Date().toISOString(),
      status: "ready",
    };
    persistProject(finalized);
    setPipelineState("success");
    setStatusMessage("Report approved · All 3 stages verified.");
  };

  const handleOpenProject = (proj: FactoryProject, target: WorkspaceId = "robot-lab") => {
    setActiveProjectId(proj.id);
    setScriptText(proj.scriptText);
    setMode(proj.mode);
    setVisualStyle(proj.visualStyle);
    setTone(proj.tone);
    setNiche(proj.niche);
    if (proj.analysis || proj.understanding) {
      setActiveStage(3);
      setStageStatuses(buildStageStatusesForActive(3, true));
      setStageProgress(100);
      setPipelineState(proj.status === "awaiting-approval" ? "waiting" : "success");
      setStatusMessage("Loaded saved analysis · All 3 stages complete.");
    } else {
      setActiveStage(null);
      setStageStatuses(createInitialStageStatuses());
      setStageProgress(0);
      setPipelineState("idle");
      setStatusMessage("Loaded draft script · Ready to launch.");
    }
    navigateTo(target);
  };

  const handleGenerateLanguage = async (lang: ContentLanguage) => {
    if (!activeProject || !activeProject.analysis) return;
    setGenerationError(null);
    setGeneratingLanguage(lang);
    setStatusMessage(`Upgrading script in ${lang}…`);
    try {
      const res = await generateContentFromAnalysis(
        activeProject.analysis,
        { tone, language: lang, niche },
        activeProject.scriptText,
      );
      const updatedProject: FactoryProject = {
        ...activeProject,
        tone,
        niche,
        multiLangScripts: {
          ...activeProject.multiLangScripts,
          [lang]: res.content,
        },
        status: "ready",
      };
      persistProject(updatedProject, { syncRemote: false });
      if (user) {
        setSyncError(null);
        void saveRemoteGeneratedScript({
          projectId: updatedProject.id,
          language: lang,
          tone,
          niche,
          content: res.content,
        })
          .then((saved) => {
            setProjects((prev) => upsertFactoryProject(prev, saved));
          })
          .catch((err) => {
            setSyncError(
              err instanceof Error
                ? err.message
                : "Could not save upgraded scripts to your account.",
            );
          });
      }
      setStatusMessage(`Upgraded ${lang} scripts ready.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : `Could not generate ${lang} scripts.`;
      setGenerationError(msg);
      setStatusMessage("Script upgrade encountered an error.");
    } finally {
      setGeneratingLanguage(null);
    }
  };

  const handleGenerateAllLanguages = async () => {
    if (!activeProject || !activeProject.analysis) return;
    setGenerationError(null);
    setIsGeneratingAll(true);
    let updated: FactoryProject = { ...activeProject, tone, niche };
    for (const lang of PIPELINE_LANGUAGES) {
      setGeneratingLanguage(lang);
      setStatusMessage(`Upgrading script in ${lang}…`);
      try {
        const res = await generateContentFromAnalysis(
          updated.analysis!,
          { tone, language: lang, niche },
          updated.scriptText,
        );
        updated = {
          ...updated,
          multiLangScripts: {
            ...updated.multiLangScripts,
            [lang]: res.content,
          },
          status: "ready",
        };
        persistProject(updated, { syncRemote: false });
        if (user) {
          void saveRemoteGeneratedScript({
            projectId: updated.id,
            language: lang,
            tone,
            niche,
            content: res.content,
          })
            .then((saved) => {
              setProjects((prev) => upsertFactoryProject(prev, saved));
            })
            .catch((err) => {
              setSyncError(
                err instanceof Error
                  ? err.message
                  : "Could not save upgraded scripts to your account.",
              );
            });
        }
      } catch (err) {
        setGenerationError(
          err instanceof Error ? err.message : `Could not generate ${lang} scripts.`,
        );
      }
    }
    setGeneratingLanguage(null);
    setIsGeneratingAll(false);
    setStatusMessage("Upgraded scripts ready across English, Tanglish & Tamil.");
  };

  const handleApplyUpgradedScript = (upgradedScript: string) => {
    setScriptText(upgradedScript);
    setScriptError(null);
    setPipelineError(null);
    setActiveStage(null);
    setStageProgress(0);
    setStageStatuses(createInitialStageStatuses());
    setPipelineState("idle");
    setStatusMessage("Loaded upgraded script — launch AI Robot Lab to verify new score.");
    navigateTo("script-studio");
  };

  const handleStartNew = () => {
    setScriptText("");
    setScriptError(null);
    setPipelineError(null);
    setPipelineState("idle");
    setActiveStage(null);
    setStageProgress(0);
    setStageStatuses(createInitialStageStatuses());
    setStatusMessage("AI Robot Lab ready · Cyber Red Core online");
    navigateTo("script-studio");
  };

  const labActivity: WorkspaceActivity = mapStageToWorkspaceActivity(activeStage, pipelineState);
  const robotExpression: RobotExpression =
    pipelineState === "error"
      ? "error"
      : pipelineState === "waiting"
        ? "waiting"
        : pipelineState === "success"
          ? "success"
          : pipelineState === "running"
            ? "thinking"
            : "idle";

  const scoreValues: StudioScoreValues | null = activeProject?.analysis
    ? {
        hookScore: activeProject.analysis.hookScore,
        pacing: activeProject.analysis.performanceScores.pacing,
        textOverlay: activeProject.analysis.performanceScores.textOverlay,
        audio: activeProject.analysis.performanceScores.audio,
        clarity: activeProject.analysis.performanceScores.clarity,
      }
    : null;

  const groups: Array<"Production"> = ["Production"];

  const renderSidebarNav = () => (
    <nav aria-label="Factory workspaces" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group} className="space-y-1">
          <p className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            {group}
          </p>
          {WORKSPACE_ITEMS.filter((i) => i.group === group).map((item) => {
            const Icon = WORKSPACE_ICONS[item.id];
            const active = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FF1744]/14 text-[#F5F5F5] border border-[#FF1744]/40"
                    : "border border-transparent text-neutral-300 hover:bg-white/[0.04] hover:text-[#F5F5F5]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#FF1744]" : "text-neutral-500"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#090909] text-[#F5F5F5]">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:w-[244px] lg:flex-col lg:shrink-0 border-r border-white/[0.08] bg-[#0D0D0F] sticky top-0 h-screen">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
          <button
            type="button"
            onClick={() => navigateTo("dashboard")}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-gradient-to-br from-[#FF1744] to-[#8B0000] text-white font-mono text-xs font-bold shadow-[0_0_16px_rgba(255,23,68,0.28)]">
              VQ
            </span>
            <div>
              <p className="font-display text-base font-bold tracking-tight text-[#F5F5F5] leading-none">
                VIRALIQ
              </p>
              <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#FF1744]">
                AI Video Factory
              </p>
            </div>
          </button>
        </div>

        {renderSidebarNav()}

        <div className="border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={handleStartNew}
            className="flex w-full items-center justify-center gap-2 rounded-[7px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Production
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[264px] max-w-[85vw] flex-col border-r border-[#FF1744]/25 bg-[#0D0D0F] h-full">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
              <span className="font-display text-base font-bold text-[#F5F5F5]">
                VIRALIQ
              </span>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-[6px] p-1 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0B0D]/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-[6px] border border-white/12 p-1.5 text-neutral-300 hover:border-[#FF1744]/60 hover:text-white lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F5F5F5]">
                {activeProject ? activeProject.title : "AI Video Content Factory"}
              </p>
              <p className="hidden sm:block truncate font-mono text-[10px] text-neutral-400">
                {statusMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border border-[#FF1744]/30 bg-[#8B0000]/20 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#F5F5F5]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  pipelineState === "running"
                    ? "bg-[#FF1744] animate-pulse"
                    : pipelineState === "success"
                      ? "bg-[#FF1744]"
                      : "bg-neutral-500"
                }`}
              />
              {mode === "autonomous" ? "Mode A" : mode === "manual" ? "Mode B" : "Mode C"}
            </span>

            {user ? (
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || user.email || "Account"}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full border border-[#FF1744]/40 object-cover"
                  />
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#FF1744]/40 bg-[#8B0000]/30 font-mono text-[10px] font-semibold text-[#F5F5F5]">
                    {(user.displayName || user.email || "U").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  disabled={authBusy}
                  aria-label="Sign out"
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-white/15 bg-white/[0.04] px-2.5 text-xs font-medium text-neutral-200 hover:border-[#FF1744]/50 hover:text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signIn()}
                disabled={!authReady || authBusy}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.05] px-2.5 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744]/60 hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5 text-[#FF4569]" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStartNew}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#FF1744]/40 bg-[#FF1744]/12 px-3 text-xs font-medium text-[#F5F5F5] hover:bg-[#FF1744] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 pb-16">
          {(authError || syncError) && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-[8px] border border-[#FF1744]/45 bg-[#FF1744]/10 px-4 py-2.5 text-xs text-[#F5F5F5]"
            >
              <span>{authError || syncError}</span>
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setSyncError(null);
                }}
                className="rounded px-2 py-0.5 text-neutral-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {isSyncingAccount && (
            <div className="mb-4 rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-[11px] text-neutral-300">
              Loading your saved productions…
            </div>
          )}

          {activeWorkspace === "dashboard" && (
            <DashboardView
              projects={projects}
              activeProject={activeProject}
              selectedMode={mode}
              onSelectMode={(nextMode) => {
                setMode(nextMode);
                persistUserPreferences({ defaultMode: nextMode });
              }}
              onNavigate={navigateTo}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleDeleteProject}
              onStartNew={handleStartNew}
            />
          )}

          {activeWorkspace === "script-studio" && (
            <ScriptStudioView
              scriptText={scriptText}
              mode={mode}
              visualStyle={visualStyle}
              tone={tone}
              niche={niche}
              error={scriptError}
              isRunning={pipelineState === "running"}
              onChangeScript={(val) => {
                setScriptText(val);
                if (scriptError) setScriptError(null);
              }}
              onChangeMode={(nextMode) => {
                setMode(nextMode);
                persistUserPreferences({ defaultMode: nextMode });
              }}
              onChangeVisualStyle={(nextStyle) => {
                setVisualStyle(nextStyle);
                persistUserPreferences({ defaultVisualStyle: nextStyle });
              }}
              onChangeTone={(nextTone) => {
                setTone(nextTone);
                persistUserPreferences({ defaultTone: nextTone });
              }}
              onChangeNiche={setNiche}
              onLaunch={() => void launchAutonomousPipeline()}
            />
          )}

          {activeWorkspace === "robot-lab" && (
            <RobotLabView
              project={activeProject}
              scriptText={activeProject?.scriptText || scriptText}
              mode={mode}
              activeStage={activeStage}
              stageStatuses={stageStatuses}
              stageProgress={stageProgress}
              pipelineState={pipelineState}
              activity={labActivity}
              robotExpression={robotExpression}
              statusMessage={statusMessage}
              error={pipelineError}
              scoreValues={scoreValues}
              highQuality3d={settings.highQuality3d}
              onRetry={() => void launchAutonomousPipeline()}
              onConfirmSemiAuto={handleConfirmSemiAuto}
              onNavigate={navigateTo}
            />
          )}

          {activeWorkspace === "generate" && (
            <GenerateView
              project={activeProject}
              tone={tone}
              niche={niche}
              generatingLanguage={generatingLanguage}
              isGeneratingAll={isGeneratingAll}
              error={generationError}
              onChangeTone={(nextTone) => {
                setTone(nextTone);
                persistUserPreferences({ defaultTone: nextTone });
              }}
              onChangeNiche={setNiche}
              onGenerateLanguage={(lang) => void handleGenerateLanguage(lang)}
              onGenerateAllLanguages={() => void handleGenerateAllLanguages()}
              onApplyUpgradedScript={handleApplyUpgradedScript}
              onNavigate={navigateTo}
            />
          )}
        </main>
      </div>
    </div>
  );
}
