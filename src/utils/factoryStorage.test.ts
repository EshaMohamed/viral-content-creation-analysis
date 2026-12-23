import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_FACTORY_SETTINGS,
  deleteFactoryProject,
  loadFactoryProjects,
  loadFactorySettings,
  saveFactoryProjects,
  saveFactorySettings,
  upsertFactoryProject,
} from "./factoryStorage.ts";
import type { FactoryProject } from "../types/factory.ts";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

test("project storage saves, upserts, loads, and deletes safely", () => {
  const mem = createMemoryStorage();
  const base: FactoryProject = {
    id: "p-1",
    title: "First Reel",
    createdAt: "2026-12-21T00:00:00.000Z",
    updatedAt: "2026-12-21T00:00:00.000Z",
    scriptText: "Hello world script",
    aspectRatio: "9:16",
    mode: "autonomous",
    visualStyle: "Cinematic Futuristic Studio",
    tone: "Conversational",
    niche: "",
    status: "ready",
    analysis: null,
    understanding: null,
    scenes: [],
    audioPlan: null,
    multiLangScripts: {},
  };

  let list = upsertFactoryProject([], base);
  list = upsertFactoryProject(list, { ...base, id: "p-2", title: "Second Reel" });
  assert.equal(saveFactoryProjects(list, mem), true);

  const loaded = loadFactoryProjects(mem);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].id, "p-2");

  const afterDelete = deleteFactoryProject(loaded, "p-1");
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, "p-2");
});

test("settings storage persists and falls back cleanly", () => {
  const mem = createMemoryStorage();
  assert.deepEqual(loadFactorySettings(mem), DEFAULT_FACTORY_SETTINGS);

  const custom = { ...DEFAULT_FACTORY_SETTINGS, defaultMode: "manual" as const, highQuality3d: false };
  assert.equal(saveFactorySettings(custom, mem), true);
  assert.deepEqual(loadFactorySettings(mem), custom);
});
