import assert from "node:assert/strict";
import test from "node:test";
import { analyzeScriptRealTime, blendScores } from "./realTimeScoreEngine.ts";

test("realTimeScoreEngine returns deterministic identical scores for same script", () => {
  const script =
    "Stop making these 3 morning diet mistakes! First: empty stomach coffee. Second: skipping protein. Save this reel for your next week routine.";
  const a = analyzeScriptRealTime(script);
  const b = analyzeScriptRealTime(script);
  assert.deepEqual(a, b);
  assert.equal(a.isReady, true);
  assert.equal(
    a.hookScore,
    a.hookBreakdown.reduce((sum, item) => sum + item.score, 0),
  );
});

test("realTimeScoreEngine scores sharp specific hooks higher than slow generic intros", () => {
  const weak = analyzeScriptRealTime(
    "Hi guys hello everyone welcome back today I am going to basically talk about something kind of interesting in this video.",
  );
  const strong = analyzeScriptRealTime(
    "Stop wasting 4 hours editing! Scene 1 (0-3s): Camera zooms into a glowing dark studio showing 3 AI shortcuts. Save this workflow today.",
  );
  assert.ok(
    strong.hookScore > weak.hookScore + 15,
    `Expected strong (${strong.hookScore}) >> weak (${weak.hookScore})`,
  );
  assert.ok(weak.telemetry.fillerMatches.length >= 3);
  assert.ok(strong.telemetry.visualCueCount >= 3);
  assert.equal(strong.telemetry.ctaPresent, true);
});

test("realTimeScoreEngine detects Tanglish and Tamil scripts cleanly", () => {
  const tanglish = analyzeScriptRealTime(
    "Daily gym poyum weight kuraiyala na indha 3 morning mistakes-a stop pannunga. Save pannunga!",
  );
  assert.equal(tanglish.telemetry.detectedLanguageHint, "Tanglish");
  assert.equal(tanglish.telemetry.ctaPresent, true);

  const tamil = analyzeScriptRealTime(
    "இந்த 3 தவறுகளை உடனே நிறுத்துங்கள். உங்கள் உடல்நலத்திற்கு இது மிகவும் முக்கியம். சேமியுங்கள்!",
  );
  assert.equal(tamil.telemetry.detectedLanguageHint, "Tamil");
  assert.equal(tamil.telemetry.ctaPresent, true);
});

test("blendScores computes deterministic 55/45 clamped blend", () => {
  assert.equal(blendScores(60, 80), 71);
  assert.equal(blendScores(0, 120), 55);
  assert.equal(blendScores(100, 100), 100);
});
