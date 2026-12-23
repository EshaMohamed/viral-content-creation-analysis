import { useState } from "react";
import {
  countWords,
  estimateSpeakSeconds,
  formatScriptIntoBeats,
  type ScriptBeat,
} from "../utils/scriptFormatter.ts";
import { CopyButton } from "./CopyButton.tsx";

interface FormattedScriptCardProps {
  indexLabel: string;
  title: string;
  subtitle?: string;
  script: string;
  whatImproved?: string[];
}

function getBeatAccent(kind: ScriptBeat["kind"]): {
  border: string;
  badgeText: string;
  badgeBg: string;
} {
  switch (kind) {
    case "hook":
      return {
        border: "border-l-[#1FA874]",
        badgeText: "text-[#FF4569]",
        badgeBg: "bg-[#1FA874]/12 border-[#FF1744]/30",
      };
    case "cta":
      return {
        border: "border-l-[#F5B942]",
        badgeText: "text-[#F5B942]",
        badgeBg: "bg-[#F5B942]/12 border-[#F5B942]/30",
      };
    case "point":
      return {
        border: "border-l-[#38BDF8]",
        badgeText: "text-[#38BDF8]",
        badgeBg: "bg-[#38BDF8]/12 border-[#38BDF8]/30",
      };
    default:
      return {
        border: "border-l-[#A78BFA]",
        badgeText: "text-[#C4B5FD]",
        badgeBg: "bg-[#A78BFA]/12 border-[#A78BFA]/30",
      };
  }
}

export function FormattedScriptCard({
  indexLabel,
  title,
  subtitle,
  script,
  whatImproved = [],
}: FormattedScriptCardProps) {
  const [viewMode, setViewMode] = useState<"beats" | "full">("beats");

  const beats = formatScriptIntoBeats(script);
  const wordCount = countWords(script);
  const readSeconds = estimateSpeakSeconds(wordCount);

  return (
    <article className="rounded-[6px] border border-[#FF1744]/35 bg-[#111113]/95 backdrop-blur-[8px] overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] bg-[#0D0D0F]/90 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[4px] border border-[#FF1744]/40 bg-[#FF1744]/20 px-2 py-0.5 font-mono text-[11px] font-medium text-[#FF4569] tabular-nums">
              {indexLabel}
            </span>
            <h4 className="font-display text-lg font-semibold text-[#F5F5F5]">
              {title}
            </h4>
          </div>
          {subtitle && (
            <p className="text-[13px] leading-[1.45] text-[#9CA3AF]">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center rounded-[4px] border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[#D1D5DB] tabular-nums">
            ~{readSeconds}s · {wordCount} words
          </span>

          <div
            role="group"
            aria-label="Script display mode"
            className="inline-flex rounded-[6px] border border-white/[0.12] bg-[#090909] p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "beats"}
              onClick={() => setViewMode("beats")}
              className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                viewMode === "beats"
                  ? "bg-[#FF1744] text-[#FFFFFF]"
                  : "text-[#9CA3AF] hover:text-[#F5F5F5]"
              }`}
            >
              Beat view
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "full"}
              onClick={() => setViewMode("full")}
              className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                viewMode === "full"
                  ? "bg-[#FF1744] text-[#FFFFFF]"
                  : "text-[#9CA3AF] hover:text-[#F5F5F5]"
              }`}
            >
              Full text
            </button>
          </div>

          <CopyButton text={script} label="Copy script" />
        </div>
      </div>

      {/* Script Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {viewMode === "beats" ? (
          <div className="space-y-3" data-testid="script-beat-list">
            {beats.map((beat, idx) => {
              const accent = getBeatAccent(beat.kind);
              return (
                <div
                  key={idx}
                  className={`rounded-[6px] border border-white/[0.08] border-l-[3px] ${accent.border} bg-[#090909]/70 px-4 py-3.5 transition-colors hover:border-white/[0.14]`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${accent.badgeBg} ${accent.badgeText}`}
                    >
                      {beat.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#9CA3AF] tabular-nums">
                      ~{estimateSpeakSeconds(countWords(beat.text))}s
                    </span>
                  </div>
                  <p className="text-[15px] leading-[1.65] text-[#F5F5F5]">
                    {beat.text}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[6px] border border-white/[0.08] bg-[#090909]/70 p-5">
            <p className="max-w-[68ch] text-[15px] leading-[1.75] text-[#F5F5F5] whitespace-pre-line">
              {script}
            </p>
          </div>
        )}

        {/* What Improved Summary */}
        {whatImproved.length > 0 && (
          <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#9CA3AF]">
              What improved
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {whatImproved.map((note, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-[6px] border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[13px] leading-[1.45] text-[#E5E7EB]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 font-mono text-[12px] font-bold text-[#FF4569] shrink-0"
                  >
                    ✓
                  </span>
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
