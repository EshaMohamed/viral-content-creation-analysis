import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { analyzeScriptRealTime } from "../../../shared/realTimeScoreEngine.ts";
import { computeAveragePerformanceScore } from "../../utils/chartMath.ts";
import { countWords, estimateSpeakSeconds } from "../../utils/scriptFormatter.ts";
import { ContentResults } from "../ContentResults.tsx";
import { CopyButton } from "../CopyButton.tsx";
import type { FactoryProject, WorkspaceId } from "../../types/factory.ts";
import type { ContentLanguage, ContentTone } from "../../types/viraliq.ts";
import { PIPELINE_LANGUAGES } from "../../utils/pipeline.ts";

const TONE_OPTIONS: ContentTone[] = [
  "Conversational",
  "Bold",
  "Educational",
  "Storytelling",
];

function downloadScriptTxt(filename: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface GenerateViewProps {
  project: FactoryProject | null;
  tone: ContentTone;
  niche: string;
  generatingLanguage: ContentLanguage | null;
  isGeneratingAll: boolean;
  error: string | null;
  onChangeTone: (tone: ContentTone) => void;
  onChangeNiche: (niche: string) => void;
  onGenerateLanguage: (lang: ContentLanguage) => void;
  onGenerateAllLanguages: () => void;
  onApplyUpgradedScript: (upgradedScript: string) => void;
  onNavigate: (workspace: WorkspaceId) => void;
}

export function GenerateView({
  project,
  tone,
  niche,
  generatingLanguage,
  isGeneratingAll,
  error,
  onChangeTone,
  onChangeNiche,
  onGenerateLanguage,
  onGenerateAllLanguages,
  onApplyUpgradedScript,
  onNavigate,
}: GenerateViewProps) {
  const [selectedLang, setSelectedLang] = useState<ContentLanguage>("English");
  const [displayMode, setDisplayMode] = useState<"full-script" | "breakdown">(
    "full-script",
  );
  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [showAllFullScripts, setShowAllFullScripts] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);

  useEffect(() => {
    if (!readerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setReaderOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [readerOpen]);

  const originalMetrics = useMemo(
    () => (project ? analyzeScriptRealTime(project.scriptText) : null),
    [project],
  );

  const activeContent = project?.multiLangScripts[selectedLang] ?? null;

  const standaloneScripts = useMemo(() => {
    if (!activeContent) return [];
    if (activeContent.updatedScripts?.length) {
      return activeContent.updatedScripts.map((item, idx) => {
        const metrics = analyzeScriptRealTime(item.script);
        const avgFactor = computeAveragePerformanceScore(metrics.performanceScores);
        return {
          idx,
          badge: `Script 0${idx + 1}`,
          label: item.label,
          focus: item.focus,
          script: item.script.trim(),
          hookScore: metrics.hookScore,
          avgFactor,
          words: countWords(item.script),
          seconds: estimateSpeakSeconds(countWords(item.script)),
        };
      });
    }
    if (activeContent.improvedScript?.rewritten) {
      const text = activeContent.improvedScript.rewritten.trim();
      const metrics = analyzeScriptRealTime(text);
      const avgFactor = computeAveragePerformanceScore(metrics.performanceScores);
      return [
        {
          idx: 0,
          badge: "Script 01",
          label: "Improved Full Script",
          focus: "Complete rewritten script",
          script: text,
          hookScore: metrics.hookScore,
          avgFactor,
          words: countWords(text),
          seconds: estimateSpeakSeconds(countWords(text)),
        },
      ];
    }
    return [];
  }, [activeContent]);

  const safeScriptIdx =
    selectedScriptIdx < standaloneScripts.length ? selectedScriptIdx : 0;
  const activeFullScript = standaloneScripts[safeScriptIdx] ?? null;

  const bestComparison = useMemo(() => {
    if (!project || !originalMetrics || !activeContent?.updatedScripts?.length) {
      return null;
    }

    const scoredCandidates = activeContent.updatedScripts.map((item, idx) => {
      const m = analyzeScriptRealTime(item.script);
      const avg = computeAveragePerformanceScore(m.performanceScores);
      return { idx, item, metrics: m, avg };
    });

    const best = scoredCandidates.reduce((top, curr) =>
      curr.metrics.hookScore + curr.avg > top.metrics.hookScore + top.avg ? curr : top,
    );

    const origAvg = computeAveragePerformanceScore(originalMetrics.performanceScores);

    return {
      best,
      origHook: originalMetrics.hookScore,
      newHook: best.metrics.hookScore,
      hookDelta: best.metrics.hookScore - originalMetrics.hookScore,
      origAvg,
      newAvg: best.avg,
      avgDelta: best.avg - origAvg,
    };
  }, [project, originalMetrics, activeContent]);

  const busy = isGeneratingAll || generatingLanguage !== null;

  const allFullScriptsText = standaloneScripts
    .map((s) => `${s.badge}: ${s.label}\n\n${s.script}`)
    .join("\n\n----------------------------------------\n\n");

  const safeFileSlug = (label: string) =>
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "script";

  if (!project || !project.analysis) {
    return (
      <div data-testid="workspace-generate" className="space-y-6 animate-reveal">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4569]">
            04 · Generate
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
            Upgrade Your Analyzed Script
          </h1>
        </div>

        <div className="rounded-[12px] border border-dashed border-white/15 bg-[#111113]/90 p-10 text-center space-y-4">
          <Sparkles className="mx-auto h-8 w-8 text-[#FF4569]" />
          <div className="space-y-1 max-w-md mx-auto">
            <p className="text-base font-semibold text-[#F5F5F5]">
              Run script analysis first
            </p>
            <p className="text-sm text-neutral-400">
              Complete Stages 01–03 inside Script Studio &amp; AI Robot Lab so Generate can rewrite and upgrade your exact weak spots into stronger scripts.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("script-studio")}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              Open Script Studio
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="workspace-generate" className="space-y-6 animate-reveal">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4569]">
            04 · Generate
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
            Upgraded Scripts Built From Your Analysis
          </h1>
          <p className="text-sm text-neutral-300">
            Targets weak spots from Stages 01–03 to rewrite stronger hooks, tighter pacing, vivid visual cues, and clearer CTAs in English, Tanglish, and Tamil.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={onGenerateAllLanguages}
          className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isGeneratingAll ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {isGeneratingAll ? "Generating All 3…" : "Generate All 3 Languages"}
        </button>
      </div>

      {/* Controls & Language Tabs */}
      <div className="rounded-[12px] border border-white/[0.08] bg-[#111113]/95 p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="gen-tone-select" className="block text-xs font-medium text-neutral-300">
              Upgrade Tone
            </label>
            <select
              id="gen-tone-select"
              disabled={busy}
              value={tone}
              onChange={(e) => onChangeTone(e.target.value as ContentTone)}
              className="w-full rounded-[7px] border border-white/12 bg-[#090909] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#FF1744] focus:outline-none disabled:opacity-60"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gen-niche-input" className="block text-xs font-medium text-neutral-300">
              Niche / Focus (optional)
            </label>
            <input
              id="gen-niche-input"
              type="text"
              maxLength={80}
              disabled={busy}
              value={niche}
              onChange={(e) => onChangeNiche(e.target.value)}
              placeholder="Tech, Fitness, Film…"
              className="w-full rounded-[7px] border border-white/12 bg-[#090909] px-3 py-2 text-xs text-[#F5F5F5] placeholder:text-neutral-500 focus:border-[#FF1744] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-neutral-300">
              Active Draft Baseline
            </span>
            <div className="rounded-[7px] border border-white/[0.08] bg-[#090909] px-3 py-2 font-mono text-xs text-neutral-300 flex items-center justify-between">
              <span className="truncate">{project.title}</span>
              <span className="text-[#FF4569] tabular-nums shrink-0 ml-2">
                Hook {project.analysis.hookScore}/100
              </span>
            </div>
          </div>
        </div>

        {/* Language Tabs */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
          {PIPELINE_LANGUAGES.map((lang) => {
            const active = selectedLang === lang;
            const hasResult = Boolean(project.multiLangScripts[lang]);
            const isRunningThis = generatingLanguage === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setSelectedLang(lang);
                  setSelectedScriptIdx(0);
                }}
                className={`flex items-center justify-between rounded-[8px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[#FF1744]/85 bg-[#FF1744]/12 text-[#F5F5F5]"
                    : "border-white/[0.08] bg-[#090909] text-neutral-300 hover:border-white/25"
                }`}
              >
                <span className="text-sm font-semibold">{lang}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                  {isRunningThis ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin text-[#FF4569]" />
                      Writing…
                    </>
                  ) : hasResult ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FF4569]" />
                      Ready
                    </>
                  ) : (
                    <span className="text-neutral-500">Not generated</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[8px] border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
          >
            <AlertTriangle className="h-4 w-4 text-red-300 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/[0.07]">
          <p className="text-xs text-neutral-400">
            Rewrites use your Stage 03 rubric weaknesses so every draft cuts fillers, sharpens 0–3s hooks, and strengthens CTAs.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateLanguage(selectedLang)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#FF1744]/50 bg-[#FF1744]/15 px-4 text-xs font-semibold text-[#F5F5F5] hover:bg-[#FF1744] disabled:opacity-50 cursor-pointer"
          >
            {generatingLanguage === selectedLang ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {activeContent ? `Regenerate ${selectedLang}` : `Upgrade Script in ${selectedLang}`}
          </button>
        </div>
      </div>

      {/* Results Area */}
      {activeContent ? (
        <div className="space-y-5">
          {/* Primary View Mode Switcher: Standalone Full Script vs Breakdown & Extras */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-2">
            <div
              role="tablist"
              aria-label="Generated script display view"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                data-testid="tab-full-script-only"
                aria-selected={displayMode === "full-script"}
                onClick={() => setDisplayMode("full-script")}
                className={`inline-flex h-9 items-center gap-2 rounded-[7px] px-4 text-xs font-semibold transition-colors cursor-pointer ${
                  displayMode === "full-script"
                    ? "bg-gradient-to-r from-[#FF1744] to-[#8B0000] text-white"
                    : "text-neutral-300 hover:bg-white/[0.05] hover:text-[#F5F5F5]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Full Script Only
              </button>
              <button
                type="button"
                role="tab"
                data-testid="tab-breakdown-extras"
                aria-selected={displayMode === "breakdown"}
                onClick={() => setDisplayMode("breakdown")}
                className={`inline-flex h-9 items-center gap-2 rounded-[7px] px-4 text-xs font-semibold transition-colors cursor-pointer ${
                  displayMode === "breakdown"
                    ? "bg-gradient-to-r from-[#FF1744] to-[#8B0000] text-white"
                    : "text-neutral-300 hover:bg-white/[0.05] hover:text-[#F5F5F5]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Comparison &amp; Extras
              </button>
            </div>

            {displayMode === "full-script" && standaloneScripts.length > 1 && (
              <button
                type="button"
                aria-pressed={showAllFullScripts}
                onClick={() => setShowAllFullScripts((prev) => !prev)}
                className="rounded-[7px] border border-white/14 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744] transition-colors cursor-pointer"
              >
                {showAllFullScripts ? "Single script view" : `Show all ${standaloneScripts.length} full scripts`}
              </button>
            )}
          </div>

          {displayMode === "full-script" && standaloneScripts.length > 0 ? (
            <section
              data-testid="standalone-full-script-panel"
              aria-label="Standalone full generated script"
              className="space-y-4"
            >
              {/* Variation Tabs when viewing a single full script */}
              {!showAllFullScripts && standaloneScripts.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Select full script version"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {standaloneScripts.map((item) => {
                    const active = item.idx === safeScriptIdx;
                    return (
                      <button
                        key={item.idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedScriptIdx(item.idx)}
                        className={`flex flex-col items-start gap-1 rounded-[8px] border px-4 py-3 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#FF1744]/85 bg-[#FF1744]/14 text-[#F5F5F5]"
                            : "border-white/[0.08] bg-[#090909] text-neutral-300 hover:border-white/25"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                          <span className={active ? "text-[#FF4569]" : "text-neutral-500"}>
                            {item.badge}
                          </span>
                          <span className="text-neutral-400 tabular-nums">
                            Hook {item.hookScore} · ~{item.seconds}s
                          </span>
                        </div>
                        <span className="font-display text-sm font-semibold text-[#F5F5F5] leading-snug">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {showAllFullScripts && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-white/[0.08] bg-[#111113]/90 px-4 py-3">
                  <p className="text-xs text-neutral-300">
                    Showing all {standaloneScripts.length} complete {selectedLang} scripts separately
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadScriptTxt(
                          `${safeFileSlug(project.title)}-${selectedLang.toLowerCase()}-all-scripts.txt`,
                          allFullScriptsText,
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744]/60 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download All .txt
                    </button>
                    <CopyButton text={allFullScriptsText} label="Copy all 3" />
                  </div>
                </div>
              )}

              {(showAllFullScripts ? standaloneScripts : activeFullScript ? [activeFullScript] : []).map(
                (item) => (
                  <article
                    key={item.idx}
                    className="rounded-[12px] border border-[#FF1744]/35 bg-[#0D0D0F] overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
                  >
                    <div className="flex flex-col gap-3 border-b border-white/[0.08] bg-[#111113] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-[4px] border border-[#FF1744]/40 bg-[#FF1744]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF4569]">
                            {item.badge} · {selectedLang}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                            {item.words} words · ~{item.seconds}s read · Hook {item.hookScore}/100
                          </span>
                        </div>
                        <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                          {item.label}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <CopyButton text={item.script} label="Copy Full Script" />
                        <button
                          type="button"
                          onClick={() =>
                            downloadScriptTxt(
                              `${safeFileSlug(project.title)}-${selectedLang.toLowerCase()}-${item.idx + 1}.txt`,
                              item.script,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744]/60 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          .txt
                        </button>
                        {!showAllFullScripts && (
                          <button
                            type="button"
                            onClick={() => setReaderOpen(true)}
                            aria-label="Open full-screen script reader"
                            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.04] px-2.5 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744]/60 cursor-pointer"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onApplyUpgradedScript(item.script)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#FF1744] px-3 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
                        >
                          <Bot className="h-3.5 w-3.5" />
                          Re-Analyze
                        </button>
                      </div>
                    </div>

                    <div className="px-6 py-7 sm:px-8 sm:py-8">
                      <p
                        data-testid={`full-script-body-${item.idx}`}
                        className="mx-auto max-w-[72ch] text-[16px] sm:text-[17px] leading-[1.85] text-[#F5F5F5] whitespace-pre-wrap select-text"
                      >
                        {item.script}
                      </p>
                    </div>
                  </article>
                ),
              )}
            </section>
          ) : (
            <div className="space-y-6">
              {/* Original vs Best Upgraded Side-by-Side Comparison */}
              {bestComparison && (
                <div
                  data-testid="upgrade-comparison-card"
                  className="rounded-[12px] border border-[#FF1744]/30 bg-gradient-to-br from-[#140B0D] via-[#111113] to-[#0D0D0F] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF4569]">
                        Verified Before vs After ({selectedLang})
                      </p>
                      <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                        Best Upgrade: {bestComparison.best.item.label}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => onApplyUpgradedScript(bestComparison.best.item.script)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[#FF1744] px-3.5 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      Use &amp; Re-Analyze in Lab
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-[8px] border border-white/[0.08] bg-[#090909]/80 p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                          Measured Hook Score
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold text-[#F5F5F5] tabular-nums">
                          {bestComparison.origHook} → {bestComparison.newHook}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-[5px] px-2 py-1 font-mono text-xs font-semibold tabular-nums ${
                          bestComparison.hookDelta > 0
                            ? "bg-[#1FA874]/18 text-[#4ADE80] border border-[#1FA874]/35"
                            : bestComparison.hookDelta < 0
                              ? "bg-[#F59E0B]/15 text-[#FBBF24] border border-[#F59E0B]/35"
                              : "bg-white/[0.06] text-neutral-300 border border-white/10"
                        }`}
                      >
                        {bestComparison.hookDelta > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
                        {bestComparison.hookDelta > 0
                          ? `+${bestComparison.hookDelta}`
                          : bestComparison.hookDelta}
                      </span>
                    </div>

                    <div className="rounded-[8px] border border-white/[0.08] bg-[#090909]/80 p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                          Avg Performance Factor
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold text-[#F5F5F5] tabular-nums">
                          {bestComparison.origAvg} → {bestComparison.newAvg}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-[5px] px-2 py-1 font-mono text-xs font-semibold tabular-nums ${
                          bestComparison.avgDelta > 0
                            ? "bg-[#1FA874]/18 text-[#4ADE80] border border-[#1FA874]/35"
                            : bestComparison.avgDelta < 0
                              ? "bg-[#F59E0B]/15 text-[#FBBF24] border border-[#F59E0B]/35"
                              : "bg-white/[0.06] text-neutral-300 border border-white/10"
                        }`}
                      >
                        {bestComparison.avgDelta > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
                        {bestComparison.avgDelta > 0
                          ? `+${bestComparison.avgDelta}`
                          : bestComparison.avgDelta}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-[8px] border border-white/[0.07] bg-[#090909]/70 p-3.5 space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        Original Draft
                      </p>
                      <p className="text-xs leading-[1.6] text-neutral-400 whitespace-pre-wrap">
                        {project.scriptText}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-[#FF1744]/28 bg-[#120A0C] p-3.5 space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF4569]">
                        Upgraded Draft ({bestComparison.best.item.label})
                      </p>
                      <p className="text-xs leading-[1.6] text-[#F5F5F5] whitespace-pre-wrap">
                        {bestComparison.best.item.script}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <ContentResults content={activeContent} />
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[12px] border border-dashed border-white/15 bg-[#111113]/70 p-8 text-center space-y-3">
          {generatingLanguage === selectedLang ? (
            <>
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#FF1744]" />
              <p className="text-sm font-medium text-[#F5F5F5]">
                Upgrading your script in {selectedLang}…
              </p>
              <p className="text-xs text-neutral-400">
                Building 3 stronger script cuts, follow-up ideas, hooks, timeline, caption, and hashtags.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-neutral-300">
                No upgraded {selectedLang} scripts generated yet for <strong className="text-[#F5F5F5]">{project.title}</strong>.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => onGenerateLanguage(selectedLang)}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate Upgraded {selectedLang} Scripts
              </button>
            </>
          )}
        </div>
      )}

      {/* Full-Screen Script Reader Modal */}
      {readerOpen &&
        activeFullScript &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full script reader"
            className="fixed inset-0 z-[100] flex flex-col bg-[#090909]"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0D0D0F] px-5 py-4 sm:px-8">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF4569]">
                  {activeFullScript.badge} · {selectedLang} · {activeFullScript.words} words (~{activeFullScript.seconds}s)
                </p>
                <h2 className="truncate font-display text-lg font-semibold text-[#F5F5F5]">
                  {activeFullScript.label}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <CopyButton text={activeFullScript.script} label="Copy Full Script" />
                <button
                  type="button"
                  onClick={() =>
                    downloadScriptTxt(
                      `${safeFileSlug(project.title)}-${selectedLang.toLowerCase()}-${activeFullScript.idx + 1}.txt`,
                      activeFullScript.script,
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744]/60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  .txt
                </button>
                <button
                  type="button"
                  aria-label="Close full-screen reader"
                  onClick={() => setReaderOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-white/15 text-neutral-300 hover:border-[#FF1744] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-10 sm:px-10 sm:py-14">
              <p className="mx-auto max-w-[70ch] text-[19px] sm:text-[22px] leading-[1.9] text-[#F5F5F5] whitespace-pre-wrap select-text">
                {activeFullScript.script}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
