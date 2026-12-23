import test from "node:test";
import assert from "node:assert/strict";
import {
  countWords,
  estimateSpeakSeconds,
  formatScriptIntoBeats,
  parseAnalyzedScriptSections,
} from "./scriptFormatter.ts";

test("countWords and estimateSpeakSeconds compute realistic Reel timing", () => {
  assert.equal(countWords(""), 0);
  assert.equal(countWords("Stop scrolling right now."), 4);
  assert.equal(estimateSpeakSeconds(0), 0);
  assert.equal(estimateSpeakSeconds(4), 3);
  assert.equal(estimateSpeakSeconds(75, 150), 30);
});

test("formatScriptIntoBeats breaks Tanglish listicle script into hook, points, and CTA", () => {
  const raw =
    "Gym-la daily workout panringala, aana weight kuraiyala na? Stop these 3 mistakes! First one: skipping protein in the morning. Second: drinking fruit juice thinking it is healthy. Third: drinking milk coffee on an empty stomach. Follow pannunga for more real fitness tips.";

  const beats = formatScriptIntoBeats(raw);
  assert.equal(beats[0].kind, "hook");
  assert.equal(beats[beats.length - 1].kind, "cta");
  assert.equal(
    beats.filter((b) => b.kind === "point").length,
    3,
  );
  assert.ok(beats[1].label.toLowerCase().includes("first"));
  assert.ok(beats[beats.length - 1].text.includes("Follow pannunga"));
});

test("formatScriptIntoBeats splits comma-delimited point cues cleanly", () => {
  const raw =
    "Indha 3 mistakes-a stop pannunga. First one, skipping protein. Second, drinking fruit juice. Third, empty stomach cardio.";
  const beats = formatScriptIntoBeats(raw);
  assert.equal(beats[0].kind, "hook");
  assert.equal(beats.filter((b) => b.kind === "point").length, 3);
});

test("formatScriptIntoBeats chunks plain multi-sentence scripts without dropping words", () => {
  const raw =
    "Most creators lose viewers in the first two seconds. You open with a slow greeting. Instead show the final result immediately. Then reveal the three quick edits you made. Save this post for your next shoot.";
  const beats = formatScriptIntoBeats(raw);

  assert.equal(beats[0].kind, "hook");
  assert.equal(beats[beats.length - 1].kind, "cta");
  assert.equal(
    countWords(beats.map((b) => b.text).join(" ")),
    countWords(raw),
  );
});

test("formatScriptIntoBeats handles empty and single-line inputs safely", () => {
  assert.deepEqual(formatScriptIntoBeats("   "), []);
  const single = formatScriptIntoBeats("Open directly on the result.");
  assert.equal(single.length, 1);
  assert.equal(single[0].text, "Open directly on the result.");
});

test("parseAnalyzedScriptSections strips markdown bold and extracts title, scenes, and voiceover", () => {
  const raw =
    '**10-Second AI Content Factory Promo** **Scene 1 (0–3 sec):** A cinematic camera flies into a dark 3D factory. **Scene 2 (3–7 sec):** AI robots work at stations. **Scene 3 (7–10 sec):** A giant screen displays the video. **Voiceover:** "One video. Multiple AI agents."';

  const parsed = parseAnalyzedScriptSections(raw);
  assert.equal(parsed.title, "10-Second AI Content Factory Promo");
  assert.equal(parsed.blocks.length, 4);
  assert.equal(parsed.blocks[0].kind, "scene");
  assert.equal(parsed.blocks[0].label, "Scene 1");
  assert.equal(parsed.blocks[0].timecode, "0–3 sec");
  assert.equal(parsed.blocks[3].kind, "voiceover");
  assert.ok(!parsed.plainText.includes("**"));
});

