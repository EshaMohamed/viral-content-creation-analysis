import { useState } from "react";
import type { ContentGenerationResult } from "../types/viraliq.ts";
import { countWords, estimateSpeakSeconds } from "../utils/scriptFormatter.ts";
import { CopyButton } from "./CopyButton.tsx";
import { FormattedScriptCard } from "./FormattedScriptCard.tsx";

interface ContentResultsProps {
  content: ContentGenerationResult;
}

export function ContentResults({ content }: ContentResultsProps) {
  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [showAllScripts, setShowAllScripts] = useState(false);

  const scriptCopyText = content.scriptTimeline
    .map(
      (row) =>
        `${row.time}\nVisual: ${row.visual}\nVoiceover: ${row.voiceover}\nOn-screen text: ${row.onScreenText}`,
    )
    .join("\n\n");

  const hashtagsText = content.hashtags.join(" ");

  const updatedScripts = content.updatedScripts ?? [];
  const hasUpdatedScripts = updatedScripts.length > 0;
  const safeSelectedIdx =
    selectedScriptIdx < updatedScripts.length ? selectedScriptIdx : 0;

  const allCopyText = [
    ...(hasUpdatedScripts
      ? updatedScripts.flatMap((item, idx) => [
          `UPDATED SCRIPT 0${idx + 1}: ${item.label.toUpperCase()}`,
          `Focus: ${item.focus}`,
          item.script,
          ...(item.whatImproved.length > 0
            ? ["What improved:", ...item.whatImproved.map((c) => `- ${c}`)]
            : []),
          "",
        ])
      : content.improvedScript
        ? [
            "IMPROVED SCRIPT",
            content.improvedScript.rewritten,
            "",
            ...(content.improvedScript.whatChanged.length > 0
              ? [
                  "WHAT CHANGED",
                  ...content.improvedScript.whatChanged.map((c) => `- ${c}`),
                  "",
                ]
              : []),
          ]
        : []),
    "IDEAS",
    ...content.ideas.map((idea, i) => `${i + 1}. ${idea.title} — ${idea.angle}`),
    "",
    "HOOKS",
    ...content.hooks.map((hook, i) => `${i + 1}. ${hook}`),
    "",
    "SCRIPT TIMELINE",
    scriptCopyText,
    "",
    "CAPTION",
    content.caption,
    "",
    "HASHTAGS",
    hashtagsText,
  ].join("\n");

  return (
    <div className="animate-reveal space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-white/[0.08] bg-[#111113]/90 backdrop-blur-[8px] px-4 py-3">
        <p className="text-[13px] text-neutral-400">
          {hasUpdatedScripts
            ? `${updatedScripts.length} updated scripts · `
            : content.improvedScript
              ? "Improved script · "
              : ""}
          2 ideas · 3 hooks · timeline script · caption &amp; hashtags
        </p>
        <CopyButton text={allCopyText} label="Copy all" />
      </div>

      {/* 3 Updated Script Versions — Tabbed Selector + Scannable Beat Cards */}
      {hasUpdatedScripts ? (
        <section aria-label="Updated scripts" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
                3 Updated Scripts
              </h3>
              <p className="text-[13px] text-neutral-400">
                Formatted into Hook, Points, and Call to Action for easy reading
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAllScripts((prev) => !prev)}
              aria-pressed={showAllScripts}
              className="rounded-[6px] border border-white/[0.14] bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-[#F5F5F5] transition-colors hover:border-[#FF1744] hover:text-[#F5F5F5] cursor-pointer"
            >
              {showAllScripts ? "Tabbed view" : "Show all 3"}
            </button>
          </div>

          {!showAllScripts && (
            <div
              role="tablist"
              aria-label="Choose updated script variation"
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {updatedScripts.map((item, idx) => {
                const isActive = idx === safeSelectedIdx;
                const words = countWords(item.script);
                const secs = estimateSpeakSeconds(words);
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedScriptIdx(idx)}
                    className={`flex flex-col items-start gap-1 rounded-[6px] border px-4 py-3 text-left transition-colors cursor-pointer ${
                      isActive
                        ? "border-[#FF1744] bg-[#FF1744]/18"
                        : "border-white/[0.10] bg-[#090909]/80 hover:border-white/25"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-medium tabular-nums ${
                          isActive ? "text-[#FF4569]" : "text-[#9CA3AF]"
                        }`}
                      >
                        Script 0{idx + 1}
                      </span>
                      <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                        ~{secs}s
                      </span>
                    </div>
                    <span className="font-display text-[15px] font-semibold text-[#F5F5F5] leading-snug">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-4">
            {showAllScripts ? (
              updatedScripts.map((item, idx) => (
                <FormattedScriptCard
                  key={idx}
                  indexLabel={`Script 0${idx + 1}`}
                  title={item.label}
                  subtitle={item.focus}
                  script={item.script}
                  whatImproved={item.whatImproved}
                />
              ))
            ) : (
              <FormattedScriptCard
                key={safeSelectedIdx}
                indexLabel={`Script 0${safeSelectedIdx + 1}`}
                title={updatedScripts[safeSelectedIdx].label}
                subtitle={updatedScripts[safeSelectedIdx].focus}
                script={updatedScripts[safeSelectedIdx].script}
                whatImproved={updatedScripts[safeSelectedIdx].whatImproved}
              />
            )}
          </div>
        </section>
      ) : (
        content.improvedScript && (
          <FormattedScriptCard
            indexLabel="Upgraded Draft"
            title="Improved Script"
            script={content.improvedScript.rewritten}
            whatImproved={content.improvedScript.whatChanged}
          />
        )
      )}

      {/* 2 Idea Cards: title + one-line angle */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {content.ideas.map((idea, index) => (
          <article
            key={index}
            className="rounded-[6px] border border-white/[0.08] bg-[#111113]/92 backdrop-blur-[8px] p-6 space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[13px] text-[#9CA3AF] tabular-nums">
                Idea 0{index + 1}
              </span>
              <CopyButton text={`${idea.title}\n${idea.angle}`} label="Copy" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
              {idea.title}
            </h3>
            <p className="text-[15px] leading-[1.6] text-[#E5E7EB]">{idea.angle}</p>
          </article>
        ))}
      </div>

      {/* 3 Hooks as Numbered Rows with Copy Button */}
      <article className="rounded-[6px] border border-white/[0.08] bg-[#111113]/92 backdrop-blur-[8px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
            Hooks
          </h3>
          <CopyButton
            text={content.hooks.map((hook, i) => `${i + 1}. ${hook}`).join("\n")}
            label="Copy all"
          />
        </div>
        <ol className="divide-y divide-white/[0.08]">
          {content.hooks.map((hook, index) => (
            <li
              key={index}
              className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <span className="font-mono text-[13px] text-[#FF4569] tabular-nums shrink-0 pt-0.5">
                  0{index + 1}
                </span>
                <p className="text-[15px] leading-[1.6] text-[#F5F5F5]">{hook}</p>
              </div>
              <CopyButton text={hook} />
            </li>
          ))}
        </ol>
      </article>

      {/* Script as Neat Visual Storyboard Timeline */}
      <article className="rounded-[6px] border border-white/[0.08] bg-[#111113]/92 backdrop-blur-[8px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
              Script timeline
            </h3>
            <p className="text-[13px] text-[#9CA3AF]">
              Shot-by-shot guide: what to say, what to show, and on-screen text
            </p>
          </div>
          <CopyButton text={scriptCopyText} label="Copy timeline" />
        </div>

        <ol className="space-y-4">
          {content.scriptTimeline.map((row, idx) => {
            const isLast = idx === content.scriptTimeline.length - 1;
            const beatCopy = `${row.time}\nVoiceover: ${row.voiceover}\nVisual: ${row.visual}\nOn-screen text: ${row.onScreenText}`;
            return (
              <li key={idx} className="relative flex flex-col gap-2 sm:flex-row sm:gap-4">
                {/* Timecode Rail (top pill on mobile, vertical rail on desktop) */}
                <div className="flex items-center sm:flex-col sm:items-center shrink-0 sm:w-[100px]">
                  <span className="inline-flex items-center justify-center rounded-[4px] border border-[#FF1744]/35 bg-[#FF1744]/15 px-2.5 py-1 font-mono text-[11px] sm:w-full sm:px-2 sm:text-[12px] font-medium text-[#FF4569] tabular-nums whitespace-nowrap">
                    {row.time}
                  </span>
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="hidden sm:block mt-2 flex-1 w-px bg-white/[0.12]"
                    />
                  )}
                </div>

                {/* Beat Storyboard Card */}
                <div className="min-w-0 flex-1 rounded-[6px] border border-white/[0.08] bg-[#090909]/65 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF4569]">
                        Voiceover · Say
                      </p>
                      <p className="text-[15px] leading-[1.6] text-[#F5F5F5]">
                        {row.voiceover}
                      </p>
                    </div>
                    <CopyButton text={beatCopy} label="Copy" />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 border-t border-white/[0.07] pt-3 sm:grid-cols-2">
                    <div className="rounded-[6px] border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                        Visual · Show
                      </p>
                      <p className="text-[13px] leading-[1.5] text-[#D1D5DB]">
                        {row.visual}
                      </p>
                    </div>

                    <div className="rounded-[6px] border border-[#38BDF8]/20 bg-[#38BDF8]/[0.06] px-3 py-2.5 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#38BDF8]">
                        On-screen text
                      </p>
                      <p className="font-mono text-[13px] leading-[1.5] text-[#F5F5F5]">
                        {row.onScreenText}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </article>

      {/* Caption & Hashtags */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="rounded-[6px] border border-white/[0.08] bg-[#111113]/92 backdrop-blur-[8px] p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
              Caption
            </h3>
            <CopyButton text={content.caption} />
          </div>
          <p className="text-[15px] leading-[1.6] text-[#E5E7EB] whitespace-pre-line">
            {content.caption}
          </p>
        </article>

        <article className="rounded-[6px] border border-white/[0.08] bg-[#111113]/92 backdrop-blur-[8px] p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
              Hashtags
            </h3>
            <CopyButton text={hashtagsText} />
          </div>
          <div className="flex flex-wrap gap-2">
            {content.hashtags.map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-[6px] border border-white/12 bg-white/5 px-2.5 py-1 font-mono text-[13px] text-[#F5F5F5]"
              >
                {tag}
              </span>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
