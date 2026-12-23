import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_PAGES,
  getPageHash,
  parsePageFromHash,
  resolvePageForZone,
} from "./navigation.ts";

test("APP_PAGES defines exactly 3 ordered pages", () => {
  assert.deepEqual(
    APP_PAGES.map((p) => p.id),
    ["studio", "analysis", "generate"],
  );
  assert.equal(getPageHash("studio"), "#studio");
  assert.equal(getPageHash("analysis"), "#analysis");
  assert.equal(getPageHash("generate"), "#generate");
});

test("parsePageFromHash respects analysis gating for Generate page", () => {
  assert.equal(parsePageFromHash("", false), "studio");
  assert.equal(parsePageFromHash("#studio", false), "studio");
  assert.equal(parsePageFromHash("#analysis", false), "analysis");
  assert.equal(parsePageFromHash("#input", false), "analysis");
  assert.equal(parsePageFromHash("#generate", false), "analysis");
  assert.equal(parsePageFromHash("#generate", true), "generate");
  assert.equal(parsePageFromHash("#generation", true), "generate");
});

test("resolvePageForZone routes 3D station clicks cleanly", () => {
  assert.equal(resolvePageForZone("input", false), "analysis");
  assert.equal(resolvePageForZone("analysis", false), "analysis");
  assert.equal(resolvePageForZone("generation", false), "analysis");
  assert.equal(resolvePageForZone("generation", true), "generate");
});
