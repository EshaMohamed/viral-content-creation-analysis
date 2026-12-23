import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isValidLanguage,
  isValidProjectId,
  validateGeneratedScriptPayload,
  validateProjectPayload,
  validateSettingsPayload,
} from "./projectValidation.ts";

describe("projectValidation", () => {
  it("accepts safe project IDs and rejects traversal or invalid IDs", () => {
    assert.equal(isValidProjectId("proj-1734789-abc12"), true);
    assert.equal(isValidProjectId("demo_01"), true);
    assert.equal(isValidProjectId("../evil"), false);
    assert.equal(isValidProjectId("ab"), false);
    assert.equal(isValidProjectId("a".repeat(105)), false);
    assert.equal(isValidProjectId("proj with spaces"), false);
  });

  it("validates supported content languages", () => {
    assert.equal(isValidLanguage("English"), true);
    assert.equal(isValidLanguage("Tanglish"), true);
    assert.equal(isValidLanguage("Tamil"), true);
    assert.equal(isValidLanguage("Klingon"), false);
  });

  it("sanitizes valid project payloads and falls back invalid enums safely", () => {
    const res = validateProjectPayload({
      id: "proj-12345",
      title: "  My Launch Reel  ",
      scriptText: "Stop scrolling. Here are 3 mistakes creators make.",
      mode: "invalid-mode",
      tone: "Unknown",
      status: "injected-status",
      aspectRatio: "4:3",
      visualStyle: "Cyber Red",
      niche: "AI Tools",
      scenes: [],
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.id, "proj-12345");
      assert.equal(res.data.title, "My Launch Reel");
      assert.equal(res.data.mode, "autonomous");
      assert.equal(res.data.tone, "Conversational");
      assert.equal(res.data.status, "draft");
      assert.equal(res.data.aspectRatio, "9:16");
    }
  });

  it("rejects project payloads with non-string scriptText or bad ID", () => {
    const badScript = validateProjectPayload({
      id: "proj-12345",
      scriptText: 42,
    });
    assert.equal(badScript.ok, false);

    const badId = validateProjectPayload({
      id: "bad/id",
      scriptText: "Valid script text",
    });
    assert.equal(badId.ok, false);
  });

  it("validates generated script packs and rejects malformed bodies", () => {
    const valid = validateGeneratedScriptPayload({
      tone: "Bold",
      niche: "Creator Growth",
      content: {
        ideas: [
          { title: "A", angle: "B" },
          { title: "C", angle: "D" },
        ],
        hooks: ["h1", "h2", "h3"],
        scriptTimeline: [],
        caption: "Cap",
        hashtags: ["#ai"],
      },
    });
    assert.equal(valid.ok, true);

    const invalid = validateGeneratedScriptPayload({
      tone: "Bold",
      content: { broken: true },
    });
    assert.equal(invalid.ok, false);
  });

  it("validates user settings payloads safely", () => {
    const res = validateSettingsPayload({
      defaultMode: "semi-auto",
      defaultTone: "Educational",
      defaultVisualStyle: "Minimal Studio",
      highQuality3d: false,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.defaultMode, "semi-auto");
      assert.equal(res.data.defaultTone, "Educational");
      assert.equal(res.data.highQuality3d, false);
    }
  });
});
