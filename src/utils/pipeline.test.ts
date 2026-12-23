import test from "node:test";
import assert from "node:assert/strict";
import {
  PIPELINE_LANGUAGES,
  buildPipelineSteps,
  countCompletedLanguages,
  createInitialLanguageStatuses,
  deriveLanguageStatusesFromContent,
  getLanguageAccentHex,
  resolveHandoffPacketTransform,
} from "./pipeline.ts";

test("PIPELINE_LANGUAGES contains English, Tanglish, and Tamil in order", () => {
  assert.deepEqual(PIPELINE_LANGUAGES, ["English", "Tanglish", "Tamil"]);
});

test("buildPipelineSteps marks active and completed stages accurately", () => {
  const duringHandoff = buildPipelineSteps(
    "handoff",
    createInitialLanguageStatuses("pending"),
  );
  assert.equal(duringHandoff.length, 5);
  assert.equal(duringHandoff[0].status, "done");
  assert.equal(duringHandoff[1].status, "active");
  assert.equal(duringHandoff[2].status, "pending");

  const midGenerate = buildPipelineSteps("generating", {
    English: "done",
    Tanglish: "active",
    Tamil: "pending",
  });
  assert.equal(midGenerate[1].status, "done");
  assert.equal(midGenerate[2].status, "done");
  assert.equal(midGenerate[3].status, "active");
  assert.equal(midGenerate[4].status, "pending");
  assert.equal(countCompletedLanguages({ English: "done", Tanglish: "active", Tamil: "pending" }), 1);
});

test("resolveHandoffPacketTransform flies script packet from Left Purple to Right Green", () => {
  const start = resolveHandoffPacketTransform("handoff", 0, 0);
  const mid = resolveHandoffPacketTransform("handoff", 0.5, 0);
  const end = resolveHandoffPacketTransform("handoff", 1, 0);

  assert.equal(start.visible, true);
  assert.equal(start.position[0], -2.35);
  assert.equal(start.accentHex, "#A78BFA");

  assert.equal(mid.position[0], 0);
  assert.ok(mid.position[1] > start.position[1]);
  assert.equal(mid.accentHex, "#F5B942");

  assert.equal(end.position[0], 2.35);
  assert.equal(end.accentHex, "#2FD08C");
});

test("resolveHandoffPacketTransform colors packet per active language when generating", () => {
  assert.equal(getLanguageAccentHex("English"), "#2FD08C");
  assert.equal(getLanguageAccentHex("Tanglish"), "#F5B942");
  assert.equal(getLanguageAccentHex("Tamil"), "#A78BFA");

  const tamilPacket = resolveHandoffPacketTransform("generating", 0, 1, "Tamil");
  assert.equal(tamilPacket.visible, true);
  assert.equal(tamilPacket.accentHex, "#A78BFA");
  assert.ok(tamilPacket.position[0] > 2);

  const idlePacket = resolveHandoffPacketTransform("idle", 0, 1);
  assert.equal(idlePacket.visible, false);
});

test("deriveLanguageStatusesFromContent maps restored multi-language records", () => {
  const dummyContent = {} as never;
  const statuses = deriveLanguageStatusesFromContent({
    English: dummyContent,
    Tamil: dummyContent,
  });
  assert.deepEqual(statuses, {
    English: "done",
    Tanglish: "pending",
    Tamil: "done",
  });
});
