import test from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_STORAGE_KEY,
  clearLastSession,
  loadLastSession,
  saveLastSession,
} from "./sessionStorage.ts";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

const sampleAnalysis = {
  summary: "Quick lighting setup tutorial.",
  hookAnalysis: "Shows before/after contrast immediately.",
  hookScore: 86,
  contentType: "Tutorial",
  performanceScores: {
    pacing: 80,
    textOverlay: 75,
    audio: 82,
    clarity: 90,
  },
  performanceFactors: ["Clear visual contrast"],
};

test("saveLastSession and loadLastSession round-trip cleanly", () => {
  const storage = createMemoryStorage();
  const ok = saveLastSession(
    {
      sourceText: "Stop editing Reels for 3 hours with this 2-step batching flow.",
      analysisResult: sampleAnalysis,
      contentResult: null,
      preferences: { tone: "Bold", language: "Tanglish", niche: "Creator tech" },
    },
    storage,
  );
  assert.equal(ok, true);

  const loaded = loadLastSession(storage);
  assert.ok(loaded);
  assert.equal(
    loaded.sourceText,
    "Stop editing Reels for 3 hours with this 2-step batching flow.",
  );
  assert.equal(loaded.analysisResult.hookScore, 86);
  assert.equal(loaded.preferences?.language, "Tanglish");
  assert.equal(loaded.contentResult, null);
});

test("loadLastSession handles malformed JSON and clearLastSession removes entry", () => {
  const storage = createMemoryStorage();
  storage.setItem(SESSION_STORAGE_KEY, "{not-valid-json");
  assert.equal(loadLastSession(storage), null);

  saveLastSession(
    {
      sourceText: "Demo script text for testing session reset.",
      analysisResult: sampleAnalysis,
      contentResult: null,
    },
    storage,
  );
  clearLastSession(storage);
  assert.equal(loadLastSession(storage), null);
});
