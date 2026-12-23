import test from "node:test";
import assert from "node:assert/strict";
import {
  computeRobotMotion,
  computeScoreBarHeights,
  getActivityProfile,
} from "./activityState.ts";

test("getActivityProfile maps analyzing and generating to correct robots and speeds", () => {
  const analyzing = getActivityProfile("analyzing");
  assert.equal(analyzing.isBusy, true);
  assert.equal(analyzing.activeRobotIndex, 0);
  assert.equal(analyzing.focusZoneId, "left-station");
  assert.ok(analyzing.cardSpeedMultiplier > 2.5);

  const generating = getActivityProfile("generating");
  assert.equal(generating.isBusy, true);
  assert.equal(generating.activeRobotIndex, 2);
  assert.equal(generating.focusZoneId, "right-station");

  const handoff = getActivityProfile("handoff");
  assert.equal(handoff.isBusy, true);
  assert.equal(handoff.activeRobotIndex, 1);
  assert.equal(handoff.focusZoneId, "center-hub");
  assert.ok(handoff.cardSpeedMultiplier >= 4);

  const analyzed = getActivityProfile("analyzed");
  assert.equal(analyzed.focusZoneId, "bar-pedestal");

  const idle = getActivityProfile("idle");
  assert.equal(idle.isBusy, false);
  assert.equal(idle.activeRobotIndex, null);
  assert.equal(idle.cardSpeedMultiplier, 1);
});

test("computeScoreBarHeights maps real 0-100 scores to clamped 3D pedestal bar heights", () => {
  const defaultHeights = computeScoreBarHeights(null);
  assert.equal(defaultHeights.length, 5);

  const mapped = computeScoreBarHeights({
    hookScore: 0,
    pacing: 50,
    textOverlay: 100,
    audio: 150,
    clarity: -20,
  });
  assert.equal(mapped[0], 0.18);
  assert.equal(mapped[1], 0.64);
  assert.equal(mapped[2], 1.1);
  assert.equal(mapped[3], 1.1);
  assert.equal(mapped[4], 0.18);
});

test("computeRobotMotion intensifies arm typing and head scanning when working", () => {
  const idle = computeRobotMotion(1.0, 0, "idle");
  const working = computeRobotMotion(1.0, 0, "working");
  assert.ok(Math.abs(working.leftArmX) > Math.abs(idle.leftArmX));
  assert.notEqual(working.headYaw, idle.headYaw);
});
