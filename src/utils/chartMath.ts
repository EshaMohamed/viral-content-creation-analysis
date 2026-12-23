import type { PerformanceScores } from "../types/viraliq.ts";

export interface PerformanceSlice {
  key: keyof PerformanceScores;
  label: string;
  score: number;
  sharePercent: number;
  color: string;
  startAngleDeg: number;
  endAngleDeg: number;
}

export const FACTOR_CHART_META: Array<{
  key: keyof PerformanceScores;
  label: string;
  color: string;
}> = [
  { key: "pacing", label: "Edit pacing", color: "#1FA874" },
  { key: "textOverlay", label: "Visual & text cues", color: "#38BDF8" },
  { key: "audio", label: "Spoken flow", color: "#F5B942" },
  { key: "clarity", label: "Message clarity", color: "#A78BFA" },
];

export function computeAveragePerformanceScore(scores: PerformanceScores): number {
  const sum = scores.pacing + scores.textOverlay + scores.audio + scores.clarity;
  return Math.round(sum / 4);
}

export function buildPerformanceSlices(scores: PerformanceScores): PerformanceSlice[] {
  const values = FACTOR_CHART_META.map((item) => Math.max(0, scores[item.key]));
  const total = values.reduce((acc, v) => acc + v, 0);

  let currentAngle = -90;
  return FACTOR_CHART_META.map((item, idx) => {
    const rawValue = values[idx];
    const ratio = total > 0 ? rawValue / total : 0.25;
    const sweepDeg = ratio * 360;
    const startAngleDeg = currentAngle;
    const endAngleDeg = currentAngle + sweepDeg;
    currentAngle = endAngleDeg;

    return {
      key: item.key,
      label: item.label,
      score: Math.round(rawValue),
      sharePercent: Math.round(ratio * 100),
      color: item.color,
      startAngleDeg,
      endAngleDeg,
    };
  });
}

export function describeDonutArcPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngleDeg: number,
  endAngleDeg: number,
): string {
  const sweep = Math.min(359.99, Math.max(0, endAngleDeg - startAngleDeg));
  const startRad = (startAngleDeg * Math.PI) / 180;
  const endRad = ((startAngleDeg + sweep) * Math.PI) / 180;

  const x1 = cx + outerRadius * Math.cos(startRad);
  const y1 = cy + outerRadius * Math.sin(startRad);
  const x2 = cx + outerRadius * Math.cos(endRad);
  const y2 = cy + outerRadius * Math.sin(endRad);

  const x3 = cx + innerRadius * Math.cos(endRad);
  const y3 = cy + innerRadius * Math.sin(endRad);
  const x4 = cx + innerRadius * Math.cos(startRad);
  const y4 = cy + innerRadius * Math.sin(startRad);

  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export interface HookScoreChartData {
  score: number;
  remaining: number;
  scoreEndAngleDeg: number;
  accentColor: string;
  bandLabel: "Strong hook" | "Solid opener" | "Weak opening hook";
}

export function buildHookScoreChartData(rawScore: number): HookScoreChartData {
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const remaining = 100 - score;
  const scoreEndAngleDeg = -90 + (score / 100) * 360;

  let bandLabel: HookScoreChartData["bandLabel"] = "Strong hook";
  let accentColor = "#1FA874";

  if (score < 55) {
    bandLabel = "Weak opening hook";
    accentColor = "#F59E0B";
  } else if (score < 75) {
    bandLabel = "Solid opener";
    accentColor = "#38BDF8";
  }

  return {
    score,
    remaining,
    scoreEndAngleDeg,
    accentColor,
    bandLabel,
  };
}

