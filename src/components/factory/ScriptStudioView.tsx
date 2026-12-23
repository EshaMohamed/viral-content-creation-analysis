import { useMemo } from "react";
import { Activity, Play, Sparkles } from "lucide-react";
import { analyzeScriptRealTime } from "../../../shared/realTimeScoreEngine.ts";
import { HookScorePieChart } from "../HookScorePieChart.tsx";
import { PerformancePieChart } from "../PerformancePieChart.tsx";
import type { FactoryProductionMode } from "../../types/factory.ts";
import type { ContentTone } from "../../types/viraliq.ts";
import {
  MODE_DEFINITIONS,
  VISUAL_STYLE_OPTIONS,
} from "../../utils/factoryPipeline.ts";
import { MAX_REEL_TEXT_LEN, MIN_REEL_TEXT_LEN } from "../../utils/textValidation.ts";

const TONE_OPTIONS: ContentTone[] = [
  "Conversational",
  "Bold",
  "Educational",
  "Storytelling",
];

const SAMPLE_SCRIPTS: Array<{ label: string; script: string }> = [
  {
    label: "3D AI Factory Promo",
    script:
      "Scene 1 (0–3s): A cinematic camera flies into a futuristic AI factory. Glowing crimson lights activate as three robotic workers wake up. Scene 2 (3–7s): One robot scans video scripts, another coordinates meaning across a glowing hexagonal hub, and the third structures the story arc. Scene 3 (7–10s): All tasks finish and a floating screen reveals the polished insight report. Voiceover: One script. Three AI workers. Complete video clarity.",
  },
  {
    label: "Tanglish Creator Hook",
    script:
      "Daily gym poyum weight kuraiyala na indha 3 morning diet mistakes-a immediate-a stop pannunga. First one: empty stomach coffee. Second: protein skip panradhu. Third: proper sleep illama workout panradhu. Save this reel for your next week routine!",
  },
  {
    label: "SaaS Product Launch",
    script:
      "Creators waste 4 hours every week turning rough ideas into shoot-ready Reels. Watch how our AI director reads a single paragraph, scores its hook strength, and breaks down tone, audience, and pacing in under 30 seconds.",
  },
];

interface ScriptStudioViewProps {
  scriptText: string;
  mode: FactoryProductionMode;
  visualStyle: string;
  tone: ContentTone;
  niche: string;
  error: string | null;
  isRunning: boolean;
  onChangeScript: (val: string) => void;
  onChangeMode: (val: FactoryProductionMode) => void;
  onChangeVisualStyle: (val: string) => void;
  onChangeTone: (val: ContentTone) => void;
  onChangeNiche: (val: string) => void;
  onLaunch: () => void;
}

export function ScriptStudioView({
  scriptText,
  mode,
  visualStyle,
  tone,
  niche,
  error,
  isRunning,
  onChangeScript,
  onChangeMode,
  onChangeVisualStyle,
  onChangeTone,
  onChangeNiche,
  onLaunch,
}: ScriptStudioViewProps) {
  const canLaunch = scriptText.trim().length >= MIN_REEL_TEXT_LEN && !isRunning;
  const liveAnalysis = useMemo(() => analyzeScriptRealTime(scriptText), [scriptText]);

  return (
    <div data-testid="workspace-script-studio" className="space-y-6 animate-reveal">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4569]">
            02 · Script Studio
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
            Write or paste your video script
          </h1>
          <p className="text-sm text-neutral-300">
            Scores update live from your exact words as you type — then launch the 3D AI Robot Lab for deep evidence-based analysis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_SCRIPTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={isRunning}
              onClick={() => onChangeScript(sample.script)}
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#FF1744]/60 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="h-3 w-3 text-[#FF4569]" />
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Script Input */}
      <div className="rounded-[12px] border border-white/[0.09] bg-[#111113]/95 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="factory-script-input" className="text-sm font-medium text-neutral-200">
            Script / Story Concept (English, Tanglish, or Tamil)
          </label>
          <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
            {scriptText.length}/{MAX_REEL_TEXT_LEN}
          </span>
        </div>

        <textarea
          id="factory-script-input"
          rows={6}
          maxLength={MAX_REEL_TEXT_LEN}
          disabled={isRunning}
          value={scriptText}
          onChange={(e) => onChangeScript(e.target.value)}
          placeholder="Paste your script, story outline, voiceover draft, or reel idea here…"
          className="w-full resize-y rounded-[8px] border border-white/[0.12] bg-[#090909] px-4 py-3 text-[15px] leading-[1.6] text-[#F5F5F5] placeholder:text-neutral-500 focus:border-[#FF1744] focus:outline-none disabled:opacity-60"
        />

        {error && (
          <p
            role="alert"
            className="rounded-[7px] border border-red-400/35 bg-red-500/10 px-3.5 py-2 text-xs text-red-200"
          >
            {error}
          </p>
        )}

        {/* Controls Grid (Visual Style, Tone, Niche) */}
        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="factory-style-select" className="block text-xs font-medium text-neutral-300">
              Visual Style
            </label>
            <select
              id="factory-style-select"
              value={visualStyle}
              onChange={(e) => onChangeVisualStyle(e.target.value)}
              className="w-full rounded-[7px] border border-white/12 bg-[#090909] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#FF1744] focus:outline-none"
            >
              {VISUAL_STYLE_OPTIONS.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="factory-tone-select" className="block text-xs font-medium text-neutral-300">
              Tone
            </label>
            <select
              id="factory-tone-select"
              value={tone}
              onChange={(e) => onChangeTone(e.target.value as ContentTone)}
              className="w-full rounded-[7px] border border-white/12 bg-[#090909] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#FF1744] focus:outline-none"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="factory-niche-input" className="block text-xs font-medium text-neutral-300">
              Niche (optional)
            </label>
            <input
              id="factory-niche-input"
              type="text"
              maxLength={80}
              value={niche}
              onChange={(e) => onChangeNiche(e.target.value)}
              placeholder="Tech, Fitness, Film…"
              className="w-full rounded-[7px] border border-white/12 bg-[#090909] px-3 py-2 text-xs text-[#F5F5F5] placeholder:text-neutral-500 focus:border-[#FF1744] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Live Real-Time Analysis Telemetry & Rubric Preview */}
      <div
        data-testid="realtime-script-analyzer"
        className="rounded-[12px] border border-[#FF1744]/22 bg-[#111113]/95 p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#FF1744]" />
            <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
              Real-Time Script Analyzer
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#FF4569]">
            {liveAnalysis.isReady ? "Live deterministic scoring · Instant" : "Waiting for script"}
          </span>
        </div>

        {/* Measured Telemetry Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Words", value: String(liveAnalysis.telemetry.wordCount) },
            { label: "Est. Time", value: `${liveAnalysis.telemetry.estimatedDurationSec}s` },
            { label: "Beats", value: String(liveAnalysis.telemetry.sentenceCount) },
            { label: "Visual Cues", value: String(liveAnalysis.telemetry.visualCueCount) },
            { label: "Hook Words", value: String(liveAnalysis.telemetry.openingWordCount) },
            { label: "Language", value: liveAnalysis.telemetry.detectedLanguageHint },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[8px] border border-white/[0.07] bg-[#090909] px-3 py-2.5"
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

        {liveAnalysis.isReady ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Live Hook Strength Score + 4-part Rubric */}
            <div className="rounded-[10px] border border-white/[0.08] bg-[#0B0B0D] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                  Live Hook Strength Score
                </h3>
                <span className="font-mono text-[11px] text-[#FF4569]">
                  {liveAnalysis.telemetry.hookPattern}
                </span>
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <HookScorePieChart score={liveAnalysis.hookScore} />
                <div className="w-full flex-1 space-y-2.5">
                  {liveAnalysis.hookBreakdown.map((item) => {
                    const pct = Math.round((item.score / item.maxScore) * 100);
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-neutral-200">{item.label}</span>
                          <span className="font-mono text-neutral-300 tabular-nums">
                            {item.score}/{item.maxScore}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8B0000] to-[#FF1744] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-neutral-400">{item.reason}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {liveAnalysis.telemetry.psychTriggers.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {liveAnalysis.telemetry.psychTriggers.map((trigger) => (
                    <span
                      key={trigger}
                      className="rounded-[5px] border border-[#FF1744]/25 bg-[#FF1744]/10 px-2 py-0.5 font-mono text-[10px] text-[#F5F5F5]"
                    >
                      {trigger}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Live Performance Factor Breakdown */}
            <div className="rounded-[10px] border border-white/[0.08] bg-[#0B0B0D] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#F5F5F5]">
                  Live Performance Factor Breakdown
                </h3>
                <span className="font-mono text-[11px] text-neutral-400">
                  Measured signals
                </span>
              </div>

              <PerformancePieChart scores={liveAnalysis.performanceScores} />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {liveAnalysis.factorDetails.map((detail) => (
                  <div
                    key={detail.key}
                    className="rounded-[7px] border border-white/[0.06] bg-[#111113] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5F5F5]">
                        {detail.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#FF4569] tabular-nums">
                        {detail.score}/100
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-neutral-400">{detail.evidence}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-neutral-400">
            {liveAnalysis.summaryNote} Try clicking one of the sample scripts above to watch every metric and rubric score compute live.
          </p>
        )}
      </div>

      {/* Mode Selection Row */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {MODE_DEFINITIONS.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeMode(m.id)}
              className={`rounded-[10px] border p-4 text-left transition-colors cursor-pointer ${
                active
                  ? "border-[#FF1744]/85 bg-[#FF1744]/10"
                  : "border-white/[0.08] bg-[#111113]/80 hover:border-white/25"
              }`}
            >
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF4569]">
                {m.badge}
              </span>
              <h3 className="mt-1 font-display text-sm font-semibold text-[#F5F5F5]">
                {m.name}
              </h3>
              <p className="mt-1 text-xs leading-[1.5] text-neutral-300">{m.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Launch Action Bar */}
      <div className="flex flex-col gap-3 rounded-[10px] border border-[#FF1744]/28 bg-[#140C0E] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#F5F5F5]">
            Ready to launch the 3-stage AI analysis workflow
          </p>
          <p className="text-xs text-neutral-300">
            The 3D AI robot will verify your live metrics with Gemini evidence-based rubric grading (Stages 01–03).
          </p>
        </div>

        <button
          type="button"
          disabled={!canLaunch}
          onClick={onLaunch}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-6 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-4 w-4" />
          {isRunning ? "Robot Running…" : "Launch AI Robot Lab"}
        </button>
      </div>
    </div>
  );
}
