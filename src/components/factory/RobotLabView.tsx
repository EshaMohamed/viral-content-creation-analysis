import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import WorkspaceScene, { type RobotExpression } from "../WorkspaceScene.tsx";
import type { StudioScoreValues, WorkspaceActivity } from "../workspace3d/activityState.ts";
import { HookScorePieChart } from "../HookScorePieChart.tsx";
import { PerformancePieChart } from "../PerformancePieChart.tsx";
import type {
  AnalysisStageId,
  FactoryProductionMode,
  FactoryProject,
  StageRunStatus,
  WorkspaceId,
} from "../../types/factory.ts";
import { FACTORY_STAGES } from "../../utils/factoryPipeline.ts";

interface RobotLabViewProps {
  project: FactoryProject | null;
  scriptText: string;
  mode: FactoryProductionMode;
  activeStage: AnalysisStageId | null;
  stageStatuses: Record<AnalysisStageId, StageRunStatus>;
  stageProgress: number;
  pipelineState: "idle" | "running" | "waiting" | "success" | "error";
  activity: WorkspaceActivity;
  robotExpression: RobotExpression;
  statusMessage: string;
  error: string | null;
  scoreValues: StudioScoreValues | null;
  highQuality3d: boolean;
  onRetry: () => void;
  onConfirmSemiAuto: () => void;
  onNavigate: (workspace: WorkspaceId) => void;
}

export function RobotLabView({
  project,
  scriptText,
  mode,
  activeStage,
  stageStatuses,
  stageProgress,
  pipelineState,
  activity,
  robotExpression,
  statusMessage,
  error,
  scoreValues,
  highQuality3d,
  onRetry,
  onConfirmSemiAuto,
  onNavigate,
}: RobotLabViewProps) {
  const currentDef =
    activeStage !== null ? FACTORY_STAGES.find((s) => s.id === activeStage) : null;
  const understanding = project?.understanding ?? null;
  const analysis = project?.analysis ?? null;

  return (
    <div data-testid="workspace-robot-lab" className="space-y-6 animate-reveal">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4569]">
            03 · AI Robot Lab
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
            Live 3D AI Script Analysis Stage
          </h1>
          <p className="text-sm text-neutral-300">
            Watch the 3D AI workers receive your script, read it on the virtual workstation monitor, and deliver evidence-based scoring across Stages 01–03.
          </p>
        </div>

        <span className="rounded-[6px] border border-[#FF1744]/32 bg-[#FF1744]/10 px-3 py-1.5 font-mono text-xs text-[#F5F5F5] uppercase">
          {mode === "autonomous"
            ? "Mode A · Autonomous"
            : mode === "manual"
              ? "Mode B · Manual"
              : "Mode C · Semi-Auto"}
        </span>
      </div>

      {/* Main 3D Stage */}
      <div className="overflow-hidden rounded-[12px] border border-white/10 bg-[#090909] shadow-xl">
        <WorkspaceScene
          heightClassName="h-[46vh] min-h-[340px] sm:h-[52vh] max-h-[540px]"
          activity={activity}
          statusMessage={statusMessage}
          scoreValues={scoreValues}
          autoFocusActivity={pipelineState === "running"}
          scriptText={scriptText}
          stageCode={
            currentDef?.code ??
            (pipelineState === "success"
              ? "COMPLETE"
              : pipelineState === "error"
                ? "ERROR"
                : "STANDBY")
          }
          stageLabel={currentDef?.label ?? statusMessage}
          stageProgress={stageProgress}
          robotExpression={robotExpression}
          sceneCount={0}
          highQuality={highQuality3d}
        />
      </div>

      {/* Error / Approval / Success Banners */}
      {pipelineState === "error" && error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[10px] border border-red-400/40 bg-red-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-red-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-100">Analysis interrupted</p>
              <p className="text-xs text-red-200/90">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("script-studio")}
              className="rounded-[7px] border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F5F5F5] hover:border-white/30 cursor-pointer"
            >
              Edit Script
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-[7px] bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-400 cursor-pointer"
            >
              Retry Analysis
            </button>
          </div>
        </div>
      )}

      {pipelineState === "waiting" && mode === "semi-auto" && (
        <div className="flex flex-col gap-4 rounded-[10px] border border-[#FF1744]/45 bg-[#FF1744]/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-[#FF4569] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#F5F5F5]">
                Mode C Approval Gate — Stage 03 Complete
              </p>
              <p className="text-xs text-neutral-200">
                Review the evidence-grounded AI understanding report below and confirm to finalize.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("script-studio")}
              className="rounded-[7px] border border-white/20 px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744] cursor-pointer"
            >
              Edit Script
            </button>
            <button
              type="button"
              onClick={onConfirmSemiAuto}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#FF1744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
            >
              Confirm Report
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {pipelineState === "success" && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-[#FF1744]/35 bg-[#FF1744]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#FF4569] shrink-0" />
            <p className="text-sm text-[#F5F5F5]">
              All 3 stages complete · Ready to upgrade your script in Generate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("script-studio")}
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#FF1744] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Script Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate("generate")}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#FF1744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Upgrade in Generate →
            </button>
          </div>
        </div>
      )}

      {/* 3-Stage AI Analysis Pipeline Tracker (ONLY Stages 01–03) */}
      <div className="rounded-[12px] border border-white/[0.08] bg-[#111113]/90 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
            3-Stage AI Analysis Pipeline
          </h2>
          <span className="font-mono text-xs text-[#FF4569] tabular-nums">
            {Math.round(stageProgress)}% complete
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {FACTORY_STAGES.map((stage) => {
            const st = stageStatuses[stage.id];
            return (
              <div
                key={stage.id}
                data-stage-id={stage.id}
                data-stage-status={st}
                className={`rounded-[9px] border p-4 transition-colors ${
                  st === "active"
                    ? "border-[#FF1744]/75 bg-[#FF1744]/12"
                    : st === "done"
                      ? "border-[#FF1744]/35 bg-[#8B0000]/16"
                      : st === "error"
                        ? "border-red-400/50 bg-red-500/10"
                        : "border-white/[0.07] bg-[#141214]/90"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    {stage.code}
                  </span>
                  {st === "active" && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF4569]" />}
                  {st === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-[#FF4569]" />}
                  {st === "error" && <AlertTriangle className="h-3.5 w-3.5 text-red-300" />}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#F5F5F5]">{stage.label}</p>
                <p className="mt-1 text-xs leading-[1.5] text-neutral-400">
                  {stage.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Evidence-Grounded AI Understanding & Verified Real-Time Scoring */}
      {(analysis || understanding) && (
        <div className="space-y-5 animate-reveal">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF1744]" />
              <h2 className="font-display text-xl font-semibold text-[#F5F5F5]">
                AI Understanding &amp; Verified Script Breakdown
              </h2>
            </div>
            {analysis?.scoringMode && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#FF4569]">
                <Activity className="h-3.5 w-3.5" />
                55% AI Rubric + 45% Measured Script Metrics
              </span>
            )}
          </div>

          {/* Measured Script Telemetry Summary */}
          {analysis?.telemetry && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Words", value: String(analysis.telemetry.wordCount) },
                { label: "Est. Time", value: `${analysis.telemetry.estimatedDurationSec}s` },
                { label: "Beats", value: String(analysis.telemetry.sentenceCount) },
                { label: "Visual Cues", value: String(analysis.telemetry.visualCueCount) },
                { label: "Opening", value: `${analysis.telemetry.openingWordCount}w (~${analysis.telemetry.openingSecondsEst}s)` },
                { label: "CTA", value: analysis.telemetry.ctaPresent ? "Detected" : "Missing" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[8px] border border-white/[0.08] bg-[#111113] px-3 py-2.5"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#F5F5F5] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {understanding && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1.5 md:col-span-2 lg:col-span-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF4569]">
                  Core Meaning
                </p>
                <p className="text-sm leading-[1.6] text-[#F5F5F5]">
                  {understanding.meaning}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Content Type &amp; Approach
                </p>
                <p className="text-sm text-[#F5F5F5] leading-[1.5]">
                  {analysis?.contentType ?? "Video Script"}
                  {analysis?.contentApproach ? ` · ${analysis.contentApproach}` : ""}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Tone &amp; Language
                </p>
                <p className="text-sm text-[#F5F5F5]">
                  {understanding.tone} · {understanding.detectedLanguage}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Target Audience
                </p>
                <p className="text-sm text-[#F5F5F5] leading-[1.5]">
                  {understanding.targetAudience}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Characters
                </p>
                <p className="text-sm text-[#F5F5F5]">
                  {understanding.characters.length > 0
                    ? understanding.characters.join(", ")
                    : "Narrator"}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Story Structure
                </p>
                <p className="text-sm text-[#F5F5F5] leading-[1.5]">
                  {understanding.storytellingStructure}
                </p>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Pacing Summary
                </p>
                <p className="text-sm text-[#F5F5F5] leading-[1.5]">
                  {understanding.pacingSummary}
                </p>
              </div>
            </div>
          )}

          {analysis && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Hook Strength Score + Exact Rubric Proof */}
              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                    Hook Strength Score
                  </h3>
                  {analysis.hookPattern && (
                    <span className="font-mono text-[11px] text-[#FF4569]">
                      {analysis.hookPattern}
                    </span>
                  )}
                </div>

                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                  <HookScorePieChart score={analysis.hookScore} />
                  <div className="space-y-2 text-sm leading-[1.6] text-neutral-300">
                    <p>{analysis.hookAnalysis}</p>
                    <p className="text-xs text-neutral-400">{analysis.summary}</p>
                  </div>
                </div>

                {analysis.psychTriggers && analysis.psychTriggers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.psychTriggers.map((trigger) => (
                      <span
                        key={trigger}
                        className="rounded-[5px] border border-[#FF1744]/25 bg-[#FF1744]/10 px-2 py-0.5 font-mono text-[10px] text-[#F5F5F5]"
                      >
                        {trigger}
                      </span>
                    ))}
                  </div>
                )}

                {analysis.hookBreakdown && analysis.hookBreakdown.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      Exact 100-Point Hook Rubric (Sum = {analysis.hookScore}/100)
                    </p>
                    {analysis.hookBreakdown.map((item) => {
                      const pct = Math.round((item.score / item.maxScore) * 100);
                      return (
                        <div
                          key={item.id}
                          className="rounded-[8px] border border-white/[0.06] bg-[#090909]/80 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#F5F5F5]">{item.label}</span>
                            <span className="font-mono text-[#FF4569] tabular-nums">
                              {item.score}/{item.maxScore}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#8B0000] to-[#FF1744]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {item.evidence && (
                            <p className="font-mono text-[10px] text-neutral-400">
                              Evidence: “{item.evidence}”
                            </p>
                          )}
                          <p className="text-[11px] leading-[1.45] text-neutral-300">
                            {item.reason}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Performance Factor Breakdown + Evidence Cards */}
              <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                    Performance Factor Breakdown
                  </h3>
                  <span className="font-mono text-[11px] text-neutral-400">
                    Evidence-backed
                  </span>
                </div>

                <PerformancePieChart scores={analysis.performanceScores} />

                {analysis.factorDetails && analysis.factorDetails.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                    {analysis.factorDetails.map((detail) => (
                      <div
                        key={detail.key}
                        className="rounded-[8px] border border-white/[0.06] bg-[#090909]/80 p-3 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F5F5F5]">
                            {detail.label}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#FF4569]">
                            {detail.score}/100
                            <span className="ml-2 text-[10px] text-neutral-500">
                              (measured {detail.measuredScore})
                            </span>
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-neutral-400">
                          Evidence: “{detail.evidence}”
                        </p>
                        <p className="text-[11px] text-neutral-300">
                          <span className="font-medium text-[#F5F5F5]">Strength:</span>{" "}
                          {detail.strength}
                        </p>
                        <p className="text-[11px] text-neutral-300">
                          <span className="font-medium text-[#FF4569]">Fix:</span>{" "}
                          {detail.improvement}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {analysis && analysis.performanceFactors.length > 0 && (
            <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                Key Optimization Signals
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {analysis.performanceFactors.map((factor, idx) => (
                  <li
                    key={idx}
                    className="rounded-[7px] border border-white/[0.06] bg-[#090909]/80 px-3.5 py-2.5 text-xs leading-[1.5] text-neutral-300"
                  >
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
