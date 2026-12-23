import assert from "node:assert/strict";
import test from "node:test";
import {
  validateAspectRatio,
  validateFactoryPlan,
  validateFactoryScene,
  validateProductionMode,
  validateTtsText,
  validateTtsVoice,
} from "./factoryValidation.ts";

test("validateAspectRatio defaults safely to 9:16", () => {
  assert.equal(validateAspectRatio("16:9"), "16:9");
  assert.equal(validateAspectRatio("1:1"), "1:1");
  assert.equal(validateAspectRatio("9:16"), "9:16");
  assert.equal(validateAspectRatio("4:3"), "9:16");
});

test("validateProductionMode accepts valid modes and defaults safely", () => {
  assert.equal(validateProductionMode("autonomous"), "autonomous");
  assert.equal(validateProductionMode("manual"), "manual");
  assert.equal(validateProductionMode("semi-auto"), "semi-auto");
  assert.equal(validateProductionMode("weird"), "autonomous");
});

test("validateTtsVoice and validateTtsText guard inputs", () => {
  assert.equal(validateTtsVoice("Puck"), "Puck");
  assert.equal(validateTtsVoice("Unknown"), "Kore");
  assert.equal(validateTtsText("   ").valid, false);
  assert.equal(validateTtsText("a".repeat(1050)).valid, false);
  assert.deepEqual(validateTtsText("Hello studio"), { valid: true, text: "Hello studio" });
});

test("validateFactoryScene clamps durations and enforces required prompts", () => {
  assert.equal(validateFactoryScene({ description: "only desc" }, 0), null);
  const valid = validateFactoryScene(
    {
      sceneNumber: 2,
      title: "Robot Hub",
      description: "Three robots collaborate",
      imagePrompt: "Obsidian studio with neon crimson rim light",
      videoPrompt: "Slow dolly shot around central hub",
      durationSec: 120,
    },
    1,
  );
  assert.ok(valid);
  assert.equal(valid.durationSec, 30);
  assert.equal(valid.sceneNumber, 2);
});

test("validateFactoryPlan parses a full structured plan", () => {
  const plan = validateFactoryPlan({
    projectTitle: "Cyber Red Factory Promo",
    analysis: {
      summary: "Strong visual promo hook.",
      hookAnalysis: "Opens straight into action.",
      hookScore: 88,
      contentType: "Promo",
      performanceScores: { pacing: 84, textOverlay: 79, audio: 82, clarity: 90 },
      performanceFactors: ["Sharp visual hook", "Clear three-act progression"],
    },
    understanding: {
      meaning: "Shows an automated AI video factory.",
      context: "Short-form promo reel.",
      tone: "Bold",
      detectedLanguage: "English",
      characters: ["Analysis Robot", "Coordinator Robot"],
      storytellingStructure: "Hook → Workflow → Reveal",
      targetAudience: "Creators",
      pacingSummary: "Fast 3-second beats.",
    },
    scenes: [
      {
        sceneNumber: 1,
        title: "Opening Fly-In",
        description: "Camera dives into obsidian lab.",
        imagePrompt: "Dark obsidian 3D studio with subtle neon crimson glow",
        videoPrompt: "Smooth drone dive into futuristic lab",
        durationSec: 4,
        voiceover: "One script. Complete production.",
      },
    ],
    audioPlan: {
      overallMusicDirection: "Dark pulsing synth.",
      mood: "Cinematic",
      tempoBpm: 112,
      voicePersona: "Deep confident narrator",
      keySfxCues: ["Low riser", "Neon power-up"],
    },
  });
  assert.ok(plan);
  assert.equal(plan.scenes.length, 1);
  assert.equal(plan.audioPlan.tempoBpm, 112);
});
