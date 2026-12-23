import test from "node:test";
import assert from "node:assert/strict";
import { MAX_REEL_TEXT_LEN, validateReelText } from "./textValidation.ts";

test("validateReelText accepts valid script or idea text", () => {
  const res = validateReelText("  Stop editing Reels for 3 hours. Try this 2-step batch flow.  ");
  assert.deepEqual(res, {
    valid: true,
    text: "Stop editing Reels for 3 hours. Try this 2-step batch flow.",
  });
});

test("validateReelText rejects empty, too short, and overly long text", () => {
  assert.equal(validateReelText("   ").valid, false);
  assert.equal(validateReelText("short").valid, false);
  assert.equal(validateReelText("a".repeat(MAX_REEL_TEXT_LEN + 1)).valid, false);
});
