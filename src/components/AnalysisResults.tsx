import type { VideoAnalysisResult } from "../types/viraliq.ts";
import { AnalysedScriptPreview } from "./AnalysedScriptPreview.tsx";
import { HookScorePieChart } from "./HookScorePieChart.tsx";
import { PerformancePieChart } from "./PerformancePieChart.tsx";

interface AnalysisResultsProps {
  analysis: VideoAnalysisResult;
  sourceText?: string;
}

export function AnalysisResults({
  analysis,
  sourceText,
}: AnalysisResultsProps) {
  return (
    <div className="animate-reveal rounded-[6px] border border-white/[0.08] bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px] p-5 sm:p-6">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2 lg:gap-8">
        {/* Left Column: Content type, neat analysed script preview, summary, and hook score pie chart */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#1FA874]/35 bg-[#14805A]/15 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#1FA874]">
              {analysis.contentType}
            </span>
          </div>

          {sourceText && <AnalysedScriptPreview sourceText={sourceText} />}

          <div className="rounded-[6px] border border-white/[0.08] border-l-[3px] border-l-[#1FA874] bg-[#091224]/55 p-4 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#1FA874]">
              Script summary
            </p>
            <p className="text-[15px] leading-[1.6] text-[#F6F5F1]">
              {analysis.summary}
            </p>
          </div>

          {/* Hook Analysis Card (0–3s) with Pie Chart (0–100) */}
          <div className="rounded-[6px] border border-white/[0.08] bg-[#091224]/55 p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-display text-base font-semibold text-[#F6F5F1]">
                Hook analysis (0–3s)
              </h3>
              <span className="font-mono text-[13px] font-medium text-[#F6F5F1] tabular-nums shrink-0">
                {analysis.hookScore}/100
              </span>
            </div>

            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <HookScorePieChart score={analysis.hookScore} />
              <p className="text-[15px] leading-[1.6] text-[#E5E7EB] flex-1">
                {analysis.hookAnalysis}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Performance Factors Pie Chart + Notes */}
        <div className="space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F6F5F1]">
            Performance factors
          </h3>

          <PerformancePieChart scores={analysis.performanceScores} />

          {analysis.performanceFactors.length > 0 && (
            <ul className="space-y-1.5 border-t border-white/[0.08] pt-4 text-[15px] leading-[1.6] text-[#E5E7EB] list-disc pl-5">
              {analysis.performanceFactors.map((factor, idx) => (
                <li key={idx}>{factor}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
