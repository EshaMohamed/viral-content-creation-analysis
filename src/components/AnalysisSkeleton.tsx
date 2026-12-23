interface AnalysisSkeletonProps {
  stageText: string;
}

export function AnalysisSkeleton({ stageText }: AnalysisSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-[6px] border border-white/[0.08] bg-[rgba(15,30,56,0.72)] backdrop-blur-[8px]"
    >
      {/* Thin green progress line at top */}
      <div className="h-[3px] w-full bg-white/10">
        <div className="h-full w-2/3 bg-[#1FA874] transition-all duration-500" />
      </div>

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="font-mono text-[13px] text-[#1FA874]">{stageText}</p>
          <span className="text-xs text-[#9CA3AF]">Analysing text</span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="skeleton-flat h-6 w-28 rounded-[6px]" />
            <div className="space-y-2.5">
              <div className="skeleton-flat h-4 w-full rounded-[6px]" />
              <div className="skeleton-flat h-4 w-11/12 rounded-[6px]" />
              <div className="skeleton-flat h-4 w-3/4 rounded-[6px]" />
            </div>
            <div className="skeleton-flat h-28 w-full rounded-[6px]" />
          </div>

          <div className="space-y-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="skeleton-flat h-3 w-28 rounded-[6px]" />
                <div className="skeleton-flat h-2 w-full rounded-[6px]" />
              </div>
            ))}
            <div className="skeleton-flat h-16 w-full rounded-[6px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
