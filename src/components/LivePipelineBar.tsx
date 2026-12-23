import type { PipelineStepView } from "../utils/pipeline.ts";

interface LivePipelineBarProps {
  steps: PipelineStepView[];
}

export function LivePipelineBar({ steps }: LivePipelineBarProps) {
  return (
    <div
      data-testid="live-pipeline-bar"
      aria-label="Live automation progress"
      className="flex flex-wrap items-center gap-2 border-t border-white/[0.08] bg-[#0B152A] px-3 py-2.5 sm:px-4"
    >
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const badgeStyles =
          step.status === "done"
            ? "border-[#1FA874]/45 bg-[#14805A]/20 text-[#F6F5F1]"
            : step.status === "active"
              ? "border-[#F5B942]/60 bg-[#F5B942]/15 text-[#F6F5F1]"
              : step.status === "error"
                ? "border-[#F87171]/50 bg-[#F87171]/15 text-[#FCA5A5]"
                : "border-white/[0.08] bg-white/[0.02] text-[#9CA3AF]";

        const dotColor =
          step.status === "done"
            ? "bg-[#1FA874]"
            : step.status === "active"
              ? "bg-[#F5B942] animate-pulse"
              : step.status === "error"
                ? "bg-[#F87171]"
                : "bg-white/20";

        return (
          <div key={step.id} className="flex items-center gap-2">
            <div
              data-step-id={step.id}
              data-step-status={step.status}
              className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${badgeStyles}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
              <span>{step.label}</span>
              {step.status === "done" && (
                <span aria-label="done" className="text-[#1FA874]">
                  ✓
                </span>
              )}
              {step.status === "error" && (
                <span aria-label="error" className="text-[#FCA5A5]">
                  !
                </span>
              )}
            </div>
            {!isLast && (
              <span aria-hidden="true" className="text-[11px] text-white/20 select-none">
                →
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
