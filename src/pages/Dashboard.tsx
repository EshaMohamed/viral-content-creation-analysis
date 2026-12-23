import { useEffect, useRef, useState } from "react";
import { AnalysisResults } from "../components/AnalysisResults.tsx";
import { AnalysisSkeleton } from "../components/AnalysisSkeleton.tsx";
import { ContentResults } from "../components/ContentResults.tsx";
import { LivePipelineBar } from "../components/LivePipelineBar.tsx";
import WorkspaceScene from "../components/WorkspaceScene.tsx";
import type {
  StudioScoreValues,
  WorkspaceActivity,
} from "../components/workspace3d/activityState.ts";
import {
  ApiClientError,
  analyzeReelText,
  generateContentFromAnalysis,
} from "../services/api.ts";
import type {
  ContentGenerationResult,
  ContentLanguage,
  ContentPreferences,
  ContentTone,
  VideoAnalysisResult,
} from "../types/viraliq.ts";
import {
  APP_PAGES,
  getPageHash,
  parsePageFromHash,
  resolvePageForZone,
  type AppPage,
} from "../utils/navigation.ts";
import {
  PIPELINE_LANGUAGES,
  buildPipelineSteps,
  countCompletedLanguages,
  createInitialLanguageStatuses,
  deriveLanguageStatusesFromContent,
  type LanguageStatusMap,
  type MultiLanguageContent,
  type PipelineStage,
} from "../utils/pipeline.ts";
import {
  clearLastSession,
  loadLastSession,
  saveLastSession,
} from "../utils/sessionStorage.ts";
import {
  MAX_REEL_TEXT_LEN,
  MIN_REEL_TEXT_LEN,
  validateReelText,
} from "../utils/textValidation.ts";

const DEFAULT_PREFERENCES: ContentPreferences = {
  tone: "Conversational",
  language: "English",
  niche: "",
};

const TONE_OPTIONS: ContentTone[] = [
  "Conversational",
  "Bold",
  "Educational",
  "Storytelling",
];

const LANGUAGE_OPTIONS: ContentLanguage[] = ["English", "Tanglish", "Tamil"];

const EXAMPLE_PROMPTS: Array<{ label: string; text: string }> = [
  {
    label: "Editing workflow",
    text: "Stop spending 3 hours editing one Instagram Reel. Here is the 2-step cut and caption workflow I use to finish a full week of Reels in 25 minutes.",
  },
  {
    label: "Tanglish fitness tip",
    text: "Daily gym poyum weight kuraiyala na indha 3 morning diet mistakes-a immediate-a stop pannunga. First one romba periya trap.",
  },
  {
    label: "SaaS breakdown",
    text: "Most creators lose 60% of viewers in the first 2 seconds because they start with a slow intro. Open straight on the before-and-after result instead.",
  },
];

export function Dashboard() {
  const [activePage, setActivePage] = useState<AppPage>("studio");
  const [isInputExpanded, setIsInputExpanded] = useState(true);

  const [reelText, setReelText] = useState("");
  const [inlineError, setInlineError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState("Reading hook & structure…");
  const [analysisResult, setAnalysisResult] = useState<VideoAnalysisResult | null>(null);
  const [analysedText, setAnalysedText] = useState<string | undefined>();
  const [restoredFromBrowser, setRestoredFromBrowser] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [contentResult, setContentResult] = useState<ContentGenerationResult | null>(null);
  const [contentByLanguage, setContentByLanguage] = useState<MultiLanguageContent>({});
  const [selectedViewLanguage, setSelectedViewLanguage] = useState<ContentLanguage>("English");
  const [activeGenLanguage, setActiveGenLanguage] = useState<ContentLanguage | null>(null);
  const [languageStatuses, setLanguageStatuses] = useState<LanguageStatusMap>(
    createInitialLanguageStatuses("pending"),
  );
  const [languageErrors, setLanguageErrors] = useState<Partial<Record<ContentLanguage, string>>>(
    {},
  );
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>("idle");

  const [preferences, setPreferences] = useState<ContentPreferences>(DEFAULT_PREFERENCES);
  const [showAnalysis3d, setShowAnalysis3d] = useState(true);
  const [showGenerate3d, setShowGenerate3d] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const analysisDoneRef = useRef(false);
  analysisDoneRef.current = Boolean(analysisResult);
  const runIdRef = useRef(0);

  const navigateTo = (page: AppPage, options?: { focusInput?: boolean; expandInput?: boolean }) => {
    const resolved: AppPage =
      page === "generate" && !analysisDoneRef.current ? "analysis" : page;
    setActivePage(resolved);

    if (options?.expandInput) {
      setIsInputExpanded(true);
    }

    if (typeof window !== "undefined") {
      const nextHash = getPageHash(resolved);
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, "", nextHash);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (options?.focusInput && resolved === "analysis") {
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 120);
    }
  };

  useEffect(() => {
    const saved = loadLastSession();
    const hasSavedAnalysis = Boolean(saved?.analysisResult);

    if (saved) {
      setAnalysisResult(saved.analysisResult);
      setContentResult(saved.contentResult);
      setAnalysedText(saved.sourceText);
      if (saved.sourceText) {
        setReelText(saved.sourceText);
      }
      if (saved.preferences) {
        setPreferences(saved.preferences);
        setSelectedViewLanguage(saved.preferences.language);
      }
      const restoredLang = saved.preferences?.language ?? "English";
      const restoredMulti: MultiLanguageContent =
        saved.contentByLanguage && Object.keys(saved.contentByLanguage).length > 0
          ? saved.contentByLanguage
          : saved.contentResult
            ? { [restoredLang]: saved.contentResult }
            : {};
      setContentByLanguage(restoredMulti);
      const restoredStatuses = deriveLanguageStatusesFromContent(restoredMulti);
      setLanguageStatuses(restoredStatuses);
      if (countCompletedLanguages(restoredStatuses) > 0) {
        setPipelineStage("completed");
      }
      setIsInputExpanded(false);
      setShowAnalysis3d(false);
      setRestoredFromBrowser(true);
    }

    const initialPage = parsePageFromHash(window.location.hash, hasSavedAnalysis);
    setActivePage(initialPage);

    const handleHashChange = () => {
      setActivePage(parsePageFromHash(window.location.hash, analysisDoneRef.current));
    };

    const handleNavigateEvent = (event: Event) => {
      const detail = (
        event as CustomEvent<{ section?: "input" | "analysis" | "generation" }>
      ).detail;
      if (detail?.section) {
        const nextPage = resolvePageForZone(detail.section, analysisDoneRef.current);
        navigateTo(nextPage, {
          focusInput: detail.section === "input",
          expandInput: detail.section === "input",
        });
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("viraliq:navigate", handleNavigateEvent);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("viraliq:navigate", handleNavigateEvent);
    };
  }, []);

  const handleReset = () => {
    runIdRef.current += 1;
    setReelText("");
    setInlineError(null);
    setAnalysisResult(null);
    setAnalysedText(undefined);
    setRestoredFromBrowser(false);
    setGenerationError(null);
    setContentResult(null);
    setContentByLanguage({});
    setSelectedViewLanguage("English");
    setActiveGenLanguage(null);
    setLanguageStatuses(createInitialLanguageStatuses("pending"));
    setLanguageErrors({});
    setPipelineStage("idle");
    setIsAnalyzing(false);
    setIsGenerating(false);
    setPreferences(DEFAULT_PREFERENCES);
    setIsInputExpanded(true);
    setShowAnalysis3d(true);
    setShowGenerate3d(false);
    clearLastSession();
    navigateTo("analysis", { focusInput: true, expandInput: true });
  };

  const runAllLanguagesGeneration = async (
    analysis: VideoAnalysisResult,
    sourceText: string | undefined,
    activeRunId: number,
    basePrefs: ContentPreferences,
  ) => {
    setGenerationError(null);
    setIsGenerating(true);
    setPipelineStage("generating");
    setShowGenerate3d(true);
    setLanguageErrors({});
    setLanguageStatuses(createInitialLanguageStatuses("pending"));

    const collected: MultiLanguageContent = {};
    let firstReadyLanguage: ContentLanguage | null = null;

    for (const lang of PIPELINE_LANGUAGES) {
      if (runIdRef.current !== activeRunId) {
        return;
      }

      setActiveGenLanguage(lang);
      setLanguageStatuses((prev) => ({ ...prev, [lang]: "active" }));

      try {
        const response = await generateContentFromAnalysis(
          analysis,
          { ...basePrefs, language: lang },
          sourceText,
        );

        if (runIdRef.current !== activeRunId) {
          return;
        }

        collected[lang] = response.content;
        setContentByLanguage((prev) => ({ ...prev, [lang]: response.content }));
        setLanguageStatuses((prev) => ({ ...prev, [lang]: "done" }));

        if (!firstReadyLanguage) {
          firstReadyLanguage = lang;
          setSelectedViewLanguage(lang);
          setContentResult(response.content);
        }

        saveLastSession({
          sourceText,
          analysisResult: analysis,
          contentResult: collected[firstReadyLanguage] ?? response.content,
          contentByLanguage: { ...collected },
          preferences: { ...basePrefs, language: firstReadyLanguage ?? lang },
        });
      } catch (err) {
        if (runIdRef.current !== activeRunId) {
          return;
        }
        if (import.meta.env.DEV) {
          console.error(`[VIRALIQ Generation Error - ${lang}]`, err);
        }
        const message =
          err instanceof ApiClientError && err.status === 429
            ? err.message
            : `Could not generate ${lang} scripts right now. Click Retry to run again.`;
        setLanguageStatuses((prev) => ({ ...prev, [lang]: "error" }));
        setLanguageErrors((prev) => ({ ...prev, [lang]: message }));
      }
    }

    if (runIdRef.current !== activeRunId) {
      return;
    }

    setActiveGenLanguage(null);
    setIsGenerating(false);
    setPipelineStage("completed");
  };

  const runAnalysis = async () => {
    if (isAnalyzing || isGenerating || pipelineStage === "handoff") {
      return;
    }

    setInlineError(null);
    setGenerationError(null);

    const validation = validateReelText(reelText);
    if (!validation.valid) {
      setInlineError(validation.message);
      setIsInputExpanded(true);
      textareaRef.current?.focus();
      return;
    }

    const activeRunId = runIdRef.current + 1;
    runIdRef.current = activeRunId;

    setActivePage("analysis");
    setShowAnalysis3d(true);
    setIsAnalyzing(true);
    setPipelineStage("analyzing");
    setAnalysisResult(null);
    setContentResult(null);
    setContentByLanguage({});
    setLanguageStatuses(createInitialLanguageStatuses("pending"));
    setLanguageErrors({});
    setActiveGenLanguage(null);
    setRestoredFromBrowser(false);
    setAnalysisStage("Purple worker checking opening hook (0–3s)…");

    const stageTimer = window.setTimeout(() => {
      if (runIdRef.current === activeRunId) {
        setAnalysisStage("Scoring pacing, visual cues, spoken flow & clarity…");
      }
    }, 1500);

    try {
      const apiResponse = await analyzeReelText(validation.text);
      if (runIdRef.current !== activeRunId) {
        return;
      }

      window.clearTimeout(stageTimer);
      setIsAnalyzing(false);
      setAnalysisResult(apiResponse.analysis);
      setAnalysedText(apiResponse.source.text);
      setIsInputExpanded(false);

      saveLastSession({
        sourceText: apiResponse.source.text,
        analysisResult: apiResponse.analysis,
        contentResult: null,
        contentByLanguage: {},
        preferences,
      });

      // Live 3D Handoff phase: glowing script packet travels from Left Purple -> Center Gold -> Right Green
      setPipelineStage("handoff");
      setShowAnalysis3d(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 2400);
      });

      if (runIdRef.current !== activeRunId) {
        return;
      }

      // Automatically move to Page 3 and start generating all 3 languages live!
      setActivePage("generate");
      setShowGenerate3d(true);
      if (typeof window !== "undefined") {
        window.history.pushState(null, "", getPageHash("generate"));
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      await runAllLanguagesGeneration(
        apiResponse.analysis,
        apiResponse.source.text,
        activeRunId,
        preferences,
      );
    } catch (err) {
      if (runIdRef.current !== activeRunId) {
        return;
      }
      if (import.meta.env.DEV) {
        console.error("[VIRALIQ Text Analysis Error]", err);
      }
      if (err instanceof ApiClientError && (err.status === 429 || err.status === 400)) {
        setInlineError(err.message);
      } else {
        setInlineError(
          "Could not analyse this text right now. Please try again in a moment.",
        );
      }
      setPipelineStage("idle");
      setIsAnalyzing(false);
      setIsInputExpanded(true);
    } finally {
      window.clearTimeout(stageTimer);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const handleGenerateSingleLanguage = async (targetLang: ContentLanguage) => {
    if (!analysisResult || isGenerating) {
      return;
    }

    const activeRunId = runIdRef.current + 1;
    runIdRef.current = activeRunId;

    setGenerationError(null);
    setSelectedViewLanguage(targetLang);
    setActiveGenLanguage(targetLang);
    setIsGenerating(true);
    setPipelineStage("generating");
    setShowGenerate3d(true);
    setLanguageStatuses((prev) => ({ ...prev, [targetLang]: "active" }));
    setLanguageErrors((prev) => ({ ...prev, [targetLang]: undefined }));

    try {
      const response = await generateContentFromAnalysis(
        analysisResult,
        { ...preferences, language: targetLang },
        analysedText,
      );

      if (runIdRef.current !== activeRunId) {
        return;
      }

      const nextMulti: MultiLanguageContent = {
        ...contentByLanguage,
        [targetLang]: response.content,
      };
      setContentByLanguage(nextMulti);
      setContentResult(response.content);
      setLanguageStatuses((prev) => ({ ...prev, [targetLang]: "done" }));

      saveLastSession({
        sourceText: analysedText,
        analysisResult,
        contentResult: response.content,
        contentByLanguage: nextMulti,
        preferences: { ...preferences, language: targetLang },
      });
    } catch (err) {
      if (runIdRef.current !== activeRunId) {
        return;
      }
      if (import.meta.env.DEV) {
        console.error(`[VIRALIQ Generation Error - ${targetLang}]`, err);
      }
      const message =
        err instanceof ApiClientError && err.status === 429
          ? err.message
          : `Could not generate ${targetLang} content right now. Please try again.`;
      setLanguageStatuses((prev) => ({ ...prev, [targetLang]: "error" }));
      setLanguageErrors((prev) => ({ ...prev, [targetLang]: message }));
      setGenerationError(message);
    } finally {
      if (runIdRef.current === activeRunId) {
        setActiveGenLanguage(null);
        setIsGenerating(false);
        setPipelineStage("completed");
      }
    }
  };

  const handleRegenerateAll = async () => {
    if (!analysisResult || isGenerating) {
      return;
    }
    const activeRunId = runIdRef.current + 1;
    runIdRef.current = activeRunId;
    setContentByLanguage({});
    setContentResult(null);
    await runAllLanguagesGeneration(analysisResult, analysedText, activeRunId, preferences);
  };

  const completedLangCount = countCompletedLanguages(languageStatuses);
  const analysisDone = Boolean(analysisResult);
  const generationDone = completedLangCount > 0 || Boolean(contentResult);
  const displayedContent = contentByLanguage[selectedViewLanguage] ?? null;
  const isHandingOff = pipelineStage === "handoff";
  const hasDraft = reelText.trim().length > 0;
  const canReset = Boolean(
    analysisDone || generationDone || hasDraft || inlineError || isAnalyzing || isHandingOff,
  );

  const scoreValues: StudioScoreValues | null = analysisResult
    ? {
        hookScore: analysisResult.hookScore,
        pacing: analysisResult.performanceScores.pacing,
        textOverlay: analysisResult.performanceScores.textOverlay,
        audio: analysisResult.performanceScores.audio,
        clarity: analysisResult.performanceScores.clarity,
      }
    : null;

  const avgScore = analysisResult
    ? Math.round(
        (analysisResult.hookScore +
          analysisResult.performanceScores.pacing +
          analysisResult.performanceScores.textOverlay +
          analysisResult.performanceScores.audio +
          analysisResult.performanceScores.clarity) /
          5,
      )
    : null;

  const pipelineSteps = buildPipelineSteps(pipelineStage, languageStatuses);

  const studioActivity: WorkspaceActivity = isAnalyzing
    ? "analyzing"
    : isHandingOff
      ? "handoff"
      : isGenerating
        ? "generating"
        : generationDone
          ? "generated"
          : analysisDone
            ? "analyzed"
            : hasDraft
              ? "typing"
              : "idle";

  const studioStatusMessage = isAnalyzing
    ? analysisStage
    : isHandingOff
      ? "Handing analysed script to Generate worker…"
      : isGenerating && activeGenLanguage
        ? `Writing ${activeGenLanguage} scripts (${completedLangCount + 1}/3)…`
        : generationDone && avgScore !== null
          ? `All 3 languages ready · Avg ${avgScore}/100`
          : analysisDone && avgScore !== null
            ? `Analysis complete · Avg ${avgScore}/100`
            : hasDraft
              ? "Analysis worker listening to your draft"
              : "Studio ready · Click Start Analysis";

  const analysisWorkerActivity: WorkspaceActivity = isAnalyzing
    ? "analyzing"
    : isHandingOff
      ? "handoff"
      : analysisDone
        ? "analyzed"
        : hasDraft
          ? "typing"
          : "idle";

  const analysisWorkerStatus = isAnalyzing
    ? analysisStage
    : isHandingOff
      ? "Analysis complete! Sending script to Generate worker…"
      : analysisDone && avgScore !== null
        ? `3D score bars synced · Avg ${avgScore}/100`
        : hasDraft
          ? "Worker reading your draft — click Analyse Text"
          : "Analysis worker standing by — type or paste a script";

  const generateWorkerActivity: WorkspaceActivity = isGenerating
    ? "generating"
    : completedLangCount > 0
      ? "generated"
      : "analyzed";

  const generateWorkerStatus =
    isGenerating && activeGenLanguage
      ? `Script worker writing ${activeGenLanguage} (${Math.min(3, completedLangCount + 1)}/3)…`
      : completedLangCount === 3
        ? "Done! English, Tanglish & Tamil scripts ready"
        : completedLangCount > 0
          ? `${completedLangCount}/3 languages ready`
          : "Script worker ready — generate all 3 languages";

  return (
    <div className="min-h-screen flex flex-col bg-[#091122] text-[#F6F5F1]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:rounded-[6px] focus:bg-[#0F1E38] focus:px-4 focus:py-2 focus:text-sm focus:text-[#F6F5F1]"
      >
        Skip to content
      </a>

      {/* Persistent Calm Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B152A]/95 backdrop-blur-[10px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigateTo("studio")}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <span className="font-display text-xl font-bold tracking-tight text-[#F6F5F1] sm:text-2xl">
              VIRALIQ
            </span>
          </button>

          {/* Crisp 3-Page Step Navigation */}
          <nav
            aria-label="Workspace pages"
            className="flex items-center gap-1 rounded-[8px] border border-white/[0.09] bg-[#091224] p-1 order-3 w-full justify-between sm:order-2 sm:w-auto"
          >
            {APP_PAGES.map((page) => {
              const isActive = activePage === page.id;
              const isLocked = page.id === "generate" && !analysisDone;
              const isComplete =
                (page.id === "analysis" && analysisDone) ||
                (page.id === "generate" && generationDone);

              return (
                <button
                  key={page.id}
                  type="button"
                  disabled={isLocked}
                  aria-current={isActive ? "page" : undefined}
                  aria-disabled={isLocked}
                  onClick={() =>
                    navigateTo(page.id, {
                      focusInput: page.id === "analysis" && !analysisDone,
                    })
                  }
                  className={`flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 sm:px-3.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[#14805A] text-[#FFFFFF] cursor-default"
                      : isLocked
                        ? "text-[#9CA3AF]/45 cursor-not-allowed"
                        : "text-[#D1D5DB] hover:bg-white/[0.06] hover:text-[#F6F5F1] cursor-pointer"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive
                        ? "text-white/90"
                        : isComplete
                          ? "text-[#1FA874]"
                          : "text-[#9CA3AF]"
                    }`}
                  >
                    {isComplete && !isActive ? "✓" : page.step}
                  </span>
                  <span>{page.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action */}
          <div className="flex items-center gap-2 order-2 sm:order-3 shrink-0">
            {canReset && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-[6px] border border-white/15 bg-white/[0.03] px-3 py-1.5 text-[13px] font-medium text-[#F6F5F1] transition-colors hover:border-[#1FA874] whitespace-nowrap cursor-pointer"
              >
                New Reel
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* ================= PAGE 1: 3D STUDIO ================= */}
        {activePage === "studio" && (
          <section
            data-testid="page-studio"
            aria-label="3D Studio"
            className="animate-reveal"
          >
            <WorkspaceScene
              heightClassName="h-[50vh] min-h-[340px] sm:h-[56vh] lg:h-[58vh] max-h-[580px]"
              activity={studioActivity}
              statusMessage={studioStatusMessage}
              scoreValues={scoreValues}
              activeLanguage={activeGenLanguage ?? selectedViewLanguage}
              onSelectZone={(section) =>
                navigateTo(resolvePageForZone(section, analysisDone), {
                  focusInput: section === "input",
                  expandInput: section === "input",
                })
              }
            />

            <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8 space-y-7">
              {/* Calm Hero Intro + Single Primary CTA */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2 max-w-2xl">
                  <p className="font-mono text-[12px] text-[#1FA874] tracking-wider uppercase">
                    01 · 3D AI Workspace
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F6F5F1] leading-tight">
                    Turn your Reel draft into 3 high-retention scripts
                  </h1>
                  <p className="text-[15px] leading-[1.6] text-[#9CA3AF]">
                    Submit a script once and watch the 3 workers handle it live: Analyse, hand off in 3D, and automatically generate English, Tanglish &amp; Tamil scripts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {analysisDone && (
                    <button
                      type="button"
                      onClick={() => navigateTo("generate")}
                      className="inline-flex h-11 items-center justify-center rounded-[6px] border border-white/15 bg-white/[0.04] px-5 text-[14px] font-medium text-[#F6F5F1] transition-colors hover:border-[#1FA874] whitespace-nowrap cursor-pointer"
                    >
                      Open Generate →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo("analysis", {
                        focusInput: !analysisDone,
                        expandInput: !analysisDone,
                      })
                    }
                    className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[#14805A] px-6 text-[15px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] whitespace-nowrap cursor-pointer"
                  >
                    {analysisDone ? "Go to Analysis →" : "Start Analysis →"}
                  </button>
                </div>
              </div>

              {/* 3 Clear Step Cards so users immediately understand the flow */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {APP_PAGES.map((page) => {
                  const isLocked = page.id === "generate" && !analysisDone;
                  const isCurrent = page.id === "studio";
                  return (
                    <button
                      key={page.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        navigateTo(page.id, {
                          focusInput: page.id === "analysis" && !analysisDone,
                          expandInput: page.id === "analysis" && !analysisDone,
                        })
                      }
                      className={`rounded-[6px] border p-4 text-left transition-colors ${
                        isCurrent
                          ? "border-[#1FA874]/40 bg-[#14805A]/12 cursor-default"
                          : isLocked
                            ? "border-white/[0.07] bg-[rgba(15,30,56,0.35)] opacity-60 cursor-not-allowed"
                            : "border-white/[0.09] bg-[rgba(15,30,56,0.68)] hover:border-[#1FA874]/60 cursor-pointer"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium text-[#1FA874] tabular-nums">
                          Page {page.step}
                        </span>
                        {isLocked && (
                          <span className="font-mono text-[10px] text-[#9CA3AF]">
                            Unlocks after Analysis
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-[16px] font-semibold text-[#F6F5F1]">
                        {page.label}
                      </h2>
                      <p className="mt-1 text-[13px] leading-[1.45] text-[#9CA3AF]">
                        {page.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================= PAGE 2: ANALYSIS ================= */}
        {activePage === "analysis" && (
          <section
            data-testid="page-analysis"
            aria-labelledby="page-analysis-heading"
            className="animate-reveal mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8 space-y-6 pb-24 md:pb-12"
          >
            {/* Clean Page Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigateTo("studio")}
                  className="mb-1 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#9CA3AF] hover:text-[#1FA874] transition-colors cursor-pointer"
                >
                  ← Back to 3D Studio
                </button>
                <p className="font-mono text-[12px] text-[#1FA874] tabular-nums">
                  02 · ANALYSIS
                </p>
                <h1
                  id="page-analysis-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F1]"
                >
                  Analyse your Reel Script
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isAnalyzing && !isHandingOff && (
                  <button
                    type="button"
                    onClick={() => setShowAnalysis3d((prev) => !prev)}
                    aria-pressed={showAnalysis3d}
                    className="rounded-[6px] border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[13px] font-medium text-[#E5E7EB] hover:border-[#1FA874] transition-colors cursor-pointer"
                  >
                    {showAnalysis3d ? "Hide 3D Worker" : "Show 3D Worker"}
                  </button>
                )}

                {analysisDone && !isAnalyzing && !isHandingOff && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsInputExpanded((prev) => !prev);
                        if (!isInputExpanded) {
                          window.setTimeout(() => textareaRef.current?.focus(), 80);
                        }
                      }}
                      aria-expanded={isInputExpanded}
                      className="rounded-[6px] border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[13px] font-medium text-[#E5E7EB] hover:border-[#1FA874] cursor-pointer"
                    >
                      {isInputExpanded ? "Hide input" : "Edit script"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo("generate")}
                      className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#14805A] px-5 text-[14px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] whitespace-nowrap cursor-pointer"
                    >
                      View Generated Scripts →
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Live 3D Analysis & Handoff Worker Monitor */}
            {(isAnalyzing || isHandingOff || showAnalysis3d) && (
              <div
                data-testid="analysis-3d-monitor"
                className="overflow-hidden rounded-[6px] border border-white/[0.09] bg-[#0B152A]"
              >
                <WorkspaceScene
                  compact
                  autoFocusActivity
                  heightClassName={
                    isHandingOff ? "h-[280px] sm:h-[320px]" : "h-[230px] sm:h-[260px]"
                  }
                  activity={analysisWorkerActivity}
                  statusMessage={analysisWorkerStatus}
                  scoreValues={scoreValues}
                />
                {(isAnalyzing || isHandingOff || analysisDone) && (
                  <LivePipelineBar steps={pipelineSteps} />
                )}
              </div>
            )}

            {/* Script Input Card (Open by default, neatly collapsible after analysis) */}
            {(isInputExpanded || !analysisDone) && (
              <div className="rounded-[6px] border border-white/[0.08] bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px] p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] text-[#D1D5DB]">
                    Paste your Reel idea, hook, or draft script (English, Tanglish, or Tamil)
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {EXAMPLE_PROMPTS.map((example) => (
                      <button
                        key={example.label}
                        type="button"
                        disabled={isAnalyzing}
                        onClick={() => {
                          setReelText(example.text);
                          setInlineError(null);
                        }}
                        className="rounded-[6px] border border-white/12 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#1FA874] hover:text-[#F6F5F1] disabled:opacity-60 cursor-pointer"
                      >
                        Try: {example.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div>
                    <label htmlFor="reel-text-input" className="sr-only">
                      Reel idea, hook, or draft script
                    </label>
                    <textarea
                      ref={textareaRef}
                      id="reel-text-input"
                      rows={5}
                      maxLength={MAX_REEL_TEXT_LEN}
                      disabled={isAnalyzing}
                      value={reelText}
                      onChange={(e) => {
                        setReelText(e.target.value);
                        if (inlineError) {
                          setInlineError(null);
                        }
                      }}
                      aria-describedby="reel-text-helper"
                      aria-invalid={Boolean(inlineError)}
                      placeholder="Paste your Reel hook, rough script, caption draft, or topic idea here…"
                      className={`min-h-[156px] w-full resize-y rounded-[6px] border bg-[#091224]/80 px-4 py-3 text-[15px] leading-[1.6] text-[#F6F5F1] placeholder:text-[#9CA3AF]/60 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                        inlineError
                          ? "border-[#F87171]"
                          : "border-white/[0.12] focus:border-[#1FA874]"
                      }`}
                    />
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <p id="reel-text-helper" className="text-xs text-[#9CA3AF]">
                        {MIN_REEL_TEXT_LEN}–{MAX_REEL_TEXT_LEN.toLocaleString()} characters ·{" "}
                        <span className="font-mono tabular-nums">
                          {reelText.length}/{MAX_REEL_TEXT_LEN}
                        </span>
                      </p>
                      {inlineError && (
                        <p role="alert" className="text-[13px] text-[#FCA5A5]">
                          {inlineError}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={!hasDraft || isAnalyzing || isHandingOff}
                      aria-busy={isAnalyzing || isHandingOff}
                      className="inline-flex h-11 w-full sm:w-auto items-center justify-center rounded-[6px] bg-[#14805A] px-6 text-[15px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] disabled:cursor-not-allowed disabled:bg-[#124536] disabled:text-[#D1D5DB] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isAnalyzing
                        ? "Analyse aaguthu…"
                        : isHandingOff
                          ? "Sending to Generate…"
                          : "Analyse & Auto Generate All 3"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Analysis Results */}
            {isAnalyzing && <AnalysisSkeleton stageText={analysisStage} />}

            {!isAnalyzing && analysisResult && (
              <div className="space-y-5">
                {restoredFromBrowser && (
                  <p className="text-xs text-[#9CA3AF]">
                    Restored from your last session in this browser
                  </p>
                )}

                <AnalysisResults analysis={analysisResult} sourceText={analysedText} />

                {/* Clear Next Step Bar */}
                <div className="flex flex-col gap-3 rounded-[6px] border border-[#1FA874]/35 bg-[#14805A]/12 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <p className="text-[15px] font-semibold text-[#F6F5F1]">
                      {isHandingOff ? "Handing off script to Page 3…" : "Analysis ready!"}
                    </p>
                    <p className="text-[13px] text-[#D1D5DB]">
                      Scripts are generated automatically in English, Tanglish &amp; Tamil on Page 3.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo("generate")}
                    className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[#14805A] px-6 text-[15px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Generate Page →
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= PAGE 3: GENERATE ================= */}
        {activePage === "generate" && (
          <section
            data-testid="page-generate"
            aria-labelledby="page-generate-heading"
            className="animate-reveal mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8 space-y-6 pb-16"
          >
            {/* Clean Page Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigateTo("analysis")}
                  className="mb-1 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#9CA3AF] hover:text-[#1FA874] transition-colors cursor-pointer"
                >
                  ← Back to Analysis
                </button>
                <p className="font-mono text-[12px] text-[#1FA874] tabular-nums">
                  03 · GENERATION
                </p>
                <h1
                  id="page-generate-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F1]"
                >
                  Generate 3 Updated Scripts
                </h1>
              </div>

              {analysisDone && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {!isGenerating && (
                    <button
                      type="button"
                      onClick={() => setShowGenerate3d((prev) => !prev)}
                      aria-pressed={showGenerate3d}
                      className="rounded-[6px] border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[13px] font-medium text-[#E5E7EB] hover:border-[#1FA874] transition-colors cursor-pointer"
                    >
                      {showGenerate3d ? "Hide 3D Worker" : "Show 3D Worker"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleRegenerateAll()}
                    disabled={isGenerating}
                    className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#14805A] px-5 text-[14px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] disabled:cursor-not-allowed disabled:bg-[#124536] disabled:text-[#D1D5DB] whitespace-nowrap cursor-pointer"
                  >
                    {isGenerating
                      ? `Generating (${Math.min(3, completedLangCount + 1)}/3)…`
                      : completedLangCount > 0
                        ? "Regenerate all 3"
                        : "Generate all 3"}
                  </button>
                </div>
              )}
            </div>

            {!analysisDone ? (
              <div className="rounded-[6px] border border-dashed border-white/[0.14] bg-[rgba(15,30,56,0.55)] p-8 text-center space-y-4">
                <div className="space-y-1">
                  <p className="text-[16px] font-medium text-[#F6F5F1]">
                    Analysis mudinja unlock aagum
                  </p>
                  <p className="text-[13px] text-[#9CA3AF]">
                    Analyse your Reel script on Page 2 first — it will automatically carry your script here and generate English, Tanglish &amp; Tamil versions live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo("analysis", { focusInput: true, expandInput: true })}
                  className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#14805A] px-5 text-[14px] font-medium text-[#FFFFFF] hover:bg-[#1FA874] cursor-pointer"
                >
                  Go to Analysis →
                </button>
              </div>
            ) : (
              <>
                {/* Live 3D Script Worker Monitor + 5-Step Pipeline Bar */}
                {(isGenerating || showGenerate3d) && (
                  <div
                    data-testid="generate-3d-monitor"
                    className="overflow-hidden rounded-[6px] border border-white/[0.09] bg-[#0B152A]"
                  >
                    <WorkspaceScene
                      compact
                      autoFocusActivity
                      heightClassName="h-[245px] sm:h-[280px]"
                      activity={generateWorkerActivity}
                      statusMessage={generateWorkerStatus}
                      scoreValues={scoreValues}
                      activeLanguage={activeGenLanguage ?? selectedViewLanguage}
                    />
                    <LivePipelineBar steps={pipelineSteps} />
                  </div>
                )}

                {/* Language Output Switcher + Niche/Tone Settings */}
                <div className="rounded-[6px] border border-white/[0.08] bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px] p-4 sm:p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        id="gen-language-label"
                        className="text-xs font-medium text-[#9CA3AF]"
                      >
                        Generated languages (English, Tanglish &amp; Tamil)
                      </span>
                      <span className="font-mono text-[11px] text-[#1FA874] tabular-nums">
                        {completedLangCount}/3 ready
                      </span>
                    </div>
                    <div
                      role="tablist"
                      aria-labelledby="gen-language-label"
                      className="grid grid-cols-3 gap-2"
                    >
                      {LANGUAGE_OPTIONS.map((langOpt) => {
                        const active = selectedViewLanguage === langOpt;
                        const status = languageStatuses[langOpt];
                        return (
                          <button
                            key={langOpt}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-lang-tab={langOpt}
                            data-lang-status={status}
                            onClick={() => {
                              setSelectedViewLanguage(langOpt);
                              setPreferences((prev) => ({ ...prev, language: langOpt }));
                            }}
                            className={`flex items-center justify-center gap-1.5 rounded-[6px] border px-3 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-[#1FA874] bg-[#14805A]/25 text-[#FFFFFF]"
                                : "border-white/[0.12] bg-[#091224] text-[#D1D5DB] hover:border-white/25 hover:text-[#F6F5F1]"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${
                                status === "done"
                                  ? "bg-[#1FA874]"
                                  : status === "active"
                                    ? "bg-[#F5B942] animate-pulse"
                                    : status === "error"
                                      ? "bg-[#F87171]"
                                      : "bg-white/20"
                              }`}
                            />
                            <span>{langOpt}</span>
                            {status === "done" && (
                              <span className="text-[#1FA874] text-xs">✓</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="gen-niche"
                        className="block text-xs font-medium text-[#9CA3AF]"
                      >
                        Niche / Topic (optional)
                      </label>
                      <input
                        id="gen-niche"
                        type="text"
                        maxLength={80}
                        disabled={isGenerating}
                        value={preferences.niche}
                        onChange={(e) =>
                          setPreferences((prev) => ({ ...prev, niche: e.target.value }))
                        }
                        placeholder="e.g., Creator tech, Fitness, Business"
                        className="h-10 w-full rounded-[6px] border border-white/[0.12] bg-[#091224] px-3 text-[13px] text-[#F6F5F1] placeholder:text-[#9CA3AF]/60 focus:border-[#1FA874] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="gen-tone"
                        className="block text-xs font-medium text-[#9CA3AF]"
                      >
                        Script tone
                      </label>
                      <select
                        id="gen-tone"
                        disabled={isGenerating}
                        value={preferences.tone}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            tone: e.target.value as ContentTone,
                          }))
                        }
                        className="h-10 w-full rounded-[6px] border border-white/[0.12] bg-[#091224] px-3 text-[13px] text-[#F6F5F1] focus:border-[#1FA874] focus:outline-none disabled:opacity-60 cursor-pointer"
                      >
                        {TONE_OPTIONS.map((toneOpt) => (
                          <option key={toneOpt} value={toneOpt}>
                            {toneOpt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Generation Output for Selected Language */}
                {displayedContent ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[12px] text-[#1FA874]">
                        Showing {selectedViewLanguage} scripts
                        {isGenerating && activeGenLanguage
                          ? ` · Also generating ${activeGenLanguage}…`
                          : ""}
                      </p>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => void handleGenerateSingleLanguage(selectedViewLanguage)}
                        className="rounded-[6px] border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] hover:border-[#1FA874] disabled:opacity-50 cursor-pointer"
                      >
                        Refresh {selectedViewLanguage}
                      </button>
                    </div>
                    <ContentResults key={selectedViewLanguage} content={displayedContent} />
                  </div>
                ) : languageStatuses[selectedViewLanguage] === "error" || generationError ? (
                  <div
                    role="alert"
                    className="rounded-[6px] border border-[#F87171]/40 bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px] p-6 flex flex-wrap items-center justify-between gap-4"
                  >
                    <p className="text-[15px] text-[#FCA5A5]">
                      {languageErrors[selectedViewLanguage] ?? generationError}
                    </p>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => void handleGenerateSingleLanguage(selectedViewLanguage)}
                      className="rounded-[6px] border border-white/15 bg-white/5 px-4 py-1.5 text-[13px] font-medium text-[#F6F5F1] hover:border-[#1FA874] cursor-pointer"
                    >
                      Retry {selectedViewLanguage}
                    </button>
                  </div>
                ) : isGenerating ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="overflow-hidden rounded-[6px] border border-white/[0.08] bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px]"
                  >
                    <div className="h-[3px] w-full bg-white/10">
                      <div
                        className="h-full bg-[#1FA874] transition-all duration-500"
                        style={{
                          width: `${Math.max(18, Math.round(((completedLangCount + 0.5) / 3) * 100))}%`,
                        }}
                      />
                    </div>
                    <div className="p-6 space-y-4">
                      <p className="font-mono text-[13px] text-[#1FA874]">
                        {activeGenLanguage === selectedViewLanguage
                          ? `Generating 3 updated ${selectedViewLanguage} scripts…`
                          : `Queued ${selectedViewLanguage} (currently writing ${activeGenLanguage ?? "scripts"})…`}
                      </p>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="skeleton-flat h-24 rounded-[6px]" />
                        <div className="skeleton-flat h-24 rounded-[6px]" />
                      </div>
                      <div className="skeleton-flat h-36 rounded-[6px]" />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[6px] border border-[#1FA874]/40 bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px] p-8 text-center space-y-3">
                    <p className="text-[15px] text-[#E5E7EB]">
                      Click below to automatically generate 3 updated scripts in{" "}
                      <strong>English, Tanglish &amp; Tamil</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleRegenerateAll()}
                      className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[#14805A] px-6 text-[15px] font-medium text-[#FFFFFF] hover:bg-[#1FA874] cursor-pointer"
                    >
                      Generate all 3 languages
                    </button>
                  </div>
                )}

                {/* Bottom Navigation Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                  <button
                    type="button"
                    onClick={() => navigateTo("analysis")}
                    className="rounded-[6px] border border-white/15 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-[#E5E7EB] hover:border-[#1FA874] cursor-pointer"
                  >
                    ← Back to Analysis
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-[6px] border border-white/15 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-[#F6F5F1] hover:border-[#1FA874] cursor-pointer"
                  >
                    Start New Reel
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      {/* Mobile Sticky Bottom Action Bar on Page 2 before analysis */}
      {activePage === "analysis" && !analysisDone && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0B152A] px-4 py-3 sm:hidden">
          <button
            type="button"
            onClick={() => void runAnalysis()}
            disabled={!hasDraft || isAnalyzing || isHandingOff}
            aria-busy={isAnalyzing || isHandingOff}
            className="flex h-11 w-full items-center justify-center rounded-[6px] bg-[#14805A] px-5 text-[15px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1FA874] disabled:cursor-not-allowed disabled:bg-[#124536] disabled:text-[#D1D5DB] cursor-pointer"
          >
            {isAnalyzing
              ? "Analyse aaguthu…"
              : isHandingOff
                ? "Sending to Generate…"
                : "Analyse & Auto Generate All 3"}
          </button>
        </div>
      )}
    </div>
  );
}
