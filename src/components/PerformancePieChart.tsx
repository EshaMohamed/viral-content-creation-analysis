import { useState } from "react";
import type { PerformanceScores } from "../types/viraliq.ts";
import {
  buildPerformanceSlices,
  computeAveragePerformanceScore,
  describeDonutArcPath,
} from "../utils/chartMath.ts";

interface PerformancePieChartProps {
  scores: PerformanceScores;
}

export function PerformancePieChart({ scores }: PerformancePieChartProps) {
  const [activeKey, setActiveKey] = useState<keyof PerformanceScores | null>(null);
  const slices = buildPerformanceSlices(scores);
  const avgScore = computeAveragePerformanceScore(scores);
  const activeSlice = activeKey
    ? slices.find((slice) => slice.key === activeKey) ?? null
    : null;

  return (
    <div className="rounded-[8px] border border-white/[0.08] bg-[#090909]/80 p-5">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        {/* Donut / Pie Chart */}
        <div className="relative h-44 w-44 shrink-0">
          <svg
            viewBox="0 0 200 200"
            className="h-full w-full"
            role="img"
            aria-label={`Performance factors pie chart. Overall average ${avgScore} out of 100.`}
          >
            <title>
              Performance factors breakdown: Edit pacing {scores.pacing}, Visual and text cues{" "}
              {scores.textOverlay}, Spoken flow {scores.audio}, Message clarity {scores.clarity}.
            </title>

            {slices.map((slice) => {
              const isHighlighted = activeKey === null || activeKey === slice.key;
              const outerR = activeKey === slice.key ? 86 : 82;
              const d = describeDonutArcPath(
                100,
                100,
                outerR,
                50,
                slice.startAngleDeg + 1.2,
                slice.endAngleDeg - 1.2,
              );
              return (
                <path
                  key={slice.key}
                  d={d}
                  fill={slice.color}
                  opacity={isHighlighted ? 1 : 0.35}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setActiveKey(slice.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onClick={() =>
                    setActiveKey((prev) => (prev === slice.key ? null : slice.key))
                  }
                />
              );
            })}
          </svg>

          {/* Center Score Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="font-mono text-2xl font-bold text-[#F5F5F5] tabular-nums leading-none">
              {activeSlice ? activeSlice.score : avgScore}
            </span>
            <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
              {activeSlice ? activeSlice.label : "Avg / 100"}
            </span>
          </div>
        </div>

        {/* Interactive Breakdown Legend */}
        <div className="w-full flex-1 space-y-2">
          {slices.map((slice) => {
            const isActive = activeKey === slice.key;
            return (
              <button
                key={slice.key}
                type="button"
                onMouseEnter={() => setActiveKey(slice.key)}
                onMouseLeave={() => setActiveKey(null)}
                onFocus={() => setActiveKey(slice.key)}
                onBlur={() => setActiveKey(null)}
                onClick={() =>
                  setActiveKey((prev) => (prev === slice.key ? null : slice.key))
                }
                aria-pressed={isActive}
                className={`flex w-full items-center justify-between gap-3 rounded-[6px] border px-3 py-2 text-left transition-colors cursor-pointer ${
                  isActive
                    ? "border-white/25 bg-white/[0.06]"
                    : "border-white/[0.06] bg-white/[0.02] hover:border-white/15"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate text-[13px] font-medium text-[#F5F5F5]">
                    {slice.label}
                  </span>
                </span>
                <span className="font-mono text-[13px] font-medium text-[#D1D5DB] tabular-nums shrink-0">
                  {slice.score}/100
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
