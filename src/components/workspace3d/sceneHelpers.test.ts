import test from "node:test";
import assert from "node:assert/strict";
import {
  WORKSPACE_ZONES,
  clampCameraDistance,
  computeCardTrackPoint,
} from "./sceneHelpers.ts";

test("WORKSPACE_ZONES defines the 4 interactive studio stations", () => {
  assert.equal(WORKSPACE_ZONES.length, 4);
  assert.deepEqual(
    WORKSPACE_ZONES.map((z) => z.label),
    ["Analyse", "Hooks", "Script", "Stats"],
  );
});

test("computeCardTrackPoint interpolates with mid-arc elevation", () => {
  const start: [number, number, number] = [0, 0.4, 0];
  const end: [number, number, number] = [2, 0.4, 4];

  assert.deepEqual(computeCardTrackPoint(start, end, 0, 0.3), [0, 0.4, 0]);
  const endPt = computeCardTrackPoint(start, end, 1, 0.3);
  assert.equal(endPt[0], 2);
  assert.ok(Math.abs(endPt[1] - 0.4) < 1e-6);
  assert.equal(endPt[2], 4);

  const mid = computeCardTrackPoint(start, end, 0.5, 0.3);
  assert.equal(mid[0], 1);
  assert.ok(Math.abs(mid[1] - 0.7) < 1e-6);
  assert.equal(mid[2], 2);
});

test("clampCameraDistance enforces min and max orbit distance", () => {
  assert.equal(clampCameraDistance(3, 5.8, 12), 5.8);
  assert.equal(clampCameraDistance(20, 5.8, 12), 12);
  assert.equal(clampCameraDistance(8.5, 5.8, 12), 8.5);
});
