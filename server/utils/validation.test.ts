import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_REEL_TEXT_LEN,
  extractJsonFromText,
  validateAnalysisResult,
  validateContentGenerationResult,
  validateContentPreferences,
  validateReelTextInput,
} from "./validation.ts";

test("validateReelTextInput enforces presence, min length, and max length", () => {
  assert.equal(validateReelTextInput(undefined).valid, false);
  assert.equal(validateReelTextInput("   ").valid, false);
  assert.equal(validateReelTextInput("short").valid, false);
  assert.equal(validateReelTextInput("x".repeat(MAX_REEL_TEXT_LEN + 1)).valid, false);
  assert.deepEqual(
    validateReelTextInput("  3 mistakes slowing down your Reels editing workflow  "),
    {
      valid: true,
      text: "3 mistakes slowing down your Reels editing workflow",
    },
  );
});

test("validateAnalysisResult requires summary, hookScore, performanceScores, and factors", () => {
  const valid = validateAnalysisResult({
    summary: "Quick cooking tutorial showing a 3-ingredient sauce.",
    hookAnalysis: "Starts with finished plate and time promise.",
    hookScore: 84,
    contentType: "Tutorial",
    performanceScores: {
      pacing: 82,
      textOverlay: 76,
      audio: 88,
      clarity: 90,
    },
    performanceFactors: ["Clear opening promise", "Clean framing"],
  });
  assert.ok(valid);
  assert.equal(valid.hookScore, 84);
  assert.equal(valid.performanceScores.pacing, 82);

  assert.equal(validateAnalysisResult({ summary: "Missing fields" }), null);
});

test("validateContentGenerationResult enforces 2 ideas, 3 hooks, and scriptTimeline", () => {
  const base = {
    ideas: [
      { title: "Idea 1", angle: "One-line angle 1." },
      { title: "Idea 2", angle: "One-line angle 2." },
    ],
    hooks: ["Hook 1", "Hook 2", "Hook 3"],
    scriptTimeline: [
      {
        time: "0:00–0:03",
        visual: "Close-up of result",
        voiceover: "Stop making this mistake.",
        onScreenText: "Stop doing this",
      },
    ],
    caption: "Try this simple framework.",
    hashtags: ["ReelsTips", "#Creator"],
  };

  const parsed = validateContentGenerationResult(base);
  assert.ok(parsed);
  assert.equal(parsed.ideas.length, 2);
  assert.equal(parsed.hooks.length, 3);
  assert.equal(parsed.scriptTimeline[0].time, "0:00–0:03");
  assert.equal(parsed.hashtags[0], "#ReelsTips");
  assert.equal(parsed.improvedScript, undefined);

  const withImproved = validateContentGenerationResult({
    ...base,
    improvedScript: {
      rewritten: "  Sharper upgraded script.  ",
      whatChanged: [" Stronger 0–3s hook ", "Tighter CTA"],
    },
  });
  assert.ok(withImproved?.improvedScript);
  assert.equal(withImproved.improvedScript.rewritten, "Sharper upgraded script.");
  assert.deepEqual(withImproved.improvedScript.whatChanged, [
    "Stronger 0–3s hook",
    "Tighter CTA",
  ]);

  const withThreeUpdated = validateContentGenerationResult({
    ...base,
    updatedScripts: [
      {
        label: " Direct Hook Cut ",
        focus: " Tighter opening hook ",
        script: " Stop scrolling. Try these 3 edits now. ",
        whatImproved: [" Strong 0–2s hook ", " Shorter lines "],
      },
      {
        label: "Story Cut",
        focus: "Relatable framing",
        script: "Yesterday I wasted 3 hours editing one Reel.",
        whatImproved: ["Personal tension", "Clear payoff"],
      },
      {
        label: "Proof Cut",
        focus: "Result-first opening",
        script: "Watch how 2 cuts doubled retention.",
        whatImproved: ["Result up front", "Clear CTA"],
      },
    ],
  });
  assert.equal(withThreeUpdated?.updatedScripts?.length, 3);
  assert.equal(withThreeUpdated?.updatedScripts?.[0].label, "Direct Hook Cut");
  assert.deepEqual(withThreeUpdated?.updatedScripts?.[0].whatImproved, [
    "Strong 0–2s hook",
    "Shorter lines",
  ]);

  assert.equal(
    validateContentGenerationResult({
      ...base,
      updatedScripts: [{ label: "Only 1", focus: "One", script: "Body", whatImproved: [] }],
    }),
    null,
  );

  assert.equal(validateContentGenerationResult({ ...base, scriptTimeline: [] }), null);
  assert.equal(validateContentGenerationResult({ ...base, ideas: [base.ideas[0]] }), null);
});

test("extractJsonFromText parses plain and wrapped JSON cleanly", () => {
  assert.deepEqual(extractJsonFromText('{"ok":true}'), { ok: true });
  assert.deepEqual(extractJsonFromText('```json\n{"ok":true}\n```'), { ok: true });
  assert.throws(() => extractJsonFromText("no json here"));
});

test("validateContentPreferences sanitizes tone, language, and niche", () => {
  assert.deepEqual(validateContentPreferences(undefined), {
    tone: "Conversational",
    language: "English",
    niche: "",
  });
  assert.deepEqual(
    validateContentPreferences({
      tone: "Bold",
      language: "Tanglish",
      niche: "  Fitness coaching\nfor creators  ",
    }),
    {
      tone: "Bold",
      language: "Tanglish",
      niche: "Fitness coaching for creators",
    },
  );
  assert.deepEqual(
    validateContentPreferences({
      tone: "Storytelling",
      language: "Tamil",
      niche: "Tech demos",
    }),
    {
      tone: "Storytelling",
      language: "Tamil",
      niche: "Tech demos",
    },
  );
  assert.deepEqual(
    validateContentPreferences({ tone: "Unknown", language: "French", niche: 123 }),
    {
      tone: "Conversational",
      language: "English",
      niche: "",
    },
  );
});
