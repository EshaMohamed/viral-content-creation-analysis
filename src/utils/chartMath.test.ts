import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHookScoreChartData,
  buildPerformanceSlices,
  computeAveragePerformanceScore,
  describeDonutArcPath,
} from "./chartMath.ts";

test("computeAveragePerformanceScore returns rounded mean of 4 performance metrics", () => {
  assert.equal(
    computeAveragePerformanceScore({
      pacing: 80,
      textOverlay: 90,
      audio: 85,
      clarity: 95,
    }),
    88,
  );
});

test("buildPerformanceSlices partitions full 360 degrees and handles zero totals", () => {
  const slices = buildPerformanceSlices({
    pacing: 100,
    textOverlay: 100,
    audio: 100,
    clarity: 100,
  });
  assert.equal(slices.length, 4);
  assert.equal(slices[0].sharePercent, 25);
  assert.equal(slices[0].startAngleDeg, -90);
  assert.equal(slices[3].endAngleDeg, 270);

  const zeroSlices = buildPerformanceSlices({
    pacing: 0,
    textOverlay: 0,
    audio: 0,
    clarity: 0,
  });
  assert.equal(zeroSlices[0].sharePercent, 25);
});

test("describeDonutArcPath generates valid SVG arc path string", () => {
  const path = describeDonutArcPath(100, 100, 80, 48, -90, 0);
  assert.ok(path.startsWith("M "));
  assert.ok(path.includes("A 80 80"));
  assert.ok(path.includes("A 48 48"));
  assert.ok(path.endsWith("Z"));
});

test("buildHookScoreChartData clamps score, computes arc angle, and sets band label", () => {
  const strong = buildHookScoreChartData(85);
  assert.equal(strong.score, 85);
  assert.equal(strong.remaining, 15);
  assert.equal(strong.bandLabel, "Strong hook");
  assert.equal(strong.accentColor, "#1FA874");
  assert.equal(strong.scoreEndAngleDeg, 216);

  const mid = buildHookScoreChartData(65);
  assert.equal(mid.bandLabel, "Solid opener");
  assert.equal(mid.accentColor, "#38BDF8");

  const weak = buildHookScoreChartData(-12);
  assert.equal(weak.score, 0);
  assert.equal(weak.remaining, 100);
  assert.equal(weak.bandLabel, "Weak opening hook");
  assert.equal(weak.accentColor, "#F59E0B");

  const over = buildHookScoreChartData(140);
  assert.equal(over.score, 100);
  assert.equal(over.remaining, 0);
});

