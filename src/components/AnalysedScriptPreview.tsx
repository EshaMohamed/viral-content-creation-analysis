import { useState } from "react";
import {
  countWords,
  estimateSpeakSeconds,
  parseAnalyzedScriptSections,
} from "../utils/scriptFormatter.ts";

interface AnalysedScriptPreviewProps {
  sourceText: string;
}

export function AnalysedScriptPreview({ sourceText }: AnalysedScriptPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  const parsed = parseAnalyzedScriptSections(sourceText);
  const words = countWords(parsed.plainText);
  const readSecs = estimateSpeakSeconds(words);

  const hasStructuredBlocks = parsed.blocks.length > 0;
  const maxCollapsedBlocks = 2;
  const canCollapseBlocks = parsed.blocks.length > maxCollapsedBlocks;
  const visibleBlocks =
    expanded || !canCollapseBlocks
      ? parsed.blocks
      : parsed.blocks.slice(0, maxCollapsedBlocks);

  const isLongPlainText = !hasStructuredBlocks && parsed.plainText.length > 220;

  return (
    <div className="rounded-[6px] border border-white/[0.08] bg-[#091224]/65 overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.02] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Analysed text
          </span>
          <span className="h-3 w-px bg-white/[0.12]" aria-hidden="true" />
          <span className="font-mono text-[10px] text-[#9CA3AF] tabular-nums">
            ~{readSecs}s · {words} words
          </span>
        </div>

        {(canCollapseBlocks || isLongPlainText) && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="font-mono text-[11px] font-medium text-[#1FA874] hover:text-[#4AD19D] transition-colors cursor-pointer"
          >
            {expanded
              ? "Show less"
              : canCollapseBlocks
                ? `Show all ${parsed.blocks.length} parts`
                : "Show full text"}
          </button>
        )}
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        {parsed.title && (
          <h4 className="font-display text-[15px] font-semibold text-[#F6F5F1] leading-snug">
            {parsed.title}
          </h4>
        )}

        {hasStructuredBlocks ? (
          <div className="space-y-2.5" data-testid="analysed-scene-blocks">
            {visibleBlocks.map((block, idx) => {
              const isVoiceover = block.kind === "voiceover";
              return (
                <div
                  key={idx}
                  className={`rounded-[6px] border px-3.5 py-2.5 space-y-1 ${
                    isVoiceover
                      ? "border-[#1FA874]/30 border-l-[3px] border-l-[#1FA874] bg-[#14805A]/[0.09]"
                      : "border-white/[0.07] bg-white/[0.025]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono text-[10px] font-medium uppercase tracking-wider ${
                        isVoiceover ? "text-[#1FA874]" : "text-[#38BDF8]"
                      }`}
                    >
                      {block.label}
                    </span>
                    {block.timecode && (
                      <span className="inline-flex items-center rounded-[4px] border border-white/[0.10] bg-[#0B162C] px-1.5 py-0.5 font-mono text-[10px] text-[#D1D5DB] tabular-nums">
                        {block.timecode}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] leading-[1.55] text-[#E5E7EB]">
                    {block.text}
                  </p>
                </div>
              );
            })}

            {!expanded && canCollapseBlocks && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="w-full rounded-[6px] border border-dashed border-white/[0.12] bg-white/[0.02] px-3 py-2 text-center font-mono text-[11px] text-[#9CA3AF] hover:border-[#1FA874]/50 hover:text-[#F6F5F1] transition-colors cursor-pointer"
              >
                + {parsed.blocks.length - maxCollapsedBlocks} more{" "}
                {parsed.blocks.length - maxCollapsedBlocks === 1 ? "part" : "parts"} (view full script)
              </button>
            )}
          </div>
        ) : (
          <p
            className={`text-[13.5px] leading-[1.6] text-[#D1D5DB] ${
              !expanded && isLongPlainText ? "line-clamp-3" : ""
            }`}
          >
            {parsed.plainText}
          </p>
        )}
      </div>
    </div>
  );
}
