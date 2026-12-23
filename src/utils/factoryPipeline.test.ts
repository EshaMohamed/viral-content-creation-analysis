import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMarkdownProductionPack,
  buildSrtSubtitles,
  buildStageStatusesForActive,
  computeTotalDurationSec,
  formatTimecode,
  mapStageToWorkspaceActivity,
} from "./factoryPipeline.ts";
import type { FactoryProject, FactoryScene } from "../types/factory.ts";

const sampleScenes: FactoryScene[] = [
  {
    id: "s1",
    sceneNumber: 1,
    title: "Hook",
    description: "Opening shot",
    characters: ["Robot"],
    environment: "Obsidian lab",
    action: "Power on",
    imagePrompt: "Img 1",
    videoPrompt: "Vid 1",
    cameraMovement: "Push in",
    visualStyle: "Cinematic",
    lighting: "Neon crimson rim",
    durationSec: 4,
    voiceover: "Welcome to the factory.",
    dialogue: "",
    bgm: "Pulse",
    sfx: "Riser",
  },
  {
    id: "s2",
    sceneNumber: 2,
    title: "Payoff",
    description: "Reveal",
    characters: ["Robot"],
    environment: "Obsidian lab",
    action: "Celebrate",
    imagePrompt: "Img 2",
    videoPrompt: "Vid 2",
    cameraMovement: "Pull out",
    visualStyle: "Cinematic",
    lighting: "Soft key",
    durationSec: 6,
    voiceover: "Ready to ship.",
    dialogue: "",
    bgm: "Drop",
    sfx: "Chime",
  },
];

test("computeTotalDurationSec and formatTimecode compute accurately", () => {
  assert.equal(computeTotalDurationSec(sampleScenes), 10);
  assert.equal(formatTimecode(0), "00:00");
  assert.equal(formatTimecode(75), "01:15");
});

test("buildSrtSubtitles emits valid time-coded SRT blocks", () => {
  const srt = buildSrtSubtitles(sampleScenes);
  assert.match(srt, /1\n00:00:00,000 --> 00:00:04,000\nWelcome to the factory\./);
  assert.match(srt, /2\n00:00:04,000 --> 00:00:10,000\nReady to ship\./);
});

test("buildStageStatusesForActive tracks active, done, and error across stages 1-3", () => {
  const mid = buildStageStatusesForActive(2, false);
  assert.equal(mid[1], "done");
  assert.equal(mid[2], "active");
  assert.equal(mid[3], "pending");

  const done = buildStageStatusesForActive(3, true);
  assert.equal(done[1], "done");
  assert.equal(done[2], "done");
  assert.equal(done[3], "done");

  const err = buildStageStatusesForActive(3, false, 3);
  assert.equal(err[1], "done");
  assert.equal(err[2], "done");
  assert.equal(err[3], "error");
});

test("mapStageToWorkspaceActivity maps stages 1-3 cleanly", () => {
  assert.equal(mapStageToWorkspaceActivity(1, "running"), "analyzing");
  assert.equal(mapStageToWorkspaceActivity(2, "running"), "analyzing");
  assert.equal(mapStageToWorkspaceActivity(3, "running"), "handoff");
  assert.equal(mapStageToWorkspaceActivity(3, "waiting"), "analyzed");
  assert.equal(mapStageToWorkspaceActivity(3, "success"), "generated");
  assert.equal(mapStageToWorkspaceActivity(3, "error"), "idle");
});

test("buildMarkdownProductionPack includes project metadata and scenes", () => {
  const project: FactoryProject = {
    id: "p1",
    title: "Cyber Red Test",
    createdAt: "2026-12-21T00:00:00.000Z",
    updatedAt: "2026-12-21T00:00:00.000Z",
    scriptText: "Sample script",
    aspectRatio: "9:16",
    mode: "autonomous",
    visualStyle: "Cinematic",
    tone: "Bold",
    niche: "Tech",
    status: "ready",
    analysis: null,
    understanding: null,
    scenes: sampleScenes,
    audioPlan: null,
    multiLangScripts: {},
  };
  const md = buildMarkdownProductionPack(project);
  assert.match(md, /# Cyber Red Test/);
  assert.match(md, /### Scene 1: Hook \(4s\)/);
  assert.match(md, /\*\*Image Prompt\*\*: Img 1/);
});
