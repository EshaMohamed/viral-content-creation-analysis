import { useState } from "react";
import {
  buildHookScoreChartData,
  describeDonutArcPath,
} from "../utils/chartMath.ts";

interface HookScorePieChartProps {
  score: number;
}

export function HookScorePieChart({ score }: HookScorePieChartProps) {
  const [hoveredPart, setHoveredPart] = useState<"score" | "gap" | null>(null);
  const data = buildHookScoreChartData(score);

  const scoreSweep = data.scoreEndAngleDeg - -90;
  const remainingSweep = 270 - data.scoreEndAngleDeg;

  const scoreArc =
    scoreSweep > 0.5
      ? describeDonutArcPath(
          72,
          72,
          hoveredPart === "score" ? 62 : 58,
          36,
          -90 + (data.remaining > 0 ? 1.2 : 0),
          data.scoreEndAngleDeg - (data.remaining > 0 ? 1.2 : 0),
        )
      : "";

  const gapArc =
    remainingSweep > 0.5
      ? describeDonutArcPath(
          72,
          72,
          hoveredPart === "gap" ? 60 : 58,
          36,
          data.scoreEndAngleDeg + (data.score > 0 ? 1.2 : 0),
          270 - (data.score > 0 ? 1.2 : 0),
        )
      : "";

  return (
    <div className="flex flex-col items-center gap-3 shrink-0">
      <div className="relative h-32 w-32">
        <svg
          viewBox="0 0 144 144"
          className="h-full w-full"
          role="img"
          aria-label={`Hook analysis pie chart. ${data.score} out of 100, ${data.bandLabel}.`}
        >
          <title>
            Hook strength {data.score} out of 100 ({data.bandLabel}).
          </title>

          {gapArc && (
            <path
              d={gapArc}
              fill="rgba(255,255,255,0.10)"
              opacity={hoveredPart === "score" ? 0.45 : 1}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredPart("gap")}
              onMouseLeave={() => setHoveredPart(null)}
            />
          )}

          {scoreArc && (
            <path
              d={scoreArc}
              fill={data.accentColor}
              opacity={hoveredPart === "gap" ? 0.5 : 1}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredPart("score")}
              onMouseLeave={() => setHoveredPart(null)}
            />
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-xl font-bold text-[#F5F5F5] tabular-nums leading-none">
            {hoveredPart === "gap" ? data.remaining : data.score}
          </span>
          <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            {hoveredPart === "gap" ? "Room left" : "/ 100"}
          </span>
        </div>
      </div>

      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#E5E7EB]"
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-[2px]"
          style={{ backgroundColor: data.accentColor }}
        />
        {data.bandLabel}
      </span>
    </div>
  );
}
